/* ============================================================
   实验操作层 UI（轮次五-C）
   - 仪器 SVG 线条示意（C1'：1.5px、两层描边、无渐变）
   - 操作序列：步骤由 TimelineController 的进度驱动（A5'）
   - 误差归因：方向 + 追问，两段都答对才给因果链（B2'）
   不做任何现象仿真（D1'）
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  var ART = {
    funnel:'<path d="M20 14 h60 l-26 30 v26 h-8 v-26 z"/><path d="M54 44 v10" stroke-dasharray="3 3"/>',
    dish:'<path d="M18 46 q32 18 64 0"/><path d="M18 46 q0 -6 8 -6 h48 q8 0 8 6"/><path d="M50 62 v6 h0"/>',
    burette:'<rect x="46" y="8" width="8" height="46" rx="2"/><path d="M50 54 v10"/><path d="M44 64 h12"/><path d="M46 14 h8 M46 22 h8 M46 30 h8"/>',
    volumetric:'<path d="M40 12 h20 l6 12 v40 q0 8 -8 8 h-16 q-8 0 -8 -8 v-40 z"/><path d="M42 40 h16"/>',
    beaker:'<path d="M32 16 h36 v40 q0 8 -8 8 h-20 q-8 0 -8 -8 z"/><path d="M32 40 h36"/>'
  };

  function svg(kind){
    return '<svg class="lab-art" viewBox="0 0 100 74" width="100" height="74" aria-hidden="true">' +
      '<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">' +
      (ART[kind] || ART.beaker) + '</g></svg>';
  }

  var LabUI = CV.LabUI = {
    mount: function(host, cfg){
      if(!host || !CV.labOps) return;
      var op = CV.labOps.filter(function(o){ return o.moduleId === cfg.id; })[0];
      if(!op) return;

      var card = document.createElement('div');
      card.className = 'kcard lab-card';
      card.innerHTML =
        '<h3>实验操作 · ' + op.name + '</h3>' +
        '<div class="kcard-body">' +
        '  <div class="lab-top">' + svg(op.art) +
        '    <div class="lab-meta"><div class="lab-purpose">' + op.purpose + '</div>' +
        '      <button class="lab-inst btn ghost sm" type="button">仪器说明</button></div></div>' +
        '  <div class="lab-step"><span class="lab-no">①</span><span class="lab-term"></span></div>' +
        '  <div class="lab-tip"></div>' +
        '  <div class="lab-nav"><button class="btn sm lab-prev" type="button">上一步</button>' +
        '    <span class="lab-count">1 / ' + op.steps.length + '</span>' +
        '    <button class="btn sm lab-next" type="button">下一步</button></div>' +
        '  <div class="lab-swap"></div>' +
        '  <div class="lab-err"></div>' +
        '</div>';

      var steps = op.steps;
      var idx = 0;

      function paint(){
        var st = steps[idx];
        card.querySelector('.lab-no').textContent = ['①','②','③','④','⑤','⑥','⑦','⑧'][idx] || ('(' + (idx + 1) + ')');
        card.querySelector('.lab-term').textContent = st.term;
        card.querySelector('.lab-tip').textContent = st.tip ? '要点：' + st.tip : '';
        card.querySelector('.lab-count').textContent = (idx + 1) + ' / ' + steps.length;
        var sw = card.querySelector('.lab-swap');
        sw.textContent = (idx + 1 === op.swap.at) ? ('顺序提醒：' + op.swap.ifSwapped) : '';
        if(CV.Timeline && CV.Timeline.curId === cfg.id){
          CV.Timeline.seek(idx / Math.max(1, steps.length - 1));
        }
      }

      card.querySelector('.lab-prev').addEventListener('click', function(){ idx = Math.max(0, idx - 1); paint(); });
      card.querySelector('.lab-next').addEventListener('click', function(){ idx = Math.min(steps.length - 1, idx + 1); paint(); });

      /* 接入全站时间轴（A5'）：关键帧 = 各步骤 */
      if(CV.Timeline){
        CV.Timeline.register(cfg.id, {
          duration: steps.length * 2,
          keyframes: steps.map(function(s, i){ return { p: i / Math.max(1, steps.length - 1), name: s.term.slice(0, 10) }; })
        });
        CV.labTimelineId = cfg.id;
      }

      /* 仪器说明卡（B4'） */
      var inst = CV.labInstruments[op.art];
      card.querySelector('.lab-inst').addEventListener('click', function(){
        if(!inst) return;
        var box = card.querySelector('.lab-meta');
        var old = box.querySelector('.lab-inst-card');
        if(old){ old.parentNode.removeChild(old); return; }
        var d = document.createElement('div');
        d.className = 'lab-inst-card';
        d.innerHTML = '<div><b>' + inst.name + '</b></div><div>用途：' + inst.use + '</div>' +
          '<div>注意：' + inst.note + '</div><div>常见错误：' + inst.err + '</div>';
        box.appendChild(d);
      });

      /* 误差归因（A2'/A3'/B2'：方向 + 追问） */
      var errs = (CV.labErrors || []).filter(function(e){ return e.moduleId === cfg.id; });
      if(errs.length){
        var ebox = card.querySelector('.lab-err');
        var sel = document.createElement('select');
        sel.className = 'lab-select';
        errs.forEach(function(e, i){
          var o = document.createElement('option');
          o.value = String(i); o.textContent = e.action;
          sel.appendChild(o);
        });
        var dirRow = document.createElement('div');
        dirRow.className = 'lab-dirs';
        ['偏低','偏高','无影响'].forEach(function(d){
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'lab-dir'; b.textContent = d; b.dataset.dir = d;
          dirRow.appendChild(b);
        });
        var out = document.createElement('div');
        out.className = 'lab-out';
        ebox.appendChild(document.createTextNode('误差归因：'));
        ebox.appendChild(sel);
        ebox.appendChild(dirRow);
        ebox.appendChild(out);

        var cur = function(){ return errs[parseInt(sel.value, 10) || 0]; };
        function askWhy(e){
          out.innerHTML = '';
          var w = document.createElement('div');
          w.className = 'lab-why';
          w.textContent = '为什么？选一条：';
          var opts = document.createElement('div');
          e.why.forEach(function(t, i){
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'lab-whybtn'; b.textContent = t;
            b.addEventListener('click', function(){
              if(i === e.whyKey){
                out.innerHTML = '<div class="lab-chain"><b>' + e.dir + '</b>：' +
                  e.chain.map(function(x, k){ return (k ? ' → ' : '') + x; }).join('') + '</div>';
              } else {
                out.innerHTML = '<div class="lab-wrong">这一条不是本项操作的原因，再看中间量。</div>';
                askWhy(e);
              }
            });
            opts.appendChild(b);
          });
          w.appendChild(opts);
          out.appendChild(w);
        }
        sel.addEventListener('change', function(){ out.innerHTML = ''; });
        dirRow.addEventListener('click', function(ev){
          var b = ev.target;
          if(!b.dataset || !b.dataset.dir) return;
          var e = cur();
          if(b.dataset.dir === e.dir) askWhy(e);
          else out.innerHTML = '<div class="lab-wrong">方向不对：先想清楚这一步让哪个中间量变了。</div>';
        });
      }

      /* 滴定变量联动（A4'） */
      if(op.id === 'titrate'){
        var tv = document.createElement('div');
        tv.className = 'lab-titration';
        tv.innerHTML = '<div class="lab-var">滴速 <input type="range" class="lab-drops" min="0" max="100" value="30"> ' +
          '<span class="lab-drops-v">30</span></div>' +
          '<div class="lab-var">超过终点 <input type="range" class="lab-extra" min="0" max="10" value="0"> ' +
          '<span class="lab-extra-v">0.0</span> mL</div>' +
          '<div class="lab-verdict"></div>';
        card.querySelector('.kcard-body').appendChild(tv);
        var dr = tv.querySelector('.lab-drops'), ex = tv.querySelector('.lab-extra');
        var upd = function(){
          var v = CV.labTitrationVerdict(parseInt(dr.value, 10) / 100, parseInt(ex.value, 10) / 10);
          tv.querySelector('.lab-drops-v').textContent = dr.value;
          tv.querySelector('.lab-extra-v').textContent = (parseInt(ex.value, 10) / 10).toFixed(1);
          tv.querySelector('.lab-verdict').textContent = v.dir + '：' + v.reason;
        };
        dr.addEventListener('input', upd);
        ex.addEventListener('input', upd);
        upd();
      }

      host.appendChild(card);
      paint();
    }
  };
})();
