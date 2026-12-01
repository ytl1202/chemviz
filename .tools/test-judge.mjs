
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = { window:{}, document:{ createElement:()=>({ style:{}, appendChild(){}, addEventListener(){} }) }, console, Math, performance };
ctx.globalThis = ctx; vm.createContext(ctx);
for(const f of ['src/configs/symbol-codes.js','src/core/symbol-judge.js','src/configs/symbol-bank.js']){
  vm.runInContext(readFileSync('D:/DeepSeek/chemviz/'+f,'utf8'), ctx, { filename:f });
}
const CV = ctx.window.CV;
let ok = 0, bad = 0;
CV.symbolBank.forEach(item => {
  const input = item.wrong || item.answer;
  const r = CV.SymbolJudge.judge(input, item);
  const expect = item.expect || 'OK';
  const got = r.ok ? 'OK' : r.code;
  const pass = got === expect;
  if(pass) ok++; else bad++;
  if(!pass) console.log('✗ ' + item.id + ' 期望 ' + expect + ' 实得 ' + got + ' :: ' + (r.message || ''));
});
console.log('样例 ' + ok + '/' + (ok+bad));
