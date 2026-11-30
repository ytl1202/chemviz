/* ============================================================
   R6 · 数据层渲染器（二维通用图表）
   周期律趋势、滴定曲线、pH 曲线、工艺流程图等“非三维”知识点统一走这里。
   配置示例见 configs 中的预留注释；本轮 P0 未启用，接口已可用。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var U = CV.util, UI = CV.ui;

  function R6(host){
    this.host = host;
    this.mode = '2d';
    this.cfg = null;
  }
  R6.prototype.id = 'R6';
  R6.prototype.label = '数据层渲染器';

  R6.prototype.mount = function(cfg){
    this.cfg = cfg;
    this.diagram = cfg.diagram || null;
    if(this.diagram){
      this.buildUI();
      this.host.setStageMode('2d');
      var self0 = this;
      this.host.onFrame(function(){ self0.draw(); });
      this.updateData();
      return;
    }
    var c = cfg.chart || {};
    this.chart = {
      xLabel: c.xLabel || 'x',
      yLabel: c.yLabel || 'y',
      xMin: c.xMin != null ? c.xMin : 0,
      xMax: c.xMax != null ? c.xMax : 1,
      yMin: c.yMin != null ? c.yMin : 0,
      yMax: c.yMax != null ? c.yMax : 1,
      series: (c.series || []).map(function(s){ return { name:s.name, color:s.color || '#3fd0c0', data:s.data || [] }; }),
      markers: c.markers || []
    };
    this.buildUI();
    this.host.setStageMode('2d');
    var self = this;
    this.host.onFrame(function(){ self.draw(); });
    this.updateData();
  };

  R6.prototype.buildUI = function(){
    var ctrl = this.host.ctrl;
    ctrl.innerHTML = '';
    if(this.diagram){
      var cd = UI.card('图示说明');
      if(this.diagram.subtitle) cd.appendChild(UI.p(this.diagram.subtitle));
      (this.diagram.points || []).forEach(function(p){ cd.appendChild(UI.note(p)); });
      ctrl.appendChild(cd);
      return;
    }
    var c = UI.card('图表说明');
    c.appendChild(UI.p(this.cfg.chart.note || '通用二维图表：坐标轴、曲线、标注均由配置驱动。'));
    ctrl.appendChild(c);
    var c2 = UI.card('数据系列');
    c2.appendChild(UI.legend(this.chart.series.map(function(s){ return { color:s.color, label:s.name }; })));
    ctrl.appendChild(c2);
  };

  R6.prototype.updateData = function(){
    var data = this.host.data;
    data.innerHTML = '';
    if(this.diagram){
      var cd = UI.card('图示要点');
      (this.diagram.points || []).forEach(function(p){ cd.appendChild(UI.p(p)); });
      if(this.diagram.note) cd.appendChild(UI.note(this.diagram.note));
      data.appendChild(cd);
      return;
    }
    var c = UI.card('数据');
    var rows = this.chart.series.map(function(s){
      var last = s.data.length ? s.data[s.data.length - 1] : [0, 0];
      return [s.name, last[0].toFixed(2), last[1].toFixed(3)];
    });
    c.appendChild(UI.table(['系列', this.chart.xLabel, this.chart.yLabel], rows));
    data.appendChild(c);
  };

  R6.prototype.draw = function(){
    var canvas = this.host.chart, ctx = this.host.ctx;
    var rect = this.host.stage.getBoundingClientRect();
    var dpr = canvas.width / Math.max(rect.width, 1);
    var w = rect.width, h = rect.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if(this.diagram){ this.drawDiagram(ctx, w, h, this.diagram); return; }

    var ch = this.chart;
    var padL = 66, padR = 30, padT = 42, padB = 54;
    var iw = w - padL - padR, ih = h - padT - padB;
    function X(v){ return padL + (v - ch.xMin) / (ch.xMax - ch.xMin) * iw; }
    function Y(v){ return padT + ih - (v - ch.yMin) / (ch.yMax - ch.yMin) * ih; }

    ctx.strokeStyle = '#22323f'; ctx.lineWidth = 1;
    for(var i = 0; i <= 5; i++){
      var gy = padT + ih * i / 5;
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + iw, gy); ctx.stroke();
      ctx.fillStyle = '#7d93a6'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      var val = ch.yMax - (ch.yMax - ch.yMin) * i / 5;
      ctx.fillText(val.toFixed(1), 22, gy + 4);
    }
    ctx.strokeStyle = '#3a5568';
    ctx.beginPath();
    ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ih); ctx.lineTo(padL + iw, padT + ih); ctx.stroke();

    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(this.cfg.title || '', padL - 30, 22);
    ctx.fillStyle = '#7d93a6'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(ch.xLabel, padL + iw - 30, padT + ih + 30);
    ctx.save();
    ctx.translate(18, padT + ih / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText(ch.yLabel, -30, 0);
    ctx.restore();

    ch.series.forEach(function(s){
      if(!s.data.length) return;
      ctx.strokeStyle = s.color; ctx.lineWidth = 2;
      ctx.beginPath();
      s.data.forEach(function(p, k){
        var px = X(p[0]), py = Y(p[1]);
        if(k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    ch.markers.forEach(function(m){
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9fb2c2'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText(m.text, X(m.x) + 7, Y(m.y) - 7);
    });
  };


  /* ============================================================
     通用声明式图形：流程 / 分类树 / 卡片 / 循环（覆盖 P2 清单四）
     配置：diagram:{ layout, nodes:[{id,label,sub,color,col,row}], edges:[{from,to,label,color}] }
     ============================================================ */
  R6.prototype.drawDiagram = function(ctx, w, h, d){
    var self = this;
    var nodes = d.nodes || [], edges = d.edges || [];
    var cols = d.cols || Math.min(nodes.length, 4);
    var rows = Math.ceil(nodes.length / cols);
    var padT = 64, padB = 42, padL = 24, padR = 24;
    var cw = (w - padL - padR) / cols, ch = (h - padT - padB) / Math.max(rows, 1);

    function pos(n, i){
      var c = n.col != null ? n.col : (i % cols);
      var r = n.row != null ? n.row : Math.floor(i / cols);
      return { x: padL + cw * (c + 0.5), y: padT + ch * (r + 0.5), w: Math.min(cw - 16, 200), h: Math.min(ch - 18, 66) };
    }

    ctx.fillStyle = '#c6d6e3';
    ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(d.title || this.cfg.title, padL, 28);
    if(d.subtitle){
      ctx.fillStyle = '#93a4b5';
      ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(d.subtitle, padL, 46);
    }

    var boxes = {};
    nodes.forEach(function(n, i){ boxes[n.id] = pos(n, i); });

    /* 连线 */
    edges.forEach(function(e){
      var a = boxes[e.from], b = boxes[e.to];
      if(!a || !b) return;
      var x1 = a.x, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y - b.h / 2;
      if(Math.abs(a.y - b.y) < 1) { x1 = a.x + a.w / 2; y1 = a.y; x2 = b.x - b.w / 2; y2 = b.y; }
      ctx.strokeStyle = e.color || '#3f6a86';
      ctx.fillStyle = e.color || '#3f6a86';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();
      var ang = Math.atan2(y2 - my, x2 - mx);
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - 8 * Math.cos(ang - 0.4), y2 - 8 * Math.sin(ang - 0.4));
      ctx.lineTo(x2 - 8 * Math.cos(ang + 0.4), y2 - 8 * Math.sin(ang + 0.4));
      ctx.closePath(); ctx.fill();
      if(e.label){
        ctx.fillStyle = '#a8bdcc';
        ctx.font = '10.5px "Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(e.label, mx, my - 4);
        ctx.textAlign = 'left';
      }
    });

    /* 节点 */
    nodes.forEach(function(n, i){
      var b = boxes[n.id];
      var x = b.x - b.w / 2, y = b.y - b.h / 2;
      ctx.fillStyle = n.bg || 'rgba(22,34,44,0.95)';
      self.roundRect(ctx, x, y, b.w, b.h, 9); ctx.fill();
      ctx.strokeStyle = n.color || '#2f4a5c';
      ctx.lineWidth = 1.4;
      self.roundRect(ctx, x, y, b.w, b.h, 9); ctx.stroke();
      ctx.fillStyle = n.color || '#dbe8f2';
      ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(n.label, b.x, b.y - (n.sub ? 4 : -4));
      if(n.sub){
        ctx.fillStyle = '#93a4b5';
        ctx.font = '10.5px "Microsoft YaHei",sans-serif';
        ctx.fillText(n.sub, b.x, b.y + 12);
      }
      ctx.textAlign = 'left';
    });

    if(d.note){
      ctx.fillStyle = '#8aa0b2';
      ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(d.note, padL, h - 16);
    }
  };

  R6.prototype.drawChart = function(ctx, w, h){
    var ch = this.chart;
    var padL = 66, padR = 30, padT = 42, padB = 54;
    var iw = w - padL - padR, ih = h - padT - padB;
    function X(v){ return padL + (v - ch.xMin) / (ch.xMax - ch.xMin) * iw; }
    function Y(v){ return padT + ih - (v - ch.yMin) / (ch.yMax - ch.yMin) * ih; }

    ctx.strokeStyle = '#22323f'; ctx.lineWidth = 1;
    for(var i = 0; i <= 5; i++){
      var gy = padT + ih * i / 5;
      ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + iw, gy); ctx.stroke();
      ctx.fillStyle = '#7d93a6'; ctx.font = '11px "Microsoft YaHei",sans-serif';
      ctx.fillText((ch.yMax - (ch.yMax - ch.yMin) * i / 5).toFixed(1), 22, gy + 4);
    }
    ctx.strokeStyle = '#3a5568';
    ctx.beginPath();
    ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ih); ctx.lineTo(padL + iw, padT + ih); ctx.stroke();
    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(this.cfg.title || '', padL - 30, 24);
    ctx.fillStyle = '#7d93a6'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
    ctx.fillText(ch.xLabel, padL + iw - 30, padT + ih + 30);
    ctx.save(); ctx.translate(18, padT + ih / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText(ch.yLabel, -30, 0); ctx.restore();

    ch.series.forEach(function(s){
      if(!s.data || !s.data.length) return;
      ctx.strokeStyle = s.color; ctx.lineWidth = 2;
      ctx.beginPath();
      s.data.forEach(function(p, k){
        var px = X(p[0]), py = Y(p[1]);
        if(k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });
    (ch.markers || []).forEach(function(m){
      ctx.fillStyle = m.color || '#ffd166';
      ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9fb2c2'; ctx.font = '10.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(m.text, X(m.x) + 6, Y(m.y) - 6);
    });
  };

  R6.prototype.roundRect = function(g, x, y, w, h, r){
    if(w < 0){ x += w; w = -w; }
    if(h < 0){ y += h; h = -h; }
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  R6.prototype.setView = function(){};
  R6.prototype.projection = function(){ return null; };
  R6.prototype.resize = function(){ this.draw(); };
  R6.prototype.dispose = function(){};

  CV.renderers = CV.renderers || {};
  CV.renderers.R6 = R6;
})();
