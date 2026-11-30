/* ============================================================
   P1-3 · 选择性必修3 第二章第三节《芳香烃》—— R1
   苯的平面正六边形 + 大 π 键；可切换到凯库勒式做对照。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var rc = 1.39, rh = 2.48;
  var atoms = [];
  for(var i = 0; i < 6; i++){
    var ph = i * Math.PI / 3;
    atoms.push({ el:'C', pos:[Math.round(rc*Math.cos(ph)*10000)/10000, 0, Math.round(rc*Math.sin(ph)*10000)/10000] });
  }
  for(var j = 0; j < 6; j++){
    var p2 = j * Math.PI / 3;
    atoms.push({ el:'H', pos:[Math.round(rh*Math.cos(p2)*10000)/10000, 0, Math.round(rh*Math.sin(p2)*10000)/10000] });
  }

  var ringBonds = [
    { a:0, b:1, order:1, type:'sigma', aromatic:true },
    { a:1, b:2, order:1, type:'sigma', aromatic:true },
    { a:2, b:3, order:1, type:'sigma', aromatic:true },
    { a:3, b:4, order:1, type:'sigma', aromatic:true },
    { a:4, b:5, order:1, type:'sigma', aromatic:true },
    { a:5, b:0, order:1, type:'sigma', aromatic:true }
  ];
  var chBonds = [];
  for(var k = 0; k < 6; k++) chBonds.push({ a:k, b:k + 6, order:1, type:'sigma' });

  /* 凯库勒式：三个交替的双键 */
  var kekule = ringBonds.map(function(b){ return { a:b.a, b:b.b, order:1, type:'sigma' }; });
  [0, 2, 4].forEach(function(i){
    kekule[i].order = 2;
    kekule[i].piNormal = [0, 1, 0];
  });

  var sites = [];
  for(var s = 0; s < 6; s++) sites.push({ i:s, label:'取代位点', color:'#ffd166' });

  CV.configs = CV.configs || {};
  CV.configs.p3 = {
    id:'p3', renderer:'R1',
    chapter:'选择性必修3/第二章/第三节',
    title:'芳香烃',
    subtitle:'苯的平面结构 · 大 π 键 · 取代反应位点',
    conclusion:'苯是<b>平面正六边形</b>分子，12 个原子共平面，键角 <b>120°</b>；6 个 p 轨道垂直于环平面并相互平行，形成<b>大 π 键（π⁶₆）</b>，所以 6 个碳碳键完全等同（139 pm），不能用单双键交替解释。',
    hint:'切换“离域大 π 键 / 凯库勒式”对比两种结构模型；金色圆环标出可发生取代反应的 6 个碳原子位置。',
    defaultMolecule:'benzene',
    molecules:[
      {
        key:'benzene', name:'苯', formula:'C₆H₆',
        brief:'12 个原子共平面的正六边形，6 个 p 轨道离域形成大 π 键。',
        atoms:atoms,
        bonds:ringBonds.concat(chBonds),
        hyb:{ center:0, type:'sp2' },
        aromatic:{ ring:[0,1,2,3,4,5], radius:1.39, center:[0,0,0], normal:[0,1,0],
          text:'6 个 p 轨道离域形成大 π 键（π⁶₆）' },
        angles:[{ a:1, b:5, center:0, name:'C—C—C', expect:120 }],
        sites:sites,
        views:[
          {
            label:'离域大 π 键',
            showAromatic:true,
            bonds:ringBonds.concat(chBonds),
            note:'6 个未杂化 p 轨道“肩并肩”重叠，π 电子不再属于某两个碳原子，而是在整个环上离域。'
          },
          {
            label:'凯库勒式',
            showAromatic:false,
            bonds:kekule.concat(chBonds),
            note:'凯库勒式用 3 个交替双键表示苯，但它无法解释：6 个 C—C 键长完全相等、苯不能使溴水因加成而褪色。真实的苯是大 π 键。'
          }
        ],
        facts:[
          { k:'空间构型', v:'平面正六边形（12 原子共平面）' },
          { k:'键角', v:'120°' },
          { k:'杂化方式', v:'sp² 杂化' },
          { k:'大 π 键', v:'6 个 p 轨道离域，π⁶₆' },
          { k:'碳碳键长', v:'139 pm（介于 134 与 154 pm 之间）' }
        ],
        note:'苯分子中碳碳键完全相同，说明不存在单双键交替；苯的化学性质以取代反应为主，加成反应比烯烃困难得多。',
        conclusion:'苯是<b>平面正六边形</b>分子，12 个原子共平面，键角 <b>120°</b>；6 个 p 轨道离域形成<b>大 π 键</b>。'
      }
    ],
    goal:"苯为什么既不是单双键交替，又能发生取代反应？大 π 键到底“大”在哪里？",
    why:"6 个碳原子各自有 1 个未杂化的 p 轨道，它们垂直于环平面、相互平行并彼此重叠，6 个 π 电子不再属于某两个碳，而是在整个环上离域。电子离域使体系能量降低、6 个 C—C 键完全等同（139 pm），因此苯表现出“芳香性”，以取代反应为主。",
    quiz:{
      question:'下列关于苯分子的说法中，正确的是（　）',
      options:[
        '苯分子中存在单双键交替，所以能使溴水褪色',
        '苯分子中 12 个原子共平面，6 个碳碳键完全等同',
        '苯分子中所有碳原子都是 sp³ 杂化',
        '苯的大 π 键只由 3 个 p 轨道形成'
      ],
      answer:1,
      steps:[
        { t:'看空间结构', d:'苯是平面正六边形，12 个原子（6 个 C + 6 个 H）共平面，键角 120°，C 为 sp² 杂化。' },
        { t:'看键长证据', d:'X 射线衍射测得 6 个 C—C 键长都是 139 pm，介于 C—C（154 pm）与 C=C（134 pm）之间，说明它们完全等同。' },
        { t:'看大 π 键', d:'每个碳的 1 个未杂化 p 轨道垂直于环平面、相互平行、彼此重叠，6 个 p 轨道离域形成 π⁶₆，因此不能用单双键交替解释。' }
      ],
      diagnosis:[
        '你把凯库勒式当成了真实结构：苯不能使溴水因加成而褪色，这正是“不存在单双键交替”的证据。',
        '',
        '苯中碳原子是 sp² 杂化（平面三角形），sp³ 会得到四面体构型、无法形成平面正六边形。',
        '大 π 键由 6 个碳原子的 6 个 p 轨道共同形成，不是 3 个；这也是 6 个 π 电子能均匀分布的原因。'
      ]
    }
  };
})();
