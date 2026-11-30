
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
        save:noop, restore:noop, setTransform:noop, clearRect:noop, fillRect:noop, strokeRect:noop,
        beginPath:noop, closePath:noop, moveTo:noop, lineTo:noop, arc:noop, arcTo:noop,
        stroke:noop, fill:noop, fillText:noop, translate:noop, rotate:noop, scale:noop,
        measureText:()=>({width:10}), quadraticCurveTo:noop, bezierCurveTo:noop, setLineDash:noop };
      return this._ctx;
    };
    window.addEventListener('error', e => errors.push(String(e.message)));
  }
});
const w = dom.window, doc = w.document;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles:true }));
const out = [];
const check = (n, c, d) => out.push({ n, ok:!!c, d:d == null ? '' : String(d) });

setTimeout(() => { console.log('看门狗超时'); process.exit(3); }, 45000);

const run = async () => {
  await sleep(600);

  /* ---- M3 键角测量读数为 109°28′ ---- */
  click(doc.querySelector('.sec[data-mod="m3"]'));
  await sleep(400);
  const measureBtn = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /开始测量/.test(b.textContent));
  check('M3 有“开始测量”按钮', !!measureBtn);
  if(measureBtn){
    click(measureBtn);
    await sleep(250);
    const readout = doc.getElementById('angleReadout');
    check('甲烷键角读数为 109°28′', readout && /109°28′/.test(readout.textContent), readout && readout.textContent);
    const dataTxt = doc.getElementById('pane-data').textContent;
    check('数据面板同步显示实测键角', /109°28′/.test(dataTxt), dataTxt.slice(0, 120));
  }
  /* 切到乙烯，键角应为 120° */
  const molBtns = [...doc.querySelectorAll('#pane-ctrl .grid2 button')];
  const c2h4Btn = molBtns.find(b => /C₂H₄/.test(b.textContent));
  check('M3 可一键切到乙烯', !!c2h4Btn);
  if(c2h4Btn){
    click(c2h4Btn); await sleep(250);
    const facts = doc.getElementById('pane-data').textContent;
    check('乙烯面板显示 120°', /120°/.test(facts), facts.slice(0, 100));
  }
  /* 苯：大 π 键标注 */
  const c6h6Btn = [...doc.querySelectorAll('#pane-ctrl .grid2 button')].find(b => /C₆H₆/.test(b.textContent));
  if(c6h6Btn){
    click(c6h6Btn); await sleep(300);
    /* 无 WebGL 时不会创建 CSS2D 渲染器，因此直接遍历场景图检查标注对象 */
    const labels = [];
    w.CV.Engine.scene.traverse(o => { if(o.isCSS2DObject && o.element) labels.push(o.element.textContent); });
    check('苯显示大 π 键标注（6 个 p 轨道离域）', labels.some(t => /6 个 p 轨道离域/.test(t)), labels.join('|'));
  }

  /* ---- M4：剖切计数与展开尺比例 ---- */
  click(doc.querySelector('.sec[data-mod="m4"]'));
  await sleep(400);
  const clipBtn = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /开启剖切/.test(b.textContent));
  if(clipBtn){ click(clipBtn); await sleep(200); }
  const cutText = () => {
    const t = doc.getElementById('pane-data').textContent;
    const m = t.match(/被截面穿过的原子(\d+)\s*个/);
    return m ? parseInt(m[1], 10) : null;
  };
  const c0 = cutText();
  check('剖切面板显示“被截面穿过的原子”', c0 != null, doc.getElementById('pane-data').textContent.slice(0, 160));
  const slider = doc.querySelector('#pane-ctrl input[type=range]');
  if(slider){
    const seen = new Set();
    for(const v of ['0.05','0.35','0.65','0.95']){
      slider.value = v;
      slider.dispatchEvent(new w.Event('input', { bubbles:true }));
      await sleep(160);
      seen.add(cutText());
    }
    check('截面原子数随滑块变化', seen.size > 1, [...seen].join(','));
  }

  /* 展开尺比例：CaF2 体对角线（间距 √3a/4 与 √3a/2 混合） */
  const variantBtns = [...doc.querySelectorAll('#pane-ctrl .grid2 button')];
  const caf2Btn = variantBtns.find(b => /CaF₂/.test(b.textContent));
  check('存在 CaF₂ 晶型按钮', !!caf2Btn);
  if(caf2Btn){
    click(caf2Btn); await sleep(250);
    const diagSeg = [...doc.querySelectorAll('#pane-ctrl .seg')].find(s => /体对角线/.test(s.textContent));
    const bodyBtn = [...diagSeg.querySelectorAll('button')].find(b => b.textContent === '体对角线');
    click(bodyBtn); await sleep(300);
    const svg = doc.querySelector('#ruler svg');
    const paths = [...svg.querySelectorAll('path')];
    const circles = [...svg.querySelectorAll('circle')];
    check('CaF₂ 体对角线有两个半球端点', paths.length === 2, paths.length);
    check('CaF₂ 体对角线有 2 个中间原子', circles.length === 2, circles.length);
    /* 从半球 d 属性里取出端点 x，计算像素比例 */
    const xOf = (d) => parseFloat(d.replace(/^M\s*/, '').split(/\s+/)[0]);
    const raw = [xOf(paths[0].getAttribute('d')), xOf(paths[1].getAttribute('d'))].sort((p,q)=>p-q);
    /* 半球平面落在球心上：路径起点就是该端原子的球心 */
    const leftC = raw[0], rightC = raw[1];
    const span = rightC - leftC;
    const cx = circles.map(c => parseFloat(c.getAttribute('cx'))).sort((a,b)=>a-b);
    const f1 = (cx[0] - leftC) / span;
    const f2 = (cx[1] - leftC) / span;
    check('展开尺刻度与三维距离成比例（误差<2%：0.25 / 0.75）',
      Math.abs(f1 - 0.25) / 0.25 < 0.02 && Math.abs(f2 - 0.75) / 0.75 < 0.02,
      'f1=' + f1.toFixed(4) + ' f2=' + f2.toFixed(4));
    const texts = [...svg.querySelectorAll('text')].map(t => t.textContent);
    check('展开尺同时标注 √3a/4 与 √3a/2', texts.includes('√3a/4') && texts.includes('√3a/2'), texts.join('/'));
  }

  /* ---- M6：电极反应式随电子流高亮 ---- */
  click(doc.querySelector('.sec[data-mod="m6"]'));
  await sleep(500);
  const eqs = [doc.getElementById('eq-0'), doc.getElementById('eq-1')];
  check('M6 两条电极反应式存在', eqs[0] && eqs[1], eqs.map(e => e && e.textContent).join(' | '));
  let highlighted = false;
  for(let i = 0; i < 20; i++){
    await sleep(120);
    if(eqs.some(e => e && e.classList.contains('active'))){ highlighted = true; break; }
  }
  check('电子流动时电极反应式高亮', highlighted);
  /* 切到双液 */
  const cellSeg = [...doc.querySelectorAll('#pane-ctrl .seg')].find(s => /单液/.test(s.textContent));
  const doubleBtn = [...cellSeg.querySelectorAll('button')].find(b => b.textContent === '双液');
  if(doubleBtn){
    click(doubleBtn); await sleep(400);
    const txt = doc.getElementById('pane-data').textContent;
    check('双液电池显示盐桥与 Cu²⁺ 正极反应', /盐桥/.test(txt) && /Cu²⁺ \+ 2e⁻ = Cu/.test(txt), txt.slice(0, 160));
  }

  /* ---- M5：K 与曲线同步 ---- */
  click(doc.querySelector('.sec[data-mod="m5"]'));
  await sleep(400);
  const m5txt = doc.getElementById('pane-data').textContent;
  check('M5 显示 K = c²(NO₂)/c(N₂O₄)', /K = c²\(NO₂\) \/ c\(N₂O₄\)/.test(m5txt), m5txt.slice(0, 100));
  check('M5 图表已启用', doc.getElementById('chartwrap').classList.contains('show'));

  const fails = out.filter(o => !o.ok);
  fails.forEach(o => console.log('✗ ' + o.n + (o.d ? '  [' + o.d.slice(0,120) + ']' : '')));
  console.log('验收断言 ' + (out.length - fails.length) + '/' + out.length + ' 通过；脚本错误 ' + errors.length);
  writeFileSync('D:/DeepSeek/chemviz/.tools/acceptance-report.json', JSON.stringify({ out, errors }, null, 1));
  process.exit(fails.length ? 1 : 0);
};
run().catch(e => { console.log('异常：' + e.stack); process.exit(1); });