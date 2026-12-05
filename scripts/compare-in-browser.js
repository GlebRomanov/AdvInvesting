// Порівняння сторінки на сайті з оригіналом. Виконати в браузері (javascript_tool) на будь-якій
// сторінці http://localhost:8080/ (node scripts/serve.mjs). Замініть URL на адресу матеріалу.
// Результат: diff = 0 означає, що всі видимі елементи <main> мають ті самі розміри, позиції, шрифти й кольори.
const URL_ = 'doslidzhennia/polityka-yakoi-nemaie-na-paperi/';
async function measure(url, w) {
  const f = document.createElement('iframe');
  f.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:800px;border:0;opacity:0;pointer-events:none`;
  f.src = url; document.body.appendChild(f);
  await new Promise(r => f.onload = r); await f.contentDocument.fonts.ready; await new Promise(r => setTimeout(r, 800));
  const m = f.contentDocument.querySelector('main'); const top = m.getBoundingClientRect().top;
  const sig = [...m.querySelectorAll('*')].map(e => {
    const r = e.getBoundingClientRect(); if (!r.width && !r.height) return 'zero';
    const cs = f.contentWindow.getComputedStyle(e);
    return [r.left.toFixed(1), (r.top - top).toFixed(1), r.width.toFixed(1), r.height.toFixed(1), cs.fontFamily.slice(0, 8), cs.fontSize, cs.fontWeight, cs.color, cs.backgroundColor].join('|');
  });
  f.remove(); return sig;
}
const res = {};
for (const w of [390, 1280]) {
  const a = await measure('/__original/' + URL_ + 'page.html', w), b = await measure('/' + URL_, w);
  res[w] = { compared: a.filter(s => s !== 'zero').length, diff: a.filter((s, i) => s !== b[i]).length + Math.abs(a.length - b.length) };
}
res
