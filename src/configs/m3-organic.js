/* ============================================================
   M3 · 必修第二册 第七章第一节《认识有机化合物》—— R1 分子渲染器
   甲烷正四面体（109°28′ 可拖拽量角）→ 乙烷 / 乙烯 / 乙炔 / 苯 一键切换，
   键角、杂化类型、π 键（含苯的大 π 键）随配置联动。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  var mols = [
    {
      key:'ch4', name:'甲烷', formula:'CH₄',
      brief:'碳原子与 4 个氢原子形成 4 个完全等同的 σ 键，空间构型为正四面体。',
      atoms:[
        { el:'C', pos:[0,0,0] },
        { el:'H', pos:[0.6293,0.6293,0.6293] },
        { el:'H', pos:[0.6293,-0.6293,-0.6293] },
        { el:'H', pos:[-0.6293,0.6293,-0.6293] },
        { el:'H', pos:[-0.6293,-0.6293,0.6293] }
      ],
      bonds:[
        { a:0, b:1, order:1, type:'sigma' },
        { a:0, b:2, order:1, type:'sigma' },
        { a:0, b:3, order:1, type:'sigma' },
        { a:0, b:4, order:1, type:'sigma' }
      ],
      hyb:{ center:0, type:'sp3' },
      angles:[{ a:1, b:2, center:0, name:'H—C—H', expect:109.4712 }],
      facts:[
        { k:'空间构型', v:'正四面体' },
        { k:'键角', v:'109°28′' },
        { k:'杂化方式', v:'sp³ 杂化' },
        { k:'键长', v:'C—H 109 pm' }
      ],
      note:'甲烷的 4 个 C—H 键完全等同，二氯甲烷（CH₂Cl₂）只有一种结构，可证明甲烷是正四面体而不是平面正方形。',
      conclusion:'甲烷是<b>正四面体</b>结构，H—C—H 键角 <b>109°28′</b>，4 个 C—H 键完全等同。'
    },
    {
      key:'c2h6', name:'乙烷', formula:'C₂H₆',
      brief:'两个 sp³ 杂化的碳原子以 C—C σ 键相连，可绕键轴旋转。',
      atoms:[
        { el:'C', pos:[-0.77,0,0] },
        { el:'C', pos:[0.77,0,0] },
        { el:'H', pos:[-1.1333,1.0277,0] },
        { el:'H', pos:[-1.1333,-0.5138,0.89] },
        { el:'H', pos:[-1.1333,-0.5138,-0.89] },
        { el:'H', pos:[1.1333,0.5138,0.89] },
        { el:'H', pos:[1.1333,-1.0277,0] },
        { el:'H', pos:[1.1333,0.5138,-0.89] }
      ],
      bonds:[
        { a:0, b:1, order:1, type:'sigma' },
        { a:0, b:2, order:1, type:'sigma' },
        { a:0, b:3, order:1, type:'sigma' },
        { a:0, b:4, order:1, type:'sigma' },
        { a:1, b:5, order:1, type:'sigma' },
        { a:1, b:6, order:1, type:'sigma' },
        { a:1, b:7, order:1, type:'sigma' }
      ],
      angles:[{ a:1, b:2, center:0, name:'H—C—H', expect:109.469 }],
      facts:[
        { k:'空间构型', v:'两个四面体共用一个顶点' },
        { k:'键角', v:'约 109°28′' },
        { k:'杂化方式', v:'sp³ 杂化' },
        { k:'键长', v:'C—C 154 pm' }
      ],
      note:'乙烷中的 C—C 是 σ 键，可绕键轴旋转，因此乙烷有无数种构象（教材图示为交错式）。',
      conclusion:'乙烷中 C—C 为 <b>σ 键</b>，可绕键轴旋转；每个碳仍保持<b>四面体</b>取向。'
    },
    {
      key:'c2h4', name:'乙烯', formula:'C₂H₄',
      brief:'两个碳原子均为 sp² 杂化，6 个原子共平面；C=C 由 1 个 σ 键和 1 个 π 键组成。',
      atoms:[
        { el:'C', pos:[-0.67,0,0] },
        { el:'C', pos:[0.67,0,0] },
        { el:'H', pos:[-1.21,0.9353,0] },
        { el:'H', pos:[-1.21,-0.9353,0] },
        { el:'H', pos:[1.21,0.9353,0] },
        { el:'H', pos:[1.21,-0.9353,0] }
      ],
      bonds:[
        { a:0, b:1, order:2, type:'sigma', piNormal:[0,0,1] },
        { a:0, b:2, order:1, type:'sigma' },
        { a:0, b:3, order:1, type:'sigma' },
        { a:1, b:4, order:1, type:'sigma' },
        { a:1, b:5, order:1, type:'sigma' }
      ],
      hyb:{ center:0, type:'sp2' },
      angles:[{ a:2, b:3, center:0, name:'H—C—H', expect:120 }, { a:1, b:2, center:0, name:'C—C—H', expect:120 }],
      facts:[
        { k:'空间构型', v:'平面形（6 原子共平面）' },
        { k:'键角', v:'约 120°' },
        { k:'杂化方式', v:'sp² 杂化' },
        { k:'C=C 组成', v:'1 个 σ 键 + 1 个 π 键' }
      ],
      note:'π 键由两个未杂化的 p 轨道“肩并肩”重叠形成，电子云分布在 C=C 所在平面的上下两侧（图中橙黄色两片）；旋转 C=C 会破坏 π 键，所以乙烯不能绕 C=C 旋转。',
      conclusion:'乙烯是<b>平面形</b>分子，键角 <b>120°</b>；C=C 由 <b>1 个 σ 键 + 1 个 π 键</b>组成，π 电子云在平面上下两片。'
    },
    {
      key:'c2h2', name:'乙炔', formula:'C₂H₂',
      brief:'碳原子为 sp 杂化，4 个原子共直线；C≡C 由 1 个 σ 键和 2 个 π 键组成。',
      atoms:[
        { el:'C', pos:[-0.6,0,0] },
        { el:'C', pos:[0.6,0,0] },
        { el:'H', pos:[-1.66,0,0] },
        { el:'H', pos:[1.66,0,0] }
      ],
      bonds:[
        { a:0, b:1, order:3, type:'sigma', piNormal:[0,1,0], piNormal2:[0,0,1] },
        { a:0, b:2, order:1, type:'sigma' },
        { a:1, b:3, order:1, type:'sigma' }
      ],
      hyb:{ center:0, type:'sp' },
      angles:[{ a:2, b:3, center:0, name:'H—C≡C', expect:180 }],
      facts:[
        { k:'空间构型', v:'直线形（4 原子共直线）' },
        { k:'键角', v:'180°' },
        { k:'杂化方式', v:'sp 杂化' },
        { k:'C≡C 组成', v:'1 个 σ 键 + 2 个 π 键' }
      ],
      note:'两个 π 键分别由两组互相垂直的 p 轨道重叠形成，因此乙炔的 π 电子云呈“圆筒状”包裹在 C≡C 键轴周围。',
      conclusion:'乙炔是<b>直线形</b>分子，键角 <b>180°</b>；C≡C 由 <b>1 个 σ 键 + 2 个 π 键</b>组成。'
    },
    {
      key:'c6h6', name:'苯', formula:'C₆H₆',
      brief:'12 个原子共平面，每个碳原子 sp² 杂化，6 个未杂化 p 轨道垂直于环平面，形成大 π 键。',
      atoms:[
        { el:'C', pos:[1.39,0,0] },
        { el:'C', pos:[0.695,0,1.2038] },
        { el:'C', pos:[-0.695,0,1.2038] },
        { el:'C', pos:[-1.39,0,0] },
        { el:'C', pos:[-0.695,0,-1.2038] },
        { el:'C', pos:[0.695,0,-1.2038] },
        { el:'H', pos:[2.48,0,0] },
        { el:'H', pos:[1.24,0,2.1477] },
        { el:'H', pos:[-1.24,0,2.1477] },
        { el:'H', pos:[-2.48,0,0] },
        { el:'H', pos:[-1.24,0,-2.1477] },
        { el:'H', pos:[1.24,0,-2.1477] }
      ],
      bonds:[
        { a:0, b:1, order:1, type:'sigma', aromatic:true },
        { a:1, b:2, order:1, type:'sigma', aromatic:true },
        { a:2, b:3, order:1, type:'sigma', aromatic:true },
        { a:3, b:4, order:1, type:'sigma', aromatic:true },
        { a:4, b:5, order:1, type:'sigma', aromatic:true },
        { a:5, b:0, order:1, type:'sigma', aromatic:true },
        { a:0, b:6, order:1, type:'sigma' },
        { a:1, b:7, order:1, type:'sigma' },
        { a:2, b:8, order:1, type:'sigma' },
        { a:3, b:9, order:1, type:'sigma' },
        { a:4, b:10, order:1, type:'sigma' },
        { a:5, b:11, order:1, type:'sigma' }
      ],
      hyb:{ center:0, type:'sp2' },
      aromatic:{ ring:[0,1,2,3,4,5], radius:1.39, center:[0,0,0], normal:[0,1,0], text:'6 个 p 轨道离域形成大 π 键（π⁶₆）' },
      angles:[{ a:1, b:5, center:0, name:'C—C—C', expect:120 }],
      facts:[
        { k:'空间构型', v:'平面正六边形（12 原子共平面）' },
        { k:'键角', v:'120°' },
        { k:'杂化方式', v:'sp² 杂化' },
        { k:'大 π 键', v:'6 个 p 轨道离域，π⁶₆' },
        { k:'碳碳键长', v:'139 pm（介于 134 与 154 pm 之间）' }
      ],
      note:'苯分子中 6 个碳原子的 p 轨道垂直于环平面并相互平行，彼此“肩并肩”重叠，形成遍布整个环的大 π 键。6 个 π 电子不属于某一个碳原子，因此苯的碳碳键长完全相等，不是单双键交替。',
      conclusion:'苯是<b>平面正六边形</b>分子，12 个原子共平面；6 个 p 轨道离域形成<b>大 π 键（π⁶₆）</b>，碳碳键键长完全相同（139 pm）。'
    }
  ];

  CV.configs = CV.configs || {};
  CV.configs.m3 = {
    id:'m3', renderer:'R1',
    chapter:'必修第二册/第七章/第一节',
    title:'认识有机化合物',
    subtitle:'甲烷正四面体 · 键角测量 · 杂化与 π 键',
    conclusion:'有机物的空间构型由<b>σ 键方向</b>决定；π 键的存在使分子共平面、不能绕双键旋转。拖动量角弧线可验证甲烷键角为 <b>109°28′</b>。',
    hint:'点击分子下方的“测量键角”，然后拖动弧线上的圆点即可实时改变并读取角度；右下角三视图可一键切换视线方向。',
    defaultMolecule:'ch4',
    molecules: mols,
    goal:"甲烷为什么是正四面体？乙烯、乙炔、苯的碳原子分别怎样杂化，键角为什么是 109°28′、120°、180°？",
    why:"碳的 4 个 sp³ 杂化轨道指向正四面体的 4 个顶点，彼此夹角 109°28′；sp² 杂化轨道在同一平面内、夹角 120°；sp 杂化轨道呈直线、夹角 180°。轨道方向决定键的方向，键的方向决定分子的空间构型，这就是“构型由杂化方式决定”的原因。",
    quiz:{
      question:'下列关于甲烷、乙烯、乙炔、苯的说法中，正确的是（　）',
      options:[
        '甲烷分子中的 4 个 C—H 键并不完全等同',
        '乙烯分子中所有原子共平面，H—C—H 键角约为 120°',
        '乙炔分子中的 C≡C 由 3 个 σ 键构成',
        '苯分子中碳碳键是单双键交替，键长不相等'
      ],
      answer:1,
      steps:[
        { t:'先判断构型与杂化', d:'甲烷 sp³ → 正四面体；乙烯 sp² → 平面形，键角约 120°；乙炔 sp → 直线形，180°；苯 sp² → 平面正六边形。' },
        { t:'再数 σ 键与 π 键', d:'重键中只有 1 个 σ 键：C=C 是 1σ+1π，C≡C 是 1σ+2π。' },
        { t:'最后看苯的特殊性', d:'苯的 6 个 p 轨道离域成大 π 键，碳碳键长完全相同（139 pm），不存在单双键交替。' }
      ],
      diagnosis:[
        '你忽略了正四面体的对称性：甲烷的 4 个 C—H 键完全等同，CH₂Cl₂ 只有一种结构就是证据。',
        '',
        '你把重键当成了多个 σ 键：C≡C 中只有 1 个 σ 键，另外 2 个是 π 键。',
        '你用了苯的“凯库勒式”单双键交替结构：真实的苯中 6 个 p 轨道离域形成大 π 键，碳碳键长相等。'
      ]
    }
  };
})();
