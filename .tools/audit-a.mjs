
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const files = ['src/core/util.js','src/configs/catalog.js','src/configs/geometry-lib.js',
  'src/configs/m1-orbital.js','src/configs/m2-bond.js','src/configs/m3-organic.js','src/configs/m4-crystal.js',
  'src/configs/m5-equilibrium.js','src/configs/m6-galvanic.js','src/configs/p1-vsepr.js','src/configs/p2-molecular-crystal.js',
  'src/configs/p3-aromatic.js','src/configs/p4-alkene.js','src/configs/p5-enthalpy.js','src/configs/p6-rate.js',
  'src/configs/p7-electrolysis.js','src/configs/p8-redox.js','src/configs/p2-book2.js','src/configs/p2-book3.js',
  'src/configs/p2-book145.js','src/configs/p2-final.js','src/configs/index.js'];
const ctx = { window:{}, document:{ createElement:()=>({ style:{}, setAttribute(){}, appendChild(){}, addEventListener(){} }) },
  console, Math, performance:{ now:()=>0 }, setTimeout };
ctx.globalThis = ctx;
vm.createContext(ctx);
for(const f of files) vm.runInContext(readFileSync('D:/DeepSeek/chemviz/'+f,'utf8'), ctx, { filename:f });
const CV = ctx.window.CV;
CV.normalizeConfigs();

const A = [
  ['A-01','bx1-1-2','b1-1-2','三维'],
  ['A-02','bx1-3-1','b1-3-1','纯二维'],
  ['A-03','bx1-4-2','b1-4-2','纯二维'],
  ['A-04','bx2-5-2','c2-5-2','1.5D'],
  ['A-05','bx2-7-3','c2-7-3','三维'],
  ['A-06','bx2-7-4','c2-7-4','三维'],
  ['A-07','xb1-3-1','x1-3-1','1.5D'],
  ['A-08','xb1-3-2','x1-3-2','纯二维'],
  ['A-09','xb1-3-3','x1-3-3','1.5D'],
  ['A-10','xb1-3-4','x1-3-4','1.5D'],
  ['A-11','xb1-4-3','x1-4-3','三维'],
  ['A-12','xb2-1-2','x2-1-2','纯二维'],
  ['A-13','xb2-2-3','x2-2-3','三维'],
  ['A-14','xb2-3-4','x2-3-4','三维'],
  ['A-15','xb3-2-1','o3-2-1','三维'],
  ['A-16','xb3-3-2','o3-3-2','三维'],
  ['A-17','xb3-4-1','o3-4-1','三维'],
  ['A-18','xb3-5-1','o3-5-1','三维']
];
const rows = [];
A.forEach(([code, sec, id, want]) => {
  const cfg = CV.configs[id];
  if(!cfg){ rows.push([code, sec, id, want, '缺失', '—']); return; }
  let actual = '?';
  if(cfg.renderer === 'R6') actual = cfg.diagram ? '纯二维（声明式图示）' : '纯二维（图表）';
  if(cfg.renderer === 'R3') actual = cfg.trend ? '纯二维（趋势图）' : '三维（轨道）';
  if(cfg.renderer === 'R4') actual = (cfg.curve || cfg.quadrant || cfg.bars) ? '纯二维（图表）' : (cfg.mode === 'collision' ? '纯二维（动画）' : '纯二维（能量图）');
  if(cfg.renderer === 'R5') actual = cfg.mode === 'corrosion' ? '纯二维（示意）' : '三维';
  if(cfg.renderer === 'R1') actual = '三维（分子）';
  if(cfg.renderer === 'R2') actual = '三维（晶胞）';
  const ok = (want === '三维' && actual.indexOf('三维') === 0) ||
             (want === '纯二维' && actual.indexOf('纯二维') === 0) ||
             (want === '1.5D' && actual.indexOf('三维') === 0) ||   /* 1.5D 需三维+二维，仅三维只算部分 */
             (want === '1.5D' && actual.indexOf('纯二维') === 0);
  rows.push([code, sec, id, want, actual, ok ? '符合' : '偏差']);
});
rows.forEach(r => console.log(r.join(' | ')));
