/* ============================================================
   R1 · 分子渲染器
   球棍 / 空间填充 / 骨架三态；σ 键与 π 键分色；杂化轨道半透明包裹；
   孤对电子云；键角弧线可拖拽测量；电子转移动画。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var U = CV.util, UI = CV.ui;

  var R_VDW = { H:1.20, C:1.70, N:1.55, O:1.52, F:1.47, Cl:1.75, Na:2.27, B:1.92, S:1.80 };
  var R_COV = { H:0.37, C:0.77, N:0.75, O:0.73, F:0.71, Cl:0.99, Na:1.54, B:0.82 };
  var SIGMA_COLOR = 0x9fb6cd;
  var PI_COLOR = 0xf5a524;

  function R1(host){
    this.host = host;
    this.group = new THREE.Group();
    this.state = { mol:0, style:'ball', hyb:true, symbols:true, angle:null, angleValue:null, dragging:false };
    this.mode = '3d';
    this._meshes = [];
    this._r = 0;
  }

  R1.prototype.id = 'R1';
  R1.prototype.label = '分子渲染器';

  R1.prototype.mount = function(cfg){
    if(CV.normalizeConfigs) CV.normalizeConfigs();
    this.cfg = cfg;
    this.stage = this.host.stage;
    this.host.scene.add(this.group);
    var self = this;

    if(cfg.gallery){
      this.state.gallery = true;
      this.buildUI();
      this.buildGallery(cfg);
      this.updateData();
      CV.Engine.setView('iso', 0.01);
      this.host.onFrame(function(dt){ self.tick(dt); });
      return;
    }
    if(cfg.compare){
      this.state.compare = true;
      this.state.stage = 0;
      this.buildUI();
      this.buildCompare();
      this.bindPointer();
      this.updateData();
      CV.Engine.setView('iso', 0.01);
    } else {
      var keys = cfg.molecules.map(function(m){ return m.key; });
      this.state.mol = Math.max(0, keys.indexOf(cfg.defaultMolecule || keys[0]));
      this.state.view = 0;
      this.buildUI();
      this.build();
      this.bindPointer();
      this.updateData();
      CV.Engine.setView('iso', 0.01);
    }

    /* 统一的逐帧动画：淡入淡出、位点脉冲、桥线重绘 */
    this.host.onFrame(function(dt){ self.tick(dt); });
  };

  R1.prototype.tick = function(dt){
    if(this._fades && this._fades.length){
      var keep = [];
      for(var i = 0; i < this._fades.length; i++){
        var f = this._fades[i];
        f.t += dt / 0.45;
        var k = Math.min(1, f.t);
        if(f.mat) f.mat.opacity = f.from + (f.to - f.from) * U.easeInOut(k);
        if(k >= 1){ if(f.done) f.done(); } else keep.push(f);
      }
      this._fades = keep;
    }
    if(this._pulse && this._pulse.length){
      var t = performance.now() / 1000;
      this._pulse.forEach(function(ring, i){
        var s = 1 + 0.12 * Math.sin(t * 3 + i);
        ring.scale.setScalar(s);
        if(ring.material) ring.material.opacity = 0.45 + 0.2 * Math.sin(t * 3 + i);
      });
    }
  };

  R1.prototype.fadeTo = function(obj, show, base){
    if(!obj) return;
    if(obj.isCSS2DObject){
      if(obj.element) obj.element.style.opacity = show ? '1' : '0';
      obj.visible = show;
      return;
    }
    if(!obj.material) return;
    obj.material.transparent = true;
    var target = show ? (base == null ? 1 : base) : 0;
    if(show){ obj.visible = true; }
    var from = obj.material.opacity;
    if(Math.abs(from - target) < 0.001){ obj.visible = show; return; }
    (this._fades = this._fades || []).push({
      mat:obj.material, from:from, to:target, t:0,
      done: show ? null : function(){ obj.visible = false; }
    });
  };

  R1.prototype.molecule = function(){ return (this.cfg.molecules || [])[this.state.mol]; };

  /* ---------- 结构视图（例如 大 π 键 ↔ 凯库勒式、顺式 ↔ 反式） ---------- */
  R1.prototype.currentView = function(){
    var m = this.molecule();
    if(!m.views) return null;
    return m.views[this.state.view || 0];
  };

  R1.prototype.effectiveMolecule = function(){
    var m = this.molecule(), v = this.currentView();
    if(!v) return m;
    var copy = {};
    for(var k in m){ if(k !== 'views') copy[k] = m[k]; }
    if(v.atoms) copy.atoms = v.atoms;
    if(v.bonds) copy.bonds = v.bonds;
    if(v.showAromatic === false) copy.aromatic = null;
    if(v.angles) copy.angles = v.angles;
    if(v.lonePairs) copy.lonePairs = v.lonePairs;
    if(v.clouds) copy.clouds = v.clouds;
    if(v.ions) copy.ions = v.ions;
    if(v.facts) copy.facts = v.facts;
    if(v.bridge) copy.bridge = v.bridge;
    if(v.sites) copy.sites = v.sites;
    copy.viewNote = v.note || m.note;
    copy.viewLabel = v.label;
    return copy;
  };

  R1.prototype.atomRadius = function(el){
    var m = this.molecule(), st = this.state;
    if(st.style === 'space'){
      if(m.radii && m.radii[el]) return m.radii[el];
      return (R_VDW[el] || 1.4) * 0.95;
    }
    if(m.radii && m.radii[el]) return m.radii[el] * 0.55;
    return (R_COV[el] || 0.8) * 0.52;
  };

  R1.prototype.clearGroup = function(){
    var self = this;
    this._meshes.forEach(function(o){ CV.Engine.disposeGroup(o); });
    this._meshes = [];
    this._draggables = [];
    this.atomMeshes = [];
    if(this.group){
      this.group.children.slice().forEach(function(o){ CV.Engine.disposeGroup(o); });
    }
  };

  R1.prototype.build = function(){
    this.clearGroup();
    var self = this, m = this.effectiveMolecule(), st = this.state;
    this._eff = m;
    var atoms = m.atoms.map(function(a){ return new THREE.Vector3(a.pos[0], a.pos[1], a.pos[2]); });
    this.atomPos = atoms;

    /* 中心与尺度 */
    var box = new THREE.Box3().setFromPoints(atoms);
    var center = box.getCenter(new THREE.Vector3());
    var size = box.getSize(new THREE.Vector3()).length();
    this._r = Math.max(size * 0.55, 1.2);

    /* ---------- 原子球 ---------- */
    if(st.style !== 'stick'){
      atoms.forEach(function(p, i){
        var el = m.atoms[i].el;
        var r = self.atomRadius(el);
        var geo = new THREE.SphereGeometry(r, 26, 18);
        var mat = CV.materials.ball(U.color(el), { roughness:0.33, metalness:0.05 });
        var mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(p);
        mesh.userData.atom = i;
        self.group.add(mesh);
        self._meshes.push(mesh);
        self.atomMeshes.push(mesh);
      });
    }

    /* ---------- 化学键 ---------- */
    m.bonds.forEach(function(b){
      var p1 = atoms[b.a], p2 = atoms[b.b];
      if(!p1 || !p2) return;
      var dir = p2.clone().sub(p1);
      var len = dir.length();
      var mid = p1.clone().add(p2).multiplyScalar(0.5);
      dir.normalize();

      /* 配位键：用虚线表示（电子对由配体指向中心离子） */
      if(b.dative){
        var dp = new THREE.BufferGeometry().setFromPoints([p1, p2]);
        var dl = new THREE.Line(dp, new THREE.LineDashedMaterial({
          color:0x8fd3ff, dashSize:0.12, gapSize:0.08, transparent:true, opacity:0.95
        }));
        dl.computeLineDistances();
        self.group.add(dl); self._meshes.push(dl);
        return;
      }

      /* σ 键：实心圆柱 */
      var rad = st.style === 'space' ? 0.03 : 0.075;
      var cyl = new THREE.CylinderGeometry(rad, rad, len, 14, 1, false);
      var cmat = new THREE.MeshStandardMaterial({ color:SIGMA_COLOR, roughness:0.45, metalness:0.2 });
      var c = new THREE.Mesh(cyl, cmat);
      c.position.copy(mid);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      c.userData.bond = true; /* 拖拽量角时只重建键，不动 π 键云片 */
      self.group.add(c); self._meshes.push(c);

      /* π 键：上下两片 */
      if(b.order > 1){
        var normals = [];
        if(b.piNormal) normals.push(new THREE.Vector3().fromArray(b.piNormal));
        if(b.piNormal2) normals.push(new THREE.Vector3().fromArray(b.piNormal2));
        if(!normals.length) normals.push(new THREE.Vector3(0, 1, 0));
        normals.forEach(function(n){
          var axis = new THREE.Vector3(0, 1, 0);
          var q = new THREE.Quaternion().setFromUnitVectors(axis, dir);
          [1, -1].forEach(function(sign){
            var lobe = new THREE.Mesh(
              new THREE.SphereGeometry(1, 18, 12),
              new THREE.MeshStandardMaterial({
                color:PI_COLOR, transparent:true, opacity:0.34, roughness:0.6,
                metalness:0.05, depthWrite:false
              })
            );
            var off = n.clone().multiplyScalar(sign * (len * 0.20 + 0.18));
            lobe.position.copy(mid).add(off);
            /* 沿键轴拉长、垂直方向压扁：形成“上下两片”的 π 电子云 */
            lobe.scale.set(0.30, len * 0.45, 0.20);
            lobe.quaternion.copy(q);
            self.group.add(lobe); self._meshes.push(lobe);
          });
        });
      }
    });

    /* ---------- 电子云 / 孤对电子 ---------- */
    (m.clouds || []).forEach(function(cd){
      var cloud = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 14),
        new THREE.MeshStandardMaterial({
          color:new THREE.Color(cd.color || '#8fd3ff'), transparent:true, opacity:cd.opacity || 0.22,
          roughness:0.9, metalness:0, depthWrite:false
        })
      );
      cloud.position.fromArray(cd.center || [0,0,0]);
      cloud.scale.fromArray(cd.scale || [0.8,0.5,0.5]);
      self.group.add(cloud); self._meshes.push(cloud);
    });

    (m.lonePairs || []).forEach(function(lp){
      var dir = new THREE.Vector3().fromArray(lp.dir).normalize();
      var base = new THREE.Vector3().fromArray(lp.center || [0,0,0]);
      var lobe = new THREE.Mesh(
        new THREE.SphereGeometry(1, 18, 12),
        new THREE.MeshStandardMaterial({
          color:0x7aa2ff, transparent:true, opacity:0.26, roughness:0.8, depthWrite:false
        })
      );
      lobe.scale.set(0.34, 0.34, 0.55);
      lobe.position.copy(base.clone().add(dir.multiplyScalar(0.62)));
      lobe.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), dir);
      self.group.add(lobe); self._meshes.push(lobe);
    });

    /* ---------- 杂化轨道（半透明包裹） ---------- */
    if(st.hyb && m.hyb){
      var c0 = atoms[m.hyb.center];
      var dirs = [];
      m.bonds.forEach(function(b){
        var other = (b.a === m.hyb.center) ? b.b : (b.b === m.hyb.center ? b.a : -1);
        if(other >= 0) dirs.push(atoms[other].clone().sub(c0).normalize());
      });
      if(m.hyb.type === 'sp3' && dirs.length === 2){
        /* 水、氨：补足四面体方向 */
        var n1 = new THREE.Vector3().crossVectors(dirs[0], dirs[1]).normalize();
        var bis = dirs[0].clone().add(dirs[1]).normalize();
        var extra = bis.clone().multiplyScalar(-1).normalize();
        dirs.push(extra.clone().add(n1.clone().multiplyScalar(0.6)).normalize());
        dirs.push(extra.clone().add(n1.clone().multiplyScalar(-0.6)).normalize());
      }
      dirs.forEach(function(d){
        var geo = new THREE.SphereGeometry(1, 16, 12);
        var mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          color:0x3fd0c0, transparent:true, opacity:0.16, roughness:0.85, depthWrite:false
        }));
        mesh.scale.set(0.30, 0.30, 0.62);
        mesh.position.copy(c0.clone().add(d.clone().multiplyScalar(0.52)));
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), d);
        self.group.add(mesh); self._meshes.push(mesh);
      });
    }

    /* ---------- 苯的大 π 键 ---------- */
    if(m.aromatic){
      var ar = m.aromatic;
      var nrm = new THREE.Vector3().fromArray(ar.normal || [0,1,0]).normalize();
      [1, -1].forEach(function(sign){
        var disc = new THREE.Mesh(
          new THREE.CylinderGeometry(ar.radius * 1.02, ar.radius * 1.02, 0.05, 48, 1, false),
          new THREE.MeshStandardMaterial({
            color:PI_COLOR, transparent:true, opacity:0.26, roughness:0.7,
            side:THREE.DoubleSide, depthWrite:false
          })
        );
        disc.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), nrm);
        disc.position.fromArray(ar.center || [0,0,0]).add(nrm.clone().multiplyScalar(sign * 0.42));
        self.group.add(disc); self._meshes.push(disc);
      });
    }

    /* ---------- 离子电荷标签 ---------- */
    if(m.ions){
      m.ions.forEach(function(io){
        var p = atoms[io.i];
        if(!p) return;
        var tag = U.el('div', 'charge-tag', io.text);
        var obj = new CSS2DObject(tag);
        obj.position.copy(p).add(new THREE.Vector3(0, self.atomRadius(m.atoms[io.i].el) + 0.22, 0));
        self.group.add(obj); self._meshes.push(obj);
      });
    }

    /* ---------- 元素符号标签 ---------- */
    if(st.symbols){
      atoms.forEach(function(p, i){
        var el = m.atoms[i].el;
        var tag = U.el('div', 'atom-tag', el);
        tag.style.color = U.color(el);
        tag.style.borderColor = U.color(el);
        var obj = new CSS2DObject(tag);
        obj.position.copy(p).add(new THREE.Vector3(0, -(self.atomRadius(el) + 0.14), 0));
        self.group.add(obj); self._meshes.push(obj);
      });
    }

    /* ---------- 苯环内部圆圈（大 π 键示意，真实离域路径） ---------- */
    if(m.aromatic){
      var piTag = U.el('div', 'pi-tag', m.aromatic.text);
      var piObj = new CSS2DObject(piTag);
      piObj.position.fromArray(m.aromatic.center || [0,0,0]);
      piObj.position.y += 1.05;
      self.group.add(piObj); self._meshes.push(piObj);
    }

    if(m.aromatic){
      var ringPts = m.aromatic.ring.map(function(i){ return atoms[i]; });
      var pts = ringPts.concat([ringPts[0]]);
      var lg = new THREE.BufferGeometry().setFromPoints(pts);
      var loop = new THREE.Line(lg, new THREE.LineBasicMaterial({ color:0xf5a524, transparent:true, opacity:0.55 }));
      self.group.add(loop); self._meshes.push(loop);
    }

    /* ---------- 键角弧线 ---------- */
    this.arcGroup = new THREE.Group();
    this.group.add(this.arcGroup);
    if(st.angle != null && m.angles && m.angles[st.angle]) this.buildArc();

    this.buildSites();
    this.buildBridge();

    /* 只在切换分子时重新取景，切换样式时保持当前视角 */
    if(this._fittedKey !== m.key){
      this._fittedKey = m.key;
      CV.Engine.fit(this._r * 1.35, center.clone());
    } else {
      CV.Engine.contentRadius = this._r * 1.35;
    }
  };

  /* ---------------- 键角测量 ---------------- */
  R1.prototype.currentAngle = function(){
    var m = this._eff || this.molecule(), a = m.angles && m.angles[this.state.angle];
    if(!a) return null;
    var c = this.atomPos[a.center].clone();
    var u = this.atomPos[a.a].clone().sub(c);
    var v = this.atomPos[a.b].clone().sub(c);
    return { rad:U.angleBetween(u.toArray(), v.toArray()), u:u, v:v, c:c, a:a, deg:U.angleBetween(u.toArray(), v.toArray()) * 180 / Math.PI };
  };

  R1.prototype.buildArc = function(){
    if(!this.arcGroup) return;
    var self = this;
    while(this.arcGroup.children.length){
      var ch = this.arcGroup.children.pop();
      CV.Engine.disposeGroup(ch);
    }
    var ca = this.currentAngle();
    if(!ca) return;
    this.state.angleValue = ca.deg;

    var u = ca.u.clone().normalize(), v = ca.v.clone().normalize();
    var radius = Math.min(u.length(), v.length()) * 0.42;
    var n = new THREE.Vector3().crossVectors(u, v);
    var straight = n.length() < 1e-4;
    if(!straight) n.normalize();

    var pts = [];
    var steps = 40;
    for(var i = 0; i <= steps; i++){
      var t = i / steps, dir;
      if(straight){ dir = u.clone().lerp(v, t).normalize(); }
      else {
        var q = new THREE.Quaternion().setFromAxisAngle(n, ca.rad * t);
        dir = u.clone().applyQuaternion(q);
      }
      pts.push(ca.c.clone().add(dir.multiplyScalar(radius)));
    }
    var geo = new THREE.BufferGeometry().setFromPoints(pts);
    var line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color:0x3fd0c0 }));
    this.arcGroup.add(line);

    /* 拖拽手柄 */
    var handle = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 12),
      new THREE.MeshStandardMaterial({ color:0x3fd0c0, emissive:0x134f49, roughness:0.4 })
    );
    handle.position.copy(pts[pts.length - 1]);
    handle.userData.handle = true;
    this.arcGroup.add(handle);
    this.handle = handle;

    /* 角度标签 */
    var mid = pts[Math.floor(pts.length / 2)];
    var txt = U.el('div', 'angle-tag', U.degToText(ca.deg) + '<em>' + ca.deg.toFixed(2) + '°</em>');
    var obj = new CSS2DObject(txt);
    obj.position.copy(mid).multiplyScalar(1.06);
    this.arcGroup.add(obj);
    this.angleTag = txt;
    this.updateAngleReadout();
  };

  R1.prototype.updateAngleReadout = function(){
    var box = document.getElementById('angleReadout');
    if(!box) return;
    var ca = this.currentAngle();
    if(!ca){ box.innerHTML = '未测量'; return; }
    var m = this._eff || this.molecule(), a = m.angles[this.state.angle];
    box.innerHTML = '<b>' + U.degToText(ca.deg) + '</b>　' + ca.deg.toFixed(2) + '°' +
      '<br><span style="color:#93a4b5;font-size:11.5px">' + a.name + '　教材值 ' +
      (a.expect != null ? U.degToText(a.expect) + '（' + a.expect + '°）' : '—') + '</span>';
  };

  R1.prototype.bindPointer = function(){
    var self = this;
    this._onDown = function(e){
      var ray = CV.Engine.ray(e.clientX, e.clientY);
      if(self.handle && ray.intersectObject(self.handle, false).length){
        var ca0 = self.currentAngle();
        var axis = ca0 ? ca0.u.clone().cross(ca0.v) : null;
        if(!axis || axis.lengthSq() < 1e-8 || ca0.rad > Math.PI - 1e-3){
          U.toast('180° 直线形分子的键角没有可拖动的余量，可切换其他分子再测量');
          return;
        }
        var m0 = self.molecule(), ang = m0.angles[self.state.angle];
        var deg = 0;
        (m0.bonds || []).forEach(function(b){ if(b.a === ang.b || b.b === ang.b) deg++; });
        if(deg > 1){
          U.toast('这个角的端点是连接了多个原子的骨架原子，拖动会让结构失真；请选择端基原子构成的角度');
          return;
        }
        self.state.dragging = true;
        self._dragAxis = axis.normalize();
        self._dragCenter = ca0.c.clone();
        if(CV.Engine.controls) CV.Engine.controls.enabled = false;
        try{ self.stage.setPointerCapture(e.pointerId); }catch(err){}
        e.preventDefault();
      }
    };
    this._onMove = function(e){
      if(!self.state.dragging) return;
      var ca = self.currentAngle();
      if(!ca) return;
      var n = self._dragAxis;
      var plane = new THREE.Plane(n, -n.dot(self._dragCenter));
      var ray = CV.Engine.ray(e.clientX, e.clientY);
      var hit = new THREE.Vector3();
      if(!ray.ray.intersectPlane(plane, hit)) return;
      var dir = hit.sub(self._dragCenter).normalize();
      if(dir.lengthSq() < 1e-6) return;
      var m = self.molecule(), a = m.angles[self.state.angle];
      var len = self.atomPos[a.b].distanceTo(self._dragCenter);
      self.atomPos[a.b] = self._dragCenter.clone().add(dir.multiplyScalar(len));
      self._dirty = true;
    };
    this._onUp = function(){
      if(!self.state.dragging) return;
      self.state.dragging = false;
      self._dirty = true;
      if(CV.Engine.controls) CV.Engine.controls.enabled = true;
    };
    setTimeout(function(){
      if(!self.stage) return;
      self.stage.addEventListener('pointerdown', self._onDown);
      self.stage.addEventListener('pointermove', self._onMove);
      self.stage.addEventListener('pointerup', self._onUp);
    }, 0);

    this.host.onFrame(function(dt){
      if(self._dirty){
        self._dirty = false;
        self.rebuildBondsOnly();
        self.buildArc();
      }
    });
  };

  /* 拖拽时只重建键与原子位置，避免整场景重建 */
  R1.prototype.rebuildBondsOnly = function(){
    var self = this, m = this.molecule();
    /* 原子球位置 */
    (this.atomMeshes || []).forEach(function(mesh, i){
      mesh.position.copy(self.atomPos[i]);
    });
    /* 键：重建（数量少） */
    this._meshes.slice().forEach(function(o){
      if(o.isMesh && o.userData.bond){
        self.host.scene.remove(o); CV.Engine.disposeGroup(o);
        var idx = self._meshes.indexOf(o);
        if(idx >= 0) self._meshes.splice(idx, 1);
      }
    });
    var st = this.state;
    m.bonds.forEach(function(b){
      var p1 = self.atomPos[b.a], p2 = self.atomPos[b.b];
      var dir = p2.clone().sub(p1), len = dir.length();
      var mid = p1.clone().add(p2).multiplyScalar(0.5);
      dir.normalize();
      var rad = st.style === 'space' ? 0.03 : 0.075;
      var cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(rad, rad, len, 14, 1, false),
        new THREE.MeshStandardMaterial({ color:SIGMA_COLOR, roughness:0.45, metalness:0.2 })
      );
      cyl.position.copy(mid);
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
      self.group.add(cyl); self._meshes.push(cyl);
    });
  };

  /* ---------------- 电子转移动画 ---------------- */
  R1.prototype.playTransfer = function(){
    var m = this.molecule();
    if(!m.transfer) return;
    var self = this;
    var from = this.atomPos[m.transfer.from].clone();
    var to = this.atomPos[m.transfer.to].clone();
    var mid = from.clone().add(to).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.8, 0));
    var dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      new THREE.MeshStandardMaterial({ color:0x7ee8ff, emissive:0x1d5f77, roughness:0.2 })
    );
    dot.userData.t = 0;
    this.group.add(dot);
    this._meshes.push(dot);
    var t0 = performance.now(), dur = (m.transfer.duration || 0.7) * 1000;
    var anim = function(){
      var k = Math.min((performance.now() - t0) / dur, 1);
      var e = U.easeInOut(k);
      var p = new THREE.QuadraticBezierCurve3(from, mid, to).getPoint(e);
      dot.position.copy(p);
      dot.material.opacity = k > 0.85 ? (1 - (k - 0.85) / 0.15) : 1;
      dot.material.transparent = true;
      if(k < 1) requestAnimationFrame(anim); else CV.Engine.disposeGroup(dot);
    };
    requestAnimationFrame(anim);

    /* 多个电子：错开时间重复演示 */
    var extra = (m.transfer.count || 1) - 1;
    for(var i = 1; i <= extra; i++){
      (function(idx){
        setTimeout(function(){
          var d2 = dot.clone();
          d2.material = dot.material.clone();
          self.group.add(d2); self._meshes.push(d2);
          var s0 = performance.now(), a2 = function(){
            var k = Math.min((performance.now() - s0) / dur, 1);
            var e = U.easeInOut(k);
            var off = new THREE.Vector3(0, 0.28 * idx, 0.28 * idx);
            var p = new THREE.QuadraticBezierCurve3(from, mid, to).getPoint(e).add(off);
            d2.position.copy(p);
            d2.material.opacity = k > 0.85 ? (1 - (k - 0.85) / 0.15) : 1;
            if(k < 1) requestAnimationFrame(a2); else CV.Engine.disposeGroup(d2);
          };
          requestAnimationFrame(a2);
        }, idx * 260);
      })(i);
    }
    U.toast(m.transfer.text);
  };

  /* ---------------- 面板 ---------------- */
  R1.prototype.buildUI = function(){
    var self = this, st = this.state;
    var m = this.state.compare ? null : this.molecule();
    var ctrl = this.host.ctrl;
    ctrl.innerHTML = '';

    if(this.state.gallery){
      var cg = UI.card('官能团对照');
      var items = this.cfg.gallery.items;
      cg.appendChild(UI.seg(items.map(function(it, i){ return { key:String(i), label:it.short || ('分子 ' + (i + 1)) }; }),
        String(this.state.gi || 0), function(k){
          self.state.gi = parseInt(k, 10);
          self.buildUI();
          self.updateData();
        }));
      cg.appendChild(UI.note(this.cfg.gallery.note || '四个分子共用同一套球棍渲染，只切换高亮的官能团。'));
      ctrl.appendChild(cg);
      return;
    }
    if(this.state.compare){
      var cA = UI.card('推理三步（五分子同步）');
      cA.appendChild(UI.seg([
        { key:'0', label:'① 数电子对' },
        { key:'1', label:'② 去孤对' },
        { key:'2', label:'③ 得构型' }
      ], String(st.stage || 0), function(k){
        self.applyStage(parseInt(k, 10));
        self.buildUI();
        self.updateData();
      }));
      cA.appendChild(UI.buttons([{ label:'自动演示推理链', onClick:function(){ self.playChain(); } }]));
      cA.appendChild(UI.note('① 中心原子价层电子对数 = 成键电子对 + 孤对电子对；② 孤对电子不与其他原子成键，去掉后只剩成键电子对的取向；③ 把成键原子放上去，就得到分子的空间结构。'));
      ctrl.appendChild(cA);

      var cB = UI.card('图例');
      cB.appendChild(UI.legend([
        { color:'rgba(63,208,192,.7)', label:'成键电子对' },
        { color:'rgba(159,123,255,.75)', label:'孤对电子' },
        { color:'#9fb6cd', label:'成键（σ 键）' }
      ]));
      cB.appendChild(UI.buttons([
        { label:'复位视角', cls:'ghost sm', onClick:function(){ CV.Engine.setView('iso'); } }
      ]));
      ctrl.appendChild(cB);
      return;
    }

    var c0 = UI.card('分子切换');
    var grid = UI.el('div', 'grid2');
    this.cfg.molecules.forEach(function(mm, i){
      var b = UI.el('button', 'btn' + (i === st.mol ? ' on' : ''), mm.formula + '<br><span style="font-size:10.5px;opacity:.75">' + mm.name.replace(/（.*?）/g, '') + '</span>');
      b.type = 'button';
      b.style.textAlign = 'center';
      b.addEventListener('click', function(){
        self.state.mol = i;
        self.state.angle = null;
        self.state.angleValue = null;
        self.buildUI();
        self.build();
        self.updateData();
      });
      grid.appendChild(b);
    });
    c0.appendChild(grid);
    if(this.cfg.molecules.length > 4) c0.appendChild(UI.note('共 ' + this.cfg.molecules.length + ' 个分子，横向滚动或缩放窗口可见全部按钮。'));
    ctrl.appendChild(c0);

    if(m.views && m.views.length > 1){
      var cv = UI.card('结构视图');
      cv.appendChild(UI.seg(m.views.map(function(v, i){ return { key:String(i), label:v.label }; }),
        String(st.view || 0), function(k){
          self.state.view = parseInt(k, 10);
          self.state.angle = null;
          self.buildUI();
          self.build();
          self.updateData();
        }));
      if(m.views[st.view || 0].note) cv.appendChild(UI.note(m.views[st.view || 0].note));
      ctrl.appendChild(cv);
    }

    var c1 = UI.card('模型样式');
    c1.appendChild(UI.seg([
      { key:'ball', label:'球棍' },
      { key:'space', label:'空间填充' },
      { key:'stick', label:'骨架' }
    ], st.style, function(k){ self.state.style = k; self.buildUI(); self.build(); self.updateData(); }));
    var hybBtn = UI.el('button', 'btn' + (st.hyb ? ' on' : ''), st.hyb ? '杂化轨道：显示' : '杂化轨道：隐藏');
    hybBtn.type = 'button';
    hybBtn.style.marginTop = '6px';
    hybBtn.addEventListener('click', function(){ self.state.hyb = !self.state.hyb; self.buildUI(); self.build(); });
    c1.appendChild(hybBtn);
    var symBtn = UI.el('button', 'btn' + (st.symbols ? ' on' : ''), st.symbols ? '元素符号：显示' : '元素符号：隐藏');
    symBtn.type = 'button';
    symBtn.style.marginTop = '6px';
    symBtn.addEventListener('click', function(){ self.state.symbols = !self.state.symbols; self.buildUI(); self.build(); });
    c1.appendChild(symBtn);
    ctrl.appendChild(c1);

    if(m.angles && m.angles.length){
      var c2 = UI.card('键角测量');
      var items = [{ key:'none', label:'关闭' }].concat(m.angles.map(function(a, i){ return { key:String(i), label:a.name }; }));
      c2.appendChild(UI.seg(items, st.angle == null ? 'none' : String(st.angle), function(k){
        self.state.angle = (k === 'none') ? null : parseInt(k, 10);
        self.buildUI();
        self.build();
        self.updateData();
      }));
      var readout = UI.el('div', 'readout');
      readout.id = 'angleReadout';
      readout.innerHTML = '点击“测量”后，拖动绿色弧线端点的圆点即可量角';
      c2.appendChild(readout);
      c2.appendChild(UI.buttons([
        { label:'开始测量', cls:'sm', onClick:function(){
          if(self.state.angle == null) self.state.angle = 0;
          self.buildUI(); self.build(); self.updateData();
        }},
        { label:'复位分子', cls:'ghost sm', onClick:function(){
          self.state.angle = null; self.build(); self.updateData(); self.buildUI();
        }}
      ]));
      c2.appendChild(UI.note('读数由三维坐标实时计算：角度 = arccos(两键方向夹角)，119°28′ 为教材书写法。'));
      ctrl.appendChild(c2);
    }

    if(m.transfer){
      var c3 = UI.card('电子转移演示');
      c3.appendChild(UI.p(m.transfer.text));
      c3.appendChild(UI.buttons([{ label:'演示电子转移', onClick:function(){ self.playTransfer(); } }]));
      ctrl.appendChild(c3);
    }

    var c4 = UI.card('显示提示');
    c4.appendChild(UI.note(this.cfg.hint || '拖动旋转 · 滚轮缩放'));
    c4.appendChild(UI.buttons([{ label:'复位视角', cls:'ghost sm', onClick:function(){ CV.Engine.setView('iso'); } }]));
    ctrl.appendChild(c4);
  };

  R1.prototype.updateData = function(){
    var m = this.state.compare ? null : (this._eff || this.molecule()), data = this.host.data, self = this;
    data.innerHTML = '';

    if(this.state.gallery){
      var gc = UI.card('官能团一览');
      var gi = this.state.gi || 0;
      var it = this.cfg.gallery.items[gi];
      if(it){
        gc.appendChild(UI.p('<b>' + it.caption + '</b><br>' + (it.text || '')));
        (it.facts || []).forEach(function(f){ gc.appendChild(UI.kv(f.k, f.v)); });
      }
      gc.appendChild(UI.table(['分子','官能团','特征反应'], this.cfg.gallery.items.map(function(x){
        return [x.short, x.group, x.reaction];
      })));
      data.appendChild(gc);
      return;
    }
    if(this.state.compare){
      var cmp = this.cfg.compare;
      var c0 = UI.card('五分子对照');
      c0.appendChild(UI.table(['分子','电子对','孤对','构型','键角','杂化'], cmp.items.map(function(it){
        var bp = (it.domains || []).filter(function(d){ return d.type !== 'lone'; }).length;
        var lp = (it.domains || []).filter(function(d){ return d.type === 'lone'; }).length;
        return [it.formula, String(bp + lp), String(lp), it.shape, it.angleText, it.hyb];
      })));
      data.appendChild(c0);

      var c1 = UI.card('推理结论');
      c1.appendChild(UI.p(cmp.note || ''));
      if(cmp.stageNotes && cmp.stageNotes[this.state.stage]){
        c1.appendChild(UI.note('<b>当前步骤：</b>' + cmp.stageNotes[this.state.stage]));
      }
      data.appendChild(c1);
      return;
    }

    var c1 = UI.card('分子数据');
    c1.appendChild(UI.p('<b style="font-size:15px">' + m.formula + '</b>　' + m.name + '<br>' + m.brief));
    c1.appendChild(UI.kvBox(m.facts.map(function(f){ return { k:f.k, v:f.v, cls:(f.k === '键角' ? 'hl' : '') }; })));
    data.appendChild(c1);

    var c2 = UI.card('键角实测');
    if(m.angles && m.angles.length){
      var ca = this.currentAngle();
      if(ca){
        c2.appendChild(UI.kvBox([
          { k:'测量对象', v: m.angles[this.state.angle].name },
          { k:'实时读数', v: U.degToText(ca.deg), cls:'hl' },
          { k:'小数表示', v: ca.deg.toFixed(2) + '°' },
          { k:'教材值', v: m.angles[this.state.angle].expect != null ? U.degToText(m.angles[this.state.angle].expect) : '—' }
        ]));
        c2.appendChild(UI.note('拖动三维视图中的绿色弧线端点可改变角度，读数同步刷新；点“复位分子”恢复教材构型。'));
      } else {
        c2.appendChild(UI.note('在左侧“键角测量”中选择一个角，再点击“测量这个角”。'));
      }
    } else {
      c2.appendChild(UI.note('该结构没有可测量的键角（双原子分子）。'));
    }
    data.appendChild(c2);

    if(this.cfg.phenomena && this.cfg.phenomena.length){
      var cp = UI.card('实验现象（不做仿真）');
      this.cfg.phenomena.forEach(function(ph){
        var row = UI.el('div', 'eq-line');
        row.style.borderLeft = '3px solid ' + (ph.color || '#3fd0c0');
        row.innerHTML = '<div class="side" style="color:' + (ph.color || '#3fd0c0') + '">' + ph.title + '</div>' +
          '<div class="eq" style="font-weight:400;font-size:12.5px">' + ph.text + '</div>';
        cp.appendChild(row);
      });
      cp.appendChild(UI.note('以上为教材描述的实验现象，画面不做实验仿真、不生成实验数据。'));
      data.appendChild(cp);
    }

    var c3 = UI.card('成键与杂化');
    var bondCount = m.bonds.length;
    var piCount = m.bonds.filter(function(b){ return b.order > 1; }).length;
    c3.appendChild(UI.kvBox([
      { k:'σ 键数目', v: String(bondCount) },
      { k:'π 键数目', v: String(piCount * (m.key === 'c2h2' ? 2 : 1)) },
      { k:'杂化方式', v: (m.hyb ? { sp:'sp 杂化', sp2:'sp² 杂化', sp3:'sp³ 杂化' }[m.hyb.type] : '—') }
    ]));
    c3.appendChild(UI.legend([
      { color:'#9fb6cd', label:'σ 键（头碰头重叠）' },
      { color:'#f5a524', label:'π 键（肩并肩重叠）' },
      { color:'rgba(63,208,192,.55)', label:'杂化轨道' },
      { color:'rgba(122,162,255,.6)', label:'孤对电子' }
    ]));
    if(m.note) c3.appendChild(UI.note(m.note));
    data.appendChild(c3);

    if(m.radiusInfo){
      var c4 = UI.card('离子半径对比');
      c4.appendChild(UI.kvBox(m.radiusInfo.map(function(r){ return { k:r.k, v:r.v }; })));
      c4.appendChild(UI.note('数据为 Shannon 有效离子半径（Na⁺、Cl⁻ 均为六配位），三维球体按该比例绘制。'));
      data.appendChild(c4);
    }
  };


  /* ============================================================
     多分子对照（VSEPR 推理链）：配置里每个 item 提供中心原子、原子坐标、
     电子对方向与类型、键角与杂化；渲染层只负责按 stage 显示/隐藏。
     ============================================================ */
  R1.prototype.buildCompare = function(){
    this.clearGroup();
    var self = this, items = this.cfg.compare.items;
    var w = (this.stage && this.stage.clientWidth) || 900;
    var h = (this.stage && this.stage.clientHeight) || 600;
    var aspect = w / Math.max(h, 1);
    var cols = aspect >= 1.9 ? Math.min(items.length, 5) : (aspect >= 1.0 ? 3 : 2);
    var rows = Math.ceil(items.length / cols);
    var sx = cols >= 5 ? 2.9 : (cols === 3 ? 3.2 : 3.6), sy = 3.3;

    this._cmp = [];
    items.forEach(function(it, i){
      var col = i % cols, row = Math.floor(i / cols);
      var off = new THREE.Vector3((col - (cols - 1) / 2) * sx, ((rows - 1) / 2 - row) * sy, 0);
      self._cmp.push(self.buildCompareItem(it, off, i));
    });

    var radius = Math.max(cols * sx * 0.58, rows * sy * 0.62) + 0.9;
    CV.Engine.fit(radius, new THREE.Vector3(0, 0, 0));
    this.applyStage(this.state.stage || 0, true);
  };

  R1.prototype.buildCompareItem = function(it, off, idx){
    var self = this;
    var g = new THREE.Group();
    g.position.copy(off);
    this.group.add(g); this._meshes.push(g);

    var rec = { group:g, item:it, domainsBond:[], domainsLone:[], atoms:[], bonds:[], label:null };

    /* 中心原子 */
    var cEl = it.center.el, cR = it.center.r || 0.36;
    var cMesh = new THREE.Mesh(new THREE.SphereGeometry(cR, 24, 16), CV.materials.ball(U.color(cEl)));
    g.add(cMesh); rec.atoms.push(cMesh);

    /* 电子对（成键电子对 / 孤对电子） */
    (it.domains || []).forEach(function(d){
      var dir = new THREE.Vector3().fromArray(d.dir).normalize();
      var lone = d.type === 'lone';
      var lobe = new THREE.Mesh(
        new THREE.SphereGeometry(1, 16, 12),
        new THREE.MeshStandardMaterial({
          color:new THREE.Color(lone ? '#9f7bff' : '#3fd0c0'),
          transparent:true, opacity:lone ? 0.36 : 0.24, roughness:0.75, depthWrite:false
        })
      );
      lobe.scale.set(0.27, 0.27, 0.55);
      lobe.position.copy(dir.clone().multiplyScalar(0.64));
      lobe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      g.add(lobe);
      (lone ? rec.domainsLone : rec.domainsBond).push(lobe);
    });

    /* 外围原子与键 */
    (it.atoms || []).forEach(function(a){
      var p = new THREE.Vector3().fromArray(a.pos);
      var mesh = new THREE.Mesh(new THREE.SphereGeometry(a.r || 0.24, 20, 14), CV.materials.ball(U.color(a.el)));
      mesh.position.copy(p);
      g.add(mesh); rec.atoms.push(mesh);

      var dir = p.clone().normalize(), len = p.length();
      var cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, len, 12),
        new THREE.MeshStandardMaterial({ color:0x9fb6cd, roughness:0.45, metalness:0.2 })
      );
      cyl.position.copy(p.clone().multiplyScalar(0.5));
      cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      g.add(cyl); rec.bonds.push(cyl);
    });

    /* 分子标签 */
    var tag = U.el('div', 'cmp-tag', '');
    var obj = new CSS2DObject(tag);
    obj.position.set(0, -1.65, 0);
    g.add(obj); rec.label = tag;

    return rec;
  };

  R1.prototype.applyStage = function(stage, instant){
    var self = this;
    this.state.stage = stage;
    (this._cmp || []).forEach(function(rec){
      var it = rec.item;
      var bp = (it.domains || []).filter(function(d){ return d.type !== 'lone'; }).length;
      var lp = (it.domains || []).filter(function(d){ return d.type === 'lone'; }).length;
      rec.domainsBond.forEach(function(o){ self.fadeTo(o, stage <= 1, 0.24); });
      rec.domainsLone.forEach(function(o){ self.fadeTo(o, stage === 0, 0.36); });
      rec.atoms.concat(rec.bonds).forEach(function(o){ self.fadeTo(o, stage === 2, 1); });

      var text = '';
      if(stage === 0) text = it.formula + '｜价层电子对 ' + (bp + lp) + ' 对（成键 ' + bp + ' + 孤对 ' + lp + '）';
      else if(stage === 1) text = it.formula + '｜去掉 ' + lp + ' 对孤对，剩 ' + bp + ' 对成键电子对';
      else text = it.formula + '｜' + it.shape + '，键角 ' + it.angleText + '，' + it.hyb;
      if(rec.label){
        rec.label.textContent = text;
        rec.label.className = 'cmp-tag' + (stage === 2 ? ' done' : '');
      }
      if(instant){
        rec.domainsBond.forEach(function(o){ o.material.opacity = stage <= 1 ? 0.24 : 0; o.visible = stage <= 1; });
        rec.domainsLone.forEach(function(o){ o.material.opacity = stage === 0 ? 0.36 : 0; o.visible = stage === 0; });
        rec.atoms.concat(rec.bonds).forEach(function(o){ o.material.opacity = stage === 2 ? 1 : 0; o.visible = stage === 2; });
        self._fades = [];
      }
    });
  };

  R1.prototype.playChain = function(){
    var self = this, seq = [0, 1, 2], i = 0;
    if(this._chainTimer) clearInterval(this._chainTimer);
    this.applyStage(seq[0]);
    this.buildUI();
    this._chainTimer = setInterval(function(){
      i++;
      if(i >= seq.length){ clearInterval(self._chainTimer); self._chainTimer = null; return; }
      self.applyStage(seq[i]);
      self.buildUI();
    }, 1400);
  };

  /* ---------- 反应位点高亮（脉冲圆环） ---------- */
  R1.prototype.buildSites = function(){
    var self = this, m = this._eff || this.molecule();
    this._pulse = [];
    if(!m.sites || !this.atomPos) return;
    m.sites.forEach(function(s, i){
      var p = self.atomPos[s.i];
      if(!p) return;
      var ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.028, 8, 32),
        new THREE.MeshStandardMaterial({ color:new THREE.Color(s.color || '#ffd166'), transparent:true, opacity:0.6, roughness:0.5 })
      );
      ring.position.copy(p);
      ring.rotation.x = Math.PI / 2;
      self.group.add(ring); self._meshes.push(ring); self._pulse.push(ring);

      if(s.label){
        var tag = U.el('div', 'site-tag', s.label);
        if(s.color) tag.style.borderColor = s.color;
        var obj = new CSS2DObject(tag);
        obj.position.copy(p).add(new THREE.Vector3(0, 0.78, 0));
        self.group.add(obj); self._meshes.push(obj);
      }
    });
  };

  /* ---------- 双线桥（SVG 覆盖层） ---------- */
  R1.prototype.buildBridge = function(){
    var b = (this._eff || this.molecule()).bridge;
    var old = document.getElementById('bridgeCard');
    if(old) old.parentNode.removeChild(old);
    this.host.stage.classList.toggle('has-bridge', !!b);
    if(!b){ this._bridge = null; return; }

    var card = U.el('div', 'bridge-card');
    card.id = 'bridgeCard';
    var title = b.title || '电子转移';
    if(title.indexOf('双线桥') < 0) title = '双线桥 · ' + title;
    card.appendChild(U.el('div', 'bridge-head', title));

    var eq = U.el('div', 'bridge-eq');
    (b.tokens || []).forEach(function(tk){
      var span = U.el('span', tk.id ? 'tok' : null, tk.t);
      if(tk.id) span.dataset.tok = tk.id;
      eq.appendChild(span);
    });
    card.appendChild(eq);

    if(b.caption) card.appendChild(U.el('div', 'bridge-caption', b.caption));

    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'bridge-svg');
    card.appendChild(svg);
    this.host.stage.appendChild(card);
    this._bridge = { cfg:b, card:card, svg:svg };
    var self = this;
    requestAnimationFrame(function(){ self.drawBridge(); });
  };

  R1.prototype.drawBridge = function(){
    var br = this._bridge;
    if(!br) return;
    var svg = br.svg, card = br.card;
    var rect = card.getBoundingClientRect();
    if(!rect.width) return;
    var W = rect.width, H = rect.height;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    while(svg.firstChild) svg.removeChild(svg.firstChild);

    var ns = 'http://www.w3.org/2000/svg';
    var defs = document.createElementNS(ns, 'defs');
    svg.appendChild(defs);
    var usedUp = 0, usedDown = 0;

    (br.cfg.lines || []).forEach(function(ln, idx){
      var color = ln.color || '#3fd0c0';
      var a = card.querySelector('[data-tok="' + ln.from + '"]');
      var c = card.querySelector('[data-tok="' + ln.to + '"]');
      if(!a || !c) return;
      var ra = a.getBoundingClientRect(), rc = c.getBoundingClientRect();

      /* 箭头标记（每条线一个，颜色随线） */
      var marker = document.createElementNS(ns, 'marker');
      marker.setAttribute('id', 'bridge-arrow-' + idx);
      marker.setAttribute('viewBox', '0 0 8 8');
      marker.setAttribute('refX', '7');
      marker.setAttribute('refY', '4');
      marker.setAttribute('markerWidth', '7');
      marker.setAttribute('markerHeight', '7');
      marker.setAttribute('orient', 'auto');
      var head = document.createElementNS(ns, 'path');
      head.setAttribute('d', 'M0,0 L8,4 L0,8 Z');
      head.setAttribute('fill', color);
      marker.appendChild(head);
      defs.appendChild(marker);

      var up = ln.dir !== 'down';
      var x1 = ra.left - rect.left + ra.width / 2;
      var x2 = rc.left - rect.left + rc.width / 2;
      /* 上线从文字上沿出发、下线从文字下沿出发，绝不穿过方程式 */
      var y1 = up ? (ra.top - rect.top - 6) : (ra.bottom - rect.top + 6);
      var y2 = up ? (rc.top - rect.top - 6) : (rc.bottom - rect.top + 6);
      var n = up ? (usedUp++) : (usedDown++);
      var bulge = 26 + n * 12;

      var path = document.createElementNS(ns, 'path');
      path.setAttribute('d', 'M ' + x1 + ' ' + y1 +
        ' C ' + x1 + ' ' + (y1 + (up ? -bulge : bulge)) + ', ' +
        x2 + ' ' + (y2 + (up ? -bulge : bulge)) + ', ' + x2 + ' ' + y2);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', color);
      path.setAttribute('stroke-width', '1.6');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('marker-end', 'url(#bridge-arrow-' + idx + ')');
      svg.appendChild(path);

      /* 标注放在弧顶外侧（上线的文字在上、下线的文字在下） */
      var label = document.createElementNS(ns, 'text');
      label.setAttribute('x', (x1 + x2) / 2);
      label.setAttribute('y', up ? (Math.min(y1, y2) - bulge - 8) : (Math.max(y1, y2) + bulge + 16));
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('fill', color);
      label.setAttribute('font-size', '12');
      label.setAttribute('font-weight', '600');
      label.textContent = ln.text || '';
      svg.appendChild(label);
    });
  };

  /* ---------------- 其他接口 ---------------- */
  R1.prototype.projection = function(){
    var out = [];
    if(this.state.gallery){
      (this._gallery || []).forEach(function(g){
        var base = g.group.position;
        (g.geometry.atoms || []).forEach(function(a){
          out.push({ p:[base.x + a.pos[0], base.y + a.pos[1], base.z + a.pos[2]],
            r:a.r || (a.el === 'H' ? 0.22 : 0.34), color:U.color(a.el), label:a.el });
        });
      });
      return out;
    }
    if(this.state.compare){
      (this._cmp || []).forEach(function(rec){
        var base = rec.group.position;
        out.push({ p:[base.x, base.y, base.z], r:rec.item.center.r || 0.36, color:U.color(rec.item.center.el), label:rec.item.center.el });
        (rec.item.atoms || []).forEach(function(a){
          out.push({ p:[base.x + a.pos[0], base.y + a.pos[1], base.z + a.pos[2]], r:a.r || 0.24, color:U.color(a.el), label:a.el });
        });
      });
      return out;
    }
    var m = this.molecule();
    if(!this.atomPos) return null;
    this.atomPos.forEach(function(p, i){
      out.push({ p:[p.x, p.y, p.z], r:(R_VDW[m.atoms[i].el] || 1.2) * 0.45, color:U.color(m.atoms[i].el), label:m.atoms[i].el });
    });
    return out;
  };

  R1.prototype.pickInfo = function(cx, cy){
    if(this.state.compare || !this.atomMeshes || !this.atomMeshes.length) return null;
    var ray = CV.Engine.ray(cx, cy);
    var hits = ray.intersectObjects(this.atomMeshes, false);
    if(!hits.length) return null;
    var mesh = hits[0].object;
    var idx = mesh.userData.atom;
    var m = this._eff || this.molecule();
    var atom = m.atoms[idx];
    if(!atom) return null;
    var bonds = (m.bonds || []).filter(function(b){ return b.a === idx || b.b === idx; }).length;
    var el = U.ELEMENTS[atom.el] || {};
    return {
      title: atom.el + '（' + (el.name || '原子') + '）',
      rows:[
        { k:'成键数', v: String(bonds) },
        { k:'坐标', v: '(' + atom.pos.map(function(x){ return Math.round(x * 100) / 100; }).join(', ') + ')' },
        { k:'分子', v: m.formula || '' }
      ]
    };
  };


  /* ============================================================
     官能团展厅：多个分子并排，共用同一套球棍渲染
     cfg.gallery = { items:[{geometryId, caption}], note }
     ============================================================ */
  R1.prototype.buildGallery = function(cfg){
    this.clearGroup();
    var self = this, items = cfg.gallery.items;
    var w = (this.stage && this.stage.clientWidth) || 900;
    var h = (this.stage && this.stage.clientHeight) || 600;
    var cols = items.length <= 2 ? items.length : (w / Math.max(h, 1) < 1.0 ? 2 : 4);
    var rows = Math.ceil(items.length / cols);
    var sx = cols >= 4 ? 3.4 : 4.0, sy = 3.4;
    this._gallery = [];

    items.forEach(function(it, i){
      var G = CV.geometryLib[it.geometryId];
      if(!G) return;
      var col = i % cols, row = Math.floor(i / cols);
      var off = new THREE.Vector3((col - (cols - 1) / 2) * sx, ((rows - 1) / 2 - row) * sy, 0);
      var g = new THREE.Group();
      g.position.copy(off);
      self.group.add(g); self._meshes.push(g);

      var atoms = G.atoms || [];
      atoms.forEach(function(a){
        var mesh = new THREE.Mesh(
          new THREE.SphereGeometry(a.r || (a.el === 'H' ? 0.22 : 0.34), 20, 14),
          CV.materials.ball(U.color(a.el))
        );
        mesh.position.fromArray(a.pos);
        g.add(mesh);
        mesh.userData.galleryItem = i;
      });
      (G.bonds || []).forEach(function(b){
        var p1 = new THREE.Vector3().fromArray(atoms[b.a].pos);
        var p2 = new THREE.Vector3().fromArray(atoms[b.b].pos);
        var dir = p2.clone().sub(p1), len = dir.length();
        var cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, len, 10),
          new THREE.MeshStandardMaterial({ color: b.dative ? 0x8fd3ff : 0x9fb6cd, roughness:0.45, metalness:0.2 })
        );
        cyl.position.copy(p1.clone().add(p2).multiplyScalar(0.5));
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        g.add(cyl);
      });

      var tag = U.el('div', 'cmp-tag', it.caption || (G.formula + ' ' + G.name));
      var obj = new CSS2DObject(tag);
      obj.position.set(0, -2.1, 0);
      g.add(obj);
      self._gallery.push({ group:g, item:it, tag:tag, geometry:G });
    });

    var radius = Math.max(cols * sx * 0.58, rows * sy * 0.6) + 1.0;
    CV.Engine.fit(radius, new THREE.Vector3(0, 0.2, 0));
  };

  R1.prototype.applyHash = function(key){
    if(!this.cfg.molecules) return false;
    var keys = this.cfg.molecules.map(function(m){ return m.key; });
    var i = keys.indexOf(key);
    if(i < 0) return false;
    this.state.molecule = i;
    this.buildUI();
    this.build();
    this.updateData();
    return true;
  };

  R1.prototype.focusAt = function(focus){
    U.toast('该步骤对应的视角已在图中标出');
  };

  R1.prototype.setView = function(name){ CV.Engine.setView(name); };

  R1.prototype.resize = function(){};

  R1.prototype.dispose = function(){
    if(this._chainTimer){ clearInterval(this._chainTimer); this._chainTimer = null; }
    if(this.stage){
      this.stage.removeEventListener('pointerdown', this._onDown);
      this.stage.removeEventListener('pointermove', this._onMove);
      this.stage.removeEventListener('pointerup', this._onUp);
      this.stage.classList.remove('has-bridge');
    }
    var card = document.getElementById('bridgeCard');
    if(card) card.parentNode.removeChild(card);
    this._bridge = null;
    this.clearGroup();
    CV.Engine.disposeGroup(this.group);
  };

  CV.renderers = CV.renderers || {};
  CV.renderers.R1 = R1;
})();
