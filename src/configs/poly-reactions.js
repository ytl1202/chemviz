/* ============================================================
   轮次六 · 长链反应库（配置层）
   6 条反应覆盖 5 类：加聚-均聚 / 加聚-共聚 / 缩聚 / 开环聚合 / 逐步加成
   新增一条反应 = 在 CV.polyReactions 里加一个对象，渲染器 R8 不改代码
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  /* ---------- 分类表 5 条易错点（界面文字，来自配置） ---------- */
  CV.polyTips = [
    '共聚是加聚的一种（两种以上单体一起加聚），不是独立于加聚的第三类。',
    '缩聚一定有小分子副产物；加聚、开环聚合、逐步加成没有。',
    '开环聚合的单体是环状化合物（如己内酰胺、环氧乙烷），开环后连成长链。',
    '逐步加成（聚氨酯）无小分子，但属于逐步聚合，不是加聚。',
    '交联/硫化是把已有的链连成网状（B-19），不属于“拼成长链”。'
  ];

  /* ---------- 6 条反应 ---------- */
  CV.polyReactions = [
    {
      id:'addition-polyethylene', code:'R-01',
      category:'加聚-均聚', mechanism:'链式', extension:false,
      title:'乙烯加聚生成聚乙烯',
      monomerFeature:'含 C=C 双键（1 种单体）', byproduct:'无',
      equation:{
        lhs:[{ coef:'n', formula:'CH₂=CH₂' }],
        rhs:[{ coef:'1', formula:'[-CH₂-CH₂-]ₙ' }],
        arrow:'→', conditions:['催化剂 / 引发剂', '加热']
      },
      species:{
        reactants:[{ geometryId:'ethene', label:'CH₂=CH₂' }],
        product:{ geometryId:'polyethylene', label:'[-CH₂-CH₂-]ₙ' },
        byproduct:null
      },
      steps:[
        { id:1, text:'C=C 双键打开', highlight:['C=C'], focus:'bond-open',
          scene:{ phase:'reactants' } },
        { id:2, text:'相邻碳原子相连', highlight:['-CH₂-CH₂-'], focus:'link',
          scene:{ phase:'chain', units:1 } },
        { id:3, text:'链不断延伸，形成 n 个链节', highlight:['n'], focus:'extend',
          scene:{ phase:'chain', units:3, ellipsis:true } }
      ],
      highlightMap:{
        'C=C':[{ part:'reactant', index:0, atoms:[0,1], label:'C=C' }],
        '-CH₂-CH₂-':[{ part:'product', atoms:[0,1,2,3], label:'-CH₂-CH₂-' }],
        'n':[{ part:'product', atoms:[0,1], label:'n（链节数）' }]
      },
      facts:{ monomer:'乙烯', linkage:'C—C 单键（无端基）', byproduct:'无', note:'双键打开，单体全部转化为高分子，原子利用率 100%。' },
      exercise:{
        byproduct:{ q:'该反应有没有小分子副产物？', options:['无','有'], answer:'无' },
        complete:{ q:'产物链节式 [-CH₂-CH₂-]ₙ 的下标系数是？', answer:'n' },
        category:{ q:'该反应属于哪一类？', options:['加聚','缩聚','开环聚合','逐步加成'], answer:'加聚' }
      }
    },
    {
      id:'addition-copolymer', code:'R-02',
      category:'加聚-共聚', mechanism:'链式', extension:false,
      title:'乙烯与丙烯共聚（乙丙橡胶，示意）',
      monomerFeature:'含 C=C 双键（2 种单体）', byproduct:'无',
      equation:{
        lhs:[{ coef:'n', formula:'CH₂=CH₂' }, { coef:'n', formula:'CH₂=CH-CH₃' }],
        rhs:[{ coef:'1', formula:'[-CH₂-CH₂-CH₂-CH(CH₃)-]ₙ' }],
        arrow:'→', conditions:['催化剂']
      },
      species:{
        reactants:[{ geometryId:'ethene', label:'CH₂=CH₂' }, { geometryId:'propene', label:'CH₂=CH-CH₃' }],
        product:{ geometryId:'epdm-chain', label:'[-CH₂-CH₂-CH₂-CH(CH₃)-]ₙ' },
        byproduct:null
      },
      steps:[
        { id:1, text:'两种单体的 C=C 双键打开', highlight:['C=C'], focus:'bond-open',
          scene:{ phase:'reactants' } },
        { id:2, text:'两种链节连接在一起', highlight:['-CH₂-CH₂-CH₂-CH(CH₃)-'], focus:'link',
          scene:{ phase:'chain', units:1 } },
        { id:3, text:'链节排列取决于条件，中学只作示意', highlight:['n'], focus:'extend',
          scene:{ phase:'chain', units:3, ellipsis:true } }
      ],
      highlightMap:{
        'C=C':[
          { part:'reactant', index:0, atoms:[0,1], label:'C=C' },
          { part:'reactant', index:1, atoms:[0,1], label:'C=C' }
        ],
        '-CH₂-CH₂-CH₂-CH(CH₃)-':[{ part:'product', atoms:[0,1,2,3,4], label:'共聚链节' }],
        'n':[{ part:'product', atoms:[0,1], label:'n（链节数）' }]
      },
      facts:{ monomer:'乙烯 + 丙烯', linkage:'C—C 单键', byproduct:'无', note:'共聚属于加聚，不是独立于加聚的第三类。' },
      exercise:{
        byproduct:{ q:'该反应有没有小分子副产物？', options:['无','有'], answer:'无' },
        complete:{ q:'产物链节式下标系数是？', answer:'n' },
        category:{ q:'该反应属于哪一类？', options:['加聚','缩聚','开环聚合','逐步加成'], answer:'加聚' }
      }
    },
    {
      id:'condensation-nylon66', code:'R-03',
      category:'缩聚', mechanism:'逐步', extension:false,
      title:'己二酸与己二胺缩聚生成尼龙-6,6',
      monomerFeature:'含 —COOH 与 —NH₂（双官能团）', byproduct:'H₂O',
      equation:{
        lhs:[{ coef:'n', formula:'HOOC-(CH₂)₄-COOH' }, { coef:'n', formula:'H₂N-(CH₂)₆-NH₂' }],
        rhs:[{ coef:'1', formula:'[-CO-(CH₂)₄-CO-NH-(CH₂)₆-NH-]ₙ' }, { coef:'(2n-1)', formula:'H₂O' }],
        arrow:'→', conditions:['催化剂（或加热）']
      },
      species:{
        reactants:[{ geometryId:'adipic-acid', label:'HOOC-(CH₂)₄-COOH' }, { geometryId:'hexamethylenediamine', label:'H₂N-(CH₂)₆-NH₂' }],
        product:{ geometryId:'nylon66-chain', label:'尼龙-6,6 链节' },
        byproduct:{ geometryId:'water', label:'H₂O' }
      },
      steps:[
        { id:1, text:'羧基与氨基接触：酸脱羟基、胺脱氢', highlight:['-COOH','-NH₂'], focus:'condense',
          scene:{ phase:'reactants' } },
        { id:2, text:'脱水缩合，形成酰胺键（—CO—NH—）', highlight:['-CO-NH-'], focus:'bond-form',
          scene:{ phase:'chain', units:1, byproduct:true } },
        { id:3, text:'n 个二酸与 n 个二胺形成 2n-1 个酰胺键，副产 (2n-1) H₂O', highlight:['(2n-1)','H₂O'], focus:'extend',
          scene:{ phase:'chain', units:3, ellipsis:true, byproduct:true } }
      ],
      highlightMap:{
        '-COOH':[{ part:'reactant', index:0, atoms:[0,1,2,3,8,9,10,11], label:'—COOH' }],
        '-NH₂':[{ part:'reactant', index:1, atoms:[0,1,2,9,10,11], label:'—NH₂' }],
        '-CO-NH-':[{ part:'product', atoms:[5,6,7,8], label:'—CO—NH—' }],
        'H₂O':[{ part:'byproduct', atoms:[0,1,2], label:'H₂O' }],
        '(2n-1)':[{ part:'byproduct', atoms:[0,1,2], label:'(2n-1)' }],
        'n':[{ part:'product', atoms:[0,1], label:'n（链节数）' }]
      },
      facts:{ monomer:'己二酸 + 己二胺', linkage:'—CO—NH—（酰胺键）', byproduct:'(2n-1) H₂O', note:'酸脱羟基、胺脱氢；每个酰胺键脱去一分子水。' },
      exercise:{
        byproduct:{ q:'该反应有没有小分子副产物？', options:['无','有'], answer:'有' },
        complete:{ q:'副产物 H₂O 的系数是？', answer:'2n-1' },
        category:{ q:'该反应属于哪一类？', options:['加聚','缩聚','开环聚合','逐步加成'], answer:'缩聚' }
      }
    },
    {
      id:'condensation-pet', code:'R-04',
      category:'缩聚', mechanism:'逐步', extension:false,
      title:'对苯二甲酸与乙二醇缩聚生成 PET（涤纶）',
      monomerFeature:'含 —COOH 与 —OH（双官能团）', byproduct:'H₂O',
      equation:{
        lhs:[{ coef:'n', formula:'HOOC-C₆H₄-COOH' }, { coef:'n', formula:'HO-CH₂-CH₂-OH' }],
        rhs:[{ coef:'1', formula:'[-CO-C₆H₄-CO-O-CH₂-CH₂-O-]ₙ' }, { coef:'(2n-1)', formula:'H₂O' }],
        arrow:'→', conditions:['催化剂', '加热']
      },
      species:{
        reactants:[{ geometryId:'terephthalic-acid', label:'HOOC-C₆H₄-COOH' }, { geometryId:'ethylene-glycol', label:'HO-CH₂-CH₂-OH' }],
        product:{ geometryId:'pet-chain', label:'PET 链节' },
        byproduct:{ geometryId:'water', label:'H₂O' }
      },
      steps:[
        { id:1, text:'羧基与羟基接触：酸脱羟基、醇脱氢', highlight:['-COOH','-OH'], focus:'condense',
          scene:{ phase:'reactants' } },
        { id:2, text:'脱水缩合，形成酯键（—COO—）', highlight:['-COO-'], focus:'bond-form',
          scene:{ phase:'chain', units:1, byproduct:true } },
        { id:3, text:'链不断延伸，副产 (2n-1) H₂O', highlight:['(2n-1)','H₂O'], focus:'extend',
          scene:{ phase:'chain', units:3, ellipsis:true, byproduct:true } }
      ],
      highlightMap:{
        '-COOH':[{ part:'reactant', index:0, atoms:[6,7,8,9,10,11,12,13], label:'—COOH' }],
        '-OH':[{ part:'reactant', index:1, atoms:[0,1,4,5], label:'—OH' }],
        '-COO-':[{ part:'product', atoms:[8,9,10], label:'—COO—' }],
        'H₂O':[{ part:'byproduct', atoms:[0,1,2], label:'H₂O' }],
        '(2n-1)':[{ part:'byproduct', atoms:[0,1,2], label:'(2n-1)' }],
        'n':[{ part:'product', atoms:[0,1], label:'n（链节数）' }]
      },
      facts:{ monomer:'对苯二甲酸 + 乙二醇', linkage:'—COO—（酯键）', byproduct:'(2n-1) H₂O', note:'与尼龙-6,6 共用“脱水成键”逻辑，只是连接基团不同。' },
      exercise:{
        byproduct:{ q:'该反应有没有小分子副产物？', options:['无','有'], answer:'有' },
        complete:{ q:'副产物 H₂O 的系数是？', answer:'2n-1' },
        category:{ q:'该反应属于哪一类？', options:['加聚','缩聚','开环聚合','逐步加成'], answer:'缩聚' }
      }
    },
    {
      id:'ring-opening-nylon6', code:'R-05',
      category:'开环聚合', mechanism:'链式', extension:true,
      title:'己内酰胺开环聚合生成尼龙-6（拓展）',
      monomerFeature:'环状酰胺（己内酰胺）', byproduct:'无',
      equation:{
        lhs:[{ coef:'n', formula:'己内酰胺（环状）' }],
        rhs:[{ coef:'1', formula:'[-NH-(CH₂)₅-CO-]ₙ' }],
        arrow:'→', conditions:['催化剂', '加热']
      },
      species:{
        reactants:[{ geometryId:'caprolactam', label:'己内酰胺（环状）' }],
        product:{ geometryId:'nylon6-chain', label:'[-NH-(CH₂)₅-CO-]ₙ' },
        byproduct:null
      },
      steps:[
        { id:1, text:'己内酰胺环打开', highlight:['己内酰胺环'], focus:'open-ring',
          scene:{ phase:'reactants' } },
        { id:2, text:'开环后首尾相连，形成—NH—与—CO—', highlight:['-NH-','-CO-'], focus:'link',
          scene:{ phase:'chain', units:1 } },
        { id:3, text:'环不断打开，链节连成长链（无小分子）', highlight:['n'], focus:'extend',
          scene:{ phase:'chain', units:3, ellipsis:true } }
      ],
      highlightMap:{
        '己内酰胺环':[{ part:'reactant', index:0, atoms:[0,1,2,3,4,5,6], label:'己内酰胺环' }],
        '-NH-':[{ part:'product', atoms:[0], label:'—NH—' }],
        '-CO-':[{ part:'product', atoms:[6,7], label:'—CO—' }],
        'n':[{ part:'product', atoms:[0,1], label:'n（链节数）' }]
      },
      facts:{ monomer:'己内酰胺（环状）', linkage:'—NH—CO—', byproduct:'无', note:'拓展：教材不作要求。开环聚合的单体是环状化合物。' },
      exercise:{
        byproduct:{ q:'该反应有没有小分子副产物？', options:['无','有'], answer:'无' },
        complete:{ q:'产物链节式下标系数是？', answer:'n' },
        category:{ q:'该反应属于哪一类？', options:['加聚','缩聚','开环聚合','逐步加成'], answer:'开环聚合' }
      }
    },
    {
      id:'step-growth-polyurethane', code:'R-06',
      category:'逐步加成', mechanism:'逐步', extension:true,
      title:'二异氰酸酯与二元醇逐步加成生成聚氨酯（拓展）',
      monomerFeature:'含 —N=C=O 与 —OH（双官能团）', byproduct:'无',
      equation:{
        lhs:[{ coef:'n', formula:'O=C=N-(CH₂)₆-N=C=O' }, { coef:'n', formula:'HO-(CH₂)₄-OH' }],
        rhs:[{ coef:'1', formula:'[-CO-NH-(CH₂)₆-NH-CO-O-(CH₂)₄-O-]ₙ' }],
        arrow:'→', conditions:['催化剂 / 加热']
      },
      species:{
        reactants:[{ geometryId:'hexamethylene-diisocyanate', label:'O=C=N-(CH₂)₆-N=C=O' }, { geometryId:'butanediol', label:'HO-(CH₂)₄-OH' }],
        product:{ geometryId:'polyurethane-chain', label:'聚氨酯链节' },
        byproduct:null
      },
      steps:[
        { id:1, text:'异氰酸酯基与羟基发生加成', highlight:['-N=C=O','-OH'], focus:'addition',
          scene:{ phase:'reactants' } },
        { id:2, text:'形成 —CO—NH— 与 —CO—O—，无小分子副产物', highlight:['-CO-NH-','-CO-O-'], focus:'bond-form',
          scene:{ phase:'chain', units:1 } },
        { id:3, text:'逐步增长：先形成二聚体、三聚体，再连成长链', highlight:['n'], focus:'extend',
          scene:{ phase:'chain', units:3, ellipsis:true } }
      ],
      highlightMap:{
        '-N=C=O':[{ part:'reactant', index:0, atoms:[0,1,2,9,10,11], label:'—N=C=O' }],
        '-OH':[{ part:'reactant', index:1, atoms:[0,1,6,7], label:'—OH' }],
        '-CO-NH-':[{ part:'product', atoms:[0,1,2,3], label:'—CO—NH—' }],
        '-CO-O-':[{ part:'product', atoms:[10,11,12], label:'—CO—O—' }],
        'n':[{ part:'product', atoms:[0,1], label:'n（链节数）' }]
      },
      facts:{ monomer:'己二异氰酸酯 + 1,4-丁二醇', linkage:'—CO—NH— / —CO—O—', byproduct:'无', note:'拓展：教材不作要求。逐步加成无小分子，但属于逐步聚合，不是加聚。' },
      exercise:{
        byproduct:{ q:'该反应有没有小分子副产物？', options:['无','有'], answer:'无' },
        complete:{ q:'产物链节式下标系数是？', answer:'n' },
        category:{ q:'该反应属于哪一类？', options:['加聚','缩聚','开环聚合','逐步加成'], answer:'逐步加成' }
      }
    }
  ];

  /* 可选链接：天然大分子的缩聚（A-17），不重复新增动画 */
  CV.polyNatural = [
    { id:'o3-4-2', label:'天然大分子：氨基酸 → 多肽（蛋白质）' },
    { id:'o3-4-1', label:'天然大分子：葡萄糖 → 淀粉 / 纤维素（糖类）' }
  ];

  /* ---------- R8 模块配置（挂在 xb3-5-1，不新增目录条目） ---------- */
  CV.configs = CV.configs || {};
  CV.configs['r8-poly'] = {
    id:'r8-poly', renderer:'R8', __sec:'xb3-5-1',
    chapter:'选择性必修3/第五章/第一节',
    title:'长链反应库 · 方程式可视化',
    subtitle:'加聚 / 共聚 / 缩聚 / 开环 / 逐步加成',
    goal:'拼成长链的方法有哪些？哪些放出小分子，哪些不放？',
    why:'加聚、开环聚合、逐步加成的共同点是链上原子全部来自单体、没有小分子副产物；缩聚每次成键都脱去一分子小分子（本库为 H₂O）。共聚是两种以上单体一起加聚，属于加聚的一种；开环聚合的单体是环状化合物；逐步加成（聚氨酯）没有小分子但属于逐步聚合。',
    conclusion:'无小分子：<b>加聚（均聚/共聚）、开环聚合、逐步加成</b>；有小分子：<b>缩聚</b>（副产 H₂O 等）。',
    facts:[],
    reactions:CV.polyReactions,
    related:[{ id:'o3-5-1', label:'返回：合成高分子的基本方法（三维）' }],
    quiz:{
      question:'关于 “加聚 / 共聚 / 缩聚 / 开环聚合 / 逐步加成”，下列说法正确的是（　）',
      options:[
        '共聚是独立于加聚的第三类聚合',
        '加聚、开环聚合、逐步加成都没有小分子副产物',
        '缩聚反应不一定有小分子副产物',
        '逐步加成（聚氨酯）属于加聚'
      ],
      answer:1,
      steps:[
        { t:'共聚属于加聚', d:'共聚是两种以上单体一起加聚，不是独立于加聚的第三类。' },
        { t:'看小分子副产物', d:'缩聚会脱去小分子（如 H₂O），加聚、开环聚合、逐步加成没有。' },
        { t:'看机理', d:'逐步加成（聚氨酯）无小分子，但属于逐步聚合，不是加聚。' }
      ],
      diagnosis:[
        '共聚属于加聚的一种，不是独立的第三类。','',
        '缩聚一定有小分子副产物，如脱水缩合生成 H₂O。',
        '逐步加成（聚氨酯）没有小分子，但属于逐步聚合，不是加聚。'
      ]
    }
  };
})();
