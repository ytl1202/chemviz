/* ============================================================
   配置注册表
   —— 新增知识点 = 在此追加一个配置对象（B8 约束的唯一改动点） ——
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  CV.configs = CV.configs || {};

  /* 模块 id ↔ 教材节 id 的映射（供左侧目录点击时定位） */
  CV.moduleOrder = ['m1','m2','m3','m4','m5','m6','p1','p2','p3','p4','p5','p6','p7','p8'];
  CV.sectionOf = {
    m1:'bx1-4-1', m2:'bx1-4-3', m3:'bx2-7-1', m4:'xb2-3-3', m5:'xb1-2-2', m6:'xb1-4-1',
    p1:'xb2-2-2', p2:'xb2-3-2', p3:'xb3-2-3', p4:'xb3-2-2',
    p5:'xb1-1-1', p6:'xb1-2-1', p7:'xb1-4-2', p8:'bx1-1-3'
  };

  /* 其余 54 节：本轮不实现。约定每个节都有一个稳定 id（见 catalog.js），
     后续实现时只需：
     CV.configs['m7'] = { id:'m7', renderer:'R6', chapter:'…', title:'…', quiz:{…} };
     并把 catalog.js 中该节的第三个参数改为 'm7'，无需改动任何渲染层代码。 */
  CV.placeholders = {
    note:'本轮仅实现 6 个 P0 模块（m1—m6），其余节保留 id 空位。',
    reserved: 'bx1-1-1 … xb3-5-2（共 60 节，其中 6 节已实现）'
  };

  /* ============================================================
     geometryId 解析：把 geometryLib 里的几何合并进章节配置。
     渲染器与自检脚本都调用同一个函数，保证“几何只有一份”。
     ============================================================ */
  CV.normalizeConfigs = function(){
    if(CV.linkSections) CV.linkSections();
    var G = CV.geometryLib || {};
    function merge(base, extra){
      var out = {};
      for(var k in base) out[k] = base[k];
      for(var k2 in extra) out[k2] = extra[k2];
      return out;
    }
    CV.moduleOrder.forEach(function(id){
      var cfg = CV.configs[id];
      if(!cfg || cfg._normalized) return;
      var g = cfg.geometryId ? G[cfg.geometryId] : null;
      if(g){
        var merged = merge(g, cfg.view || {});
        if(cfg.renderer === 'R1'){
          var mol = merge(merged, {});
          mol.key = cfg.geometryId;
          mol.name = mol.name || g.name;
          mol.formula = mol.formula || g.formula;
          mol.facts = cfg.facts || [];
          mol.note = cfg.notes || '';
          mol.brief = cfg.brief || '';
          if(cfg.view && cfg.view.angles) mol.angles = cfg.view.angles;
          cfg.molecules = [mol];
        } else if(cfg.renderer === 'R2'){
          var v = merge(merged, {});
          v.key = cfg.geometryId;
          v.name = cfg.label || g.name;
          v.lattice = g.cell ? { type:g.type, a:1, cell:g.cell } : (g.lattice || null);
          v.facts = cfg.facts || {};
          v.note = cfg.notes || '';
          v.noSuper = true;
          cfg.variants = [v];
        } else if(cfg.renderer === 'R4'){
          var mode = cfg.mode || 'equilibrium';
          if(mode === 'collision') cfg.collision = merge(merged, cfg.collision || {});
          else if(mode === 'profile') cfg.profile = merge(merged, cfg.profile || {});
          else cfg.reaction = merge(merged, cfg.reaction || {});
        } else if(cfg.renderer === 'R5'){
          cfg.cells = merged.cells || cfg.cells;
        }
      }
      if(cfg.molecules){
        cfg.molecules = cfg.molecules.map(function(m){
          if(!m.geometryId) return m;
          var base = G[m.geometryId] || {};
          var out = merge(base, m);
          out.key = out.key || m.geometryId;
          out.geometryId = null;
          return out;
        });
      }
      if(cfg.variants){
        cfg.variants = cfg.variants.map(function(v){
          if(!v.geometryId) return v;
          var base = G[v.geometryId] || {};
          var out = merge(base, v);
          out.key = out.key || v.geometryId;
          return out;
        });
      }
      cfg._normalized = true;
    });
  };

  /* 自检：只返回结果，不打印，保证控制台干净 */
  CV.selfTest = function(){
    var mods = Object.keys(CV.configs);
    var miss = mods.filter(function(k){ return !CV.configs[k].quiz || !CV.configs[k].chapter; });
    return { modules:mods, missing:miss, sections:CV.catalog.total, renderers:Object.keys(CV.renderers || {}) };
  };

  /* 把章节配置挂到目录上：新增节只要写好 __sec，其余自动联动 */
  CV.linkSections = function(){
    var ids = [];
    Object.keys(CV.configs).forEach(function(id){
      var cfg = CV.configs[id];
      var sec = cfg.__sec || CV.sectionOf[id];
      if(!sec) return;
      CV.sectionOf[id] = sec;
      cfg.__sec = sec;
      var e = CV.catalog.index[sec];
      if(e && !e.sec.mod){ e.sec.mod = id; }
      ids.push({ id:id, order:(e ? e.order : 999) });
    });
    /* 按目录顺序排列模块，保证键盘 1–9 与目录一致 */
    var order = [];
    CV.catalog.books.forEach(function(b){
      b.chapters.forEach(function(c){
        c.secs.forEach(function(s){ if(s.mod) order.push(s.mod); });
      });
    });
    if(order.length) CV.moduleOrder = order;
  };

  /* 渲染器清单（供自检与文档使用） */
  CV.rendererList = [
    { id:'R1', name:'分子渲染器',   modules:['m2','m3'], accepts:['分子三维坐标','成键（σ/π）','孤对电子','杂化','键角'] },
    { id:'R2', name:'晶胞渲染器',   modules:['m4'],       accepts:['晶格类型','原子占位','对角线','配位数','空间利用率'] },
    { id:'R3', name:'轨道渲染器',   modules:['m1'],       accepts:['n/l/m 量子数','能级表','电子排布'] },
    { id:'R4', name:'能量渲染器',   modules:['m5'],       accepts:['反应方程','ΔH','活化能','速率常数','初始浓度'] },
    { id:'R5', name:'电化学渲染器', modules:['m6'],       accepts:['电极','电解质','半反应式','盐桥'] },
    { id:'R6', name:'数据层渲染器', modules:[],           accepts:['曲线系列','坐标轴','标注'] },
    { id:'R8', name:'方程式渲染器', modules:['r8-poly'],  accepts:['reaction 配置','方程式条','微观场景','基团高亮'] }
  ];
})();
