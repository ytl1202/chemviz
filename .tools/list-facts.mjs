
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const files = ['src/core/util.js','src/configs/catalog.js','src/configs/geometry-lib.js',
  'src/configs/m1-orbital.js','src/configs/m2-bond.js','src/configs/m3-organic.js','src/configs/m4-crystal.js',
  'src/configs/m5-equilibrium.js','src/configs/m6-galvanic.js','src/configs/p1-vsepr.js','src/configs/p2-molecular-crystal.js',
  'src/configs/p3-aromatic.js','src/configs/p4-alkene.js','src/configs/p5-enthalpy.js','src/configs/p6-rate.js',
  'src/configs/p7-electrolysis.js','src/configs/p8-redox.js','src/configs/p2-book2.js','src/configs/p2-book3.js',
  'src/configs/p2-book145.js','src/configs/p2-final.js','src/configs/index.js'];
const ctx = { window:{}, document:{ createElement:()=>({ style:{}, setAttribute(){}, appendChild(){}, addEventListener(){} }) }, console, Math, performance:{ now:()=>0 }, setTimeout };
ctx.globalThis = ctx; vm.createContext(ctx);
for(const f of files) vm.runInContext(readFileSync('D:/DeepSeek/chemviz/'+f,'utf8'), ctx, { filename:f });
const CV = ctx.window.CV; CV.normalizeConfigs();
const NUM = /[0-9⁰¹²³⁴⁵⁶⁷⁸⁹√%°]/;
const seen = {};
function scanFacts(facts, where){
  if(!facts) return;
  if(Array.isArray(facts)){
    facts.forEach(f => { if(f && typeof f.v === 'string' && NUM.test(f.v)) { (seen[f.k] = seen[f.k] || new Set()).add(f.v + '  @' + where); } });
  } else {
    Object.keys(facts).forEach(k => {
      const v = facts[k];
      if(typeof v === 'string' && NUM.test(v)){ (seen[k] = seen[k] || new Set()).add(v + '  @' + where); }
    });
  }
}
Object.keys(CV.configs).forEach(id => {
  const c = CV.configs[id];
  scanFacts(c.facts, id);
  (c.variants || []).forEach(v => scanFacts(v.facts, id + '/' + (v.key||'')));
  (c.molecules || []).forEach(m => scanFacts(m.facts, id + '/' + (m.key||'')));
});
Object.keys(seen).forEach(k => {
  console.log('【' + k + '】 ' + [...seen[k]].slice(0, 8).join(' | '));
});
