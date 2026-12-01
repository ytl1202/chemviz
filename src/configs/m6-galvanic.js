/* ============================================================
   M6 · 选择性必修1 第四章第一节《原电池》—— R5 电化学渲染器
   单液（Zn—Cu—稀硫酸）↔ 双液（ZnSO₄ ‖ CuSO₄，带盐桥）一键对比
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  CV.configs = CV.configs || {};
  CV.configs.m6 = {
    id:'m6', renderer:'R5',
    timeline:{ duration:10, loop:true, keyframes:[ { p:0, name:'闭合回路' }, { p:0.5, name:'电子转移中' }, { p:1, name:'离子迁移完成' } ] },
    chapter:'选择性必修1/第四章/第一节',
    title:'原电池',
    subtitle:'电子流向 · 离子迁移 · 电极反应式',
    conclusion:'原电池中<b>负极发生氧化反应（失电子）</b>，<b>正极发生还原反应（得电子）</b>；电子经导线由负极流向正极，溶液中的<b>阳离子向正极迁移</b>，内外电路构成闭合回路。',
    hint:'点“演示电子转移”观察导线上的电子与溶液中的离子；切换单液/双液可对比盐桥的作用。',
    defaultCell:'single',
    cells:[
      {
        key:'single', name:'单液原电池（Zn—Cu—稀硫酸）', short:'单液',
        electrodes:[
          { el:'Zn', name:'锌片', pos:[-1.5,0,0], polarity:'负极', role:'失电子' },
          { el:'Cu', name:'铜片', pos:[1.5,0,0], polarity:'正极', role:'得电子' }
        ],
        solution:{ name:'稀硫酸', color:'#4fa8e0', ions:[
          { el:'H', text:'H⁺', dir:'+', desc:'H⁺ 移向正极（铜片）' },
          { el:'SO4', text:'SO₄²⁻', dir:'-', desc:'SO₄²⁻ 移向负极（锌片）' }
        ]},
        saltBridge:false,
        electrons:'由锌片（负极）经导线流向铜片（正极）',
        half:[
          { side:'负极（氧化反应）', eq:'Zn − 2e⁻ = Zn²⁺', focus:'loss' },
          { side:'正极（还原反应）', eq:'2H⁺ + 2e⁻ = H₂↑', focus:'gain' }
        ],
        total:'Zn + 2H⁺ = Zn²⁺ + H₂↑',
        emf:'0.76 V',
        note:'单液电池中 Zn 直接与稀硫酸接触，部分化学能会转化为热能，电流效率较低——这正是双液电池（加盐桥）要解决的问题。'
      },
      {
        key:'double', name:'双液原电池（ZnSO₄ ‖ CuSO₄，带盐桥）', short:'双液',
        electrodes:[
          { el:'Zn', name:'锌片', pos:[-1.5,0,0], polarity:'负极', role:'失电子' },
          { el:'Cu', name:'铜片', pos:[1.5,0,0], polarity:'正极', role:'得电子' }
        ],
        solution:{ name:'ZnSO₄ / CuSO₄', color:'#4fa8e0', ions:[
          { el:'Zn', text:'Zn²⁺', dir:'-', desc:'Zn²⁺ 留在负极区' },
          { el:'Cu', text:'Cu²⁺', dir:'+', desc:'Cu²⁺ 移向正极得电子' }
        ]},
        saltBridge:true,
        bridge:{ left:'Cl⁻ → 负极区', right:'K⁺ → 正极区', text:'盐桥（KCl 溶液）中的 K⁺ 移向正极区、Cl⁻ 移向负极区，保持两侧溶液电中性' },
        electrons:'由锌片（负极）经导线流向铜片（正极）',
        half:[
          { side:'负极（氧化反应）', eq:'Zn − 2e⁻ = Zn²⁺', focus:'loss' },
          { side:'正极（还原反应）', eq:'Cu²⁺ + 2e⁻ = Cu', focus:'gain' }
        ],
        total:'Zn + Cu²⁺ = Zn²⁺ + Cu',
        emf:'1.10 V',
        note:'Zn 与 CuSO₄ 溶液被盐桥隔开，避免 Zn 直接置换 Cu，化学能更多地转化为电能；盐桥还能维持两池的电中性，使电流持续。'
      }
    ],
    goal:"原电池中电子从哪里来、到哪里去？为什么阳离子要向正极迁移？",
    why:"活泼金属 Zn 失电子被氧化，电子经导线流向铜片，所以外电路中电子由负极流向正极；为了保持溶液电中性，内电路中阳离子移向正极、阴离子移向负极，内外电路共同构成闭合回路，电流才能持续。",
    quiz:{
      question:'关于锌铜原电池（Zn—Cu—稀硫酸），下列说法正确的是（　）',
      options:[
        '铜片是负极，发生氧化反应',
        '电子由锌片经导线流向铜片，H⁺ 在铜片上得电子生成 H₂',
        '溶液中 H⁺ 移向锌片，SO₄²⁻ 移向铜片',
        '锌片上发生还原反应，质量增加'
      ],
      answer:1,
      steps:[
        { t:'先判断正负极', d:'Zn 比 Cu 活泼，Zn 失电子被氧化，作<b>负极</b>；Cu 作正极，溶液中的 H⁺ 在其表面得电子。' },
        { t:'再看电子与离子的移动方向', d:'外电路：电子由负极（Zn）经导线流向正极（Cu）；内电路：<b>阳离子 H⁺ 向正极迁移</b>，阴离子 SO₄²⁻ 向负极迁移。' },
        { t:'最后核对电极反应式', d:'负极 Zn − 2e⁻ = Zn²⁺（锌片溶解、质量减小）；正极 2H⁺ + 2e⁻ = H₂↑。' }
      ],
      diagnosis:[
        '你把正负极弄反了：活泼金属 Zn 失电子作负极，铜片是正极；负极发生的是氧化反应。',
        '',
        '你记反了离子的移动方向：原电池内电路中，<b>阳离子移向正极</b>、阴离子移向负极。',
        '你把负极的氧化反应记成了还原：锌片失电子被氧化，逐渐溶解，质量减小。'
      ]
    }
  };
})();