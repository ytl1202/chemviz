(function(){

  /* 圆角矩形（模块级工具，避免在回调里丢 this） */
  function rr(g, x, y, w, h, r){
    if(w < 0){ x += w; w = -w; }
    if(h < 0){ y += h; h = -h; }
    r = Math.min(r, Math.max(w, 0) / 2, Math.max(h, 0) / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  var CV = window.CV = window.CV || {};
  var R6 = CV.renderers.R6;

  /* 丁达尔效应二维示意（R6 增量，不改原有图表/流程逻辑） */
  R6.prototype.drawTyndall = function(ctx, w, h){
    var t = this.tyndall;
    var padL = 40, padR = 40, top = 64;
    ctx.fillStyle = '#c6d6e3'; ctx.font = '600 13px "Microsoft YaHei",sans-serif';
    ctx.fillText(t.title || '丁达尔效应', padL, 30);
    var bw = Math.min(220, (w - padL - padR - 90) / 2);
    var bh = Math.min(h - top - 110, 250);
    var y0 = top + 10;
    var xa = padL + 40;
    var xb = xa + bw + 90;
    function beaker(x, isColloid){
      ctx.strokeStyle = '#7fa8c0'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 12, y0); ctx.lineTo(x + 12, y0 + bh);
      ctx.lineTo(x + bw - 12, y0 + bh); ctx.lineTo(x + bw - 12, y0);
      ctx.stroke();
      ctx.fillStyle = isColloid ? 'rgba(120,200,180,0.16)' : 'rgba(120,170,220,0.14)';
      ctx.fillRect(x + 13, y0 + bh * 0.28, bw - 26, bh * 0.72 - 1);
      ctx.strokeStyle = 'rgba(160,200,220,0.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 13, y0 + bh * 0.28); ctx.lineTo(x + bw - 13, y0 + bh * 0.28); ctx.stroke();
    }
    beaker(xa, true); beaker(xb, false);
    var by = y0 + bh * 0.55;
    ctx.strokeStyle = 'rgba(160,220,255,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(padL - 10, by); ctx.lineTo(xa, by); ctx.stroke();
    var grd = ctx.createLinearGradient(xa + 12, 0, xa + bw - 12, 0);
    grd.addColorStop(0, 'rgba(180,240,255,0.85)');
    grd.addColorStop(0.5, 'rgba(140,220,255,0.55)');
    grd.addColorStop(1, 'rgba(180,240,255,0.85)');
    ctx.strokeStyle = grd; ctx.lineCap = 'round';
    ctx.globalAlpha = 0.55; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(xa + 14, by); ctx.lineTo(xa + bw - 14, by); ctx.stroke();
    ctx.globalAlpha = 0.9; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(xa + 14, by); ctx.lineTo(xa + bw - 14, by); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(160,220,255,0.4)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(xa + bw - 12, by); ctx.lineTo(xb + 12, by); ctx.stroke();
    ctx.setLineDash([3, 6]);
    ctx.strokeStyle = 'rgba(130,170,200,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(xb + 14, by); ctx.lineTo(xb + bw - 14, by); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#b8e6ff'; ctx.font = '600 12.5px "Microsoft YaHei",sans-serif';
    ctx.fillText('胶体（可见光路）', xa + 8, y0 + bh + 26);
    ctx.fillStyle = '#9fb8cc';
    ctx.fillText('溶液（光路不可见）', xb + 8, y0 + bh + 26);
    ctx.fillStyle = '#ffd166'; ctx.font = '600 12px "Microsoft YaHei",sans-serif';
    ctx.fillText('平行光束 →', padL - 10, by - 14);
    if(this.hoverInfo){
      var tip = this.hoverInfo === 'colloid' ? (t.colloid || '胶体粒子散射形成光路') : (t.solution || '溶液不产生丁达尔效应');
      ctx.font = '12px "Microsoft YaHei",sans-serif';
      var tw = ctx.measureText(tip).width + 20;
      var tx = Math.min(w - tw - 12, Math.max(12, this.hoverX - tw / 2));
      var ty = Math.max(52, this.hoverY - 42);
      ctx.fillStyle = 'rgba(10,20,28,0.96)';
      rr(ctx, tx, ty, tw, 30, 8); ctx.fill();
      ctx.strokeStyle = '#2f6f7a'; ctx.lineWidth = 1;
      rr(ctx, tx, ty, tw, 30, 8); ctx.stroke();
      ctx.fillStyle = '#dbeef7';
      ctx.fillText(tip, tx + 10, ty + 19);
    }
    if(t.note){
      ctx.fillStyle = '#8aa0b2'; ctx.font = '11.5px "Microsoft YaHei",sans-serif';
      ctx.fillText(t.note, padL, h - 18);
    }
  };

  /* 包装 mount / buildUI / draw，加入双视图与悬停 */
  var _mount = R6.prototype.mount;
  R6.prototype.mount = function(cfg){
    this.tyndall = cfg.tyndall || null;
    this.viewMode = cfg.diagram ? 'diagram' : (cfg.tyndall ? 'tyndall' : 'chart');
    var self = this;
    if(this.tyndall && this.host && this.host.chart){
      var cv = this.host.chart;
      cv.addEventListener('mousemove', function(e){
        var r = cv.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        var w = r.width, h = r.height;
        var padL = 40, bw = Math.min(220, (w - padL - 40 - 90) / 2), bh = Math.min(h - 64 - 110, 250);
        var xa = padL + 40, xb = xa + bw + 90, y0 = 74;
        function inside(x1){ return x >= x1 && x <= x1 + bw && y >= y0 && y <= y0 + bh; }
        self.hoverInfo = inside(xa) ? 'colloid' : (inside(xb) ? 'solution' : null);
        self.hoverX = x; self.hoverY = y;
      });
      cv.addEventListener('mouseleave', function(){ self.hoverInfo = null; });
    }
    return _mount.call(this, cfg);
  };

  var _buildUI = R6.prototype.buildUI;
  R6.prototype.buildUI = function(){
    _buildUI.call(this);
    if(!(this.diagram && this.tyndall)) return;
    var self = this;
    var ctrl = this.host.ctrl;
    var cS = CV.ui.card('视图');
    cS.appendChild(CV.ui.seg([
      { key:'diagram', label:'分类树' },
      { key:'tyndall', label:'丁达尔示意' }
    ], this.viewMode, function(k){
      self.viewMode = k;
      self.buildUI();
      self.updateData();
    }));
    cS.appendChild(CV.ui.note('鼠标悬停到烧杯上可查看说明。'));
    ctrl.insertBefore(cS, ctrl.firstChild);
  };

  var _draw = R6.prototype.draw;
  R6.prototype.draw = function(){
    if(this.tyndall && this.viewMode === 'tyndall'){
      var canvas = this.host.chart, ctx = this.host.ctx;
      var rect = this.host.stage.getBoundingClientRect();
      var dpr = canvas.width / Math.max(rect.width, 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, rect.width, rect.height);
      this.drawTyndall(ctx, rect.width, rect.height);
      return;
    }
    _draw.call(this);
  };
})();