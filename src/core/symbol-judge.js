/* ============================================================
   符号层判分引擎（规则实现，不依赖模型，A4'）
   归一化 → 解析 → 守恒核算 → 按优先级给出唯一主码（B1'）
   每条结论都带 actual / expected 数值（A2'/D2'）
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  var SUB = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9',
              '⁰':'0','¹':'1','²':'2','³':'3','⁴':'4','⁵':'5','⁶':'6','⁷':'7','⁸':'8','⁹':'9',
              '⁺':'+','⁻':'-','＋':'+','－':'-' };
  var CN = {
    '氢氧化钠':'NaOH','氢氧化钾':'KOH','氢氧化钙':'Ca(OH)2','氢氧化铜':'Cu(OH)2','氢氧化铁':'Fe(OH)3',
    '硫酸':'H2SO4','盐酸':'HCl','硝酸':'HNO3','碳酸':'H2CO3','醋酸':'CH3COOH','乙酸':'CH3COOH',
    '乙醇':'C2H5OH','甲烷':'CH4','乙烯':'C2H4','乙炔':'C2H2','苯':'C6H6',
    '氯化钠':'NaCl','氯化钡':'BaCl2','硫酸钠':'Na2SO4','硫酸铜':'CuSO4','碳酸钙':'CaCO3',
    '氨水':'NH3·H2O','水':'H2O','氧气':'O2','氢气':'H2','二氧化碳':'CO2','氯气':'Cl2',
    '铁离子':'Fe3+','亚铁离子':'Fe2+','铜离子':'Cu2+','氢离子':'H+','氢氧根':'OH-','硫酸根':'SO4^2-'
  };

  /* ---------- ① 归一化 ---------- */
  function normalize(raw){
    var s = String(raw == null ? '' : raw);
    s = s.replace(/[０-９Ａ-Ｚａ-ｚ＋－（）]/g, function(ch){ return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); });
    /* 先处理“上标数字+上标符号”的整段电荷：SO₄²⁻ → SO4^2-、Fe³⁺ → Fe^3+ */
    s = s.replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹]+)([⁺⁻])/g, function(_, d, sign){
      return '^' + d.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function(c){ return SUB[c]; }) + (sign === '⁺' ? '+' : '-');
    });
    s = s.replace(/[₀-₉⁰-⁹⁺⁻＋－]/g, function(ch){ return SUB[ch] || ch; });
    Object.keys(CN).forEach(function(k){ s = s.split(k).join(CN[k]); });
    s = s.replace(/<=>|<->|⇌|⇋/g, ' ⇌ ').replace(/→|->|⟶/g, ' → ').replace(/＝/g, '=');
    /* 带空格的 "+" 是项分隔符；紧贴的 "+" 是电荷（H+ / Fe3+） */
    s = s.replace(/\s+\+\s*/g, '\u0002');
    s = s.replace(/\s+/g, '');
    /* SO4^2- 与 SO4-2 统一 */
    s = s.replace(/\^(-?)(\d)([+-])/g, '^$2$3');
    return s;
  }

  /* ---------- ② 解析 ---------- */
  function splitArrow(s){
    /* 优先用反应箭头；只有没有箭头时才把 = 当作箭头（避免 CH2=CH2 误判） */
    var m = s.match(/^(.*?)(⇌|→)(.*)$/);
    if(!m){
      var eq = s.indexOf('=');
      if(eq < 0) return null;
      var after = s.slice(eq + 1);
      if(!/[A-Z]/.test(after.replace(/^.*?=/, ''))) return null;
      m = [s, s.slice(0, eq), '=', after];
    }
    return { left:m[1], arrow:m[2], right:m[3] };
  }

  /* 按 '+' / '-' 切项，但不切电荷里的 +/-（^2+ / ^-） */
  function parseSide(side){
    if(side === '') return [];
    /* 方括号内的 - 不是项分隔符（聚合物骨架） */
    side = side.replace(/\[([^\]]*)\]/g, function(_, inner){ return '[' + inner.replace(/-/g, '\u0001') + ']'; });
    if(side.indexOf('\u0002') >= 0){
      var segs = side.split('\u0002');
      var out0 = [];
      for(var k = 0; k < segs.length; k++){
        var tk = segs[k];
        if(!tk) return null;
        var negk = false;
        if(tk.charAt(0) === '-'){ negk = true; tk = tk.slice(1); }
        if(!tk) return null;
        var mk = tk.match(/^(\d*)([A-Za-z\[].*)$/);
        out0.push({ coef:(mk && mk[1] ? parseInt(mk[1], 10) : 1) * (negk ? -1 : 1), body:(mk ? mk[2] : tk).split('\u0001').join('-') });
      }
      return out0;
    }
    var parts = [], buf = '';
    for(var i = 0; i < side.length; i++){
      var c = side.charAt(i);
      if(c === '+'){
        if(/\^\d*$/.test(buf)) buf += '+';
        else { parts.push(buf); buf = ''; }
      } else if(c === '-'){
        var next = side.charAt(i + 1);
        var atEnd = (i === side.length - 1);
        if(/\^\d*$/.test(buf)) buf += '-';          /* ^2- */
        else if(atEnd || next === '+' || next === '') buf += '-';  /* 项尾电荷：MnO4- / H- */
        else if(buf === '') buf = '-';
        else { parts.push(buf); buf = '-'; }          /* 减去某个物质 */
      } else {
        buf += c;
      }
    }
    if(buf) parts.push(buf);

    var out = [];
    for(var j = 0; j < parts.length; j++){
      var t = parts[j];
      if(!t) return null;
      var neg = false;
      if(t.charAt(0) === '-'){ neg = true; t = t.slice(1); }
      if(!t) return null;
      var m = t.match(/^(\d*)([A-Za-z\[].*)$/);
      var coef = m && m[1] ? parseInt(m[1], 10) : 1;
      var body = m ? m[2] : t;
      if(neg) coef = -coef;
      out.push({ coef:coef, body:body.split('\u0001').join('-') });
    }
    return out;
  }

  function parseSpecies(body){
    var sp = { raw:body, charge:0, state:null, el:{}, factor:1 };
    if(/↓$/.test(body)){ sp.state = '↓'; body = body.slice(0, -1); }
    else if(/↑$/.test(body)){ sp.state = '↑'; body = body.slice(0, -1); }
    var st = body.match(/\((s|l|g|aq|浓)\)$/);
    if(st){ sp.state = st[1]; body = body.replace(/\((s|l|g|aq|浓)\)$/, ''); }
    if(sp.state === '浓') sp.concentrated = true;
    var ch = body.match(/\^(\d*)([+-])$/);
    if(ch){
      var mag = ch[1] ? parseInt(ch[1], 10) : 1;
      sp.charge = (ch[2] === '+' ? mag : -mag);
      body = body.replace(/\^\d*[+-]$/, '');
    } else {
      /* 无 caret 的写法：Fe3+ / Ba2+ / H+ / OH- / SO4- */
      var bare = body.match(/^(.*?)(\d*)([+-])$/);
      if(bare && bare[1]){
        var base = bare[1], digits = bare[2], sign = bare[3];
        var mono = /^(H|Li|Na|K|Rb|Cs|Mg|Ca|Sr|Ba|Al|Fe|Cu|Zn|Ag|Mn|Ni|Co|Pb|Sn|Hg|Cr)$/.test(base);
        if(mono){
          sp.charge = (sign === '+' ? 1 : -1) * (digits ? parseInt(digits, 10) : 1);
          body = base;
        } else if(digits && /^(NO3|SO4|CO3|OH|ClO4|MnO4|PO4|Cr2O7|S2O3)$/.test(base + '') === false){
          /* 多原子离子：数字留在原子上当下标，电荷按 1 计 */
          sp.charge = (sign === '+' ? 1 : -1);
          body = base + digits;
        } else {
          sp.charge = (sign === '+' ? 1 : -1);
          body = base;
        }
      }
    }
    /* 聚合物：[-CH2-CH2-]n / [CH2-CH2]n */
    var poly = body.match(/^\[(.*?)\](n?)$/);
    if(poly){
      sp.poly = poly[2] === 'n';
      body = poly[1];
    }
    body = body.replace(/[\[\]-]/g, '');
    if(sp.poly) sp.factor = -1;   /* 标记为含 n 的聚合物单元 */
    if(body === 'e') sp.electron = true;
    /* 元素计数（支持括号） */
    var el = {}, stack = [{ el:el, mult:1 }];
    for(var i = 0; i < body.length; i++){
      var c = body.charAt(i);
      if(c === '('){ stack.push({ el:{}, mult:1 }); }
      else if(c === ')'){
        var top = stack.pop();
        var m = body.slice(i + 1).match(/^\d+/);
        var mult = m ? parseInt(m[0], 10) : 1;
        var parent = stack[stack.length - 1].el;
        Object.keys(top.el).forEach(function(k){ parent[k] = (parent[k] || 0) + top.el[k] * mult; });
        if(m) i += m[0].length;
      } else if(/[A-Z]/.test(c)){
        var sym = c + (body.charAt(i + 1) && /[a-z]/.test(body.charAt(i + 1)) ? body.charAt(i + 1) : '');
        i += sym.length - 1;
        var m2 = body.slice(i + 1).match(/^\d+/);
        var n = m2 ? parseInt(m2[0], 10) : 1;
        if(m2) i += m2[0].length;
        var cur = stack[stack.length - 1].el;
        cur[sym] = (cur[sym] || 0) + n;
      } else if(/[a-z]/.test(c)){
        /* 聚合物骨架里的 n 等 */
      } else if(/\d/.test(c)){
        continue;
      }
    }
    sp.el = stack[0].el;
    return sp;
  }

  function totals(side){
    var el = {}, charge = 0, electrons = 0, species = [];
    side.forEach(function(t){
      var sp = parseSpecies(t.body);
      var coef = t.coef;
      if(sp.electron) electrons += coef;
      Object.keys(sp.el).forEach(function(k){ el[k] = (el[k] || 0) + sp.el[k] * coef; });
      charge += sp.charge * coef;
      species.push({ coef:coef, sp:sp, body:t.body });
    });
    return { el:el, charge:charge, electrons:electrons, species:species };
  }

  function gcd(a, b){ return b ? gcd(b, a % b) : Math.abs(a); }

  /* ---------- ③ 判分 ---------- */
  function judge(input, item){
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var norm = normalize(input);
    var parsed = splitArrow(norm);
    var out = { ok:false, code:null, others:[], actual:null, expected:null, message:'', chapterId:item.chapterId, normalized:norm };

    if(!parsed){
      out.code = 'E09';
      out.actual = { 结构:'无法解析' };
      out.expected = { 结构:'左 = 右' };
      out.message = '没有找到反应箭头（= / → / ⇌），无法判断守恒。';
      return out;
    }
    var L = parseSide(parsed.left), R = parseSide(parsed.right);
    if(!L || !R){
      out.code = 'E09';
      out.actual = { 项数:'0' };
      out.expected = { 项数:'≥2' };
      out.message = '方程式某一侧为空，或出现了无法识别的项。';
      return out;
    }

    var lt = totals(L), rt = totals(R);
    var els = {};
    Object.keys(lt.el).concat(Object.keys(rt.el)).forEach(function(k){ els[k] = 1; });

    var problems = [];

    /* E01 元素不守恒 */
    var elBad = null;
    Object.keys(els).forEach(function(k){
      var a = lt.el[k] || 0, b = rt.el[k] || 0;
      if(a !== b && !elBad) elBad = { el:k, left:a, right:b };
    });
    if(elBad){
      problems.push({ code:'E01', actual:{ 元素:elBad.el, 左:elBad.left, 右:elBad.right },
        expected:{ 左:elBad.left, 右:elBad.left },
        message:'元素 ' + elBad.el + ' 不守恒：左侧 ' + elBad.left + ' 个，右侧 ' + elBad.right + ' 个。' });
    }

    /* E02 电荷不守恒 */
    if(lt.charge !== rt.charge){
      problems.push({ code:'E02', actual:{ 左电荷:lt.charge, 右电荷:rt.charge },
        expected:{ 左电荷:lt.charge, 右电荷:lt.charge },
        message:'电荷不守恒：左侧 ' + fmtCharge(lt.charge) + '，右侧 ' + fmtCharge(rt.charge) + '。' });
    }

    var ansParsed = splitArrow(normalize(item.answer));
    var AL = ansParsed ? parseSide(ansParsed.left) : null;
    var AR = ansParsed ? parseSide(ansParsed.right) : null;
    var ansNorm = normalize(item.answer);
    var studentNorm = norm;

    /* E04 拆分错误（离子方程式：该拆的没拆） */
    if(item.ion){
      var ansIons = collectIons(AL, AR);
      var stuBodies = L.concat(R).map(function(t){ return t.body; });
      var unsplit = ansIons.filter(function(ion){
        return !stuBodies.some(function(b){ return b.indexOf(ion.name) >= 0; });
      });
      if(unsplit.length){
        problems.push({ code:'E04', actual:{ 未拆:'无' }, expected:{ 应拆:unsplit.map(function(u){ return u.name; }).join('、') },
          message:'应拆成离子的物质没有拆开：' + unsplit.map(function(u){ return u.name; }).join('、') + '。' });
      }
      /* E05 旁观离子 */
      var spec = {};
      ansIons.forEach(function(i){ spec[i.name] = 1; });
      var extra = [];
      L.concat(R).forEach(function(t){
        var n = t.body.replace(/\((s|l|g|aq|浓)\)$/g, '').replace(/[↓↑]$/g, '').replace(/\^?\d*[+-]$/, '');
        var isSpectator = /^(Na|K|NO3|Cl|SO4|NH4|Ba|Li|Rb|Cs|ClO4|CH3COO)$/.test(n);
        if(isSpectator && !spec[n]) extra.push(n + '（' + t.coef + ' 份）');
      });
      if(extra.length){
        problems.push({ code:'E05', actual:{ 多了:extra.join('、') }, expected:{ 多了:'无' },
          message:'离子方程式中出现了未参与反应（旁观）的离子：' + extra.join('、') + '。' });
      }
    }

    /* 聚合物：单体数的 n 不能省 */
    if(/^n[A-Z]/.test(ansNorm) && !/^n[A-Z]/.test(norm)){
      problems.push({ code:'E01', actual:{ 单体系数:'1' }, expected:{ 单体系数:'n' },
        message:'聚合反应左侧单体的系数 n 不能省略（你写 1 个单体）。' });
    }

    /* E03 系数非最简 */
    var coefs = L.concat(R).map(function(t){ return Math.abs(t.coef); }).filter(function(c){ return c > 0; });
    if(coefs.length){
      var g = coefs.reduce(function(a, b){ return gcd(a, b); }, coefs[0]);
      if(g > 1){
        problems.push({ code:'E03', actual:{ 公约数:g }, expected:{ 公约数:1 },
          message:'系数还有公约数 ' + g + '，应约成最简整数比。' });
      }
    }

    /* E06 相态符号 */
    if(ansNorm.indexOf('(aq)') >= 0 || ansNorm.indexOf('↓') >= 0 || ansNorm.indexOf('↑') >= 0){
      var need = [];
      if(ansNorm.indexOf('↓') >= 0 && studentNorm.indexOf('↓') < 0) need.push('↓');
      if(ansNorm.indexOf('↑') >= 0 && studentNorm.indexOf('↑') < 0) need.push('↑');
      if(ansNorm.indexOf('(aq)') >= 0 && studentNorm.indexOf('(aq)') < 0) need.push('(aq)');
      if(ansNorm.indexOf('(s)') >= 0 && studentNorm.indexOf('(s)') < 0) need.push('(s)');
      if(need.length){
        problems.push({ code:'E06', actual:{ 缺少:need.join(' ') }, expected:{ 需要:need.join(' ') },
          message:'相态符号缺失：' + need.join('、') + '。' });
      }
    }

    /* E08 可逆号 */
    if(ansNorm.indexOf('⇌') >= 0 && parsed.arrow === '='){
      problems.push({ code:'E08', actual:{ 箭头:'=' }, expected:{ 箭头:'⇌' },
        message:'该反应是可逆的，应使用可逆号 ⇌，不能写 =。' });
    }

    /* E10 电荷数值写错（同一物质但电荷不同） */
    if(item.ion && ansParsed){
      var ansSpecies = (AL || []).concat(AR || []).map(function(t){ return t.body; });
      L.concat(R).forEach(function(t){
        var base = t.body.replace(/\^\d*[+-]$/, '').replace(/[↓↑]|\((s|l|g|aq)\)/g, '');
        var same = ansSpecies.filter(function(b){ return b.replace(/\^\d*[+-]$/, '').replace(/[↓↑]|\((s|l|g|aq)\)/g, '') === base; })[0];
        if(same && same !== t.body){
          var c1 = (t.body.match(/\^(\d*)([+-])/) || [])[0] || '';
          var c2 = (same.match(/\^(\d*)([+-])/) || [])[0] || '';
          if(c1 !== c2 && !problems.some(function(p){ return p.code === 'E02'; })){
            problems.push({ code:'E10', actual:{ 电荷:c1 }, expected:{ 电荷:c2 },
              message:base + ' 的电荷写错：你写 ' + c1 + '，应为 ' + c2 + '。' });
          }
        }
      });
    }

    /* E09 物质错误（两侧物种集合差异过大） */
    if(ansParsed && !problems.some(function(p){ return p.code === 'E01' || p.code === 'E02'; })){
      var stuSet = L.concat(R).map(function(t){ return t.body.replace(/[↓↑]|\((s|l|g|aq)\)/g, ''); }).sort().join('|');
      var ansSet = (AL || []).concat(AR || []).map(function(t){ return t.body.replace(/[↓↑]|\((s|l|g|aq)\)/g, ''); }).sort().join('|');
      if(stuSet !== ansSet && !problems.length){
        problems.push({ code:'E09', actual:{ 你写的:stuSet }, expected:{ 应为:ansSet },
          message:'反应物或生成物与标准答案不一致。' });
      }
    }

    /* 排序：优先级（B1'），最多保留 3 条，超出折叠 */
    problems.sort(function(a, b){
      var pa = CV.codeInfo(a.code), pb = CV.codeInfo(b.code);
      return (pa ? pa.priority : 99) - (pb ? pb.priority : 99);
    });
    if(problems.length){
      out.code = problems[0].code;
      out.actual = problems[0].actual;
      out.expected = problems[0].expected;
      out.message = problems[0].message;
      out.others = problems.slice(1, 3);
      out.more = Math.max(0, problems.length - 3);
    } else {
      out.ok = true;
      out.message = '两侧元素守恒（' + Object.keys(els).length + ' 种元素）、电荷 ' + fmtCharge(lt.charge) + '，且' +
        (item.ion ? '离子已按规则拆分、无旁观离子。' : '系数为最简整数比。');
    }
    if(item.ion){
      out.dims = {
        split: !problems.some(function(p){ return p.code === 'E04'; }),
        charge: !problems.some(function(p){ return p.code === 'E02' || p.code === 'E10'; }),
        spectator: !problems.some(function(p){ return p.code === 'E05'; }),
        atoms: !problems.some(function(p){ return p.code === 'E01' || p.code === 'E09'; })
      };
    }
    var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    out.ms = t1 - t0;
    return out;
  }

  function collectIons(AL, AR){
    var out = [];
    (AL || []).concat(AR || []).forEach(function(t){
      var body = t.body.replace(/\((s|l|g|aq|浓)\)$/g, '').replace(/[↓↑]$/g, '');
      var m = body.match(/^([A-Z][a-z]?)/);
      if(body.match(/\^?\d*[+-]$/) && m) out.push({ name:body.replace(/\^?\d*[+-]$/, '') });
    });
    return out;
  }
  function normalizeName(n){ return n; }
  function fmtCharge(c){ return (c > 0 ? '+' : '') + c; }

  CV.SymbolJudge = { normalize:normalize, judge:judge, parseSpecies:parseSpecies, totals:totals };
})();
