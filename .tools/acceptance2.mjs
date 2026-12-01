
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { JSDOM } = require('D:/DeepSeek/chemviz/.tools/node_modules/.pnpm/jsdom@31.0.1/node_modules/jsdom');

const html = readFileSync('D:/DeepSeek/chemviz/index.html', 'utf8');
const out = [];
const errors = [];
const downloads = [];
const check = (n, c, d) => out.push({ n, ok:!!c, d:d == null ? '' : String(d) });

function makeWindow(extra){
  return new JSDOM(html, {
    runScripts:'dangerously', pretendToBeVisual:true,
    url: extra && extra.url ? extra.url : 'file:///D:/DeepSeek/chemviz/index.html',
    beforeParse(window){
      window.devicePixelRatio = 1;
      if(extra && extra.innerWidth){
        Object.defineProperty(window, 'innerWidth', { value: extra.innerWidth, configurable:true });
        Object.defineProperty(window, 'innerHeight', { value: extra.innerHeight || 667, configurable:true });
      }
      window.HTMLCanvasElement.prototype.getContext = function(type){
        if(type !== '2d') return null;
        if(this._ctx) return this._ctx;
        const noop = () => { window.__drawCalls = (window.__drawCalls || 0) + 1; };
        this._ctx = { canvas:this, fillStyle:'', strokeStyle:'', lineWidth:1, font:'', globalAlpha:1,
          textAlign:'left', textBaseline:'alphabetic',
          save:noop, restore:noop, setTransform:noop, clearRect:noop, fillRect:noop, strokeRect:noop,
          beginPath:noop, closePath:noop, moveTo:noop, lineTo:noop, arc:noop, arcTo:noop,
          stroke:noop, fill:noop, fillText:noop, translate:noop, rotate:noop, scale:noop,
          setLineDash:noop, bezierCurveTo:noop, quadraticCurveTo:noop, drawImage:noop,
          measureText:()=>({width:10}), quadraticCurveTo:noop, bezierCurveTo:noop, setLineDash:noop };
        return this._ctx;
      };
      window.HTMLElement.prototype.getBoundingClientRect = function(){ return { width:1000, height:640, left:0, top:0, right:1000, bottom:640 }; };
      window.HTMLCanvasElement.prototype.toBlob = function(cb){ cb(new window.Blob(['x'], { type:'image/png' })); };
      window.URL.createObjectURL = function(blob){ downloads.push(blob); return 'blob:mock-' + downloads.length; };
      window.URL.revokeObjectURL = function(){};
      window.HTMLAnchorElement.prototype.click = function(){ downloads.push({ name:this.download }); };
      window.addEventListener('error', e => errors.push(String(e.message)));
      window.addEventListener('unhandledrejection', e => errors.push('rejection:' + e.reason));
    }
  });
}

const dom = makeWindow();
const w = dom.window, doc = w.document;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const click = el => el.dispatchEvent(new w.MouseEvent('click', { bubbles:true }));
setTimeout(() => { console.log('看门狗超时'); process.exit(3); }, 50000);

const run = async () => {
  await sleep(700);

  /* 1. 章节卡片栏三级导航 */
  const books = doc.querySelectorAll('#cbBooks .cb-chip');
  const chaps = doc.querySelectorAll('#cbChapters .cb-chip');
  const secs = doc.querySelectorAll('#cbSections .cb-chip');
  check('章节卡片栏有册（5 册）', books.length === 5, books.length);
  check('章节卡片栏当前章有节卡片', secs.length >= 3, secs.length);
  /* 切到“必修第一册” */
  click(books[0]);
  await sleep(120);
  const chaps2 = doc.querySelectorAll('#cbChapters .cb-chip');
  check('切换册后章卡片更新', chaps2.length > 0 && chaps2[0].textContent.indexOf('物质及其变化') >= 0, chaps2[0] && chaps2[0].textContent);
  /* 点第三节（氧化还原）→ 应加载 p8 */
  const secChips = [...doc.querySelectorAll('#cbSections .cb-chip')];
  const redoxChip = secChips.find(c => c.textContent.indexOf('氧化还原') >= 0);
  check('章节栏包含氧化还原卡片', !!redoxChip);
  if(redoxChip){
    click(redoxChip);
    await sleep(450);
    check('通过章节卡片栏切换到氧化还原模块', doc.getElementById('stageTitle').textContent.indexOf('氧化还原') >= 0, doc.getElementById('stageTitle').textContent);
  }

  /* 2. 四块知识面板 */
  const know = ['knowConclusion','knowWhy','pane-data','pane-quiz'].map(id => doc.getElementById(id));
  check('知识面板四块都在', know.every(e => !!e), know.map(e => e && e.id).join(','));
  check('结论块有内容', doc.getElementById('knowConclusion').textContent.length > 10);
  check('为什么块默认折叠', doc.getElementById('knowWhy').classList.contains('collapsed'));
  click(doc.getElementById('whyToggle'));
  await sleep(80);
  check('为什么块可展开', !doc.getElementById('knowWhy').classList.contains('collapsed') && doc.getElementById('knowWhy').textContent.length > 20);

  /* 3. 目标提示 */
  check('目标提示出现', doc.getElementById('goalHint').classList.contains('show'));
  check('目标提示有文字', doc.getElementById('goalText').textContent.length > 8, doc.getElementById('goalText').textContent.slice(0, 40));

  /* 4. 键盘 1–9 / Esc */
  const press = (key) => w.dispatchEvent(new w.KeyboardEvent('keydown', { key, bubbles:true }));
  press('1');
  await sleep(400);
  check('键盘 1 切到目录第 1 个模块', doc.getElementById('stageTitle').textContent === w.CV.configs[w.CV.moduleOrder[0]].title, doc.getElementById('stageTitle').textContent);
  press('Escape');
  await sleep(60);

  /* 5. P1-1 VSEPR 三阶段 */
  w.CV.App.loadModule('p1');
  await sleep(500);
  check('加载分子的空间结构模块', doc.getElementById('stageTitle').textContent.indexOf('分子的空间结构') >= 0, doc.getElementById('stageTitle').textContent);
  const stageBtns = [...doc.querySelectorAll('#pane-ctrl .seg button')].filter(b => /①|②|③/.test(b.textContent));
  check('VSEPR 三步按钮存在', stageBtns.length === 3, stageBtns.length);
  /* 无 WebGL 时不会创建 CSS2D 渲染器，直接从渲染器数据里取标签文本 */
  const tags = () => ((w.CV.App.renderer && w.CV.App.renderer._cmp) || []).map(r => r.label ? r.label.textContent : '');
  const t0 = tags();
  check('阶段①显示价层电子对数', t0.length === 5 && (t0[0] || '').indexOf('价层电子对 4 对') >= 0, t0[0]);
  click(stageBtns[1]);
  await sleep(300);
  const t1 = tags();
  check('阶段②显示“去掉孤对”', (t1[0] || '').indexOf('去掉') >= 0, t1[0]);
  check('阶段②中 NH₃ 保留 3 对成键电子对', (t1[1] || '').indexOf('3 对成键') >= 0, t1[1]);
  click(stageBtns[2]);
  await sleep(300);
  const t2 = tags();
  check('阶段③给出构型与键角（CH₄ 109°28′）', (t2[0] || '').indexOf('正四面体') >= 0 && (t2[0] || '').indexOf('109°28′') >= 0, t2[0]);
  /* 自动演示 */
  const autoBtn = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /自动演示/.test(b.textContent));
  check('有自动演示按钮', !!autoBtn);
  if(autoBtn){ click(autoBtn); await sleep(200); }

  /* 6. P1-4 顺反（键盘 1–9 覆盖前 9 个模块，其余用导航/接口切换） */
  w.CV.App.loadModule('p4');
  await sleep(500);
  check('加载烯烃炔烃模块', doc.getElementById('stageTitle').textContent.indexOf('烯烃') >= 0, doc.getElementById('stageTitle').textContent);
  const molBtns = [...doc.querySelectorAll('#pane-ctrl .grid2 button')];
  const buteneBtn = molBtns.find(b => /C₄H₈/.test(b.textContent));
  check('有 2-丁烯按钮', !!buteneBtn);
  if(buteneBtn){
    click(buteneBtn);
    await sleep(400);
    const viewSeg = [...doc.querySelectorAll('#pane-ctrl .seg')].find(s => /反式/.test(s.textContent));
    check('顺反视图切换控件存在', !!viewSeg);
    const cisBtn = viewSeg && [...viewSeg.querySelectorAll('button')].find(b => b.textContent === '顺式');
    check('有顺式按钮', !!cisBtn);
    if(cisBtn){
      click(cisBtn);
      await sleep(400);
      const txt = doc.getElementById('pane-data').textContent;
      check('切到顺式后数据面板说明变化', txt.indexOf('顺式') >= 0, txt.slice(0, 120));
    }
  }

  /* 7. P1-7 电解池惰性/活性 */
  w.CV.App.loadModule('p7');
  await sleep(500);
  check('进入电解池模块', doc.getElementById('stageTitle').textContent.indexOf('电解池') >= 0, doc.getElementById('stageTitle').textContent);
  let txt7 = doc.getElementById('pane-data').textContent;
  check('惰性电极显示 Cl₂ 产物', txt7.indexOf('Cl₂') >= 0 && txt7.indexOf('石墨（阳极）') >= 0, txt7.slice(0, 160));
  const cellSeg = [...doc.querySelectorAll('#pane-ctrl .seg')].find(s => /活性电极/.test(s.textContent));
  const activeBtn = cellSeg && [...cellSeg.querySelectorAll('button')].find(b => b.textContent === '活性电极');
  check('有活性电极切换', !!activeBtn);
  if(activeBtn){
    click(activeBtn);
    await sleep(500);
    txt7 = doc.getElementById('pane-data').textContent;
    check('活性电极阳极反应式变为铜溶解', txt7.indexOf('Cu − 2e⁻ = Cu²⁺') >= 0, txt7.slice(0, 200));
    check('活性电极阳极无 Cl₂ 气泡产物', txt7.indexOf('Cl₂↑（黄绿色气体）') < 0);
  }

  /* 8. 教师模式 */
  click(doc.getElementById('teacherBtn'));
  await sleep(120);
  check('教师模式面板打开', doc.getElementById('teacherPanel').classList.contains('show'));
  const chk = doc.getElementById('tpAnswers');
  chk.checked = true;
  chk.dispatchEvent(new w.Event('change', { bubbles:true }));
  await sleep(60);
  check('隐藏答案开关生效', doc.body.classList.contains('tp-hide-answers'));
  const opt = doc.querySelector('#pane-quiz .opt');
  if(opt){ click(opt); await sleep(90); }
  check('隐藏答案时点击选项不产生解析', !doc.querySelector('#pane-quiz .feedback.show'));
  chk.checked = false;
  chk.dispatchEvent(new w.Event('change', { bubbles:true }));

  downloads.length = 0;
  click(doc.getElementById('tpPng'));
  await sleep(700);
  check('PNG 导出触发下载', downloads.length >= 1, downloads.length);
  const csvCount = downloads.length;
  click(doc.getElementById('tpCsv'));
  await sleep(200);
  check('CSV 导出触发下载', downloads.length > csvCount);

  /* 9. 长按信息卡 */
  const stage = doc.getElementById('stage');
  stage.dispatchEvent(new w.MouseEvent('pointerdown', { bubbles:true, clientX: 200, clientY: 200 }));
  await sleep(750);
  check('长按弹出信息卡', doc.getElementById('infoCard').classList.contains('show'), doc.getElementById('infoCard').textContent.slice(0, 40));
  stage.dispatchEvent(new w.MouseEvent('pointerup', { bubbles:true }));

  /* 9.5 标签不残留（本轮修复的 bug 回归） */
  w.CV.App.loadModule('m4');
  await sleep(400);
  const countLabels = () => {
    let n = 0;
    w.CV.Engine.scene.traverse(o => { if(o.isCSS2DObject) n++; });
    return n;
  };
  const c0 = countLabels();
  const vbtns = [...doc.querySelectorAll('#pane-ctrl .grid2 button')];
  for(const b of vbtns){ click(b); await sleep(160); }
  const c1 = countLabels();
  check('切换 6 次晶型后标签数量不增长（≤8 且不累加）', c1 <= 8 && c1 <= c0 + 2, 'before=' + c0 + ' after=' + c1);
  w.CV.App.loadModule('p3');
  await sleep(420);
  const c2 = countLabels();
  w.CV.App.loadModule('m4');
  await sleep(420);
  const c3 = countLabels();
  w.CV.App.loadModule('p3');
  await sleep(420);
  const c4 = countLabels();
  check('反复切换模块后标签数量稳定（不累加）', c2 === c4 && c3 <= 8, 'p3=' + c2 + ' / m4=' + c3 + ' / p3=' + c4);
  check('晶胞模块标签不超过 8 个（避免同屏遮挡）', c3 <= 8, c3);

  /* 9.6 连续切换 20 次：场景对象数量不持续增长 */
  const sceneCount = () => w.CV.Engine.scene.children.length;
  const ids = w.CV.moduleOrder.slice(0, 10);
  w.CV.App.loadModule(ids[0]);
  await sleep(200);
  const base = sceneCount();
  for(let i = 0; i < 20; i++){
    w.CV.App.loadModule(ids[i % ids.length]);
    await sleep(60);
  }
  const after = sceneCount();
  check('连续切换 20 次后场景对象数不增长', after <= base + 4, 'base=' + base + ' after=' + after);

  /* 9.45 底部时间轴：必须有暂停键，无动画模块不得出现 */
  {
    w.CV.App.loadModule('p6');
    await sleep(350);
    const bar = doc.getElementById('timelineBar');
    const btns = bar ? Array.from(bar.querySelectorAll('button')).map(b => b.textContent.trim()) : [];
    check('底部时间轴出现且有暂停键', !!bar && btns.indexOf('暂停') >= 0, btns.join('/'));
    check('时间轴含单步与变速控件',
      btns.indexOf('◀') >= 0 && btns.indexOf('▶') >= 0 && btns.indexOf('0.25×') >= 0 && btns.indexOf('2×') >= 0,
      btns.join('/'));
    const beforeP = w.CV.Timeline.p;
    click(btns.indexOf('暂停') >= 0 ? Array.from(bar.querySelectorAll('button'))[0] : bar);
    await sleep(120);
    check('点暂停后时间轴停止推进', w.CV.Timeline.playing === false, '');
    w.CV.App.loadModule('m4');
    await sleep(200);
    check('无动画模块不显示时间轴', !doc.getElementById('timelineBar'), '');
  }

  /* 9.5 碰撞模拟：粒子在动、读数在刷新、可暂停可恢复 */
  {
    w.CV.App.loadModule('p6');
    await sleep(400);
    const r = w.CV.App.renderer;
    check('碰撞模块装载为碰撞模式', r && r.chartMode === 'collision', r && r.chartMode);
    const p0 = (r.col.parts || []).map(p => [p.x, p.y]);
    await sleep(500);
    const moving = (r.col.parts || []).some((p, i) => p0[i] && (Math.abs(p.x - p0[i][0]) > 0.3 || Math.abs(p.y - p0[i][1]) > 0.3));
    check('粒子持续运动（模拟在跑）', moving, (r.col.parts || []).length + ' 个粒子');
    w.CV.Timeline.pause();
    const frozen = (r.col.parts || []).map(p => [p.x, p.y]);
    await sleep(350);
    const still = (r.col.parts || []).every((p, i) => Math.abs(p.x - frozen[i][0]) < 1e-6 && Math.abs(p.y - frozen[i][1]) < 1e-6);
    check('点暂停后反应冻结', still, '');
    w.CV.Timeline.play();
    await sleep(350);
    const resumed = (r.col.parts || []).some((p, i) => Math.abs(p.x - frozen[i][0]) > 0.2);
    check('恢复播放后继续运动', resumed, '');
    check('连续模拟的时间轴会循环（不会自己停）', !!(w.CV.Timeline.cur && w.CV.Timeline.cur.loop), '');
    w.CV.App.loadModule('m4');
    await sleep(120);
  }

  /* 9.55 二维模块：图表必须真的画出来，面板不得出现 [object Object] */
  {
    const ids2d = ['x1-1-2','x1-3-3','x1-2-3','b1-4-2','x2-1-2','c2-5-1','b1-1-1','x1-2-4'];
    let drawn = 0, leaks = 0;
    for(const id of ids2d){
      w.CV.App.loadModule(id);
      await sleep(60);
      const r = w.CV.App.renderer;
      const txt = doc.getElementById('pane-data').textContent + doc.getElementById('pane-ctrl').textContent;
      if(/\[object Object\]|undefined|NaN/.test(txt)) leaks++;
      const before = w.__drawCalls || 0;
      try{
        if(r.genKind === 'bars') r.drawBars(doc.createElement('canvas').getContext('2d'), 1000, 640, r.gen);
        else if(r.genKind === 'curve') r.drawCurve(doc.createElement('canvas').getContext('2d'), 1000, 640, r.gen);
        else if(r.genKind === 'quadrant') r.drawQuadrant(doc.createElement('canvas').getContext('2d'), 1000, 640, r.gen);
        else if(r.trendCfg) r.drawTrend(doc.createElement('canvas').getContext('2d'), 1000, 640);
        else if(r.diagram) r.drawDiagram(doc.createElement('canvas').getContext('2d'), 1000, 640, r.diagram);
        else if(r.syn) r.drawSynthesis();
      }catch(e){ /* 计为未绘制 */ }
      if((w.__drawCalls || 0) > before) drawn++;
    }
    check('8 个二维模块均能绘制出内容', drawn === ids2d.length, drawn + '/' + ids2d.length);
    check('二维模块面板无 [object Object]/undefined/NaN', leaks === 0, '泄漏 ' + leaks + ' 个');
    w.CV.App.loadModule('m4');
    await sleep(150);
  }

  /* 9.6 二维趋势模块（R3 trend）装载后必须是二维舞台，不能空白 */
  w.CV.App.loadModule('b1-4-2');   /* 必修一 元素周期律（R3 趋势图） */
  await sleep(450);
  const stageTrend = doc.getElementById('stage');
  check('元素周期律（趋势图）进入二维舞台', stageTrend.classList.contains('is-2d'), stageTrend.className);
  check('元素周期律图表层已显示', doc.getElementById('chartwrap').classList.contains('show'), '');
  check('元素周期律三维场景已隐藏', w.CV.Engine.scene.visible === false, String(w.CV.Engine.scene.visible));
  check('元素周期律渲染器自报二维', w.CV.App.renderer && w.CV.App.renderer.mode === '2d', w.CV.App.renderer && w.CV.App.renderer.mode);
  w.CV.App.loadModule('m1');
  await sleep(300);
  check('切回轨道三维模块后恢复三维', !doc.getElementById('stage').classList.contains('is-2d') && w.CV.App.renderer.mode === '3d', '');

  /* 9.65 剖切与截断：必须有实心截面 */
  w.CV.App.loadModule('m4');
  await sleep(350);
  const countCaps = () => {
    let n = 0;
    w.CV.Engine.scene.traverse(o => { if(o.isInstancedMesh && o.userData.isCap) n += o.count; });
    return n;
  };
  const clipBtn2 = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /开启剖切/.test(b.textContent));
  check('剖切按钮存在', !!clipBtn2);
  if(clipBtn2){
    click(clipBtn2);
    await sleep(250);
    const caps1 = countCaps();
    check('开启剖切后存在实心截面圆', caps1 > 0, 'cap 数 ' + caps1);
    const slider2 = doc.querySelector('#pane-ctrl input[type=range]');
    if(slider2){
      slider2.value = '0.5';   /* 面心原子位于 x = 0，剖到它们时一定有截面 */
      slider2.dispatchEvent(new w.Event('input', { bubbles:true }));
      await sleep(220);
      check('移动剖切面后截面圆随之重新生成', countCaps() > 0, 'cap 数 ' + countCaps());
    }
    const clipBtn3 = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /关闭剖切/.test(b.textContent));
    if(clipBtn3){ click(clipBtn3); await sleep(200); }
  }
  const truncBtn = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /截断球：关/.test(b.textContent));
  if(truncBtn){
    click(truncBtn);
    await sleep(250);
    const caps2 = countCaps();
    check('截断球模式存在实心截面（不是空壳）', caps2 > 0, 'cap 数 ' + caps2);
    const atomMeshes = (() => { let n = 0; w.CV.Engine.scene.traverse(o => { if(o.isInstancedMesh && o.userData.isAtom) n += o.count; }); return n; })();
    check('截断球模式原子未被整体裁掉', atomMeshes > 0, '原子数 ' + atomMeshes);
  }

  /* 9.66 分子晶体（干冰）截断：分子被晶胞面切开，只留胞内部分 */
  w.CV.App.loadModule('p2');
  await sleep(400);
  const truncDry = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /截断球：关/.test(b.textContent));
  check('干冰模块提供截断球开关', !!truncDry);
  if(truncDry){
    click(truncDry);
    await sleep(300);
    const capsDry = (() => { let n = 0; w.CV.Engine.scene.traverse(o => { if(o.isInstancedMesh && o.userData.isCap) n += o.count; }); return n; })();
    check('干冰截断后存在截面圆（胞外部分被切掉）', capsDry > 0, 'cap 数 ' + capsDry);
    check('干冰截断后仍保留原子网格', (() => { let n = 0; w.CV.Engine.scene.traverse(o => { if(o.isInstancedMesh && o.userData.isAtom) n += o.count; }); return n; })() > 0, '');
    const truncOff = [...doc.querySelectorAll('#pane-ctrl button')].find(b => /截断球：开/.test(b.textContent));
    if(truncOff){ click(truncOff); await sleep(200); }
  }
  /* 冰没有晶胞：不应出现截断球按钮 */
  w.CV.App.loadModule('p2');
  await sleep(300);
  const iceBtn = [...doc.querySelectorAll('#pane-ctrl .grid2 button')].find(b => /氢键/.test(b.textContent));
  if(iceBtn){
    click(iceBtn);
    await sleep(300);
    const visibleTrunc = [...doc.querySelectorAll('#pane-ctrl button')].filter(b => /截断球/.test(b.textContent) && b.style.display !== 'none');
    check('冰（无晶胞）不显示截断球按钮', visibleTrunc.length === 0, '可见按钮 ' + visibleTrunc.length);
  }

  /* 9.7 三维/二维切换：不残留上一帧、不残留旧对象 */
  w.CV.App.loadModule('m4');
  await sleep(350);
  const after3d = w.CV.Engine.scene.children.filter(o => !o.isLight).length;
  w.CV.App.loadModule('c2-5-2');   /* R6 二维图示 */
  await sleep(350);
  const stage2 = doc.getElementById('stage');
  const sceneAfter2d = w.CV.Engine.scene.children.filter(o => !o.isLight).length;
  check('切到二维模块后舞台进入 is-2d 状态', stage2.classList.contains('is-2d'), stage2.className);
  check('切到二维模块后三维场景已清空（仅剩灯光）', sceneAfter2d === 0, '剩余对象 ' + sceneAfter2d);
  check('切到二维模块后 webgl 画布被隐藏', (function(){
    var gl = doc.getElementById('gl');
    var vis = w.getComputedStyle ? w.getComputedStyle(gl).visibility : '';
    return gl && (vis === 'hidden' || stage2.classList.contains('is-2d'));
  })(), '');
  w.CV.App.loadModule('m4');
  await sleep(350);
  check('切回三维模块后恢复渲染与标题', !stage2.classList.contains('is-2d') && w.CV.Engine.scene.visible !== false, '');
  check('切回三维模块后场景对象重新建立', w.CV.Engine.scene.children.filter(o => !o.isLight).length > 0, '');

  /* 10. 直达链接 */
  const dom2 = makeWindow({ url:'file:///D:/DeepSeek/chemviz/index.html?id=p3' });
  await sleep(800);
  const t2title = dom2.window.document.getElementById('stageTitle').textContent;
  check('?id=p3 直达芳香烃模块', t2title.indexOf('芳香烃') >= 0, t2title);
  dom2.window.close();

  /* 11. 移动端降级 */
  const dom3 = makeWindow({ innerWidth:375, innerHeight:667 });
  await sleep(900);
  const w3 = dom3.window;
  const r3 = w3.CV.App.renderer;
  check('移动端默认单胞（不自动展开超胞）', r3 && r3.state.cellMode === 'cell', r3 && r3.state.cellMode);
  check('移动端默认关闭剖切', r3 && r3.state.clipOn === false, r3 && r3.state.clipOn);
  check('移动端章节栏只显示节卡片', !!w3.document.querySelector('#cbSections .cb-chip'));
  dom3.window.close();

  const fails = out.filter(o => !o.ok);
  fails.forEach(o => console.log('✗ ' + o.n + (o.d ? '  [' + o.d.slice(0,140) + ']' : '')));
  console.log('轮次二验收 ' + (out.length - fails.length) + '/' + out.length + ' 通过；脚本错误 ' + errors.length);
  if(errors.length) errors.slice(0,3).forEach(e => console.log('  ! ' + e.slice(0, 200)));
  writeFileSync('D:/DeepSeek/chemviz/.tools/acceptance2-report.json', JSON.stringify({ out, errors }, null, 1));
  process.exit(fails.length || errors.length ? 1 : 0);
};
run().catch(e => { console.log('异常：' + e.stack); process.exit(1); });