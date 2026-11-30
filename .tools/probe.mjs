
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: 'new',
  args: ['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage'],
});
const p = await b.newPage();
const r = await p.evaluate(() => {
  const c = document.createElement('canvas');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  return { ok: !!gl, ver: gl ? gl.getParameter(gl.VERSION) : null, rend: gl ? gl.getParameter(gl.RENDERER) : null };
});
console.log(JSON.stringify(r));
await b.close();
