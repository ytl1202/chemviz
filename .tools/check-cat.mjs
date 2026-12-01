
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = { window:{}, document:{ createElement:()=>({ style:{}, appendChild(){}, addEventListener(){} }) }, console, Math };
ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync('D:/DeepSeek/chemviz/src/configs/catalog.js','utf8'), ctx, {filename:'c'});
const CV = ctx.window.CV;
console.log('index keys sample:', Object.keys(CV.catalog.index).slice(0,5).join(','));
console.log('has bx1-1-3:', !!CV.catalog.index['bx1-1-3'], 'has bx2-7-1:', !!CV.catalog.index['bx2-7-1']);
