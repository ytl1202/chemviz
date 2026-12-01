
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
      const count = () => { calls++; };
      const fn = () => { count(); };
      this._ctx = new Proxy({ canvas:this }, {
        get(t, k){
          if(k === 'measureText') return () => ({ width:10 });
          if(k === 'canvas') return this;
          if(typeof k === 'string') return fn;
          return fn;
        },
        set(){ return true; }
      });
      this._ctx.canvas = this;
      return this._ctx;
    };
    w.HTMLElement.prototype.getBoundingClientRect = function(){ return { width:1000, height:640, left:0, top:0, right:1000, bottom:640 }; };
  }
});
const w = dom.window, doc = w.document;
await new Promise(r => setTimeout(r, 1200));
const CV = w.CV;
const rows = [];
const MODS = CV.moduleOrder;
for(const id of MODS){
  try{
    CV.App.loadModule(id);
    await new Promise(r => setTimeout(r, 50));
    const data = doc.getElementById('pane-data').textContent.trim();
    const ctrl = doc.getElementById('pane-ctrl').textContent.trim();
    const bad = /\[object Object\]|undefined|NaN/.test(data + ctrl);
    const is2d = doc.getElementById('stage').classList.contains('is-2d');
    const before = calls;
    const r = CV.App.renderer;
    if(is2d && r && r.draw){ try{ r.draw(); }catch(e){} }
    const drew = calls - before;
    rows.push({ id, data:data.length, ctrl:ctrl.length, bad, is2d, drew });
  }catch(e){
    rows.push({ id, err:e.message });
  }
}
const emptyData = rows.filter(r => !r.err && r.data < 5);
const objLeak = rows.filter(r => r.bad);
const blank2d = rows.filter(r => !r.err && r.is2d && r.drew === 0);
const errs = rows.filter(r => r.err);
console.log('模块总数 ' + MODS.length);
console.log('数据面板为空: ' + emptyData.length + '  ' + emptyData.map(r=>r.id).join(','));
console.log('面板出现 [object Object]/undefined/NaN: ' + objLeak.length + '  ' + objLeak.map(r=>r.id).join(','));
console.log('二维模块未绘制任何内容: ' + blank2d.length + '  ' + blank2d.map(r=>r.id).join(','));
console.log('加载异常: ' + errs.length + '  ' + errs.map(r=>r.id+':'+r.err).join(','));
