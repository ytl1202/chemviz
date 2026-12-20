/* ============================================================
   构建脚本：把样式、three.js、各渲染器与配置打包成单文件 index.html
   用法：node build.mjs
   ============================================================ */
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname.replace(/^\//, ''));
const read = (p) => readFileSync(path.join(root, p), 'utf8');

function toGlobal(src, names){
  let out = src;
  out = out.replace(/^import\s*\{[^}]*\}\s*from\s*'three';/m, (m) => {
    const list = m.match(/\{([\s\S]*?)\}/)[1].split(',').map(s => s.trim()).filter(Boolean);
    return 'const { ' + list.join(', ') + ' } = THREE;';
  });
  out = out.replace(/^export\s*\{[^}]*\};?/m, names.map(n => 'window.' + n + ' = ' + n + ';').join('\n'));
  return '(function(){ "use strict";\n' + out + '\n})();';
}

const css = read('src/styles.css');
let three = read('src/vendor/three.min.js');
/* three r150+ 的 UMD 构建会打印一条“已弃用”的 console.warn；单文件教学页要求控制台干净，这里移除该提示（不影响任何功能） */
/* 保留逗号表达式结构，只把 console.warn 换成 void，避免删出语法错误 */
three = three.replace(/console\.warn\('Scripts/, "void ('Scripts");

const css2d = toGlobal(read('src/vendor/CSS2DRenderer.esm.js'), ['CSS2DObject', 'CSS2DRenderer']);
const orbit = toGlobal(read('src/vendor/OrbitControls.esm.js'), ['OrbitControls']);

const files = [
  'src/core/util.js',
  'src/configs/geometry-lib.js',
  'src/configs/derivation-lib.js',
  'src/configs/symbol-codes.js',
  'src/configs/symbol-bank.js',
  'src/configs/lab-data.js',
  'src/core/ui.js',
  'src/core/derivation.js',
  'src/core/timeline.js',
  'src/core/symbol-judge.js',
  'src/core/symbol-ui.js',
  'src/core/lab-ui.js',
  'src/core/engine.js',
  'src/configs/catalog.js',
  'src/configs/m1-orbital.js',
  'src/configs/m2-bond.js',
  'src/configs/m3-organic.js',
  'src/configs/m4-crystal.js',
  'src/configs/m5-equilibrium.js',
  'src/configs/m6-galvanic.js',
  'src/configs/p1-vsepr.js',
  'src/configs/p2-molecular-crystal.js',
  'src/configs/p3-aromatic.js',
  'src/configs/p4-alkene.js',
  'src/configs/p5-enthalpy.js',
  'src/configs/p6-rate.js',
  'src/configs/p7-electrolysis.js',
  'src/configs/p8-redox.js',
  'src/configs/p2-book2.js',
  'src/configs/p2-book3.js',
  'src/configs/p2-book145.js',
  'src/configs/p2-final.js',
  'src/configs/poly-reactions.js',
  'src/configs/index.js',
  'src/renderers/R1.js',
  'src/renderers/R2.js',
  'src/renderers/R3.js',
  'src/renderers/R4.js',
  'src/renderers/R5.js',
  'src/renderers/R6.js',
  'src/renderers/R6-tyndall.js',
  'src/renderers/R8.js',
  'src/core/app.js',
  'src/core/selftest.js',
  'src/core/main.js'
];
const app = files.map(f => '/* ==== ' + f + ' ==== */\n' + read(f)).join('\n');

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>ChemViz · 化学立体课堂</title>
<meta name="description" content="面向高中化学课堂的三维可视化教学应用，覆盖人教版必修与选择性必修的核心结构知识点。">
<style>
${css}
</style>
</head>
<body>
<div id="app">
  <header class="topbar">
    <div class="brand"><b>Chem<span>Viz</span></b><em>化学立体课堂</em></div>
    <div class="crumb" id="crumb">正在载入…</div>
    <div class="tools">
      <span class="offline-badge" id="offlineBadge" style="display:none">离线模式</span>
      <button class="icon-btn" id="teacherBtn" title="教师模式">师</button>
      <button class="icon-btn" id="helpBtn" title="操作说明">？</button>
    </div>
  </header>

  <div class="chapterbar" id="chapterbar">
    <div class="cb-group"><span class="cb-label">册</span><div class="cb-chips" id="cbBooks"></div></div>
    <div class="cb-group"><span class="cb-label">章</span><div class="cb-chips" id="cbChapters"></div></div>
    <div class="cb-group"><span class="cb-label">节</span><div class="cb-chips" id="cbSections"></div></div>
  </div>

  <nav class="nav" id="nav">
    <div class="nav-head">
      <h2>教材目录（人教版 2019）</h2>
      <input class="nav-search" id="navSearch" placeholder="搜索章节或知识点" aria-label="搜索章节">
    </div>
    <div class="nav-body" id="navBody"></div>
    <div class="nav-foot">14 个模块可交互，其余节保留目录位置。</div>
  </nav>

  <main class="stage" id="stage">
    <canvas id="gl"></canvas>
    <div id="labels"></div>
    <div class="corner-title">
      <div class="path" id="stagePath"></div>
      <div class="ttl" id="stageTitle"></div>
      <div class="sub" id="stageSub"></div>
    </div>
    <div class="viewbar" id="viewbar">
      <button data-view="iso">等轴</button>
      <button data-view="front">正视</button>
      <button data-view="top">俯视</button>
      <button data-view="side">侧视</button>
    </div>
    <div class="stage-fade" id="stageFade"></div>
    <div class="goal-hint" id="goalHint"><b>本模块要回答</b><span id="goalText"></span></div>
    <div class="conclusion" id="conclusion"></div>
    <div class="miniviews" id="miniviews"></div>
    <div class="ruler-wrap" id="ruler"></div>
    <div class="chart-wrap" id="chartwrap"><canvas id="chart"></canvas></div>
    <div class="info-card" id="infoCard"></div>
    <div class="mobile-fab left"><button class="fab" id="fabNav" title="打开目录">目录</button></div>
    <div class="mobile-fab right"><button class="fab" id="fabPanel" title="打开面板">面板</button></div>
  </main>

  <aside class="side" id="side">
    <div class="side-body" id="sideBody">
      <section class="opsec" id="opsec">
        <button class="opsec-h" id="opsecH">操作与设置<span class="arw">▾</span></button>
        <div class="opsec-body" id="pane-ctrl"></div>
      </section>
      <div class="know" id="knowPane">
        <div class="kcard">
          <h3>结论</h3>
          <div class="kcard-body" id="knowConclusion"></div>
        </div>
        <div class="kcard">
          <button class="kcard-h" id="whyToggle">为什么（展开推理链）<span>▾</span></button>
          <div class="kcard-body collapsed" id="knowWhy"></div>
        </div>
        <div class="kcard">
          <h3>量化证据</h3>
          <div class="kcard-body" id="pane-data"></div>
        </div>
        <div id="pane-quiz"></div>
      </div>
    </div>
  </aside>
  <div class="scrim" id="scrim"></div>
</div>

<div class="teacher-panel" id="teacherPanel">
  <div class="tp-head">教师模式</div>
  <label class="tp-row"><input type="checkbox" id="tpAnswers"><span>隐藏随堂题答案与解析</span></label>
  <button class="tp-btn" id="tpPng">导出当前视角 PNG</button>
  <button class="tp-btn" id="tpCsv">导出模块清单 CSV</button>
  <div class="tp-group-h">课堂工具</div>
  <button class="tp-btn" id="btnClassroom">课堂模式</button>
  <button class="tp-btn" id="btnLowSpec">低配模式</button>
  <button class="tp-btn" id="btnHandout">导出讲义（打印）</button>
  <div class="tp-note">PNG 含三维画面与标注；讲义 = 视图截图 + 数值表 + 随堂题，单页可打印。</div>
</div>

<div class="toast" id="toast"></div>

<script>
/* ===== three.js r157（UMD 构建，已内联，离线可用） ===== */
${three}
</script>
<script>
/* ===== three.js 官方附加模块 CSS2DRenderer / OrbitControls（MIT） ===== */
${css2d}
${orbit}
</script>
<script>
/* ===== ChemViz 应用代码 ===== */
${app}
</script>
</body>
</html>`;

/* 允许输出到指定路径（沙箱可能不允许子进程直接写工作区，由外壳拷贝） */
const outPath = process.argv[2] || path.join(root, 'index.html');
writeFileSync(outPath, html, 'utf8');
const kb = (statSync(outPath).size / 1024).toFixed(1);
console.log('已生成 ' + outPath + '，大小 ' + kb + ' KB');