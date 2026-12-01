/* ============================================================
   UI 组件层：面板卡片、分段控件、滑块、数据表、图例、随堂题
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var U = CV.util;

  function el(tag, cls, html){ return U.el(tag, cls, html); }

  var UI = {
    el: el,

    card: function(title, cls){
      var c = el('div', 'card ' + (cls || ''));
      if(title) c.appendChild(el('h3', null, title));
      return c;
    },

    p: function(text, cls){
      var d = el('p', cls || null);
      d.innerHTML = text;
      return d;
    },

    note: function(text, warn){
      var d = el('div', 'note' + (warn ? ' warn' : ''));
      d.innerHTML = text;
      return d;
    },

    kv: function(k, v, cls, ctx){
      var row = el('div', 'kv');
      row.appendChild(el('span', 'k', k));
      var val = el('span', 'v ' + (cls || ''), v);
      row.appendChild(val);

      /* 数值角标：小圆点 i，hover 看出处，点击打开推导弹层（C1'/B4'） */
      var drv = CV.derivationOf ? CV.derivationOf(k, v, ctx) : null;
      if(drv){
        var bd = el('button', 'i-badge', 'i');
        bd.type = 'button';
        var src = drv.data.source;
        bd.title = src ? ('出处：' + src.book + (src.page ? ' 第 ' + src.page + ' 页' : '（页码待核）')) : '出处待核';
        bd.addEventListener('click', function(e){
          e.stopPropagation();
          if(CV.DerivPanel) CV.DerivPanel.open(drv.id, k, v);
        });
        row.appendChild(bd);
        if(!src || !src.page){
          var wait = el('span', 'src-wait', '待核');
          wait.title = '教材页码尚未核实，不编造';
          row.appendChild(wait);
        }
        row._derive = drv.id;
      }
      return row;
    },

    kvBox: function(items){
      var box = el('div');
      items.forEach(function(it){ box.appendChild(UI.kv(it.k, it.v, it.cls)); });
      return box;
    },

    /* 分段选择： [{key,label}] */
    seg: function(items, current, onChange, multi){
      var wrap = el('div', 'seg');
      items.forEach(function(it){
        var b = el('button', it.key === current ? 'on' : null, it.label);
        b.type = 'button';
        b.dataset.key = it.key;
        b.addEventListener('click', function(){
          if(multi){
            var on = b.classList.toggle('on');
            onChange(it.key, on, wrap);
          }else{
            Array.prototype.forEach.call(wrap.children, function(c){ c.classList.remove('on'); });
            b.classList.add('on');
            onChange(it.key);
          }
        });
        wrap.appendChild(b);
      });
      return wrap;
    },

    segState: function(wrap, key){
      Array.prototype.forEach.call(wrap.children, function(c){
        c.classList.toggle('on', c.dataset.key === key);
      });
    },

    buttons: function(items){
      var box = el('div', 'btn-row');
      items.forEach(function(it){
        var b = el('button', 'btn ' + (it.cls || ''), it.label);
        b.type = 'button';
        if(it.title) b.title = it.title;
        b.addEventListener('click', function(){ it.onClick(b); });
        if(it.id) b.dataset.id = it.id;
        box.appendChild(b);
      });
      return box;
    },

    slider: function(label, min, max, step, value, onInput){
      var row = el('div', 'slider-row');
      var lb = el('label', null, label);
      var input = el('input');
      input.type = 'range'; input.min = min; input.max = max; input.step = step; input.value = value;
      var val = el('span', 'val', value);
      input.addEventListener('input', function(){
        val.textContent = input.value;
        onInput(parseFloat(input.value));
      });
      row.appendChild(lb); row.appendChild(input); row.appendChild(val);
      row.setValue = function(v){ input.value = v; val.textContent = v; };
      row.input = input;
      return row;
    },

    table: function(headers, rows, cls){
      var t = el('table', 'data ' + (cls || ''));
      var thead = el('thead');
      var tr = el('tr');
      headers.forEach(function(h){ tr.appendChild(el('th', null, h)); });
      thead.appendChild(tr); t.appendChild(thead);
      var tb = el('tbody');
      rows.forEach(function(r){
        var row = el('tr');
        r.forEach(function(c, i){
          var td = el('td', i === 0 ? null : 'num', String(c));
          row.appendChild(td);
        });
        tb.appendChild(row);
      });
      t.appendChild(tb);
      return t;
    },

    legend: function(items){
      var box = el('div', 'legend');
      items.forEach(function(it){
        var li = el('div', 'li');
        var sw = el('span', 'sw');
        sw.style.background = it.color;
        li.appendChild(sw);
        li.appendChild(el('span', null, it.label));
        box.appendChild(li);
      });
      return box;
    },

    /* 随堂题（含“错在哪一步”诊断） */
    quiz: function(q, container){
      container.innerHTML = '';
      var card = UI.card('随堂练习');
      card.appendChild(UI.p(q.question, 'quiz-q'));
      var opts = el('div', 'opts');
      var fb = el('div', 'feedback');
      var answered = false;

      q.options.forEach(function(text, i){
        var b = el('button', 'opt');
        b.type = 'button';
        b.appendChild(el('span', 'idx', 'ABCD'[i]));
        b.appendChild(el('span', 'txt', text));
        b.addEventListener('click', function(){
          if(answered) return;
          if(window.CV && CV.teacher && CV.teacher.hideAnswers) return;
          answered = true;
          var ok = i === q.answer;
          b.classList.add(ok ? 'right' : 'wrong');
          if(!ok){
            opts.children[q.answer].classList.add('right');
          }
          var diag = (q.diagnosis && q.diagnosis[i]) || '';
          var stepNo = (q.diagnosisStep && q.diagnosisStep[i]) || null;
          var stepTitle = (stepNo != null && q.steps[stepNo]) ? q.steps[stepNo].t : '';
          fb.className = 'feedback show ' + (ok ? 'good' : 'bad');
          var html = '';
          if(ok){
            html += '<b>回答正确</b>' + '你的判断与教材结论一致。';
          }else{
            html += '<b>错在哪一步</b>';
            if(stepNo != null) html += '第 ' + (stepNo + 1) + ' 步「' + stepTitle + '」：';
            html += diag || '再对照一下教材的推导过程。';
          }
          html += '<ul class="steps">';
          q.steps.forEach(function(s){
            html += '<li><b>' + s.t + '</b><br>' + s.d + '</li>';
          });
          html += '</ul>';
          fb.innerHTML = html;
        });
        opts.appendChild(b);
      });
      card.appendChild(opts);
      card.appendChild(fb);

      var again = UI.buttons([{
        label:'重新作答', cls:'ghost sm', onClick:function(){
          answered = false;
          Array.prototype.forEach.call(opts.children, function(c){ c.classList.remove('right','wrong'); });
          fb.className = 'feedback';
          fb.innerHTML = '';
        }
      }]);
      again.style.marginTop = '8px';
      card.appendChild(again);
      container.appendChild(card);
      return card;
    }
  };

  CV.ui = UI;
})();
