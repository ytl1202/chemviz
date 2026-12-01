
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
let calls = 0;
const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'file:///D:/DeepSeek/chemviz/index.html',
  beforeParse(w){
    w.devicePixelRatio = 1;
    w.HTMLCanvasElement.prototype.getContext = function(type){
      if(type !== '2d') return null;
      if(this._ctx) return this._ctx;
      const fn = () => { calls++; };
      this._ctx = new Proxy({}, { get:(t,k)=> k === 'measureText' ? (()=>({width:10})) : fn, set:()=>true });
      return this._ctx;
    };
    w.HTMLElement.prototype.getBoundingClientRect = function(){ return { width:1000, height:640, left:0, top:0, right:1000, bottom:640 }; };
  }
});
const w = dom.window, doc = w.document;
await new Promise(r => setTimeout(r, 1200));
const CV = w.CV;
function test(id, fn){
  CV.App.loadModule(id);
  return new Promise(res => setTimeout(() => {
    const r = CV.App.renderer;
    const b = calls;
    try{ fn(r); }catch(e){ res(id + ' 抛异常: ' + e.message); return; }
    res(id + ' 绘制调用 ' + (calls - b) + ' 次；数据面板：' + doc.getElementById('pane-data').textContent.replace(/\s+/g,' ').slice(0, 90));
  }, 60));
}
const ctx = doc.createElement('canvas').getContext('2d');
console.log(await test('x1-1-2', r => r.drawBars(ctx, 1000, 640, r.gen)));
console.log(await test('b1-4-2', r => r.drawTrend(ctx, 1000, 640)));
console.log(await test('x2-1-2', r => r.drawTrend(ctx, 1000, 640)));
console.log(await test('x1-3-3', r => r.drawBars(ctx, 1000, 640, r.gen)));
