
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const errs = [];
const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'file:///D:/DeepSeek/chemviz/index.html',
  beforeParse(w){
    w.devicePixelRatio = 1;
    w.HTMLCanvasElement.prototype.getContext = function(type){
      if(type !== '2d') return null;
      if(this._ctx) return this._ctx;
      const fn = () => {};
      this._ctx = new Proxy({}, { get:(t,k)=> k === 'measureText' ? (()=>({width:10})) : fn, set:()=>true });
      return this._ctx;
    };
    w.HTMLElement.prototype.getBoundingClientRect = function(){ return { width:1000, height:640, left:0, top:0, right:1000, bottom:640 }; };
    w.addEventListener('error', e => errs.push(String(e.message)));
  }
});
const w = dom.window, doc = w.document;
await new Promise(r => setTimeout(r, 1000));
const CV = w.CV;
CV.App.loadModule('p6');
await new Promise(r => setTimeout(r, 300));
const r = CV.App.renderer;
console.log('chartMode:', r.chartMode);
console.log('data pane:', doc.getElementById('pane-data').textContent.replace(/\s+/g,' ').slice(0, 80));
console.log('loops:', CV.Engine._loopFns.length);
const before = (r.col.parts || []).map(p => [p.x, p.y]);
try{ r.stepCollision(0.05); console.log('stepCollision OK, parts:', r.col.parts.length); }
catch(e){ console.log('stepCollision 抛错:', e.message); }
try{ r.drawCollision(); console.log('drawCollision OK'); }
catch(e){ console.log('drawCollision 抛错:', e.message); }
const moved = (r.col.parts || []).some((p, i) => before[i] && (Math.abs(p.x - before[i][0]) > 0.001 || Math.abs(p.y - before[i][1]) > 0.001));
console.log('粒子是否移动:', moved);
/* 运行 1 秒：应持续运动并刷新读数 */
await new Promise(r => setTimeout(r, 1000));
const posAfter = r.col.parts.map(p => [p.x, p.y]);
const animating = posAfter.some((p, i) => before[i] && (Math.abs(p[0]-before[i][0]) > 0.5 || Math.abs(p[1]-before[i][1]) > 0.5));
console.log('1 秒后仍在运动:', animating);
console.log('读数已刷新（粒子数）:', /粒子数（浓度）\s*\d+/.test(doc.getElementById('pane-data').textContent));
/* 暂停后应冻结 */
CV.Timeline.pause();
const frozen = r.col.parts.map(p => [p.x, p.y]);
await new Promise(r => setTimeout(r, 500));
const stillFrozen = r.col.parts.every((p, i) => Math.abs(p.x - frozen[i][0]) < 1e-6 && Math.abs(p.y - frozen[i][1]) < 1e-6);
console.log('暂停后画面冻结:', stillFrozen);
CV.Timeline.play();
await new Promise(r => setTimeout(r, 400));
const resumed = r.col.parts.some((p, i) => Math.abs(p.x - frozen[i][0]) > 0.2);
console.log('恢复播放后继续运动:', resumed);
console.log('timeline cur:', CV.Timeline.curId, 'playing:', CV.Timeline.playing);