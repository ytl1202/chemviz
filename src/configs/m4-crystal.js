/* ============================================================
   M4 · 选择性必修2 第三章第三节《金属晶体与离子晶体》—— R2 晶胞渲染器
   六种晶型：简单立方 / 体心立方 / 面心立方 / NaCl / CsCl / CaF₂
   每条对角线都给出：穿过的原子、相邻间距、推导式、是否接触。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  var CUBE = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  var FACES = 0.5;
  var SQ2 = Math.sqrt(2), SQ3 = Math.sqrt(3);

  function V(x,y,z){ return [x,y,z]; }

  /* ---------- 简单立方堆积 ---------- */
  var sc = {
    id:'crystal-sc', key:'sc', name:'简单立方堆积', badge:'钋型',
    lattice:{
      type:'sc', a:1.0, cell:CUBE,
      edgeNote:'8 个顶点原子，棱长 a，每个顶点原子被 8 个晶胞共用'
    },
    atoms:[
      { el:'Po', frac:[0,0,0], role:'vertex' },
      { el:'Po', frac:[1,0,0], role:'vertex' },
      { el:'Po', frac:[0,1,0], role:'vertex' },
      { el:'Po', frac:[1,1,0], role:'vertex' },
      { el:'Po', frac:[0,0,1], role:'vertex' },
      { el:'Po', frac:[1,0,1], role:'vertex' },
      { el:'Po', frac:[0,1,1], role:'vertex' },
      { el:'Po', frac:[1,1,1], role:'vertex' }
    ],
    radii:{ Po:0.5 },
    diagonals:{
      edge:{ label:'棱', from:[0,0,0], to:[1,0,0], spacing:1, spacingLabel:'a',
        atomsOnPath:'顶点 — 顶点', contact:true,
        derivation:'沿棱方向两原子相切：2r = a，r = a/2',
        note:'简单立方只有棱方向是接触方向。' },
      face:{ label:'面对角线', from:[0,0,0], to:[1,1,0], spacing:SQ2, spacingLabel:'√2a',
        atomsOnPath:'顶点 — 顶点', contact:false,
        derivation:'面对角线只经过 2 个顶点原子，中间没有原子',
        note:'面对角线不是简单立方的接触方向。' },
      body:{ label:'体对角线', from:[0,0,0], to:[1,1,1], spacing:SQ3, spacingLabel:'√3a',
        atomsOnPath:'顶点 — 顶点', contact:false,
        derivation:'体对角线只经过 2 个顶点原子，不穿其他原子',
        note:'简单立方的体心是空的，因此体对角线方向无原子；原子接触沿棱方向，2r = a。' }
    },
    facts:{ coordination:6, atomsPerCell:1, packing:'52%',
      contact:'a', formula:'2r = a', radiusText:'r = a/2',
      packingNote:null },
    note:'简单立方堆积的原子只在棱方向相切，空间利用率最低（52%），只有金属钋采取这种堆积方式。',
    conclusion:'简单立方：配位数 <b>6</b>，晶胞含 <b>1</b> 个原子，空间利用率 <b>52%</b>，沿棱相切 <b>2r = a</b>。'
  };

  /* ---------- 体心立方堆积 ---------- */
  var bcc = {
    id:'crystal-bcc', key:'bcc', name:'体心立方堆积', badge:'钾型（铁、钠）',
    lattice:{ type:'bcc', a:1.0, cell:CUBE, edgeNote:'8 个顶点原子 + 1 个体心原子' },
    atoms:[
      { el:'Fe', frac:[0,0,0], role:'vertex' },
      { el:'Fe', frac:[1,0,0], role:'vertex' },
      { el:'Fe', frac:[0,1,0], role:'vertex' },
      { el:'Fe', frac:[1,1,0], role:'vertex' },
      { el:'Fe', frac:[0,0,1], role:'vertex' },
      { el:'Fe', frac:[1,0,1], role:'vertex' },
      { el:'Fe', frac:[0,1,1], role:'vertex' },
      { el:'Fe', frac:[1,1,1], role:'vertex' },
      { el:'Fe', frac:[0.5,0.5,0.5], role:'body' }
    ],
    radii:{ Fe:SQ3/4 },
    diagonals:{
      edge:{ label:'棱', from:[0,0,0], to:[1,0,0], spacing:1, spacingLabel:'a',
        atomsOnPath:'顶点 — 顶点', contact:false,
        derivation:'棱上只有 2 个顶点原子，间距 a；体心原子不在棱上',
        note:'体心立方沿棱方向原子并不接触。' },
      face:{ label:'面对角线', from:[0,0,0], to:[1,1,0], spacing:SQ2, spacingLabel:'√2a',
        atomsOnPath:'顶点 — 顶点', contact:false,
        derivation:'体心原子不在面上，面对角线只经过 2 个顶点原子',
        note:'面向对角线同样不是接触方向。' },
      body:{ label:'体对角线', from:[0,0,0], to:[1,1,1], spacing:SQ3/2, spacingLabel:'√3a/2',
        atomsOnPath:'顶点 — 体心 — 顶点', contact:true,
        derivation:'顶点原子与体心原子相切：4r = √3a，r = √3a/4',
        note:'体对角线依次经过顶点、体心、顶点三个原子，相邻间距 √3a/2，这是铁原子的接触方向，也是配位数 8 的由来。' }
    },
    facts:{ coordination:8, atomsPerCell:2, packing:'68%',
      contact:'√3a/2', formula:'4r = √3a', radiusText:'r = √3a/4',
      packingNote:null },
    note:'体心立方中每个原子周围最近的原子有 8 个（顶点原子；若取体心原子为参照，同样是 8 个顶点原子），空间利用率 68%。',
    conclusion:'体心立方：配位数 <b>8</b>，晶胞含 <b>2</b> 个原子，空间利用率 <b>68%</b>，沿体对角线相切 <b>4r = √3a</b>。'
  };

  /* ---------- 面心立方最密堆积 ---------- */
  var fcc = {
    id:'crystal-fcc', key:'fcc', name:'面心立方最密堆积', badge:'铜型（铜、银、金）',
    lattice:{ type:'fcc', a:1.0, cell:CUBE, edgeNote:'8 个顶点原子 + 6 个面心原子' },
    atoms:[
      { el:'Cu', frac:[0,0,0], role:'vertex' },
      { el:'Cu', frac:[1,0,0], role:'vertex' },
      { el:'Cu', frac:[0,1,0], role:'vertex' },
      { el:'Cu', frac:[1,1,0], role:'vertex' },
      { el:'Cu', frac:[0,0,1], role:'vertex' },
      { el:'Cu', frac:[1,0,1], role:'vertex' },
      { el:'Cu', frac:[0,1,1], role:'vertex' },
      { el:'Cu', frac:[1,1,1], role:'vertex' },
      { el:'Cu', frac:[0.5,0.5,0], role:'face' },
      { el:'Cu', frac:[0.5,0.5,1], role:'face' },
      { el:'Cu', frac:[0.5,0,0.5], role:'face' },
      { el:'Cu', frac:[0.5,1,0.5], role:'face' },
      { el:'Cu', frac:[0,0.5,0.5], role:'face' },
      { el:'Cu', frac:[1,0.5,0.5], role:'face' }
    ],
    radii:{ Cu:SQ2/4 },
    diagonals:{
      edge:{ label:'棱', from:[0,0,0], to:[1,0,0], spacing:1, spacingLabel:'a',
        atomsOnPath:'顶点 — 顶点', contact:false,
        derivation:'棱上只有 2 个顶点原子，面心原子不在棱上',
        note:'面心立方沿棱方向原子不接触（间距 a > 2r）。' },
      face:{ label:'面对角线', from:[0,0,0], to:[1,1,0], spacing:SQ2/2, spacingLabel:'√2a/2',
        atomsOnPath:'顶点 — 面心 — 顶点', contact:true,
        derivation:'顶点与面心原子相切，4r = √2a → r = √2a/4',
        note:'面对角线是面心立方的接触方向，也是配位数 12 的来源：每个原子在所在平面上与 4 个同层邻居相切，再加上 8 个层间邻居。' },
      body:{ label:'体对角线', from:[0,0,0], to:[1,1,1], spacing:SQ3, spacingLabel:'√3a',
        atomsOnPath:'顶点 — 顶点', contact:false,
        derivation:'体对角线只经过 2 个顶点原子；体心是八面体空隙，没有原子',
        note:'注意：面心立方的接触方向是<b>面对角线</b>（√2a/2），不是体对角线；沿体对角线取 √3a/2 是错误的。' }
    },
    facts:{ coordination:12, atomsPerCell:4, packing:'74%',
      contact:'√2a/2', formula:'4r = √2a', radiusText:'r = √2a/4',
      packingNote:null },
    note:'面心立方中每个原子周围最近的原子有 12 个（同层 4 个 + 上层 4 个 + 下层 4 个），是空间利用率最高的堆积方式（74%）。',
    conclusion:'面心立方：配位数 <b>12</b>，晶胞含 <b>4</b> 个原子，空间利用率 <b>74%</b>，沿面对角线相切 <b>4r = √2a</b>。'
  };

  /* ---------- 氯化钠型离子晶体 ---------- */
  var nacl = {
    id:'crystal-nacl', key:'nacl', name:'氯化钠型离子晶体', badge:'NaCl',
    lattice:{ type:'nacl', a:1.0, cell:CUBE, edgeNote:'Na⁺ 占据顶点和面心，Cl⁻ 占据棱心和体心（也可互换）' },
    atoms:[
      { el:'Na', frac:[0,0,0], role:'vertex' },
      { el:'Na', frac:[1,0,0], role:'vertex' },
      { el:'Na', frac:[0,1,0], role:'vertex' },
      { el:'Na', frac:[1,1,0], role:'vertex' },
      { el:'Na', frac:[0,0,1], role:'vertex' },
      { el:'Na', frac:[1,0,1], role:'vertex' },
      { el:'Na', frac:[0,1,1], role:'vertex' },
      { el:'Na', frac:[1,1,1], role:'vertex' },
      { el:'Na', frac:[0.5,0.5,0], role:'face' },
      { el:'Na', frac:[0.5,0.5,1], role:'face' },
      { el:'Na', frac:[0.5,0,0.5], role:'face' },
      { el:'Na', frac:[0.5,1,0.5], role:'face' },
      { el:'Na', frac:[0,0.5,0.5], role:'face' },
      { el:'Na', frac:[1,0.5,0.5], role:'face' },
      { el:'Cl', frac:[0.5,0,0], role:'edge' },
      { el:'Cl', frac:[0.5,1,0], role:'edge' },
      { el:'Cl', frac:[0.5,0,1], role:'edge' },
      { el:'Cl', frac:[0.5,1,1], role:'edge' },
      { el:'Cl', frac:[0,0.5,0], role:'edge' },
      { el:'Cl', frac:[1,0.5,0], role:'edge' },
      { el:'Cl', frac:[0,0.5,1], role:'edge' },
      { el:'Cl', frac:[1,0.5,1], role:'edge' },
      { el:'Cl', frac:[0,0,0.5], role:'edge' },
      { el:'Cl', frac:[1,0,0.5], role:'edge' },
      { el:'Cl', frac:[0,1,0.5], role:'edge' },
      { el:'Cl', frac:[1,1,0.5], role:'edge' },
      { el:'Cl', frac:[0.5,0.5,0.5], role:'body' }
    ],
    radii:{ Na:0.1802, Cl:0.3198 },
    diagonals:{
      edge:{ label:'棱', from:[0,0,0], to:[1,0,0], spacing:0.5, spacingLabel:'a/2',
        atomsOnPath:'Cl⁻ — Na⁺ — Cl⁻', contact:true,
        derivation:'Na⁺ 与 Cl⁻ 沿棱相切：2(r₊ + r₋) = a',
        note:'棱方向是 NaCl 中的接触方向，相邻的 Na⁺ 与 Cl⁻ 核间距为 a/2。' },
      face:{ label:'面对角线', from:[0,0,0], to:[1,1,0], spacing:SQ2/2, spacingLabel:'√2a/2',
        atomsOnPath:'Na⁺ — Na⁺ — Na⁺', contact:false,
        derivation:'面对角线依次经过顶点 Na⁺、面心 Na⁺、顶点 Na⁺，三者都是同种离子',
        note:'面对角线上三个原子都是 Na⁺，同种离子相互排斥、并不相切；Na⁺ 与 Cl⁻ 的最近邻仍在棱方向（a/2）。' },
      body:{ label:'体对角线', from:[0,0,0], to:[1,1,1], spacing:SQ3/2, spacingLabel:'√3a/2',
        atomsOnPath:'Na⁺ — Cl⁻ — Na⁺', contact:false,
        derivation:'体对角线依次经过顶点 Na⁺、体心 Cl⁻、顶点 Na⁺，阴、阳离子交替，间距为体对角线的一半 √3a/2',
        note:'沿体对角线 Na⁺ 与 Cl⁻ 交替出现，间距 √3a/2；但两者并不在此方向相切——Na⁺ 与 Cl⁻ 的真正接触方向是棱，间距 a/2。这正是“同一条对角线在不同晶型中含义不同”的关键。' }
    },
    facts:{ coordination:6, atomsPerCell:'4 / 4', packing:null,
      contact:'a/2', formula:'2(r₊ + r₋) = a', radiusText:'与离子半径比有关',
      packingNote:'教材未给出 NaCl 型晶体的空间利用率（它随 r₊/r₋ 比值变化，不可用 74% 之类的金属堆积数据）。' },
    note:'NaCl 晶胞中 Na⁺ 与 Cl⁻ 各自构成面心立方，彼此错开半个棱长；每个 Na⁺ 周围最近有 6 个 Cl⁻，每个 Cl⁻ 周围也有 6 个 Na⁺。',
    conclusion:'NaCl：配位数 <b>6</b>（Na⁺ 与 Cl⁻ 都是 6），晶胞中 Na⁺、Cl⁻ <b>各 4 个</b>；相邻 Na⁺—Cl⁻ 核间距 <b>a/2</b>。'
  };

  /* ---------- 氯化铯型 ---------- */
  var cscl = {
    id:'crystal-cscl', key:'cscl', name:'氯化铯型离子晶体', badge:'CsCl',
    lattice:{ type:'cscl', a:1.0, cell:CUBE, edgeNote:'Cl⁻ 占据 8 个顶点，Cs⁺ 位于体心（也可互换）' },
    atoms:[
      { el:'Cl', frac:[0,0,0], role:'vertex' },
      { el:'Cl', frac:[1,0,0], role:'vertex' },
      { el:'Cl', frac:[0,1,0], role:'vertex' },
      { el:'Cl', frac:[1,1,0], role:'vertex' },
      { el:'Cl', frac:[0,0,1], role:'vertex' },
      { el:'Cl', frac:[1,0,1], role:'vertex' },
      { el:'Cl', frac:[0,1,1], role:'vertex' },
      { el:'Cl', frac:[1,1,1], role:'vertex' },
      { el:'Cs', frac:[0.5,0.5,0.5], role:'body' }
    ],
    radii:{ Cs:0.4156, Cl:0.4504 },
    diagonals:{
      edge:{ label:'棱', from:[0,0,0], to:[1,0,0], spacing:1, spacingLabel:'a',
        atomsOnPath:'Cl⁻ — Cl⁻', contact:false,
        derivation:'棱上只有 2 个顶点 Cl⁻，Cs⁺ 在体心不在棱上',
        note:'CsCl 沿棱方向 Cl⁻ 与 Cl⁻ 不接触。' },
      face:{ label:'面对角线', from:[0,0,0], to:[1,1,0], spacing:SQ2, spacingLabel:'√2a',
        atomsOnPath:'Cl⁻ — Cl⁻', contact:false,
        derivation:'面对角线两端为顶点 Cl⁻，中间没有原子',
        note:'Cs⁺ 位于体心，不在任何一个面上，所以面对角线只经过 2 个 Cl⁻。' },
      body:{ label:'体对角线', from:[0,0,0], to:[1,1,1], spacing:SQ3/2, spacingLabel:'√3a/2',
        atomsOnPath:'Cl⁻ — Cs⁺ — Cl⁻', contact:true,
        derivation:'Cs⁺ 与 Cl⁻ 沿体对角线相切：r₊ + r₋ = √3a/2',
        note:'体对角线依次经过顶点 Cl⁻、体心 Cs⁺、顶点 Cl⁻，相邻间距 √3a/2；Cs⁺ 周围有 8 个 Cl⁻，配位数为 8。' }
    },
    facts:{ coordination:8, atomsPerCell:'1 / 1', packing:null,
      contact:'√3a/2', formula:'r₊ + r₋ = √3a/2', radiusText:'由离子半径比决定',
      packingNote:'教材未给出 CsCl 型晶体的空间利用率（阴、阳离子半径比不同则数值不同）。' },
    note:'CsCl 晶胞中 Cl⁻ 构成简单立方，Cs⁺ 填在立方体的中心；每个 Cs⁺ 周围有 8 个 Cl⁻，每个 Cl⁻ 周围也有 8 个 Cs⁺。',
    conclusion:'CsCl：配位数 <b>8</b>，晶胞中 Cs⁺、Cl⁻ <b>各 1 个</b>；沿体对角线相切，相邻间距 <b>√3a/2</b>。'
  };

  /* ---------- 氟化钙型 ---------- */
  var caf2 = {
    id:'crystal-caf2', key:'caf2', name:'氟化钙型离子晶体', badge:'CaF₂',
    lattice:{ type:'caf2', a:1.0, cell:CUBE, edgeNote:'Ca²⁺ 占据顶点和面心，F⁻ 占据晶胞内 8 个小立方体的中心' },
    atoms:[
      { el:'Ca', frac:[0,0,0], role:'vertex' },
      { el:'Ca', frac:[1,0,0], role:'vertex' },
      { el:'Ca', frac:[0,1,0], role:'vertex' },
      { el:'Ca', frac:[1,1,0], role:'vertex' },
      { el:'Ca', frac:[0,0,1], role:'vertex' },
      { el:'Ca', frac:[1,0,1], role:'vertex' },
      { el:'Ca', frac:[0,1,1], role:'vertex' },
      { el:'Ca', frac:[1,1,1], role:'vertex' },
      { el:'Ca', frac:[0.5,0.5,0], role:'face' },
      { el:'Ca', frac:[0.5,0.5,1], role:'face' },
      { el:'Ca', frac:[0.5,0,0.5], role:'face' },
      { el:'Ca', frac:[0.5,1,0.5], role:'face' },
      { el:'Ca', frac:[0,0.5,0.5], role:'face' },
      { el:'Ca', frac:[1,0.5,0.5], role:'face' },
      { el:'F', frac:[0.25,0.25,0.25], role:'inside' },
      { el:'F', frac:[0.25,0.25,0.75], role:'inside' },
      { el:'F', frac:[0.25,0.75,0.25], role:'inside' },
      { el:'F', frac:[0.25,0.75,0.75], role:'inside' },
      { el:'F', frac:[0.75,0.25,0.25], role:'inside' },
      { el:'F', frac:[0.75,0.25,0.75], role:'inside' },
      { el:'F', frac:[0.75,0.75,0.25], role:'inside' },
      { el:'F', frac:[0.75,0.75,0.75], role:'inside' }
    ],
    radii:{ Ca:0.1858, F:0.2472 },
    diagonals:{
      edge:{ label:'棱', from:[0,0,0], to:[1,0,0], spacing:1, spacingLabel:'a',
        atomsOnPath:'Ca²⁺ — Ca²⁺', contact:false,
        derivation:'棱上只有 2 个顶点 Ca²⁺，F⁻ 不在棱上',
        note:'CaF₂ 沿棱方向 Ca²⁺ 之间不接触。' },
      face:{ label:'面对角线', from:[0,0,0], to:[1,1,0], spacing:SQ2/2, spacingLabel:'√2a/2',
        atomsOnPath:'Ca²⁺ — Ca²⁺ — Ca²⁺', contact:false,
        derivation:'面对角线依次经过顶点 Ca²⁺、面心 Ca²⁺、顶点 Ca²⁺，相邻间距 √2a/2，三者同为阳离子',
        note:'面对角线上三个原子都是 Ca²⁺，同种离子并不相切；F⁻ 位于 8 个小立方体的体心，不落在面对角线上。' },
      body:{ label:'体对角线', from:[0,0,0], to:[1,1,1], spacing:SQ3/4, spacingLabel:'√3a/4',
        atomsOnPath:'Ca²⁺ — F⁻ — F⁻ — Ca²⁺', contact:true,
        derivation:'沿体对角线 Ca²⁺ 与 F⁻ 相切：Ca—F 间距 = √3a/4',
        note:'体对角线经过顶点 Ca²⁺、(¼,¼,¼) 的 F⁻、(¾,¾,¾) 的 F⁻ 和另一顶点 Ca²⁺，相邻间距 √3a/4；每个 Ca²⁺ 周围有 8 个 F⁻，每个 F⁻ 周围有 4 个 Ca²⁺。' }
    },
    facts:{ coordination:'Ca²⁺ 8 / F⁻ 4', atomsPerCell:'Ca 4 / F 8', packing:null,
      contact:'√3a/4', formula:'Ca—F 间距 = √3a/4', radiusText:'由离子半径比决定',
      packingNote:'教材未给出 CaF₂ 型晶体的空间利用率（取决于 r₊/r₋ 比值）。' },
    note:'CaF₂ 晶胞中 Ca²⁺ 构成面心立方，F⁻ 填在 8 个小立方体的体心，因此 Ca²⁺ : F⁻ = 4 : 8 = 1 : 2，与化学式一致。',
    conclusion:'CaF₂：Ca²⁺ 配位数 <b>8</b>、F⁻ 配位数 <b>4</b>（8:4 = 2:1）；晶胞含 Ca²⁺ <b>4</b> 个、F⁻ <b>8</b> 个。'
  };

  var variants = [sc, bcc, fcc, nacl, cscl, caf2];

  CV.configs = CV.configs || {};
  CV.configs.m4 = {
    id:'m4', renderer:'R2',
    chapter:'选择性必修2/第三章/第三节',
    title:'金属晶体与离子晶体',
    subtitle:'晶胞 · 配位数 · 空间利用率 · 对角线摊平',
    conclusion:'晶体结论藏在<b>“最近邻是谁、有多远”</b>里：先找接触方向（棱 / 面对角线 / 体对角线），再用 <b>4r=√3a</b>、<b>4r=√2a</b> 得到半径，最后数配位数。',
    hint:'点击任意原子可高亮最近邻并读出配位数；切到“对角线”模式后，屏幕下方会把三维路径摊平成带刻度的展开尺。',
    defaultVariant:'fcc',
    variants: variants,
    compare:[
      { t:'简单立方', cn:'6', n:'1', p:'52%', contact:'沿棱，2r = a' },
      { t:'体心立方', cn:'8', n:'2', p:'68%', contact:'沿体对角线，4r = √3a' },
      { t:'面心立方', cn:'12', n:'4', p:'74%', contact:'沿面对角线，4r = √2a' },
      { t:'NaCl', cn:'6 / 6', n:'4 / 4', p:'教材未给出', contact:'沿棱，a = 2(r₊+r₋)' },
      { t:'CsCl', cn:'8 / 8', n:'1 / 1', p:'教材未给出', contact:'沿体对角线，√3a/2' },
      { t:'CaF₂', cn:'8 / 4', n:'4 / 8', p:'教材未给出', contact:'沿体对角线，√3a/4' }
    ],
    goal:"四种堆积方式的配位数、晶胞原子数、空间利用率为什么不同？“4r=√3a”和“4r=√2a”分别对应哪条对角线？",
    why:"原子在哪个方向相切，就决定了半径与棱长的关系：体心立方沿体对角线相切（4r=√3a），面心立方沿面对角线相切（4r=√2a），简单立方沿棱相切（2r=a）。接触方向越“密集”，同样体积里能塞进的原子越多，空间利用率就越高：52% → 68% → 74%。",
    quiz:{
      question:'体心立方晶胞中，沿体对角线方向相邻两个原子（顶点原子与体心原子）的间距是（　）',
      options:[
        '√3a/2',
        'a/2',
        '√2a/2',
        '√3a'
      ],
      answer:0,
      steps:[
        { t:'确定接触方向', d:'体心立方的体心原子与 8 个顶点原子相切，接触方向是<b>体对角线</b>，不是棱，也不是面对角线。' },
        { t:'找相邻间距', d:'体对角线总长为 √3a，顶点—体心只占一半，所以相邻间距 = <b>√3a/2</b>。' },
        { t:'推出半径', d:'两球相切时 2r = √3a/2，即 <b>4r = √3a</b>，所以 r = √3a/4；一个晶胞含 8×1/8 + 1 = 2 个原子，配位数 8。' }
      ],
      diagnosis:[
        '',
        '你把棱长的一半当成了接触距离：a/2 是面心立方/离子晶体的问题里的量，体心立方的接触方向是体对角线。',
        '你套用了面心立方的公式：√2a/2 是<b>面对角线</b>上顶点—面心的距离，体心立方没有面心原子。',
        '你算的是整条体对角线的长度：√3a 是顶点到顶点，中间还隔着体心原子，相邻间距要除以 2。'
      ]
    }
  };
})();
