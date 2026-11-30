/* ============================================================
   R3 · 轨道渲染器
   氢原子波函数真实采样：电子云概率密度（点云）与轨道轮廓（等值面），
   s / p / d 三种轨道，相位用两种颜色区分；另含构造原理能级填充动画。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var U = CV.util, UI = CV.ui;

  function radial(n, l, r){
    if(n === 1 && l === 0) return 2 * Math.exp(-r);
    if(n === 2 && l === 0) return (1 / (2 * Math.SQRT2)) * (2 - r) * Math.exp(-r / 2);
    if(n === 2 && l === 1) return (1 / (2 * Math.sqrt(6))) * r * Math.exp(-r / 2);
    if(n === 3 && l === 2) return (4 / (81 * Math.sqrt(30))) * r * r * Math.exp(-r / 3);
    return 0;
  }
  function angular(l, m, theta, phi){
    if(l === 0) return Math.sqrt(1 / (4 * Math.PI));
    if(l === 1 && m === 0) return Math.sqrt(3 / (4 * Math.PI)) * Math.cos(theta);
    if(l === 2 && m === 2) return Math.sqrt(15 / (16 * Math.PI)) * Math.sin(theta) * Math.sin(theta) * Math.cos(2 * phi);
    return 0;
  }
  function psi(o, r, theta, phi){ return radial(o.n, o.l, r) * angular(o.l, o.m, theta, phi); }

  function R3(host){
    this.host = host;
    this.group = new THREE.Group();
    this.mode = '3d';
    this.state = { view:'shape', orb:0, cloud:true, surface:true, element:2, playing:false, filled:0, t:0 };
    this._cache = {};
    this._cloudPts = null;
  }

  R3.prototype.id = 'R3';
  R3.prototype.label = '轨道渲染器';

  R3.prototype.mount = function(cfg){
    this.cfg = cfg;
    if(cfg.trend){ this.initTrend(cfg); return; }
    this.stage = this.host.stage;
    this.host.scene.add(this.group);
    this.state.element = 2;
    var self = this;
    this.host.onFrame(function(dt){ self.tick(dt); });
    this.buildUI();
    this.buildShape();
    CV.Engine.setView('iso', 0.01);
  };

  R3.prototype.orbital = function(){ return this.cfg.orbitals[this.state.orb]; };

  R3.prototype.tick = function(dt){
    if(this.state.view === 'levels') this.frameLevels(dt);
  };

  /* ---------------- 波函数数据（按轨道缓存，切换显示方式不重算） ---------------- */
  R3.prototype.getData = function(o){
    if(this._cache[o.key]) return this._cache[o.key];
    var thr = this.threshold(o);
    var grid = this.scanContour(o, thr);
    var cloud = this.sampleCloud(o, thr, grid.rScan);
    var d = { thr:thr, rScan:grid.rScan, shells:grid.shells, cloud:cloud };
    this._cache[o.key] = d;
    return d;
  };

  R3.prototype.threshold = function(o){
    var best = 0;
    for(var r = 0.05; r < 20; r += 0.1){
      var rr = radial(o.n, o.l, r);
      best = Math.max(best, rr * rr);
    }
    return best * 0.055;
  };

  /* 扫描全方向，得到等值面半径网格（最多两层壳，2s 有径向节面） */
  R3.prototype.scanContour = function(o, thr){
    var NT = 28, NP = 56, steps = 150, hi = 14;
    var shells = [], rScan = 0;
    for(var ti = 0; ti <= NT; ti++){
      var theta = Math.PI * ti / NT;
      for(var pj = 0; pj <= NP; pj++){
        var phi = Math.PI * 2 * pj / NP;
        var prev = null, found = [];
        for(var i = 1; i <= steps; i++){
          var r = 0.02 + (hi - 0.02) * i / steps;
          var p = psi(o, r, theta, phi);
          var f = p * p - thr;
          if(prev !== null && prev > 0 && f <= 0) found.push({ r:r, sign:p >= 0 ? 1 : -1 });
          prev = f;
        }
        for(var k = 0; k < 2; k++){
          if(!shells[k]) shells[k] = { rad:[], sign:[], filled:0 };
          var hit = found[k];
          shells[k].rad.push(hit ? hit.r : 0);
          shells[k].sign.push(hit ? hit.sign : 1);
          if(hit){ shells[k].filled++; if(k === 0) rScan = Math.max(rScan, hit.r); }
        }
      }
    }
    return { shells:shells, rScan:rScan || 6 };
  };

  R3.prototype.sampleCloud = function(o, thr, rScan){
    var rand = U.seedRand(20250601);
    var pmax = 0;
    for(var r = 0.05; r < 18; r += 0.08){
      var rr = radial(o.n, o.l, r);
      pmax = Math.max(pmax, rr * rr);
    }
    var pos = [], col = [], target = 4800, tries = 0, lim = rScan * 1.6;
    while(pos.length / 3 < target && tries < 200000){
      tries++;
      var u1 = rand(), u2 = rand(), u3 = rand();
      var theta = Math.acos(2 * u1 - 1);
      var phi = 2 * Math.PI * u2;
      var r2 = 0.08 + u3 * lim;
      var p = psi(o, r2, theta, phi);
      if(rand() > (p * p / pmax)) continue;
      pos.push(r2 * Math.sin(theta) * Math.cos(phi), r2 * Math.cos(theta), r2 * Math.sin(theta) * Math.sin(phi));
      var c = new THREE.Color(p >= 0 ? '#5fd8ff' : '#ff9f43');
      col.push(c.r, c.g, c.b);
    }
    return { pos:pos, col:col };
  };

  /* ---------------- 三维构建 ---------------- */
  R3.prototype.buildShape = function(){
    var self = this, o = this.orbital();
    CV.Engine.disposeGroup(this.group);
    this.group = new THREE.Group();
    this.host.scene.add(this.group);

    var d = this.getData(o);
    var scale = 2.4 / (d.rScan * 1.22);

    if(this.state.surface) this.buildSurface(o, d, scale);
    if(this.state.cloud) this.buildCloud(d, scale);

    CV.Engine.contentRadius = 2.9;
    this.mode = '3d';
    this.host.setStageMode('3d');
    this.updateData();
  };

  R3.prototype.buildSurface = function(o, d, scale){
    var self = this, NT = 28, NP = 56;
    d.shells.forEach(function(sh){
      if(sh.filled < 60) return; /* 壳层缺失（例如 2s 的内壳）就跳过 */
      var pos = [], col = [], idx = [];
      for(var k = 0; k < sh.rad.length; k++){
        var ti = Math.floor(k / (NP + 1)), pj = k % (NP + 1);
        var theta = Math.PI * ti / NT;
        var phi = Math.PI * 2 * pj / NP;
        var r = sh.rad[k] * scale;
        pos.push(r * Math.sin(theta) * Math.cos(phi), r * Math.cos(theta), r * Math.sin(theta) * Math.sin(phi));
        var c = new THREE.Color(sh.sign[k] > 0 ? '#3fd0c0' : '#ff9f43');
        col.push(c.r, c.g, c.b);
      }
      for(var ti2 = 0; ti2 < NT; ti2++){
        for(var pj2 = 0; pj2 < NP; pj2++){
          var a = ti2 * (NP + 1) + pj2, b = a + NP + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      var mat = new THREE.MeshStandardMaterial({
        vertexColors:true, transparent:true, opacity:0.17, side:THREE.DoubleSide,
        depthWrite:false, roughness:0.7, metalness:0.05
      });
      self.group.add(new THREE.Mesh(geo, mat));
    });
  };

  R3.prototype.buildCloud = function(d, scale){
    var pos = [], col = [];
    for(var i = 0; i < d.cloud.pos.length; i++){
      pos.push(d.cloud.pos[i] * scale);
      col.push(d.cloud.col[i]);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    var mat = new THREE.PointsMaterial({
      size:0.032, vertexColors:true, transparent:true, opacity:0.9,
      sizeAttenuation:true, depthWrite:false, blending:THREE.AdditiveBlending
    });
    this.group.add(new THREE.Points(geo, mat));
    this._cloudPts = pos;
  };

  /* ---------------- 能级图 ---------------- */
  R3.prototype.elementCfg = function(){ return this.cfg.elements[this.state.element]; };

  R3.prototype.startFill = function(){
    this.state.playing = true;
    this.state.filled = 0;
    this.state.t = 0;
  };

  R3.prototype.frameLevels = function(dt){
    var st = this.state;
    if(st.playing){
      st.t += dt;
      var total = this.elementCfg().z;
      st.filled = Math.min(total, Math.floor(st.t / 0.42));
      if(st.filled >= total) st.playing = false;
    }
    this.drawLevels();
  };

  R3.prototype.drawLevels = function(){
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    if(!w || !h) return;
    var dpr = canvas.width / Math.max(w, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var el = this.elementCfg(), levels = this.cfg.levels;
    var padL = Math.min(104, w * 0.22), padR = 26, padT = 46, padB = 74;
    var minY = levels[0].y, maxY = levels[levels.length - 1].y;
    var yOf = function(v){ return h - padB - (v - minY) / (maxY - minY) * (h - padT - padB); };

    ctx.strokeStyle = '#2b4356'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(26, padT - 12); ctx.lineTo(26, h - padB + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, padT - 4); ctx.lineTo(26, padT - 14); ctx.lineTo(32, padT - 4); ctx.stroke();
    ctx.fillStyle = '#7d93a6'; ctx.font = '11px "Microsoft YaHei",sans-serif';
    ctx.save(); ctx.translate(14, padT + 84); ctx.rotate(-Math.PI / 2);
    ctx.fillText('能量由低到高', 0, 0); ctx.restore();

    var filledLeft = this.state.filled, fillText = '';
    levels.forEach(function(lv){
      var y = yOf(lv.y);
      var boxes = Math.ceil(lv.cap / 2);
      var bw = Math.min(26, Math.max(14, (w - padL - padR) / 10));
      var gap = 4, startX = padL;
      var n = Math.min(filledLeft, lv.cap);
      filledLeft -= n;

      ctx.fillStyle = '#c9d9e6';
      ctx.font = '600 12px "Microsoft YaHei",sans-serif';
      ctx.fillText(lv.k, 40, y + 4);

      if(n > 0){
        var sup = ['','¹','²','³','⁴','⁵','⁶','⁷','⁸','⁹'];
        fillText += lv.k + (n <= 9 ? sup[n] : '¹⁰') + ' ';
      }

      for(var b = 0; b < boxes; b++){
        var x = startX + b * (bw + gap);
        ctx.strokeStyle = n > 0 ? '#3fd0c0' : '#2f4354';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x, y - bw / 2, bw, bw);
        ctx.fillStyle = '#ffd166';
        ctx.font = '600 ' + Math.max(11, bw * 0.6) + 'px "Microsoft YaHei",sans-serif';
        if(b < n) ctx.fillText('↑', x + bw * 0.22, y + 4);
        if(b + boxes < n) ctx.fillText('↓', x + bw * 0.52, y + 4);
      }

      ctx.strokeStyle = n > 0 ? '#3a6f7c' : '#233444';
      ctx.beginPath();
      ctx.moveTo(startX + boxes * (bw + gap) + 6, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }, this);

    ctx.fillStyle = '#3fd0c0';
    ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(el.name + '（' + el.key + '）', padL, 26);
    ctx.fillStyle = '#93a4b5';
    ctx.font = '12px "Microsoft YaHei",sans-serif';
    ctx.fillText('已填充 ' + Math.min(this.state.filled, el.z) + ' / ' + el.z + ' 个电子', padL + 90, 26);

    ctx.fillStyle = '#8aa0b2';
    ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText('按构造原理填充：' + (fillText || '—'), padL, h - 40);
    ctx.fillStyle = '#dbe8f2';
    ctx.font = '13px "Microsoft YaHei",sans-serif';
    ctx.fillText('电子排布式：' + el.write, padL, h - 20);
    if(el.note){
      ctx.fillStyle = '#7f95a6';
      ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(el.note, padL, h - 4);
    }
  };

  /* ---------------- 面板 ---------------- */
  R3.prototype.buildUI = function(){
    var self = this, st = this.state;
    var ctrl = this.host.ctrl;
    ctrl.innerHTML = '';
    if(this.trendCfg){
      var c0 = UI.card('图示说明');
      c0.appendChild(UI.p(this.cfg.brief || ''));
      (this.cfg.points || []).forEach(function(p){ c0.appendChild(UI.p(p)); });
      ctrl.appendChild(c0);
      return;
    }

    var c0 = UI.card('视图');
    c0.appendChild(UI.seg([
      { key:'shape', label:'轨道形状' },
      { key:'levels', label:'能级填充' }
    ], st.view, function(k){
      self.state.view = k;
      self.buildUI();
      if(k === 'levels'){
        self.mode = '2d';
        self.host.setStageMode('2d');
        CV.Engine.disposeGroup(self.group);
        self.group = new THREE.Group();
        self.startFill();
      } else {
        self.mode = '3d';
        self.buildShape();
      }
      self.updateData();
      if(CV.App && CV.App.buildThumbs) CV.App.buildThumbs();
    }));
    ctrl.appendChild(c0);

    if(st.view === 'shape'){
      var c1 = UI.card('轨道选择');
      var seg = UI.seg(this.cfg.orbitals.map(function(o, i){ return { key:String(i), label:o.key }; }),
        String(st.orb), function(k){
          self.state.orb = parseInt(k, 10);
          self.buildUI();
          self.buildShape();
        });
      c1.appendChild(seg);
      var o = this.orbital();
      c1.appendChild(UI.p('<b>' + o.name + '</b>　' + o.shape));
      c1.appendChild(UI.p(o.text));
      ctrl.appendChild(c1);

      var c2 = UI.card('显示方式');
      var b1 = UI.el('button', 'btn' + (st.cloud ? ' on' : ''), st.cloud ? '电子云概率密度：开' : '电子云概率密度：关');
      b1.type = 'button';
      b1.addEventListener('click', function(){ self.state.cloud = !self.state.cloud; self.buildUI(); self.buildShape(); });
      c2.appendChild(b1);
      var b2 = UI.el('button', 'btn' + (st.surface ? ' on' : ''), st.surface ? '轨道轮廓：开' : '轨道轮廓：关');
      b2.type = 'button';
      b2.style.marginTop = '6px';
      b2.addEventListener('click', function(){ self.state.surface = !self.state.surface; self.buildUI(); self.buildShape(); });
      c2.appendChild(b2);
      c2.appendChild(UI.legend([
        { color:'#5fd8ff', label:'波函数为正的相位（+）' },
        { color:'#ff9f43', label:'波函数为负的相位（−）' }
      ]));
      c2.appendChild(UI.note('点云由波函数 |ψ|² 直接采样得到：点越密，电子在该处出现的概率越大；轮廓面是 |ψ|² 的等值面。'));
      ctrl.appendChild(c2);

      var c3 = UI.card('观察提示');
      c3.appendChild(UI.note('1s 只有一个球形轨道；2p 的三个轨道互相垂直；3d 的 dxy 有四个“叶”，相邻两叶相位相反，中心为节面。'));
      c3.appendChild(UI.buttons([{ label:'复位视角', cls:'ghost sm', onClick:function(){ CV.Engine.setView('iso'); } }]));
      ctrl.appendChild(c3);
    } else {
      var c4 = UI.card('元素选择');
      c4.appendChild(UI.seg(this.cfg.elements.map(function(e, i){ return { key:String(i), label:e.name + ' ' + e.key }; }),
        String(st.element), function(k){
          self.state.element = parseInt(k, 10);
          self.buildUI();
          self.startFill();
          self.updateData();
        }));
      c4.appendChild(UI.buttons([
        { label:'重新填充', onClick:function(){ self.startFill(); } },
        { label:'直接看结果', cls:'ghost', onClick:function(){
          self.state.playing = false;
          self.state.filled = self.elementCfg().z;
        }}
      ]));
      c4.appendChild(UI.note('按构造原理顺序：1s → 2s → 2p → 3s → 3p → 4s → 3d；同一能级先分别单独占据各轨道（洪特规则）。'));
      ctrl.appendChild(c4);

      var c5 = UI.card('能级图读法');
      c5.appendChild(UI.kvBox([
        { k:'填充顺序', v:'1s 2s 2p 3s 3p 4s 3d' },
        { k:'能级容量', v:'s 2 ／ p 6 ／ d 10' },
        { k:'书写顺序', v:'3d 写在 4s 之前' }
      ]));
      c5.appendChild(UI.note('方框表示一个原子轨道（最多 2 个电子，自旋相反）；↑↓ 表示电子的自旋状态。'));
      ctrl.appendChild(c5);
    }
  };

  R3.prototype.updateData = function(){
    var data = this.host.data, st = this.state;
    data.innerHTML = '';
    if(this.trendCfg){
      var c0 = UI.card('数据点');
      this.trendCfg.series.forEach(function(s){
        c0.appendChild(UI.kv({ k:s.name, v:'共 ' + s.data.length + ' 个原子' }));
      });
      if(this.cfg.points) this.cfg.points.forEach(function(p){ c0.appendChild(UI.note(p)); });
      data.appendChild(c0);
      return;
    }
    if(st.view === 'shape'){
      var o = this.orbital();
      var c = UI.card('轨道数据');
      c.appendChild(UI.kvBox([
        { k:'轨道', v:o.key, cls:'hl' },
        { k:'形状', v:o.shape },
        { k:'量子数', v:'n = ' + o.n + '，l = ' + o.l + (o.l ? '，m = ' + o.m : '') },
        { k:'容纳电子数', v:o.l === 0 ? '2' : (o.l === 1 ? '6（3 个轨道）' : '10（5 个轨道）') }
      ]));
      c.appendChild(UI.p(o.text));
      data.appendChild(c);

      var c2 = UI.card('这两点别混');
      c2.appendChild(UI.note('电子云不是电子运动轨迹：它只描述电子在空间各处出现的概率大小，无法确定某一时刻电子的准确位置。'));
      c2.appendChild(UI.note('相位（+ / −）不是电荷：它是波函数的符号，但决定两个轨道重叠时相互加强还是相互抵消。'));
      data.appendChild(c2);
    } else {
      var el = this.elementCfg();
      var c3 = UI.card('元素数据');
      c3.appendChild(UI.kvBox([
        { k:'元素', v:el.name + '（' + el.key + '）' },
        { k:'质子数', v:String(el.z) },
        { k:'电子排布式', v:el.write },
        { k:'已填充电子', v:String(Math.min(st.filled, el.z)), cls:'hl' }
      ]));
      if(el.note) c3.appendChild(UI.note(el.note));
      data.appendChild(c3);

      var c4 = UI.card('构造原理要点');
      c4.appendChild(UI.p('电子按能级能量由低到高的顺序填充：s 能级 2 个、p 能级 6 个、d 能级 10 个。'));
      c4.appendChild(UI.note('铁的排布式写作 1s²2s²2p⁶3s²3p⁶3d⁶4s²：填充时 4s 先于 3d，书写时 3d 在 4s 之前——教材要求区分这两个顺序。'));
      data.appendChild(c4);
    }
  };


  /* ---------- 趋势图（P2：原子结构与元素的性质） ---------- */
  R3.prototype.drawTrend = function(){
    var t = this.cfg.trend;
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var w = rect.width, h = rect.height;
    if(!w || !h) return;
    var dpr = canvas.width / Math.max(w, 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var padL = 76, padR = 40, padT = 54, padB = 62;
    var iw = w - padL - padR, ih = h - padT - padB;
    var allMax = 0;
    t.series.forEach(function(s){ s.data.forEach(function(p){ allMax = Math.max(allMax, p[1]); }); });
    var X = function(v){ return padL + (v - t.xMin) / (t.xMax - t.xMin) * iw; };
    var Y = function(v){ return padT + ih - v / allMax * ih; };

    ctx.strokeStyle = '#22323f';
    for(var i = 0; i <= 4; i++){
      var gy = padT + ih * i / 4;
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + iw, gy); ctx.stroke();
    }
    ctx.strokeStyle = '#3a5568';
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ih); ctx.lineTo(padL + iw, padT + ih); ctx.stroke();

    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(t.title || '', padL - 30, 26);
    ctx.fillStyle = '#7d93a6'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(t.xLabel || '', padL + iw - 46, padT + ih + 34);

    t.series.forEach(function(s, si){
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      s.data.forEach(function(p, k){
        var x = X(p[0]), y = Y(p[1]);
        if(k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      if(si === 0){
        s.data.forEach(function(p){
          ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 2.4, 0, Math.PI * 2); ctx.fill();
        });
      }
      ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(s.name, padL + 10 + si * 130, padT + 12);
    });

    (t.markers || []).forEach(function(m){
      ctx.strokeStyle = '#ffd166';
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(X(m.x), padT); ctx.lineTo(X(m.x), padT + ih); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe3a3';
      ctx.font = '10.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(m.text, X(m.x) + 6, Y(m.y) - 8);
    });

    if(t.note){
      ctx.fillStyle = '#8aa0b2'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(t.note, padL, h - 18);
    }
  };

  R3.prototype.initTrend = function(cfg){
    var self = this;
    this.trendCfg = cfg.trend;
    this.mode = '2d';                 /* 关键：让外壳知道本节是二维模块 */
    this.host.setStageMode('2d');
    this.buildUI();
    this.host.onFrame(function(){ self.drawTrend(); });
    this.updateData();
  };

  R3.prototype.setView = function(name){ CV.Engine.setView(name); };

  R3.prototype.projection = function(){
    if(this.state.view !== 'shape' || !this._cloudPts) return null;
    var out = [], step = Math.max(1, Math.floor(this._cloudPts.length / 3 / 420)) * 3;
    for(var i = 0; i < this._cloudPts.length; i += step){
      out.push({ p:[this._cloudPts[i], this._cloudPts[i+1], this._cloudPts[i+2]], r:0.035, color:'#5fd8ff', label:'' });
    }
    return out;
  };

  R3.prototype.resize = function(){ if(this.state.view === 'levels') this.drawLevels(); };

  R3.prototype.dispose = function(){ CV.Engine.disposeGroup(this.group); };

  CV.renderers = CV.renderers || {};
  CV.renderers.R3 = R3;
})();
