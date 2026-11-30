const fs=require('fs');
const files=[
 ['https://unpkg.com/three@0.157.0/build/three.min.js','three.min.js'],
 ['https://unpkg.com/three@0.157.0/examples/jsm/renderers/CSS2DRenderer.js','CSS2DRenderer.esm.js'],
 ['https://unpkg.com/three@0.157.0/examples/jsm/controls/OrbitControls.js','OrbitControls.esm.js'],
 ['https://unpkg.com/three@0.157.0/LICENSE','THREE-LICENSE.txt']
];
(async()=>{for(const [u,f] of files){const r=await fetch(u);const t=await r.text();fs.writeFileSync('D:\DeepSeek\chemviz/src/vendor/'+f,t);console.log(f,r.status,t.length);}})();
