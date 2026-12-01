/* ============================================================
   R4 · 能量与速率渲染器（二维）
   由速率方程数值积分得到 v—t、c—t 曲线；K 由 k(正)/k(逆) 得出，
   改变温度（van't Hoff 关系）、压强、催化剂后曲线自动重建平衡。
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
  var R = 8.314;

  function R4(host){
    this.host = host;
    this.state = {
      cell:'single', T:298, volume:1, catalyst:false,
      a:0.10, b:0.0, t:0, running:true,
      hist:[], arrow:null, arrowT:0
    };
    this.mode = '2d';
  }

  R4.prototype.id = 'R4';
  R4.prototype.label = '能量渲染器';

  R4.prototype.mount = function(cfg){
    this.cfg = cfg;
    this.chartMode = cfg.mode || 'equilibrium';
    this.host.setStageMode('2d');
    var self = this;
    this.host.onFrame(function(dt){ self.frame(dt); });

    if(cfg.synthesis){ this.initSynthesis(cfg); return; }
    if(cfg.curve || cfg.quadrant || cfg.bars){ this.initGeneric(cfg); return; }
    if(this.chartMode === 'profile'){ this.initProfile(); return; }
    if(this.chartMode === 'collision'){ this.initCollision(); return; }

    this.rx = cfg.reaction;
    this.state.a = this.rx.initial.N2O4;
    this.state.b = this.rx.initial.NO2;
    this.state.T = 298;
    this.buildUI();
    this.updateData();
  };

  R4.prototype.kf = function(T){
    return this.rx.k0 * Math.exp(-this.rx.EaF * 1000 / R * (1 / T - 1 / 298));
  };
  R4.prototype.K = function(T){
    return this.rx.K298 * Math.exp(-this.rx.deltaH * 1000 / R * (1 / T - 1 / 298));
  };
  R4.prototype.rates = function(){
    var c = this.catalystFactor();
    var kf = this.kf(this.state.T) * c;
    var K = this.K(this.state.T);
    var kr = kf / K;
    var vf = kf * this.state.a;
    var vr = kr * this.state.b * this.state.b;
    return { kf:kf, kr:kr, K:K, vf:vf, vr:vr };
  };
  R4.prototype.catalystFactor = function(){ return this.state.catalyst ? 8 : 1; };

  R4.prototype.reset = function(){
    var st = this.state;
    st.a = this.rx.initial.N2O4 / st.volume;
    st.b = this.rx.initial.NO2 / st.volume;
    st.t = 0; st.hist = []; st.arrow = null; st.arrowT = 0;
    this.updateData();
  };

  R4.prototype.step = function(dt){
    var st = this.state, rx = this.rx;
    var kf = this.kf(st.T) * this.catalystFactor();
    var kr = kf / this.K(st.T);
    function deriv(a, b){
      var vf = kf * a, vr = kr * b * b;
      return [-vf + vr, 2 * (vf - vr)];
    }
    var h = dt;
    var k1 = deriv(st.a, st.b);
    var k2 = deriv(st.a + k1[0] * h / 2, st.b + k1[1] * h / 2);
    var k3 = deriv(st.a + k2[0] * h / 2, st.b + k2[1] * h / 2);
    var k4 = deriv(st.a + k3[0] * h, st.b + k3[1] * h);
    st.a = Math.max(0, st.a + h * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6);
    st.b = Math.max(0, st.b + h * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6);
    st.t += h;
    if(st.hist.length === 0 || st.t - st.hist[st.hist.length - 1].t > 0.25){
      var r = this.rates();
      st.hist.push({ t:st.t, vf:r.vf, vr:r.vr, a:st.a, b:st.b });
      if(st.hist.length > 900) st.hist.shift();
    }
  };

  R4.prototype.roundRect = function(g, x, y, w, h, r){
    if(w < 0){ x += w; w = -w; }
    if(h < 0){ y += h; h = -h; }
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  R4.prototype.frame = function(dt){
    if(this.syn){ this.drawSynthesis(); return; }
    if(this.genKind){ this.drawGeneric(); return; }
    if(this.chartMode === 'profile'){ this.drawProfile(); return; }
    if(this.chartMode === 'collision'){
      this.stepCollision(dt);
      this.drawCollision();
      this._cAcc = (this._cAcc || 0) + dt;
      if(this._cAcc > 0.5){ this._cAcc = 0; this.updateCollisionData(); }
      return;
    }
    var st = this.state;
    if(st.running){
      var sim = Math.min(dt, 0.05) * 8;
      for(var i = 0; i < 3; i++) this.step(sim / 3);
    }
    if(st.arrowT > 0) st.arrowT = Math.min(1, st.arrowT + dt / 0.5);
    this.draw();

    /* 数据面板节流刷新，让读数跟随曲线变化 */
    this._uiAcc = (this._uiAcc || 0) + dt;
    if(this._uiAcc > 0.6){
      this._uiAcc = 0;
      var pane = document.getElementById('pane-data');
      if(pane && pane.classList.contains('on')) this.updateData();
    }
  };

  /* ---------------- 改变条件 ---------------- */
  R4.prototype.shift = function(kind, value){
    var st = this.state;
    if(kind === 'T'){
      st.T = value;
      var r = this.rates();
      var Q = (st.b * st.b) / Math.max(st.a, 1e-9);
      st.arrow = Q < r.K ? 'forward' : (Q > r.K ? 'reverse' : 'none');
      st.arrowT = 0.001;
      U.toast('温度改为 ' + value + ' K：K = ' + r.K.toFixed(3) + '，平衡' + (st.arrow === 'forward' ? '向正反应方向移动（吸热方向）' : (st.arrow === 'reverse' ? '向逆反应方向移动' : '不移动')));
    }
    if(kind === 'catalyst'){
      st.catalyst = !st.catalyst;
      st.arrow = 'none';
      st.arrowT = 0.001;
      U.toast(st.catalyst ? '加入催化剂：正、逆反应速率同等加快，平衡不移动' : '撤去催化剂：正、逆反应速率同等减慢，平衡不移动');
    }
  };

  R4.prototype.applyPressure = function(scale){
    var st = this.state;
    st.a *= scale;
    st.b *= scale;
    var r = this.rates();
    var Q = (st.b * st.b) / Math.max(st.a, 1e-9);
    st.arrow = Q < r.K ? 'forward' : (Q > r.K ? 'reverse' : 'none');
    st.arrowT = 0.001;
    U.toast((scale > 1 ? '加压（缩小体积）' : '减压（增大体积）') + '：平衡向气体分子数' + (scale > 1 ? '减少' : '增加') + '的方向移动');
    this.updateData();
  };

  /* ---------------- 绘图 ---------------- */
  R4.prototype.draw = function(){
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var dpr = canvas.width / Math.max(rect.width, 1);
    var w = rect.width, h = rect.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var st = this.state, hist = st.hist;
    var narrow = w < 700;
    var pad = narrow ? 14 : 22;
    var gap = 14;
    var panelH = narrow ? (h - pad * 2 - gap) / 2 : h - pad * 2;
    var panelW = narrow ? w - pad * 2 : (w - pad * 3 - gap) / 2;
    var x0 = pad, y0 = pad;

    var tMax = Math.max(8, (hist.length ? hist[hist.length - 1].t : 0) * 1.08);

    this.panel(ctx, x0, y0, panelW, panelH, {
      title:'速率—时间', yLabel:'v / (mol·L⁻¹·s⁻¹)',
      series:[
        { name:'v(正)', color:'#3fd0c0', data:hist.map(function(p){ return [p.t, p.vf]; }) },
        { name:'v(逆)', color:'#f5a524', data:hist.map(function(p){ return [p.t, p.vr]; }) }
      ], tMax:tMax
    });

    var x1 = narrow ? pad : pad * 2 + gap + panelW;
    var y1 = narrow ? pad + panelH + gap : pad;
    this.panel(ctx, x1, y1, panelW, panelH, {
      title:'浓度—时间（mol·L⁻¹）', yLabel:'c / (mol·L⁻¹)',
      series:[
        { name:'N₂O₄', color:'#5aa9e6', data:hist.map(function(p){ return [p.t, p.a]; }) },
        { name:'NO₂', color:'#e08a3c', data:hist.map(function(p){ return [p.t, p.b]; }) }
      ], tMax:tMax
    });

    /* 平衡移动箭头（叠加在浓度图右上角） */
    if(st.arrow && st.arrowT > 0){
      var ax = x1 + panelW - 92, ay = y1 + 30;
      var e = U.easeInOut(Math.min(st.arrowT, 1));
      var dir = st.arrow === 'forward' ? 1 : (st.arrow === 'reverse' ? -1 : 0);
      ctx.globalAlpha = 1 - Math.max(0, (st.arrowT - 0.7) / 0.3);
      if(dir !== 0){
        ctx.strokeStyle = dir > 0 ? '#3fd0c0' : '#f2637d';
        ctx.fillStyle = ctx.strokeStyle;
        ctx.lineWidth = 2.5;
        var len = 46 * e;
        ctx.beginPath();
        ctx.moveTo(ax - len / 2, ay);
        ctx.lineTo(ax + len / 2, ay);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax + dir * (len / 2 + 8), ay);
        ctx.lineTo(ax + dir * len / 2, ay - 6);
        ctx.lineTo(ax + dir * len / 2, ay + 6);
        ctx.closePath(); ctx.fill();
        ctx.font = '600 12px "Microsoft YaHei",sans-serif';
        ctx.fillText(dir > 0 ? '平衡正向移动' : '平衡逆向移动', ax - 44, ay - 14);
      } else {
        ctx.fillStyle = '#93a4b5';
        ctx.font = '600 12px "Microsoft YaHei",sans-serif';
        ctx.fillText('平衡不移动', ax - 30, ay - 8);
      }
      ctx.globalAlpha = 1;
    }
  };

  R4.prototype.panel = function(ctx, x, y, w, h, o){
    var self = this;
    ctx.fillStyle = 'rgba(13,21,29,0.86)';
    ctx.strokeStyle = '#23343f';
    ctx.lineWidth = 1;
    rr(ctx, x, y, w, h, 10);
    ctx.fill(); ctx.stroke();

    var padL = 46, padR = 14, padT = 34, padB = 34;
    var iw = w - padL - padR, ih = h - padT - padB;

    var maxY = 0;
    o.series.forEach(function(s){ s.data.forEach(function(p){ if(p[1] > maxY) maxY = p[1]; }); });
    maxY = Math.max(maxY * 1.18, 0.0008);

    ctx.fillStyle = '#c6d6e3';
    ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(o.title, x + 12, y + 18);

    /* 网格 */
    ctx.strokeStyle = '#1c2b36';
    ctx.lineWidth = 1;
    for(var i = 0; i <= 4; i++){
      var gy = y + padT + ih * i / 4;
      ctx.beginPath(); ctx.moveTo(x + padL, gy); ctx.lineTo(x + padL + iw, gy); ctx.stroke();
    }
    for(var j = 0; j <= 4; j++){
      var gx = x + padL + iw * j / 4;
      ctx.beginPath(); ctx.moveTo(gx, y + padT); ctx.lineTo(gx, y + padT + ih); ctx.stroke();
    }

    /* 轴 */
    ctx.strokeStyle = '#3a5568';
    ctx.beginPath();
    ctx.moveTo(x + padL, y + padT); ctx.lineTo(x + padL, y + padT + ih);
    ctx.lineTo(x + padL + iw, y + padT + ih);
    ctx.stroke();

    ctx.fillStyle = '#7d93a6';
    ctx.font = '10.5px "Microsoft YaHei",sans-serif';
    ctx.fillText('0', x + padL - 12, y + padT + ih + 12);
    ctx.fillText(o.tMax.toFixed(0) + ' s', x + padL + iw - 26, y + padT + ih + 22);
    ctx.fillText(maxY.toFixed(maxY < 0.01 ? 4 : 2), x + 6, y + padT + 4);
    ctx.save();
    ctx.translate(x + 12, y + padT + ih / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(o.yLabel || 'c / (mol·L⁻¹)', -40, 0);
    ctx.restore();

    /* 曲线 */
    o.series.forEach(function(s){
      if(!s.data.length) return;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      s.data.forEach(function(p, i){
        var px = x + padL + (p[0] / o.tMax) * iw;
        var py = y + padT + ih - (p[1] / maxY) * ih;
        if(i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    /* 图例 */
    var lx = x + w - 14;
    o.series.forEach(function(s, i){
      ctx.fillStyle = s.color;
      ctx.fillRect(lx - 74, y + 32 + i * 15, 10, 3);
      ctx.fillStyle = '#9fb2c2';
      ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(s.name, lx - 60, y + 37 + i * 15);
    });
  };

  R4.prototype.roundRect = function(ctx, x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  /* ---------------- 面板 ---------------- */
  R4.prototype.buildUI = function(){
    if(this.syn){ this.buildSynthesisUI(); return; }
    if(this.cfg && (this.cfg.curve || this.cfg.quadrant || this.cfg.bars)){ this.buildGenericUI(); return; }
    var self = this, st = this.state;
    var ctrl = this.host.ctrl;
    ctrl.innerHTML = '';

    var c0 = UI.card('反应');
    c0.appendChild(UI.p('<b style="font-size:14px">' + this.rx.equation + '</b><br>' + this.rx.deltaHText));
    c0.appendChild(UI.note('初始：c(N₂O₄) = 0.10 mol·L⁻¹，c(NO₂) = 0；' + (this.rx.modelNote || '模型按真实 ΔH 计算 K 随温度的变化。')));
    ctrl.appendChild(c0);

    var c1 = UI.card('改变条件');
    var slider = UI.slider('温度 K', 273, 373, 1, st.T, function(v){
      self.shift('T', v);
      self.updateData();
    });
    c1.appendChild(slider);
    c1.appendChild(UI.buttons([
      { label:'加压（体积减半）', onClick:function(){ self.applyPressure(2); } },
      { label:'减压（体积加倍）', onClick:function(){ self.applyPressure(0.5); } },
      { label:st.catalyst ? '撤去催化剂' : '加入催化剂', onClick:function(){ self.shift('catalyst'); self.buildUI(); self.updateData(); } }
    ]));
    c1.appendChild(UI.note('加压后各组分浓度同时增大，Q 随之改变，平衡向气体分子数减少的方向移动。'));
    ctrl.appendChild(c1);

    /* 播放/暂停已上收到全站时间轴（TimelineController），模块不自带控件（D3'） */
    var c2 = UI.card('运行控制');
    c2.appendChild(UI.buttons([
      { label:'重置', cls:'ghost', onClick:function(){ self.reset(); self.buildUI(); } }
    ]));
    ctrl.appendChild(c2);
  };

  R4.prototype.updateData = function(){
    if(this.syn){ this.updateSynthesisData(); return; }
    if(this.genKind){
      var gd = this.host.data;
      gd.innerHTML = '';
      var gc = UI.card('图示数据');
      if(this.genKind === 'curve'){
        (this.gen.series || []).forEach(function(s){
          var last = (s.data || [])[s.data.length - 1] || [0,0];
          gc.appendChild(UI.kv(s.name, '末值 ' + (last[1]).toFixed(2)));
        });
      } else if(this.genKind === 'quadrant'){
        (this.gen.points || []).forEach(function(p){
          gc.appendChild(UI.kv(p.label, p.spontaneous ? 'ΔG < 0，自发' : 'ΔG > 0，非自发', p.spontaneous ? 'hl' : 'warn'));
        });
      } else {
        (this.gen.items || []).forEach(function(it){
          gc.appendChild(UI.kv(it.label, it.value + (this.gen.unit || '')));
        }, this);
      }
      this.host.data.appendChild(gc);
      return;
    }
    var r = this.rates(), st = this.state, data = this.host.data;
    var Q = (st.b * st.b) / Math.max(st.a, 1e-9);
    var eq = Math.abs(r.vf - r.vr) < Math.max(r.vf, r.vr) * 0.02;
    data.innerHTML = '';

    var c1 = UI.card('平衡常数与速率');
    c1.appendChild(UI.p('<b>K = c²(NO₂) / c(N₂O₄)</b>'));
    c1.appendChild(UI.kvBox([
      { k:'当前温度', v: st.T + ' K' },
      { k:'K（由 k正/k逆 得到）', v:r.K.toFixed(4), cls:'hl' },
      { k:'浓度商 Q', v:Q.toFixed(4) },
      { k:'v(正)', v:r.vf.toFixed(5) },
      { k:'v(逆)', v:r.vr.toFixed(5) },
      { k:'状态', v:(eq ? '已达平衡（v正 = v逆）' : (Q < r.K ? '未平衡，向正反应方向移动' : '未平衡，向逆反应方向移动')), cls:(eq ? 'hl' : 'warn') }
    ]));
    data.appendChild(c1);

    var c2 = UI.card('当前浓度');
    c2.appendChild(UI.kvBox([
      { k:'c(N₂O₄)', v:st.a.toFixed(4) + ' mol·L⁻¹' },
      { k:'c(NO₂)', v:st.b.toFixed(4) + ' mol·L⁻¹' },
      { k:'模拟时间', v:st.t.toFixed(1) + ' s' }
    ]));
    data.appendChild(c2);

    var c3 = UI.card('勒夏特列原理');
    c3.appendChild(UI.p('改变影响平衡的一个条件，平衡就向<b>能够减弱这种改变</b>的方向移动。'));
    c3.appendChild(UI.note('升温 → 吸热方向；加压 → 气体分子数减少的方向；催化剂只改变达到平衡所需的时间，不移动平衡。'));
    data.appendChild(c3);
  };


  /* ============================================================
     模式二：焓变能量图（反应热）
     ============================================================ */
  R4.prototype.initProfile = function(){
    this.prof = { case:0, playing:false };
    this.buildProfileUI();
    this.updateProfileData();
  };

  R4.prototype.profileCase = function(){ return this.cfg.profile.cases[this.prof.case]; };

  R4.prototype.drawProfile = function(){
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    if(!w || !h) return;
    var dpr = canvas.width / Math.max(w, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var kase = this.profileCase();
    var padL = 78, padR = 46, padT = 54, padB = 74;
    var iw = w - padL - padR, ih = h - padT - padB;

    if(kase.steps){ this.drawHess(ctx, kase, padL, padT, iw, ih); return; }

    var left = kase.reactant, right = kase.product;
    var peakE = Math.max(left.energy, right.energy) + kase.ea;
    var eMin = Math.min(left.energy, right.energy) - 40;
    var eMax = peakE + 30;
    var yOf = function(e){ return padT + ih - (e - eMin) / (eMax - eMin) * ih; };
    var xOf = function(t){ return padL + t * iw; };

    /* 坐标轴 */
    ctx.strokeStyle = '#2b4356'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(padL - 18, padT - 16); ctx.lineTo(padL - 18, padT + ih + 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(padL - 24, padT - 8); ctx.lineTo(padL - 18, padT - 18); ctx.lineTo(padL - 12, padT - 8); ctx.stroke();
    ctx.fillStyle = '#7d93a6'; ctx.font = '11px "Microsoft YaHei",sans-serif';
    ctx.save(); ctx.translate(padL - 56, padT + 70); ctx.rotate(-Math.PI / 2);
    ctx.fillText('能量（kJ·mol⁻¹）', 0, 0); ctx.restore();
    ctx.fillText('反应进程', padL + iw - 54, padT + ih + 44);

    /* 反应物 / 生成物能级 */
    var yR = yOf(left.energy), yP = yOf(right.energy);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#5aa9e6';
    ctx.beginPath(); ctx.moveTo(xOf(0.02), yR); ctx.lineTo(xOf(0.30), yR); ctx.stroke();
    ctx.strokeStyle = '#e08a3c';
    ctx.beginPath(); ctx.moveTo(xOf(0.70), yP); ctx.lineTo(xOf(0.98), yP); ctx.stroke();

    /* 过渡态曲线 */
    var peakT = 0.50;
    var yPeak = yOf(peakE);
    ctx.strokeStyle = '#f5a524'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xOf(0.30), yR);
    ctx.bezierCurveTo(xOf(0.38), yR, xOf(0.44), yPeak, xOf(peakT), yPeak);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(xOf(peakT), yPeak);
    ctx.bezierCurveTo(xOf(0.56), yPeak, xOf(0.62), yP, xOf(0.70), yP);
    ctx.stroke();

    /* 过渡态标注 */
    ctx.fillStyle = '#f5a524';
    ctx.beginPath(); ctx.arc(xOf(peakT), yPeak, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText('过渡态（活化络合物）', xOf(peakT) - 56, yPeak - 12);

    /* 活化能与 ΔH 标注 */
    this.arrowY(ctx, xOf(0.34), yPeak, yR, '#3fd0c0', '正反应活化能 Ea = ' + kase.ea + ' kJ·mol⁻¹', 'left');
    if(kase.reverseEa){
      this.arrowY(ctx, xOf(0.66), yPeak, yP, '#9f7bff', '逆反应活化能 ' + kase.reverseEa + ' kJ·mol⁻¹', 'right');
    }
    var dH = right.energy - left.energy;
    this.arrowY(ctx, xOf(0.90), yR, yP, '#ffd166', 'ΔH = ' + (dH > 0 ? '+' : '') + dH + ' kJ·mol⁻¹', 'right');

    /* 文字标签 */
    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(left.formula, xOf(0.02), yR - 10);
    ctx.fillStyle = '#e0b48a';
    ctx.fillText(right.formula, xOf(0.70), yP - 10);

    ctx.fillStyle = kase.exo ? '#3fd0c0' : '#ff9f43';
    ctx.font = '600 14px "Microsoft YaHei",sans-serif';
    ctx.fillText((kase.exo ? '放热反应' : '吸热反应') + '　ΔH ' + (dH > 0 ? '> 0' : '< 0'), padL + 12, padT - 20);
    ctx.fillStyle = '#93a4b5'; ctx.font = '12px "Microsoft YaHei",sans-serif';
    ctx.fillText(kase.note || '', padL + 12, padT + 2);
  };

  /* 纵向双箭头 + 文字 */
  R4.prototype.arrowY = function(ctx, x, y1, y2, color, text, side){
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
    var dir = y2 > y1 ? 1 : -1;
    [y1, y2].forEach(function(y){
      var d = (y === y1) ? -dir : dir;
      ctx.beginPath();
      ctx.moveTo(x, y + d * 6);
      ctx.lineTo(x - 4, y);
      ctx.lineTo(x + 4, y);
      ctx.closePath(); ctx.fill();
    });
    ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(text, side === 'left' ? x + 8 : x + 8, (y1 + y2) / 2 + 4);
  };

  /* 盖斯定律：多步路径 vs 一步完成 */
  R4.prototype.drawHess = function(ctx, kase, padL, padT, iw, ih){
    var steps = kase.steps;
    var energies = steps.map(function(s){ return s.energy; });
    var eMin = Math.min.apply(null, energies) - 30;
    var eMax = Math.max.apply(null, energies) + 40;
    var yOf = function(e){ return padT + ih - (e - eMin) / (eMax - eMin) * ih; };

    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(kase.title || '盖斯定律', padL, padT - 22);

    var barW = iw * 0.42;
    steps.forEach(function(s, i){
      var y = yOf(s.energy);
      var x = padL + 10 + i * (iw * 0.52 / Math.max(steps.length - 1, 1));
      ctx.strokeStyle = i === 0 ? '#5aa9e6' : (i === steps.length - 1 ? '#e08a3c' : '#7aa2ff');
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + barW, y); ctx.stroke();
      ctx.fillStyle = '#c6d6e3'; ctx.font = '12px "Microsoft YaHei",sans-serif';
      ctx.fillText(s.formula, x, y - 9);
      ctx.fillStyle = '#8aa0b2'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(s.energy + ' kJ·mol⁻¹', x, y + 16);
    });

    /* 分步箭头 */
    for(var i = 1; i < steps.length; i++){
      var y1 = yOf(steps[i - 1].energy), y2 = yOf(steps[i].energy);
      var x = padL + 30 + (i - 1) * (iw * 0.52 / Math.max(steps.length - 1, 1));
      ctx.strokeStyle = '#3fd0c0'; ctx.fillStyle = '#3fd0c0'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x + 26, y2); ctx.stroke();
      var dH = steps[i].energy - steps[i - 1].energy;
      ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText('ΔH' + i + ' = ' + dH, x + 32, (y1 + y2) / 2);
    }

    /* 一步完成（虚线） */
    if(kase.direct){
      var ya = yOf(steps[0].energy), yb = yOf(steps[steps.length - 1].energy);
      var xa = padL + 10 + barW + 20, xb = padL + iw * 0.52;
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(xa, ya);
      ctx.bezierCurveTo(xa + 90, ya + (yb - ya) * 0.25, xb - 40, yb - 20, xb, yb);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd166'; ctx.font = '600 12px "Microsoft YaHei",sans-serif';
      ctx.fillText(kase.direct.text, xa + 8, ya + (yb - ya) * 0.42);
    }

    ctx.fillStyle = '#93a4b5'; ctx.font = '12px "Microsoft YaHei",sans-serif';
    var txt = kase.note || '';
    var maxW = iw;
    ctx.fillText(txt, padL, padT + ih + 22);
  };

  R4.prototype.buildProfileUI = function(){
    var self = this, ctrl = this.host.ctrl;
    ctrl.innerHTML = '';
    var c0 = UI.card('反应体系');
    c0.appendChild(UI.seg(this.cfg.profile.cases.map(function(c, i){ return { key:String(i), label:c.short || ('情形 ' + (i + 1)) }; }),
      String(this.prof.case), function(k){
        self.prof.case = parseInt(k, 10);
        self.buildProfileUI();
        self.updateProfileData();
      }));
    var kase = this.profileCase();
    c0.appendChild(UI.p('<b>' + (kase.equation || '') + '</b><br>' + (kase.desc || '')));
    ctrl.appendChild(c0);

    var c1 = UI.card('读图要点');
    c1.appendChild(UI.p('① 反应物与生成物的<b>能量差</b>就是 ΔH：生成物更低 → 放热（ΔH < 0）；更高 → 吸热（ΔH > 0）。<br>' +
      '② 从反应物到过渡态需要吸收的能量叫<b>活化能</b>；<br>' +
      '③ ΔH = 正反应活化能 − 逆反应活化能。'));
    c1.appendChild(UI.note('催化剂通过降低活化能加快反应，但反应物与生成物的能量差（ΔH）不变，所以 ΔH 只由始态和终态决定。'));
    ctrl.appendChild(c1);
  };

  R4.prototype.updateProfileData = function(){
    var kase = this.profileCase(), data = this.host.data;
    data.innerHTML = '';
    var c = UI.card('能量数据');
    if(kase.steps){
      c.appendChild(UI.table(['步骤', '反应', 'ΔH'], kase.steps.map(function(s, i){
        return i === 0 ? ['起点', s.formula, s.energy + ''] : ['第 ' + i + ' 步', s.formula, s.energy + ''];
      })));
      var total = kase.steps[kase.steps.length - 1].energy - kase.steps[0].energy;
      c.appendChild(UI.kvBox([{ k:'总 ΔH', v: total + ' kJ·mol⁻¹', cls:'hl' }]));
      c.appendChild(UI.note('盖斯定律：无论一步完成还是分几步完成，反应的焓变总和相同。'));
    } else {
      var dH = kase.product.energy - kase.reactant.energy;
      c.appendChild(UI.kvBox([
        { k:'反应物能量', v: kase.reactant.energy + ' kJ·mol⁻¹' },
        { k:'生成物能量', v: kase.product.energy + ' kJ·mol⁻¹' },
        { k:'ΔH', v: (dH > 0 ? '+' : '') + dH + ' kJ·mol⁻¹', cls:'hl' },
        { k:'正反应活化能', v: kase.ea + ' kJ·mol⁻¹' },
        { k:'逆反应活化能', v: (kase.reverseEa || '—') + (kase.reverseEa ? ' kJ·mol⁻¹' : '') }
      ]));
      c.appendChild(UI.note('ΔH = 正反应活化能 − 逆反应活化能。'));
    }
    data.appendChild(c);
  };

  /* ============================================================
     模式三：碰撞理论粒子动画（化学反应速率）
     ============================================================ */
  R4.prototype.initCollision = function(){
    var c = this.cfg.collision || {};
    var st0 = this.host.stage;
    this.col = {
      T:298, conc:1, catalyst:false,
      parts:[], flashes:[],
      box:{ w:(st0 && st0.clientWidth) || 1000, h:(st0 && st0.clientHeight) || 600 },
      collisions:0, effective:0, rateAcc:0, rateT:0, effPerSec:0, colPerSec:0
    };
    this.buildCollisionUI();
    this.updateCollisionData();
  };

  R4.prototype.kRel = function(){
    var c = this.cfg.collision;
    var T = this.col.T;
    var k = Math.exp(-c.Ea * 1000 / R * (1 / T - 1 / 298));
    if(this.col.catalyst) k *= Math.exp(c.catalystDelta * 1000 / (R * T));
    return k;
  };

  R4.prototype.initParticles = function(){
    var box = this.col.box || { w:1000, h:600 };
    var n = Math.round(16 * this.col.conc);
    var parts = [];
    var rand = U.seedRand(1234567);
    for(var i = 0; i < n; i++){
      parts.push({
        x: rand() * box.w, y: rand() * box.h,
        vx: (rand() - 0.5) * 2, vy: (rand() - 0.5) * 2, r: 9
      });
    }
    this.col.parts = parts;
  };

  R4.prototype.stepCollision = function(dt){
    var c = this.col, cfg = this.cfg.collision;
    if(!c.box) c.box = { w:1000, h:600 };
    if(!c.parts.length) this.initParticles();
    var box = c.box;
    var speed = Math.sqrt(c.T / 298) * (c.catalyst ? 1.12 : 1) * 150;
    var parts = c.parts;
    for(var i = 0; i < parts.length; i++){
      var p = parts[i];
      var l = Math.hypot(p.vx, p.vy) || 1;
      p.x += p.vx / l * speed * dt;
      p.y += p.vy / l * speed * dt;
      if(p.x < p.r || p.x > box.w - p.r){ p.vx *= -1; p.x = Math.max(p.r, Math.min(box.w - p.r, p.x)); }
      if(p.y < p.r || p.y > box.h - p.r){ p.vy *= -1; p.y = Math.max(p.r, Math.min(box.h - p.r, p.y)); }
    }

    var pEff = Math.min(0.92, 0.06 * this.kRel());
    for(var a = 0; a < parts.length; a++){
      for(var b = a + 1; b < parts.length; b++){
        var A = parts[a], B = parts[b];
        var dx = A.x - B.x, dy = A.y - B.y;
        var d = Math.hypot(dx, dy);
        if(d > 0 && d < A.r + B.r && !A.cool && !B.cool){
          A.cool = B.cool = 0.25;
          var tmp = A.vx; A.vx = B.vx; B.vx = tmp;
          tmp = A.vy; A.vy = B.vy; B.vy = tmp;
          c.collisions++;
          var eff = Math.random() < pEff;
          if(eff) c.effective++;
          c.flashes.push({ x:(A.x + B.x) / 2, y:(A.y + B.y) / 2, t:0, eff:eff });
          if(c.flashes.length > 60) c.flashes.shift();
        }
      }
    }
    for(var k = 0; k < parts.length; k++){
      if(parts[k].cool){ parts[k].cool -= dt; if(parts[k].cool <= 0) parts[k].cool = 0; }
    }
    for(var f = 0; f < c.flashes.length; f++) c.flashes[f].t += dt;

    c.rateT += dt;
    if(c.rateT >= 1){
      c.effPerSec = c.effective - (c._lastEff || 0);
      c.colPerSec = c.collisions - (c._lastCol || 0);
      c._lastEff = c.effective;
      c._lastCol = c.collisions;
      c.rateT = 0;
    }
  };

  R4.prototype.drawCollision = function(){
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    if(!w || !h) return;
    var dpr = canvas.width / Math.max(w, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var padL = 26, padR = 26, padT = 58, padB = 76;
    var bw = w - padL - padR, bh = h - padT - padB;
    this.col.box = { w: bw, h: bh };

    /* 容器 */
    ctx.fillStyle = 'rgba(13,21,29,0.9)';
    ctx.strokeStyle = '#2b4356';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    rr(ctx, padL, padT, bw, bh, 10);
    ctx.fill(); ctx.stroke();

    /* 粒子（坐标已按上一次 box 归一化，这里按比例缩放） */
    var parts = this.col.parts;
    var sx = bw / Math.max(this.col.lastBoxW || bw, 1), sy = bh / Math.max(this.col.lastBoxH || bh, 1);
    if(Math.abs(sx - 1) > 0.01 || Math.abs(sy - 1) > 0.01){
      parts.forEach(function(p){ p.x *= sx; p.y *= sy; });
      this.col.flashes.forEach(function(f){ f.x *= sx; f.y *= sy; });
    }
    this.col.lastBoxW = bw; this.col.lastBoxH = bh;

    parts.forEach(function(p){
      ctx.beginPath();
      ctx.arc(padL + p.x, padT + p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.cool ? '#cfe9ff' : '#5aa9e6';
      ctx.fill();
      ctx.strokeStyle = 'rgba(180,220,255,.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    this.col.flashes.forEach(function(f){
      if(f.t > 0.55) return;
      var k = 1 - f.t / 0.55;
      ctx.beginPath();
      ctx.arc(padL + f.x, padT + f.y, 4 + (1 - k) * 16, 0, Math.PI * 2);
      ctx.strokeStyle = f.eff ? 'rgba(255,209,102,' + k + ')' : 'rgba(140,160,180,' + k * 0.7 + ')';
      ctx.lineWidth = f.eff ? 2.4 : 1.2;
      ctx.stroke();
    });

    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText('碰撞理论：有效碰撞（金色闪光）与无效碰撞（灰色闪光）', padL, padT - 26);
    ctx.fillStyle = '#93a4b5'; ctx.font = '12px "Microsoft YaHei",sans-serif';
    ctx.fillText('温度 ' + this.col.T + ' K　浓度 ×' + this.col.conc.toFixed(1) + (this.col.catalyst ? '　催化剂：开' : ''), padL, padT - 8);
    ctx.fillText('粒子数：' + parts.length + '　每秒碰撞 ' + this.col.colPerSec + ' 次　每秒有效碰撞 ' + this.col.effPerSec + ' 次', padL, padT + bh + 20);

    /* 有效碰撞率条 */
    var frac = Math.min(1, 0.06 * this.kRel());
    var barW = Math.min(260, bw * 0.5);
    var bx = padL, by = padT + bh + 30;
    ctx.fillStyle = '#16232e';
    rr(ctx, bx, by, barW, 10, 5); ctx.fill();
    ctx.fillStyle = '#ffd166';
    rr(ctx, bx, by, Math.max(3, barW * frac), 10, 5); ctx.fill();
    ctx.fillStyle = '#93a4b5'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText('有效碰撞比例（动画已按比例放大，便于观察）', bx + barW + 10, by + 9);
  };

  R4.prototype.buildCollisionUI = function(){
    var self = this, ctrl = this.host.ctrl;
    ctrl.innerHTML = '';

    var c0 = UI.card('碰撞条件');
    c0.appendChild(UI.p('只有<b>能量足够高</b>的分子相互碰撞（有效碰撞）才能发生反应；升高温度、使用催化剂都能提高活化分子百分数。'));
    ctrl.appendChild(c0);

    var c1 = UI.card('变量');
    var sl = UI.slider('温度 K', 273, 373, 1, this.col.T, function(v){
      self.col.T = v;
      self.updateCollisionData();
    });
    c1.appendChild(sl);
    var sl2 = UI.slider('浓度 ×', 0.5, 2, 0.1, this.col.conc, function(v){
      self.col.conc = v;
      self.col.parts = [];
      self.initParticles();
      self.updateCollisionData();
    });
    c1.appendChild(sl2);
    var b = UI.el('button', 'btn' + (this.col.catalyst ? ' on' : ''), this.col.catalyst ? '催化剂：已加入' : '加入催化剂');
    b.type = 'button';
    b.addEventListener('click', function(){
      self.col.catalyst = !self.col.catalyst;
      self.buildCollisionUI();
      self.updateCollisionData();
    });
    c1.appendChild(b);
    c1.appendChild(UI.note('催化剂使活化能降低 ' + (this.cfg.collision.catalystDelta) + ' kJ·mol⁻¹，活化分子百分数显著增大。'));
    ctrl.appendChild(c1);
  };

  R4.prototype.updateCollisionData = function(){
    var data = this.host.data;
    data.innerHTML = '';
    var c = UI.card('定量读数');
    var krel = this.kRel();
    c.appendChild(UI.kvBox([
      { k:'温度', v: this.col.T + ' K' },
      { k:'相对速率 k(T)/k(298)', v: krel.toFixed(2) + ' 倍', cls:'hl' },
      { k:'活化能', v: (this.cfg.collision.Ea) + ' kJ·mol⁻¹' },
      { k:'粒子数（浓度）', v: String(this.col.parts.length) },
      { k:'每秒碰撞次数', v: String(this.col.colPerSec) },
      { k:'每秒有效碰撞', v: String(this.col.effPerSec), cls:'hl' }
    ]));
    c.appendChild(UI.note('升温 → 活化分子百分数增大 → 有效碰撞增多 → 反应加快；增大浓度 → 单位体积粒子数增多 → 碰撞次数增多；催化剂 → 降低活化能 → 活化分子百分数增大。'));
    data.appendChild(c);

    var c2 = UI.card('三种变量如何影响速率');
    c2.appendChild(UI.table(['变量','活化分子百分数','每秒有效碰撞','结论'], [
      ['升高温度','增大','增多','速率加快'],
      ['增大浓度','不变','增多','速率加快'],
      ['加入催化剂','增大','增多','速率加快']
    ]));
    data.appendChild(c2);
  };



  /* ============================================================
     通用二维模式：曲线 / 四象限 / 条形（P2 清单三复用）
     ============================================================ */
  R4.prototype.initGeneric = function(cfg){
    this.gen = cfg.curve || cfg.quadrant || cfg.bars;
    this.genKind = cfg.curve ? 'curve' : (cfg.quadrant ? 'quadrant' : 'bars');
    this.buildUI();
    this.host.setStageMode('2d');
    var self = this;
    this.host.onFrame(function(){ self.drawGeneric(); });
    this.updateData();
  };

  R4.prototype.drawGeneric = function(){
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    if(!w || !h) return;
    var dpr = canvas.width / Math.max(w, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if(this.genKind === 'curve') this.drawCurve(ctx, w, h, this.gen);
    else if(this.genKind === 'quadrant') this.drawQuadrant(ctx, w, h, this.gen);
    else this.drawBars(ctx, w, h, this.gen);
  };

  R4.prototype.drawCurve = function(ctx, w, h, g){
    var padL = 72, padR = 34, padT = 52, padB = 58;
    var iw = w - padL - padR, ih = h - padT - padB;
    var X = function(v){ return padL + (v - g.xMin) / (g.xMax - g.xMin) * iw; };
    var Y = function(v){ return padT + ih - (v - g.yMin) / (g.yMax - g.yMin) * ih; };

    ctx.strokeStyle = '#22323f'; ctx.lineWidth = 1;
    for(var i = 0; i <= 5; i++){
      var gy = padT + ih * i / 5;
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + iw, gy); ctx.stroke();
      ctx.fillStyle = '#7d93a6'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText((g.yMax - (g.yMax - g.yMin) * i / 5).toFixed(g.yDigits == null ? 1 : g.yDigits), 22, gy + 4);
    }
    ctx.strokeStyle = '#3a5568';
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ih); ctx.lineTo(padL + iw, padT + ih); ctx.stroke();
    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(g.title || '', padL - 30, 26);
    ctx.fillStyle = '#7d93a6'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(g.xLabel || '', padL + iw - 40, padT + ih + 32);
    ctx.save(); ctx.translate(20, padT + ih / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText(g.yLabel || '', -34, 0); ctx.restore();

    (g.vlines || []).forEach(function(vl){
      ctx.strokeStyle = vl.color || '#ff9f43';
      ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(X(vl.x), padT); ctx.lineTo(X(vl.x), padT + ih); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = vl.color || '#ff9f43';
      ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(vl.text, X(vl.x) + 4, padT + 14);
    });

    (g.series || []).forEach(function(s){
      ctx.strokeStyle = s.color; ctx.lineWidth = 2;
      ctx.beginPath();
      (s.data || []).forEach(function(p, k){
        var px = X(p[0]), py = Y(p[1]);
        if(k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    (g.markers || []).forEach(function(m){
      ctx.fillStyle = m.color || '#ffd166';
      ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c6d6e3'; ctx.font = '10.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(m.text, X(m.x) + 7, Y(m.y) - 7);
    });

    if(g.note){
      ctx.fillStyle = '#8aa0b2'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(g.note, padL, h - 18);
    }
  };

  R4.prototype.drawQuadrant = function(ctx, w, h, g){
    var padL = 84, padR = 40, padT = 54, padB = 62;
    var iw = w - padL - padR, ih = h - padT - padB;
    var cx = padL + iw / 2, cy = padT + ih / 2;
    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(g.title || '', padL - 40, 28);

    var quads = [
      { x:padL, y:padT, w:iw/2, h:ih/2, lines:['ΔH<0，ΔS>0','任意温度自发'], color:'rgba(63,208,192,.12)', label:'#7ff0df' },
      { x:cx, y:padT, w:iw/2, h:ih/2, lines:['ΔH>0，ΔS>0','高温自发'], color:'rgba(245,165,36,.10)', label:'#f5c06a' },
      { x:padL, y:cy, w:iw/2, h:ih/2, lines:['ΔH<0，ΔS<0','低温自发'], color:'rgba(122,162,255,.10)', label:'#9fbaff' },
      { x:cx, y:cy, w:iw/2, h:ih/2, lines:['ΔH>0，ΔS<0','任意温度非自发'], color:'rgba(242,99,125,.10)', label:'#ff9db0' }
    ];
    quads.forEach(function(q){
      ctx.fillStyle = q.color; ctx.fillRect(q.x, q.y, q.w, q.h);
      ctx.strokeStyle = 'rgba(60,90,110,.5)'; ctx.strokeRect(q.x, q.y, q.w, q.h);
      ctx.fillStyle = q.label; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      q.lines.forEach(function(line, i){ ctx.fillText(line, q.x + 12, q.y + 22 + i * 17); });
    });
    ctx.strokeStyle = '#3a5568'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(padL, cy); ctx.lineTo(padL + iw, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, padT + ih); ctx.stroke();
    ctx.fillStyle = '#7d93a6'; ctx.font = '12px "Microsoft YaHei",sans-serif';
    ctx.fillText('ΔH →', padL + iw - 34, cy - 6);
    ctx.fillText('↑ ΔS', cx + 6, padT + 14);
    ctx.fillText('ΔH < 0', padL + 6, cy + 16);
    ctx.fillText('ΔH > 0', cx + 6, cy + 16);

    (g.points || []).forEach(function(p){
      var x = cx + (p.h / g.hMax) * (iw / 2 - 20);
      var y = cy - (p.s / g.sMax) * (ih / 2 - 20);
      ctx.fillStyle = p.spontaneous ? '#3fd0c0' : '#f2637d';
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dbe8f2'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(p.label, x + 8, y + 4);
    });
    if(g.note){
      ctx.fillStyle = '#8aa0b2'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(g.note, padL - 40, h - 16);
    }
  };

  R4.prototype.drawBars = function(ctx, w, h, g){
    var padL = 150, padR = 40, padT = 56, padB = 54;
    var iw = w - padL - padR;
    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(g.title || '', 24, 28);
    ctx.fillStyle = '#93a4b5'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(g.subtitle || '', 24, 48);

    var maxV = 0;
    (g.items || []).forEach(function(it){ maxV = Math.max(maxV, Math.abs(it.value)); });
    maxV = maxV * 1.15 || 1;
    var rowH = Math.min(38, (h - padT - padB) / Math.max((g.items || []).length, 1));
    (g.items || []).forEach(function(it, i){
      var y = padT + i * rowH;
      ctx.fillStyle = '#c6d6e3'; ctx.font = '12px "Microsoft YaHei",sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(it.label, padL - 14, y + rowH / 2 + 4);
      ctx.textAlign = 'left';
      var bw = Math.abs(it.value) / maxV * iw;
      ctx.fillStyle = it.color || (it.value >= 0 ? '#3fd0c0' : '#f2637d');
      rr(ctx, padL, y + rowH / 2 - 9, Math.max(3, bw), 18, 5);
      ctx.fill();
      ctx.fillStyle = '#dbe8f2'; ctx.font = '600 11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText((it.value > 0 ? '+' : '') + it.value + (g.unit || '') + (it.note ? '  ' + it.note : ''), padL + bw + 8, y + rowH / 2 + 4);
    });

    if(g.total){
      var ty = padT + (g.items || []).length * rowH + 18;
      ctx.fillStyle = '#ffd166'; ctx.font = '600 14px "Microsoft YaHei",sans-serif';
      ctx.fillText(g.total.label + ' = ' + g.total.value + (g.unit || ''), padL, ty);
    }
    if(g.note){
      ctx.fillStyle = '#8aa0b2'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(g.note, 24, h - 18);
    }
  };

  R4.prototype.buildGenericUI = function(){
    var self = this, ctrl = this.host.ctrl;
    ctrl.innerHTML = '';
    var c0 = UI.card('图示说明');
    c0.appendChild(UI.p(this.cfg.brief || ''));
    ctrl.appendChild(c0);
    var c1 = UI.card('读图要点');
    (this.cfg.points || []).forEach(function(p){ c1.appendChild(UI.p(p)); });
    ctrl.appendChild(c1);
  };


  /* ============================================================
     工业合成氨：温度 / 压强 / 催化剂三参数联动
     Kp 由 723 K 的参考值 0.01 bar⁻² 与 ΔH = −92.4 kJ·mol⁻¹ 经温度关系外推
     ============================================================ */
  R4.prototype.initSynthesis = function(cfg){
    this.syn = { T:723, P:200, catalyst:true };
    this.synCfg = cfg.synthesis;
    this.host.setStageMode('2d');
    this.buildUI();
    var self = this;
    this.host.onFrame(function(){ self.drawSynthesis(); });
    this.updateData();
  };

  R4.prototype.Kp = function(T){
    var dH = -92400;             /* J·mol⁻¹（放热） */
    return 0.01 * Math.exp(-dH / 8.314 * (1 / T - 1 / 723));
  };

  R4.prototype.conversion = function(T, P){
    var Kp = this.Kp(T);
    var f = function(x){
      return 4 * x * x * Math.pow(4 - 2 * x, 2) / (27 * Math.pow(1 - x, 4)) - Kp * P * P;
    };
    var lo = 0, hi = 0.985;
    for(var i = 0; i < 60; i++){
      var mid = (lo + hi) / 2;
      if(f(mid) < 0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };

  R4.prototype.rateRel = function(T){
    var Ea = 200000;
    var k = Math.exp(-Ea / 8.314 * (1 / T - 1 / 723));
    return this.syn.catalyst ? k * 10 : k;
  };

  R4.prototype.drawSynthesis = function(){
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    if(!w || !h) return;
    var dpr = canvas.width / Math.max(w, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var narrow = w < 760;
    var pw = narrow ? w - 40 : (w - 56) / 2;
    var ph = narrow ? (h - 56 - 14) / 2 : h - 56;
    var panels = [
      { x:20, y:44, w:pw, h:ph, title:'平衡转化率随温度的变化', yLabel:'转化率 / %', maxY:100,
        fn:(T) => this.conversion(T, this.syn.P) * 100, marker:this.conversion(this.syn.T, this.syn.P) * 100, color:'#3fd0c0' },
      { x:narrow ? 20 : 36 + pw, y:narrow ? 44 + ph + 14 : 44, w:pw, h:ph,
        title:'相对反应速率随温度的变化', yLabel:'相对速率', maxY:null,
        fn:(T) => this.rateRel(T), marker:this.rateRel(this.syn.T), color:'#f5a524' }
    ];

    panels.forEach(function(p){
      var padL = 54, padR = 18, padT = 30, padB = 34;
      var iw = p.w - padL - padR, ih = p.h - padT - padB;
      ctx.fillStyle = 'rgba(13,21,29,0.9)';
      rr(ctx, p.x, p.y, p.w, p.h, 10); ctx.fill();
      ctx.strokeStyle = '#24333f'; ctx.lineWidth = 1;
      rr(ctx, p.x, p.y, p.w, p.h, 10); ctx.stroke();

      ctx.fillStyle = '#c6d6e3'; ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(p.title, p.x + 12, p.y + 18);

      var T0 = 500, T1 = 800;
      var maxY = p.maxY;
      if(!maxY){
        var mv = 0;
        for(var T = T0; T <= T1; T += 5) mv = Math.max(mv, p.fn(T));
        maxY = mv * 1.15 || 1;
      }
      var X = function(T){ return p.x + padL + (T - T0) / (T1 - T0) * iw; };
      var Y = function(v){ return p.y + padT + ih - Math.min(v / maxY, 1) * ih; };

      /* 实际最优区间 */
      ctx.fillStyle = 'rgba(63,208,192,0.08)';
      ctx.fillRect(X(673), p.y + padT, X(773) - X(673), ih);
      ctx.fillStyle = '#7ff0df';
      ctx.font = '10.5px "Microsoft YaHei",sans-serif';
      ctx.fillText('实际最优区间', X(678), p.y + padT + 12);

      /* 网格与坐标轴 */
      ctx.strokeStyle = '#1c2b36';
      for(var i = 0; i <= 4; i++){
        var gy = p.y + padT + ih * i / 4;
        ctx.beginPath(); ctx.moveTo(p.x + padL, gy); ctx.lineTo(p.x + padL + iw, gy); ctx.stroke();
      }
      ctx.strokeStyle = '#3a5568';
      ctx.beginPath();
      ctx.moveTo(p.x + padL, p.y + padT); ctx.lineTo(p.x + padL, p.y + padT + ih);
      ctx.lineTo(p.x + padL + iw, p.y + padT + ih); ctx.stroke();
      ctx.fillStyle = '#7d93a6'; ctx.font = '10.5px "Microsoft YaHei",sans-serif';
      ctx.fillText('500 K', p.x + padL - 8, p.y + padT + ih + 16);
      ctx.fillText('800 K', p.x + padL + iw - 26, p.y + padT + ih + 16);
      ctx.fillText(String(Math.round(maxY)), p.x + 18, p.y + padT + 4);
      ctx.fillText('0', p.x + padL - 10, p.y + padT + ih + 16);

      /* 曲线 */
      ctx.strokeStyle = p.color; ctx.lineWidth = 2;
      ctx.beginPath();
      var first = true;
      for(var T2 = T0; T2 <= T1; T2 += 5){
        var px = X(T2), py = Y(p.fn(T2));
        if(first){ ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
      }
      ctx.stroke();

      /* 当前温度的标记 */
      var mx = X(this.syn.T), my = Y(p.marker);
      ctx.strokeStyle = p.color; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mx, p.y + padT); ctx.lineTo(mx, p.y + padT + ih); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dbe8f2'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(Math.round(p.marker * 10) / 10 + (p.maxY ? '%' : ''), mx + 7, my - 6);
    }, this);
  };

  R4.prototype.buildSynthesisUI = function(){
    var self = this, ctrl = this.host.ctrl;
    ctrl.innerHTML = '';
    var c0 = UI.card('三参数');
    c0.appendChild(UI.slider('温度 K', 500, 800, 5, this.syn.T, function(v){ self.syn.T = v; self.updateData(); }));
    c0.appendChild(UI.slider('压强 bar', 50, 400, 10, this.syn.P, function(v){ self.syn.P = v; self.updateData(); }));
    var b = UI.el('button', 'btn' + (this.syn.catalyst ? ' on' : ''), this.syn.catalyst ? '催化剂：开（铁触媒）' : '催化剂：关');
    b.type = 'button';
    b.addEventListener('click', function(){ self.syn.catalyst = !self.syn.catalyst; self.buildUI(); self.updateData(); });
    c0.appendChild(b);
    ctrl.appendChild(c0);

    var c1 = UI.card('读图要点');
    c1.appendChild(UI.p('升温：速率上升，但平衡转化率<b>下降</b>（正反应放热）。<br>加压：转化率上升，但设备成本与能耗增加。<br>催化剂：只提高速率、缩短达到平衡的时间，<b>不改变转化率</b>。'));
    ctrl.appendChild(c1);
  };

  R4.prototype.updateSynthesisData = function(){
    var d = this.host.data;
    d.innerHTML = '';
    var x = this.conversion(this.syn.T, this.syn.P) * 100;
    var c = UI.card('当前条件');
    c.appendChild(UI.kvBox([
      { k:'温度', v:this.syn.T + ' K（' + Math.round(this.syn.T - 273) + ' ℃）' },
      { k:'压强', v:this.syn.P + ' bar ≈ ' + (this.syn.P / 10).toFixed(0) + ' MPa' },
      { k:'催化剂', v:this.syn.catalyst ? '铁触媒（开）' : '无' },
      { k:'平衡转化率', v:x.toFixed(1) + '%', cls:'hl' },
      { k:'相对速率', v:this.rateRel(this.syn.T).toFixed(2), cls:'hl' }
    ]));
    c.appendChild(UI.note('模型：Kp 以 723 K 时 0.01 bar⁻² 为参考、按 ΔH = −92.4 kJ·mol⁻¹ 外推；活化能 200 kJ·mol⁻¹。'));
    d.appendChild(c);
  };

  R4.prototype.setView = function(){};
  R4.prototype.projection = function(){ return null; };
  R4.prototype.resize = function(){ this.draw(); };
  R4.prototype.dispose = function(){};

  CV.renderers = CV.renderers || {};
  CV.renderers.R4 = R4;
})();