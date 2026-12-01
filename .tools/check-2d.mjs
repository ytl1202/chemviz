
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'file:///D:/DeepSeek/chemviz/index.html',
  beforeParse(w){
    w.devicePixelRatio = 1;
    w.HTMLCanvasElement.prototype.getContext = function(type){
      if(type !== '2d') return null;
      if(this._ctx) return this._ctx;
      const noop = () => {};
      this._ctx = { canvas:this, fillStyle:'', strokeStyle:'', lineWidth:1, font:'', globalAlpha:1, textAlign:'left', textBaseline:'alphabetic',
        save:noop, restore:noop, setTransform:noop, clearRect:noop, fillRect:noop, strokeRect:noop, beginPath:noop, closePath:noop,
        moveTo:noop, lineTo:noop, arc:noop, arcTo:noop, stroke:noop, fill:noop, fillText:noop, translate:noop, rotate:noop, scale:noop,
        quadraticCurveTo:noop, bezierCurveTo:noop, setLineDash:noop, ellipse:noop, rect:noop, createLinearGradient:()=>({ addColorStop:noop }),
        measureText:()=>({ width:10 }) };
      return this._ctx;
    };
    w.HTMLElement.prototype.getBoundingClientRect = function(){ return { width:1000, height:640, left:0, top:0, right:1000, bottom:640 }; };
  }
});
const w = dom.window;
await new Promise(r => setTimeout(r, 1200));
const CV = w.CV;
const ctx = w.document.createElement('canvas').getContext('2d');
const mods = ['b1-4-2','x2-1-2','x1-1-2','x1-2-3','x1-3-1','x1-3-2','x1-3-3','x1-3-4','c2-6-1','c2-6-2','c2-5-1','c2-8-1','b1-1-1','b1-2-1','b1-2-2','b1-2-3','b1-3-1','x1-2-4','x1-4-3'];
const bad = [];
for(const id of mods){
  try{
    CV.App.loadModule(id);
    await new Promise(r => setTimeout(r, 40));
    const r = CV.App.renderer;
    if(!r) continue;
    if(r.genKind){
      if(r.genKind === 'curve') r.drawCurve(ctx, 1000, 640, r.gen);
      else if(r.genKind === 'quadrant') r.drawQuadrant(ctx, 1000, 640, r.gen);
      else r.drawBars(ctx, 1000, 640, r.gen);
    }
    if(r.trendCfg && r.drawTrend) r.drawTrend(ctx, 1000, 640);
    if(r.diagram) r.drawDiagram(ctx, 1000, 640, r.diagram);
    if(r.tyndall && r.drawTyndall) r.drawTyndall(ctx, 1000, 640);
    if(r.syn && r.drawSynthesis) r.drawSynthesis();
    if(r.corr && r.drawCorrosion) r.drawCorrosion();
  }catch(e){ bad.push(id + ' :: ' + e.message + ' @ ' + String(e.stack || '').split('\n')[1]); }
}
console.log('2D 模块绘制检查：' + (mods.length - bad.length) + '/' + mods.length + ' 无异常');
bad.forEach(b => console.log('  ✗ ' + b));