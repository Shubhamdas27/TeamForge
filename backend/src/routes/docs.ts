import { Router, type Request, type Response } from 'express';
import { buildOpenApiSpec } from '../docs/openapi.js';

export const docsRouter: Router = Router();

const DOCS_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>TeamForge API v1 Documentation</title>
    <link rel="stylesheet" href="/api/v1/docs/docs.css" />
  </head>
  <body>
    <header class="topbar">
      <div>
        <h1>TeamForge API v1</h1>
        <p>OpenAPI 3.1 Reference generated from Zod validation schemas</p>
      </div>
      <div class="actions">
        <a href="/api/v1/docs/openapi.json" target="_blank" rel="noreferrer">openapi.json</a>
      </div>
    </header>
    <main class="container">
      <div class="toolbar">
        <input id="filterInput" type="search" placeholder="Filter endpoints by path, method, or tag..." />
      </div>
      <div id="endpointList" class="endpoints">Loading specification...</div>
    </main>
    <script src="/api/v1/docs/docs.js" defer></script>
  </body>
</html>`;

const DOCS_CSS = `
:root { color-scheme: dark light; font-family: system-ui, -apple-system, sans-serif; }
body { margin: 0; background: #0f172a; color: #e2e8f0; }
.topbar { display: flex; justify-content: space-between; align-items: center; padding: 20px 32px; background: #1e293b; border-bottom: 1px solid #334155; }
.topbar h1 { margin: 0; font-size: 20px; }
.topbar p { margin: 4px 0 0; font-size: 13px; color: #94a3b8; }
.actions a { color: #38bdf8; text-decoration: none; font-weight: 600; border: 1px solid #38bdf8; padding: 6px 12px; border-radius: 8px; }
.container { max-width: 1080px; margin: 24px auto; padding: 0 24px 48px; }
.toolbar input { width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid #334155; background: #1e293b; color: #f8fafc; font-size: 14px; box-sizing: border-box; }
.endpoints { display: flex; flex-direction: column; gap: 12px; margin-top: 20px; }
.card { background: #1e293b; border: 1px solid #334155; border-radius: 10px; padding: 14px 18px; }
.card-head { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.method { font-size: 12px; font-weight: 700; text-transform: uppercase; padding: 4px 8px; border-radius: 6px; background: #0284c7; color: #fff; }
.method.post { background: #16a34a; }
.method.patch, .method.put { background: #d97706; }
.method.delete { background: #dc2626; }
.path { font-family: ui-monospace, monospace; font-size: 14px; color: #f8fafc; font-weight: 600; }
.tag { margin-left: auto; font-size: 12px; color: #94a3b8; background: #0f172a; padding: 2px 8px; border-radius: 999px; }
.summary { margin: 8px 0 0; font-size: 13px; color: #cbd5e1; }
pre { margin: 10px 0 0; padding: 10px; background: #0f172a; border-radius: 6px; overflow-x: auto; font-size: 12px; color: #93c5fd; }
`;

const DOCS_JS = `
(async function loadSpec() {
  const container = document.getElementById('endpointList');
  const filterInput = document.getElementById('filterInput');
  const response = await fetch('/api/v1/docs/openapi.json');
  const spec = await response.json();
  const entries = [];
  for (const [path, methods] of Object.entries(spec.paths || {})) {
    for (const [method, op] of Object.entries(methods || {})) {
      entries.push({ path, method, op });
    }
  }
  function render(query) {
    const q = (query || '').trim().toLowerCase();
    const filtered = entries.filter(({ path, method, op }) => {
      if (!q) return true;
      const tags = Array.isArray(op.tags) ? op.tags.join(' ') : '';
      return path.toLowerCase().includes(q) || method.toLowerCase().includes(q) || tags.toLowerCase().includes(q) || String(op.summary || '').toLowerCase().includes(q);
    });
    container.innerHTML = '';
    for (const { path, method, op } of filtered) {
      const card = document.createElement('section');
      card.className = 'card';
      const head = document.createElement('div');
      head.className = 'card-head';
      const m = document.createElement('span');
      m.className = 'method ' + method;
      m.textContent = method;
      const p = document.createElement('span');
      p.className = 'path';
      p.textContent = path;
      const t = document.createElement('span');
      t.className = 'tag';
      t.textContent = Array.isArray(op.tags) ? op.tags[0] || 'API' : 'API';
      head.append(m, p, t);
      const summary = document.createElement('p');
      summary.className = 'summary';
      summary.textContent = op.summary || '';
      card.append(head, summary);
      const reqSchema = op.requestBody && op.requestBody.content && op.requestBody.content['application/json'] && op.requestBody.content['application/json'].schema;
      if (reqSchema) {
        const pre = document.createElement('pre');
        pre.textContent = JSON.stringify(reqSchema, null, 2);
        card.appendChild(pre);
      }
      container.appendChild(card);
    }
  }
  filterInput.addEventListener('input', (e) => render(e.target.value));
  render('');
})();
`;

const cachedSpecsByOrigin = new Map<string, Record<string, unknown>>();

docsRouter.get('/openapi.json', (req: Request, res: Response) => {
  const origin = `${req.protocol}://${req.get('host') ?? 'localhost:4000'}`;
  let spec = cachedSpecsByOrigin.get(origin);
  if (!spec) {
    spec = buildOpenApiSpec(origin);
    if (cachedSpecsByOrigin.size < 16) {
      cachedSpecsByOrigin.set(origin, spec);
    }
  }
  res.json(spec);
});

docsRouter.get('/docs.css', (_req: Request, res: Response) => {
  res.type('text/css').send(DOCS_CSS);
});

docsRouter.get('/docs.js', (_req: Request, res: Response) => {
  res.type('application/javascript').send(DOCS_JS);
});

docsRouter.get('/', (_req: Request, res: Response) => {
  res.type('text/html').send(DOCS_HTML);
});
