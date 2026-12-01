/* ============================================================
   推导库（配置层）：每个数值都能追到三步推导 + 出处。
   页面只负责渲染，禁止把推导文案写进模板（D5）。
   source.page 不确定时填 null，界面显示“待核”（A7/D1）。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var D = CV.derivationLib = {};

  function mk(a, b, c, focus, source){
    return { steps:[
      { k:'①', text:a, focus:focus[0] },
      { k:'②', text:b, focus:focus[1] },
      { k:'③', text:c, focus:focus[2] }
    ], source:source };
  }
  var S2 = { book:'选择性必修2 物质结构与性质', page:null };
  var S1 = { book:'选择性必修1 化学反应原理', page:null };
  var SB2 = { book:'必修第二册', page:null };
  var SB3 = { book:'选择性必修3 有机化学基础', page:null };
  var SB1 = { book:'必修第一册', page:null };

  /* ---------- 配位数 ---------- */
  D['cn-sc'] = mk('简单立方中原子沿<b>棱</b>方向相切，每个顶点原子在三个坐标轴方向各有两个最近邻',
    '最近邻距离 = a，方向为 ±x、±y、±z 共 3 对', '配位数 = 3 × 2 = <b>6</b>',
    ['edge','formula','result'], S2);
  D['cn-bcc'] = mk('体心立方中，体心原子与 8 个顶点原子等距，方向沿 4 条体对角线',
    '顶点—体心距离 = √3a/2，每条体对角线方向有 1 个顶点', '配位数 = <b>8</b>',
    ['body','formula','result'], S2);
  D['cn-fcc'] = mk('面心立方中，每个原子在所在面的面内与 4 个原子相切；上下两层各有 4 个同距原子',
    '面内 4 + 上层 4 + 下层 4', '配位数 = <b>12</b>',
    ['face','result','result'], S2);
  D['cn-nacl'] = mk('NaCl 中每个 Na⁺ 沿 ±x、±y、±z 六个方向各有一个最近的 Cl⁻',
    '最近邻 Na⁺—Cl⁻ 距离 = a/2', '配位数 = <b>6</b>（Cl⁻ 同样是 6）',
    ['edge','formula','result'], S2);
  D['cn-cscl'] = mk('CsCl 中 Cs⁺ 位于体心，与 8 个顶点 Cl⁻ 等距',
    '最近邻 Cs⁺—Cl⁻ 距离 = √3a/2', '配位数 = <b>8</b>',
    ['body','formula','result'], S2);
  D['cn-caf2'] = mk('CaF₂ 中 Ca²⁺ 构成面心立方，F⁻ 填入 8 个小立方体中心',
    '每个 Ca²⁺ 周围 8 个 F⁻；每个 F⁻ 周围 4 个 Ca²⁺', '配位数：Ca²⁺ <b>8</b>，F⁻ <b>4</b>（8:4 = 2:1）',
    ['body','formula','result'], S2);
  D['cn-diamond'] = mk('金刚石/晶体硅中每个 C(Si) 以 sp³ 杂化与 4 个同种原子成键',
    '沿体对角线，顶点原子与 (¼,¼,¼) 处原子相切：键长 = √3a/4', '配位数 = <b>4</b>',
    ['body','formula','result'], S2);

  /* ---------- 晶胞原子数 ---------- */
  D['atoms-sc'] = mk('简单立方晶胞只有 8 个顶点原子', '每个顶点被 8 个晶胞共用，计 1/8',
    '8 × 1/8 = <b>1</b> 个原子', ['vertex','formula','result'], S2);
  D['atoms-bcc'] = mk('体心立方晶胞有 8 个顶点原子 + 1 个体心原子', '顶点计 1/8，体心计 1',
    '8 × 1/8 + 1 = <b>2</b> 个原子', ['vertex','formula','result'], S2);
  D['atoms-fcc'] = mk('面心立方晶胞有 8 个顶点原子 + 6 个面心原子', '顶点计 1/8，面心被 2 个晶胞共用计 1/2',
    '8 × 1/8 + 6 × 1/2 = 1 + 3 = <b>4</b> 个原子', ['vertex','formula','result'], S2);
  D['atoms-nacl'] = mk('Na⁺ 占顶点与面心，Cl⁻ 占棱心与体心', 'Na⁺：8×1/8 + 6×1/2；Cl⁻：12×1/4 + 1',
    'Na⁺ <b>4</b> 个、Cl⁻ <b>4</b> 个', ['vertex','formula','result'], S2);
  D['atoms-cscl'] = mk('CsCl 晶胞中 Cl⁻ 占 8 个顶点，Cs⁺ 位于体心', 'Cl⁻：8 × 1/8；Cs⁺：1',
    'Cs⁺ <b>1</b> 个、Cl⁻ <b>1</b> 个', ['vertex','formula','result'], S2);
  D['atoms-caf2'] = mk('Ca²⁺ 占顶点与面心，F⁻ 位于 8 个小立方体中心', 'Ca²⁺：8×1/8 + 6×1/2；F⁻：8×1',
    'Ca²⁺ <b>4</b> 个、F⁻ <b>8</b> 个（= 1:2）', ['vertex','formula','result'], S2);
  D['atoms-diamond'] = mk('金刚石/晶体硅晶胞含 8 个顶点、6 个面心与 4 个体内原子', '顶点 8×1/8 = 1，面心 6×1/2 = 3，体内 4',
    '1 + 3 + 4 = <b>8</b> 个原子', ['vertex','formula','result'], S2);
  D['atoms-molecular'] = mk('干冰中每个 CO₂ 分子占据面心立方的格点', '顶点 8×1/8 = 1，面心 6×1/2 = 3',
    '1 + 3 = <b>4</b> 个 CO₂ 分子', ['vertex','formula','result'], S2);

  /* ---------- 空间利用率 ---------- */
  D['pack-sc'] = mk('简单立方沿棱相切：2r = a', '球体积 4/3πr³，晶胞体积 a³，晶胞内共 1 个球',
    'π/6 = 52.4% ≈ <b>52%</b>', ['edge','formula','result'], S2);
  D['pack-bcc'] = mk('体心立方沿体对角线相切：4r = √3a，r = √3a/4', '球体积 2 × (4/3)πr³，晶胞体积 a³',
    '2×(4/3)πr³ ÷ a³ = √3π/8 = 68.0% ≈ <b>68%</b>', ['body','formula','result'], S2);
  D['pack-fcc'] = mk('面心立方沿面对角线相切：4r = √2a，r = √2a/4', '球体积 4 × (4/3)πr³，晶胞体积 a³',
    '4×(4/3)πr³ ÷ a³ = √2π/6 = 74.05% ≈ <b>74%</b>', ['face','formula','result'], S2);

  /* ---------- 相邻间距 ---------- */
  D['contact-bcc'] = mk('体心原子与顶点原子沿体对角线相切', '体对角线全长 √3a，顶点—体心只占一半',
    '相邻间距 = <b>√3a/2</b>；4r = √3a → r = √3a/4', ['body','formula','result'], S2);
  D['contact-fcc'] = mk('顶点原子与面心原子沿面对角线相切', '面对角线全长 √2a，一半即相邻间距',
    '相邻间距 = <b>√2a/2</b>；4r = √2a → r = √2a/4', ['face','formula','result'], S2);
  D['contact-nacl'] = mk('Na⁺ 与 Cl⁻ 沿棱方向相切', '棱长 a 上依次是 Cl⁻—Na⁺—Cl⁻，各占 a/2',
    '最近邻间距 = <b>a/2</b>', ['edge','formula','result'], S2);
  D['contact-cscl'] = mk('Cs⁺ 与 Cl⁻ 沿体对角线相切', '体对角线 √3a 上依次是 Cl⁻—Cs⁺—Cl⁻',
    '相邻间距 = <b>√3a/2</b>', ['body','formula','result'], S2);
  D['contact-caf2'] = mk('Ca²⁺ 与 F⁻ 沿体对角线方向相切', '体对角线 √3a 上依次是 Ca²⁺—F⁻—F⁻—Ca²⁺',
    '相邻间距 = <b>√3a/4</b>', ['body','formula','result'], S2);

  /* ---------- 键角与杂化 ---------- */
  D['angle-10928'] = mk('甲烷为 sp³ 杂化，4 个 C—H 键指向正四面体的 4 个顶点',
    '任取两个键方向点乘：cosθ = (1+1−1)/3 = −1/3', 'θ = arccos(−1/3) = 109.47° = <b>109°28′</b>',
    ['tetra','formula','result'], SB2);
  D['angle-120'] = mk('sp² 杂化的三个轨道在同一平面内均匀分布', '360° ÷ 3 = 120°', '键角 = <b>120°</b>',
    ['plane','formula','result'], SB3);
  D['angle-180'] = mk('sp 杂化的两个轨道成一直线，方向相反', '两个方向夹角为平角', '键角 = <b>180°</b>',
    ['line','formula','result'], SB3);
  D['angle-107'] = mk('NH₃ 中 N 有 3 对成键电子 + 1 对孤对电子，基型为四面体', '孤对电子斥力更大，压缩 H—N—H',
    '键角 = <b>107°</b>（< 109°28′）', ['tetra','formula','result'], SB2);
  D['angle-1045'] = mk('H₂O 中 O 有 2 对成键电子 + 2 对孤对电子，基型为四面体', '两对孤对电子斥力更大，压得更小',
    '键角 = <b>104.5°</b>（< 109°28′）', ['tetra','formula','result'], SB2);
  D['hyb-sp3'] = mk('中心原子周围 4 对电子（成键或孤对）', '4 个杂化轨道指向正四面体方向',
    '杂化方式 = <b>sp³</b>（键角 109°28′ / 107° / 104.5°）', ['tetra','formula','result'], SB2);

  /* ---------- 能量与平衡 ---------- */
  D['dh-combustion'] = mk('放热反应：生成物总能量低于反应物总能量', 'ΔH = E(生成物) − E(反应物) < 0',
    'ΔH = <b>−571.6 kJ·mol⁻¹</b>（2H₂ + O₂ → 2H₂O(l)）', ['energy','formula','result'], S1);
  D['dh-endo'] = mk('吸热反应：生成物总能量高于反应物总能量', 'ΔH = E(生成物) − E(反应物) > 0',
    'ΔH = <b>+178.5 kJ·mol⁻¹</b>（CaCO₃ 分解）', ['energy','formula','result'], S1);
  D['K-eq'] = mk('平衡时正、逆反应速率相等，各组分浓度不再变化', 'N₂O₄ ⇌ 2NO₂：K = c²(NO₂)/c(N₂O₄)',
    '298 K 时 <b>K ≈ 0.15</b>', ['eq','formula','result'], S1);
  D['Ka-acetic'] = mk('醋酸是弱酸，只有部分电离，存在电离平衡', 'Ka = c(H⁺)·c(CH₃COO⁻)/c(CH₃COOH)',
    '25 ℃ 时 <b>Ka = 1.8×10⁻⁵</b>', ['ion','formula','result'], S1);
  D['Ksp-agcl'] = mk('AgCl 是难溶电解质，存在溶解平衡', 'Ksp = c(Ag⁺)·c(Cl⁻)',
    '25 ℃ 时 <b>Ksp(AgCl) = 1.8×10⁻¹⁰</b>', ['precip','formula','result'], S1);
  D['Kw'] = mk('水是弱电解质，存在自偶电离 H₂O ⇌ H⁺ + OH⁻', 'Kw = c(H⁺)·c(OH⁻)',
    '25 ℃ 时 <b>Kw = 1.0×10⁻¹⁴</b>', ['ion','formula','result'], S1);
  D['Vm'] = mk('同温同压下，气体分子间的平均距离几乎相同', 'V = n · Vm',
    '<b>Vm ≈ 22.4 L·mol⁻¹</b>（标准状况）', ['gas','formula','result'], SB1);
  D['NA'] = mk('1 mol 任何粒子所含的粒子数相同', '以 12 g ¹²C 所含碳原子数作为基准',
    '<b>N_A = 6.02×10²³ mol⁻¹</b>', ['particle','formula','result'], SB1);
  D['trend-ion'] = mk('同周期从左到右核电荷数增大、原子半径减小', '核对最外层电子吸引增强，第一电离能总体增大；ⅡA（ns²）、ⅤA（np³）全充满/半充满而偏高',
    '趋势线呈上升"锯齿"：N 高于 O、Mg 高于 Al', ['trend','formula','result'], S2);
  D['trend-en'] = mk('同周期从左到右原子半径减小、核对电子的吸引增强', '电负性 = 原子在化合物中吸引电子的能力',
    '同周期增大、同主族减小；F 最大（4.0）', ['trend','formula','result'], SB2);

  /* ---------- 其他数值 ---------- */
  D['e-transfer'] = mk('Zn 由 0 价升高到 +2 价', '每个 Zn 失去 2 个电子，Cu²⁺ 得到 2 个电子',
    '转移电子 = <b>2e⁻</b>', ['ox','formula','result'], SB1);
  D['atom-econ'] = mk('加聚反应中单体全部转化为高分子，没有小分子副产物', '原子经济性 = 目标产物质量 ÷ 反应物总质量 × 100%',
    '原子利用率 = <b>100%</b>', ['rxn','formula','result'], SB2);
  D['colloid-size'] = mk('分散系按分散质粒子直径分类', '1 nm 以下为溶液，1~100 nm 为胶体，100 nm 以上为浊液',
    '胶体粒径 <b>1~100 nm</b>，能产生丁达尔效应', ['particle','formula','result'], SB1);

  /* ---------- 补充：键长 / 孤对 / 芳香键 / SiO₂ / 合金 / 方向 / 条件 ---------- */
  D['bond-length'] = mk('键长 = 成键两原子的半径之和（同核双原子分子可直接测键长）',
    'r(H)=37 pm、r(Cl)=99 pm → r(H)+r(Cl)=136 pm；实际 H—Cl 键长 127 pm（部分重叠使距离更短）',
    'H—Cl <b>127 pm</b>、H—H <b>74 pm</b>', ['bond','formula','result'], SB2);
  D['bond-carbon'] = mk('碳原子形成 4 个共价键，键长随键级增大而缩短',
    'C—C 单键 154 pm；C=C 双键 134 pm（含 π 键重叠）',
    'C—C <b>154 pm</b>、C=C 134 pm', ['bond','formula','result'], SB3);
  D['bond-aromatic'] = mk('苯环中 6 个 p 轨道离域，键级介于单键与双键之间',
    '介于 C—C（154 pm）与 C=C（134 pm）之间',
    '苯的 C—C 键长 <b>139 pm</b>', ['bond','formula','result'], SB3);
  D['lone-pair'] = mk('中心原子的价层电子对数 = σ 键数 + 孤对电子数',
    '按 VSEPR 由价电子总数与配位原子数计算',
    'H₂O 2 对、NH₃ 1 对、BF₃ 0 对', ['vsepr','formula','result'], SB2);
  D['pi-bond'] = mk('双键由 1 个 σ 键 + 1 个 π 键组成', '剩余的 p 轨道肩并肩重叠形成 π 键',
    'C=O 中 <b>1 个 π 键</b>（与 σ 键互相垂直）', ['bond','formula','result'], SB3);
  D['cn-sio2'] = mk('SiO₂ 中每个 Si 以 sp³ 与 4 个 O 相连，每个 O 与 2 个 Si 相连',
    'Si : O = 4 : 8 = 1 : 2（按配位数与化学式守恒）',
    'Si 配位数 <b>4</b>、O 配位数 <b>2</b>', ['tetra','formula','result'], S2);
  D['contact-sio2'] = mk('SiO₂ 中 Si 与 O 沿体对角线方向相切', '体对角线 √3a 上依次是 2 个 Si 与 2 个 O',
    'Si—O ≈ <b>√3a/8</b>', ['body','formula','result'], S2);
  D['contact-ice'] = mk('冰中每个水分子以氢键与 4 个水分子相连（正四面体）', '氢键 O—H⋯O 的典型长度',
    '氢键长 <b>约 276 pm</b>（比共价 O—H 长、比范德华接触短）', ['bond','formula','result'], S2);
  D['atoms-alloy'] = mk('合金中 Zn 原子替换部分 Cu 原子（置换固溶体）', '面心立方格点：顶点 8×1/8、面心 6×1/2',
    'Cu <b>4</b> 个格点、Zn 替换其中 <b>2</b> 个（示意比例）', ['vertex','formula','result'], S2);
  D['dg'] = mk('反应自发性由焓变与熵变共同决定', 'ΔG = ΔH − TΔS，ΔG < 0 时自发',
    'ΔG < <b>0</b> → 自发', ['energy','formula','result'], S1);
  D['syn-cond'] = mk('合成氨是放热、气体分子数减少的可逆反应', '低温高压有利于平衡转化率；但低温速率太慢',
    '实际选择 <b>400~500 ℃、10~30 MPa</b>、铁触媒', ['eq','formula','result'], S1);
  D['ph-jump'] = mk('强酸强碱滴定在等当点附近，极少量碱即可使 pH 剧烈变化', '由 pH = −lg c(H⁺) 计算，等当点前后各 0.02 mL 即可跨越多级',
    'pH 突跃约 <b>4~10</b>', ['titration','formula','result'], S1);

  /* ============================================================
     匹配：把界面上的 (键, 值, 上下文) 映射到推导 id
     用字符串匹配，避免含斜杠的正则字面量
     ============================================================ */
  function has(s, t){ return String(s).indexOf(t) >= 0; }
  CV.deriveId = function(k, v, ctx){
    var key = String(k || ''), val = String(v || ''), c = String(ctx || '');
    var looksCoord = has(key, '配位数') || key === 'coordination';
    if(looksCoord){
      if(has(val, '12')) return 'cn-fcc';
      if(has(val, '8:4') || has(val, 'Ca²⁺ 8')) return 'cn-caf2';
      if(has(val, 'Si 4 / O 2')) return 'cn-sio2';
      if(val.charAt(0) === '8') return has(c, 'cscl') ? 'cn-cscl' : 'cn-bcc';
      if(val.charAt(0) === '6') return has(c, 'nacl') ? 'cn-nacl' : 'cn-sc';
      if(val.charAt(0) === '4') return 'cn-diamond';
    }
    if(has(key, '原子数') || key === 'atomsPerCell'){
      if(val === '1' || has(val, '1 / 1') || has(val, '1/1')) return has(val, '1 / 1') ? 'atoms-cscl' : 'atoms-sc';
      if(val === '2') return 'atoms-bcc';
      if(val === '4') return 'atoms-fcc';
      if(has(val, '4 / 4') || has(val, '4/4')) return 'atoms-nacl';
      if(has(val, 'Ca 4') || has(val, 'Ca²⁺ 4') || has(val, '1 : 2') || has(val, 'Si 8')) return 'atoms-caf2';
      if(has(val, 'Cu 4')) return 'atoms-alloy';
      if(has(val, 'Na⁺ 4')) return 'atoms-nacl';
      if(has(val, 'CO₂')) return 'atoms-molecular';
      if(has(val, '8 个 C') || has(val, '8 个 Si')) return 'atoms-diamond';
    }
    if(has(key, '空间利用率') || key === 'packing'){
      if(has(val, '52')) return 'pack-sc';
      if(has(val, '68')) return 'pack-bcc';
      if(has(val, '74')) return 'pack-fcc';
    }
    if(has(key, '间距') || has(key, '距离') || key === 'contact'){
      if(has(val, '√3a/2')) return has(c, 'cscl') ? 'contact-cscl' : 'contact-bcc';
      if(has(val, '√2a/2')) return 'contact-fcc';
      if(has(val, '√3a/4')) return 'contact-caf2';
      if(has(val, '氢键') || has(val, '276')) return 'contact-ice';
      if(has(val, 'Si—O')) return 'contact-sio2';
      if(has(val, 'a/2') && !has(val, '√')) return 'contact-nacl';
    }
    if(has(key, '键角')){
      if(has(val, '109°28')) return 'angle-10928';
      if(has(val, '104.5')) return 'angle-1045';
      if(has(val, '107')) return 'angle-107';
      if(has(val, '120')) return 'angle-120';
      if(has(val, '180')) return 'angle-180';
    }
    if(has(key, '杂化方式')) return 'hyb-sp3';
    if(has(key, 'ΔH') || has(key, '反应热') || has(key, '放热') || has(key, '吸热') || has(val, 'ΔH')){
      return has(val, '178') ? 'dh-endo' : 'dh-combustion';
    }
    if(has(key, '平衡常数') || has(key, 'K（')) return 'K-eq';
    if(has(key, 'Ksp') || has(key, '溶度积')) return 'Ksp-agcl';
    if(has(key, 'Kw')) return 'Kw';
    if(has(key, 'V_m') || has(key, '气体摩尔体积')) return 'Vm';
    if(has(key, 'N_A') || has(key, '阿伏加德罗')) return 'NA';
    if(has(key, '电离度') || has(key, '电离常数')) return 'Ka-acetic';
    if(has(key, '电离能')) return 'trend-ion';
    if(has(key, '电负性')) return 'trend-en';
    if(has(key, '转移电子')) return 'e-transfer';
    if(has(key, '原子利用率')) return 'atom-econ';
    if(has(key, '胶体粒径')) return 'colloid-size';
    if(has(key, '键长') || has(key, '碳碳键长')){
      if(has(val, '139')) return 'bond-aromatic';
      if(has(val, '154') || has(val, '109')) return 'bond-carbon';
      return 'bond-length';
    }
    if(has(key, '孤对电子')) return 'lone-pair';
    if(has(key, 'π 键')) return 'pi-bond';
    if(key === 'formula' || key === 'radiusText'){
      if(has(val, 'Ca—F')) return 'contact-caf2';
      if(has(val, '每个 C 与 4 个 C') || has(val, '每个 Si 与 4 个 Si')) return 'cn-diamond';
      if(has(val, 'r₊') || has(val, 'r₋')) return 'contact-nacl';
      if(has(val, '√3a')) return 'pack-bcc';
      if(has(val, '√2a')) return 'pack-fcc';
      if(has(val, '2r = a') || has(val, 'r = a/2')) return 'pack-sc';
      if(has(val, 'CO₂')) return 'atoms-molecular';
      if(has(val, '4 条氢键')) return 'contact-ice';
      if(has(val, 'SiO₂')) return 'cn-sio2';
      if(has(val, '每个 Si 与 4 个 O')) return 'cn-sio2';
      return null;
    }
    if(has(key, '自发') || has(val, 'ΔG')) return 'dg';
    if(key === '温度' || key === '压强') return 'syn-cond';
    if(has(key, '突跃')) return 'ph-jump';
    return null;
  };

  CV.derivationOf = function(k, v, ctx){
    var id = CV.deriveId(k, v, ctx);
    return id && D[id] ? { id:id, data:D[id] } : null;
  };
})();