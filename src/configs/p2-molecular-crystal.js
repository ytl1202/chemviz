/* ============================================================
   P1-2 · 选择性必修2 第三章第二节《分子晶体与共价晶体》—— R2
   干冰（CO₂ 分子晶体，面心立方）/ 冰（氢键四面体）/ 金刚石 / SiO₂
   配置里用小型生成器把标准结构算出来，保证坐标与比例准确。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var SQ2 = Math.sqrt(2), SQ3 = Math.sqrt(3);

  function V(x,y,z){ return [x,y,z]; }
  function add(a,b){ return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }

  /* ---------- 干冰：CO₂ 分子占据面心立方格点 ---------- */
  function dryIce(){
    var a = 3, half = a / 2;
    var sites = [];
    for(var i = 0; i < 2; i++) for(var j = 0; j < 2; j++) for(var k = 0; k < 2; k++){
      sites.push([(i - 0.5) * a, (j - 0.5) * a, (k - 0.5) * a]);
    }
    [[0.5,0.5,0],[0.5,0.5,1],[0.5,0,0.5],[0.5,1,0.5],[0,0.5,0.5],[1,0.5,0.5]].forEach(function(f){
      sites.push([(f[0] - 0.5) * a, (f[1] - 0.5) * a, (f[2] - 0.5) * a]);
    });
    var atoms = [];
    var dCO = 1.16 / 5.62 * a;   /* 干冰晶胞 a = 562 pm，C=O 116 pm */
    sites.forEach(function(s){
      atoms.push({ el:'C', pos:V(s[0], s[1], s[2]) });
      atoms.push({ el:'O', pos:V(s[0], s[1], s[2] + dCO) });
      atoms.push({ el:'O', pos:V(s[0], s[1], s[2] - dCO) });
    });
    /* 分子间作用力（范德华力）：相邻分子的碳原子之间画虚线 */
    var links = [];
    for(var x = 0; x < atoms.length; x++){
      if(atoms[x].el !== 'C') continue;
      for(var y = x + 1; y < atoms.length; y++){
        if(atoms[y].el !== 'C') continue;
        var dx = atoms[x].pos[0] - atoms[y].pos[0];
        var dy = atoms[x].pos[1] - atoms[y].pos[1];
        var dz = atoms[x].pos[2] - atoms[y].pos[2];
        var d = Math.hypot(dx, dy, dz);
        if(Math.abs(d - SQ2 / 2 * a) < 1e-6) links.push({ a:x, b:y });
      }
    }
    return {
      id:'crystal-dryice', key:'dryice', name:'干冰（CO₂ 分子晶体）', badge:'面心立方',
      noSuper:true, worldScale:1,
      lattice:{ type:'molecular', a:1, cell:[[0,0,0]] },
      atoms:atoms,
      radii:{ C:0.42, O:0.50 },
      bondDistance: dCO,
      interactions: links,
      facts:{ coordination:'12（分子配位）', atomsPerCell:'4 个 CO₂ 分子',
        packing:null, contact:'分子间最近距离 √2a/2', formula:'每个晶格点上是 1 个 CO₂ 分子',
        packingNote:'分子晶体的“空间利用率”在教材中不作要求，这里只比较作用力强弱。' },
      note:'干冰中 CO₂ 分子占据面心立方的顶点与面心（画面在 8 个顶点、6 个面心各画 1 个分子，按占比计算每个晶胞含 4 个 CO₂ 分子），分子之间只有微弱的分子间作用力；升华时只需克服分子间作用力，所以干冰在常温常压下就能升华。',
      conclusion:'干冰属<b>分子晶体</b>：CO₂ 分子以分子间作用力堆积成面心立方，分子内部才是<b>共价键</b>。'
    };
  }

  /* ---------- 冰：氢键四面体局部结构 ---------- */
  function ice(){
    var OO = 2.76, OH = 0.96;
    var dirs = [
      [1,1,1], [1,-1,-1], [-1,1,-1], [-1,-1,1]
    ].map(function(d){
      var l = Math.hypot(d[0], d[1], d[2]);
      return [d[0]/l, d[1]/l, d[2]/l];
    });
    var atoms = [{ el:'O', pos:[0,0,0] }];
    /* 中心水分子的 2 个 O—H：夹角 104.5°，方向朝向前两个邻居（提供氢键的“给体”） */
    var b = norm(add(dirs[0], dirs[1]));
    var axis = norm(cross(dirs[0], dirs[1]));
    var half = 104.5 / 2 * Math.PI / 180;
    atoms.push({ el:'H', pos:mul(rotate(b, axis, half), OH) });
    atoms.push({ el:'H', pos:mul(rotate(b, axis, -half), OH) });
    var links = [];
    dirs.forEach(function(d, i){
      var op = mul(d, OO);
      atoms.push({ el:'O', pos:op });
      /* 相邻水分子补 2 个氢，指向外侧 */
      var t = perp(d);
      atoms.push({ el:'H', pos:add(op, mul(t, OH)) });
      atoms.push({ el:'H', pos:add(op, mul(neg(t), OH)) });
      links.push({ a:0, b:atoms.length - 3, label:'氢键' });
    });
    return {
      id:'crystal-ice', key:'ice', name:'冰（氢键四面体）', badge:'氢键',
      noSuper:true, worldScale:1,
      lattice:null,
      atoms:atoms,
      radii:{ O:0.62, H:0.30 },
      bondDistance: OH * 1.02,
      interactions: links,
      facts:{ coordination:'4（每个水分子与 4 个水分子以氢键相连）', atomsPerCell:'局部结构（H₂O）',
        packing:null, contact:'氢键 O—H⋯O 约 276 pm', formula:'每个水分子形成 4 条氢键',
        packingNote:'冰是分子晶体，氢键有方向性和饱和性，使水分子之间留下较大空隙，因此冰的密度比水小。' },
      note:'冰中每个水分子通过氢键与周围的 4 个水分子相连，呈四面体取向；氢键有方向性和饱和性，使冰的微观结构疏松，密度小于液态水。',
      conclusion:'冰属<b>分子晶体</b>：水分子之间以<b>氢键</b>相连，呈四面体取向；分子内是 O—H 共价键。'
    };
  }

  /* ---------- 金刚石：sp³ 四面体三维网络 ---------- */
  function diamond(){
    var atoms = [];
    var fcc = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1],
               [0.5,0.5,0],[0.5,0.5,1],[0.5,0,0.5],[0.5,1,0.5],[0,0.5,0.5],[1,0.5,0.5]];
    fcc.forEach(function(f){ atoms.push({ el:'C', frac:f, role:'vertex' }); });
    [[0.25,0.25,0.25],[0.25,0.75,0.75],[0.75,0.25,0.75],[0.75,0.75,0.25]].forEach(function(f){
      atoms.push({ el:'C', frac:f, role:'inside' });
    });
    return {
      id:'crystal-diamond', key:'diamond', name:'金刚石（共价晶体）', badge:'sp³ 网络',
      noSuper:true,
      lattice:{ type:'diamond', a:1,
        cell:[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]] },
      atoms:atoms,
      radii:{ C:0.16 },
      bondDistance: SQ3 / 4,
      facts:{ coordination:'4（正四面体）', atomsPerCell:'8 个 C',
        packing:null, contact:'C—C = √3a/4', formula:'每个 C 与 4 个 C 以共价键相连',
        packingNote:'教材未要求金刚石的空间利用率；重点是“共价键三维网络”这一结构特征。' },
      note:'金刚石中每个碳原子以 sp³ 杂化与 4 个碳原子形成共价键，构成向空间无限延伸的立体网状结构（晶胞边界处的共价键延伸进相邻晶胞）；整块晶体是一个“巨分子”，所以熔点极高、硬度极大。',
      conclusion:'金刚石是<b>共价晶体</b>：C 原子以 sp³ 杂化形成<b>正四面体三维网络</b>，每个 C 与 4 个 C 成键，C—C = √3a/4。'
    };
  }

  /* ---------- 二氧化硅：Si—O 四面体网络 ---------- */
  function silica(){
    var a = 3;
    function toWorld(f){ return [ (f[0] - 0.5) * a, (f[1] - 0.5) * a, (f[2] - 0.5) * a ]; }
    /* 晶胞内容：Si 8 个（4 个面心立方位 + 4 个体内），O 16 个位于每条 Si—Si 键的中点
       —— 这样“画出来的原子数”本身就满足 Si : O = 1 : 2 */
    var siFrac = [
      [0,0,0], [0.5,0.5,0], [0.5,0,0.5], [0,0.5,0.5],
      [0.25,0.25,0.25], [0.25,0.75,0.75], [0.75,0.25,0.75], [0.75,0.75,0.25]
    ];
    var atoms = siFrac.map(function(f){ return { el:'Si', pos:toWorld(f) }; });
    var signs = [[1,1,1], [1,-1,-1], [-1,1,-1], [-1,-1,1]];
    var oSet = {}, oCount = 0;
    siFrac.forEach(function(p, idx){
      var isInner = idx >= 4;                       /* 体内原子属于另一套亚晶格，键方向取反 */
      signs.forEach(function(d){
        var s = isInner ? -1 : 1;
        var o = [
          ((p[0] + s * d[0] / 8) % 1 + 1) % 1,
          ((p[1] + s * d[1] / 8) % 1 + 1) % 1,
          ((p[2] + s * d[2] / 8) % 1 + 1) % 1
        ];
        var key = o.map(function(x){ return Math.round(x * 1000); }).join('|');
        if(oSet[key]) return;
        oSet[key] = 1; oCount++;
        atoms.push({ el:'O', pos:toWorld(o) });
      });
    });
    return {
      id:'crystal-silica', key:'silica', name:'二氧化硅（共价晶体）', badge:'Si : O = 1 : 2',
      noSuper:true, worldScale:a,
      lattice:{ type:'silica', a:1,
        cell:[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]] },
      atoms:atoms,
      radii:{ Si:0.22, O:0.16 },
      bondDistance: SQ3 / 8,
      facts:{ coordination:'Si 4 / O 2', atomsPerCell:'Si 8 / O 16（晶胞内 = 1 : 2）',
        packing:null, contact:'Si—O = √3a/8', formula:'SiO₂ 中每个 Si 与 4 个 O 相连，每个 O 与 2 个 Si 相连',
        packingNote:'教材未要求 SiO₂ 的空间利用率；Si : O = 1 : 2 是本节的核心比例。' },
      note:'SiO₂ 中每个 Si 与 4 个 O 以共价键形成硅氧四面体，每个 O 连接 2 个 Si，四面体通过顶角 O 连成三维网络。晶胞内含 Si 8 个、O 16 个，Si : O = 1 : 2；晶胞边界上的 O 还与相邻晶胞的 Si 相连。',
      conclusion:'SiO₂ 是<b>共价晶体</b>：Si—O 四面体共享顶角连成网络，<b>Si : O = 1 : 2</b>，每个 Si 连 4 个 O、每个 O 连 2 个 Si。'
    };
  }

  /* 向量小工具（仅用于生成配置坐标） */
  function mul(v, k){ return [v[0]*k, v[1]*k, v[2]*k]; }
  function neg(v){ return [-v[0], -v[1], -v[2]]; }
  function norm(v){ var l = Math.hypot(v[0],v[1],v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; }
  function cross(a, b){ return [ a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0] ]; }
  function rotate(v, axis, ang){
    var c = Math.cos(ang), s = Math.sin(ang);
    var k = cross(axis, v), d = axis[0]*v[0] + axis[1]*v[1] + axis[2]*v[2];
    return [
      v[0]*c + k[0]*s + axis[0]*d*(1-c),
      v[1]*c + k[1]*s + axis[1]*d*(1-c),
      v[2]*c + k[2]*s + axis[2]*d*(1-c)
    ];
  }
  function perp(v){
    var t = Math.abs(v[0]) < 0.9 ? [1,0,0] : [0,1,0];
    return norm([ v[1]*t[2]-v[2]*t[1], v[2]*t[0]-v[0]*t[2], v[0]*t[1]-v[1]*t[0] ]);
  }

  CV.configs = CV.configs || {};
  CV.configs.p2 = {
    id:'p2', renderer:'R2',
    chapter:'选择性必修2/第三章/第二节',
    title:'分子晶体与共价晶体',
    subtitle:'干冰 · 冰 · 金刚石 · SiO₂',
    conclusion:'分子晶体靠<b>分子间作用力</b>堆积（干冰、冰），共价晶体靠<b>共价键</b>连成三维网络（金刚石、SiO₂）；作用力类型不同，熔点、硬度天差地别。',
    hint:'切换四种晶体，观察“虚线表示分子间作用力、实线表示共价键”；点原子可看配位数。',
    defaultVariant:'dryice',
    variants:[ dryIce(), ice(), diamond(), silica() ],
    goal:"为什么干冰易升华、金刚石却极难熔化？分子晶体与共价晶体在结构上有什么本质区别？",
    why:"干冰中 CO₂ 分子之间只有微弱的分子间作用力，升华时不需要破坏分子内的共价键；金刚石中每个碳原子以共价键与 4 个碳相连，整块晶体是一个三维“巨分子”，熔化必须破坏大量共价键，所以熔点极高。",
    quiz:{
      question:'干冰（CO₂）与金刚石（C）都是固体，但干冰在常温常压下即可升华，而金刚石的熔点超过 3500 ℃。下列解释正确的是（　）',
      options:[
        '干冰中 CO₂ 分子内部没有共价键，因此容易升华',
        '干冰升华只需克服分子间作用力，而金刚石熔化必须破坏共价键',
        '金刚石中碳原子的相对原子质量更小，所以熔点更高',
        '干冰是离子晶体，金刚石是共价晶体，二者类型不同'
      ],
      answer:1,
      steps:[
        { t:'先判断晶体类型', d:'干冰由 CO₂ 分子构成，属<b>分子晶体</b>；金刚石由 C 原子以共价键连成三维网络，属<b>共价晶体</b>。' },
        { t:'再看熔化/升华时破坏什么', d:'分子晶体熔化或升华只需要克服<b>分子间作用力</b>；共价晶体熔化必须破坏<b>共价键</b>。' },
        { t:'比较作用力强弱', d:'共价键的键能远大于分子间作用力，所以金刚石熔点极高、干冰易升华。注意：干冰分子内部仍然有 C=O 共价键。' }
      ],
      diagnosis:[
        '你忽略了分子内的化学键：干冰中每个 CO₂ 分子内部都有 2 个 C=O 共价键，升华时并不破坏它们。',
        '',
        '晶体熔点与相对原子质量无关，取决于构成晶体的微粒间作用力的强弱。',
        '干冰不是离子晶体：CO₂ 是共价分子，干冰属于分子晶体。'
      ]
    }
  };
})();
