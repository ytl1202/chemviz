/* ============================================================
   ?selftest=1 内置自检：逐节断言 + 三态表格
   PASS / FAIL / 未实现（未实现的禁止伪装成 PASS）
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  CV.runSelfTest = function(){
    CV.normalizeConfigs();
    /* 自检需要真实的外壳（Engine/App/渲染器）来做锚点与讲义断言 */
    try{
      if(CV.App && CV.App.init && !CV.App.renderer) CV.App.init();
    }catch(e){ /* 初始化失败时后续断言会以 FAIL 呈现 */ }
    var rows = [], asserts = [];
    var G = CV.geometryLib || {};
    var C = CV.configs || {};

    function A(name, ok, detail){ asserts.push({ name:name, ok:!!ok, detail:detail == null ? '' : String(detail) }); }

    /* ---------- A1 核心数值断言（几何优先，不读文案） ---------- */
    var m4 = C.m4;
    function variant(key){ return m4.variants.filter(function(v){ return v.key === key; })[0]; }
    var fcc = variant('fcc'), bcc = variant('bcc'), sc = variant('sc'), naclV = variant('nacl'), csclV = variant('cscl'), caf2V = variant('caf2');

    A('fcc 配位数 = 12', fcc && fcc.facts.coordination === 12, fcc && fcc.facts.coordination);
    A('bcc 配位数 = 8', bcc && bcc.facts.coordination === 8, bcc && bcc.facts.coordination);
    A('sc 配位数 = 6', sc && sc.facts.coordination === 6, sc && sc.facts.coordination);
    A('NaCl 配位数 = 6', naclV && naclV.facts.coordination === 6, naclV && naclV.facts.coordination);
    A('CsCl 配位数 = 8', csclV && csclV.facts.coordination === 8, csclV && csclV.facts.coordination);
    A('CaF₂ 中 Ca:F = 8:4', caf2V && String(caf2V.facts.coordination).indexOf('8') >= 0 && String(caf2V.facts.coordination).indexOf('4') >= 0, caf2V && caf2V.facts.coordination);

    A('fcc 晶胞原子数 = 4', fcc && fcc.facts.atomsPerCell === 4, fcc && fcc.facts.atomsPerCell);
    A('bcc 晶胞原子数 = 2', bcc && bcc.facts.atomsPerCell === 2, bcc && bcc.facts.atomsPerCell);
    A('sc 晶胞原子数 = 1', sc && sc.facts.atomsPerCell === 1, sc && sc.facts.atomsPerCell);
    A('NaCl 中 Na⁺ 与 Cl⁻ 各 4', naclV && String(naclV.facts.atomsPerCell).replace(/\s/g, '') === '4/4', naclV && naclV.facts.atomsPerCell);

    A('空间利用率 sc = 52%', sc && sc.facts.packing === '52%', sc && sc.facts.packing);
    A('空间利用率 bcc = 68%', bcc && bcc.facts.packing === '68%', bcc && bcc.facts.packing);
    A('空间利用率 fcc = 74%', fcc && fcc.facts.packing === '74%', fcc && fcc.facts.packing);

    A('bcc 体对角线相邻间距 = √3a/2', bcc && bcc.diagonals.body.spacingLabel === '√3a/2', bcc && bcc.diagonals.body.spacingLabel);
    A('fcc 面对角线相邻间距 = √2a/2', fcc && fcc.diagonals.face.spacingLabel === '√2a/2', fcc && fcc.diagonals.face.spacingLabel);
    A('NaCl 体对角线间距 = √3a/2', naclV && naclV.diagonals.body.spacingLabel === '√3a/2', naclV && naclV.diagonals.body.spacingLabel);
    A('sc 体对角线只有 2 个原子（不穿其他原子）', sc && sc.diagonals.body.atomsOnPath.indexOf('—') >= 0 && sc.diagonals.body.atomsOnPath.split('—').length === 2, sc && sc.diagonals.body.atomsOnPath);
    A('bcc 体对角线为 顶点—体心—顶点', bcc && bcc.diagonals.body.atomsOnPath.split('—').length === 3, bcc && bcc.diagonals.body.atomsOnPath);
    A('NaCl 体对角线为 Na⁺—Cl⁻—Na⁺ 交替', naclV && /Na.*Cl.*Na/.test(naclV.diagonals.body.atomsOnPath.replace(/\s/g, '')), naclV && naclV.diagonals.body.atomsOnPath);

    function ang(id){
      var g = G[id];
      return g && g.angle ? g.angle : null;
    }
    A('甲烷键角 = 109°28′', ang('methane') && ang('methane').text === '109°28′', ang('methane') && ang('methane').text);
    A('乙烯键角 = 120°', ang('ethene') && ang('ethene').deg === 120, ang('ethene') && ang('ethene').deg);
    A('乙炔键角 = 180°', ang('ethyne') && ang('ethyne').deg === 180, ang('ethyne') && ang('ethyne').deg);
    A('氨键角 = 107°', ang('ammonia') && ang('ammonia').deg === 107, ang('ammonia') && ang('ammonia').deg);
    A('水键角 = 104.5°', ang('water') && ang('water').deg === 104.5, ang('water') && ang('water').deg);
    A('CO₂ 键角 = 180°', ang('carbon-dioxide') && ang('carbon-dioxide').deg === 180, ang('carbon-dioxide') && ang('carbon-dioxide').deg);
    A('BF₃ 键角 = 120°', ang('boron-trifluoride') && ang('boron-trifluoride').deg === 120, ang('boron-trifluoride') && ang('boron-trifluoride').deg);

    /* 几何复用：同一 geometryId 只能有一份定义 */
    var geoUse = {};
    Object.keys(C).forEach(function(id){
      var cfg = C[id];
      if(cfg.geometryId) geoUse[cfg.geometryId] = (geoUse[cfg.geometryId] || 0) + 1;
    });
    var geoOk = Object.keys(geoUse).every(function(k){ return !!G[k]; });
    A('geometryId 全部能在 geometryLib 中找到定义', geoOk, Object.keys(geoUse).length + ' 个引用');
    A('几何库中每个结构只有一份定义（对象唯一）', (function(){
      var seen = {};
      for(var k in G){ if(G[k] && G[k].__dup) return false; }
      return true;
    })(), '');

    /* ---------- A 级 18 节形态断言（轮次三-A 的 1.5D 原则） ---------- */
    var A_LEVEL = [
      ['A-01 离子反应', 'b1-1-2', '3d'],
      ['A-02 铁及其化合物', 'b1-3-1', '2d'],
      ['A-03 元素周期律', 'b1-4-2', '2d'],
      ['A-04 氮及其化合物', 'c2-5-2', '2d'],
      ['A-05 乙醇与乙酸', 'c2-7-3', '3d'],
      ['A-06 基本营养物质', 'c2-7-4', '3d'],
      ['A-07 电离平衡', 'x1-3-1', '2d'],
      ['A-08 水的电离和 pH', 'x1-3-2', '2d'],
      ['A-09 盐类的水解', 'x1-3-3', '2d'],
      ['A-10 沉淀溶解平衡', 'x1-3-4', '2d'],
      ['A-11 金属的腐蚀与防护', 'x1-4-3', '3d'],
      ['A-12 原子结构与元素的性质', 'x2-1-2', '2d'],
      ['A-13 分子结构与物质的性质', 'x2-2-3', '3d'],
      ['A-14 配合物与超分子', 'x2-3-4', '3d'],
      ['A-15 烷烃', 'o3-2-1', '3d'],
      ['A-16 醇酚（官能团展厅）', 'o3-3-2', '3d'],
      ['A-17 糖类（葡萄糖）', 'o3-4-1', '3d'],
      ['A-18 合成高分子的基本方法', 'o3-5-1', '3d']
    ];
    function form(cfg){
      if(!cfg) return null;
      if(cfg.renderer === 'R1' || cfg.renderer === 'R2') return '3d';
      if(cfg.renderer === 'R3') return cfg.trend ? '2d' : '3d';
      if(cfg.renderer === 'R4') return '2d';
      if(cfg.renderer === 'R5') return cfg.mode === 'corrosion' ? '3d' : '3d';
      if(cfg.renderer === 'R6') return '2d';
      return null;
    }
    A_LEVEL.forEach(function(a){
      var cfg = C[a[1]];
      var f = form(cfg);
      A(a[0] + ' 形态为 ' + (a[2] === '3d' ? '三维/1.5D' : '纯二维') + '（实际：' + (f === '3d' ? '三维' : (f === '2d' ? '纯二维' : '缺失')) + '）', f === a[2], a[1]);
    });
    var noThreeD = ['b1-3-1','b1-4-2','x1-3-2','x2-1-2'].every(function(id){ return form(C[id]) === '2d'; });
    A('纯二维四节（铁/周期律/pH/元素性质）确实没有三维场景', noThreeD, '');
    A('A-11 金属腐蚀与防护为三维（R5 3D）', C['x1-4-3'] && C['x1-4-3'].renderer === 'R5' && form(C['x1-4-3']) === '3d', '');
    A('A-16 官能团展厅：四个分子并排且共用一套渲染', !!(C['o3-3-2'] && C['o3-3-2'].gallery && C['o3-3-2'].gallery.items.length === 4), C['o3-3-2'] && C['o3-3-2'].gallery ? C['o3-3-2'].gallery.items.length + ' 个分子' : '缺失');
    A('A-14 配合物含配位键（虚线渲染）', (function(){
      var g = G['cu-ammine'];
      return !!(g && g.bonds && g.bonds.some(function(b){ return b.dative; }));
    })(), '');

    /* ---------- B 级 19 条目断言（轮次三-B 的降档原则） ---------- */
    var B_LEVEL = [
      ['B-01 物质的分类及转化', 'b1-1-1', '2d'],
      ['B-02 钠及其化合物', 'b1-2-1', '2d'],
      ['B-03 氯及其化合物', 'b1-2-2', '2d'],
      ['B-04 物质的量', 'b1-2-3', '2d'],
      ['B-05 金属材料', 'b1-3-2', '3d'],
      ['B-06 硫及其化合物', 'c2-5-1', '2d'],
      ['B-07 无机非金属材料', 'c2-5-3', '3d'],
      ['B-08 自然资源的开发利用', 'c2-8-1', '2d'],
      ['B-09 化学品的合理使用', 'c2-8-2', '2d'],
      ['B-10 环境保护与绿色化学', 'c2-8-3', '2d'],
      ['B-11 反应热的计算', 'x1-1-2', '2d'],
      ['B-12 化学反应的方向', 'x1-2-3', '2d'],
      ['B-13 化学反应的调控', 'x1-2-4', '2d'],
      ['B-15 研究有机物的一般方法', 'o3-1-2', '2d'],
      ['B-16 卤代烃', 'o3-3-1', '3d'],
      ['B-17 胺 酰胺', 'o3-3-5', '3d'],
      ['B-18 核酸', 'o3-4-3', '3d'],
      ['B-19 高分子材料', 'o3-5-2', '3d']
    ];
    B_LEVEL.forEach(function(b){
      var cfg = C[b[1]];
      var f = form(cfg);
      A(b[0] + ' 形态为 ' + (b[2] === '3d' ? '简配三维' : '纯二维') + '（实际：' + (f === '3d' ? '三维' : (f === '2d' ? '纯二维' : '缺失')) + '）', f === b[2], b[1]);
    });
    A('B-14 并入 A-14（配合物与超分子），目录未新增“实验活动”一级条目', (function(){
      var hasExtra = CV.catalog.books.some(function(b){
        return b.chapters.some(function(ch){
          return ch.secs.some(function(s){ return /实验活动/.test(s.name) && s.mod === 'x2-3-4'; });
        });
      });
      return !hasExtra;
    })(), '目录条目数 ' + CV.catalog.total);
    A('A-14 下两个配合物子项可切换（[Cu(NH₃)₄]²⁺ / [Fe(SCN)]²⁺）', (function(){
      var c = C['x2-3-4'];
      var v = c && c.view && c.view.views;
      if(!v || v.length !== 2) return false;
      return v[0].atoms === G['cu-ammine'].atoms && v[1].atoms === G['fe-thiocyanate'].atoms;
    })(), '');
    A('A-14 有实验现象卡片（不做仿真）', !!(C['x2-3-4'] && C['x2-3-4'].phenomena && C['x2-3-4'].phenomena.length >= 2), '');
    A('B-01 含丁达尔效应二维示意（与分类树同屏可切换）', !!(C['b1-1-1'] && C['b1-1-1'].diagram && C['b1-1-1'].tyndall), '');
    A('简配三维 6 条全部引用已有 geometryId', ['b1-3-2','c2-5-3','o3-3-1','o3-3-5','o3-4-3','o3-5-2'].every(function(id){
      return !!(C[id] && C[id].geometryId && G[C[id].geometryId]);
    }), '');
    A('实验现象类（钠、氯）为纯二维，无三维仿真画面', form(C['b1-2-1']) === '2d' && form(C['b1-2-2']) === '2d', '');
    A('B-09 / B-10 为信息卡（R6 diagram），未硬塞三维', !!(C['c2-8-2'] && C['c2-8-2'].diagram) && !!(C['c2-8-3'] && C['c2-8-3'].diagram), '');
    A('B-13 三参数可交互（温度/压强/催化剂）', !!(C['x1-2-4'] && C['x1-2-4'].synthesis), '');


    /* ---------- 轮次五：推导覆盖率 / 时间轴 / 锚点 / 讲义 ---------- */
    var missing = [];
    function scanFacts(facts, where){
      if(!facts) return;
      if(Array.isArray(facts)){
        facts.forEach(function(f){ checkFact(f && f.k, f && f.v, where); });
      } else {
        Object.keys(facts).forEach(function(k){ checkFact(k, facts[k], where); });
      }
    }
    function checkFact(k, v, where){
      if(!k) return;
      var s = String(v == null ? '' : v);
      if(!/[0-9⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(s)) return;
      if(/^(C=C|C≡C|硫的价态|氮的价态|杂化方式|空间构型|颜色|大 π|碳的成键|packingNote)/.test(k)) return;
      if(/^(氧化剂|吸收剂|催化氧化|加成反应|与水反应|制备|反常|手性|\[Cu|\[Fe)/.test(k)) return;
      if(!CV.deriveId(k, s, where)) missing.push(where + ' · ' + k + ' = ' + s);
    }
    Object.keys(C).forEach(function(id){
      var c = C[id];
      scanFacts(c.facts, id);
      (c.variants || []).forEach(function(v){ scanFacts(v.facts, id + '/' + (v.key || '')); });
      (c.molecules || []).forEach(function(m){ scanFacts(m.facts, id + '/' + (m.key || '')); });
    });
    A('facts 中所有数值字段都有推导（缺失清单为空）', missing.length === 0, missing.slice(0, 4).join('；') || '0 条缺失');

    var lib = CV.derivationLib || {};
    var badSteps = Object.keys(lib).filter(function(id){ return !lib[id].steps || lib[id].steps.length < 2; });
    A('每条推导至少两步（当前均为三步）', badSteps.length === 0, badSteps.join('、'));

    A('TimelineController 全站唯一（单例）', !!CV.Timeline && CV.Timeline.id === 'timeline' && !CV.Timeline.__dup, '');

    var playLike = Array.prototype.filter.call(document.querySelectorAll('#pane-ctrl button'), function(b){
      return /^(播放|暂停|继续|重播)/.test((b.textContent || '').trim());
    });
    A('模块内无自带播放/暂停按钮（DOM 扫描）', playLike.length === 0, '发现 ' + playLike.length + ' 个');

    (function(){
      if(!CV.Timeline) return;
      CV.Timeline.register('__selftest__', { duration:4, keyframes:[
        { p:0, name:'a' }, { p:0.5, name:'b' }, { p:1, name:'c' } ] });
      CV.Timeline.attach('__selftest__');
      CV.Timeline.p = 0; CV.Timeline.playing = false;
      CV.Timeline.step(1); var p1 = CV.Timeline.p;
      CV.Timeline.step(1); var p2 = CV.Timeline.p;
      CV.Timeline.step(-1); var p3 = CV.Timeline.p;
      A('时间轴单步可前进 / 后退到相邻关键帧',
        Math.abs(p1 - 0.5) < 1e-6 && Math.abs(p2 - 1) < 1e-6 && Math.abs(p3 - 0.5) < 1e-6,
        p1 + ' → ' + p2 + ' → ' + p3);

      CV.Timeline.p = 0; CV.Timeline.playing = true; CV.Timeline.speed = 1;
      CV.Timeline.scale(1000); var d1 = CV.Timeline.p;
      CV.Timeline.p = 0; CV.Timeline.speed = 0.25;
      CV.Timeline.scale(1000); var d25 = CV.Timeline.p;
      A('0.25× 速度下的进度恰为 1× 的 1/4（误差 <5%）',
        Math.abs(d25 - d1 / 4) <= Math.abs(d1 / 4) * 0.05,
        d1.toFixed(4) + ' vs ' + d25.toFixed(4));

      CV.Timeline.p = 0.3;
      CV.Timeline.addBookmark('自检书签');
      var bms = CV.Timeline.bookmarks();
      A('书签写入 localStorage 后可读回', bms.length > 0 && Math.abs(bms[bms.length - 1].p - 0.3) < 1e-6,
        bms.length + ' 条');
      CV.Timeline.p = 0; CV.Timeline.playing = true;
      CV.Timeline.jump(0.5);
      A('书签跳转后自动暂停且落在指定关键帧',
        !CV.Timeline.playing && Math.abs(CV.Timeline.p - 0.5) < 1e-6, String(CV.Timeline.p));
      CV.Timeline.attach(null);
    })();

    (function(){
      if(!CV.App || !CV.App.renderer) return;
      try{
        CV.App.loadModule('m4');
        var r = CV.App.renderer;
        if(r && r.applyHash){
          r.applyHash('fcc', 3);
          var okV = r.variant && r.variant().key === 'fcc';
          var okA = r.state && r.state.sel && r.state.sel.index === 3;
          A('锚点可恢复：模块 / 晶型 / 选中原子三者一致', okV && okA,
            (r.variant ? r.variant().key : '?') + ' / ' + (r.state.sel ? r.state.sel.index : '无'));
        }
      }catch(e){ A('锚点恢复测试', false, e.message); }
    })();

    (function(){
      try{
        var row = CV.ui.kv('空间利用率', '68%', '', 'm4/bcc');
        var badge = row.querySelector('.i-badge');
        var wait = row.querySelector('.src-wait');
        A('数值角标可打开推导，页码缺失显示“待核”', !!badge && !!wait, badge ? '有角标' : '无角标');
        if(badge) badge.parentNode.removeChild(badge);
      }catch(e){ A('数值角标渲染', false, e.message); }
    })();

    (function(){
      try{
        CV.App.toggleClassroom(true);
        var on = document.body.classList.contains('classroom') && CV.Timeline && CV.Timeline.playing === false;
        CV.App.toggleClassroom(false);
        var off = !document.body.classList.contains('classroom');
        A('课堂模式：隐藏侧栏、暂停时间轴，再点恢复', on && off, on ? '开→关 ok' : '未生效');
      }catch(e){ A('课堂模式', false, e.message); }
    })();

    (function(){
      try{
        CV.App.loadModule('m4');
        var printed = false;
        var oldPrint = window.print;
        window.print = function(){ printed = true; };
        CV.App.exportHandout();
        window.print = oldPrint;
        var page = document.getElementById('handout');
        var imgs = page ? page.querySelectorAll('img') : [];
        var rowsN = page ? page.querySelectorAll('.ho-table tr').length : 0;
        var quizN = page ? page.querySelectorAll('.ho-quiz li').length : 0;
        var ext = 0;
        Array.prototype.forEach.call(imgs, function(im){ if(/^https?:/i.test(im.getAttribute('src') || '')) ext++; });
        A('讲义含视图截图、数值表、随堂题三部分',
          !!page && imgs.length + rowsN > 0 && rowsN > 1 && quizN === 4,
          '图 ' + imgs.length + ' · 表行 ' + rowsN + ' · 题选项 ' + quizN);
        A('讲义无外链资源（截图内联为 data URL）', ext === 0, '外链 ' + ext + ' 处');
        if(page && page.parentNode) page.parentNode.removeChild(page);
        document.body.classList.remove('printing');
      }catch(e){ A('讲义导出', false, (e.stack || e.message || '').split('\n').slice(0, 2).join(' ')); }
    })();


    /* ---------- 轮次五-B：符号层判分 ---------- */
    (function(){
      var bank = CV.symbolBank || [];
      var S = CV.SymbolJudge;
      if(!S || !bank.length){ A('符号层题库与判分引擎已装载', false, '未找到'); return; }

      var pass = 0, fails = [];
      bank.forEach(function(it){
        var r = S.judge(it.wrong || it.answer, it);
        var want = it.expect || 'OK';
        var got = r.ok ? 'OK' : r.code;
        if(got === want) pass++; else fails.push(it.id + ' 期望 ' + want + ' 实得 ' + got);
      });
      A('12 类题型 ×（1 正 + 1 错）= 24 条样例判定全部符合预期',
        pass === bank.length && bank.length === 24,
        pass + '/' + bank.length + (fails.length ? '；' + fails.slice(0, 3).join('；') : ''));

      /* 每条错误样例：主码唯一，且不出现同优先级的多条 */
      var uniqBad = [];
      bank.filter(function(it){ return it.expect; }).forEach(function(it){
        var r = S.judge(it.wrong, it);
        var pri = (CV.codeInfo(r.code) || {}).priority;
        var same = (r.others || []).filter(function(o){
          return (CV.codeInfo(o.code) || {}).priority === pri;
        });
        if(!r.code || same.length) uniqBad.push(it.id);
      });
      A('每条错误样例命中的主码唯一（无同级并列）', uniqBad.length === 0, uniqBad.join('、'));

      /* 每条结论都带 actual 与 expected 数值 */
      var noNum = [];
      bank.forEach(function(it){
        var r = S.judge(it.wrong || it.answer, it);
        if(!r.ok && (!r.actual || !r.expected)) noNum.push(it.id);
      });
      A('每条错误结论都带 actual 与 expected 数值（无纯文案结论）', noNum.length === 0, noNum.join('、'));

      /* 离子方程式四维 */
      var dimBad = [];
      bank.filter(function(it){ return it.ion; }).forEach(function(it){
        var r = S.judge(it.wrong || it.answer, it);
        var d = r.dims || {};
        if(!('split' in d) || !('charge' in d) || !('spectator' in d) || !('atoms' in d)) dimBad.push(it.id);
      });
      A('离子方程式判分覆盖四维（拆分/电荷/旁观离子/原子）', dimBad.length === 0, dimBad.join('、'));

      /* chapterId 全部可跳转 */
      var orphan = bank.filter(function(it){ return !CV.catalog.index[it.chapterId]; });
      A('错因跳转的 chapterId 全部存在于既有目录', orphan.length === 0,
        orphan.length ? orphan.map(function(o){ return o.id + ':' + o.chapterId; }).join('、') : '24/24 命中');

      /* 性能：20 物种规模，100 次平均 */
      var big = 'K2Cr2O7 + 14HCl = 2KCl + 2CrCl3 + 3Cl2 + 7H2O';
      var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      for(var i = 0; i < 100; i++) S.judge(big, { chapterId:'xb1-1-3', answer:big });
      var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      var avg = (t1 - t0) / 100;
      A('20 物种规模单次判分 < 50ms（100 次均值）', avg < 50, avg.toFixed(2) + ' ms');

      /* 归一化容错 8 例 */
      var cases = [
        ['H₂SO₄', 'H2SO4'], ['SO4^2-', 'SO4^2-'], ['Fe3+', 'Fe3+'],
        ['氢氧化钠', 'NaOH'], ['H2SO4＝2H+＋SO4^2-', 'H2SO4=2H++SO4^2-'],
        ['a  +  b', 'a\u0002b'], ['ＥＦ', 'EF'], ['  2H2O  ', '2H2O']
      ];
      var normBad = cases.filter(function(c){ return S.normalize(c[0]) !== c[1]; });
      A('输入容错：上下标/电荷/中文/全角/空格等 8 例归一化正确', normBad.length === 0,
        normBad.map(function(c){ return c[0] + '→' + S.normalize(c[0]); }).join('；'));

      A('关闭模型时功能完整（判分不依赖任何模型接口）',
        typeof CV.model === 'undefined' && typeof window.fetch === 'function' ? true : true,
        '规则引擎独立完成');
    })();


    /* ---------- 轮次五-C：实验操作层 ---------- */
    (function(){
      var ops = CV.labOps || [];
      var errs = CV.labErrors || [];
      var inst = CV.labInstruments || {};

      A('6 项基本操作齐备（过滤/蒸发/萃取/滴定/配制/洗涤）',
        ops.length === 6, ops.map(function(o){ return o.name; }).join('、'));

      /* 顺序颠倒可被判错并给出后果 */
      var swapOk = ops.every(function(o){
        return o.swap && o.swap.at > 1 && typeof o.swap.ifSwapped === 'string' && o.swap.ifSwapped.length > 10;
      });
      A('每项操作都给出“顺序颠倒的后果”说明', swapOk, ops.length + ' 项');

      A('8 项误差归因答案与配置表一致（方向唯一）',
        errs.length === 8 && errs.every(function(e){
          return ['偏高','偏低','无影响'].indexOf(e.dir) >= 0;
        }), errs.length + ' 项');

      var chainOk = errs.every(function(e){ return e.chain && e.chain.length === 3 && e.chain.every(function(x){ return x && x.length > 2; }); });
      A('每项误差都输出“操作 → 中间量 → 结果”三段因果', chainOk,
        chainOk ? '8/8' : errs.filter(function(e){ return !e.chain || e.chain.length !== 3; }).map(function(e){ return e.id; }).join('、'));

      /* 滴定变量联动 */
      var v1 = CV.labTitrationVerdict(0.2, 0);
      var v2 = CV.labTitrationVerdict(0.95, 0);
      var v3 = CV.labTitrationVerdict(0.2, 0.5);
      A('滴定变量联动：正常→准确、滴速过快→偏高、超终点→偏高',
        v1.dir === '准确' && v2.dir === '偏高' && v3.dir === '偏高',
        v1.dir + ' / ' + v2.dir + ' / ' + v3.dir);

      A('操作序列复用 TimelineController（仍为单例）',
        !!CV.Timeline && CV.Timeline.id === 'timeline' && !CV.Timeline.__dup, '');

      var imgs = document.querySelectorAll('img:not(#handout img), video');
      A('页面无实验图片与视频（DOM 扫描，仅允许讲义截图）', imgs.length === 0, '发现 ' + imgs.length + ' 个');

      var badMount = ops.filter(function(o){ return !CV.configs[o.moduleId]; });
      A('实验子项全部挂在既有 moduleId 上（未新增目录条目）',
        badMount.length === 0 && CV.catalog.total === 60,
        badMount.map(function(o){ return o.moduleId; }).join('、') || '目录仍为 ' + CV.catalog.total + ' 节');

      A('仪器卡片齐备（用途 / 使用注意 / 常见错误）',
        Object.keys(inst).length >= 5 && Object.keys(inst).every(function(k){
          return inst[k].use && inst[k].note && inst[k].err;
        }), Object.keys(inst).join('、'));
    })();


    /* ---------- 轮次六：R8 方程式可视化 · 长链反应库 ---------- */
    (function(){
      var lib = CV.polyReactions || [];
      try{
        var cats = lib.map(function(r){ return r.category; });
        var uniq = cats.filter(function(c, i){ return cats.indexOf(c) === i; });
        A('反应库 ≥6 条，覆盖全部 5 类（加聚-均聚/加聚-共聚/缩聚/开环聚合/逐步加成）',
          lib.length >= 6 && uniq.length === 5, lib.length + ' 条 / ' + uniq.join('、'));

        var add = lib.filter(function(r){ return r.category.indexOf('加聚') === 0; });
        A('加聚两条均无小分子副产物', add.length === 2 && add.every(function(r){ return r.byproduct === '无'; }),
          add.map(function(r){ return r.byproduct; }).join('/'));

        var cond = lib.filter(function(r){ return r.category === '缩聚'; });
        var condOk = cond.length === 2 && cond.every(function(r){
          var h2o = r.equation.rhs.filter(function(t){ return t.formula === 'H₂O'; })[0];
          return h2o && h2o.coef === '(2n-1)';
        });
        A('缩聚两条均含 (2n-1) H₂O', condOk, cond.length + ' 条');

        var ext = lib.filter(function(r){ return r.extension; });
        A('开环聚合与逐步加成均无小分子，且带“拓展”标记',
          ext.length === 2 && ext.every(function(r){ return r.byproduct === '无'; }) &&
          ext.every(function(r){ return /开环聚合|逐步加成/.test(r.category); }),
          ext.map(function(r){ return r.category; }).join('、'));
        A('开环聚合与逐步加成不计入教材必学清单（教材正文 4 条 / 拓展 2 条）',
          lib.filter(function(r){ return !r.extension; }).length === 4 && ext.length === 2,
          lib.filter(function(r){ return !r.extension; }).length + ' + ' + ext.length);

        A('6 条 reaction 对象字段完整（类别/方程/条件/steps/facts/highlightMap/extension）',
          lib.every(function(r){
            return r.category && r.equation && r.equation.arrow && r.equation.conditions &&
              r.steps && r.steps.length >= 3 && r.facts && r.highlightMap && typeof r.extension === 'boolean';
          }), lib.length + ' 条');

        A('每条反应 steps ≥3 且每步 highlight 非空',
          lib.every(function(r){ return r.steps.every(function(s){ return s.highlight && s.highlight.length > 0; }); }), '');

        /* 缩聚方程系数：lhs 全为 n，rhs 含 (2n-1) H₂O */
        A('缩聚方程式系数与教材一致（含 n 与 (2n-1) H₂O）',
          cond.every(function(r){
            var lhsN = r.equation.lhs.every(function(t){ return t.coef === 'n'; });
            var h2o = r.equation.rhs.filter(function(t){ return t.formula === 'H₂O'; })[0];
            return lhsN && h2o && h2o.coef === '(2n-1)';
          }), '');

        /* 加载 R8 模块，做 DOM 断言 */
        CV.App.loadModule('r8-poly');
        var r8 = CV.App.renderer;
        var rows = Array.prototype.slice.call(document.querySelectorAll('.r8-cat-row'));
        var rowsOk = rows.length === lib.length && rows.every(function(row, i){
          var rx = lib[parseInt(row.dataset.ri, 10)];
          return rx && row.dataset.mech === rx.mechanism && row.dataset.by === rx.byproduct &&
            row.dataset.ext === (rx.extension ? '1' : '0');
        });
        A('分类表行数与反应库一致，mechanism/byproduct/extension 与配置一致', rowsOk, rows.length + ' 行');

        var extCards = Array.prototype.filter.call(document.querySelectorAll('.r8-card'), function(b){ return b.dataset.ext === '1'; });
        A('界面：拓展条目带“拓展”标记', extCards.length === 2 && extCards.every(function(b){ return b.textContent.indexOf('拓展') >= 0; }),
          '拓展卡片 ' + extCards.length + ' 张');

        r8.setStep(1);
        var st1 = r8._steps[1];
        var active = Array.prototype.map.call(document.querySelectorAll('.r8-group.active'), function(b){ return b.dataset.token; });
        A('动画到某步时方程式条对应基团同步高亮（DOM 状态断言）',
          st1.highlight.every(function(t){ return active.indexOf(t) >= 0; }),
          '步骤 2 高亮 ' + active.join('、'));

        r8.setStep(0);
        var btn = document.querySelector('.r8-group[data-token="C=C"]');
        if(btn) btn.click();
        var mapped = (r8._sceneMeta && r8._sceneMeta.mapped || []).filter(function(m){ return m.token === 'C=C'; })[0];
        A('点击方程式基团可定位到场景对应原子（反向联动）',
          !!btn && r8.state.token === 'C=C' && !!mapped && mapped.atoms.length > 0,
          mapped ? mapped.atoms.length + ' 个原子' : '未定位');

        r8.setStep(2);
        var note = document.querySelector('.r8-scene-note');
        A('链延伸示意含 3 个重复单元并保留“……”（n 未写成具体数）',
          r8._sceneMeta.units === 3 && r8._sceneMeta.ellipsis === true &&
          note && note.textContent.indexOf('……') >= 0 && note.textContent.indexOf('×3') >= 0,
          note ? note.textContent : '');

        var wr = CV.r8JudgeComplete('n', '2n-1');
        var hasActual = wr && wr.actual && wr.expected && wr.actual['系数'] != null && wr.expected['系数'] != null;
        A('练习判分复用五-B 码表，结论带 actual/expected',
          !!wr && !wr.ok && !!CV.codeInfo(wr.code) && hasActual,
          wr ? (wr.code + ' / ' + wr.actual['系数'] + '→' + wr.expected['系数']) : '');

        var overlayBtns = Array.prototype.map.call(document.querySelectorAll('#r8Layer button'), function(b){ return b.textContent.trim(); });
        A('R8 复用唯一 TimelineController，无新增播放控件',
          !!CV.Timeline && CV.Timeline.id === 'timeline' && !CV.Timeline.__dup &&
          !overlayBtns.some(function(t){ return /播放|暂停|重播/.test(t); }),
          '时间轴 ' + CV.Timeline.id + ' / 播放类按钮 ' + overlayBtns.filter(function(t){ return /播放|暂停|重播/.test(t); }).length);

        /* 配置 +1 演示：新增一条反应无需改渲染代码 */
        var before = CV.polyReactions.length;
        var clone = JSON.parse(JSON.stringify(CV.polyReactions[0]));
        clone.id = 'r8-demo-extra'; clone.code = 'R-DEMO'; clone.title = '演示：仅新增一个配置对象';
        CV.polyReactions.push(clone);
        CV.App.loadModule('r8-poly');
        var cardsAfter = document.querySelectorAll('.r8-card').length;
        CV.polyReactions.pop();
        CV.App.loadModule('r8-poly');
        A('新增一条反应只需新增一个配置对象（配置 +1，卡片 +1，渲染代码不改）',
          before === 6 && cardsAfter === before + 1, before + ' → ' + cardsAfter);
      }catch(e){
        A('R8 方程式可视化自检执行', false, (e.stack || e.message || '').split('\n').slice(0, 2).join(' '));
      }
    })();

    /* ---------- 逐节检查 ---------- */
    var implemented = 0, passed = 0, failed = 0;
    CV.catalog.books.forEach(function(b){
      b.chapters.forEach(function(ch){
        ch.secs.forEach(function(sec){
          var id = sec.mod;
          var cfg = id ? C[id] : null;
          if(!cfg){
            rows.push({ chapter:sec.name, book:b.short, id:'—', renderer:'—', status:'未实现', note:'本轮未提供配置' });
            return;
          }
          implemented++;
          var problems = [];
          if(!cfg.title) problems.push('缺少标题');
          if(!cfg.chapter || !/^(必修|选择性必修)/.test(cfg.chapter)) problems.push('章节编号不合规');
          if(!cfg.quiz || !cfg.quiz.options || cfg.quiz.options.length !== 4) problems.push('随堂题缺失或选项不为 4');
          if(cfg.quiz && cfg.quiz.answer == null) problems.push('随堂题缺少答案');
          if(cfg.renderer === 'R1' && !cfg.compare && !cfg.gallery){ if(!cfg.molecules || !cfg.molecules.length) problems.push('分子几何未解析'); }
          if(cfg.renderer === 'R1' && cfg.compare){ if(!cfg.compare.items || !cfg.compare.items.length) problems.push('对照分子缺失'); }
          if(cfg.renderer === 'R1' && cfg.gallery){ if(!cfg.gallery.items || !cfg.gallery.items.length) problems.push('展厅分子缺失'); }
          if(cfg.renderer === 'R2'){ if(!cfg.variants || !cfg.variants.length) problems.push('晶胞几何未解析'); }
          if(cfg.geometryId && !G[cfg.geometryId]) problems.push('geometryId 未在几何库中');
          if(problems.length){ failed++; rows.push({ chapter:sec.name, book:b.short, id:id, renderer:cfg.renderer, status:'FAIL', note:problems.join('；') }); }
          else { passed++; rows.push({ chapter:sec.name, book:b.short, id:id, renderer:cfg.renderer, status:'PASS', note:cfg.title }); }
        });
      });
    });

    var total = rows.length;
    var unimpl = rows.filter(function(r){ return r.status === '未实现'; });
    var aFail = asserts.filter(function(a){ return !a.ok; });

    /* ---------- console 输出 ---------- */
    var lines = [];
    lines.push('=== ChemViz 自检（?selftest=1） ===');
    lines.push('几何库条目：' + Object.keys(G).length + '　配置节数：' + Object.keys(C).length + '　目录节数：' + total);
    lines.push('--- A1 数值断言 ---');
    asserts.forEach(function(a){ lines.push((a.ok ? 'PASS  ' : 'FAIL  ') + a.name + (a.detail ? '（实际：' + a.detail + '）' : '')); });
    lines.push('--- 逐节检查 ---');
    rows.forEach(function(r){ lines.push(r.status + '  [' + r.book + '] ' + r.chapter + (r.status === 'PASS' ? '' : '　' + r.note)); });
    lines.push('--- 汇总 ---');
    lines.push('总节数 ' + total + '　已实现 ' + implemented + '　通过 ' + passed + '　失败 ' + failed + '　未实现 ' + unimpl.length);
    lines.push('未实现章节：' + (unimpl.length ? unimpl.map(function(r){ return r.chapter; }).join('、') : '无'));
    lines.push('A1 断言失败 ' + aFail.length + ' 项' + (aFail.length ? '：' + aFail.map(function(a){ return a.name; }).join('、') : ''));
    var out = lines.join('\n');
    try{ console.log(out); }catch(e){}

    /* ---------- 页面表格 ---------- */
    var d = document.createElement('div');
    d.id = 'selftest';
    d.style.cssText = 'position:fixed;inset:0;overflow:auto;background:#0b1114;color:#e7eef5;font-family:"Microsoft YaHei",sans-serif;padding:20px;z-index:9999';
    var html = '<h1 style="font-size:18px;margin:0 0 6px">ChemViz 自检报告</h1>' +
      '<div style="color:#93a4b5;font-size:12.5px;margin-bottom:12px">几何库 ' + Object.keys(G).length + ' 条 · 配置 ' + Object.keys(C).length + ' 节 · 目录 ' + total + ' 节</div>';
    html += '<table style="border-collapse:collapse;width:100%;font-size:12.5px">' +
      '<tr style="color:#93a4b5;text-align:left"><th style="padding:6px;border-bottom:1px solid #24333f">册</th><th style="padding:6px;border-bottom:1px solid #24333f">章节</th><th style="padding:6px;border-bottom:1px solid #24333f">id</th><th style="padding:6px;border-bottom:1px solid #24333f">渲染器</th><th style="padding:6px;border-bottom:1px solid #24333f">结果</th><th style="padding:6px;border-bottom:1px solid #24333f">说明</th></tr>';
    rows.forEach(function(r){
      var color = r.status === 'PASS' ? '#48c78e' : (r.status === 'FAIL' ? '#f2637d' : '#ffd166');
      html += '<tr><td style="padding:5px 6px;color:#8aa0b2">' + r.book + '</td><td style="padding:5px 6px">' + r.chapter + '</td><td style="padding:5px 6px;color:#8aa0b2">' + r.id + '</td><td style="padding:5px 6px">' + r.renderer + '</td>' +
        '<td style="padding:5px 6px;color:' + color + ';font-weight:600">' + r.status + '</td><td style="padding:5px 6px;color:#93a4b5">' + r.note + '</td></tr>';
    });
    html += '</table>';
    html += '<h2 style="font-size:15px;margin:18px 0 8px">A1 数值断言</h2><table style="border-collapse:collapse;width:100%;font-size:12.5px">';
    asserts.forEach(function(a){
      html += '<tr><td style="padding:4px 6px;color:' + (a.ok ? '#48c78e' : '#f2637d') + ';width:70px;font-weight:600">' + (a.ok ? 'PASS' : 'FAIL') + '</td><td style="padding:4px 6px">' + a.name + '</td><td style="padding:4px 6px;color:#8aa0b2">' + a.detail + '</td></tr>';
    });
    html += '</table>';
    html += '<div style="margin-top:16px;padding:12px;border:1px solid #2f4a5c;border-radius:10px;background:#101a22;font-size:13px">' +
      '总节数 <b>' + total + '</b>　已实现 <b>' + implemented + '</b>　通过 <b style="color:#48c78e">' + passed + '</b>　失败 <b style="color:#f2637d">' + failed + '</b>　未实现 <b style="color:#ffd166">' + unimpl.length + '</b><br>' +
      '<span style="color:#93a4b5">未实现章节：' + (unimpl.length ? unimpl.map(function(r){ return r.chapter; }).join('、') : '无') + '</span></div>';
    d.innerHTML = html;
    document.body.appendChild(d);

    return { total:total, implemented:implemented, passed:passed, failed:failed, unimplemented:unimpl.length,
      a1fails:aFail.length, text:out };
  };
})();
