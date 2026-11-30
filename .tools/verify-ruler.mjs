
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');

const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const errors = [];
const dom = new JSDOM(html, {
  runScripts:'dangerously', pretendToBeVisual:true, url:'file:///D:/DeepSeek/chemviz/index.html',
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
        measureText:()=>({width:10}) };
      return this._ctx;
    };
    window.addEventListener('error', e => errors.push(String(e.message)));
  }
});
const w = dom.window, doc = w.document;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles:true }));
setTimeout(() => { console.log('看门狗超时'); process.exit(3); }, 45000);

const out = [];
const check = (n, c, d) => out.push({ n, ok:!!c, d:d == null ? '' : String(d) });

const run = async () => {
  await sleep(700);
  w.CV.App.loadModule('m4');
  await sleep(400);

  const vbtns = [...doc.querySelectorAll('#pane-ctrl .grid2 button')];
  const names = ['sc','bcc','fcc','nacl','cscl','caf2'];
  const dirs = ['棱','面对角线','体对角线'];

  for(let vi = 0; vi < vbtns.length; vi++){
    click(vbtns[vi]);
    await sleep(180);
    const v = w.CV.App.renderer.variant();
    const diagSeg = [...doc.querySelectorAll('#pane-ctrl .seg')].find(s => /体对角线/.test(s.textContent));
    for(const dname of dirs){
      const b = [...diagSeg.querySelectorAll('button')].find(x => x.textContent === dname);
      click(b);
      await sleep(160);
      const svg = doc.querySelector('#ruler svg');
      const tag = v.key + '/' + dname + '：';
      if(!svg){ check(tag + '展开尺生成', false); continue; }

      const paths = [...svg.querySelectorAll('path')];
      const circles = [...svg.querySelectorAll('circle')];
      const texts = [...svg.querySelectorAll('text')].map(t => ({ x:parseFloat(t.getAttribute('x')), s:t.textContent.trim(), anchor:t.getAttribute('text-anchor'), fill:t.getAttribute('fill') }));

      /* 端点：两个半球 */
      check(tag + '两个半球端点', paths.length === 2, paths.length);

      /* 球心（路径起点）与中间原子数 */
      const xs = paths.map(p => parseFloat(p.getAttribute('d').replace(/^M\s*/, '').split(/\s+/)[0])).sort((a,b)=>a-b);
      const leftC = xs[0], rightC = xs[1];
      const expectedInner = (w.CV.App.renderer._pathAtoms || []).length - 2;
      check(tag + '中间原子数正确（' + expectedInner + '）', circles.length === expectedInner, circles.length);

      /* 端点符号在半球外侧 */
      const leftSym = texts.find(t => t.anchor === 'end' && t.s.length > 1 && Math.abs(t.x - leftC) > 15 && /^[A-Z][a-z]?$/.test(t.s));
      const rightSym = texts.find(t => t.anchor === 'start' && t.s.length > 1 && Math.abs(t.x - rightC) > 15 && /^[A-Z][a-z]?$/.test(t.s));
      check(tag + '左端符号在半球外侧', !!leftSym, leftSym && leftSym.s + '@' + leftSym.x);
      check(tag + '右端符号在半球外侧', !!rightSym, rightSym && rightSym.s + '@' + rightSym.x);
      check(tag + '端点符号为该元素', !!leftSym && /^[A-Z][a-z]?$/.test(leftSym.s), leftSym && leftSym.s);

      /* 半球以外不再有“挤在球内”的符号 */
      const inside = texts.filter(t => /^[A-Z][a-z]?$/.test(t.s) && t.anchor === 'middle' && (t.x <= leftC + 1 || t.x >= rightC - 1));
      check(tag + '没有残留的球内符号', inside.length === 0, inside.map(t => t.s + '@' + t.x).join(','));

      /* 比例：中间原子等距 */
      if(circles.length){
        const cx = circles.map(c => parseFloat(c.getAttribute('cx'))).sort((a,b)=>a-b);
        const fr = cx.map(x => (x - leftC) / (rightC - leftC));
        const ok = fr.every(f => f > 0 && f < 1);
        check(tag + '刻度落在两端之间', ok, fr.map(f=>f.toFixed(3)).join(','));
      }
      /* 间距标注 */
      const dist = texts.filter(t => /^(a|a\/2|√[23]a(\/[248])?)$/.test(t.s)).length;
      check(tag + '有相邻间距标注', dist >= 1, dist);
      /* “半球”提示 */
      check(tag + '有半球提示文字', texts.some(t => t.s === '半球'), texts.filter(t=>t.s==='半球').length);
      /* 半球朝内：左端路径弧线扫向右侧 */
      const ld = paths.find(p => Math.abs(parseFloat(p.getAttribute('d').replace(/^M\s*/,'').split(/\s+/)[0]) - leftC) < 0.01);
      const sweep = ld ? ld.getAttribute('d').match(/A\s+\S+\s+\S+\s+0\s+0\s+(\d)/)[1] : null;
      check(tag + '左端半球朝内', sweep === '1', sweep);
    }
  }

  const fails = out.filter(o => !o.ok);
  fails.forEach(o => console.log('✗ ' + o.n + (o.d ? '  [' + o.d.slice(0,120) + ']' : '')));
  console.log('覆盖 ' + (vbtns.length * dirs.length) + ' 个展开尺（6 晶型 × 3 方向）：' + (out.length - fails.length) + '/' + out.length + ' 项通过；脚本错误 ' + errors.length);
  writeFileSync('D:/DeepSeek/chemviz/.tools/ruler-report.json', JSON.stringify({ out, errors }, null, 1));
  process.exit(fails.length ? 1 : 0);
};
run().catch(e => { console.log('异常：' + e.stack); process.exit(1); });