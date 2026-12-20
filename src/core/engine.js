/* ============================================================
   三维引擎层：场景、相机、轨道控制、CSS2D 标签、拾取、渲染循环
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  var Engine = {
    ready:false,
    scene:null, camera:null, renderer:null, labelRenderer:null,
    controls:null, stage:null, canvas:null, labelLayer:null,
    _tweens:[], _loopFns:[], _clock:null, _last:0,
    _tweening:false,

    init: function(){
      var self = this;
      this.stage = document.getElementById('stage');
      this.canvas = document.getElementById('gl');
      this.labelLayer = document.getElementById('labels');

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(42, 1, 0.05, 400);
      this.camera.position.set(4.4, 3.4, 6.2);

      var ok = true;
      /* 先探测 WebGL 能力：这样在无 WebGL 的环境里不会由 three 抛错，控制台保持干净 */
      var probe = document.createElement('canvas');
      var glCtx = null;
      try{
        glCtx = probe.getContext('webgl2') || probe.getContext('webgl');
      }catch(err){ glCtx = null; }
      if(!glCtx){
        ok = false;
        this.renderer = null;
        this._showGLFallback();
      }
      try{
        if(ok){
          this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas, antialias: true, alpha: false,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: true   /* 供教师模式导出 PNG */
          });
          this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          this.renderer.localClippingEnabled = true;
          this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        }
      }catch(err){
        ok = false;
        this.renderer = null;
        this._showGLFallback();
      }
      this.glAvailable = ok;

      if(ok){
        this.labelRenderer = new CSS2DRenderer({ element: this.labelLayer });
        this.labelRenderer.domElement.style.position = 'absolute';
        this.labelRenderer.domElement.style.top = '0';
        this.labelRenderer.domElement.style.left = '0';
        this.labelRenderer.domElement.style.pointerEvents = 'none';
      }

      this.controls = new OrbitControls(this.camera, this.canvas);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.09;
      this.controls.rotateSpeed = 0.85;
      this.controls.panSpeed = 0.7;
      this.controls.minDistance = 1.6;
      this.controls.maxDistance = 40;
      this.controls.target.set(0, 0, 0);

      /* 灯光：主光 + 补光 + 环境光，保证暗色背景下球体有体积感 */
      this.scene.add(new THREE.AmbientLight(0xffffff, 0.55));
      var key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(5, 8, 6); this.scene.add(key);
      var fill = new THREE.DirectionalLight(0x9fc4ff, 0.85); fill.position.set(-6, -3, -5); this.scene.add(fill);
      var rim = new THREE.DirectionalLight(0x66e0ff, 0.5); rim.position.set(0, -6, 4); this.scene.add(rim);

      this.onResize();
      window.addEventListener('resize', function(){ self.onResize(); }, { passive:true });

      this._clock = new THREE.Clock();
      this._last = performance.now();
      this._raf();
      this.ready = true;
      return ok;
    },

    _showGLFallback: function(){
      var box = document.createElement('div');
      box.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);max-width:420px;' +
        'padding:18px 20px;border:1px solid #4a3a1e;background:#1b1508;border-radius:12px;color:#f0d9a8;' +
        'font-size:13px;line-height:1.7;text-align:center;z-index:60;';
      box.innerHTML = '<b>当前浏览器未启用三维绘制</b><br>本页需要 WebGL 支持：请使用新版 Chrome / Edge / 火狐浏览器打开，' +
        '或在浏览器设置中开启“硬件加速”。文字与数据面板仍可正常阅读。';
      this.stage.appendChild(box);
    },

    onResize: function(){
      if(!this.stage) return;
      var w = this.stage.clientWidth || 800, h = this.stage.clientHeight || 600;
      this.camera.aspect = w / Math.max(h, 1);
      this.camera.updateProjectionMatrix();
      if(this.renderer) this.renderer.setSize(w, h, false);
      if(this.labelRenderer) this.labelRenderer.setSize(w, h);
      if(this._resizeFns) for(var i=0;i<this._resizeFns.length;i++) this._resizeFns[i](w, h);
      if(CV.App && CV.App.renderer && CV.App.renderer.resize) CV.App.renderer.resize(w, h);
    },

    onResizeRegister: function(fn){ (this._resizeFns = this._resizeFns || []).push(fn); },

    size: function(){
      return { w: this.stage.clientWidth || 800, h: this.stage.clientHeight || 600 };
    },

    /* 相机视角切换：等轴 / 正视 / 俯视 / 侧视 */
    setView: function(name, duration){
      var s = this.size(), aspect = s.w / Math.max(s.h, 1);
      var R = this.contentRadius || 3.2;
      var fov = this.camera.fov * Math.PI / 180;
      var distV = R / Math.tan(fov / 2);
      var distH = distV / Math.max(aspect, 0.45);
      var d = Math.min(Math.max(distV, distH) * 1.02, 60);
      var pos = {
        iso:   [d * 0.62, d * 0.55, d * 0.78],
        front: [0, 0, d * 1.05],
        top:   [0, d * 1.05, 0.001],
        side:  [d * 1.05, 0, 0.001]
      }[name] || [d * 0.62, d * 0.55, d * 0.78];
      this.flyTo(new THREE.Vector3(pos[0], pos[1], pos[2]), new THREE.Vector3(0, 0, 0), duration == null ? 0.55 : duration);
      this.currentView = name;
      if(this.onViewChange) this.onViewChange(name);
    },

    flyTo: function(pos, target, dur){
      var self = this;
      this._tweens = [];
      var fromPos = this.camera.position.clone();
      var fromTgt = this.controls.target.clone();
      var t0 = performance.now();
      var t = { t0: t0, dur: (dur || 0.55) * 1000, fromPos: fromPos, fromTgt: fromTgt, pos: pos, tgt: target };
      this._tweens.push(t);
      this._tweening = true;
      return new Promise(function(res){ t.done = res; });
    },

    fit: function(radius, center){
      var s = this.size(), aspect = s.w / Math.max(s.h, 1);
      var fov = this.camera.fov * Math.PI / 180;
      this.contentRadius = radius;
      var dist = radius / Math.tan(fov / 2) / Math.max(aspect, 0.45) * 1.02;
      var dir = this.camera.position.clone().sub(this.controls.target).normalize();
      if(!isFinite(dir.x)) dir.set(0.6, 0.5, 0.8).normalize();
      var c = center || new THREE.Vector3(0, 0, 0);
      this.flyTo(c.clone().add(dir.multiplyScalar(dist)), c.clone(), 0.5);
    },

    /* 屏幕坐标 → 射线 */
    ray: function(clientX, clientY){
      var rect = this.stage.getBoundingClientRect();
      var ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      var rc = new THREE.Raycaster();
      rc.setFromCamera(ndc, this.camera);
      return rc;
    },

    /* CSS2D 标签 */
    addLabel: function(text, pos, cls){
      var div = document.createElement('div');
      div.className = 'lbl ' + (cls || '');
      div.innerHTML = text;
      var obj = new CSS2DObject(div);
      obj.position.copy(pos);
      this.scene.add(obj);
      return obj;
    },

    /* 资源释放 */
    disposeGroup: function(group){
      if(!group) return;
      group.traverse(function(o){
        if(o.isCSS2DObject && o.element && o.element.parentNode){
          o.element.parentNode.removeChild(o.element);
        }
        if(o.geometry && o.geometry.dispose && !(o.geometry.userData && o.geometry.userData.shared)){
          o.geometry.dispose();
        }
        if(o.material){
          var mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(function(m){ if(m.map) m.map.dispose(); m.dispose(); });
        }
      });
      if(group.parent) group.parent.remove(group);
    },

    addLoop: function(fn){ this._loopFns.push(fn); return fn; },
    clearLoops: function(){ this._loopFns = []; },

    _raf: function(){
      var self = this;
      requestAnimationFrame(function(){ self._raf(); });
      var now = performance.now();
      var dt = Math.min((now - this._last) / 1000, 0.06);
      this._last = now;

      /* 相机补间 */
      if(this._tweens.length){
        var tw = this._tweens[0];
        var k = Math.min((now - tw.t0) / tw.dur, 1);
        var e = CV.util.easeInOut(k);
        this.camera.position.lerpVectors(tw.fromPos, tw.pos, e);
        this.controls.target.lerpVectors(tw.fromTgt, tw.tgt, e);
        this.camera.lookAt(this.controls.target);
        if(k >= 1){ this._tweens.shift(); this._tweening = false; if(tw.done) tw.done(); }
      } else {
        this._tweening = false;
      }

      /* 动画统一走 TimelineController：暂停时 dt=0，变速时按倍率缩放（A5'/A6'） */
      /* dt 在这里是秒；Timeline.scale 以毫秒计（duration*1000），换算后再还原为秒交给渲染器 */
      var gated = dt;
      if(CV.Timeline && CV.Timeline.cur){
        gated = CV.Timeline.scale(dt * 1000) / 1000;
      }
      for(var i=0;i<this._loopFns.length;i++){
        try{ this._loopFns[i](gated, now); }catch(err){ this._loopFns.splice(i--, 1); }
      }
      this.controls.update();

      if(this.renderer && this.scene.visible !== false){
        this.renderer.render(this.scene, this.camera);
      }
      if(this.labelRenderer){ this.labelRenderer.render(this.scene, this.camera); }
      if(this._postRender) this._postRender(dt);
    }
  };

  /* 通用材质工厂 */
  CV.materials = {
    ball: function(color, opts){
      opts = opts || {};
      return new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness: opts.roughness != null ? opts.roughness : 0.34,
        metalness: opts.metalness != null ? opts.metalness : 0.06,
        transparent: !!opts.transparent,
        opacity: opts.opacity != null ? opts.opacity : 1,
        clippingPlanes: opts.clippingPlanes || [],
        side: opts.side || THREE.FrontSide,
        depthWrite: opts.depthWrite != null ? opts.depthWrite : true
      });
    },
    line: function(color, opacity){
      return new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: opacity == null ? 1 : opacity });
    },
    tube: function(color, opts){
      opts = opts || {};
      return new THREE.MeshStandardMaterial({
        color: new THREE.Color(color), roughness: 0.5, metalness: 0.1,
        transparent: !!opts.transparent, opacity: opts.opacity != null ? opts.opacity : 1,
        clippingPlanes: opts.clippingPlanes || []
      });
    }
  };

  CV.Engine = Engine;
})();
