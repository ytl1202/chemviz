const fs=require('fs');
const base='D:/DeepSeek/chemviz/src/vendor/';
const files=[
 ['https://unpkg.com/three@0.157.0/build/three.min.js','three.min.js'],
 ['https://unpkg.com/three@0.157.0/examples/jsm/renderers/CSS2DRenderer.js','CSS2DRenderer.esm.js'],
 ['https://unpkg.com/three@0.157.0/examples/jsm/controls/OrbitControls.js','OrbitControls.esm.js'],
 ['https://unpkg.com/three@0.157.0/LICENSE','THREE-LICENSE.txt']
];
(async()=>{for(const f of files){const r=await fetch(f[0]);const t=await r.text();fs.writeFileSync(base+f[1],t);console.log(f[1],r.status,t.length);}})();
