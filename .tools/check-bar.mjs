
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const dom = new JSDOM(html, { runScripts:'dangerously', pretendToBeVisual:true, url:'file:///D:/DeepSeek/chemviz/index.html',
  beforeParse(w){
    w.HTMLCanvasElement.prototype.getContext = function(){ return new Proxy({}, { get:(t,k)=> k==='measureText' ? (()=>({width:10})) : (()=>{}), set:()=>true }); };
    w.HTMLElement.prototype.getBoundingClientRect = function(){ return { width:1000, height:640, left:0, top:0, right:1000, bottom:640 }; };
  }
});
const w = dom.window, doc = w.document;
await new Promise(r => setTimeout(r, 900));
const CV = w.CV;
console.log('CSS 含 .timeline-bar:', html.includes('.timeline-bar{'));
CV.App.loadModule('p6');
await new Promise(r => setTimeout(r, 250));
const bar = doc.getElementById('timelineBar');
console.log('bar 存在:', !!bar, '| cur:', CV.Timeline.curId, '| playing:', CV.Timeline.playing);
if(bar){
  console.log('bar 按钮:', Array.from(bar.querySelectorAll('button')).map(b=>b.textContent).join(' | '));
  console.log('bar display:', w.getComputedStyle(bar).display, '| position:', w.getComputedStyle(bar).position);
} else {
  console.log('Timeline.bar:', CV.Timeline.bar ? '有对象未插入' : '无');
}
