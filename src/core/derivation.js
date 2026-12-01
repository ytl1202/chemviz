/* ============================================================
   推导弹层：三步推导，逐行点亮；最多并排钉住 2 个（B2'）。
   文案全部来自 CV.derivationLib（配置层），组件只负责渲染。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  var P = CV.DerivPanel = {
    cards: [],      /* [{id, title, steps, revealed, pinned, el}] */
    host: null
  };

  P.init = function(){
    if(P.host) return;
    var h = document.createElement('div');
    h.id = 'derivPanel';
    h.className = 'deriv-panel';
    document.body.appendChild(h);
    P.host = h;
  };

  P.open = function(id, k, v){
    P.init();
    var data = CV.derivationLib[id];
    if(!data) return;
    var exist = P.cards.filter(function(c){ return c.id === id; })[0];
    if(exist){ P.revealNext(exist); return; }

    /* 最多两个：超过则替换最早且未钉住的一个 */
    var pinned = P.cards.filter(function(c){ return c.pinned; });
    if(P.cards.length >= 2){
      var victim = P.cards.filter(function(c){ return !c.pinned; })[0] || (pinned.length < 2 ? P.cards[0] : null);
      if(!victim){ CV.App && CV.App.toast && CV.App.toast('最多同时钉住两个推导'); return; }
      P.remove(victim);
    }

    var card = { id:id, title:k, value:v, data:data, revealed:0, pinned:false };
    var box = document.createElement('div');
    box.className = 'deriv-card';
    box.innerHTML =
      '<div class="dc-head"><span class="dc-title">' + k + '</span>' +
      '<span class="dc-val">' + v + '</span>' +
      '<button class="dc-pin" type="button" title="钉住（可并排比较）">钉</button>' +
      '<button class="dc-close" type="button" title="关闭">×</button></div>' +
      '<div class="dc-src"></div>' +
      '<button class="dc-why" type="button">为什么？</button>' +
      '<div class="dc-steps"></div>';

    var src = data.source;
    box.querySelector('.dc-src').textContent = src
      ? ('出处：' + src.book + (src.page ? ' 第 ' + src.page + ' 页' : '（页码待核）'))
      : '出处待核';

    var stepsEl = box.querySelector('.dc-steps');
    data.steps.forEach(function(st, i){
      var s = document.createElement('div');
      s.className = 'dc-step';
      s.innerHTML = '<span class="dc-k">' + st.k + '</span><span class="dc-t">' + st.text + '</span>';
      s.setAttribute('data-focus', st.focus || '');
      s.addEventListener('click', function(){
        if(st.focus && CV.App && CV.App.applyFocus) CV.App.applyFocus(st.focus);
      });
      s.style.display = 'none';
      stepsEl.appendChild(s);
    });

    box.querySelector('.dc-why').addEventListener('click', function(){
      card.revealed = 0;   /* 重新逐行点亮 */
      Array.prototype.forEach.call(stepsEl.children, function(c){ c.style.display = 'none'; });
      P.revealNext(card);
      this.textContent = '逐行展开';
    });

    box.querySelector('.dc-close').addEventListener('click', function(){ P.remove(card); });
    box.querySelector('.dc-pin').addEventListener('click', function(){
      card.pinned = !card.pinned;
      box.classList.toggle('pinned', card.pinned);
      this.textContent = card.pinned ? '已钉' : '钉';
    });

    card.el = box;
    P.cards.push(card);
    P.host.appendChild(box);
    P.revealNext(card);
  };

  P.revealNext = function(card){
    var steps = card.el.querySelectorAll('.dc-step');
    if(card.revealed >= steps.length){
      Array.prototype.forEach.call(steps, function(c){ c.style.display = 'block'; });
      return;
    }
    steps[card.revealed].style.display = 'block';
    card.revealed++;
    card.el.querySelector('.dc-why').textContent = card.revealed >= steps.length ? '已全部展开' : '继续（' + card.revealed + '/3）';
  };

  P.remove = function(card){
    if(card.el && card.el.parentNode) card.el.parentNode.removeChild(card.el);
    P.cards = P.cards.filter(function(c){ return c !== card; });
  };

  P.count = function(){ return P.cards.length; };
})();
