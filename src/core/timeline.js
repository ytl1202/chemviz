/* ============================================================
   TimelineController：全站唯一的时间轴（A5'/A6'）。
   模块只注册关键帧与时长，不自带任何播放控件（D3'）。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  var T = CV.Timeline = {
    id: 'timeline',
    defs: {},          /* moduleId -> {duration, keyframes, apply} */
    cur: null,         /* 当前模块定义 */
    curId: null,
    p: 0,              /* 归一化进度 0..1 */
    playing: false,
    speed: 1,
    bar: null
  };

  /* ---------- 注册 ---------- */
  T.register = function(moduleId, def){
    if(!def || !def.duration) return;
    T.defs[moduleId] = {
      duration: def.duration,
      keyframes: (def.keyframes || []).slice().sort(function(a, b){ return a.p - b.p; }),
      onSeek: def.onSeek || null,
      loop: !!def.loop
    };
    if(T.curId === moduleId) T.cur = T.defs[moduleId];
  };

  T.attach = function(moduleId){
    T.curId = moduleId;
    T.cur = T.defs[moduleId] || null;
    T.p = 0;
    T.playing = !!T.cur;
    /* 每次挂接都重建控件：首次进入时必须真正创建（旧代码只在 bar 已存在时才建，导致永远没有暂停键） */
    T.buildBar();
    return T.cur;
  };

  /* ---------- 供 App 的逐帧循环调用：返回缩放后的 dt（毫秒） ---------- */
  T.scale = function(dtMs){
    if(!T.cur || !T.playing) return 0;
    var dt = dtMs * T.speed;
    T.p = Math.min(1, T.p + dt / (T.cur.duration * 1000));
    if(T.p >= 1){
      if(T.cur.loop){
        T.p = 0;            /* 连续模拟：循环，直到用户暂停 */
      } else {
        T.p = 1;
        T.playing = false;
      }
      if(T.bar) T.syncBar();
    }
    return dt;
  };

  /* ---------- 控制 ---------- */
  T.play = function(){ if(T.cur){ if(T.p >= 1) T.p = 0; T.playing = true; T.syncBar(); } };
  T.pause = function(){ T.playing = false; T.syncBar(); };
  T.toggle = function(){ T.playing ? T.pause() : T.play(); };
  T.setSpeed = function(s){ T.speed = s; T.syncBar(); };

  T.step = function(dir){
    if(!T.cur) return 0;
    var kf = T.cur.keyframes;
    var target = T.p;
    if(dir > 0){
      var next = kf.filter(function(k){ return k.p > T.p + 1e-6; })[0];
      target = next ? next.p : 1;
    } else {
      var prev = kf.filter(function(k){ return k.p < T.p - 1e-6; });
      target = prev.length ? prev[prev.length - 1].p : 0;
    }
    var dt = (target - T.p) * T.cur.duration * 1000;
    T.p = target;
    T.playing = false;
    T.syncBar();
    return dt;      /* 调用方把这段 dt 一次性喂给渲染器 */
  };

  T.seek = function(p){
    if(!T.cur) return 0;
    var dt = (p - T.p) * T.cur.duration * 1000;
    T.p = p;
    T.playing = false;
    T.syncBar();
    return dt;
  };

  /* ---------- 书签（B6'：localStorage 持久化） ---------- */
  T.bmKey = function(){ return 'chemviz.bm.' + (T.curId || 'none'); };
  /* localStorage 在 file:// 或隐私模式下可能不可用，退回内存存储（同一会话内仍可跳转） */
  T._mem = T._mem || {};
  function bmGet(key){
    try{ return localStorage.getItem(key); }catch(e){ return T._mem[key] || null; }
  }
  function bmSet(key, val){
    try{ localStorage.setItem(key, val); }catch(e){ T._mem[key] = val; }
  }
  T.bookmarks = function(){
    try{ return JSON.parse(bmGet(T.bmKey()) || '[]'); }catch(e){ return []; }
  };
  T.addBookmark = function(name){
    if(!T.cur) return;
    var list = T.bookmarks();
    list.push({ p:T.p, name:name || ('帧 ' + Math.round(T.p * 100) + '%') });
    bmSet(T.bmKey(), JSON.stringify(list));
    T.syncBar();
  };
  T.removeBookmark = function(i){
    var list = T.bookmarks();
    list.splice(i, 1);
    bmSet(T.bmKey(), JSON.stringify(list));
    T.syncBar();
  };
  T.jump = function(p){
    var dt = T.seek(p);
    T.pause();
    return dt;
  };

  /* ---------- 底部控件（C3'：≤56px，移动端不遮挡） ---------- */
  T.buildBar = function(){
    if(T.bar){ T.bar.parentNode && T.bar.parentNode.removeChild(T.bar); T.bar = null; }
    if(!T.cur){ return; }
    var bar = document.createElement('div');
    bar.id = 'timelineBar';
    bar.className = 'timeline-bar';

    var play = document.createElement('button');
    play.type = 'button';
    play.className = 'tl-btn tl-play';
    play.textContent = T.playing ? '暂停' : '播放';
    play.addEventListener('click', function(){ T.toggle(); });

    var back = document.createElement('button');
    back.type = 'button'; back.className = 'tl-btn'; back.textContent = '◀';
    back.title = '上一关键帧';
    back.addEventListener('click', function(){
      if(CV.App && CV.App.timelineStep) CV.App.timelineStep(-1); else T.step(-1);
    });

    var fwd = document.createElement('button');
    fwd.type = 'button'; fwd.className = 'tl-btn'; fwd.textContent = '▶';
    fwd.title = '下一关键帧';
    fwd.addEventListener('click', function(){
      if(CV.App && CV.App.timelineStep) CV.App.timelineStep(1); else T.step(1);
    });

    var track = document.createElement('div');
    track.className = 'tl-track';
    var fill = document.createElement('div');
    fill.className = 'tl-fill';
    track.appendChild(fill);
    T.cur.keyframes.forEach(function(k){
      var tick = document.createElement('i');
      tick.className = 'tl-tick';
      tick.style.left = (k.p * 100) + '%';
      tick.title = k.name;
      track.appendChild(tick);
    });
    track.addEventListener('click', function(e){
      var r = track.getBoundingClientRect();
      T.jump(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
    });

    var speeds = document.createElement('span');
    speeds.className = 'tl-speeds';
    [0.25, 0.5, 1, 2].forEach(function(s){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tl-speed' + (T.speed === s ? ' on' : '');
      b.textContent = s + '×';
      b.addEventListener('click', function(){ T.setSpeed(s); });
      speeds.appendChild(b);
    });

    var bookBtn = document.createElement('button');
    bookBtn.type = 'button'; bookBtn.className = 'tl-btn tl-book';
    bookBtn.textContent = '书签';
    bookBtn.addEventListener('click', function(){ T.showBookmarks(bar); });

    var addBm = document.createElement('button');
    addBm.type = 'button'; addBm.className = 'tl-btn'; addBm.textContent = '＋';
    addBm.title = '把当前帧存为书签';
    addBm.addEventListener('click', function(){
      var name = window.prompt ? window.prompt('书签名称', '关键帧') : '关键帧';
      if(name) T.addBookmark(name);
    });

    bar.appendChild(play); bar.appendChild(back); bar.appendChild(fwd);
    bar.appendChild(track); bar.appendChild(speeds); bar.appendChild(bookBtn); bar.appendChild(addBm);
    document.body.appendChild(bar);
    T.bar = bar;
    T.syncBar();
  };

  T.syncBar = function(){
    if(!T.bar) return;
    var play = T.bar.querySelector('.tl-play');
    if(play) play.textContent = T.playing ? '暂停' : '播放';
    var fill = T.bar.querySelector('.tl-fill');
    if(fill) fill.style.width = (T.p * 100) + '%';
    var speeds = T.bar.querySelectorAll('.tl-speed');
    Array.prototype.forEach.call(speeds, function(b){
      b.classList.toggle('on', parseFloat(b.textContent) === T.speed);
    });
  };

  T.showBookmarks = function(anchor){
    var old = document.getElementById('tlBookmarks');
    if(old){ old.parentNode.removeChild(old); return; }
    var list = T.bookmarks();
    var box = document.createElement('div');
    box.id = 'tlBookmarks';
    box.className = 'tl-bookmarks';
    if(!list.length){
      box.innerHTML = '<div class="tlb-empty">还没有书签。点“＋”把当前帧存下来。</div>';
    } else {
      list.forEach(function(b, i){
        var row = document.createElement('div');
        row.className = 'tlb-row';
        row.innerHTML = '<span class="tlb-name">' + b.name + '</span><span class="tlb-p">' + Math.round(b.p * 100) + '%</span>';
        row.addEventListener('click', function(){
          T.jump(b.p);
          box.parentNode && box.parentNode.removeChild(box);
        });
        var del = document.createElement('button');
        del.type = 'button'; del.className = 'tlb-del'; del.textContent = '×';
        del.addEventListener('click', function(e){ e.stopPropagation(); T.removeBookmark(i); });
        row.appendChild(del);
        box.appendChild(row);
      });
    }
    anchor.appendChild(box);
  };

  T.reset = function(){
    if(T.bar){ T.bar.parentNode && T.bar.parentNode.removeChild(T.bar); T.bar = null; }
    T.cur = null; T.curId = null; T.p = 0; T.playing = false;
  };
})();