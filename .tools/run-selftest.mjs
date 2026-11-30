
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const captured = [];
const dom = new JSDOM(html, {
  runScripts:'dangerously', pretendToBeVisual:true,
  url:'file:///D:/DeepSeek/chemviz/index.html?selftest=1',
  beforeParse(window){
    window.devicePixelRatio = 1;
    window.HTMLCanvasElement.prototype.getContext = function(type){
      if(type !== '2d') return null;
      if(this._ctx) return this._ctx;
      const noop = () => {};
      this._ctx = { canvas:this, fillStyle:'', strokeStyle:'', lineWidth:1, font:'', globalAlpha:1,
        textAlign:'left', textBaseline:'alphabetic',
        save:noop, restore:noop, setTransform:noop, clearRect:noop, fillRect:noop, strokeRect:noop,
        beginPath:noop, closePath:noop, moveTo:noop, lineTo:noop, arc:noop, arcTo:noop,
        stroke:noop, fill:noop, fillText:noop, translate:noop, rotate:noop, scale:noop,
        quadraticCurveTo:noop, bezierCurveTo:noop, setLineDash:noop, ellipse:noop, rect:noop,
        measureText:()=>({width:10}) };
      return this._ctx;
    };
    const origLog = window.console.log;
    window.console.log = function(){
      captured.push(Array.prototype.slice.call(arguments).join(' '));
      origLog.apply(window.console, arguments);
    };
  }
});
await new Promise(r => setTimeout(r, 1500));
const out = captured.join('\n');
writeFileSync('D:/DeepSeek/chemviz/.tools/selftest-output.txt', out);
console.log(out);
process.exit(0);
