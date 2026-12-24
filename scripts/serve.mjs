// Локальний перегляд зібраного сайту: node scripts/serve.mjs  → http://localhost:8080/
// Сайт доступний і в корені, і за префіксом /AdvInvesting/ (як на GitHub Pages).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, '_site');
const EXTRA = { '/__original/': path.join(ROOT, 'content') }; // оригінали матеріалів: /__original/<url>page.html
const TYPES = { '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.pdf': 'application/pdf', '.zip': 'application/zip', '.css': 'text/css', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.js': 'text/javascript' };
const PORT = Number(process.env.PORT) || 8080;

http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]).replace(/^\/AdvInvesting(?=\/|$)/i, '') || '/';
  let dir = SITE;
  for (const [pre, d] of Object.entries(EXTRA)) if (p.startsWith(pre)) { dir = d; p = p.slice(pre.length - 1); }
  let f = path.join(dir, p);
  if (!f.startsWith(dir)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404, { 'content-type': TYPES['.html'] }); return res.end(fs.existsSync(path.join(SITE, '404.html')) ? fs.readFileSync(path.join(SITE, '404.html')) : 'Not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log(`http://localhost:${PORT}/`));
