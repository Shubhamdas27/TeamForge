import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const scriptPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'check-shared-contracts.mjs');

async function runCli(args, cwd = os.tmpdir()) {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, [scriptPath, ...args], { cwd });
    return { code: 0, stdout, stderr };
  } catch (err) {
    return { code: err.code, stdout: err.stdout ?? '', stderr: err.stderr ?? '' };
  }
}

async function withTempFixture(fn) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'shared-contracts-test-'));
  const fe = path.join(root, 'frontend');
  const be = path.join(root, 'backend');
  await fs.mkdir(fe, { recursive: true });
  await fs.mkdir(be, { recursive: true });
  try {
    await fn({ root, fe, be });
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}

async function writeFixtureFile(baseDir, relPath, content) {
  const fullPath = path.join(baseDir, relPath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, content, 'utf8');
}

test('matches identical contracts including .js specifiers, CRLF, side-effect and multiline imports/exports', async () => {
  await withTempFixture(async ({ fe, be }) => {
    await writeFixtureFile(
      fe,
      'index.ts',
      [
        "import './polyfill';",
        "import {\n  User,\n  Role,\n} from './types/user';",
        "export * from './billing';",
        "export {\n  Invoice,\n} from '../shared/billing';",
      ].join('\n') + '\n'
    );
    await writeFixtureFile(
      be,
      'index.ts',
      [
        "import './polyfill.js';",
        "import {\r\n  User,\r\n  Role,\r\n} from './types/user.js';",
        "export * from './billing.js';",
        "export {\r\n  Invoice,\r\n} from '../shared/billing.js';",
      ].join('\r\n') + '\r\n'
    );
    await writeFixtureFile(fe, 'nested/a.ts', 'export const A = 1;\n');
    await writeFixtureFile(be, 'nested/a.ts', 'export const A = 1;\r\n');

    const res = await runCli([fe, be]);
    assert.equal(res.code, 0);
    assert.match(res.stdout, /Matched: 2/);
    assert.match(res.stdout, /All shared contracts match\./);
  });
});

test('preserves regular strings, template literals, comments, and trailing whitespace', async () => {
  await withTempFixture(async ({ fe, be }) => {
    await writeFixtureFile(fe, 'obj.ts', "export const cfg = { file: './billing' };\n");
    await writeFixtureFile(be, 'obj.ts', "export const cfg = { file: './billing.js' };\n");

    await writeFixtureFile(fe, 'tpl.ts', 'export const tpl = `import "./a"`;\n');
    await writeFixtureFile(be, 'tpl.ts', 'export const tpl = `import "./a.js"`;\n');

    await writeFixtureFile(fe, 'comment.ts', "// export * from './x'\nexport const c = 1;\n");
    await writeFixtureFile(be, 'comment.ts', "// export * from './x.js'\nexport const c = 1;\n");

    await writeFixtureFile(fe, 'ws.ts', 'export const w = 1;  \n');
    await writeFixtureFile(be, 'ws.ts', 'export const w = 1;\n');

    const res = await runCli([fe, be]);
    assert.equal(res.code, 1);
    assert.match(res.stdout, /Matched: 0/);
    assert.match(res.stdout, /Differing \(4\):/);
    assert.match(res.stdout, /- comment\.ts/);
    assert.match(res.stdout, /- obj\.ts/);
    assert.match(res.stdout, /- tpl\.ts/);
    assert.match(res.stdout, /- ws\.ts/);
  });
});

test('detects ordinary value/type differences and missing files on either side', async () => {
  await withTempFixture(async ({ fe, be }) => {
    await writeFixtureFile(fe, 'same.ts', 'export type Ok = boolean;\n');
    await writeFixtureFile(be, 'same.ts', 'export type Ok = boolean;\n');

    await writeFixtureFile(fe, 'diff.ts', 'export type Id = string;\n');
    await writeFixtureFile(be, 'diff.ts', 'export type Id = number;\n');

    await writeFixtureFile(fe, 'only-fe.ts', 'export const fe = true;\n');
    await writeFixtureFile(be, 'only-be.ts', 'export const be = true;\n');

    const res = await runCli([fe, be]);
    assert.equal(res.code, 1);
    assert.match(res.stdout, /Matched: 1/);
    assert.match(res.stdout, /Missing in backend \(1\):\n  - only-fe\.ts/);
    assert.match(res.stdout, /Missing in frontend \(1\):\n  - only-be\.ts/);
    assert.match(res.stdout, /Differing \(1\):\n  - diff\.ts/);
  });
});

test('ignores .test.ts and .spec.ts files', async () => {
  await withTempFixture(async ({ fe, be }) => {
    await writeFixtureFile(fe, 'shared.ts', 'export const X = 1;\n');
    await writeFixtureFile(be, 'shared.ts', 'export const X = 1;\n');
    await writeFixtureFile(fe, 'shared.test.ts', 'export const T = 1;\n');
    await writeFixtureFile(be, 'shared.spec.ts', 'export const S = 2;\n');

    const res = await runCli([fe, be]);
    assert.equal(res.code, 0);
    assert.match(res.stdout, /Matched: 1/);
  });
});

test('reports changes to external package names ending with .js', async () => {
  await withTempFixture(async ({ fe, be }) => {
    await writeFixtureFile(fe, 'api.ts', "export * from 'example-package';\n");
    await writeFixtureFile(be, 'api.ts', "export * from 'example-package.js';\n");
    const res = await runCli([fe, be]);
    assert.equal(res.code, 1);
    assert.match(res.stdout, /api\.ts/);
  });
});

test('returns exit code 2 for nonexistent root or bad arguments', async () => {
  await withTempFixture(async ({ root, fe }) => {
    const missing = path.join(root, 'does-not-exist');
    const resMissing = await runCli([fe, missing]);
    assert.equal(resMissing.code, 2);
    assert.match(resMissing.stderr, /Error:/);

    const resBadArgs = await runCli([fe]);
    assert.equal(resBadArgs.code, 2);
    assert.match(resBadArgs.stderr, /Usage:/);
  });
});
