// Збірка статичного сайту в папку _site/. Без залежностей: node scripts/build.mjs
// Текст випусків не змінюється: у їхній HTML лише додаються мета-теги в <head>
// та шапка/футер на початку і в кінці <body>.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const base = site.baseUrl.replace(/\/+$/, '');
const YEAR = new Date().getFullYear();
const MONTHS = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const FONT = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Mulish:ital,wght@0,300;0,400;0,600;0,700;1,300&display=swap" rel="stylesheet">';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dateLabel = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const write = (rel, content) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };

// prefix — відносний шлях до кореня сайту ('' для головної, '../../' для випуску)
function header(prefix, current) {
  const cur = name => current === name ? ' aria-current="page"' : '';
  return `<header class="ks-head"><div class="ks-in">
  <a class="ks-brand" href="${prefix || './'}"><span><i></i></span>${esc(site.brand)}</a>
  <nav class="ks-nav"><a href="${prefix || './'}#vypusky"${cur('home')}>Випуски</a><a href="${prefix}pro-kurs/"${cur('about')}>Про курс</a></nav>
</div></header>`;
}
const footer = () => `<footer class="ks-foot"><div class="ks-in">
  <span><b>Не прогноз і не порада купувати чи продавати.</b></span><span>${site.courseUrl ? `<a href="${esc(site.courseUrl)}">${esc(site.brand)}</a>` : esc(site.brand)} · ${YEAR}</span>
</div></footer>`;

function metaTags({ title, description, url, image }) {
  const t = [
    site.noindex ? '<meta name="robots" content="noindex, nofollow">' : '',
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    '<meta property="og:type" content="article">',
    `<meta property="og:site_name" content="${esc(site.brand)}">`,
    '<meta property="og:locale" content="uk_UA">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
  ];
  if (image) t.push(
    `<meta property="og:image" content="${esc(image)}">`,
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(title)}">`,
    '<meta name="twitter:card" content="summary_large_image">');
  return t.filter(Boolean).join('\n');
}

function shellPage({ prefix, current, title, description, urlPath, image, body }) {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${metaTags({ title, description, url: base + '/' + urlPath, image })}
${FONT}
<link rel="stylesheet" href="${prefix}assets/site.css">
</head>
<body class="ks-page">
${header(prefix, current)}
<main class="ks-main">
${body}
</main>
${footer()}
</body>
</html>
`;
}

// ---------- збірка ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });

// Випуски
const issuesDir = path.join(ROOT, 'issues');
const issues = fs.readdirSync(issuesDir)
  .filter(d => fs.existsSync(path.join(issuesDir, d, 'meta.json')))
  .map(slug => ({ slug, ...JSON.parse(fs.readFileSync(path.join(issuesDir, slug, 'meta.json'), 'utf8')) }))
  .sort((a, b) => b.num - a.num);

for (const it of issues) {
  const src = path.join(issuesDir, it.slug);
  let html = fs.readFileSync(path.join(src, 'issue.html'), 'utf8');
  const urlPath = `rynok/${it.slug}/`;
  const hasOg = fs.existsSync(path.join(src, 'og.png'));
  const head = '\n<!-- ks:meta -->\n' + metaTags({
    title: `№${it.num}. ${it.title}`,
    description: it.description,
    url: `${base}/${urlPath}`,
    image: hasOg ? `${base}/${urlPath}og.png` : null,
  }) + '\n<link rel="stylesheet" href="../../assets/site.css">\n<!-- /ks:meta -->\n';
  // мета-теги — одразу після viewport (або перед </head>), тож CSS випуску йде пізніше і має пріоритет
  if (/<meta name="viewport"[^>]*>/i.test(html)) html = html.replace(/(<meta name="viewport"[^>]*>)/i, `$1${head}`);
  else html = html.replace(/<\/head>/i, `${head}</head>`);
  if (!/fonts\.googleapis\.com\/css2\?family=Mulish/.test(html)) html = html.replace(/<\/head>/i, `${FONT}\n</head>`);
  html = html.replace(/(<body[^>]*>)/i, `$1\n${header('../../', 'issue')}\n`);
  html = html.replace(/<\/body>/i, `${footer()}\n</body>`);
  write(`${urlPath}index.html`, html);
  for (const f of fs.readdirSync(src)) if (!['issue.html', 'meta.json'].includes(f)) fs.cpSync(path.join(src, f), path.join(OUT, urlPath, f), { recursive: true });
}

// Головна
const cards = issues.map(it => `  <li><a class="ks-card" href="rynok/${it.slug}/">
    <span class="ks-num"><small>Випуск</small>№${it.num}</span>
    <span class="ks-date">${dateLabel(it.date)}</span>
    <span class="ks-title">${it.titleHtml || esc(it.title)}</span>
    <span class="ks-ann">${esc(it.announce)}</span>
  </a></li>`).join('\n');
write('index.html', shellPage({
  prefix: '', current: 'home', urlPath: '',
  title: `${site.rubric} · ${site.brand}`,
  description: site.rubricAbout,
  image: issues[0] ? `${base}/rynok/${issues[0].slug}/og.png` : null,
  body: `<div class="ks-kicker">${esc(site.brand)}</div>
<h1 class="ks-h1">Курс на <em>живому ринку</em></h1>
<p class="ks-lead">${esc(site.rubricAbout)}</p>
${site.courseUrl ? `<p style="margin:20px 0 0;font-size:16px"><a href="pro-kurs/" style="color:var(--ks-blue-d);font-weight:700;text-decoration:none">Про курс →</a></p>` : ''}
<h2 class="ks-h2" id="vypusky">Випуски</h2>
<ul class="ks-list">
${cards}
</ul>`,
}));

// Службові сторінки з pages/*.html (перший рядок: <!-- title: ... | description: ... -->)
for (const f of fs.readdirSync(path.join(ROOT, 'pages')).filter(f => f.endsWith('.html'))) {
  const raw = fs.readFileSync(path.join(ROOT, 'pages', f), 'utf8');
  const m = raw.match(/^<!--\s*title:\s*(.*?)\s*\|\s*description:\s*(.*?)\s*-->/);
  const name = f.replace(/\.html$/, '');
  const is404 = name === '404';
  const prefix = is404 ? '/' + new URL(base + '/').pathname.replace(/^\/|\/$/g, '') + '/' : '../';
  write(is404 ? '404.html' : `${name}/index.html`, shellPage({
    prefix: prefix.replace(/^\/\/$/, '/'), current: name === 'pro-kurs' ? 'about' : '',
    urlPath: is404 ? '404.html' : `${name}/`,
    title: `${m ? m[1] : name} · ${site.brand}`, description: m ? m[2] : site.rubricAbout,
    body: raw.replace(/^<!--[\s\S]*?-->\s*/, ''),
  }));
}

// robots.txt: усім пошуковикам закрито, ботам прев'ю (Telegram та ін.) — відкрито
write('robots.txt', site.noindex
  ? 'User-agent: TelegramBot\nAllow: /\n\nUser-agent: facebookexternalhit\nAllow: /\n\nUser-agent: Twitterbot\nAllow: /\n\nUser-agent: *\nDisallow: /\n'
  : `User-agent: *\nAllow: /\n`);
if (fs.existsSync(path.join(ROOT, 'CNAME'))) fs.copyFileSync(path.join(ROOT, 'CNAME'), path.join(OUT, 'CNAME'));
write('.nojekyll', '');
console.log(`Зібрано: ${issues.length} вип., сайт у ${OUT}`);
