
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');

const LOG = 'D:/DeepSeek/chemviz/.tools/smoke-run.log';
try{ writeFileSync(LOG, ''); }catch(e){ try{ process.stdout.write('log write denied: ' + e.message + '\n'); }catch(e2){} }
const log = (m) => { try{ appendFileSync(LOG, m + '\n'); }catch(e){} try{ process.stdout.write(m + '\n'); }catch(e2){} };

const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const errors = [];
const consoleErrors = [];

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
        measureText:()=>({width:10}), quadraticCurveTo:noop, bezierCurveTo:noop, setLineDash:noop, ellipse:noop, rect:noop };
      return this._ctx;
    };
    window.addEventListener('error', e => errors.push(String(e.error && e.error.stack || e.message)));
    window.addEventListener('unhandledrejection', e => errors.push('rejection:' + e.reason));
    const origRAF = window.requestAnimationFrame;
    window.requestAnimationFrame = function(fn){
      return origRAF.call(window, function(t){ try { fn(t); } catch(err){ errors.push('raf:' + (err && err.stack || err)); } });
    };
    const origErr = window.console.error;
    window.console.error = function(){ consoleErrors.push([...arguments].join(' ')); };
  }
});

const w = dom.window;
const doc = w.document;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const results = [];
const check = (name, cond, detail) => { results.push({ name, ok: !!cond, detail: detail == null ? '' : String(detail) }); };
const click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));

const finish = () => {
  const failed = results.filter(r => !r.ok);
  const fatal = errors.filter(e => !/WebGL|webgl/.test(e));
  failed.forEach(r => log('✗ ' + r.name + (r.detail ? '  [' + r.detail.slice(0, 100) + ']' : '')));
  log('RESULT ' + (results.length - failed.length) + '/' + results.length + ' 通过；脚本错误 ' + fatal.length + ' 条；console.error ' + consoleErrors.length + ' 条');
  if(consoleErrors.length) log('console.error: ' + consoleErrors.slice(0,3).join(' | '));
  if(errors.length) log('错误: ' + errors.slice(0,3).join(' | ').slice(0, 600));
  const ok = failed.length === 0 && fatal.length === 0 && consoleErrors.length === 0;
  console.log('RESULT ' + (results.length - failed.length) + '/' + results.length + ' 通过；错误 ' + fatal.length);
  process.exit(ok ? 0 : 1);
};


const main = async () => {
  await sleep(700);
  log('STEP 首屏');
  const title0 = doc.getElementById('stageTitle').textContent;
  check('首屏模块标题：' + title0, /金属晶体/.test(title0));
  check('目录 60 节', doc.querySelectorAll('.sec').length === 60, doc.querySelectorAll('.sec').length);
  check('可交互节数 = 模块数', doc.querySelectorAll('.sec.live').length === w.CV.moduleOrder.length,
    doc.querySelectorAll('.sec.live').length + ' / ' + w.CV.moduleOrder.length);

  const mods = w.CV.moduleOrder.map(id => [id, w.CV.configs[id].title]);
  const snap = {};
  for(const [id, expect] of mods){
    const btn = doc.querySelector('.sec[data-mod="' + id + '"]');
    check(id + ' 目录入口存在', !!btn);
    if(!btn) continue;
    click(btn);
    await sleep(450);
    const t = doc.getElementById('stageTitle').textContent;
    check(id + ' 标题为 ' + expect + '（实际 ' + t + '）', t.indexOf(expect) >= 0);
    check(id + ' 操作面板非空', doc.getElementById('pane-ctrl').children.length > 0);
    check(id + ' 数据面板非空', doc.getElementById('pane-data').children.length > 0);
    const opts = doc.querySelectorAll('#pane-quiz .opt');
    check(id + ' 随堂题 4 选项', opts.length === 4, opts.length);
    if(opts.length === 4){
      const ans = w.CV.configs[id].quiz.answer;
      const pick = ans === 0 ? 1 : 0;  /* 故意答错，检查“错在哪一步” */
      click(opts[pick]);
      await sleep(80);
      const fb = doc.querySelector('#pane-quiz .feedback');
      const txt = fb ? fb.textContent : '';
      check(id + ' 答题后给出解析', /回答正确|错在哪一步/.test(txt), txt.slice(0, 50));
      const replay = doc.querySelector('#pane-quiz .feedback .btn');
      if(replay) click(replay);
    }
    snap[id] = {
      ctrl: doc.getElementById('pane-ctrl').innerHTML.length,
      data: doc.getElementById('pane-data').innerHTML.length,
      chart: doc.getElementById('chartwrap').classList.contains('show'),
      mini: doc.getElementById('miniviews').children.length
    };
  }
  log('SNAP ' + JSON.stringify(snap));

  log('STEP M4 交互');
  click(doc.querySelector('.sec[data-mod="m4"]'));
  await sleep(450);
  check('三视图缩略图 3 个', doc.getElementById('miniviews').children.length === 3, doc.getElementById('miniviews').children.length);

  const variantBox = doc.querySelector('#pane-ctrl .grid2');
  const vBtns = variantBox ? [...variantBox.querySelectorAll('button')] : [];
  check('六个晶型按钮', vBtns.length === 6, vBtns.length);
  for(let i = 0; i < vBtns.length; i++){
    click(vBtns[i]);
    await sleep(150);
    const txt = doc.getElementById('pane-data').textContent;
    check('晶型 ' + i + ' 面板联动', /配位数/.test(txt) && /空间利用率/.test(txt) && /最近邻距离/.test(txt));
  }

  const segs = [...doc.querySelectorAll('#pane-ctrl .seg')];
  const diagSeg = segs.find(s => /体对角线/.test(s.textContent));
  check('对角线分段控件存在', !!diagSeg);
  if(diagSeg){
    for(const label of ['棱','面对角线','体对角线']){
      const b = [...diagSeg.querySelectorAll('button')].find(x => x.textContent === label);
      check('对角线按钮 ' + label, !!b);
      if(b){ click(b); await sleep(200); }
      const ruler = doc.getElementById('ruler');
      check('展开尺显示（' + label + '）', ruler.classList.contains('show'));
      const svg = ruler.querySelector('svg');
      check('展开尺 SVG 存在（' + label + '）', !!svg);
      if(svg){
        const texts = [...svg.querySelectorAll('text')].map(t => t.textContent);
        check('展开尺有间距标注（' + label + '）', texts.some(t => /^(a|a\/2|√[23]a(\/[248])?)$/.test(t.trim())), texts.join('/').slice(0, 80));
        check('展开尺两端为半球（' + label + '）', svg.querySelectorAll('path').length === 2, svg.querySelectorAll('path').length);
      }
    }
  }

  log('STEP 剖切');
  const clipBtn = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /开启剖切/.test(b.textContent));
  check('剖切按钮存在', !!clipBtn);
  if(clipBtn){
    click(clipBtn);
    await sleep(150);
    const txt = doc.getElementById('pane-data').textContent;
    check('剖切后面板仍完整', /配位数/.test(txt));
    const slider = doc.querySelector('#pane-ctrl input[type=range]');
    check('剖切滑块存在', !!slider);
    if(slider){
      slider.value = '0.2';
      slider.dispatchEvent(new w.Event('input', { bubbles: true }));
      await sleep(120);
      check('滑块 change 后可继续渲染', doc.getElementById('pane-ctrl').children.length > 0);
    }
  }

  log('STEP 移动端元素');
  check('移动端悬浮按钮', !!doc.getElementById('fabNav') && !!doc.getElementById('fabPanel'));
  check('视口 meta 存在', !!doc.querySelector('meta[name="viewport"]'));

  log('STEP 结束');
  await sleep(200);
  finish();
};

main().catch(e => { log('异常：' + (e && e.stack || e)); process.exit(1); });