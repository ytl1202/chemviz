/* ============================================================
   P1-4 · 选择性必修3 第二章第二节《烯烃 炔烃》—— R1
   乙烯 sp² 平面（120°）、乙炔 sp 直线（180°）、2-丁烯顺反异构切换
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  /* 甲基的三个氢：以 C→母体碳方向为轴，按 109°28′ 展开 */
  function methylH(cPos, towardPos){
    var d = [towardPos[0]-cPos[0], towardPos[1]-cPos[1], towardPos[2]-cPos[2]];
    var l = Math.hypot(d[0], d[1], d[2]);
    var u = [d[0]/l, d[1]/l, d[2]/l];
    var e1 = Math.abs(u[2]) < 0.9 ? [0,0,1] : [1,0,0];
    var e2 = [ u[1]*e1[2]-u[2]*e1[1], u[2]*e1[0]-u[0]*e1[2], u[0]*e1[1]-u[1]*e1[0] ];
    var l2 = Math.hypot(e2[0], e2[1], e2[2]);
    e2 = [e2[0]/l2, e2[1]/l2, e2[2]/l2];
    var e1b = [ u[1]*e2[2]-u[2]*e2[1], u[2]*e2[0]-u[0]*e2[2], u[0]*e2[1]-u[1]*e2[0] ];
    var out = [];
    for(var i = 0; i < 3; i++){
      var ph = i * 2 * Math.PI / 3;
      var dir = [
        -u[0]/3 + Math.sqrt(8)/3 * (Math.cos(ph)*e1b[0] + Math.sin(ph)*e2[0]),
        -u[1]/3 + Math.sqrt(8)/3 * (Math.cos(ph)*e1b[1] + Math.sin(ph)*e2[1]),
        -u[2]/3 + Math.sqrt(8)/3 * (Math.cos(ph)*e1b[2] + Math.sin(ph)*e2[2])
      ];
      out.push({ el:'H', pos:[cPos[0]+dir[0]*1.09, cPos[1]+dir[1]*1.09, cPos[2]+dir[2]*1.09] });
    }
    return out;
  }

  function butene(cis){
    var c2 = [-0.67, 0, 0], c3 = [0.67, 0, 0];
    var c1 = [-1.42, 1.299, 0];
    var c4 = cis ? [1.42, 1.299, 0] : [1.42, -1.299, 0];
    var h2 = [-1.21, -0.9353, 0];
    var h3 = cis ? [1.21, -0.9353, 0] : [1.21, 0.9353, 0];
    var atoms = [
      { el:'C', pos:c1 }, { el:'C', pos:c2 }, { el:'C', pos:c3 }, { el:'C', pos:c4 },
      { el:'H', pos:h2 }, { el:'H', pos:h3 }
    ].concat(methylH(c1, c2)).concat(methylH(c4, c3));
    var bonds = [
      { a:1, b:2, order:2, type:'sigma', piNormal:[0,0,1] },
      { a:0, b:1, order:1, type:'sigma' },
      { a:2, b:3, order:1, type:'sigma' },
      { a:1, b:4, order:1, type:'sigma' },
      { a:2, b:5, order:1, type:'sigma' }
    ];
    for(var i = 6; i < atoms.length; i++){
      bonds.push({ a: i < 9 ? 0 : 3, b:i, order:1, type:'sigma' });
    }
    return { atoms:atoms, bonds:bonds };
  }

  var trans = butene(false), cis = butene(true);

  CV.configs = CV.configs || {};
  CV.configs.p4 = {
    id:'p4', renderer:'R1',
    chapter:'选择性必修3/第二章/第二节',
    title:'烯烃 炔烃',
    subtitle:'sp² 平面 · sp 直线 · 顺反异构',
    conclusion:'C=C 中的 π 键使双键不能旋转：乙烯是<b>平面形</b>、键角 <b>120°</b>；乙炔是<b>直线形</b>、键角 <b>180°</b>；2-丁烯因双键两侧的基团排布不同，存在<b>顺反异构</b>。',
    hint:'切换“反式 / 顺式”观察两个甲基的位置变化；切到乙炔后测量键角应为 180°。',
    defaultMolecule:'c2h4',
    molecules:[
      {
        key:'c2h4', name:'乙烯', formula:'C₂H₄',
        brief:'两个碳原子均为 sp² 杂化，6 个原子共平面，C=C 由 1 个 σ 键和 1 个 π 键组成。',
        atoms:[
          { el:'C', pos:[-0.67,0,0] }, { el:'C', pos:[0.67,0,0] },
          { el:'H', pos:[-1.21,0.9353,0] }, { el:'H', pos:[-1.21,-0.9353,0] },
          { el:'H', pos:[1.21,0.9353,0] }, { el:'H', pos:[1.21,-0.9353,0] }
        ],
        bonds:[
          { a:0, b:1, order:2, type:'sigma', piNormal:[0,0,1] },
          { a:0, b:2, order:1, type:'sigma' }, { a:0, b:3, order:1, type:'sigma' },
          { a:1, b:4, order:1, type:'sigma' }, { a:1, b:5, order:1, type:'sigma' }
        ],
        hyb:{ center:0, type:'sp2' },
        angles:[{ a:2, b:3, center:0, name:'H—C—H', expect:120 }, { a:1, b:2, center:0, name:'C—C—H', expect:120 }],
        facts:[
          { k:'空间构型', v:'平面形（6 原子共平面）' },
          { k:'键角', v:'约 120°' },
          { k:'杂化方式', v:'sp² 杂化' },
          { k:'C=C', v:'1 个 σ 键 + 1 个 π 键' }
        ],
        note:'π 键的电子云分布在双键所在平面的上下两侧；旋转 C=C 会使两个 p 轨道不再平行、π 键被破坏，因此双键不能自由旋转。',
        conclusion:'乙烯是<b>平面形</b>分子，键角 <b>120°</b>，C=C 由 <b>1σ + 1π</b> 组成。'
      },
      {
        key:'c2h2', name:'乙炔', formula:'C₂H₂',
        brief:'碳原子为 sp 杂化，4 个原子共直线，C≡C 由 1 个 σ 键和 2 个 π 键组成。',
        atoms:[
          { el:'C', pos:[-0.6,0,0] }, { el:'C', pos:[0.6,0,0] },
          { el:'H', pos:[-1.66,0,0] }, { el:'H', pos:[1.66,0,0] }
        ],
        bonds:[
          { a:0, b:1, order:3, type:'sigma', piNormal:[0,1,0], piNormal2:[0,0,1] },
          { a:0, b:2, order:1, type:'sigma' }, { a:1, b:3, order:1, type:'sigma' }
        ],
        hyb:{ center:0, type:'sp' },
        angles:[{ a:2, b:3, center:0, name:'H—C≡C', expect:180 }],
        facts:[
          { k:'空间构型', v:'直线形（4 原子共直线）' },
          { k:'键角', v:'180°' },
          { k:'杂化方式', v:'sp 杂化' },
          { k:'C≡C', v:'1 个 σ 键 + 2 个 π 键' }
        ],
        note:'两个 π 键的 p 轨道分别沿两个互相垂直的方向重叠，π 电子云呈圆筒形包围在 C≡C 键轴周围。',
        conclusion:'乙炔是<b>直线形</b>分子，键角 <b>180°</b>，C≡C 由 <b>1σ + 2π</b> 组成。'
      },
      {
        key:'butene', name:'2-丁烯（顺反异构）', formula:'C₄H₈',
        brief:'双键两端各连有不同的基团时存在顺反异构：两个甲基在双键同侧为顺式，异侧为反式。',
        atoms:trans.atoms,
        bonds:trans.bonds,
        angles:[{ a:0, b:2, center:1, name:'C—C=C', expect:120 }],
        views:[
          {
            label:'反式', atoms:trans.atoms, bonds:trans.bonds,
            note:'两个甲基位于双键两侧（反式），分子更对称、更稳定，熔点高于顺式。'
          },
          {
            label:'顺式', atoms:cis.atoms, bonds:cis.bonds,
            note:'两个甲基位于双键同侧（顺式）。顺、反两种结构不能通过旋转双键相互转化，属于两种不同的物质。'
          }
        ],
        facts:[
          { k:'空间构型', v:'平面（双键碳及其相连原子共平面）' },
          { k:'键角', v:'约 120°' },
          { k:'异构类型', v:'顺反异构（几何异构）' },
          { k:'顺反异构条件', v:'双键两端各连两个不同的基团' }
        ],
        note:'若双键某一端的两个基团相同（如 2-甲基-2-丁烯），则不存在顺反异构——这是判断顺反异构是否存在的关键。',
        conclusion:'2-丁烯中 C=C 不能旋转，两个甲基在<b>同侧为顺式、异侧为反式</b>，二者是两种不同的物质。'
      }
    ],
    goal:"为什么乙烯是平面形、乙炔是直线形？2-丁烯为什么会有顺反两种不同的物质？",
    why:"双键中的 π 键要求两个 p 轨道保持平行，一旦绕 C=C 旋转，p 轨道就不再平行、π 键被破坏。所以双键不能自由旋转，双键两端各连两个不同基团时，就会固定成顺式与反式两种不同的物质。",
    quiz:{
      question:'下列物质中，存在顺反异构的是（　）',
      options:[
        'CH₂=CH₂',
        'CH₃—CH=CH—CH₃',
        'CH₂=C(CH₃)₂',
        'CH₃—CH₂—CH=CH₂（1-丁烯）'
      ],
      answer:1,
      steps:[
        { t:'明确顺反异构的条件', d:'双键不能旋转；只有<b>双键两端每个碳上都连有两个不同的原子或基团</b>时，才会出现顺、反两种排布。' },
        { t:'逐个检查双键两端', d:'2-丁烯：左侧碳连 H 和 CH₃，右侧碳也连 H 和 CH₃，两个碳都连两个不同基团 → 存在顺反异构。' },
        { t:'排除不符合条件的', d:'乙烯两端各连两个 H；2-甲基丙烯的一端连两个 CH₃；1-丁烯的一端连两个 H —— 都不满足条件。' }
      ],
      diagnosis:[
        '乙烯双键两端各连着两个相同的 H，交换位置得到的还是同一个分子，没有顺反异构。',
        '',
        '2-甲基丙烯中双键的一个碳上连了两个相同的 CH₃，交换后结构不变，所以没有顺反异构。',
        '1-丁烯中双键的端基碳连了两个 H，同样不满足“每个碳连两个不同基团”的条件。'
      ]
    }
  };
})();
