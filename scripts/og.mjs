// Генерує картинку прев'ю og.png (1200×630) для випуску через локальний Chrome/Edge.
// Запуск: node scripts/og.mjs 01-odna-liudyna-i-500-kompanii   (або без аргументу — для всіх випусків без og.png)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
const MONTHS = ['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const dateLabel = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
const browser = BROWSERS.find(p => fs.existsSync(p));
if (!browser) { console.error('Не знайдено Chrome або Edge'); process.exit(1); }

function template(it) {
  const len = it.title.length;
  const size = len > 60 ? 64 : len > 40 ? 76 : 88;
  return `<!DOCTYPE html><html lang="uk"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Mulish:ital,wght@0,300;0,400;0,700;1,300&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{background:#F6F7FB;color:#1f2023;font-family:"Mulish",sans-serif;position:relative}
.box{position:absolute;inset:64px 80px 60px}
.kicker{font-size:22px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#5d6470;
  padding-bottom:20px;border-bottom:2px solid #dfe3ea;display:flex;justify-content:space-between}
.kicker b{color:#2f6fb0}
h1{font-weight:300;font-size:${size}px;line-height:1.08;margin-top:56px;max-width:1000px;letter-spacing:-.01em}
h1 em{font-style:italic;color:#b8774f}
.foot{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;align-items:center;
  font-size:24px;color:#5d6470}
.foot strong{color:#1f2023;font-weight:700;display:flex;align-items:center;gap:14px}
.dots{display:inline-flex;gap:6px}.dots i{width:16px;height:16px;border-radius:50%;display:block}
.bar{position:absolute;right:0;top:0;width:14px;height:630px;background:linear-gradient(#8FC5FB 0 58%,#E5A985 58% 100%)}
</style></head><body>
<div class="bar"></div>
<div class="box">
  <div class="kicker"><span>${esc(site.rubric)} · <b>№${it.num}</b></span><span>${dateLabel(it.date)}</span></div>
  <h1>${it.titleHtml || esc(it.title)}</h1>
  <div class="foot"><strong><span class="dots"><i style="background:#E5A985"></i><i style="background:#8FC5FB"></i></span>${esc(site.brand)}</strong>
  <span>Не прогноз і не порада</span></div>
</div></body></html>`;
}

const issuesDir = path.join(ROOT, 'issues');
const targets = process.argv[2] ? [process.argv[2]]
  : fs.readdirSync(issuesDir).filter(d => fs.existsSync(path.join(issuesDir, d, 'meta.json')) && !fs.existsSync(path.join(issuesDir, d, 'og.png')));

for (const slug of targets) {
  const it = JSON.parse(fs.readFileSync(path.join(issuesDir, slug, 'meta.json'), 'utf8'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
  const html = path.join(tmp, 'og.html');
  fs.writeFileSync(html, template(it));
  const out = path.join(issuesDir, slug, 'og.png');
  execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--window-size=1200,630', '--virtual-time-budget=8000', `--user-data-dir=${path.join(tmp, 'profile')}`,
    `--screenshot=${out}`, 'file:///' + html.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('og.png →', out);
}
