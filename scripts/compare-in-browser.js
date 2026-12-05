// Перевірка, що нотатка на сайті містить той самий текст і ту саму розмітку, що й оригінал автора.
// Виконати в браузері (javascript_tool) на будь-якій сторінці http://localhost:8080/ (node scripts/serve.mjs).
// Замініть URL_ на адресу нотатки. Геометрію не порівнюємо: кеглі тексту навмисно задає assets/notes.css.
// Результат: textSame і tagsSame мають бути true; svg/figure — однакова кількість графіків.
const URL_ = 'doslidzhennia/polityka-yakoi-nemaie-na-paperi/';
async function snap(url) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;left:0;top:0;width:1280px;height:800px;border:0;opacity:0;pointer-events:none';
  f.src = url; document.body.appendChild(f); await new Promise(r => f.onload = r);
  const m = f.contentDocument.querySelector('main');
  const out = { text: m.textContent.replace(/\s+/g, ' ').trim(), tags: [...m.querySelectorAll('*')].map(e => e.tagName + '.' + (typeof e.className === 'string' ? e.className : e.className.baseVal)).join(','),
    svg: m.querySelectorAll('svg').length, figure: m.querySelectorAll('figure,.chart').length };
  f.remove(); return out;
}
const a = await snap('/__original/' + URL_ + 'page.html'), b = await snap('/' + URL_);
({ textSame: a.text === b.text, tagsSame: a.tags === b.tags, svg: [a.svg, b.svg], figure: [a.figure, b.figure] })
