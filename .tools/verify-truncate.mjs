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
const scale = 3, half = scale / 2;

/* 世界坐标：分数坐标按 (f-0.5)*scale 换算；笛卡尔坐标直接使用 */
function world(a){
  if(a.pos) return a.pos.slice();
  if(a.frac) return [(a.frac[0]-0.5)*scale, (a.frac[1]-0.5)*scale, (a.frac[2]-0.5)*scale];
  return null;
}
function radiusOf(v, el){
  const ws = v.worldScale != null ? v.worldScale : scale;
  return (v.radii[el] || 0.28) * ws;
}

const variants = [];
['m4','p2','b1-3-2','c2-5-3','x2-3-1'].forEach(id => {
  const c = CV.configs[id];
  if(c && c.variants) c.variants.forEach(v => variants.push([id + '/' + v.key, v]));
});

let fails = 0, checks = 0;
function check(name, ok, detail){ checks++; if(!ok){ fails++; console.log('✗ ' + name + (detail ? '  ' + detail : '')); } }

variants.filter(([, v]) => v.lattice && v.lattice.cell).forEach(([name, v]) => {
  let cut = 0, outside = 0, total = 0;
  v.atoms.forEach(a => {
    const p = world(a);
    if(!p) return;
    total++;
    const r = radiusOf(v, a.el);
    /* 中心是否在晶胞外（分子晶体允许分子跨越胞界） */
    if(Math.abs(p[0]) > half + 1e-6 || Math.abs(p[1]) > half + 1e-6 || Math.abs(p[2]) > half + 1e-6) outside++;
    [0,1,2].forEach(ax => {
      [1,-1].forEach(sg => {
        const d = sg * p[ax] + half;   /* 法线朝内、常数 +half */
        if(d > -r && d < r) cut++;
      });
    });
  });
  check(name + ' 存在被晶胞面切到的原子（截断才有意义）', cut > 0, 'cut=' + cut);
  check(name + ' 原子总数合理', total > 0, 'total=' + total);
});

/* 冰没有晶胞：不提供截断 */
const ice = CV.configs.p2.variants.find(v => v.key === 'ice');
check('冰（无晶胞）不提供截断球', !(ice.lattice && ice.lattice.cell), '');

/* 分子晶体（干冰）允许分子跨越胞界，但必须有原子被切到 */
const dry = CV.configs.p2.variants.find(v => v.key === 'dryice');
check('干冰在截断模式下有原子被晶胞面切到', (function(){
  let cut = 0;
  dry.atoms.forEach(a => {
    const p = world(a), r = radiusOf(dry, a.el);
    [0,1,2].forEach(ax => [1,-1].forEach(sg => { const d = sg*p[ax] + half; if(d > -r && d < r) cut++; }));
  });
  return cut > 0;
})(), '');

console.log('截断几何检查：' + (checks - fails) + '/' + checks + ' 项通过');
if(fails) process.exitCode = 1;
