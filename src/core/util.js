/* ============================================================
   通用工具：元素配色、角度/距离格式化、DOM 小工具
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};

  /* CPK 惯例配色（深色主题下适当提亮，保证暗底可辨）
     C 灰 / O 红 / N 蓝 / Na 紫 / Cl 绿 / Cu 橙 / Zn 青 —— 与教材常用配色一致 */
  var ELEMENTS = {
    H:  { name:'氢',  color:'#eef3f8', text:'#0b1118' },
    C:  { name:'碳',  color:'#6f7681', text:'#ffffff' },
    N:  { name:'氮',  color:'#3b6cf0', text:'#ffffff' },
    O:  { name:'氧',  color:'#ef4b4b', text:'#ffffff' },
    F:  { name:'氟',  color:'#8ee36a', text:'#0b1118' },
    Na: { name:'钠',  color:'#a35bf0', text:'#ffffff' },
    Cl: { name:'氯',  color:'#37d94a', text:'#0b1118' },
    K:  { name:'钾',  color:'#b98cff', text:'#ffffff' },
    Ca: { name:'钙',  color:'#59c98a', text:'#0b1118' },
    Cs: { name:'铯',  color:'#8f7bff', text:'#ffffff' },
    Cu: { name:'铜',  color:'#e08a3c', text:'#1a1207' },
    Zn: { name:'锌',  color:'#37d0c8', text:'#0b1118' },
    Fe: { name:'铁',  color:'#c96b4a', 'text':'#ffffff' },
    S:  { name:'硫',  color:'#e3d54a', text:'#1a1605' }
  };

  /* 离子半径（pm，Shannon 有效离子半径，六配位；Cs⁺ 取八配位 174 pm 之外的高中常用 167 pm） */
  var ION_RADIUS = { Na:'102', Cl:'181', Cs:'167', Ca:'100', F:'133', K:'138' };

  var CVUtil = {
    ELEMENTS: ELEMENTS,
    ION_RADIUS: ION_RADIUS,
    el: function(tag, cls, html){
      var e = document.createElement(tag);
      if(cls) e.className = cls;
      if(html != null) e.innerHTML = html;
      return e;
    },
    color: function(el){ var e = ELEMENTS[el]; return e ? e.color : '#9aa7b3'; },
    textColor: function(el){ var e = ELEMENTS[el]; return e ? (e.text || '#fff') : '#fff'; },
    clamp: function(v, a, b){ return v < a ? a : (v > b ? b : v); },
    lerp: function(a, b, t){ return a + (b - a) * t; },
    easeInOut: function(t){ return t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; },
    /* 角度（弧度）→ 教材书写法：109°28′、104°30′、120° */
    degToText: function(deg){
      var d = Math.floor(deg + 1e-9);
      var m = Math.round((deg - d) * 60);
      if(m === 60){ d += 1; m = 0; }
      if(m === 0) return d + '°';
      return d + '°' + (m < 10 ? '0' + m : m) + '′';
    },
    radToText: function(rad){ return CVUtil.degToText(rad * 180 / Math.PI); },
    angleBetween: function(a, b){ // 两向量夹角（弧度）
      var la = Math.hypot(a[0],a[1],a[2]), lb = Math.hypot(b[0],b[1],b[2]);
      if(!la || !lb) return 0;
      var c = (a[0]*b[0] + a[1]*b[1] + a[2]*b[2]) / (la*lb);
      return Math.acos(CVUtil.clamp(c, -1, 1));
    },
    /* 以 a 为单位的距离 → 教材写法（√3a/2 等），仅在精确匹配时替换 */
    distText: function(v){
      var table = [
        [Math.sqrt(3)/2, '√3a/2'], [Math.sqrt(3)/4, '√3a/4'],
        [Math.sqrt(2)/2, '√2a/2'], [Math.sqrt(2)/4, '√2a/4'],
        [Math.sqrt(3), '√3a'], [Math.sqrt(2), '√2a'], [0.5, 'a/2'], [1, 'a']
      ];
      for(var i=0;i<table.length;i++){ if(Math.abs(v - table[i][0]) < 1e-6) return table[i][1]; }
      return v.toFixed(3) + 'a';
    },
    pct: function(x){ return Math.round(x * 1000)/10 + '%'; },
    seedRand: function(seed){ // 确定性伪随机，保证每次打开点云一致
      var s = seed >>> 0;
      return function(){
        s = (s + 0x6D2B79F5) >>> 0;
        var t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    toast: function(msg){
      var t = document.getElementById('toast');
      if(!t){ t = CVUtil.el('div','toast'); t.id='toast'; document.body.appendChild(t); }
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(t._tm);
      t._tm = setTimeout(function(){ t.classList.remove('show'); }, 2200);
    }
  };

  CV.util = CVUtil;
})();
