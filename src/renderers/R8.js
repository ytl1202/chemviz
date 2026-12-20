/* ============================================================
   R8 · 方程式渲染器（轮次六）
   输入：reaction 配置对象；输出：分类表 + 方程式条 + 微观场景 + 高亮
   完全按 reaction 数据驱动，不为单条反应写分支。
   微观场景复用 R1 渲染器的分子构建（R1.prototype.build）。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var U = CV.util, UI = CV.ui;

  function R8(host){
    this.host = host;
    this.group = new THREE.Group();
    this.hlGroup = new THREE.Group();
    this.mode = '3d';
    this.state = { ri:0, step:0, token:null };
    this._steps = [];
    this._cards = [];
    this._layer = null;
    this._r1 = null;
    this._sceneMeta = {};
  }

  R8.prototype.id = 'R8';
  R8.prototype.label = '方程式渲染器';

  R8.prototype.mount = function(cfg){
    this.cfg = cfg;
    this.reactions = cfg.reactions || CV.polyReactions || [];
    this.stage = this.host.stage;
    this.host.scene.add(this.group);
    this.host.scene.add(this.hlGroup);

    /* 复用 R1 的分子渲染器：只借用 build/clearGroup，UI 与拾取不启用 */
    this._r1 = new CV.renderers.R1({
      stage:this.stage,
      scene:this.host.scene,
      onFrame:function(){},
      ctrl:document.createElement('div'),
      data:document.createElement('div')
    });
    this.host.scene.add(this._r1.group);

    this._buildLayer();
    this._buildUI();
    this._selectReaction(0, true);
    CV.Engine.setView('iso', 0.01);
    var self = this;
    this.host.onFrame(function(dt){ self._tick(dt); });
  };

  /* ---------------- 顶部 2D 图层：分类表 + 方程式条 ---------------- */
  R8.prototype._buildLayer = function(){
    var old = document.getElementById('r8Layer');
    if(old && old.parentNode) old.parentNode.removeChild(old);
    var layer = document.createElement('div');
    layer.id = 'r8Layer';
    layer.className = 'r8-layer';
    layer.innerHTML =
      '<div class="r8-top">' +
        '<div class="r8-cat">' +
          '<div class="r8-cat-h"><b>长链形成方法分类</b>' +
            '<button type="button" class="r8-collapse">收起</button></div>' +
          '<div class="r8-cat-rows"></div>' +
          '<ul class="r8-tips"></ul>' +
        '</div>' +
        '<div class="r8-eqbar">' +
          '<div class="r8-eq-head"><span class="r8-cat-tag"></span>' +
            '<span class="r8-ext"></span><span class="r8-title"></span></div>' +
          '<div class="r8-equation"></div>' +
          '<div class="r8-groups"></div>' +
          '<div class="r8-scene-note"></div>' +
          '<div class="r8-step-text"></div>' +
        '</div>' +
      '</div>';
    this.stage.appendChild(layer);
    this._layer = layer;

    var rows = layer.querySelector('.r8-cat-rows');
    var self = this;
    this.reactions.forEach(function(rx, i){
      var row = document.createElement('button');
      row.type = 'button';
      row.className = 'r8-cat-row';
      row.dataset.ri = String(i);
      row.dataset.id = rx.id;
      row.dataset.mech = rx.mechanism;
      row.dataset.by = rx.byproduct;
      row.dataset.ext = rx.extension ? '1' : '0';
      row.innerHTML =
        '<span class="c-cat">' + rx.category + '</span>' +
        '<span class="c-rep">' + rx.code + ' ' + rx.title + '</span>' +
        '<span class="c-mono">' + (rx.monomerFeature || '—') + '</span>' +
        '<span class="c-by">' + (rx.byproduct === '无' ? '无小分子' : '副产 ' + rx.byproduct) + '</span>' +
        '<span class="c-mech">' + rx.mechanism + '</span>' +
        '<span class="c-ext">' + (rx.extension ? '拓展（教材不作要求）' : '教材正文') + '</span>';
      row.addEventListener('click', function(){ self._selectReaction(i); });
      rows.appendChild(row);
    });

    var tips = layer.querySelector('.r8-tips');
    (CV.polyTips || []).forEach(function(t){
      var li = document.createElement('li');
      li.textContent = t;
      tips.appendChild(li);
    });

    /* 天然大分子的缩聚：只给跳转入口，不重复新增动画 */
    if(CV.polyNatural && CV.polyNatural.length){
      var nat = document.createElement('div');
      nat.className = 'r8-natural';
      var cap = document.createElement('span');
      cap.textContent = '天然大分子的缩聚：';
      nat.appendChild(cap);
      CV.polyNatural.forEach(function(n){
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'r8-nat-btn'; b.textContent = n.label;
        b.addEventListener('click', function(){ CV.App.loadModule(n.id); });
        nat.appendChild(b);
      });
      layer.querySelector('.r8-cat').appendChild(nat);
    }

    layer.querySelector('.r8-collapse').addEventListener('click', function(){
      var top = layer.querySelector('.r8-top');
      top.classList.toggle('collapsed');
      this.textContent = top.classList.contains('collapsed') ? '展开' : '收起';
    });
  };

  /* ---------------- 侧栏：反应选择区 + 步骤 ---------------- */
  R8.prototype._buildUI = function(){
    var self = this, ctrl = this.host.ctrl;
    ctrl.innerHTML = '';

    var c0 = UI.card('长链反应库（6 条）');
    var search = document.createElement('input');
    search.type = 'search';
    search.className = 'r8-search';
    search.placeholder = '按名称 / 化学式搜索';
    c0.appendChild(search);
    var list = document.createElement('div');
    list.className = 'r8-list';
    c0.appendChild(list);
    ctrl.appendChild(c0);
    this._list = list;

    this._cards = [];
    this.reactions.forEach(function(rx, i){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'r8-card';
      b.dataset.id = rx.id;
      b.dataset.ext = rx.extension ? '1' : '0';
      b.innerHTML =
        '<span class="rc-code">' + rx.code + '</span>' +
        '<span class="rc-title">' + rx.title + '</span>' +
        '<span class="rc-cat">' + rx.category + '</span>' +
        (rx.extension ? '<span class="rc-ext">拓展</span>' : '');
      b.addEventListener('click', function(){ self._selectReaction(i); });
      list.appendChild(b);
      self._cards.push({ el:b, rx:rx });
    });

    var c1 = UI.card('步骤（时间轴关键帧）');
    var steps = document.createElement('div');
    steps.className = 'r8-steps';
    c1.appendChild(steps);
    ctrl.appendChild(c1);
    this._stepList = steps;

    var filter = function(){
      var q = (search.value || '').trim().toLowerCase();
      self._cards.forEach(function(rec){
        var hay = (rec.rx.code + ' ' + rec.rx.title + ' ' + rec.rx.category + ' ' +
          rec.rx.equation.lhs.map(function(t){ return t.formula; }).join(' ') + ' ' +
          rec.rx.equation.rhs.map(function(t){ return t.formula; }).join(' ')).toLowerCase();
        rec.el.style.display = (!q || hay.indexOf(q) >= 0) ? '' : 'none';
      });
    };
    search.addEventListener('input', filter);
  };

  /* ---------------- 数据面板与练习 ---------------- */
  R8.prototype._renderData = function(){
    var self = this, data = this.host.data;
    var rx = this.reactions[this.state.ri];
    data.innerHTML = '';

    var c0 = UI.card('反应信息');
    c0.appendChild(UI.kvBox([
      { k:'类别', v:rx.category + (rx.extension ? '（拓展，教材不作要求）' : '（教材正文）'), cls:rx.extension ? 'warn' : 'hl' },
      { k:'机理', v:rx.mechanism + '聚合' },
      { k:'单体', v:rx.facts.monomer },
      { k:'链节连接', v:rx.facts.linkage },
      { k:'小分子副产物', v:rx.facts.byproduct, cls:rx.facts.byproduct === '无' ? 'hl' : 'warn' }
    ]));
    if(rx.facts.note) c0.appendChild(UI.note(rx.facts.note));
    data.appendChild(c0);

    var c1 = UI.card('练习模式（答案默认隐藏）');
    var q1 = rx.exercise.byproduct;
    var q2 = rx.exercise.complete;
    var q3 = rx.exercise.category;

    c1.appendChild(this._choiceQuestion('题一 · 有没有小分子副产物', q1.q, q1.options, q1.answer,
      function(chosen, answer){ return { ok:chosen === answer, code:'E09',
        actual:{ 副产物判断:chosen }, expected:{ 副产物判断:answer },
        message:'判断错误：该反应的副产物情况是“' + answer + '”。' }; }));
    c1.appendChild(this._inputQuestion('题二 · 补全副产物或系数', q2.q, q2.answer));
    c1.appendChild(this._choiceQuestion('题三 · 属于哪一类', q3.q, q3.options, q3.answer,
      function(chosen, answer){ return { ok:chosen === answer, code:'E09',
        actual:{ 类别:chosen }, expected:{ 类别:answer },
        message:'类别错误：该反应属于“' + answer + '”。' }; }));
    data.appendChild(c1);
  };

  R8.prototype._choiceQuestion = function(title, q, options, answer, judge){
    var box = document.createElement('div');
    box.className = 'r8-q';
    var h = document.createElement('div');
    h.className = 'r8-q-h'; h.textContent = title;
    box.appendChild(h);
    var p = document.createElement('div');
    p.className = 'r8-q-text'; p.textContent = q;
    box.appendChild(p);
    var opts = document.createElement('div');
    opts.className = 'r8-q-opts';
    var fb = document.createElement('div');
    fb.className = 'r8-q-fb';
    options.forEach(function(o){
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'r8-opt'; b.dataset.opt = o; b.textContent = o;
      b.addEventListener('click', function(){
        var r = judge(o, answer);
        if(r.ok) fb.textContent = '正确：' + (CV.teacher && CV.teacher.hideAnswers ? '（课堂模式下暂不显示解析）' : '选对了。');
        else fb.textContent = '错误：' + r.message + '（' + r.code + '）';
      });
      opts.appendChild(b);
    });
    box.appendChild(opts);
    box.appendChild(fb);
    return box;
  };

  R8.prototype._inputQuestion = function(title, q, answer){
    var self = this;
    var box = document.createElement('div');
    box.className = 'r8-q';
    var h = document.createElement('div');
    h.className = 'r8-q-h'; h.textContent = title;
    box.appendChild(h);
    var p = document.createElement('div');
    p.className = 'r8-q-text'; p.textContent = q;
    box.appendChild(p);
    var input = document.createElement('input');
    input.type = 'text'; input.className = 'r8-input';
    input.placeholder = '输入系数或副产物（如 2n-1）';
    box.appendChild(input);
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn sm r8-check'; btn.textContent = '提交';
    box.appendChild(btn);
    var fb = document.createElement('div');
    fb.className = 'r8-q-fb';
    box.appendChild(fb);
    var run = function(){
      var r = CV.r8JudgeComplete(input.value, answer);
      if(r.ok) fb.textContent = '正确：' + r.message;
      else fb.textContent = '错误（' + r.code + '）：' + r.message + '；你写 ' + r.actual['系数'] + '，应为 ' + r.expected['系数'];
    };
    btn.addEventListener('click', run);
    input.addEventListener('keydown', function(e){ if(e.key === 'Enter') run(); });
    return box;
  };

  /* ---------------- 切反应 / 切步骤 ---------------- */
  R8.prototype._selectReaction = function(idx, initial){
    if(!this.reactions.length) return;
    idx = Math.max(0, Math.min(this.reactions.length - 1, idx));
    this.state.ri = idx;
    this.state.step = 0;
    this.state.token = null;
    var rx = this.reactions[idx];
    this._steps = rx.steps || [];

    /* 分类表选中态 */
    Array.prototype.forEach.call(this._layer.querySelectorAll('.r8-cat-row'), function(row){
      row.classList.toggle('on', parseInt(row.dataset.ri, 10) === idx);
    });
    this._cards.forEach(function(rec, i){ rec.el.classList.toggle('on', i === idx); });

    /* 方程式条 */
    this._renderEquation();
    this._renderStepList();
    this._renderData();
    this._markGroups();

    /* 时间轴（全站唯一控件）：注册本反应的关键帧 */
    var steps = this._steps;
    if(CV.Timeline && steps.length){
      var dur = Math.min(12, Math.max(3, steps.length * 3));
      CV.Timeline.register(this.cfg.id, {
        duration: dur, loop: true,
        keyframes: steps.map(function(s, i){ return { p: i / Math.max(1, steps.length - 1), name: s.text.slice(0, 14) }; })
      });
      CV.labTimelineId = this.cfg.id;
      if(CV.Timeline.curId === this.cfg.id || initial) CV.Timeline.attach(this.cfg.id);
    }
    this._setStep(0, true);
  };

  R8.prototype._renderEquation = function(){
    var rx = this.reactions[this.state.ri];
    var eq = rx.equation;
    var self = this;
    var layer = this._layer;
    layer.querySelector('.r8-cat-tag').textContent = rx.category + (rx.extension ? ' · 拓展' : '');
    layer.querySelector('.r8-cat-tag').classList.toggle('ext', !!rx.extension);
    layer.querySelector('.r8-ext').textContent = rx.extension ? '拓展（教材不作要求）' : '';
    layer.querySelector('.r8-title').textContent = rx.code + ' ' + rx.title;

    var term = function(t){
      var coef = (t.coef && t.coef !== '1') ? '<span class="r8-coef">' + t.coef + '</span> ' : '';
      return '<span class="r8-term">' + coef + '<span class="r8-formula">' + t.formula + '</span></span>';
    };
    var conds = (eq.conditions || []).join('、');
    var html =
      '<div class="r8-eq-line">' +
        '<span class="r8-side">' + eq.lhs.map(term).join('<span class="r8-plus">+</span>') + '</span>' +
        '<span class="r8-arrowbox">' +
          (conds ? '<span class="r8-cond">' + conds + '</span>' : '') +
          '<span class="r8-arrow">' + eq.arrow + '</span></span>' +
        '<span class="r8-side">' + eq.rhs.map(term).join('<span class="r8-plus">+</span>') + '</span>' +
      '</div>';
    var box = layer.querySelector('.r8-equation');
    box.innerHTML = html;

    var groups = layer.querySelector('.r8-groups');
    groups.innerHTML = '';
    Object.keys(rx.highlightMap || {}).forEach(function(tok){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'r8-group';
      b.dataset.token = tok;
      b.textContent = tok;
      b.addEventListener('click', function(){ self.focusToken(tok); });
      groups.appendChild(b);
    });
  };

  R8.prototype._renderStepList = function(){
    var self = this;
    var el = this._stepList;
    el.innerHTML = '';
    this._steps.forEach(function(s, i){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'r8-step-item';
      b.dataset.step = String(i);
      b.innerHTML = '<span class="si-no">' + ['①','②','③','④'][i] + '</span><span>' + s.text + '</span>';
      b.addEventListener('click', function(){
        var n = self._steps.length;
        /* 点开某一步：从这一步的起点开始播放（之前是 jump -> 自动暂停，所以看起来“停住不动”） */
        var startP = n <= 1 ? 0 : (i === 0 ? 0 : (i - 0.5) / (n - 1));
        if(CV.Timeline && CV.Timeline.curId === self.cfg.id){
          CV.Timeline.seek(startP);
          CV.Timeline.play();
        }
        self._setStep(i);
      });
      el.appendChild(b);
    });
  };

  R8.prototype.setStep = function(i){
    this._setStep(i);
  };

  R8.prototype._setStep = function(i, force){
    var steps = this._steps;
    if(!steps.length) return;
    i = Math.max(0, Math.min(steps.length - 1, i));
    if(!force && i === this.state.step && this._lastSceneKey === (steps[i].text || '')) return;
    this.state.step = i;
    this.state.token = null;
    var step = steps[i];
    Array.prototype.forEach.call(this._layer.querySelectorAll('.r8-step-text'), function(){});
    var stEl = this._layer.querySelector('.r8-step-text');
    if(stEl){
      stEl.innerHTML = '<span class="r8-step-no">' + ['①','②','③','④'][i] + '</span> ' + step.text;
    }
    Array.prototype.forEach.call(this._stepList.querySelectorAll('.r8-step-item'), function(b, k){
      b.classList.toggle('on', k === i);
    });
    this._markGroups();
    this._renderScene();
    this._lastSceneKey = (steps[i].text || '');
  };

  R8.prototype._markGroups = function(){
    var rx = this.reactions[this.state.ri];
    var step = this._steps[this.state.step] || { highlight:[] };
    var active = step.highlight || [];
    Array.prototype.forEach.call(this._layer.querySelectorAll('.r8-group'), function(b){
      var tok = b.dataset.token;
      var on = active.indexOf(tok) >= 0 || this.state.token === tok;
      b.classList.toggle('active', on);
      b.classList.toggle('picked', this.state.token === tok);
    }, this);
  };

  /* ---------------- 3D 微观场景（复用 R1 构建） ---------------- */
  R8.prototype._layoutParts = function(items){
    var atoms = [], bonds = [], parts = [];
    var cursor = 0, gap = 1.0;
    var prevPart = null;
    items.forEach(function(it){
      var g = CV.geometryLib[it.geometryId];
      if(!g || !g.atoms) return;
      var minX = Infinity, maxX = -Infinity;
      g.atoms.forEach(function(a){ minX = Math.min(minX, a.pos[0]); maxX = Math.max(maxX, a.pos[0]); });
      var connected = prevPart && it.role === 'product' && prevPart.role === 'product';
      var gapUse = connected ? 0.8 : gap;
      var offsetX = (atoms.length ? cursor + gapUse : 0) - minX;
      var base = atoms.length;
      g.atoms.forEach(function(a){
        atoms.push({ el:a.el, pos:[a.pos[0] + offsetX, a.pos[1], a.pos[2]] });
      });
      (g.bonds || []).forEach(function(b){
        bonds.push({ a:base + b.a, b:base + b.b, order:b.order || 1,
          piNormal:b.piNormal, piNormal2:b.piNormal2, aromatic:b.aromatic });
      });
      var part = { role:it.role, index:it.index || 0, unit:it.unit, base:base,
        count:g.atoms.length, x0:offsetX + minX, x1:offsetX + maxX, geometryId:it.geometryId,
        openEnds:g.openEnds || null };
      if(connected && prevPart.openEnds && g.openEnds){
        bonds.push({ a: prevPart.base + prevPart.openEnds[1], b: base + g.openEnds[0] });
      }
      parts.push(part);
      prevPart = part;
      cursor = offsetX + maxX;
    });
    return { atoms:atoms, bonds:bonds, parts:parts };
  };

  R8.prototype._renderScene = function(){
    var self = this;
    var rx = this.reactions[this.state.ri];
    var step = this._steps[this.state.step] || { scene:{ phase:'reactants' }, highlight:[] };
    var sc = step.scene || { phase:'reactants' };
    var items = [];
    if(sc.phase === 'reactants'){
      (rx.species.reactants || []).forEach(function(r, i){
        items.push({ role:'reactant', index:i, geometryId:r.geometryId });
      });
    } else {
      var units = Math.max(1, sc.units || 1);
      for(var u = 0; u < units; u++){
        items.push({ role:'product', index:0, unit:u, geometryId:rx.species.product.geometryId });
      }
      if(sc.byproduct && rx.species.byproduct){
        items.push({ role:'byproduct', index:0, geometryId:rx.species.byproduct.geometryId });
      }
    }
    var comp = this._layoutParts(items);

    /* 清除旧的场景与高亮 */
    this._clearHighlight();
    this._hlMats = [];
    var tokens = (step.highlight || []).slice();
    if(this.state.token && tokens.indexOf(this.state.token) < 0) tokens.push(this.state.token);
    var sites = [], mapped = [];
    tokens.forEach(function(tok){
      var maps = (rx.highlightMap || {})[tok];
      if(!maps) return;
      maps.forEach(function(mp){
        var part = comp.parts.filter(function(p){
          return p.role === mp.part && (mp.index === undefined || p.index === mp.index);
        })[0];
        if(!part) return;
        var idxs = (mp.atoms || []).map(function(ai){ return part.base + ai; });
        idxs.forEach(function(ci, k){
          sites.push({ i:ci, label: k === 0 ? (mp.label || tok) : null, color:'#ffd166' });
        });
        mapped.push({ token:tok, atoms:idxs, pair:(idxs.length >= 2 ? [idxs[0], idxs[1]] : null) });
      });
    });

    var molecule = {
      key: 'r8-' + rx.id + '-' + step.id + '-' + (sc.phase || '') + '-' + (sc.units || 0),
      name: rx.title, formula: '', atoms:comp.atoms, bonds:comp.bonds, sites:sites
    };

    var r1 = this._r1;
    r1.cfg = { molecules:[molecule] };
    r1.state.mol = 0;
    r1.state.token = null;
    r1.state.symbols = (sc.phase !== 'chain');
    r1.state.hyb = false;
    r1.state.style = 'ball';
    r1.state.angle = null;
    r1.build();
    /* 把场景整体下移，避让置顶的分类表与方程式条 */
    r1.group.position.set(0, -(r1._r || 2) * 0.42, 0);
    this._applyAnim(0);

    /* 断键/成键高亮：同一颜色叠加圆柱（与基团环同色） */
    mapped.forEach(function(mp){
      if(!mp.pair) return;
      var bond = comp.bonds.filter(function(b){
        return (b.a === mp.pair[0] && b.b === mp.pair[1]) || (b.a === mp.pair[1] && b.b === mp.pair[0]);
      })[0];
      if(!bond) return;
      var p1 = comp.atoms[mp.pair[0]].pos, p2 = comp.atoms[mp.pair[1]].pos;
      var v1 = new THREE.Vector3(p1[0], p1[1], p1[2]), v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
      var dir = v2.clone().sub(v1), len = dir.length();
      if(!len) return;
      var cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, len, 14, 1, false),
        new THREE.MeshStandardMaterial({ color:0xffd166, emissive:0x5a4a00, transparent:true, opacity:0.82, roughness:0.4 })
      );
      cyl.position.copy(v1.clone().add(v2).multiplyScalar(0.5));
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir.normalize());
      self._r1.group.add(cyl);
      (self._hlMats = self._hlMats || []).push(cyl.material);
    });

    /* “……”标记（链延伸） */
    var ellipsisAt = null;
    if(sc.ellipsis){
      var prodParts = comp.parts.filter(function(p){ return p.role === 'product'; });
      if(prodParts.length){
        var last = prodParts[prodParts.length - 1];
        ellipsisAt = [last.x1 + 0.55, 0.35, 0];
        var tag = document.createElement('div');
        tag.className = 'r8-ellipsis';
        tag.textContent = '……';
        var obj = new CSS2DObject(tag);
        obj.position.set(ellipsisAt[0], ellipsisAt[1], ellipsisAt[2]);
        this._r1.group.add(obj);
      }
    }

    /* DOM 场景说明：学生一眼看出当前阶段 */
    var note = this._layer.querySelector('.r8-scene-note');
    if(sc.phase === 'reactants'){
      note.textContent = '微观场景：反应物 ' + (rx.species.reactants || []).map(function(r){ return r.label; }).join(' + ');
    } else {
      note.textContent = '微观场景：产物链节 ×' + (sc.units || 1) +
        (sc.ellipsis ? ' ＋ ……' : '') +
        (sc.byproduct && rx.species.byproduct ? ' ＋ ' + rx.species.byproduct.label : '');
    }

    this._sceneMeta = {
      reactionId: rx.id, step: this.state.step, units: sc.units || 0,
      ellipsis: !!sc.ellipsis, byproduct: !!sc.byproduct,
      tokens: tokens, mapped: mapped, atomCount: comp.atoms.length, snap: comp.atoms.length
    };
  };

  R8.prototype._clearHighlight = function(){
    if(!this.hlGroup) return;
    this.hlGroup.children.slice().forEach(function(o){ CV.Engine.disposeGroup(o); });
  };

  /* ---------------- 反向联动：点击基团 → 定位场景 ---------------- */
  R8.prototype.focusToken = function(tok){
    this.state.token = tok;
    this._markGroups();
    this._renderScene();
    var map = this._sceneMeta.mapped.filter(function(m){ return m.token === tok; })[0];
    if(map) U.toast('已定位：' + tok + '（场景中 ' + map.atoms.length + ' 个原子高亮）');
    else U.toast('已选中：' + tok);
  };

  /* ---------------- 时间轴驱动 ---------------- */
  R8.prototype._localU = function(){
    var n = this._steps.length;
    if(!n) return 0;
    var p = (CV.Timeline && CV.Timeline.curId === this.cfg.id) ? (CV.Timeline.p || 0) : 0;
    p = Math.min(1, Math.max(0, p));
    var i = this.state.step;
    if(n <= 1) return p;
    var lo = i === 0 ? 0 : (i - 0.5) / (n - 1);
    var hi = i === n - 1 ? 1 : (i + 0.5) / (n - 1);
    return Math.max(0, Math.min(1, (p - lo) / Math.max(hi - lo, 1e-6)));
  };

  R8.prototype._applyAnim = function(dt){
    var r1 = this._r1;
    if(!r1) return;
    var u = this._localU();
    var baseY = -(r1._r || 2) * 0.42;
    var step = this._steps[this.state.step] || { scene:{} };
    var sc = step.scene || {};
    /* 链延伸：新链节从右侧滑入；每一步都有一个轻微推进的动画 */
    var slide = (sc.phase === 'chain' && (sc.units || 0) >= 3) ? (1 - u) * 0.9 : 0;
    r1.group.position.x = slide;
    r1.group.position.y = baseY - (1 - u) * 0.16;
    r1.group.rotation.y = (u - 0.5) * 0.55;
    r1.group.scale.setScalar(0.94 + 0.06 * u);
    if(dt > 0){
      try{ r1.tick(dt); }catch(e){}
    }
    /* 断/成键圆柱呼吸高亮（随进度，不随墙钟；暂停即冻结） */
    if(this._hlMats && this._hlMats.length){
      var op = 0.55 + 0.32 * (0.5 + 0.5 * Math.sin(u * Math.PI * 6));
      this._hlMats.forEach(function(m){ m.opacity = op; });
    }
  };

  R8.prototype._tick = function(dt){
    if(!CV.Timeline || CV.Timeline.curId !== this.cfg.id) return;
    var n = this._steps.length;
    if(!n) return;
    var p = Math.min(1, Math.max(0, CV.Timeline.p || 0));
    var idx = Math.min(n - 1, Math.round(p * (n - 1)));
    if(idx !== this.state.step) this._setStep(idx);
    this._applyAnim(dt);
  };

  R8.prototype.setView = function(name){ CV.Engine.setView(name); };
  R8.prototype.applyHash = function(key){
    var i = this.reactions.map(function(r){ return r.id; }).indexOf(key);
    if(i < 0) i = this.reactions.map(function(r){ return r.code; }).indexOf(key);
    if(i >= 0){ this._selectReaction(i); return true; }
    return false;
  };
  R8.prototype.focusAt = function(focus){ U.toast('该步骤对应的视角已在图中标出'); };
  R8.prototype.resize = function(){};
  R8.prototype.projection = function(){ return null; };

  R8.prototype.dispose = function(){
    this._clearHighlight();
    if(this._r1){ try{ this._r1.dispose(); }catch(e){} this._r1 = null; }
    if(this.hlGroup) CV.Engine.disposeGroup(this.hlGroup);
    CV.Engine.disposeGroup(this.group);
    var layer = document.getElementById('r8Layer');
    if(layer && layer.parentNode) layer.parentNode.removeChild(layer);
    this._layer = null;
  };

  /* ============================================================
     练习判分：补全副产物/系数（复用五-B 码表）
     ============================================================ */
  CV.r8JudgeComplete = function(input, expected){
    function norm(s){
      s = String(s == null ? '' : s);
      s = s.replace(/[０-９Ａ-Ｚａ-ｚ]/g, function(ch){ return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); });
      s = s.replace(/[－−–—]/g, '-').replace(/（/g, '(').replace(/）/g, ')');
      var sub = { '₀':'0','₁':'1','₂':'2','₃':'3','₄':'4','₅':'5','₆':'6','₇':'7','₈':'8','₉':'9' };
      s = s.replace(/[₀-₉]/g, function(ch){ return sub[ch] || ch; });
      s = s.replace(/\s+/g, '').toLowerCase();
      if(s.length > 2 && s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') s = s.slice(1, -1);
      return s;
    }
    var a = norm(input), b = norm(expected);
    if(a === b){
      return { ok:true, code:null, actual:{ 系数:String(input || '') }, expected:{ 系数:String(expected) },
        message:'填对了，系数为 ' + expected + '。' };
    }
    var code = 'E01';
    /* 若输入是正确答案的整数倍，属于系数非最简 → E03 */
    if(/^-?\d+$/.test(a) && /^-?\d+$/.test(b) && parseInt(a, 10) !== 0 &&
       parseInt(a, 10) % parseInt(b, 10) === 0){
      code = 'E03';
    }
    var info = CV.codeInfo ? CV.codeInfo(code) : { name:code };
    return { ok:false, code:code,
      actual:{ 系数:String(input || '') }, expected:{ 系数:String(expected) },
      message:info.name + '：系数写成 ' + (input || '空') + '，应为 ' + expected };
  };

  CV.renderers = CV.renderers || {};
  CV.renderers.R8 = R8;
})();