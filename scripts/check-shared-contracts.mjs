import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../backend/package.json', import.meta.url));
const ts = require('typescript');

function collectTsFiles(dir, prefix = '', out = new Map()) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__') collectTsFiles(full, rel, out);
    } else if (entry.isFile() && entry.name.endsWith('.ts') && !/\.(test|spec)\.ts$/.test(entry.name)) {
      out.set(rel, fs.readFileSync(full, 'utf8'));
    }
  }
  return out;
}

function normalizeContract(filePath, raw) {
  const text = raw.replace(/\r\n/g, '\n');
  const sf = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true);
  const edits = [];
  for (const stmt of sf.statements) {
    if ((ts.isImportDeclaration(stmt) || ts.isExportDeclaration(stmt)) && stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier)) {
      const end = stmt.moduleSpecifier.getEnd();
      const mod = stmt.moduleSpecifier.text;
      if ((mod.startsWith('./') || mod.startsWith('../')) && text.slice(end - 4, end - 1) === '.js') {
        edits.push(end);
      }
    }
  }
  let out = text;
  for (const end of edits.sort((a, b) => b - a)) {
    out = out.slice(0, end - 4) + out.slice(end - 1);
  }
  return out;
}

function main() {
  const args = process.argv.slice(2);
  if (args.length !== 0 && args.length !== 2) {
    console.error('Usage: node scripts/check-shared-contracts.mjs [<frontend-shared-dir> <backend-shared-dir>]');
    process.exitCode = 2;
    return;
  }
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const frontendDir = args.length === 2 ? path.resolve(args[0]) : path.resolve(scriptDir, '../frontend/src/shared');
  const backendDir = args.length === 2 ? path.resolve(args[1]) : path.resolve(scriptDir, '../backend/src/shared');

  let frontendFiles;
  let backendFiles;
  try {
    for (const dir of [frontendDir, backendDir]) {
      if (!fs.statSync(dir).isDirectory()) {
        console.error(`Error: Not a directory: ${dir}`);
        process.exitCode = 2;
        return;
      }
    }
    frontendFiles = collectTsFiles(frontendDir);
    backendFiles = collectTsFiles(backendDir);
  } catch (err) {
    console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 2;
    return;
  }

  const allPaths = [...new Set([...frontendFiles.keys(), ...backendFiles.keys()])].sort();
  let matched = 0;
  const missingInBackend = [];
  const missingInFrontend = [];
  const differing = [];

  for (const rel of allPaths) {
    const fe = frontendFiles.get(rel);
    const be = backendFiles.get(rel);
    if (fe === undefined) missingInFrontend.push(rel);
    else if (be === undefined) missingInBackend.push(rel);
    else if (normalizeContract(rel, fe) === normalizeContract(rel, be)) matched++;
    else differing.push(rel);
  }

  console.log(`Matched: ${matched}`);
  for (const [label, list] of [['Missing in backend', missingInBackend], ['Missing in frontend', missingInFrontend], ['Differing', differing]]) {
    if (list.length > 0) {
      console.log(`${label} (${list.length}):`);
      for (const item of list) console.log(`  - ${item}`);
    }
  }
  const hasDrift = missingInBackend.length > 0 || missingInFrontend.length > 0 || differing.length > 0;
  if (!hasDrift) console.log('All shared contracts match.');
  process.exitCode = hasDrift ? 1 : 0;
}

main();
