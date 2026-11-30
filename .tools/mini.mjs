
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');
console.log('jsdom 已加载');
const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
console.log('html 长度', html.length);
const t0 = Date.now();
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'file:///D:/DeepSeek/chemviz/index.html',
  beforeParse(window){
    window.devicePixelRatio = 1;
    window.HTMLCanvasElement.prototype.getContext = function(type){ return type === '2d' ? { setTransform(){}, clearRect(){}, fillRect(){}, beginPath(){}, moveTo(){}, lineTo(){}, stroke(){}, fill(){}, arc(){}, arcTo(){}, closePath(){}, fillText(){}, strokeRect(){}, save(){}, restore(){}, translate(){}, rotate(){}, measureText(){ return {width:10}; } } : null; };
    window.addEventListener('error', e => console.log('页面错误：', e.message));
  }});
console.log('DOM 构建耗时', Date.now() - t0, 'ms');
console.log('标题：', dom.window.document.getElementById('stageTitle') && dom.window.document.getElementById('stageTitle').textContent);
process.exit(0);
