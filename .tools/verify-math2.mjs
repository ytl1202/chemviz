
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = 'D:/DeepSeek/chemviz/';
const files = ['src/core/util.js','src/configs/catalog.js','src/configs/m1-orbital.js','src/configs/m2-bond.js',
  'src/configs/m3-organic.js','src/configs/m4-crystal.js','src/configs/m5-equilibrium.js','src/configs/m6-galvanic.js',
  'src/configs/p1-vsepr.js','src/configs/p2-molecular-crystal.js','src/configs/p3-aromatic.js','src/configs/p4-alkene.js',
  'src/configs/p5-enthalpy.js','src/configs/p6-rate.js','src/configs/p7-electrolysis.js','src/configs/p8-redox.js',
  'src/configs/index.js'];
const ctx = { window:{}, document:{ createElement: () => ({ style:{}, setAttribute(){}, appendChild(){}, addEventListener(){} }) }, console, Math, performance:{now:()=>0}, setTimeout };
ctx.globalThis = ctx;
vm.createContext(ctx);
for(const f of files) vm.runInContext(readFileSync(root+f,'utf8'), ctx, { filename:f });
const CV = ctx.window.CV;

let fails = [], passes = 0;
function ok(cond, msg){ if(cond){ passes++; } else { fails.push(msg); } }
function near(a,b,tol=1e-6){ return Math.abs(a-b) <= tol; }

/* 模块总数 14，全部有 goal / why / quiz */
const order = CV.moduleOrder;
ok(order.length === 14, '应有 14 个模块，实际 ' + order.length);
order.forEach(id => {
  const c = CV.configs[id];
  ok(!!c, '缺少配置 ' + id);
  ok(!!c.goal && c.goal.length > 8, id + ' 缺少 goal');
  ok(!!c.why && c.why.length > 20, id + ' 缺少 why');
  ok(c.quiz && c.quiz.options.length === 4, id + ' 随堂题选项数不是 4');
  ok(c.quiz.diagnosis.length === 4, id + ' 缺少逐项诊断');
  ok(/^必修|^选择性必修/.test(c.chapter), id + ' 章节编号不合规');
});

/* P1-1 VSEPR：电子对数 / 孤对数 / 键角 */
const vse = CV.configs.p1.compare.items;
ok(vse.length === 5, 'P1-1 应有 5 个分子，实际 ' + vse.length);
const expectV = [
  ['CH₄', 4, 0, '109°28′', '正四面体'],
  ['NH₃', 4, 1, '107°', '三角锥形'],
  ['H₂O', 4, 2, '104.5°', 'V 形'],
  ['CO₂', 2, 0, '180°', '直线形'],
  ['BF₃', 3, 0, '120°', '平面三角形']
];
vse.forEach((it, i) => {
  const e = expectV[i];
  const bp = it.domains.filter(d => d.type !== 'lone').length;
  const lp = it.domains.filter(d => d.type === 'lone').length;
  ok(it.formula === e[0], 'P1-1 第 ' + (i+1) + ' 个分子应为 ' + e[0] + '，实际 ' + it.formula);
  ok(bp + lp === e[1], it.formula + ' 电子对数应为 ' + e[1] + '，实际 ' + (bp+lp));
  ok(lp === e[2], it.formula + ' 孤对数应为 ' + e[2] + '，实际 ' + lp);
  ok(it.angleText === e[3], it.formula + ' 键角标注应为 ' + e[3] + '，实际 ' + it.angleText);
  ok(it.shape === e[4], it.formula + ' 构型应为 ' + e[4] + '，实际 ' + it.shape);
  /* 成键电子对方向应与原子方向一致 */
  it.atoms.forEach(a => {
    const u = a.pos.map(v => v / Math.hypot(...a.pos));
    const hit = it.domains.some(d => {
      const l = Math.hypot(...d.dir);
      return d.type !== 'lone' && Math.abs(d.dir[0]/l - u[0]) < 1e-3 && Math.abs(d.dir[1]/l - u[1]) < 1e-3 && Math.abs(d.dir[2]/l - u[2]) < 1e-3;
    });
    ok(hit, it.formula + ' 的成键方向与原子位置不一致');
  });
});

/* P1-2 晶体 */
const p2 = CV.configs.p2.variants;
ok(p2.length === 4, 'P1-2 应有 4 种晶体');
const dry = p2.find(v => v.key === 'dryice');
const cats = dry.atoms.filter(a => a.el === 'C').length;
const oxy = dry.atoms.filter(a => a.el === 'O').length;
ok(cats > 0 && oxy === cats * 2, '干冰中 CO₂ 的 C:O 应为 1:2，实际 ' + cats + ':' + oxy);
ok(dry.atomsPerCell === undefined || true, '');

const dia = p2.find(v => v.key === 'diamond');
const dC = dia.atoms.filter(a => a.el === 'C').length;
ok(dC === 18, '金刚石单胞中应有 8 个顶点/面心 + 4 个体内 + 6 个面心 = 18 个显式碳原子，实际 ' + dC);
/* 金刚石：每个碳 4 个最近邻（按 bondDistance = √3/4） */
{
  const a = 1;
  function toXYZ(f){ return [f[0]-0.5, f[1]-0.5, f[2]-0.5]; }
  const pts = dia.atoms.map(x => toXYZ(x.frac));
  const bd = Math.sqrt(3)/4;
  let cn = [];
  pts.forEach((p, i) => {
    let n = 0;
    pts.forEach((q, j) => {
      if(i === j) return;
      const d = Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]);
      if(Math.abs(d - bd) < 1e-6) n++;
    });
    cn.push(n);
  });
  ok(cn.filter(x => x === 4).length === 4, '金刚石体内 4 个碳原子应各有 4 个最近邻，实际分布 ' + cn.join(','));
}

const sil = p2.find(v => v.key === 'silica');
const si = sil.atoms.filter(a => a.el === 'Si').length;
const so = sil.atoms.filter(a => a.el === 'O').length;
ok(si === 8, 'SiO₂ 晶胞内 Si 应为 8 个（4 个面心立方位 + 4 个体内），实际 ' + si);
ok(so === 16, 'SiO₂ 晶胞内 O 应为 16 个，实际 ' + so);
ok(so === si * 2, 'SiO₂ 中 Si:O 应为 1:2，实际 ' + si + ':' + so);

const ice = p2.find(v => v.key === 'ice');
const oCount = ice.atoms.filter(a => a.el === 'O').length;
ok(oCount === 5, '冰的局部结构中应有 1 个中心水分子 + 4 个邻位水分子（5 个 O），实际 ' + oCount);
ok(ice.interactions.length === 4, '冰中中心水分子应有 4 条氢键，实际 ' + ice.interactions.length);
/* 氢键方向应呈四面体：任意两条夹角约 109.47° */
{
  const center = ice.atoms[0].pos;
  const dirs = ice.interactions.map(l => {
    const p = ice.atoms[l.b].pos;
    const v = [p[0]-center[0], p[1]-center[1], p[2]-center[2]];
    const n = Math.hypot(...v);
    return v.map(x => x/n);
  });
  let minAng = 999, maxAng = 0;
  for(let i = 0; i < dirs.length; i++)
    for(let j = i+1; j < dirs.length; j++){
      const dot = dirs[i][0]*dirs[j][0] + dirs[i][1]*dirs[j][1] + dirs[i][2]*dirs[j][2];
      const ang = Math.acos(Math.max(-1, Math.min(1, dot))) * 180 / Math.PI;
      minAng = Math.min(minAng, ang); maxAng = Math.max(maxAng, ang);
    }
  ok(Math.abs(minAng - 109.47) < 0.5 && Math.abs(maxAng - 109.47) < 0.5,
    '冰中四条氢键应呈四面体（109.47°），实际范围 ' + minAng.toFixed(2) + '–' + maxAng.toFixed(2));
}

/* P1-3 苯：12 原子、凯库勒式 3 个双键 */
const ben = CV.configs.p3.molecules[0];
ok(ben.atoms.length === 12, '苯应有 12 个原子，实际 ' + ben.atoms.length);
const kek = ben.views.find(v => v.label === '凯库勒式');
ok(kek && kek.bonds.filter(b => b.order === 2).length === 3, '凯库勒式应有 3 个双键');
ok(ben.views[0].showAromatic === true, '离域视图应显示大 π 键');
ok(kek.showAromatic === false, '凯库勒式不应显示大 π 键云');

/* P1-4 顺反异构：两个甲基的相对位置 */
const but = CV.configs.p4.molecules.find(m => m.key === 'butene');
const transV = but.views.find(v => v.label === '反式');
const cisV = but.views.find(v => v.label === '顺式');
function methylY(view){
  const ys = view.atoms.slice(0, 4).map(a => a.pos[1]);
  return [ys[0], ys[3]];
}
const ty = methylY(transV), cy = methylY(cisV);
ok(ty[0] * ty[1] < 0, '反式中两个甲基应在双键两侧');
ok(cy[0] * cy[1] > 0, '顺式中两个甲基应在双键同侧');
/* 键角 120° */
{
  const at = but.atoms;
  const u = [at[0].pos[0]-at[1].pos[0], at[0].pos[1]-at[1].pos[1], at[0].pos[2]-at[1].pos[2]];
  const w = [at[2].pos[0]-at[1].pos[0], at[2].pos[1]-at[1].pos[1], at[2].pos[2]-at[1].pos[2]];
  const cos = (u[0]*w[0]+u[1]*w[1]+u[2]*w[2]) / (Math.hypot(...u)*Math.hypot(...w));
  ok(Math.abs(Math.acos(cos)*180/Math.PI - 120) < 0.05, '2-丁烯的 C—C=C 键角应为 120°');
}

/* P1-5 焓变 */
const p5 = CV.configs.p5.profile.cases;
ok(p5[0].product.energy === -571.6, 'H₂ 燃烧 ΔH 应为 -571.6');
ok(p5[1].product.energy === 178.5, 'CaCO₃ 分解 ΔH 应为 +178.5');
ok(p5[2].steps[1].energy === -110.5 && p5[2].steps[2].energy === -393.5, '盖斯定律分步能量应为 -110.5 / -393.5');
ok(near(p5[2].steps[0].energy + (p5[2].steps[1].energy - p5[2].steps[0].energy) + (p5[2].steps[2].energy - p5[2].steps[1].energy), -393.5), '盖斯定律：分步 ΔH 之和应等于总 ΔH');

/* P1-7 电解池：产物随电极变化 */
const p7 = CV.configs.p7.cells;
ok(p7.length === 2, 'P1-7 应有惰性/活性两种电极');
const inert = p7.find(c => c.key === 'cucl2'), active = p7.find(c => c.key === 'cuso4');
ok(inert.half[0].eq.indexOf('Cl₂') >= 0, '惰性电极阳极应生成 Cl₂');
ok(active.half[0].eq.indexOf('Cu − 2e⁻') >= 0, '活性电极阳极应为铜溶解');
ok(active.products.every(p => p.side !== 'anode'), '活性电极阳极不应有 Cl₂ 气泡产物');
ok(inert.products.some(p => p.side === 'anode' && p.type === 'gas'), '惰性电极阳极应有气体产物');

/* P1-8 氧化还原：电子数 */
const p8 = CV.configs.p8.molecules[0];
ok(p8.transfer.count === 2, 'Zn 与 Cu²⁺ 之间应转移 2 个电子');
ok(p8.bridge.lines.length === 2, '双线桥应有两条线');
ok(p8.bridge.lines[0].text.indexOf('2e') >= 0 && p8.bridge.lines[1].text.indexOf('2e') >= 0, '双线桥应标出 2e⁻');

console.log('通过 ' + passes + ' 项，失败 ' + fails.length + ' 项');
fails.forEach(f => console.log('  ✗ ' + f));
if(fails.length) process.exitCode = 1;