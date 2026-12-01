
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'file:///D:/DeepSeek/chemviz/index.html',
  beforeParse(w){ w.HTMLCanvasElement.prototype.getContext = function(){ return new Proxy({}, { get:(t,k)=> (k==='measureText'?()=>({width:10}):(k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{})) }); }; } });
const w = dom.window;
await new Promise(r => setTimeout(r, 1200));
const CV = w.CV;
console.log('R4 ctor keys:', Object.keys(CV.renderers).join(','));
console.log('R4.prototype.roundRect:', typeof CV.renderers.R4.prototype.roundRect);
CV.App.loadModule('x1-1-2');
await new Promise(r => setTimeout(r, 60));
const r = CV.App.renderer;
console.log('renderer ctor:', r.constructor && r.constructor.name, 'roundRect:', typeof r.roundRect, 'genKind:', r.genKind);
