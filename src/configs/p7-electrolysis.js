/* ============================================================
   P1-7 · 选择性必修1 第四章第二节《电解池》—— R5（电解池模式）
   惰性电极 / 活性电极切换，产物随之改变
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  CV.configs = CV.configs || {};
  CV.configs.p7 = {
    id:'p7', renderer:'R5',
    timeline:{ duration:10, loop:true, keyframes:[ { p:0, name:'接通电源' }, { p:0.5, name:'两极反应' }, { p:1, name:'电解进行中' } ] },
    chapter:'选择性必修1/第四章/第二节',
    title:'电解池',
    subtitle:'惰性电极 / 活性电极 · 电极产物',
    conclusion:'电解池把<b>电能转化为化学能</b>：阳极发生氧化反应、阴极发生还原反应；电子由电源负极流出、经导线流向阴极，溶液中阳离子移向阴极。电极材料不同，阳极产物也不同。',
    hint:'切换“惰性电极 / 活性电极”，观察阳极产物由 Cl₂ 变成 Cu²⁺（铜溶解）、阴极始终析出铜。',
    defaultCell:'cucl2',
    cells:[
      {
        key:'cucl2', short:'惰性电极', name:'电解 CuCl₂ 溶液（石墨电极）', mode:'electrolysis',
        electrodes:[
          { el:'C', name:'石墨（阳极）', pos:[-0.62,0,0], polarity:'阳极', role:'失电子' },
          { el:'C', name:'石墨（阴极）', pos:[0.62,0,0], polarity:'阴极', role:'得电子' }
        ],
        solution:{ name:'CuCl₂ 溶液', color:'#3f7fd0', ions:[
          { el:'Cu', text:'Cu²⁺', dir:'+', desc:'Cu²⁺ 移向阴极（石墨）' },
          { el:'Cl', text:'Cl⁻', dir:'-', desc:'Cl⁻ 移向阳极（石墨）' }
        ]},
        saltBridge:false,
        products:[
          { side:'anode', type:'gas', color:'#c8f0a0', label:'Cl₂↑（黄绿色气体）' },
          { side:'cathode', type:'solid', color:'#e08a3c', label:'Cu（红色固体析出）' }
        ],
        electrons:'电子由电源负极经导线流向阴极，再由阳极经导线回到电源正极',
        half:[
          { side:'阳极（氧化反应，惰性电极）', eq:'2Cl⁻ − 2e⁻ = Cl₂↑', focus:'loss' },
          { side:'阴极（还原反应）', eq:'Cu²⁺ + 2e⁻ = Cu', focus:'gain' }
        ],
        total:'CuCl₂ 通电 Cu + Cl₂↑',
        emf:'电源供电',
        note:'惰性电极（石墨、铂）本身不参与反应，溶液中的阴离子 Cl⁻ 在阳极失电子被氧化为 Cl₂；阴极 Cu²⁺ 得电子析出铜。'
      },
      {
        key:'cuso4', short:'活性电极', name:'电镀铜（铜阳极 + 铁阴极）', mode:'electrolysis',
        electrodes:[
          { el:'Cu', name:'铜（阳极）', pos:[-0.62,0,0], polarity:'阳极', role:'失电子' },
          { el:'Fe', name:'铁（阴极）', pos:[0.62,0,0], polarity:'阴极', role:'得电子' }
        ],
        solution:{ name:'CuSO₄ 溶液', color:'#3f7fd0', ions:[
          { el:'Cu', text:'Cu²⁺', dir:'+', desc:'Cu²⁺ 移向阴极（铁片）' },
          { el:'SO4', text:'SO₄²⁻', dir:'-', desc:'SO₄²⁻ 移向阳极（铜片）' }
        ]},
        saltBridge:false,
        products:[
          { side:'cathode', type:'solid', color:'#e08a3c', label:'Cu（红色固体析出）' }
        ],
        electrons:'电子由电源负极经导线流向阴极，再由阳极经导线回到电源正极',
        half:[
          { side:'阳极（氧化反应，活性电极）', eq:'Cu − 2e⁻ = Cu²⁺', focus:'loss' },
          { side:'阴极（还原反应）', eq:'Cu²⁺ + 2e⁻ = Cu', focus:'gain' }
        ],
        total:'阳极铜溶解，阴极析出铜（电镀）',
        emf:'电源供电',
        note:'阳极为活泼金属（铜）时，铜自身失电子被氧化为 Cu²⁺ 进入溶液，而不是溶液中的阴离子放电；阴极仍析出铜。这正是电镀的原理：阳极逐渐溶解、阴极镀上一层金属。'
      }
    ],
    goal:"电解池中阴、阳极分别发生什么反应？为什么换用铜作阳极后产物就变了？",
    why:"电解池中阳极与电源正极相连、发生氧化反应，阴极与负极相连、发生还原反应。阳极材料若为惰性电极，由溶液中的阴离子失电子（Cl⁻ → Cl₂）；若阳极为活泼金属铜，则铜自身优先失电子溶解（Cu → Cu²⁺），产物随之改变。",
    quiz:{
      question:'用石墨电极电解 CuCl₂ 溶液，下列说法正确的是（　）',
      options:[
        '阳极析出铜，阴极产生氯气',
        '阳极产生氯气，阴极析出铜',
        '溶液中 Cu²⁺ 移向阳极',
        '把石墨阳极换成铜片，阳极产物仍是氯气'
      ],
      answer:1,
      steps:[
        { t:'先判断电解池的阴阳极', d:'与电源正极相连的是<b>阳极</b>，发生氧化反应；与电源负极相连的是<b>阴极</b>，发生还原反应。' },
        { t:'再判断离子放电顺序', d:'惰性电极上，Cl⁻ 在阳极失电子生成 Cl₂；Cu²⁺ 在阴极得电子析出 Cu，因此阳极产生黄绿色气体、阴极析出红色铜。' },
        { t:'注意“活性电极”的差别', d:'若阳极为铜等活泼金属，则阳极自身失电子溶解，产物变为 Cu²⁺，不再是 Cl₂。' }
      ],
      diagnosis:[
        '你把阴、阳极弄反了：阳极与电源正极相连、发生氧化反应（产生 Cl₂），阴极析出铜。',
        '',
        '电解池中阳离子移向<b>阴极</b>（得电子的一极），阴离子才移向阳极。',
        '换用铜作阳极后，铜会优先失电子溶解（Cu − 2e⁻ = Cu²⁺），阳极产物不再是 Cl₂——这就是活性电极与惰性电极的区别。'
      ]
    }
  };
})();