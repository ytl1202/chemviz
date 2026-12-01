/* ============================================================
   R2 · 晶胞渲染器
   输入：晶格类型 / 原子占位 / 对角线 / 配位数 / 空间利用率 配置
   能力：晶胞↔超胞、球棍↔空间填充、截断球、配位数高亮、
         对角线摊平展开尺、剖切、三视图
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var U = CV.util, UI = CV.ui;

  var SPHERE = null, CYL = null, SPHERE_LOW = null, CAP = null;

  function R2(host){
    this.host = host;
    this.cfg = null;
    this.group = new THREE.Group();
    this.state = {
      variant:0, cellMode:'cell', style:'ball', truncated:false,
      diag:null, clipOn:false, clipDir:'x', clipT:0.5, symbols:true, sel:null
    };
    this.mode = '3d';
    this._meshes = [];
    this._tmpObj = new THREE.Object3D();
    this._bindPointer();
    var self = this;
    CV.Engine.onResizeRegister(function(w, h){ if(self.state.diag) self.buildRuler(); });
  }

  R2.prototype.id = 'R2';
  R2.prototype.label = '晶胞渲染器';

  R2.prototype.mount = function(cfg){
    if(CV.normalizeConfigs) CV.normalizeConfigs();
    this.cfg = cfg;
    this.stage = this.host.stage;
    this.host.scene.add(this.group);
    var keys = cfg.variants.map(function(v){ return v.key; });
    this.state.variant = Math.max(0, keys.indexOf(cfg.defaultVariant || keys[0]));
    /* 移动端默认关闭超胞与剖切，可由用户手动开启 */
    this.isMobile = (typeof window !== 'undefined') && window.innerWidth <= 900;
    if(this.isMobile){ this.state.cellMode = 'cell'; this.state.clipOn = false; this.state.truncated = false; }
    SPHERE = SPHERE || new THREE.SphereGeometry(1, 22, 16);
    CYL = CYL || new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
    SPHERE_LOW = SPHERE_LOW || new THREE.SphereGeometry(1, 10, 8);
    SPHERE_LOW.userData.shared = true;
    CAP = CAP || new THREE.CircleGeometry(1, 32);
    CAP.userData.shared = true;
    /* 共享几何：反复重建场景时复用同一份显存，交由渲染器统一管理 */
    SPHERE.userData.shared = true;
    CYL.userData.shared = true;
    this.buildUI();
    this.apply(true);
    this.host.setStageMode('3d');
    CV.Engine.setView('iso', 0.01);
  };

  R2.prototype.variant = function(){ return this.cfg.variants[this.state.variant]; };

  /* ---------------- 场景重建 ---------------- */
  R2.prototype.clearGroup = function(){
    var self = this;
    this._meshes.forEach(function(o){ CV.Engine.disposeGroup(o); });
    this._meshes = [];
    /* 兜底：把组里剩下的对象（尤其是 CSS2D 标签）也彻底释放，
       否则切换晶型时旧标签会一直留在屏幕坐标上 */
    if(this.group){
      this.group.children.slice().forEach(function(o){ CV.Engine.disposeGroup(o); });
    }
    this._labels = [];
  };

  R2.prototype.scale = 3.0;

  R2.prototype.sites = function(){
    var v = this.variant(), n = this.state.cellMode === 'cell' ? 1 : parseInt(this.state.cellMode, 10);
    var s = this.scale, out = [], seen = {};

    /* 有限结构（例如冰的四面体局部结构）直接用笛卡尔坐标，不做晶胞平移 */
    var cartesian = v.atoms.length && v.atoms[0].pos;
    if(cartesian){
      v.atoms.forEach(function(a, i){
        out.push({ el:a.el, role:a.role || 'inside', index:i,
          pos:new THREE.Vector3(a.pos[0], a.pos[1], a.pos[2]) });
      });
      return out;
    }

    for(var ai = 0; ai < v.atoms.length; ai++){
      var a = v.atoms[ai];
      for(var i = 0; i < n; i++) for(var j = 0; j < n; j++) for(var k = 0; k < n; k++){
        var fx = a.frac[0] + i, fy = a.frac[1] + j, fz = a.frac[2] + k;
        var key = [Math.round(fx * 1000), Math.round(fy * 1000), Math.round(fz * 1000), a.el].join('|');
        if(seen[key]) continue;
        seen[key] = 1;
        out.push({
          el:a.el, role:a.role, frac:[fx, fy, fz], index:out.length,
          pos:new THREE.Vector3((fx - n / 2) * s, (fy - n / 2) * s, (fz - n / 2) * s)
        });
      }
    }
    return out;
  };

  R2.prototype.worldScale = function(){
    var v = this.variant();
    return v.worldScale != null ? v.worldScale : this.scale;
  };

  R2.prototype.radiusOf = function(el, style){
    var v = this.variant(), base = (v.radii[el] || 0.28) * this.worldScale();
    if(style === 'space') return base;
    return Math.max(0.16, base * 0.36);
  };

  /* 单胞内“原子归属”占比分摊（用于截断球与原子数说明） */
  R2.prototype.shareOf = function(role){
    return { vertex:0.125, edge:0.25, face:0.5, body:1, inside:1 }[role] || 1;
  };

  R2.prototype.onPath = function(){
    var d = this.state.diag;
    if(!d) return null;
    var v = this.variant(), dg = v.diagonals[d], s = this.scale;
    var a = new THREE.Vector3((dg.from[0] - 0.5) * s, (dg.from[1] - 0.5) * s, (dg.from[2] - 0.5) * s);
    var b = new THREE.Vector3((dg.to[0] - 0.5) * s, (dg.to[1] - 0.5) * s, (dg.to[2] - 0.5) * s);
    var dir = b.clone().sub(a), L = dir.length();
    dir.normalize();
    return { a:a, b:b, dir:dir, L:L, dg:dg };
  };

  R2.prototype.apply = function(full){
    this.clearGroup();
    var self = this, v = this.variant(), st = this.state;
    var sites = this.sites();
    var pathInfo = this.onPath();
    var pathSet = {};
    var pathAtoms = [];

    if(pathInfo){
      sites.forEach(function(s){
        var rel = s.pos.clone().sub(pathInfo.a);
        var t = rel.dot(pathInfo.dir);
        var perp = rel.clone().addScaledVector(pathInfo.dir, -t).length();
        if(perp < 0.02 * self.scale && t > -0.001 && t < pathInfo.L + 0.001){
          pathSet[s.index] = 1;
          pathAtoms.push({ site:s, t:t });
        }
      });
      pathAtoms.sort(function(x, y){ return x.t - y.t; });
      this._pathAtoms = pathAtoms;
    } else {
      this._pathAtoms = null;
    }

    /* ---------- 晶胞棱线（有限结构不画） ---------- */
    var n = st.cellMode === 'cell' ? 1 : parseInt(st.cellMode, 10);
    var half = n * this.scale / 2;   /* 与画出的晶胞框同一个尺寸，裁切才对得上 */
    if(v.lattice && v.lattice.cell){
      var corners = [
        [-half,-half,-half],[half,-half,-half],[half,half,-half],[-half,half,-half],
        [-half,-half,half],[half,-half,half],[half,half,half],[-half,half,half]
      ];
      var edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
      var pos = [];
      edges.forEach(function(e){
        pos.push.apply(pos, corners[e[0]]); pos.push.apply(pos, corners[e[1]]);
      });
      var eg = new THREE.BufferGeometry();
      eg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      var lineMat = new THREE.LineBasicMaterial({ color:0x48697f, transparent:true, opacity:0.9 });
      var edgeLines = new THREE.LineSegments(eg, lineMat);
      this.group.add(edgeLines);
    }

    /* ---------- 原子 ---------- */
    var byEl = {};
    sites.forEach(function(s){
      (byEl[s.el] = byEl[s.el] || []).push(s);
    });

    var clipPlane = null;
    if(st.clipOn){
      var ext = half * 1.05;
      var nv = st.clipDir === 'x' ? new THREE.Vector3(1,0,0)
             : st.clipDir === 'y' ? new THREE.Vector3(0,1,0) : new THREE.Vector3(0,0,1);
      var t = (st.clipT * 2 - 1) * ext;
      clipPlane = new THREE.Plane(nv, -t);
    }
    this._clipPlane = clipPlane;

    /* 截断球：单胞方向用 6 个面裁掉球外部分 */
    var truncPlanes = [];
    if(st.truncated && st.cellMode === 'cell' && v.lattice && v.lattice.cell){
      /* 三个坐标面上的 6 个裁切面：法线朝内，常数 +half → 保留晶胞内部的部分 */
      truncPlanes = [
        new THREE.Plane(new THREE.Vector3(1,0,0), half), new THREE.Plane(new THREE.Vector3(-1,0,0), half),
        new THREE.Plane(new THREE.Vector3(0,1,0), half), new THREE.Plane(new THREE.Vector3(0,-1,0), half),
        new THREE.Plane(new THREE.Vector3(0,0,1), half), new THREE.Plane(new THREE.Vector3(0,0,-1), half)
      ];
    }
    var planes = truncPlanes.concat(clipPlane ? [clipPlane] : []);

    var sel = st.sel;
    var selSet = {}, nbrSet = {}, distMap = {};
    if(sel && sel.index != null){
      selSet[sel.index] = 1;
      sel.neighbors.forEach(function(nb){ nbrSet[nb.index] = 1; distMap[nb.index] = nb.d; });
    }

    Object.keys(byEl).forEach(function(el){
      var list = byEl[el];
      var baseColor = new THREE.Color(U.color(el));
      var solid = [], dim = [];
      list.forEach(function(s){
        var isPath = !pathInfo || pathSet[s.index];
        var isSel = selSet[s.index];
        var isNbr = nbrSet[s.index];
        var r = self.radiusOf(el, st.style);
        if(isSel) r *= 1.14;
        if(pathInfo && isPath) r *= 1.06;
        (isPath ? solid : dim).push({ s:s, r:r, sel:isSel, nbr:isNbr });
      });

      function build(items, opacity, dim){
        if(!items.length) return;
        /* 材质统一用白色，颜色完全交给 instanceColor，避免颜色被乘两次 */
        var mat = CV.materials.ball(0xffffff, {
          clippingPlanes:planes, transparent:opacity < 1, opacity:opacity,
          depthWrite:opacity >= 1, roughness:0.38,
          side: THREE.FrontSide
        });
        var geo = (sites.length > 200) ? SPHERE_LOW : SPHERE;  /* 超胞原子数 > 200 时自动降级球体分段 */
        var inst = new THREE.InstancedMesh(geo, mat, items.length);
        inst.userData.atoms = items.map(function(it){ return it.s; });
        inst.userData.isAtom = true;
        items.forEach(function(it, i){
          self._tmpObj.position.copy(it.s.pos);
          self._tmpObj.scale.setScalar(it.r);
          self._tmpObj.rotation.set(0, 0, 0);
          self._tmpObj.updateMatrix();
          inst.setMatrixAt(i, self._tmpObj.matrix);
          var c = baseColor.clone();
          if(it.sel) c.set('#ffd166');
          else if(it.nbr) c.set('#7ee8ff');
          if(dim) c.multiplyScalar(0.55);
          inst.setColorAt(i, c);
        });
        inst.instanceMatrix.needsUpdate = true;
        if(inst.instanceColor) inst.instanceColor.needsUpdate = true;
        self.group.add(inst);
        self._meshes.push(inst);
      }
      build(solid, 1, false);
      build(dim, 0.13, true);
    });

    /* ---------- 分子间作用力 / 氢键（虚线，可开关） ---------- */
    if(v.interactions && v.interactions.length && st.showInteractions !== false){
      var ipos = [];
      v.interactions.forEach(function(it){
        var A = sites[it.a], B = sites[it.b];
        if(A && B){ ipos.push(A.pos.x, A.pos.y, A.pos.z, B.pos.x, B.pos.y, B.pos.z); }
      });
      if(ipos.length){
        var ig = new THREE.BufferGeometry();
        ig.setAttribute('position', new THREE.Float32BufferAttribute(ipos, 3));
        var il = new THREE.LineSegments(ig, new THREE.LineDashedMaterial({
          color:0x7ee8ff, dashSize:0.16, gapSize:0.12, transparent:true, opacity:0.85
        }));
        il.computeLineDistances();
        this.group.add(il); this._meshes.push(il);
      }
    }

    /* ---------- 实心截面：每个被切开的面单独生成一组截面圆 ----------
       每组用“其余裁切面”再裁一次，保证截面只出现在真正被切开的区域，
       不会在晶胞外留下浮空圆盘。 */
    this._capCount = 0;
    if(planes.length){
      CAP = CAP || new THREE.CircleGeometry(1, 32);
      CAP.userData.shared = true;
      var upZ = new THREE.Vector3(0, 0, 1);
      planes.forEach(function(pl, pi){
        var others = planes.filter(function(_, i){ return i !== pi; });
        var items = [];
        sites.forEach(function(s){
          var rr = self.radiusOf(s.el, st.style);
          var dd = pl.distanceToPoint(s.pos);
          if(dd > -rr && dd < rr){
            var capR = Math.sqrt(Math.max(rr * rr - dd * dd, 1e-6));
            var center = s.pos.clone().addScaledVector(pl.normal, -dd);
            items.push({ c:center, r:capR, el:s.el, n:pl.normal });
          }
        });
        if(!items.length) return;
        var capMat = new THREE.MeshStandardMaterial({
          color:0xffffff, roughness:0.55, metalness:0.05,
          side: THREE.DoubleSide,      /* 截面朝向晶胞内侧，必须双面才不会被背面剔除 */
          clippingPlanes: others,
          polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
        });
        var capInst = new THREE.InstancedMesh(CAP, capMat, items.length);
        capInst.userData.isCap = true;
        var qc = new THREE.Quaternion();
        items.forEach(function(it, i){
          qc.setFromUnitVectors(upZ, it.n.clone().normalize());
          self._tmpObj.position.copy(it.c).addScaledVector(it.n, -0.004);
          self._tmpObj.quaternion.copy(qc);
          self._tmpObj.scale.set(it.r, it.r, 1);
          self._tmpObj.updateMatrix();
          capInst.setMatrixAt(i, self._tmpObj.matrix);
          capInst.setColorAt(i, new THREE.Color(U.color(it.el)));
        });
        capInst.instanceMatrix.needsUpdate = true;
        if(capInst.instanceColor) capInst.instanceColor.needsUpdate = true;
        self.group.add(capInst); self._meshes.push(capInst);
        self._capCount += items.length;
      });
    }

    /* ---------- 球棍模型的“棍” ---------- */
    if(st.style === 'ball' && !pathInfo){
      var bondsMax = this.contactDistance(v) * 1.02;
      var pairs = [], s2 = sites;
      for(var i = 0; i < s2.length; i++){
        for(var j = i + 1; j < s2.length; j++){
          var d = s2[i].pos.distanceTo(s2[j].pos);
          if(d < bondsMax){
            pairs.push([s2[i], s2[j], d]);
          }
        }
      }
      if(pairs.length && pairs.length < 1200){
        var r = 0.045 * this.scale;
        var inst = new THREE.InstancedMesh(CYL, new THREE.MeshStandardMaterial({
          color:0x7f97ad, roughness:0.55, metalness:0.15, clippingPlanes:planes
        }), pairs.length);
        var up = new THREE.Vector3(0,1,0), q = new THREE.Quaternion();
        pairs.forEach(function(p, idx){
          var mid = p[0].pos.clone().add(p[1].pos).multiplyScalar(0.5);
          var dir = p[1].pos.clone().sub(p[0].pos).normalize();
          q.setFromUnitVectors(up, dir);
          self._tmpObj.position.copy(mid);
          self._tmpObj.quaternion.copy(q);
          self._tmpObj.scale.set(r, p[2], r);
          self._tmpObj.updateMatrix();
          inst.setMatrixAt(idx, self._tmpObj.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        this.group.add(inst); this._meshes.push(inst);
      }
    }

    /* ---------- 对角线高亮线 + 端点 ---------- */
    if(pathInfo){
      var pg = new THREE.BufferGeometry().setFromPoints([pathInfo.a, pathInfo.b]);
      var pl = new THREE.Line(pg, new THREE.LineBasicMaterial({ color:0xffd166 }));
      this.group.add(pl); this._meshes.push(pl);
      this._pathInfo = pathInfo;
    } else {
      this._pathInfo = null;
    }

    /* ---------- 配位数连线 ---------- */
    if(sel && sel.neighbors.length){
      var lp = [];
      var center = sites.filter(function(s){ return s.index === sel.index; })[0];
      if(center){
        sel.neighbors.forEach(function(nb){
          var s = sites.filter(function(x){ return x.index === nb.index; })[0];
          if(s){ lp.push(center.pos.x, center.pos.y, center.pos.z, s.pos.x, s.pos.y, s.pos.z); }
        });
        var lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
        var lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color:0x7ee8ff, transparent:true, opacity:0.95 }));
        this.group.add(lines); this._meshes.push(lines);
      }
    }

    /* ---------- 剖切截面 ---------- */
    if(clipPlane){
      var size = half * 1.9;
      var planeGeo = new THREE.PlaneGeometry(size, size);
      var planeMat = new THREE.MeshBasicMaterial({
        color:0x3fd0c0, transparent:true, opacity:0.13, side:THREE.DoubleSide, depthWrite:false
      });
      var pm = new THREE.Mesh(planeGeo, planeMat);
      var nv2 = clipPlane.normal;
      pm.position.copy(nv2.clone().multiplyScalar(-clipPlane.constant));
      if(st.clipDir === 'x') pm.rotation.y = Math.PI / 2;
      if(st.clipDir === 'y') pm.rotation.x = -Math.PI / 2;
      this.group.add(pm); this._meshes.push(pm);
    }

    /* ---------- 元素符号标签（CSS2D） ---------- */
    var labels = [];
    if(st.symbols){
      var siteList = sites;
      /* 标签上限 8 个：按步长均匀抽样，保证每种元素至少出现一次 */
      var MAX_LABELS = 8;
      if(siteList.length > MAX_LABELS){
        var byEl = {};
        siteList.forEach(function(s){ byEl[s.el] = (byEl[s.el] || 0) + 1; });
        var picked = {};
        Object.keys(byEl).forEach(function(el){
          var first = siteList.filter(function(s){ return s.el === el; })[0];
          if(first) picked[first.index] = 1;
        });
        var remain = MAX_LABELS - Object.keys(picked).length;
        var step = Math.max(1, Math.ceil(siteList.length / Math.max(remain, 1)));
        siteList = siteList.filter(function(s, i){
          return picked[s.index] || (remain > 0 && i % step === 0 && (remain--, true));
        }).slice(0, MAX_LABELS);
      }
      siteList.forEach(function(s){
        var box = U.el('div', 'atom-tag');
        box.style.borderColor = U.color(s.el);
        box.style.color = U.color(s.el);
        box.textContent = s.el;
        var obj = new CSS2DObject(box);
        obj.position.copy(s.pos.clone().multiplyScalar(1.0));
        self.group.add(obj);
        labels.push(obj);
      });
    }
    this._labels = labels;

    /* 截面统计：平面穿过的原子数与被保留的原子数 */
    this._cutCount = 0; this._keepCount = 0;
    if(clipPlane){
      sites.forEach(function(s){
        var dist = clipPlane.distanceToPoint(s.pos);
        if(Math.abs(dist) < self.radiusOf(s.el, st.style)) self._cutCount++;
        if(dist > 0) self._keepCount++;
      });
    }

    var bb = new THREE.Box3();
    sites.forEach(function(s){ bb.expandByPoint(s.pos); });
    var sphere = bb.getBoundingSphere(new THREE.Sphere());
    var radius = Math.max(sphere.radius * 1.12, 2.2);
    if(this._fitKey !== v.key + '|' + st.cellMode){
      this._fitKey = v.key + '|' + st.cellMode;
      CV.Engine.fit(radius, new THREE.Vector3(0, 0, 0));
    } else {
      CV.Engine.contentRadius = radius;
    }

    this.updateData();
    if(st.diag){
      this.buildRuler();
      this.host.stage.classList.add('has-ruler');
    } else {
      this.host.ruler.classList.remove('show');
      this.host.stage.classList.remove('has-ruler');
    }
  };

  R2.prototype.contactDistance = function(v){
    if(v.bondDistance) return v.bondDistance * this.worldScale();
    var map = { sc:1, bcc:Math.sqrt(3)/2, fcc:Math.sqrt(2)/2, nacl:0.5, cscl:Math.sqrt(3)/2, caf2:Math.sqrt(3)/4 };
    return (map[v.key] || 0) * this.scale;
  };

  /* ---------------- 三视图数据 ---------------- */
  R2.prototype.projection = function(){
    var self = this, out = [];
    this.sites().forEach(function(s){
      out.push({ p:[s.pos.x, s.pos.y, s.pos.z], r:self.radiusOf(s.el, self.state.style) * 0.72, color:U.color(s.el), label:s.el });
    });
    return out;
  };

  /* ---------------- 控制面板 ---------------- */
  R2.prototype.buildUI = function(){
    var self = this, v = this.variant(), st = this.state;
    var ctrl = this.host.ctrl;
    ctrl.innerHTML = '';

    var c1 = UI.card('晶型选择');
    var grid = UI.el('div', 'grid2');
    this.cfg.variants.forEach(function(vv, i){
      var shortName = vv.name.replace('堆积', '').replace('型离子晶体', '');
      var b = UI.el('button', 'btn' + (i === st.variant ? ' on' : ''),
        shortName + '<br><span class="badge">' + (vv.badge || '') + '</span>');
      b.type = 'button';
      b.style.textAlign = 'center';
      b.addEventListener('click', function(){
        self.state.variant = i;
        self.state.sel = null;
        self.state.diag = null;
        grid.querySelectorAll('button').forEach(function(x){ x.classList.remove('on'); });
        b.classList.add('on');
        self.state.truncated = false;
        self.refreshUI();
        self.apply();
        CV.Engine.setView(CV.Engine.currentView || 'iso', 0.35);
      });
      grid.appendChild(b);
    });
    c1.appendChild(grid);
    ctrl.appendChild(c1);

    var c2 = UI.card('表征方式');
    c2.appendChild(UI.el('div', 'note', '① 晶体 ↔ 晶胞'));
    var cellItems = [{ key:'cell', label:'晶胞（单胞）' }];
    if(!this.variant().noSuper){
      cellItems.push({ key:'2', label:'2×2×2 超胞' });
      cellItems.push({ key:'3', label:'3×3×3 超胞' });
    }
    var segCell = UI.seg(cellItems, st.cellMode, function(k){
      self.state.cellMode = k;
      if(k !== 'cell'){ self.state.truncated = false; }
      self.refreshUI(); self.apply();
    });
    c2.appendChild(segCell);
    c2.appendChild(UI.el('div', 'note', '② 球棍 ↔ 空间填充'));
    c2.appendChild(UI.seg([
      { key:'ball', label:'球棍模型' },
      { key:'space', label:'空间填充' }
    ], st.style, function(k){ self.state.style = k; self.refreshUI(); self.apply(); }));
    if(v.lattice && v.lattice.cell){
      c2.appendChild(UI.el('div', 'note', '③ 显示原子占比（截断球）：只保留晶胞内部的部分，晶胞外的一切都被裁掉'));
    }
    var truncBtn = UI.el('button', 'btn' + (st.truncated ? ' on' : ''), st.truncated ? '截断球：开' : '截断球：关');
    if(!(v.lattice && v.lattice.cell)) truncBtn.style.display = 'none';
    truncBtn.type = 'button';
    truncBtn.addEventListener('click', function(){
      self.state.truncated = !self.state.truncated;
      if(self.state.truncated){
        self.state.cellMode = 'cell';
        self.state.style = 'space';
        self.state.clipOn = false;      /* 截断与剖切互斥，避免两套裁切面叠加 */
        self.state.sel = null;
      }
      self.refreshUI(); self.apply();
    });
    c2.appendChild(truncBtn);
    ctrl.appendChild(c2);

    if(v.diagonals){
      var c3 = UI.card('对角线模式');
      c3.appendChild(UI.p('选择一条直线，只保留穿过的原子，其余原子降为透明；屏幕下方同步生成<b>摊平展开尺</b>。'));
      c3.appendChild(UI.seg([
        { key:'none', label:'关闭' },
        { key:'edge', label:'棱' },
        { key:'face', label:'面对角线' },
        { key:'body', label:'体对角线' }
      ], st.diag || 'none', function(k){
        self.state.diag = (k === 'none') ? null : k;
        if(self.state.diag){ self.state.cellMode = 'cell'; self.state.truncated = false; }
        self.state.sel = null;
        self.refreshUI(); self.apply();
        if(self.state.diag) U.toast('已展开“' + self.variant().diagonals[self.state.diag].label + '”上的原子');
      }));
      ctrl.appendChild(c3);
    }

    var c4 = UI.card('剖切');
    c4.appendChild(UI.seg([
      { key:'x', label:'沿 x' },
      { key:'y', label:'沿 y' },
      { key:'z', label:'沿 z' }
    ], st.clipDir, function(k){ self.state.clipDir = k; if(self.state.clipOn){ self.apply(); } }));
    var sl = UI.slider('推进', 0, 1, 0.01, st.clipT, function(val){
      self.state.clipT = val;
      self.state.clipOn = true;
      self.apply();
    });
    c4.appendChild(sl);
    var clipBtn = UI.el('button', 'btn' + (st.clipOn ? ' on' : ''), st.clipOn ? '关闭剖切' : '开启剖切');
    clipBtn.type = 'button';
    clipBtn.style.marginTop = '6px';
    clipBtn.addEventListener('click', function(){
      self.state.clipOn = !self.state.clipOn;
      self.refreshUI(); self.apply();
    });
    c4.appendChild(clipBtn);
    c4.appendChild(UI.note('截面统计的是被剖切面穿过的原子个数，随滑块实时变化。'));
    ctrl.appendChild(c4);

    var c5 = UI.card('显示');
    if(this.variant().interactions && this.variant().interactions.length){
      var iaBtn = UI.el('button', 'btn' + (st.showInteractions !== false ? ' on' : ''),
        st.showInteractions !== false ? '分子间作用力：显示' : '分子间作用力：隐藏');
      iaBtn.type = 'button';
      iaBtn.style.marginBottom = '6px';
      iaBtn.addEventListener('click', function(){
        self.state.showInteractions = !(self.state.showInteractions !== false);
        self.refreshUI(); self.apply();
      });
      c5.appendChild(iaBtn);
      c5.appendChild(UI.note('虚线表示分子间作用力（氢键或范德华力），它远弱于分子内的共价键，因此分子晶体熔点低、易升华。'));
    }
    var symBtn = UI.el('button', 'btn' + (st.symbols ? ' on' : ''), st.symbols ? '元素符号：显示' : '元素符号：隐藏');
    symBtn.type = 'button';
    symBtn.addEventListener('click', function(){ self.state.symbols = !self.state.symbols; self.refreshUI(); self.apply(); });
    c5.appendChild(symBtn);
    c5.appendChild(UI.buttons([
      { label:'复位视角', cls:'ghost sm', onClick:function(){ CV.Engine.setView('iso'); } },
      { label:'清除选中', cls:'ghost sm', onClick:function(){ self.state.sel = null; self.apply(); } }
    ]));
    ctrl.appendChild(c5);

    this._segCell = segCell;
  };

  R2.prototype.refreshUI = function(){
    /* 重建控制面板以同步按钮状态（结构简单，成本可接受） */
    this.buildUI();
  };

  /* ---------------- 数据面板 ---------------- */
  R2.prototype.updateData = function(){
    var v = this.variant(), st = this.state, data = this.host.data;
    data.innerHTML = '';
    var c = UI.card('晶胞数据（随晶型联动）');
    c.appendChild(UI.kvBox([
      { k:'晶胞含原子数', v: String(v.facts.atomsPerCell) + this.shareHint(v), cls:'hl' },
      { k:'空间利用率', v: v.facts.packing || '教材未给出', cls: v.facts.packing ? 'hl' : 'warn' },
      { k:'配位数', v: String(v.facts.coordination), cls:'hl' },
      { k:'最近邻距离', v: v.facts.contact, cls:'' },
      { k:'半径关系', v: v.facts.formula }
    ]));
    if(v.facts.packingNote) c.appendChild(UI.note(v.facts.packingNote, true));
    c.appendChild(UI.p(v.note));
    data.appendChild(c);

    var d = UI.card('配位数高亮');
    if(st.sel && st.sel.cn != null){
      d.appendChild(UI.kvBox([
        { k:'选中原子', v: st.sel.el, cls:'hl' },
        { k:'配位数 N', v: String(st.sel.cn), cls:'hl' },
        { k:'最近邻距离', v: U.distText(st.sel.d) + '（' + (st.sel.d).toFixed(3) + 'a）' },
        { k:'最近邻数目（含重复）', v: String(st.sel.neighbors.length) }
      ]));
      d.appendChild(UI.note('配位数按单胞内实际存在的最近邻计数；超胞中同一原子会有更多等距邻居，但 N 不变。'));
    } else {
      d.appendChild(UI.note('在三维视图中<b>点击任意原子</b>，即可高亮其最近邻并读出配位数与最近邻距离。'));
    }
    data.appendChild(d);

    if(st.clipOn){
      var cc = UI.card('剖切截面');
      cc.appendChild(UI.kvBox([
        { k:'剖切方向', v:'沿 ' + st.clipDir + ' 轴' },
        { k:'截面位置', v:Math.round(st.clipT * 100) + '%' },
        { k:'被截面穿过的原子', v:String(this._cutCount || 0) + ' 个', cls:'hl' },
        { k:'截面一侧保留原子', v:String(this._keepCount || 0) + ' 个' }
      ]));
      cc.appendChild(UI.note('计数按原子球心到剖切面的距离与当前球半径比较得出，随滑块实时变化。'));
      data.appendChild(cc);
    }

    if(st.diag){
      var dg = v.diagonals[st.diag], info = this._pathInfo;
      var c2 = UI.card('对角线：' + dg.label);
      c2.appendChild(UI.p('<b>' + dg.atomsOnPath + '</b>　路径：' + dg.spacingLabel));
      c2.appendChild(UI.kvBox([
        { k:'相邻间距', v: dg.spacingLabel + (dg.contact ? '（接触方向）' : '（非接触方向）'), cls: dg.contact ? 'hl' : 'warn' },
        { k:'推导', v: dg.derivation },
        { k:'穿过原子', v: this._pathAtoms ? String(this._pathAtoms.length) + ' 个' : '—' }
      ]));
      c2.appendChild(UI.note(dg.note));
      data.appendChild(c2);
    }

    if(this.cfg.compare){
      var c3 = UI.card('六种晶型对照');
      c3.appendChild(UI.table(['晶型','配位数','原子数','空间利用率'], this.cfg.compare.map(function(r){
        return [r.t, r.cn, r.n, r.p];
      })));
      c3.appendChild(UI.note('接触方向：简单立方沿棱；体心立方沿体对角线；面心立方沿面对角线；离子晶体沿阴、阳离子最近邻方向。'));
      data.appendChild(c3);
    }

    var els = {};
    v.atoms.forEach(function(a){ els[a.el] = 1; });
    var legendItems = Object.keys(els).map(function(el){ return { color:U.color(el), label:el + (U.ELEMENTS[el] ? '（' + U.ELEMENTS[el].name + '）' : '') }; });
    if(v.facts.packing === null) legendItems.push({ color:'#666', label:'空间利用率教材未给出' });
    var c4 = UI.card('图例');
    c4.appendChild(UI.legend(legendItems));
    c4.appendChild(UI.note('顶点 1/8、棱心 1/4、面心 1/2、体心 1；颜色之外还有元素符号，便于色觉障碍者区分。'));
    data.appendChild(c4);
  };

  R2.prototype.shareHint = function(v){
    if(v.key === 'sc') return '（8×1/8）';
    if(v.key === 'bcc') return '（8×1/8 + 1）';
    if(v.key === 'fcc') return '（8×1/8 + 6×1/2）';
    return '';
  };

  /* ---------------- 摊平展开尺 ---------------- */
  R2.prototype.buildRuler = function(){
    var info = this._pathInfo, st = this.state, dg = info.dg;
    var wrap = this.host.ruler;
    wrap.classList.add('show');
    var W = Math.max(280, wrap.clientWidth - 36 || 640);
    var H = 96;
    var pad = 46;
    var atoms = this._pathAtoms || [];
    var L = info.L;

    var head = document.createElement('div');
    head.className = 'ruler-head';
    head.innerHTML = '<b>摊平展开尺 · ' + dg.label + '</b><span>' + dg.atomsOnPath +
      '　|　相邻间距 ' + dg.spacingLabel + (dg.contact ? '（相切方向）' : '（非接触方向）') + '</span>';

    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'ruler-svg');
    svg.setAttribute('font-family', '"Microsoft YaHei","PingFang SC","Source Han Sans SC",sans-serif');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);

    function xOf(t){ return pad + (t / L) * (W - 2 * pad); }
    var y = H - 34;

    /* 轴线 */
    var axis = document.createElementNS(ns, 'line');
    axis.setAttribute('x1', pad - 8); axis.setAttribute('y1', y);
    axis.setAttribute('x2', W - pad + 8); axis.setAttribute('y2', y);
    axis.setAttribute('stroke', '#2f4a5c'); axis.setAttribute('stroke-width', '2');
    svg.appendChild(axis);

    /* 两端晶胞边界虚线 */
    [pad, W - pad].forEach(function(x){
      var ln = document.createElementNS(ns, 'line');
      ln.setAttribute('x1', x); ln.setAttribute('y1', y - 30);
      ln.setAttribute('x2', x); ln.setAttribute('y2', y + 10);
      ln.setAttribute('stroke', '#3d6478'); ln.setAttribute('stroke-width', '1');
      ln.setAttribute('stroke-dasharray', '3 4');
      svg.appendChild(ln);
    });

    var r = 15;
    atoms.forEach(function(p, i){
      var x = xOf(p.t);
      var isEnd = (i === 0 || i === atoms.length - 1);
      var color = U.color(p.site.el);
      if(isEnd){
        /* 端点原子被晶胞面切成半球：平面正好落在晶胞边界（即原子球心）上，半球朝内鼓起 */
        var dir = (i === 0) ? -1 : 1;
        var sweep = dir < 0 ? 1 : 0;
        var path = document.createElementNS(ns, 'path');
        var d = 'M ' + x + ' ' + (y - r) + ' A ' + r + ' ' + r + ' 0 0 ' + sweep + ' ' + x + ' ' + (y + r) + ' Z';
        path.setAttribute('d', d);
        path.setAttribute('fill', color);
        path.setAttribute('opacity', '0.9');
        path.setAttribute('stroke', '#0b1118');
        path.setAttribute('stroke-width', '1.5');
        svg.appendChild(path);

        /* 元素符号放到半球外侧，避免被挤在半球里看不清 */
        var txt = document.createElementNS(ns, 'text');
        txt.setAttribute('x', x + dir * (r + 7));
        txt.setAttribute('y', y + 4);
        txt.setAttribute('text-anchor', dir < 0 ? 'end' : 'start');
        txt.setAttribute('font-size', '12.5');
        txt.setAttribute('fill', '#dfe9f2');
        txt.setAttribute('font-weight', '700');
        txt.textContent = p.site.el;
        svg.appendChild(txt);

        /* 半球旁的“半”字提示：说明只画了晶胞内的那一半 */
        var half = document.createElementNS(ns, 'text');
        half.setAttribute('x', x + dir * (r + 7));
        half.setAttribute('y', y - r + 2);
        half.setAttribute('text-anchor', dir < 0 ? 'end' : 'start');
        half.setAttribute('font-size', '9.5');
        half.setAttribute('fill', '#7f95a6');
        half.textContent = '半球';
        svg.appendChild(half);
      } else {
        var c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', r * 0.8);
        c.setAttribute('fill', color); c.setAttribute('stroke', '#0b1118'); c.setAttribute('stroke-width', '1.5');
        svg.appendChild(c);
        var t2 = document.createElementNS(ns, 'text');
        t2.setAttribute('x', x); t2.setAttribute('y', y + 4);
        t2.setAttribute('text-anchor', 'middle');
        t2.setAttribute('font-size', '11'); t2.setAttribute('fill', U.textColor(p.site.el));
        t2.setAttribute('font-weight', '700');
        t2.textContent = p.site.el;
        svg.appendChild(t2);
      }
    });

    /* 间距标注：每一段都按真实三维距离单独标注（不同段可能不相等） */
    for(var i = 0; i < atoms.length - 1; i++){
      var x1 = xOf(atoms[i].t), x2 = xOf(atoms[i + 1].t);
      var mx = (x1 + x2) / 2;
      var segLen = (atoms[i + 1].t - atoms[i].t) / this.scale;
      var isContact = dg.contact && Math.abs(segLen - dg.spacing) < 1e-6;
      var col = isContact ? '#3fd0c0' : '#8aa0b2';
      var seg = document.createElementNS(ns, 'line');
      seg.setAttribute('x1', x1); seg.setAttribute('y1', y - r - 6);
      seg.setAttribute('x2', x2); seg.setAttribute('y2', y - r - 6);
      seg.setAttribute('stroke', col);
      seg.setAttribute('stroke-width', '1.5');
      svg.appendChild(seg);
      [x1, x2].forEach(function(x){
        var tk = document.createElementNS(ns, 'line');
        tk.setAttribute('x1', x); tk.setAttribute('y1', y - r - 11);
        tk.setAttribute('x2', x); tk.setAttribute('y2', y - r - 1);
        tk.setAttribute('stroke', col);
        tk.setAttribute('stroke-width', '1.5');
        svg.appendChild(tk);
      });
      var lab = document.createElementNS(ns, 'text');
      lab.setAttribute('x', mx); lab.setAttribute('y', y - r - 13);
      lab.setAttribute('text-anchor', 'middle');
      lab.setAttribute('font-size', '12');
      lab.setAttribute('fill', col);
      lab.setAttribute('font-weight', '600');
      lab.textContent = U.distText(segLen);
      svg.appendChild(lab);
    }

    /* 左端说明 */
    var tip = document.createElementNS(ns, 'text');
    tip.setAttribute('x', pad); tip.setAttribute('y', 14);
    tip.setAttribute('font-size', '11.5');
    tip.setAttribute('fill', '#95a7b8');
    tip.textContent = '刻度与三维距离成正比：两端为被晶胞裁掉的半球（端点原子），中间为完整原子';
    svg.appendChild(tip);

    wrap.innerHTML = '';
    wrap.appendChild(head);
    wrap.appendChild(svg);
  };

  /* ---------------- 交互：拾取原子 ---------------- */
  R2.prototype._bindPointer = function(){
    var self = this;
    var down = null;
    this._onDown = function(e){ down = { x:e.clientX, y:e.clientY }; };
    this._onUp = function(e){
      if(!down) return;
      var moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if(moved > 6) return;
      self.pick(e.clientX, e.clientY);
    };
    setTimeout(function(){
      if(!self.stage) return;
      self.stage.addEventListener('pointerdown', self._onDown);
      self.stage.addEventListener('pointerup', self._onUp);
    }, 0);
  };

  R2.prototype.pick = function(cx, cy){
    var ray = CV.Engine.ray(cx, cy);
    var hits = [];
    this._meshes.forEach(function(m){
      if(m.isInstancedMesh && m.userData.isAtom){ hits = hits.concat(ray.intersectObject(m, false)); }
    });
    if(!hits.length){ this.state.sel = null; this.apply(); return; }
    hits.sort(function(a, b){ return a.distance - b.distance; });
    var hit = hits[0];
    var list = hit.object.userData.atoms;
    if(!list) return;
    var atom = list[hit.instanceId];
    if(!atom) return;

    var all = this.sites();
    var base = atom;
    var minD = Infinity, tmpD = {};
    all.forEach(function(s){
      if(s.index === base.index) return;
      var d = s.pos.distanceTo(base.pos);
      tmpD[s.index] = d;
      if(d < minD) minD = d;
    });
    var neighbors = all.filter(function(s){
      return s.index !== base.index && tmpD[s.index] < minD * 1.03;
    }).map(function(s){ return { index:s.index, el:s.el, d:tmpD[s.index] }; });

    this.state.sel = { index:base.index, el:base.el, cn:neighbors.length, d:minD / this.scale, neighbors:neighbors };
    this.apply();
    U.toast('选中 ' + base.el + '：配位数 ' + neighbors.length + '，最近邻距离 ' + U.distText(minD / this.scale));
  };

  /* ---------------- 锚点 / 推导联动 ---------------- */
  R2.prototype.selectIndex = function(idx){
    var all = this.sites();
    var base = all.filter(function(s){ return s.index === idx; })[0];
    if(!base) return false;
    var minD = Infinity, tmpD = {};
    all.forEach(function(s){
      if(s.index === base.index) return;
      var d = s.pos.distanceTo(base.pos);
      tmpD[s.index] = d;
      if(d < minD) minD = d;
    });
    var neighbors = all.filter(function(s){
      return s.index !== base.index && tmpD[s.index] < minD * 1.03;
    }).map(function(s){ return { index:s.index, el:s.el, d:tmpD[s.index] }; });
    this.state.sel = { index:base.index, el:base.el, cn:neighbors.length, d:minD / this.scale, neighbors:neighbors };
    this.apply();
    return true;
  };

  R2.prototype.applyHash = function(key, idx){
    var keys = this.cfg.variants.map(function(v){ return v.key; });
    var i = keys.indexOf(key);
    if(i >= 0) this.state.variant = i;
    this.buildUI();
    this.apply();
    this.updateData();
    if(idx !== undefined && idx !== null && idx !== '' && !isNaN(idx)) return this.selectIndex(parseInt(idx, 10));
    return true;
  };

  R2.prototype.focusAt = function(focus){
    var map = { body:'body', 'body-diagonal':'body', face:'face', edge:'edge', vertex:null, formula:null, result:null };
    var d = map[focus];
    if(d && this.variant().diagonals && this.variant().diagonals[d]){
      this.state.diag = d;
      this.apply();
      U.toast(d === 'body' ? '已高亮体对角线方向' : '已高亮面对角线方向');
      return;
    }
    U.toast('该步骤对应的视角已在图中标出');
  };

  /* ---------------- 视图 ---------------- */
  R2.prototype.pickInfo = function(cx, cy){
    var ray = CV.Engine.ray(cx, cy), hits = [];
    this._meshes.forEach(function(m){
      if(m.isInstancedMesh && m.userData.isAtom) hits = hits.concat(ray.intersectObject(m, false));
    });
    if(!hits.length) return null;
    hits.sort(function(a, b){ return a.distance - b.distance; });
    var hit = hits[0], list = hit.object.userData.atoms;
    var atom = list && list[hit.instanceId];
    if(!atom) return null;
    var base = atom, minD = Infinity, tmpD = {};
    this.sites().forEach(function(s){
      if(s.index === base.index) return;
      var d = s.pos.distanceTo(base.pos);
      tmpD[s.index] = d;
      if(d < minD) minD = d;
    });
    var cn = this.sites().filter(function(s){
      return s.index !== base.index && tmpD[s.index] < minD * 1.03;
    }).length;
    var roleMap = { vertex:'顶点', edge:'棱心', face:'面心', body:'体心', inside:'体内' };
    return {
      title: atom.el + '（' + ((U.ELEMENTS[atom.el] && U.ELEMENTS[atom.el].name) || '原子') + '）',
      rows:[
        { k:'占位', v: roleMap[atom.role] || '—' },
        { k:'配位数', v: String(cn) },
        { k:'最近邻距离', v: U.distText(minD / (this.variant().worldScale != null ? this.variant().worldScale : this.scale)) },
        { k:'晶胞坐标', v: '(' + atom.frac.map(function(x){ return Math.round(x * 1000) / 1000; }).join(', ') + ')' }
      ]
    };
  };

  R2.prototype.setView = function(name){
    CV.Engine.setView(name);
  };

  R2.prototype.resize = function(){
    if(this.state && this.state.diag) this.buildRuler();
  };

  R2.prototype.dispose = function(){
    if(this.stage){
      this.stage.removeEventListener('pointerdown', this._onDown);
      this.stage.removeEventListener('pointerup', this._onUp);
    }
    this.clearGroup();
    CV.Engine.disposeGroup(this.group);
    this.host.ruler.classList.remove('show');
    this.host.ruler.innerHTML = '';
    this.host.stage.classList.remove('has-ruler');
  };

  CV.renderers = CV.renderers || {};
  CV.renderers.R2 = R2;
})();
