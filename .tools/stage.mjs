
import { createRequire } from 'node:module';
import { readFileSync, appendFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
const LOG = 'D:/DeepSeek/chemviz/.tools/stage.log';
const log = (m) => appendFileSync(LOG, m + '\n');
log('== 开始 ==');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
log('html 读取完成 ' + html.length);
const errors = [];
const dom = new JSDOM(html, {
  runScripts: 'dangerously', pretendToBeVisual: true,
  url: 'file:///D:/DeepSeek/chemviz/index.html',
  beforeParse(window){
    window.devicePixelRatio = 1;
    window.HTMLCanvasElement.prototype.getContext = function(type){
      if(type !== '2d') return null;
      if(this._ctx) return this._ctx;
      const noop = () => {};
      this._ctx = { canvas:this, fillStyle:'', strokeStyle:'', lineWidth:1, font:'', globalAlpha:1,
        save:noop, restore:noop, setTransform:noop, clearRect:noop, fillRect:noop, strokeRect:noop,
        beginPath:noop, closePath:noop, moveTo:noop, lineTo:noop, arc:noop, arcTo:noop,
        stroke:noop, fill:noop, fillText:noop, translate:noop, rotate:noop, scale:noop,
        measureText:()=>({width:10}) };
      return this._ctx;
    };
    window.addEventListener('error', e => { errors.push('error:' + e.message); log('页面错误：' + e.message); });
    window.addEventListener('unhandledrejection', e => { errors.push('rejection'); log('未处理拒绝：' + e.reason); });
  }
});
log('DOM 构建完成');
const w = dom.window;
setTimeout(() => {
  const t = w.document.getElementById('stageTitle');
  log('title=' + (t ? t.textContent : 'NULL'));
  log('sec=' + w.document.querySelectorAll('.sec').length + ' live=' + w.document.querySelectorAll('.sec.live').length);
  log('pane ctrl children=' + (w.document.getElementById('pane-ctrl') || {children:{length:-1}}).children.length);
  log('errors=' + errors.length);
  log('== 结束 ==');
  process.exit(0);
}, 1200);
