/* ============================================================
   “写一写”面板：输入 → 判分 → 错因卡 → 跳转章节（轮次五-B）
   结果出现在输入框正下方（C3'），不弹窗、不遮挡三维（C3'/D4'）
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  var HIST = 'chemviz.sym.hist';

  function hist(){
    try{ return JSON.parse(localStorage.getItem(HIST) || '[]'); }catch(e){ return []; }
  }
  function pushHist(rec){
    var h = hist();
    h.unshift(rec);
    h = h.slice(0, 5);
    try{ localStorage.setItem(HIST, JSON.stringify(h)); }catch(e){}
  }

  var SymbolUI = CV.SymbolUI = {
    attempts: {},
    mount: function(host, cfg){
      if(!host || !CV.symbolBank) return;
      var secId = CV.sectionOf && CV.sectionOf[cfg.id];
      var items = CV.symbolBank.filter(function(it){ return it.chapterId === secId; });
      if(!items.length) return;
      var item = items[0];
      var self = this;

      var card = document.createElement('div');
      card.className = 'kcard symbol-card';
      card.innerHTML =
        '<h3>写一写 · 符号层</h3>' +
        '<div class="kcard-body">' +
        '  <div class="sym-q"></div>' +
        '  <textarea class="sym-input" rows="2" placeholder="用 = / → / ⇌ 连接，例如：Ba²⁺ + SO₄²⁻ = BaSO₄↓"></textarea>' +
        '  <div class="sym-row">' +
        '    <button class="btn sym-submit" type="button">提交判分</button>' +
        '    <label class="sym-mode"><input type="checkbox" class="sym-balance-only"> 只判配平</label>' +
        '    <span class="sym-hint">Enter 提交 · Ctrl+Enter 强制提交</span>' +
        '  </div>' +
        '  <div class="sym-result"></div>' +
        '  <div class="sym-hist"></div>' +
        '</div>';

      var qEl = card.querySelector('.sym-q');
      qEl.textContent = item.prompt;
      var input = card.querySelector('.sym-input');
      var out = card.querySelector('.sym-result');
      var histEl = card.querySelector('.sym-hist');

      function renderHistory(){
        var h = hist();
        if(!h.length){ histEl.textContent = ''; return; }
        histEl.innerHTML = '最近：' + h.map(function(r){
          return r.code ? (r.code + ' · ' + (r.type || '')) : '正确';
        }).join('　|　');
      }
      renderHistory();

      function submit(force){
        var text = input.value.trim();
        if(!text){ out.innerHTML = '<div class="sym-msg">先在输入框里写一个方程式。</div>'; return; }
        var balanceOnly = card.querySelector('.sym-balance-only').checked;
        var useItem = balanceOnly ? Object.assign({}, item, { ion:false }) : item;
        var r = CV.SymbolJudge.judge(text, useItem);
        self.attempts[item.id] = (self.attempts[item.id] || 0) + (r.ok ? 0 : 1);
        pushHist({ id:item.id, code:r.ok ? '' : r.code, type:item.type });
        renderHistory();

        var html = '';
        if(r.ok){
          html += '<div class="sym-ok"><b>判对</b>　' + (r.message || '') + '</div>';
        } else {
          var info = CV.codeInfo(r.code) || { name:r.code, hint:'' };
          html += '<div class="sym-bad">' +
            '<div class="sym-code"><b>' + r.code + '</b> ' + info.name + '</div>' +
            '<div class="sym-msg">' + r.message + '</div>' +
            '<div class="sym-num">你写的：' + fmt(r.actual) + '<br>应为：' + fmt(r.expected) + '</div>' +
            '</div>';
          if(r.others && r.others.length){
            html += '<div class="sym-others">还有 ' + (r.others.length + (r.more || 0)) + ' 处问题：' +
              r.others.map(function(o){ return (CV.codeInfo(o.code) || { name:o.code }).name; }).join('、') + '</div>';
          }
        }
        if(!r.ok){
          var target = CV.catalog && CV.catalog.index[item.chapterId];
          if(target && target.sec && target.sec.mod){
            html += '<button class="btn ghost sym-jump" type="button">去看这一节</button>';
          }
        }
        if(!r.ok && self.attempts[item.id] >= 2){
          html += '<div class="sym-answer">参考答案：<code>' + item.answer + '</code></div>';
        }
        if(r.dims){
          html += '<div class="sym-dims">四维：拆分 ' + mark(r.dims.split) + '　电荷 ' + mark(r.dims.charge) +
                  '　旁观离子 ' + mark(r.dims.spectator) + '　原子 ' + mark(r.dims.atoms) + '</div>';
        }
        out.innerHTML = html;
        var jump = out.querySelector('.sym-jump');
        if(jump){
          jump.addEventListener('click', function(){
            var rec = CV.catalog.index[item.chapterId];
            if(rec && rec.sec && rec.sec.mod) CV.App.loadModule(rec.sec.mod);
          });
        }
      }

      function fmt(o){
        if(!o) return '—';
        return Object.keys(o).map(function(k){ return k + ' ' + o[k]; }).join('，');
      }
      function mark(b){ return b ? '<span class="ok">✓</span>' : '<span class="no">✗</span>'; }

      card.querySelector('.sym-submit').addEventListener('click', function(){ submit(); });
      input.addEventListener('keydown', function(e){
        if(e.key === 'Enter' && !e.shiftKey){
          if(e.ctrlKey || e.metaKey || e.altKey) submit(true);
          else submit(false);
          e.preventDefault();
        }
      });

      host.appendChild(card);
    }
  };
})();
