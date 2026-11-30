
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = 'D:/DeepSeek/chemviz/';
const files = ['src/core/util.js','src/configs/catalog.js','src/configs/m1-orbital.js','src/configs/m2-bond.js',
  'src/configs/m3-organic.js','src/configs/m4-crystal.js','src/configs/m5-equilibrium.js','src/configs/m6-galvanic.js',
  'src/configs/index.js'];
const ctx = { window:{}, document:{ createElement: () => ({ style:{}, setAttribute(){}, appendChild(){}, addEventListener(){} }) }, console, Math, performance:{now:()=>0}, setTimeout };
ctx.globalThis = ctx;
vm.createContext(ctx);
for(const f of files) vm.runInContext(readFileSync(root+f,'utf8'), ctx, { filename:f });
const CV = ctx.window.CV;

let fails = [], passes = 0;
function ok(cond, msg){ if(cond){ passes++; } else { fails.push(msg); } }
function near(a,b,tol=1e-6){ return Math.abs(a-b) <= tol; }

/* ---------- 目录 ---------- */
const cat = CV.catalog;
ok(cat.total === 60, '目录总节数应为 60，实际 ' + cat.total);
const active = [];
cat.books.forEach(b => b.chapters.forEach(c => c.secs.forEach(s => { if(s.mod) active.push(s.mod); })));
ok(active.length === CV.moduleOrder.length, '可交互节数应与模块数一致，实际 ' + active.length + ' / ' + CV.moduleOrder.length);
CV.moduleOrder.forEach(m => ok(active.includes(m), '缺少模块映射 ' + m));

/* ---------- 配置完整性 ---------- */
const mods = CV.configs;
['m1','m2','m3','m4','m5','m6'].forEach(k => ok(!!mods[k], '缺少配置 ' + k));
ok(mods.m1.renderer === 'R3' && mods.m2.renderer === 'R1' && mods.m3.renderer === 'R1' &&
   mods.m4.renderer === 'R2' && mods.m5.renderer === 'R4' && mods.m6.renderer === 'R5', '渲染器映射不符合 P0 规范');
['m1','m2','m3','m4','m5','m6'].forEach(k => {
  const q = mods[k].quiz;
  ok(q && q.options && q.answer >= 0 && q.answer < q.options.length, k + ' 随堂题答案越界');
  ok(q.diagnosis && q.diagnosis.length === q.options.length, k + ' 缺少逐选项诊断');
  ok(q.steps && q.steps.length === 3, k + ' 解析步数不足');
  ok(/^必修|^选择性必修/.test(mods[k].chapter), k + ' 章节编号不是人教版写法：' + mods[k].chapter);
});

/* ---------- 晶胞几何 ---------- */
function parseLen(s){
  const t = String(s).replace(/\s/g,'');
  const T = { 'a':1, 'a/2':0.5, '√2a/2':Math.SQRT2/2, '√3a/2':Math.sqrt(3)/2, '√3a/4':Math.sqrt(3)/4, '√2a':Math.SQRT2, '√3a':Math.sqrt(3), '√2a/4':Math.SQRT2/4 };
  return T[t] !== undefined ? T[t] : NaN;
}
function shares(role){ return {vertex:1/8, edge:1/4, face:1/2, body:1, inside:1}[role]; }

function periodicNeighbors(v, ref, images){
  images = images || 2;
  const out = [];
  for(const a of v.atoms){
    for(let i=-images;i<=images;i++)for(let j=-images;j<=images;j++)for(let k=-images;k<=images;k++){
      const p = [a.frac[0]+i, a.frac[1]+j, a.frac[2]+k];
      const d = Math.hypot(p[0]-ref.frac[0], p[1]-ref.frac[1], p[2]-ref.frac[2]);
      const key = p.map(x=>Math.round(x*10000)).join(',') + a.el;
      out.push({ el:a.el, p, d, key });
    }
  }
  const uniq = new Map();
  out.forEach(o => { if(!uniq.has(o.key) || uniq.get(o.key).d > o.d) uniq.set(o.key, o); });
  return [...uniq.values()].filter(o => o.d > 1e-6);
}

const expected = {
  sc:   { cn:6,  n:1,  contact:'a',     packing:'52%' },
  bcc:  { cn:8,  n:2,  contact:'√3a/2', packing:'68%' },
  fcc:  { cn:12, n:4,  contact:'√2a/2', packing:'74%' },
  nacl: { cn:6,  n:'4 / 4', contact:'a/2', packing:null },
  cscl: { cn:8,  n:'1 / 1', contact:'√3a/2', packing:null },
  caf2: { cn:'8 / 4', n:'4 / 8', contact:'√3a/4', packing:null }
};

for(const v of mods.m4.variants){
  const e = expected[v.key];
  ok(!!e, '未知晶型 ' + v.key);

  /* 原子数 */
  const per = {};
  v.atoms.forEach(a => { per[a.el] = (per[a.el] || 0) + shares(a.role); });
  const total = Object.values(per).reduce((x,y)=>x+y,0);
  if(typeof e.n === 'number') ok(near(total, e.n), v.key + ' 晶胞原子数应为 ' + e.n + '，实际 ' + total);
  else {
    const vals = Object.values(per).map(x=>Math.round(x*100)/100).sort((a,b)=>b-a);
    const target = e.n.split('/').map(s=>parseFloat(s)).sort((a,b)=>b-a);
    ok(near(vals[0], target[0]) && near(vals[1], target[1]), v.key + ' 原子数应为 ' + e.n + '，实际 ' + vals.join('/'));
  }

  /* 配位数：取每种元素一个代表原子，检查最近邻数目 */
  const els = [...new Set(v.atoms.map(a=>a.el))];
  els.forEach(el => {
    const ref = v.atoms.find(a=>a.el===el);
    const nb = periodicNeighbors(v, ref);
    const dmin = Math.min(...nb.map(n=>n.d));
    const cnt = nb.filter(n=>n.d < dmin + 1e-6).length;
    const expectCn = typeof e.cn === 'number' ? e.cn : (el === 'Ca' || el === 'Pt' ? parseInt(e.cn) : parseInt(e.cn.split('/')[1]));
    ok(cnt === expectCn, v.key + ' 中 ' + el + ' 的配位数应为 ' + expectCn + '，实际 ' + cnt);
    ok(near(dmin, parseLen(e.contact), 1e-6), v.key + ' 最近邻距离应为 ' + e.contact + '，实际 ' + dmin.toFixed(6));
  });

  /* 空间利用率声明 */
  ok(v.facts.packing === e.packing, v.key + ' 空间利用率应为 ' + e.packing + '，实际 ' + v.facts.packing);
  ok(parseLen(v.facts.contact) === parseLen(e.contact), v.key + ' facts.contact 与几何不符');

  /* 对角线 */
  ['edge','face','body'].forEach(dir => {
    const dg = v.diagonals[dir];
    ok(!!dg, v.key + ' 缺少 ' + dir + ' 对角线');
    const A = dg.from, B = dg.to;
    const axis = [B[0]-A[0], B[1]-A[1], B[2]-A[2]];
    const L = Math.hypot(...axis);
    const u = axis.map(x=>x/L);
    const on = [];
    v.atoms.forEach(a => {
      const rel = [a.frac[0]-A[0], a.frac[1]-A[1], a.frac[2]-A[2]];
      const t = rel[0]*u[0] + rel[1]*u[1] + rel[2]*u[2];
      const perp = Math.hypot(rel[0]-t*u[0], rel[1]-t*u[1], rel[2]-t*u[2]);
      if(perp < 1e-6 && t > -1e-6 && t < L + 1e-6) on.push({ el:a.el, t });
    });
    on.sort((x,y)=>x.t-y.t);
    const dists = [];
    for(let i=1;i<on.length;i++) dists.push(on[i].t - on[i-1].t);
    const allSame = dists.every(d => Math.abs(d - dists[0]) < 1e-6);
    ok(dists.length > 0, v.key + '/' + dir + ' 对角线上没有原子');
    const dmin = Math.min(...dists);
    ok(near(dmin, parseLen(dg.spacingLabel), 1e-6), v.key + '/' + dir + ' 声明最小间距 ' + dg.spacingLabel + '，实际 ' + dmin.toFixed(6));
    ok(dists.every(d => Math.abs(d / dmin - Math.round(d / dmin)) < 1e-6), v.key + '/' + dir + ' 间距不是最小间距的整数倍：' + dists.map(d=>d.toFixed(4)).join(','));
    ok(Math.abs(dg.spacing - parseLen(dg.spacingLabel)) < 1e-9, v.key + '/' + dir + ' spacing 数值与标签不一致');
  });
}

/* D3 专项：四种体对角线情形 */
function bodyCase(key){
  const v = mods.m4.variants.find(x=>x.key===key);
  const A=[0,0,0], B=[1,1,1];
  const u = [1/Math.sqrt(3),1/Math.sqrt(3),1/Math.sqrt(3)];
  const on = v.atoms.filter(a => {
    const rel = a.frac; const t = rel[0]*u[0]+rel[1]*u[1]+rel[2]*u[2];
    const perp = Math.hypot(rel[0]-t*u[0], rel[1]-t*u[1], rel[2]-t*u[2]);
    return perp < 1e-6 && t >= -1e-6 && t <= Math.sqrt(3)+1e-6;
  }).sort((a,b)=>a.frac[0]-b.frac[0]);
  return { n: on.length, els: on.map(a=>a.el).join(''), spacing: Math.sqrt(3)/ (on.length-1) };
}
const scB = bodyCase('sc'), bccB = bodyCase('bcc'), fccB = bodyCase('fcc'), naclB = bodyCase('nacl');
ok(scB.n === 2, 'D3 简单立方体对角线应恰好 2 个原子，实际 ' + scB.n);
ok(bccB.n === 3, 'D3 体心立方体对角线应 3 个原子，实际 ' + bccB.n);
ok(fccB.n === 2, 'D3 面心立方体对角线应 2 个原子，实际 ' + fccB.n);
ok(naclB.n === 3 && naclB.els === 'NaClNa', 'D3 NaCl 体对角线应为 Na—Cl—Na，实际 ' + naclB.els);
ok(near(bccB.spacing, Math.sqrt(3)/2), 'D3 体心立方体对角线间距 √3a/2');
ok(near(naclB.spacing, Math.sqrt(3)/2), 'D3 NaCl 体对角线间距 √3a/2');

/* ---------- 分子键角 ---------- */
const angleOf = (atoms, i, j, c) => {
  const a = atoms[i].pos, b = atoms[j].pos, o = atoms[c].pos;
  const u = [a[0]-o[0],a[1]-o[1],a[2]-o[2]], v = [b[0]-o[0],b[1]-o[1],b[2]-o[2]];
  const cos = (u[0]*v[0]+u[1]*v[1]+u[2]*v[2]) / (Math.hypot(...u)*Math.hypot(...v));
  return Math.acos(Math.max(-1,Math.min(1,cos))) * 180/Math.PI;
};
const allMols = [...mods.m2.molecules, ...mods.m3.molecules];
allMols.forEach(m => {
  (m.angles || []).forEach(ang => {
    const got = angleOf(m.atoms, ang.a, ang.b, ang.center);
    ok(Math.abs(got - ang.expect) < 0.05, m.key + ' ' + ang.name + ' 夹角计算 ' + got.toFixed(3) + '°，配置 ' + ang.expect);
  });
});
const ch4 = mods.m3.molecules.find(m=>m.key==='ch4');
ok(Math.abs(angleOf(ch4.atoms,1,2,0) - 109.4712) < 0.01, '甲烷键角必须是 109.4712°');
const c2h4 = mods.m3.molecules.find(m=>m.key==='c2h4');
ok(Math.abs(angleOf(c2h4.atoms,2,1,0) - 120) < 0.01, '乙烯 H—C—C 键角必须 120°');
const h2o = mods.m2.molecules.find(m=>m.key==='h2o');
ok(Math.abs(angleOf(h2o.atoms,1,2,0) - 104.5) < 0.01, '水分子键角必须 104.5°');
const nh3 = mods.m2.molecules.find(m=>m.key==='nh3');
ok(Math.abs(angleOf(nh3.atoms,1,2,0) - 107) < 0.05, '氨分子键角必须 107°');
const bf3 = mods.m2.molecules.find(m=>m.key==='bf3');
ok(Math.abs(angleOf(bf3.atoms,1,2,0) - 120) < 0.01, 'BF₃ 键角必须 120°');
const co2 = mods.m2.molecules.find(m=>m.key==='co2');
ok(Math.abs(angleOf(co2.atoms,0,2,1) - 180) < 0.01, 'CO₂ 键角必须 180°');
const c6h6 = mods.m3.molecules.find(m=>m.key==='c6h6');
ok(Math.abs(angleOf(c6h6.atoms,1,5,0) - 120) < 0.01, '苯环内角必须 120°');

/* ---------- 中文与格式 ---------- */
const src = ['m1','m2','m3','m4','m5','m6'].map(k=>JSON.stringify(mods[k])).join('');
ok(!/[Tt][Oo][Dd][Oo]|placeholder|Lorem/.test(src), '配置中出现 TODO / placeholder');
/* 只检查“给人看的文案”字段里是否混入英文单词 */
const textKeys = ['title','subtitle','conclusion','hint','name','brief','note','text','question','derivation','description','label','desc','sideKeyword','status','t','d'];
function scanTexts(obj, path){
  if(Array.isArray(obj)) return obj.forEach((o,i)=>scanTexts(o, path+'['+i+']'));
  if(!obj || typeof obj !== 'object') return;
  Object.keys(obj).forEach(k => {
    const v = obj[k];
    if(typeof v === 'string' && textKeys.includes(k)){
      /* 只拦截常见英文单词/界面用语；元素符号与化学式（NaCl、NH、CO 等）属于允许范围 */
      const bad = v.match(/\b(the|and|this|that|with|from|click|drag|scale|view|model|bond|angle|crystal|cell|structure|atom|molecule|level|orbit|energy|curve|time|rate|electron|water|methane|benzene|VSEPR|Vsepr|Miller)\b/g) || [];
      bad.forEach(w => problems.push(path + '.' + k + ' → ' + w));
    } else if(v && typeof v === 'object') scanTexts(v, path + '.' + k);
  });
}
const problems = [];
['m1','m2','m3','m4','m5','m6'].forEach(k => scanTexts(mods[k], k));
ok(problems.length === 0, '界面文案中混入英文：' + problems.slice(0,10).join(' | '));

console.log('通过 ' + passes + ' 项，失败 ' + fails.length + ' 项');
if(fails.length){ fails.forEach(f=>console.log('  ✗ ' + f)); process.exitCode = 1; }