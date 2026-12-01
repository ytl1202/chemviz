
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const files = ['src/core/util.js','src/configs/catalog.js','src/configs/geometry-lib.js','src/configs/derivation-lib.js',
  'src/configs/m1-orbital.js','src/configs/m2-bond.js','src/configs/m3-organic.js','src/configs/m4-crystal.js',
  'src/configs/m5-equilibrium.js','src/configs/m6-galvanic.js','src/configs/p1-vsepr.js','src/configs/p2-molecular-crystal.js',
  'src/configs/p3-aromatic.js','src/configs/p4-alkene.js','src/configs/p5-enthalpy.js','src/configs/p6-rate.js',
  'src/configs/p7-electrolysis.js','src/configs/p8-redox.js','src/configs/p2-book2.js','src/configs/p2-book3.js',
  'src/configs/p2-book145.js','src/configs/p2-final.js','src/configs/index.js'];
const ctx = { window:{}, document:{ createElement:()=>({ style:{}, setAttribute(){}, appendChild(){}, addEventListener(){} }) }, console, Math, performance:{ now:()=>0 }, setTimeout };
ctx.globalThis = ctx; vm.createContext(ctx);
for(const f of files) vm.runInContext(readFileSync('D:/DeepSeek/chemviz/'+f,'utf8'), ctx, { filename:f });
const CV = ctx.window.CV; CV.normalizeConfigs();
const miss = [];
function scan(facts, where){
  if(!facts) return;
  const each = Array.isArray(facts) ? facts.map(f => [f && f.k, f && f.v]) : Object.keys(facts).map(k => [k, facts[k]]);
  each.forEach(([k, v]) => {
    if(!k) return;
    const s = String(v == null ? '' : v);
    if(!/[0-9⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(s)) return;
    if(/^(C=C|C≡C|硫的价态|氮的价态|杂化方式|空间构型|颜色|大 π|碳的成键)/.test(k)) return;
    if(!CV.deriveId(k, s, where)) miss.push(where + ' | ' + k + ' = ' + s);
  });
}
Object.keys(CV.configs).forEach(id => {
  const c = CV.configs[id];
  scan(c.facts, id);
  (c.variants||[]).forEach(v => scan(v.facts, id + '/' + v.key));
  (c.molecules||[]).forEach(m => scan(m.facts, id + '/' + m.key));
});
const uniq = [...new Set(miss.map(s => s.split(' | ')[1]))];
console.log('缺失条目数：' + miss.length + '，去重后 ' + uniq.length);
uniq.forEach(u => console.log('  ' + u));
