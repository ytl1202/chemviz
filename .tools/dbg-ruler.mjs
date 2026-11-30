
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'file:///D:/DeepSeek/chemviz/index.html',
  beforeParse(window){
    window.devicePixelRatio = 1;
    window.HTMLCanvasElement.prototype.getContext = function(t){ if(t!=='2d') return null; const n=()=>{}; return { canvas:this, setTransform:n, clearRect:n, fillRect:n, beginPath:n, moveTo:n, lineTo:n, stroke:n, fill:n, arc:n, arcTo:n, closePath:n, fillText:n, strokeRect:n, save:n, restore:n, translate:n, rotate:n, scale:n, measureText:()=>({width:10}) }; };
  }});
const w = dom.window, doc = w.document;
const sleep = ms => new Promise(r => setTimeout(r, ms));
setTimeout(()=>process.exit(3), 30000);
await sleep(700);
w.CV.App.loadModule('m4'); await sleep(400);
const b = [...doc.querySelectorAll('#pane-ctrl button')].find(x=>/开启剖切|副/.test('')) ;
const diagSeg = [...doc.querySelectorAll('#pane-ctrl .seg')].find(s => /体对角线/.test(s.textContent));
const edgeBtn = [...diagSeg.querySelectorAll('button')].find(x => x.textContent === '棱');
edgeBtn.dispatchEvent(new w.MouseEvent('click', {bubbles:true}));
await sleep(300);
const svg = doc.querySelector('#ruler svg');
console.log('SVG viewBox', svg.getAttribute('viewBox'));
[...svg.querySelectorAll('path,circle,text')].forEach(el => {
  const attrs = {};
  ['d','cx','x','y','text-anchor','font-size','fill','sweep'].forEach(a => { if(el.hasAttribute(a)) attrs[a] = el.getAttribute(a); });
  console.log(el.tagName, JSON.stringify(attrs), el.textContent.trim().slice(0,20));
});
process.exit(0);
