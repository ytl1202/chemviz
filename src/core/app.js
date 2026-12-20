/* ============================================================
   应用外壳：三级章节卡片栏、四块知识面板、目标提示、长按信息卡、
   教师模式（隐藏答案 / PNG / CSV）、移动端抽屉
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var U = CV.util, UI = CV.ui;

  var App = {
    current:null,
    renderer:null,
    view:'iso',
    cbBook:'xb2', cbChap:2, cbSec:'xb2-3-3',
    teacher:{ on:false, hideAnswers:false },

    init: function(){
      var self = this;
      this.stage = document.getElementById('stage');
      this.navEl = document.getElementById('nav');
      this.sideEl = document.getElementById('side');
      this.crumbEl = document.getElementById('crumb');
      this.titleEl = document.getElementById('stageTitle');
      this.subEl = document.getElementById('stageSub');
      this.pathEl = document.getElementById('stagePath');
      this.conclusionEl = document.getElementById('conclusion');
      this.knowConclusion = document.getElementById('knowConclusion');
      this.knowWhy = document.getElementById('knowWhy');
      this.chartWrap = document.getElementById('chartwrap');
      this.chart = document.getElementById('chart');
      this.chartCtx = this.chart.getContext('2d');
      this.rulerEl = document.getElementById('ruler');
      this.miniEl = document.getElementById('miniviews');
      this.paneCtrl = document.getElementById('pane-ctrl');
      this.paneData = document.getElementById('pane-data');
      this.paneQuiz = document.getElementById('pane-quiz');
      this.fadeEl = document.getElementById('stageFade');
      this.goalEl = document.getElementById('goalHint');
      this.infoEl = document.getElementById('infoCard');

      CV.Engine.init();
      if(CV.normalizeConfigs) CV.normalizeConfigs();
      CV.Engine.onViewChange = function(v){ self.syncViewButtons(v); };

      this.buildNav();
      this.bindShell();
      this.bindTouch();
      this.updateOnlineState();
      this.syncChartSize();
      window.addEventListener('resize', function(){ self.syncChartSize(); });
      window.addEventListener('online', function(){ self.updateOnlineState(); });
      window.addEventListener('offline', function(){ self.updateOnlineState(); });

      /* 支持 ?id=p3 直达 */
      var id = null;
      try{
        var m = /[?&]id=([^&]+)/.exec(window.location.search || '');
        if(m) id = decodeURIComponent(m[1]);
      }catch(err){ id = null; }
      this.bindTools();
      this.loadModule(id && CV.configs[id] ? id : 'm4');
      this.readHash();
    },

    host: function(){
      var self = this;
      return {
        scene: CV.Engine.scene,
        camera: CV.Engine.camera,
        stage: this.stage,
        chart: this.chart,
        ctx: this.chartCtx,
        ruler: this.rulerEl,
        ctrl: this.paneCtrl,
        data: this.paneData,
        ui: UI, util: U,
        onFrame: function(fn){ CV.Engine.addLoop(fn); },
        setStageMode: function(mode){ self.setStageMode(mode); },
        setConclusion: function(html){ self.conclusionEl.innerHTML = html; },
        setTitle: function(t, s, path){ self.titleEl.textContent = t; self.subEl.textContent = s; self.pathEl.textContent = path || ''; },
        toast: U.toast,
        openPanel: function(){}
      };
    },

    /* ---------------- 左侧目录 ---------------- */
    buildNav: function(){
      var self = this;
      var body = document.getElementById('navBody');
      CV.catalog.books.forEach(function(book){
        var box = U.el('div', 'book');
        var head = U.el('button', 'book-h');
        head.type = 'button';
        head.innerHTML = '<span class="dot"></span><span>' + book.name + '</span><span class="cnt">' +
          book.chapters.reduce(function(a, c){ return a + c.secs.filter(function(s){ return s.mod; }).length; }, 0) + ' 节可交互</span>';
        head.addEventListener('click', function(){
          var chaps = box.querySelectorAll('.chap');
          var anyOpen = Array.prototype.some.call(chaps, function(c){ return c.classList.contains('open'); });
          Array.prototype.forEach.call(chaps, function(c){ c.classList.toggle('open', !anyOpen); });
        });
        box.appendChild(head);

        book.chapters.forEach(function(ch){
          var wrap = U.el('div', 'chap');
          var chHead = U.el('button', 'chap-h');
          chHead.type = 'button';
          chHead.innerHTML = '<span class="arw">▶</span><span>' + ch.name + '</span>';
          chHead.addEventListener('click', function(){ wrap.classList.toggle('open'); });
          wrap.appendChild(chHead);

          var secs = U.el('div', 'secs');
          ch.secs.forEach(function(sec){
            var b = U.el('button', 'sec' + (sec.mod ? ' live' : ''));
            b.type = 'button';
            b.dataset.sec = sec.id;
            if(sec.mod) b.dataset.mod = sec.mod;
            b.innerHTML = '<span>' + sec.name + '</span><span class="tag">' + (sec.mod ? '三维' : '待建') + '</span>';
            b.addEventListener('click', function(){
              if(sec.mod){ self.loadModule(sec.mod, sec.id); self.closeDrawers(); }
              else{ U.toast('本节内容将在后续轮次提供（当前已实现 14 个模块）'); }
            });
            secs.appendChild(b);
          });
          wrap.appendChild(secs);
          box.appendChild(wrap);
        });
        body.appendChild(box);
      });

      var search = document.getElementById('navSearch');
      search.addEventListener('input', function(){
        var q = search.value.trim();
        body.querySelectorAll('.sec').forEach(function(el){
          el.style.display = (!q || el.textContent.indexOf(q) >= 0) ? '' : 'none';
        });
        body.querySelectorAll('.chap').forEach(function(ch){
          var any = Array.prototype.some.call(ch.querySelectorAll('.sec'), function(s){ return s.style.display !== 'none'; });
          ch.style.display = any ? '' : 'none';
          if(q) ch.classList.add('open');
        });
        body.querySelectorAll('.book').forEach(function(bk){
          var any = Array.prototype.some.call(bk.querySelectorAll('.chap'), function(c){ return c.style.display !== 'none'; });
          bk.style.display = any ? '' : 'none';
        });
      });
    },

    markActive: function(secId){
      document.querySelectorAll('.sec.active').forEach(function(e){ e.classList.remove('active'); });
      var target = document.querySelector('.sec[data-sec="' + secId + '"]');
      if(target){
        target.classList.add('active');
        var chap = target.closest('.chap');
        if(chap) chap.classList.add('open');
      }
    },

    /* ---------------- 三级章节卡片栏 ---------------- */
    renderChapterBar: function(){
      var self = this;
      var booksEl = document.getElementById('cbBooks');
      var chapEl = document.getElementById('cbChapters');
      var secEl = document.getElementById('cbSections');
      if(!booksEl) return;

      var book = CV.catalog.books.filter(function(b){ return b.id === self.cbBook; })[0] || CV.catalog.books[0];
      var chap = book.chapters[self.cbChap] || book.chapters[0];

      booksEl.innerHTML = '';
      CV.catalog.books.forEach(function(b){
        var chip = U.el('button', 'cb-chip' + (b.id === self.cbBook ? ' on' : ''), b.short);
        chip.type = 'button';
        chip.addEventListener('click', function(){
          self.cbBook = b.id;
          self.cbChap = 0;
          self.renderChapterBar();
          self.syncNavBook(b.id);
        });
        booksEl.appendChild(chip);
      });

      chapEl.innerHTML = '';
      book.chapters.forEach(function(c, i){
        var short = c.name.replace(/^第[一二三四五六七八九十]+章\s*/, '');
        var chip = U.el('button', 'cb-chip' + (i === self.cbChap ? ' on' : ''), short);
        chip.type = 'button';
        chip.title = c.name;
        chip.addEventListener('click', function(){
          self.cbChap = i;
          self.renderChapterBar();
        });
        chapEl.appendChild(chip);
      });

      secEl.innerHTML = '';
      (chap.secs || []).forEach(function(s){
        var chip = U.el('button', 'cb-chip' + (s.id === self.cbSec ? ' on' : '') + (s.mod ? '' : ' dim'), s.name.replace(/^第[一二三四五六七八九十]+节\s*/, ''));
        chip.type = 'button';
        chip.title = s.name;
        chip.addEventListener('click', function(){
          if(s.mod){ self.loadModule(s.mod, s.id); }
          else { U.toast('本节内容将在后续轮次提供'); }
        });
        secEl.appendChild(chip);
      });
    },

    syncNavBook: function(bookId){
      var body = document.getElementById('navBody');
      var books = body.querySelectorAll('.book');
      for(var i = 0; i < CV.catalog.books.length; i++){
        if(CV.catalog.books[i].id === bookId && books[i]){
          books[i].querySelectorAll('.chap').forEach(function(c){ c.classList.add('open'); });
          if(typeof books[i].scrollIntoView === 'function') books[i].scrollIntoView({ block:'nearest' });
          break;
        }
      }
    },

    /* ---------------- 外壳交互 ---------------- */
    bindShell: function(){
      var self = this;
      document.querySelectorAll('#viewbar button').forEach(function(b){
        b.addEventListener('click', function(){
          self.view = b.dataset.view;
          if(self.renderer && self.renderer.setView) self.renderer.setView(self.view);
          else CV.Engine.setView(self.view);
          self.syncViewButtons(self.view);
        });
      });

      var opsec = document.getElementById('opsec');
      document.getElementById('opsecH').addEventListener('click', function(){ opsec.classList.toggle('open'); });
      if(window.innerWidth > 900) opsec.classList.add('open');

      var whyBtn = document.getElementById('whyToggle');
      whyBtn.addEventListener('click', function(){
        var collapsed = self.knowWhy.classList.toggle('collapsed');
        whyBtn.classList.toggle('open', !collapsed);
      });

      document.getElementById('helpBtn').addEventListener('click', function(){
        var cfg = self.current;
        U.toast(cfg ? (cfg.hint || '拖动旋转 · 滚轮缩放 · 长按原子看信息') : '拖动旋转 · 滚轮缩放');
      });

      /* 移动端抽屉 */
      var scrim = document.getElementById('scrim');
      var fabNav = document.getElementById('fabNav');
      var fabPanel = document.getElementById('fabPanel');
      function closeAll(){
        self.navEl.classList.remove('open');
        self.sideEl.classList.remove('open');
        scrim.classList.remove('show');
        fabNav.classList.remove('on'); fabPanel.classList.remove('on');
      }
      this.closeDrawers = closeAll;
      fabNav.addEventListener('click', function(){
        var on = !self.navEl.classList.contains('open');
        closeAll();
        if(on){ self.navEl.classList.add('open'); scrim.classList.add('show'); fabNav.classList.add('on'); }
      });
      fabPanel.addEventListener('click', function(){
        var on = !self.sideEl.classList.contains('open');
        closeAll();
        if(on){ self.sideEl.classList.add('open'); scrim.classList.add('show'); fabPanel.classList.add('on'); }
      });
      scrim.addEventListener('click', closeAll);

      /* 教师模式 */
      this.bindTeacher();

      /* 键盘：1–9 切模块，Esc 回默认视角 */
      window.addEventListener('keydown', function(e){
        if(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if(e.key === 'Escape'){
          if(self.renderer && self.renderer.setView) self.renderer.setView('iso');
          self.view = 'iso';
          self.syncViewButtons('iso');
          self.hideInfo();
          self.goalEl.classList.remove('show');
          closeAll();
          return;
        }
        var n = parseInt(e.key, 10);
        if(n >= 1 && n <= 9){
          var id = CV.moduleOrder[n - 1];
          if(id && CV.configs[id]) self.loadModule(id);
        }
      });
    },

    syncViewButtons: function(v){
      document.querySelectorAll('#viewbar button').forEach(function(b){
        b.classList.toggle('on', b.dataset.view === v);
      });
    },

    setStageMode: function(mode){
      var two = (mode === '2d');
      this.chartWrap.classList.toggle('show', two);
      if(this.stage) this.stage.classList.toggle('is-2d', two);
      CV.Engine.scene.visible = !two;
      /* 关键：二维模式下必须隐藏 WebGL 画布并清掉上一帧，
         否则上一个三维模型会“卡”在透明的二维图表后面 */
      if(CV.Engine.renderer){
        try{
          if(two){
            CV.Engine.renderer.clear(true, true, true);
          } else {
            CV.Engine.renderer.clear(true, true, true);
          }
        }catch(err){}
      }
    },

    syncChartSize: function(){
      var r = this.stage.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.chart.width = Math.max(320, Math.round(r.width * dpr));
      this.chart.height = Math.max(260, Math.round(r.height * dpr));
      if(this.renderer && this.renderer.resize) this.renderer.resize(r.width, r.height);
    },

    updateOnlineState: function(){
      var badge = document.getElementById('offlineBadge');
      var off = (typeof navigator !== 'undefined') && navigator.onLine === false;
      if(badge) badge.style.display = off ? '' : 'none';
      if(off) U.toast('离线模式：全部资源已内联，功能不受影响');
    },

    /* ---------------- 模块装载 ---------------- */
    loadModule: function(id, secId){
      var cfg = CV.configs[id];
      if(!cfg){ U.toast('该模块配置缺失'); return; }
      if(this.renderer && this.renderer.dispose){ try{ this.renderer.dispose(); }catch(err){} }
      this.renderer = null;
      CV.Engine.clearLoops();
      CV.Engine.scene.children.slice().forEach(function(o){
        if(!o.isLight) CV.Engine.disposeGroup(o);
      });
      if(CV.Engine.renderer){
        try{ CV.Engine.renderer.clear(true, true, true); }catch(err){}
      }
      /* 兜底：清空标签层，避免任何残留的 CSS2D 文本留在屏幕上 */
      var labelLayer = document.getElementById('labels');
      if(labelLayer){ while(labelLayer.firstChild) labelLayer.removeChild(labelLayer.firstChild); }
      this.miniEl.innerHTML = '';
      this.paneCtrl.innerHTML = '';
      this.paneData.innerHTML = '';
      this.paneQuiz.innerHTML = '';
      this.rulerEl.classList.remove('show');
      this.rulerEl.innerHTML = '';
      this.chartWrap.classList.remove('show');
      CV.Engine.scene.visible = true;
      this.current = cfg;
      this.hideInfo();

      var info = CV.catalog.index[CV.sectionOf[id]];
      if(info){
        this.cbBook = info.book.id;
        this.cbChap = info.book.chapters.indexOf(info.chapter);
        this.cbSec = info.sec.id;
      }
      this.renderChapterBar();
      this.markActive(secId || CV.sectionOf[id]);

      var chapterText = cfg.chapter.split('/').join(' · ');
      this.crumbEl.innerHTML = '<span class="cp">' + (info ? info.book.short : '') + '</span><span>' +
        chapterText + '</span><span>·</span><b>' + cfg.title + '</b>';
      this.host().setTitle(cfg.title, cfg.subtitle, chapterText);
      this.conclusionEl.innerHTML = cfg.conclusion || '';
      if(this.knowConclusion) this.knowConclusion.innerHTML = cfg.conclusion || '';
      if(this.knowWhy) this.knowWhy.innerHTML = '<p>' + (cfg.why || '本模块的推理过程见“操作”中的分步演示。') + '</p>';

      this.fade();

      var ctor = CV.renderers[cfg.renderer];
      if(!ctor){ U.toast('渲染器 ' + cfg.renderer + ' 未注册'); return; }
      CV.labTimelineId = null;
      this.renderer = new ctor(this.host());
      this.renderer.mount(cfg);

      this.setStageMode(this.renderer.mode || '3d');
      if((this.renderer.mode || '3d') === '3d') CV.Engine.setView(this.view, 0.01);

      UI.quiz(cfg.quiz, this.paneQuiz);
      if(CV.SymbolUI) CV.SymbolUI.mount(this.paneQuiz, cfg);
      if(CV.LabUI) CV.LabUI.mount(this.paneQuiz, cfg);
      if(cfg.related && cfg.related.length){
        var selfApp = this;
        var relCard = UI.card('相关视图');
        cfg.related.forEach(function(r){
          var b = UI.el('button', 'btn ghost', r.label);
          b.type = 'button';
          b.addEventListener('click', function(){ selfApp.loadModule(r.id); });
          relCard.appendChild(b);
        });
        this.paneCtrl.appendChild(relCard);
      }
      this.buildThumbs();
      this.syncChartSize();
      this.showGoal(cfg.goal);

      /* 时间轴：只认配置里的 timeline（A3'/D5），无动画的模块不显示控件 */
      if(CV.Timeline){
        if(cfg.timeline) CV.Timeline.register(id, cfg.timeline);
        var tId = cfg.timeline ? id : (CV.labTimelineId === id ? id : null);
        CV.Timeline.attach(tId);
      }
      this.writeHash();
      if(this.classroom) this.applyClassroom(true);
    },

    fade: function(){
      if(!this.fadeEl) return;
      var f = this.fadeEl;
      f.style.transition = 'none';
      f.classList.add('show');
      requestAnimationFrame(function(){
        f.style.transition = '';
        f.classList.remove('show');
      });
    },

    showGoal: function(text){
      if(!text || !this.goalEl) return;
      document.getElementById('goalText').textContent = text;
      this.goalEl.classList.add('show');
      clearTimeout(this._goalTimer);
      var self = this;
      this._goalTimer = setTimeout(function(){ self.goalEl.classList.remove('show'); }, 3000);
    },

    hideInfo: function(){
      if(this.infoEl){ this.infoEl.classList.remove('show'); this.infoEl.innerHTML = ''; }
    },

    /* ---------------- 触屏长按 / 信息卡 ---------------- */
    bindTouch: function(){
      var self = this, timer = null, sx = 0, sy = 0;
      this.stage.addEventListener('pointerdown', function(e){
        if(e.pointerType === 'mouse' && e.button !== 0) return;
        sx = e.clientX; sy = e.clientY;
        clearTimeout(timer);
        timer = setTimeout(function(){ self.onLongPress(sx, sy); }, 620);
      });
      this.stage.addEventListener('pointermove', function(e){
        if(timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 8){ clearTimeout(timer); timer = null; }
      });
      ['pointerup','pointercancel','pointerleave'].forEach(function(tp){
        self.stage.addEventListener(tp, function(){ clearTimeout(timer); timer = null; });
      });
      this.goalEl.addEventListener('click', function(){ self.goalEl.classList.remove('show'); });
    },

    onLongPress: function(x, y){
      var info = null;
      if(this.renderer && this.renderer.pickInfo){ info = this.renderer.pickInfo(x, y); }
      var card = this.infoEl;
      if(!info){
        card.innerHTML = '<b>提示</b><br>长按原子可查看元素与结构信息；拖动可旋转，双指可缩放。';
      } else {
        var rows = info.rows || [];
        card.innerHTML = '<b>' + info.title + '</b>' + rows.map(function(r){
          return '<div><span class="k">' + r.k + '：</span>' + r.v + '</div>';
        }).join('');
      }
      var rect = this.stage.getBoundingClientRect();
      var left = Math.min(Math.max(10, x - rect.left + 12), rect.width - 250);
      var top = Math.min(Math.max(10, y - rect.top - 10), rect.height - 150);
      card.style.left = left + 'px';
      card.style.top = top + 'px';
      card.classList.add('show');
      var self = this;
      clearTimeout(this._infoTimer);
      this._infoTimer = setTimeout(function(){ self.hideInfo(); }, 6000);
    },

    /* ---------------- 教师模式 ---------------- */
    bindTeacher: function(){
      var self = this;
      var btn = document.getElementById('teacherBtn');
      var panel = document.getElementById('teacherPanel');
      var chk = document.getElementById('tpAnswers');
      CV.teacher = self.teacher;   /* 供随堂题组件判断是否隐藏答案 */
      btn.addEventListener('click', function(){
        self.teacher.on = !self.teacher.on;
        panel.classList.toggle('show', self.teacher.on);
        btn.style.color = self.teacher.on ? '#3fd0c0' : '';
      });
      chk.addEventListener('change', function(){
        self.teacher.hideAnswers = chk.checked;
        document.body.classList.toggle('tp-hide-answers', chk.checked);
      });
      document.getElementById('tpPng').addEventListener('click', function(){ self.exportPNG(); });
      document.getElementById('tpCsv').addEventListener('click', function(){ self.exportCSV(); });
    },

    exportPNG: function(){
      var self = this;
      var stage = this.stage;
      var w = stage.clientWidth, h = stage.clientHeight;
      var k = 2;
      var c = document.createElement('canvas');
      c.width = Math.round(w * k);
      c.height = Math.round(h * k);
      var g = c.getContext('2d');
      g.setTransform(k, 0, 0, k, 0, 0);
      g.fillStyle = '#0b1114';
      g.fillRect(0, 0, w, h);

      var is2d = this.chartWrap.classList.contains('show');
      var src = is2d ? this.chart : document.getElementById('gl');
      try{ if(src) g.drawImage(src, 0, 0, w, h); }catch(err){}

      /* 叠加 CSS2D 标注 */
      if(!is2d && CV.Engine.glAvailable){
        var cam = CV.Engine.camera;
        var v3 = new THREE.Vector3();
        var items = [];
        CV.Engine.scene.traverse(function(o){
          if(o.isCSS2DObject && o.element && o.visible && o.parent){
            var txt = (o.element.textContent || '').trim();
            if(!txt) return;
            items.push({ o:o, txt:txt });
          }
        });
        items.forEach(function(it){
          it.o.getWorldPosition(v3);
          v3.project(cam);
          if(v3.z > 1) return;
          var x = (v3.x * 0.5 + 0.5) * w, y = (-v3.y * 0.5 + 0.5) * h;
          if(x < -60 || x > w + 60 || y < -30 || y > h + 30) return;
          var col = '#dbe8f2';
          try{ col = window.getComputedStyle(it.o.element).color || col; }catch(err){}
          g.font = '600 12px "Microsoft YaHei",sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          var tw = g.measureText(it.txt).width + 12;
          g.fillStyle = 'rgba(9,15,21,0.82)';
          this.roundRect(g, x - tw / 2, y - 9, tw, 18, 5);
          g.fill();
          g.fillStyle = col;
          g.fillText(it.txt, x, y + 1);
        }, this);
      }

      var cfg = this.current || {};
      var self = this;

      /* 先算好结论块的高度，给展开尺留出位置 */
      var plain = (cfg.conclusion || '').replace(/<[^>]+>/g, '');
      g.font = '12.5px "Microsoft YaHei",sans-serif';
      var maxW = Math.min(w - 32, 620);
      var lines = this.wrapText(g, plain, maxW);
      var boxH = lines.length * 19 + 16;
      var conclusionTop = h - boxH - 12;

      var rulerWrap = document.getElementById('ruler');
      var rulerOn = !!(rulerWrap && rulerWrap.classList.contains('show'));
      var rulerSvg = rulerOn ? rulerWrap.querySelector('svg') : null;
      var rulerHead = rulerOn ? rulerWrap.querySelector('.ruler-head') : null;
      var rulerText = rulerHead ? rulerHead.textContent.trim() : '';

      this._pngDone = false;
      var finish = function(){
        if(self._pngDone) return;
        self._pngDone = true;

        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        g.fillStyle = '#3fd0c0';
        g.font = '600 12px "Microsoft YaHei",sans-serif';
        g.fillText((cfg.chapter || '').split('/').join(' · '), 16, 26);
        g.fillStyle = '#ffffff';
        g.font = '600 17px "Microsoft YaHei",sans-serif';
        g.fillText(cfg.title || '', 16, 50);

        g.font = '12.5px "Microsoft YaHei",sans-serif';
        g.fillStyle = 'rgba(12,20,27,0.9)';
        self.roundRect(g, 12, conclusionTop, maxW + 16, boxH, 8);
        g.fill();
        g.fillStyle = '#cfe0ec';
        lines.forEach(function(ln, i){ g.fillText(ln, 22, conclusionTop + 16 + i * 19); });

        c.toBlob(function(blob){
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'ChemViz_' + (cfg.id || 'view') + '.png';
          document.body.appendChild(a); a.click();
          setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 800);
          U.toast('已导出 PNG（含标注文字' + (rulerSvg ? '与展开尺' : '') + '）');
        }, 'image/png');
      };

      if(rulerSvg && typeof XMLSerializer !== 'undefined' && typeof Image !== 'undefined'){
        try{
          var svgText = new XMLSerializer().serializeToString(rulerSvg);
          var img = new Image();
          var drawn = false;
          var fallback = setTimeout(function(){ if(!drawn){ drawn = true; finish(); } }, 400);
          img.onload = function(){
            if(drawn) return;
            drawn = true;
            clearTimeout(fallback);
            var vb = rulerSvg.viewBox && rulerSvg.viewBox.baseVal;
            var vw = (vb && vb.width) || 640, vh = (vb && vb.height) || 96;
            var rw = Math.min(w - 48, 900);
            var rh = rw * vh / vw;
            var rx = (w - rw) / 2;
            var ry = conclusionTop - rh - 34;
            g.fillStyle = 'rgba(9,16,22,0.95)';
            self.roundRect(g, rx - 12, ry - 26, rw + 24, rh + 38, 10);
            g.fill();
            g.strokeStyle = '#2c4756'; g.lineWidth = 1; g.stroke();
            if(rulerText){
              g.fillStyle = '#3fd0c0';
              g.font = '600 11.5px "Microsoft YaHei",sans-serif';
              g.textAlign = 'left';
              var head = rulerText.length > 80 ? rulerText.slice(0, 80) + '…' : rulerText;
              g.fillText(head, rx, ry - 10);
            }
            try{ g.drawImage(img, rx, ry, rw, rh); }catch(err){}
            finish();
          };
          img.onerror = function(){ if(!drawn){ drawn = true; clearTimeout(fallback); finish(); } };
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
          return;
        }catch(err){ /* 失败则直接导出，不影响主体 */ }
      }
      finish();
    },

    wrapText: function(g, text, maxW){
      var out = [], line = '';
      for(var i = 0; i < text.length; i++){
        var ch = text[i];
        if(g.measureText(line + ch).width > maxW){ out.push(line); line = ch; }
        else line += ch;
      }
      if(line) out.push(line);
      return out.slice(0, 4);
    },

    roundRect: function(g, x, y, w, h, r){
      g.beginPath();
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    },

    exportCSV: function(){
      var rows = [['模块id', '教材章节', '渲染器', '状态']];
      CV.moduleOrder.forEach(function(id){
        var c = CV.configs[id];
        rows.push([id, c.chapter, c.renderer, '已实现']);
      });
      CV.catalog.books.forEach(function(b){
        b.chapters.forEach(function(ch){
          ch.secs.forEach(function(s){
            if(s.mod) return;
            rows.push([s.id, b.short + '/' + ch.name + '/' + s.name, '—', '待建']);
          });
        });
      });
      var csv = '\ufeff' + rows.map(function(r){
        return r.map(function(x){ return '"' + String(x).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\r\n');
      var blob = new Blob([csv], { type:'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ChemViz_模块清单.csv';
      document.body.appendChild(a); a.click();
      setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 800);
      U.toast('已导出模块清单 CSV（' + (rows.length - 1) + ' 条）');
    },

    /* ---------------- 三视图缩略图 ---------------- */
    buildThumbs: function(){
      var self = this;
      this.miniEl.innerHTML = '';
      var data = this.renderer && this.renderer.projection ? this.renderer.projection() : null;
      if(!data || !data.length){ this.miniEl.style.display = 'none'; return; }
      this.miniEl.style.display = '';
      var views = [{ k:'front', name:'正视' }, { k:'top', name:'俯视' }, { k:'side', name:'侧视' }];
      views.forEach(function(v){
        var d = U.el('div', 'mini');
        var c = U.el('canvas');
        d.appendChild(c); d.appendChild(U.el('span', null, v.name));
        d.dataset.view = v.k;
        d.addEventListener('click', function(){
          self.view = v.k;
          if(self.renderer.setView) self.renderer.setView(v.k);
          self.syncViewButtons(v.k);
          self.miniEl.querySelectorAll('.mini').forEach(function(m){ m.classList.toggle('on', m === d); });
        });
        self.miniEl.appendChild(d);
        self.drawThumb(c, data, v.k);
      });
    },

    drawThumb: function(canvas, data, view){
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = canvas.clientWidth || 88, h = canvas.clientHeight || 54;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      var g = canvas.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#0a1118';
      g.fillRect(0, 0, w, h);

      var ax = view === 'front' ? [1,0,0] : (view === 'top' ? [1,0,0] : [0,0,1]);
      var az = view === 'front' ? [0,1,0] : (view === 'top' ? [0,0,1] : [0,1,0]);
      var pts = data.map(function(d){
        var p = d.p;
        return {
          x: p[0]*ax[0] + p[1]*ax[1] + p[2]*ax[2],
          y: p[0]*az[0] + p[1]*az[1] + p[2]*az[2],
          r: d.r, color: d.color, label: d.label
        };
      });
      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      pts.forEach(function(p){
        minX = Math.min(minX, p.x - p.r); maxX = Math.max(maxX, p.x + p.r);
        minY = Math.min(minY, p.y - p.r); maxY = Math.max(maxY, p.y + p.r);
      });
      var span = Math.max(maxX - minX, maxY - minY, 0.4);
      var s = (Math.min(w, h) - 10) / span;
      var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      pts.sort(function(a, b){ return a.y - b.y; });
      pts.forEach(function(p){
        var X = w/2 + (p.x - cx) * s;
        var Y = h/2 - (p.y - cy) * s;
        g.beginPath();
        g.arc(X, Y, Math.max(1.6, p.r * s), 0, Math.PI * 2);
        g.fillStyle = p.color;
        g.globalAlpha = 0.92;
        g.fill();
      });
      g.globalAlpha = 1;
    }
  };


  /* ============================================================
     轮次五：锚点路由 / 课堂模式 / 低配模式 / 讲义导出 / 推导联动
     ============================================================ */
  App.writeHash = function(){
    try{
      var id = this.current && this.current.id;
      if(!id) return;
      var r = this.renderer || {};
      var variant = (r.state && (r.state.variantKey || r.state.moleculeKey)) || '';
      var sel = (r.state && r.state.sel && r.state.sel.index != null) ? r.state.sel.index : '';
      var hash = '#/' + id + (variant ? '/' + variant : '') + (sel !== '' ? '/' + sel : '');
      if(window.history && window.history.replaceState){
        window.history.replaceState(null, '', hash);
      } else {
        window.location.hash = hash;
      }
    }catch(e){}
  };

  App.readHash = function(){
    try{
      var h = (window.location.hash || '').replace(/^#\/?/, '');
      if(!h) return;
      var parts = h.split('/');
      var id = parts[0];
      if(!id || !CV.configs[id]) return;
      this.loadModule(id);
      var r = this.renderer;
      if(r && parts[1]){
        if(r.applyHash) r.applyHash(parts[1], parts[2]);
        this.writeHash();
      }
    }catch(e){}
  };

  /* 推导步 → 三维联动 */
  App.applyFocus = function(focus){
    if(!focus) return;
    var r = this.renderer;
    if(r && r.focusAt){ try{ r.focusAt(focus); return; }catch(e){} }
    U.toast('该步骤对应的视角已在图中标出');
  };

  /* 课堂模式（B1'） */
  App.toggleClassroom = function(force){
    this.classroom = force != null ? force : !this.classroom;
    document.body.classList.toggle('classroom', !!this.classroom);
    if(CV.Timeline){
      if(this.classroom) CV.Timeline.pause();
      else if(CV.Timeline.cur) CV.Timeline.play();
    }
    var b = document.getElementById('btnClassroom');
    if(b) b.textContent = this.classroom ? '退出课堂模式' : '课堂模式';
  };

  /* 低配模式（B3'） */
  App.toggleLowSpec = function(){
    this.lowSpec = !this.lowSpec;
    document.body.classList.toggle('lowspec', this.lowSpec);
    CV.lowSpec = this.lowSpec;
    if(CV.Engine.renderer) CV.Engine.renderer.shadowMap.enabled = false;
    var b = document.getElementById('btnLowSpec');
    if(b) b.textContent = this.lowSpec ? '低配：开' : '低配模式';
  };

  /* 时间轴单步 */
  App.timelineStep = function(dir){
    if(!CV.Timeline || !CV.Timeline.cur) return;
    var dt = CV.Timeline.step(dir);
    if(dt && this.renderer && this.renderer.frame){
      try{ this.renderer.frame(dt / 1000); }catch(e){}
    }
    if(this.renderer && this.renderer.draw){ try{ this.renderer.draw(); }catch(e){} }
  };

  /* 讲义导出（A9'）：截图 + 数值表 + 随堂题，纯 print CSS */
  App.exportHandout = function(){
    var cfg = this.current;
    if(!cfg) return;
    var old = document.getElementById('handout');
    if(old && old.parentNode) old.parentNode.removeChild(old);

    var page = document.createElement('div');
    page.id = 'handout';
    page.className = 'handout';
    var title = document.createElement('h1');
    title.textContent = cfg.title;
    page.appendChild(title);
    var sub = document.createElement('div');
    sub.className = 'ho-sub';
    sub.textContent = (cfg.chapter || '') + ' · ' + (cfg.subtitle || '');
    page.appendChild(sub);

    var img = document.createElement('img');
    img.className = 'ho-img';
    try{
      var src = null;
      if(this.stage.classList.contains('is-2d') && this.chart){
        src = this.chart.toDataURL('image/png');
      } else if(CV.Engine.renderer && CV.Engine.renderer.domElement){
        CV.Engine.renderer.render(CV.Engine.scene, CV.Engine.camera);
        src = CV.Engine.renderer.domElement.toDataURL('image/png');
      }
      if(src) img.src = src;
    }catch(e){}
    if(img.src) page.appendChild(img);

    var rows = [];
    Array.prototype.forEach.call(this.paneData.querySelectorAll('.kv'), function(r){
      var k = r.querySelector('.k'), v = r.querySelector('.v');
      if(k && v) rows.push([k.textContent, v.textContent]);
    });
    var t = document.createElement('table');
    t.className = 'ho-table';
    var thead = document.createElement('tr');
    thead.innerHTML = '<th>项目</th><th>数值 / 结论</th>';
    t.appendChild(thead);
    rows.forEach(function(r){
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + r[0] + '</td><td>' + r[1] + '</td>';
      t.appendChild(tr);
    });
    page.appendChild(t);

    if(cfg.quiz){
      var qh = document.createElement('h2');
      qh.textContent = '随堂检测';
      page.appendChild(qh);
      var q = document.createElement('div');
      q.className = 'ho-quiz';
      q.innerHTML = '<p>' + cfg.quiz.question + '</p>';
      var ol = document.createElement('ol');
      cfg.quiz.options.forEach(function(o){
        var li = document.createElement('li');
        li.textContent = o;
        ol.appendChild(li);
      });
      q.appendChild(ol);
      page.appendChild(q);
    }

    var foot = document.createElement('div');
    foot.className = 'ho-foot';
    foot.textContent = 'ChemViz · 化学立体课堂 · 单页讲义';
    page.appendChild(foot);

    document.body.appendChild(page);
    document.body.classList.add('printing');
    this._handout = page;
    try{ window.print(); }catch(e){}
  };

  App.bindTools = function(){
    var self = this;
    var b1 = document.getElementById('btnClassroom');
    var b2 = document.getElementById('btnLowSpec');
    var b3 = document.getElementById('btnHandout');
    if(b1) b1.addEventListener('click', function(){ self.toggleClassroom(); });
    if(b2) b2.addEventListener('click', function(){ self.toggleLowSpec(); });
    if(b3) b3.addEventListener('click', function(){ self.exportHandout(); });
  };

  CV.App = App;
})();