/* ============================================================
   R5 · 电化学渲染器
   Zn—Cu 原电池：导线上的电子流、溶液中离子迁移、盐桥双向迁移，
   电极反应式随电子流经的位置同步高亮。
   ============================================================ */
(function(){

  /* 圆角矩形（模块级工具，避免在回调里丢 this） */
  function rr(g, x, y, w, h, r){
    if(w < 0){ x += w; w = -w; }
    if(h < 0){ y += h; h = -h; }
    r = Math.min(r, Math.max(w, 0) / 2, Math.max(h, 0) / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  var CV = window.CV = window.CV || {};
  var U = CV.util, UI = CV.ui;

  function R5(host){
    this.host = host;
    this.group = new THREE.Group();
    this.state = { cell:0, playing:true, phase:0, hi:-1 };
    this.mode = '3d';
    this._meshes = [];
  }

  R5.prototype.id = 'R5';
  R5.prototype.label = '电化学渲染器';

  R5.prototype.mount = function(cfg){
    if(cfg.mode === 'corrosion'){ this.cfg = cfg; this.buildCorrosion3D(cfg); var s0 = this; this.host.onFrame(function(dt){ s0.frameCorrosion3D(dt); }); this.updateData(); return; }
    this.cfg = cfg;
    this.stage = this.host.stage;
    this.host.scene.add(this.group);
    var keys = cfg.cells.map(function(c){ return c.key; });
    this.state.cell = Math.max(0, keys.indexOf(cfg.defaultCell || keys[0]));
    var self = this;
    this.host.onFrame(function(dt){ self.frame(dt); });
    this.buildGalvanicUI();
    this.build();
    this.updateData();
    CV.Engine.setView('iso', 0.01);
  };

  R5.prototype.cell = function(){ return this.cfg.cells[this.state.cell]; };

  R5.prototype.clear = function(){
    var self = this;
    this._meshes.forEach(function(o){ CV.Engine.disposeGroup(o); });
    this._meshes = [];
    if(this.group){
      this.group.children.slice().forEach(function(o){ CV.Engine.disposeGroup(o); });
    }
  };

  R5.prototype.build = function(){
    this.clear();
    var self = this, c = this.cell(), single = c.saltBridge === false;

    var wirePts, saltPts = null;
    var leftX = single ? -0.62 : -1.32, rightX = single ? 0.62 : 1.32;
    var beakerR = single ? 1.12 : 0.92;
    var beakerH = single ? 1.75 : 1.55;
    var baseY = single ? -0.85 : -0.72;

    /* ---------- 烧杯 + 溶液 ---------- */
    var xs = single ? [0] : [-1.32, 1.32];
    xs.forEach(function(bx){
      var glass = new THREE.Mesh(
        new THREE.CylinderGeometry(beakerR, beakerR, beakerH, 40, 1, true),
        new THREE.MeshStandardMaterial({ color:0xa8c8dd, transparent:true, opacity:0.10, roughness:0.1, metalness:0.0, side:THREE.DoubleSide, depthWrite:false })
      );
      glass.position.set(bx, baseY + beakerH / 2, 0);
      self.group.add(glass); self._meshes.push(glass);

      var liquid = new THREE.Mesh(
        new THREE.CylinderGeometry(beakerR * 0.96, beakerR * 0.96, beakerH * 0.78, 40),
        new THREE.MeshStandardMaterial({ color:new THREE.Color(c.solution.color), transparent:true, opacity:0.24, roughness:0.25, metalness:0.0, depthWrite:false })
      );
      liquid.position.set(bx, baseY + beakerH * 0.39, 0);
      self.group.add(liquid); self._meshes.push(liquid);

      var rim = new THREE.Mesh(
        new THREE.TorusGeometry(beakerR, 0.022, 8, 48),
        new THREE.MeshStandardMaterial({ color:0x9fc4d8, roughness:0.2, metalness:0.6 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.set(bx, baseY + beakerH, 0);
      self.group.add(rim); self._meshes.push(rim);
    });

    /* ---------- 电极 ---------- */
    c.electrodes.forEach(function(e){
      var ex = e.el === 'Zn' ? leftX : rightX;
      var plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, beakerH * 0.92, 0.52),
        new THREE.MeshStandardMaterial({ color:new THREE.Color(U.color(e.el)), roughness:0.32, metalness:0.65 })
      );
      plate.position.set(ex, baseY + beakerH * 0.50, 0);
      self.group.add(plate); self._meshes.push(plate);

      var poleCls = e.polarity === '负极' ? 'neg' : (e.polarity === '正极' ? 'pos' : (e.polarity === '阳极' ? 'anode' : 'cathode'));
      var tag = U.el('div', 'pole-tag ' + poleCls,
        '<b>' + e.polarity + '</b>　' + e.name);
      var obj = new CSS2DObject(tag);
      obj.position.set(ex, baseY + beakerH * 0.98 + 0.18, 0.32);
      self.group.add(obj); self._meshes.push(obj);
    });

    /* ---------- 导线 ---------- */
    var topY = baseY + beakerH + (single ? 0.72 : 0.95);
    wirePts = [
      new THREE.Vector3(leftX, baseY + beakerH * 0.96, 0),
      new THREE.Vector3(leftX, topY - 0.28, 0),
      new THREE.Vector3(leftX * 0.55, topY, 0),
      new THREE.Vector3(0, topY + 0.05, 0),
      new THREE.Vector3(-leftX * 0.55, topY, 0),
      new THREE.Vector3(rightX, topY - 0.28, 0),
      new THREE.Vector3(rightX, baseY + beakerH * 0.96, 0)
    ];
    var curve = new THREE.CatmullRomCurve3(wirePts);
    var wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 90, 0.035, 10, false),
      new THREE.MeshStandardMaterial({ color:0xb9b2a6, roughness:0.35, metalness:0.8 })
    );
    this.group.add(wire); this._meshes.push(wire);
    this.wireCurve = curve;

    /* 电流方向标签 */
    var flowTag = U.el('div', 'flow-tag', '电子流向 →');
    var flowObj = new CSS2DObject(flowTag);
    flowObj.position.set(0, topY + 0.30, 0);
    this.group.add(flowObj); this._meshes.push(flowObj);
    this.flowTag = flowTag;

    /* ---------- 盐桥（仅双液） ---------- */
    if(c.saltBridge){
      saltPts = [
        new THREE.Vector3(-1.32, baseY + beakerH * 0.55, -0.55),
        new THREE.Vector3(-1.32, baseY + beakerH + 0.28, -0.55),
        new THREE.Vector3(-0.5, baseY + beakerH + 0.60, -0.55),
        new THREE.Vector3(0, baseY + beakerH + 0.64, -0.55),
        new THREE.Vector3(0.5, baseY + beakerH + 0.60, -0.55),
        new THREE.Vector3(1.32, baseY + beakerH + 0.28, -0.55),
        new THREE.Vector3(1.32, baseY + beakerH * 0.55, -0.55)
      ];
      var sc = new THREE.CatmullRomCurve3(saltPts);
      this.saltCurve = sc;
      var tube = new THREE.Mesh(
        new THREE.TubeGeometry(sc, 80, 0.085, 14, false),
        new THREE.MeshStandardMaterial({ color:0x8fd3ff, transparent:true, opacity:0.32, roughness:0.2, metalness:0.1, depthWrite:false })
      );
      this.group.add(tube); this._meshes.push(tube);
      var st = U.el('div', 'bridge-tag', '盐桥（KCl 溶液）');
      var sob = new CSS2DObject(st);
      sob.position.set(0, baseY + beakerH + 0.82, -0.55);
      this.group.add(sob); this._meshes.push(sob);
    } else {
      this.saltCurve = null;
    }

    /* 溶液名称 */
    var solTag = U.el('div', 'solution-tag', c.solution.name);
    var solObj = new CSS2DObject(solTag);
    solObj.position.set(0, baseY + 0.10, beakerR + 0.05);
    this.group.add(solObj); this._meshes.push(solObj);

    /* ---------- 电子点 ---------- */
    this.electrons = [];
    for(var i = 0; i < 6; i++){
      var dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 12, 10),
        new THREE.MeshStandardMaterial({ color:0x7ee8ff, emissive:0x1d5f77, roughness:0.2 })
      );
      dot.userData.offset = i / 6;
      this.group.add(dot); this._meshes.push(dot);
      this.electrons.push(dot);
    }

    /* ---------- 离子点 ---------- */
    this.ions = [];
    var self2 = this;
    c.solution.ions.forEach(function(ion, k){
      for(var j = 0; j < 3; j++){
        var m = new THREE.Mesh(
          new THREE.SphereGeometry(ion.dir === '+' ? 0.075 : 0.095, 12, 10),
          new THREE.MeshStandardMaterial({
            color:new THREE.Color(ion.dir === '+' ? '#ff9f43' : '#7aa2ff'),
            transparent:true, opacity:0.9, roughness:0.4
          })
        );
        m.userData.ion = ion; m.userData.seed = k * 0.31 + j * 0.23;
        self2.group.add(m); self2._meshes.push(m); self2.ions.push(m);
      }
    });

    if(c.saltBridge){
      for(var k2 = 0; k2 < 4; k2++){
        var mk = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 12, 10),
          new THREE.MeshStandardMaterial({ color:new THREE.Color(k2 % 2 ? '#9f7bff' : '#ffd166'), roughness:0.4 })
        );
        mk.userData.bridge = k2 % 2 ? 'Cl' : 'K';
        mk.userData.seed = k2 * 0.27;
        this.group.add(mk); this._meshes.push(mk); this.ions.push(mk);
      }
    }

    this.baseY = baseY; this.beakerH = beakerH; this.beakerR = beakerR;
    this.topY = topY;

    if(c.mode === 'electrolysis') this.addElectrolysisExtras(c);

    CV.Engine.fit(single ? 3.2 : 4.1, new THREE.Vector3(0, 0.35, 0));
  };

  R5.prototype.frame = function(dt){
    var st = this.state;
    if(st.playing) st.phase = (st.phase + dt * 0.30) % 1;
    var c = this.cell();

    /* 电子沿导线移动：从负极到正极 */
    var hi = -1;
    (this.electrons || []).forEach(function(dot){
      var t = (st.phase + dot.userData.offset) % 1;
      var p = CV.renderers.R5._curvePoint(this.wireCurve, t);
      if(p) dot.position.copy(p);
      dot.userData.t = t;
    }, this);

    this.animateProducts();

    var ts = (this.electrons || []).map(function(d){ return d.userData.t; });
    if(ts.some(function(t){ return t < 0.14; })) hi = 0;
    if(ts.some(function(t){ return t > 0.86; })) hi = 1;
    if(hi !== st.hi){ st.hi = hi; this.setHighlight(hi); }

    /* 溶液中离子漂移 */
    var self = this, baseY = this.baseY, beakerH = this.beakerH;
    var single = c.saltBridge === false;
    (this.ions || []).forEach(function(m){
      if(m.userData.bridge){
        var t2 = (st.phase * 0.8 + m.userData.seed) % 1;
        var right = m.userData.bridge === 'K';
        var tt = right ? t2 : 1 - t2;
        var p2 = self.saltCurve ? self.saltCurve.getPoint(tt) : null;
        if(p2) m.position.copy(p2);
      } else {
        var ion = m.userData.ion;
        var t3 = (st.phase * 0.8 + m.userData.seed) % 1;
        var y = baseY + 0.18 + ((m.userData.seed * 7) % 1) * beakerH * 0.5;
        var z = 0.26 * Math.sin(m.userData.seed * 9 + st.phase * 6);
        if(single){
          /* 单液：阳离子向正极（右侧）迁移，阴离子向负极（左侧）迁移 */
          var x = ion.dir === '+' ? (-0.82 + 1.64 * t3) : (0.82 - 1.64 * t3);
          m.position.set(x, y, z);
        } else {
          /* 双液：离子在各自的电极区运动，跨区的迁移靠盐桥完成 */
          var cx = ion.dir === '+' ? 1.32 : -1.32;
          var swing = ion.dir === '+' ? (0.55 - 0.55 * t3) : (0.55 * t3);
          m.position.set(cx + swing, y, z);
        }
      }
    });
  };


  /* ============================================================
     电解池：直流电源 + 电极产物（气泡 / 析出固体）
     ============================================================ */
  R5.prototype.addElectrolysisExtras = function(c){
    var self = this, topY = this.topY;

    /* 直流电源 */
    var src = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.40, 0.34),
      new THREE.MeshStandardMaterial({ color:0x2a3a48, roughness:0.5, metalness:0.35 })
    );
    src.position.set(0, topY + 0.06, 0);
    this.group.add(src); this._meshes.push(src);

    var tag = U.el('div', 'source-tag', '直流电源');
    var obj = new CSS2DObject(tag);
    obj.position.set(0, topY + 0.36, 0);
    this.group.add(obj); this._meshes.push(obj);

    var plus = U.el('div', 'pole-tag pos', '+');
    var po = new CSS2DObject(plus);
    po.position.set(0.42, topY + 0.06, 0.2);
    this.group.add(po); this._meshes.push(po);

    var minus = U.el('div', 'pole-tag neg', '−');
    var mo = new CSS2DObject(minus);
    mo.position.set(-0.42, topY + 0.06, 0.2);
    this.group.add(mo); this._meshes.push(mo);

    /* 产物 */
    this.gasBubbles = [];
    this.deposits = [];
    (c.products || []).forEach(function(p, pi){
      var x = p.side === 'anode' ? -0.62 : 0.62;
      if(p.type === 'gas'){
        for(var i = 0; i < 9; i++){
          var bub = new THREE.Mesh(
            new THREE.SphereGeometry(0.055 + (i % 3) * 0.012, 10, 8),
            new THREE.MeshStandardMaterial({
              color:new THREE.Color(p.color || '#b8f0c0'), transparent:true, opacity:0.62,
              roughness:0.2, metalness:0.0, depthWrite:false
            })
          );
          bub.userData = { seed:(i * 0.13 + pi * 0.31) % 1, speed:0.16 + (i % 4) * 0.03, baseX:x };
          self.group.add(bub); self._meshes.push(bub);
          self.gasBubbles.push(bub);
        }
      } else {
        for(var j = 0; j < 12; j++){
          var dep = new THREE.Mesh(
            new THREE.SphereGeometry(0.075, 10, 8),
            new THREE.MeshStandardMaterial({ color:new THREE.Color(p.color || '#e08a3c'), roughness:0.35, metalness:0.55 })
          );
          dep.position.set(x + (j % 2 ? 0.09 : -0.09), self.baseY + 0.14 + j * 0.085, (j % 3 - 1) * 0.12);
          dep.visible = false;
          self.group.add(dep); self._meshes.push(dep);
          self.deposits.push(dep);
        }
      }
    });

    /* 产物标签 */
    (c.products || []).forEach(function(p){
      var x = p.side === 'anode' ? -0.95 : 0.95;
      var t = U.el('div', 'product-tag', (p.side === 'anode' ? '阳极产物：' : '阴极产物：') + p.label);
      var o2 = new CSS2DObject(t);
      o2.position.set(x, self.baseY + self.beakerH * 0.72, 0.55);
      self.group.add(o2); self._meshes.push(o2);
    });
  };

  R5.prototype.animateProducts = function(){
    var c = this.cell();
    if(c.mode !== 'electrolysis') return;
    var t = performance.now() / 1000;
    (this.gasBubbles || []).forEach(function(b){
      var u = b.userData;
      var k = (t * u.speed + u.seed) % 1;
      b.position.set(
        u.baseX + 0.12 * Math.sin(t * 2 + u.seed * 9),
        (b.parent ? this.baseY + 0.12 + k * (this.beakerH * 0.72) : 0),
        0.14 * Math.cos(t * 1.7 + u.seed * 7)
      );
      b.material.opacity = 0.62 * (1 - Math.max(0, (k - 0.8) / 0.2));
    }, this);
    var n = Math.min(this.deposits.length, Math.floor((t % 6) / 6 * 12) + 1);
    (this.deposits || []).forEach(function(d, i){ d.visible = i < n; });
  };

  R5._curvePoint = function(curve, t){
    if(!curve) return null;
    try{ return curve.getPoint(Math.min(Math.max(t, 0), 1)); }catch(e){ return null; }
  };

  R5.prototype.setHighlight = function(i){
    [-1, 0, 1].forEach(function(k){
      var el = document.getElementById('eq-' + k);
      if(el) el.classList.toggle('active', k === i);
    });
  };

  /* ---------------- 面板 ---------------- */
  R5.prototype.buildGalvanicUI = function(){
    var self = this, st = this.state;
    var ctrl = this.host.ctrl;
    ctrl.innerHTML = '';

    var c0 = UI.card('电池类型');
    c0.appendChild(UI.seg(this.cfg.cells.map(function(c, i){ return { key:String(i), label:c.short }; }),
      String(st.cell), function(k){
        self.state.cell = parseInt(k, 10);
        self.state.hi = -1;
        self.buildUI();
        self.build();
        self.updateData();
      }));
    c0.appendChild(UI.note(this.cell().name));
    ctrl.appendChild(c0);

    var c1 = UI.card('演示控制');
    c1.appendChild(UI.buttons([
      { label:'复位视角', cls:'ghost', onClick:function(){ CV.Engine.setView('iso'); } }
    ]));
    c1.appendChild(UI.note(this.cell().mode === 'electrolysis'
      ? '电解池中电子由电源负极流出、经导线流向阴极；溶液中阳离子移向阴极、阴离子移向阳极。'
      : '电子从负极经导线流向正极；溶液中的阳离子向正极迁移、阴离子向负极迁移，内外电路构成闭合回路。'));
    ctrl.appendChild(c1);

    var c2 = UI.card('观察顺序');
    c2.appendChild(UI.p('① 看导线：电子由 Zn 流向 Cu；<br>② 看电极反应式：负极失电子、正极得电子；<br>③ 看溶液：离子定向迁移维持电中性。'));
    ctrl.appendChild(c2);
  };

  R5.prototype.updateData = function(){
    if(this.corr){
      var d0 = this.host.data;
      d0.innerHTML = '';
      var c0 = UI.card('腐蚀与防护');
      (this.corr.paths || []).forEach(function(p){
        c0.appendChild(UI.p('<b style="color:' + p.color + '">' + p.name + '</b><br>负极：' + p.anode + '<br>正极：' + p.cathode));
      });
      (this.corr.protection || []).forEach(function(m){
        c0.appendChild(UI.note('<b>' + m.name + '</b>：' + m.desc));
      });
      d0.appendChild(c0);
      return;
    }
    var c = this.cell(), data = this.host.data;
    data.innerHTML = '';

    var c1 = UI.card('电极反应式（随电子流动高亮）');
    c.half.forEach(function(h, i){
      var box = UI.el('div', 'eq-line');
      box.id = 'eq-' + i;
      box.innerHTML = '<div class="side">' + h.side + '</div><div class="eq">' + h.eq + '</div>';
      c1.appendChild(box);
    });
    c1.appendChild(UI.el('div', 'hr'));
    c1.appendChild(UI.p('<b>总反应：</b>' + c.total));
    c1.appendChild(UI.p('<b>电子流向：</b>' + c.electrons));
    data.appendChild(c1);

    var c2 = UI.card(c.mode === 'electrolysis' ? '电解池参数' : '电池参数');
    if(c.mode === 'electrolysis'){
      c2.appendChild(UI.kvBox([
        { k:'装置', v: c.name },
        { k:'能量转化', v:'电能 → 化学能', cls:'hl' },
        { k:'阳极', v: c.electrodes[0].name + '（氧化反应）' },
        { k:'阴极', v: c.electrodes[1].name + '（还原反应）' },
        { k:'阳极产物', v: (c.products || []).filter(function(p){ return p.side === 'anode'; }).map(function(p){ return p.label; }).join('、') || '阳极材料溶解' },
        { k:'阴极产物', v: (c.products || []).filter(function(p){ return p.side === 'cathode'; }).map(function(p){ return p.label; }).join('、') || '—' }
      ]));
    } else {
      c2.appendChild(UI.kvBox([
        { k:'装置', v: c.name },
        { k:'电动势', v: c.emf, cls:'hl' },
        { k:'负极', v: c.electrodes[0].name + '（' + c.electrodes[0].polarity + '）' },
        { k:'正极', v: c.electrodes[1].name + '（' + c.electrodes[1].polarity + '）' },
        { k:'盐桥', v: c.saltBridge ? '有（KCl 溶液）' : '无（单液电池）' }
      ]));
    }
    data.appendChild(c2);

    var c3 = UI.card('离子迁移');
    c3.appendChild(UI.kvBox(c.solution.ions.map(function(ion){
      return { k:ion.text, v:ion.desc };
    })));
    if(c.bridge) c3.appendChild(UI.note(c.bridge.text));
    c3.appendChild(UI.note(c.note));
    data.appendChild(c3);
  };


  /* ============================================================
     金属腐蚀与防护（2D）
     ============================================================ */
  R5.prototype.initCorrosion = function(cfg){
    this.corr = cfg.corrosion;
    this.host.setStageMode('2d');
    this.buildUI();
    var self = this;
    this.host.onFrame(function(){ self.drawCorrosion(); });
    this.updateData();
  };

  R5.prototype.drawCorrosion = function(){
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    if(!w || !h) return;
    var dpr = canvas.width / Math.max(w, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var c = this.corr;
    var pad = 26, top = 56;
    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(c.title, pad, 28);

    var cardW = Math.min((w - pad * 2 - 16) / 2, 420);
    var cardH = Math.min(210, (h - top - 120) / 2 - 10);
    (c.paths || []).forEach(function(p, i){
      var x = pad + i * (cardW + 16), y = top;
      ctx.fillStyle = 'rgba(15,24,32,0.92)';
      rr(ctx, x, y, cardW, cardH, 10); ctx.fill();
      ctx.strokeStyle = p.color; ctx.lineWidth = 1.4;
      rr(ctx, x, y, cardW, cardH, 10); ctx.stroke();
      ctx.fillStyle = p.color; ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(p.name, x + 14, y + 24);
      ctx.fillStyle = '#8aa0b2'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText('负极（Fe）', x + 14, y + 54);
      ctx.fillText('正极（杂质）', x + 14, y + 96);
      ctx.fillStyle = '#dbe8f2'; ctx.font = '600 12px "Microsoft YaHei",sans-serif';
      ctx.fillText(p.anode, x + 104, y + 54);
      ctx.fillStyle = p.color;
      ctx.fillText(p.cathode, x + 104, y + 96);
      /* 电子流向箭头 */
      ctx.strokeStyle = '#7ee8ff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x + 20, y + 70); ctx.lineTo(x + cardW - 24, y + 70); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + cardW - 24, y + 70); ctx.lineTo(x + cardW - 34, y + 65); ctx.lineTo(x + cardW - 34, y + 75);
      ctx.closePath(); ctx.fillStyle = '#7ee8ff'; ctx.fill();
      ctx.fillStyle = '#7ee8ff'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText('电子流向', x + 22, y + 64);
    }, this);

    /* 防护方法 */
    var py = top + cardH + 18;
    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
    ctx.fillText('防护方法', pad, py);
    (c.protection || []).forEach(function(m, i){
      var x = pad + i * (cardW + 16), y = py + 10;
      ctx.fillStyle = 'rgba(15,24,32,0.92)';
      rr(ctx, x, y, cardW, 62, 10); ctx.fill();
      ctx.strokeStyle = '#2f4a5c'; ctx.lineWidth = 1;
      rr(ctx, x, y, cardW, 62, 10); ctx.stroke();
      ctx.fillStyle = '#3fd0c0'; ctx.font = '600 12px "Microsoft YaHei",sans-serif';
      ctx.fillText(m.name, x + 14, y + 24);
      ctx.fillStyle = '#93a4b5'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(m.desc, x + 14, y + 44);
    }, this);
  };

  R5.prototype.buildUI = function(){
    var self = this, ctrl = this.host.ctrl;
    if(this.corr) return;
    ctrl.innerHTML = '';
    if(!this.corr) return;
    var c0 = UI.card('两种腐蚀路径');
    (this.corr.paths || []).forEach(function(p){
      c0.appendChild(UI.p('<b style="color:' + p.color + '">' + p.name + '</b><br>负极：' + p.anode + '<br>正极：' + p.cathode));
    });
    ctrl.appendChild(c0);
    var c1 = UI.card('防护方法');
    (this.corr.protection || []).forEach(function(m){
      c1.appendChild(UI.p('<b>' + m.name + '</b>：' + m.desc));
    });
    ctrl.appendChild(c1);
  };


  /* ============================================================
     金属腐蚀与防护（三维）：铁片 + 电解质 + 电子流向 + 两种腐蚀路径
     ============================================================ */
  R5.prototype.buildCorrosion3D = function(cfg){
    this.corr = cfg.corrosion;
    this.corrPath = 0;
    this.buildCorrosionUI();
    this.buildCorrosionScene();
    CV.Engine.setView('iso', 0.01);
  };

  R5.prototype.buildCorrosionUI = function(){
    var self = this, ctrl = this.host.ctrl;
    ctrl.innerHTML = '';
    var c0 = UI.card('腐蚀环境');
    c0.appendChild(UI.seg(
      (this.corr.paths || []).map(function(p, i){ return { key:String(i), label:i === 0 ? '中性（吸氧）' : '酸性（析氢）' }; }),
      String(this.corrPath || 0),
      function(k){
        self.corrPath = parseInt(k, 10);
        self.buildCorrosionUI();
        self.buildCorrosionScene();
        self.updateData();
      }
    ));
    c0.appendChild(UI.note('两种腐蚀的<b>负极反应相同</b>（Fe 失电子），区别是正极得电子的物质不同。'));
    ctrl.appendChild(c0);

    var c1 = UI.card('防护方法');
    (this.corr.protection || []).forEach(function(m){
      c1.appendChild(UI.p('<b>' + m.name + '</b>：' + m.desc));
    });
    ctrl.appendChild(c1);

    var c2 = UI.card('演示');
    c2.appendChild(UI.buttons([
      { label:'复位视角', cls:'ghost', onClick:function(){ CV.Engine.setView('iso'); } }
    ]));
    ctrl.appendChild(c2);
  };

  R5.prototype.buildCorrosionScene = function(){
    var self = this;
    var grp = this.corrGroup;
    if(!grp){ grp = this.corrGroup = new THREE.Group(); this.host.scene.add(grp); }
    while(grp.children.length){
      var ch = grp.children.pop();
      CV.Engine.disposeGroup(ch);
    }
    var path = this.corr.paths[this.corrPath];
    var acidic = this.corrPath === 1;

    /* 溶液 */
    var sol = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.5, 1.6, 1, 1, 1),
      new THREE.MeshStandardMaterial({ color:new THREE.Color(acidic ? '#4a6a9a' : '#3f7fa0'), transparent:true, opacity:0.18, depthWrite:false, roughness:0.3 })
    );
    sol.position.set(0, 0.1, 0);
    grp.add(sol); this._corrMeshes = this._corrMeshes || []; this._corrMeshes.push(sol);

    /* 铁片 */
    var iron = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.8, 0.14),
      new THREE.MeshStandardMaterial({ color:0x8b96a3, roughness:0.42, metalness:0.75 })
    );
    iron.position.set(0, 0.05, 0);
    grp.add(iron); this._corrMeshes.push(iron);

    /* 杂质（正极） */
    [[-0.7, 0.55], [0.6, -0.5], [0.1, 0.1]].forEach(function(p){
      var imp = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 14, 10),
        new THREE.MeshStandardMaterial({ color:0x3a4a5a, roughness:0.5, metalness:0.6 })
      );
      imp.position.set(p[0], p[1], 0.12);
      grp.add(imp); self._corrMeshes.push(imp);
    });

    /* 电子点（沿铁片内部向杂质移动） */
    this.corrElectrons = [];
    for(var i = 0; i < 5; i++){
      var e = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 10, 8),
        new THREE.MeshStandardMaterial({ color:0x7ee8ff, emissive:0x1d5f77 })
      );
      e.userData.seed = i / 5;
      grp.add(e); this._corrMeshes.push(e); this.corrElectrons.push(e);
    }

    /* 反应物：O₂（中性）或 H⁺（酸性） */
    this.corrGas = [];
    for(var j = 0; j < 8; j++){
      var g = new THREE.Mesh(
        new THREE.SphereGeometry(acidic ? 0.06 : 0.09, 10, 8),
        new THREE.MeshStandardMaterial({ color: acidic ? 0xf2637d : 0xef4b4b, transparent:false, roughness:0.4 })
      );
      g.userData.seed = j / 8;
      g.userData.side = j % 2 ? -1 : 1;
      grp.add(g); this._corrMeshes.push(g); this.corrGas.push(g);
    }

    /* 标签 */
    var tagA = U.el('div', 'pole-tag neg', '<b>负极（Fe）</b>　' + path.anode);
    var oa = new CSS2DObject(tagA); oa.position.set(0, -1.25, 0.3);
    grp.add(oa); this._corrMeshes.push(oa);
    var tagB = U.el('div', 'pole-tag pos', '<b>正极（杂质）</b>　' + path.cathode);
    var ob = new CSS2DObject(tagB); ob.position.set(0, 1.35, 0.3);
    grp.add(ob); this._corrMeshes.push(ob);
    var nameTag = U.el('div', 'solution-tag', acidic ? '酸性环境：析氢腐蚀' : '中性环境：吸氧腐蚀');
    var on = new CSS2DObject(nameTag); on.position.set(-1.9, 0.9, 0);
    grp.add(on); this._corrMeshes.push(on);

    CV.Engine.contentRadius = 3.0;
    this.corrPlaying = true;
  };

  R5.prototype.frameCorrosion3D = function(dt){
    if(!this.corrGroup) return;
    this.corrT = (this.corrT || 0) + (this.corrPlaying === false ? 0 : dt);
    var t = this.corrT;
    (this.corrElectrons || []).forEach(function(e, i){
      var k = (t * 0.35 + e.userData.seed) % 1;
      var x = -1.2 + 2.4 * k;
      e.position.set(x, 0.05 + 0.25 * Math.sin(k * Math.PI), 0.1);
    }, this);
    (this.corrGas || []).forEach(function(g, i){
      var k = (t * 0.3 + g.userData.seed) % 1;
      var x = g.userData.side * (0.35 + 0.9 * Math.sin(i));
      g.position.set(x, 1.35 - k * 0.9, 0.55 + 0.25 * Math.cos(i * 2));
      g.material.opacity = 1 - Math.max(0, (k - 0.85) / 0.15);
      g.material.transparent = true;
    }, this);
  };

  R5.prototype.setView = function(name){ CV.Engine.setView(name); };

  R5.prototype.projection = function(){
    if(this.corr || !this.cfg || !this.cfg.cells) return null;
    var c = this.cell(), out = [];
    var single = c.saltBridge === false;
    var xs = single ? [0] : [-1.32, 1.32];
    xs.forEach(function(x){
      out.push({ p:[x, 0, 0], r:1.2, color:'rgba(120,190,230,0.55)', label:'' });
    });
    c.electrodes.forEach(function(e){
      out.push({ p:[e.el === 'Zn' ? (single ? -0.62 : -1.32) : (single ? 0.62 : 1.32), 0, 0], r:0.34, color:U.color(e.el), label:e.el });
    });
    return out;
  };

  R5.prototype.resize = function(){};
  R5.prototype.dispose = function(){
    this.clear();
    CV.Engine.disposeGroup(this.group);
    if(this.corrGroup){ CV.Engine.disposeGroup(this.corrGroup); this.corrGroup = null; }
  };

  CV.renderers = CV.renderers || {};
  CV.renderers.R5 = R5;
})();