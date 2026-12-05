// Збірка статичного сайту в папку _site/. Без залежностей: node scripts/build.mjs
// Дані: data/items.json (матеріали), data/rubrics.json (рубрики).
// Сторінка матеріалу: content/<url>/page.html (+ og.png та інші файли поруч).
// Текст матеріалів не змінюється: у їхній HTML лише додаються мета-теги в <head>
// та шапка/футер на початку і в кінці <body>.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const readJson = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const site = readJson('site.json');
const RUBRICS = readJson('data/rubrics.json');
const rubricOf = code => RUBRICS.find(r => r.code === code) || (() => { throw new Error(`Невідома рубрика: ${code}`); })();
const base = site.baseUrl.replace(/\/+$/, '');
const YEAR = new Date().getFullYear();
const MONTHS = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const FONT = '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Mulish:ital,wght@0,300;0,400;0,600;0,700;1,300&display=swap" rel="stylesheet">';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dateLabel = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const write = (rel, content) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };
const rubricLabel = it => it.rubric === 'rynok' && it.number ? `${rubricOf('rynok').name} · №${it.number}` : rubricOf(it.rubric).name;
const ogTitle = it => it.rubric === 'rynok' && it.number ? `№${it.number}. ${it.title}` : it.title;

// prefix — відносний шлях до кореня сайту ('' для головної, '../../' для матеріалу)
function header(prefix, current) {
  const cur = name => current === name ? ' aria-current="page"' : '';
  return `<header class="ks-head"><div class="ks-in">
  <a class="ks-brand" href="${prefix || './'}"><span><i></i></span>${esc(site.brand)}</a>
  <nav class="ks-nav"><a href="${prefix || './'}"${cur('home')}>Матеріали</a><a href="${prefix}pro-kurs/"${cur('about')}>Про курс</a></nav>
</div></header>`;
}
const footer = () => `<footer class="ks-foot"><div class="ks-in">
  <span><b>Не прогноз і не порада купувати чи продавати.</b></span><span>${site.courseUrl ? `<a href="${esc(site.courseUrl)}">${esc(site.brand)}</a>` : esc(site.brand)} · ${YEAR}</span>
</div></footer>`;

function metaTags({ title, description, url, image, type = 'article' }) {
  const t = [
    site.noindex ? '<meta name="robots" content="noindex, nofollow">' : '',
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="${type}">`,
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

function shellPage({ prefix, current, title, description, urlPath, image, body, type = 'website', extraHead = '' }) {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${metaTags({ title, description, url: base + '/' + urlPath, image, type })}
${FONT}
<link rel="stylesheet" href="${prefix}assets/site.css">
${extraHead}</head>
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

const items = readJson('data/items.json')
  .map(it => ({ ...it, url: it.url.replace(/^\/+/, '').replace(/\/?$/, '/') }))
  .sort((a, b) => b.date.localeCompare(a.date)); // стабільне сортування: при однаковій даті — порядок у items.json (новіше — вище)

// Сторінки матеріалів
for (const it of items) {
  rubricOf(it.rubric);
  if (!it.url.startsWith(it.rubric + '/')) throw new Error(`Адреса ${it.url} має починатися з ${it.rubric}/`);
  const src = path.join(ROOT, 'content', it.url);
  if (!fs.existsSync(path.join(src, 'page.html'))) throw new Error(`Немає файлу content/${it.url}page.html`);
  let html = fs.readFileSync(path.join(src, 'page.html'), 'utf8');
  const depth = it.url.split('/').filter(Boolean).length;
  const prefix = '../'.repeat(depth);
  const hasOg = fs.existsSync(path.join(src, 'og.png'));
  const head = '\n<!-- ks:meta -->\n' + metaTags({
    title: ogTitle(it),
    description: it.description || it.summary,
    url: `${base}/${it.url}`,
    image: hasOg ? `${base}/${it.url}og.png` : null,
  }) + `\n<link rel="stylesheet" href="${prefix}assets/site.css">\n<!-- /ks:meta -->\n`;
  // мета-теги — одразу після viewport (або перед </head>), тож CSS матеріалу йде пізніше і має пріоритет
  if (/<meta name="viewport"[^>]*>/i.test(html)) html = html.replace(/(<meta name="viewport"[^>]*>)/i, `$1${head}`);
  else html = html.replace(/<\/head>/i, `${head}</head>`);
  if (!/fonts\.googleapis\.com\/css2\?family=Mulish/.test(html)) html = html.replace(/<\/head>/i, `${FONT}\n</head>`);
  html = html.replace(/(<body[^>]*>)/i, `$1\n${header(prefix, 'item')}\n`);
  html = html.replace(/<\/body>/i, `${footer()}\n</body>`);
  write(`${it.url}index.html`, html);
  for (const f of fs.readdirSync(src)) if (f !== 'page.html') fs.cpSync(path.join(src, f), path.join(OUT, it.url, f), { recursive: true });
}

// Головна: стрічка матеріалів із фільтрами
const usedRubrics = RUBRICS.filter(r => items.some(it => it.rubric === r.code));
const MODULES = [1, 2, 3, 4, 5, 6];
const chip = (param, value, label) =>
  `<a class="ks-chip" href="?${param}=${value}" data-${param}="${value}">${label}</a>`;
const filters = `<div class="ks-filters" aria-label="Фільтри">
  <div class="ks-row" role="group" aria-label="Рубрика"><a class="ks-chip" href="./" data-r="">Усе</a>${usedRubrics.map(r => chip('r', r.code, esc(r.name))).join('')}</div>
  <div class="ks-row" role="group" aria-label="Модуль"><a class="ks-chip" href="./" data-m="">Усі модулі</a>${MODULES.map(m => chip('m', m, `М${m}`)).join('')}</div>
</div>`;
const cards = items.map(it => {
  const r = rubricOf(it.rubric);
  return `  <li class="ks-item" data-r="${it.rubric}" data-m=" ${it.modules.join(' ')} "><article class="ks-card">
    <div class="ks-top"><span class="ks-rub" style="background:${r.color};color:${r.text}">${esc(rubricLabel(it))}</span><time datetime="${it.date}">${dateLabel(it.date)}</time></div>
    <h3 class="ks-title"><a href="${it.url}">${it.titleHtml || esc(it.title)}</a></h3>
    <p class="ks-ann">${esc(it.summary)}</p>
    <div class="ks-mods-tags">${it.modules.map(m => `<span>М${m}</span>`).join('<i>·</i>')}</div>
  </article></li>`;
}).join('\n');
const filterScript = `<script>
(function(){
  var d=document; d.documentElement.className+=' ks-js';
  function apply(){
    var q=new URLSearchParams(location.search), r=q.get('r')||'', m=q.get('m')||'', n=0;
    d.querySelectorAll('.ks-item').forEach(function(li){
      var ok=(!r||li.getAttribute('data-r')===r)&&(!m||li.getAttribute('data-m').indexOf(' '+m+' ')>-1);
      li.hidden=!ok; if(ok)n++;
    });
    d.getElementById('ks-empty').hidden=n>0;
    d.querySelectorAll('.ks-chip').forEach(function(a){
      var on=a.hasAttribute('data-r')?a.getAttribute('data-r')===r:a.getAttribute('data-m')===m;
      if(on)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
    });
  }
  d.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('.ks-chip'); if(!a)return; e.preventDefault();
    var q=new URLSearchParams(location.search);
    ['r','m'].forEach(function(k){ if(a.hasAttribute('data-'+k)){ var v=a.getAttribute('data-'+k); if(v)q.set(k,v);else q.delete(k);} });
    var s=q.toString(); history.replaceState(null,'',location.pathname+(s?'?'+s:'')); apply();
  });
  d.addEventListener('DOMContentLoaded',apply);
})();
</script>
`;
write('index.html', shellPage({
  prefix: '', current: 'home', urlPath: '',
  title: `Матеріали курсу · ${site.brand}`,
  description: site.siteAbout,
  image: items[0] && fs.existsSync(path.join(ROOT, 'content', items[0].url, 'og.png')) ? `${base}/${items[0].url}og.png` : null,
  extraHead: filterScript,
  body: `<div class="ks-kicker">${esc(site.brand)}</div>
<h1 class="ks-h1">Матеріали <em>курсу</em></h1>
<p class="ks-lead">${esc(site.siteAbout)}</p>
${site.courseUrl ? `<p class="ks-more"><a href="pro-kurs/">Про курс →</a></p>` : ''}
${filters}
<ul class="ks-list" id="materialy">
${cards}
</ul>
<p class="ks-empty" id="ks-empty" hidden>Поки немає матеріалів під цей фільтр.</p>`,
}));

// Службові сторінки з pages/*.html (перший рядок: <!-- title: ... | description: ... -->)
for (const f of fs.readdirSync(path.join(ROOT, 'pages')).filter(f => f.endsWith('.html'))) {
  const raw = fs.readFileSync(path.join(ROOT, 'pages', f), 'utf8');
  const m = raw.match(/^<!--\s*title:\s*(.*?)\s*\|\s*description:\s*(.*?)\s*-->/);
  const name = f.replace(/\.html$/, '');
  const is404 = name === '404';
  const sub = new URL(base + '/').pathname.replace(/^\/|\/$/g, '');
  const prefix = is404 ? (sub ? `/${sub}/` : '/') : '../';
  write(is404 ? '404.html' : `${name}/index.html`, shellPage({
    prefix, current: name === 'pro-kurs' ? 'about' : '',
    urlPath: is404 ? '404.html' : `${name}/`,
    title: `${m ? m[1] : name} · ${site.brand}`, description: m ? m[2] : site.siteAbout,
    body: raw.replace(/^<!--[\s\S]*?-->\s*/, ''),
  }));
}

// robots.txt: усім пошуковикам закрито, ботам прев'ю (Telegram та ін.) — відкрито
write('robots.txt', site.noindex
  ? 'User-agent: TelegramBot\nAllow: /\n\nUser-agent: facebookexternalhit\nAllow: /\n\nUser-agent: Twitterbot\nAllow: /\n\nUser-agent: *\nDisallow: /\n'
  : `User-agent: *\nAllow: /\n`);
if (fs.existsSync(path.join(ROOT, 'CNAME'))) fs.copyFileSync(path.join(ROOT, 'CNAME'), path.join(OUT, 'CNAME'));
write('.nojekyll', '');
console.log(`Зібрано: ${items.length} матеріал(ів), сайт у ${OUT}`);
