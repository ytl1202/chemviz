/* ============================================================
   geometryLib · 几何数据唯一来源
   同一结构被多节复用时只在这里存一份；章节配置只写 geometryId。
   坐标单位：分子用 Å；晶胞用 a=1 的分数坐标；有限结构用显示单位。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  var G = CV.geometryLib = {};
  var SQ2 = Math.sqrt(2), SQ3 = Math.sqrt(3);

  /* ---------- 小工具 ---------- */
  function norm(v){ var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0]/l, v[1]/l, v[2]/l]; }
  function mul(v, k){ return [v[0]*k, v[1]*k, v[2]*k]; }
  function add(){ var r = [0,0,0]; for(var i = 0; i < arguments.length; i++){ r[0]+=arguments[i][0]; r[1]+=arguments[i][1]; r[2]+=arguments[i][2]; } return r; }
  function cross(a, b){ return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
  function tetra(x, y, z, len){ var d = norm([x, y, z]); return mul(d, len || 1.09); }

  /* ============================================================
     分子：基础小分子
     ============================================================ */
  G['methane'] = {
    kind:'molecule', formula:'CH₄', name:'甲烷',
    atoms:[{ el:'C', pos:[0,0,0] },
      { el:'H', pos:tetra(1,1,1,0.6293) }, { el:'H', pos:tetra(1,-1,-1,0.6293) },
      { el:'H', pos:tetra(-1,1,-1,0.6293) }, { el:'H', pos:tetra(-1,-1,1,0.6293) }],
    bonds:[{a:0,b:1},{a:0,b:2},{a:0,b:3},{a:0,b:4}],
    angle:{ center:0, a:1, b:2, name:'H—C—H', deg:109.4712, text:'109°28′' },
    hyb:{ center:0, type:'sp3' }
  };

  G['ammonia'] = {
    kind:'molecule', formula:'NH₃', name:'氨',
    atoms:[{ el:'N', pos:[0,0,0] },
      { el:'H', pos:[0.9375,-0.3758,0] }, { el:'H', pos:[-0.4687,-0.3758,0.8119] },
      { el:'H', pos:[-0.4687,-0.3758,-0.8119] }],
    bonds:[{a:0,b:1},{a:0,b:2},{a:0,b:3}],
    lonePairs:[{ center:[0,0,0], dir:[0,1,0] }],
    angle:{ center:0, a:1, b:2, name:'H—N—H', deg:107, text:'107°' },
    hyb:{ center:0, type:'sp3' }
  };

  G['water'] = {
    kind:'molecule', formula:'H₂O', name:'水',
    atoms:[{ el:'O', pos:[0,0,0] }, { el:'H', pos:[0.7591,-0.5877,0] }, { el:'H', pos:[-0.7591,-0.5877,0] }],
    bonds:[{a:0,b:1},{a:0,b:2}],
    lonePairs:[{ center:[0,0,0], dir:[0,0.546,0.838] }, { center:[0,0,0], dir:[0,0.546,-0.838] }],
    angle:{ center:0, a:1, b:2, name:'H—O—H', deg:104.5, text:'104.5°' },
    hyb:{ center:0, type:'sp3' }
  };

  G['hydrogen-chloride'] = {
    kind:'molecule', formula:'HCl', name:'氯化氢',
    atoms:[{ el:'H', pos:[-0.635,0,0] }, { el:'Cl', pos:[0.635,0,0] }],
    bonds:[{a:0,b:1}],
    clouds:[{ center:[0.22,0,0], scale:[1.05,0.42,0.42], color:'#8fd3ff', opacity:0.26, label:'共用电子对偏向 Cl' }]
  };

  G['hydrogen'] = {
    kind:'molecule', formula:'H₂', name:'氢气',
    atoms:[{ el:'H', pos:[-0.37,0,0] }, { el:'H', pos:[0.37,0,0] }], bonds:[{a:0,b:1}]
  };

  G['carbon-dioxide'] = {
    kind:'molecule', formula:'CO₂', name:'二氧化碳',
    atoms:[{ el:'O', pos:[-1.16,0,0] }, { el:'C', pos:[0,0,0] }, { el:'O', pos:[1.16,0,0] }],
    bonds:[{a:1,b:0,order:2,piNormal:[0,1,0]},{a:1,b:2,order:2,piNormal:[0,0,1]}],
    angle:{ center:1, a:0, b:2, name:'O=C=O', deg:180, text:'180°' },
    hyb:{ center:1, type:'sp' }
  };

  G['boron-trifluoride'] = {
    kind:'molecule', formula:'BF₃', name:'三氟化硼',
    atoms:[{ el:'B', pos:[0,0,0] }, { el:'F', pos:[1.31,0,0] },
      { el:'F', pos:[-0.655,0,1.1345] }, { el:'F', pos:[-0.655,0,-1.1345] }],
    bonds:[{a:0,b:1},{a:0,b:2},{a:0,b:3}],
    angle:{ center:0, a:1, b:2, name:'F—B—F', deg:120, text:'120°' },
    hyb:{ center:0, type:'sp2' }
  };

  /* ---------- 烃 ---------- */
  G['ethane'] = {
    kind:'molecule', formula:'C₂H₆', name:'乙烷',
    atoms:[{ el:'C', pos:[-0.77,0,0] }, { el:'C', pos:[0.77,0,0] },
      { el:'H', pos:[-1.1333,1.0277,0] }, { el:'H', pos:[-1.1333,-0.5138,0.89] },
      { el:'H', pos:[-1.1333,-0.5138,-0.89] }, { el:'H', pos:[1.1333,0.5138,0.89] },
      { el:'H', pos:[1.1333,-1.0277,0] }, { el:'H', pos:[1.1333,0.5138,-0.89] }],
    bonds:[{a:0,b:1},{a:0,b:2},{a:0,b:3},{a:0,b:4},{a:1,b:5},{a:1,b:6},{a:1,b:7}],
    angle:{ center:0, a:1, b:2, name:'H—C—H', deg:109.469, text:'109°28′' },
    hyb:{ center:0, type:'sp3' }
  };

  G['ethene'] = {
    kind:'molecule', formula:'C₂H₄', name:'乙烯',
    atoms:[{ el:'C', pos:[-0.67,0,0] }, { el:'C', pos:[0.67,0,0] },
      { el:'H', pos:[-1.21,0.9353,0] }, { el:'H', pos:[-1.21,-0.9353,0] },
      { el:'H', pos:[1.21,0.9353,0] }, { el:'H', pos:[1.21,-0.9353,0] }],
    bonds:[{a:0,b:1,order:2,piNormal:[0,0,1]},{a:0,b:2},{a:0,b:3},{a:1,b:4},{a:1,b:5}],
    angle:{ center:0, a:2, b:3, name:'H—C—H', deg:120, text:'120°' },
    hyb:{ center:0, type:'sp2' }
  };

  G['ethyne'] = {
    kind:'molecule', formula:'C₂H₂', name:'乙炔',
    atoms:[{ el:'C', pos:[-0.6,0,0] }, { el:'C', pos:[0.6,0,0] },
      { el:'H', pos:[-1.66,0,0] }, { el:'H', pos:[1.66,0,0] }],
    bonds:[{a:0,b:1,order:3,piNormal:[0,1,0],piNormal2:[0,0,1]},{a:0,b:2},{a:1,b:3}],
    angle:{ center:0, a:2, b:3, name:'H—C≡C', deg:180, text:'180°' },
    hyb:{ center:0, type:'sp' }
  };

  var benzeneAtoms = [], rc = 1.39, rh = 2.48;
  for(var i = 0; i < 6; i++){
    var ph = i * Math.PI / 3;
    benzeneAtoms.push({ el:'C', pos:[Math.round(rc*Math.cos(ph)*1e4)/1e4, 0, Math.round(rc*Math.sin(ph)*1e4)/1e4] });
  }
  for(var j = 0; j < 6; j++){
    var p2 = j * Math.PI / 3;
    benzeneAtoms.push({ el:'H', pos:[Math.round(rh*Math.cos(p2)*1e4)/1e4, 0, Math.round(rh*Math.sin(p2)*1e4)/1e4] });
  }
  G['benzene'] = {
    kind:'molecule', formula:'C₆H₆', name:'苯',
    atoms:benzeneAtoms,
    bonds:[{a:0,b:1,aromatic:true},{a:1,b:2,aromatic:true},{a:2,b:3,aromatic:true},
      {a:3,b:4,aromatic:true},{a:4,b:5,aromatic:true},{a:5,b:0,aromatic:true},
      {a:0,b:6},{a:1,b:7},{a:2,b:8},{a:3,b:9},{a:4,b:10},{a:5,b:11}],
    aromatic:{ ring:[0,1,2,3,4,5], radius:1.39, center:[0,0,0], normal:[0,1,0],
      text:'6 个 p 轨道离域形成大 π 键（π⁶₆）' },
    angle:{ center:0, a:1, b:5, name:'C—C—C', deg:120, text:'120°' },
    hyb:{ center:0, type:'sp2' }
  };

  /* 甲基上的三个氢（用于丁烷、乙醇等） */
  function methylH(cPos, towardPos, len){
    var d = norm([towardPos[0]-cPos[0], towardPos[1]-cPos[1], towardPos[2]-cPos[2]]);
    var e1 = Math.abs(d[2]) < 0.9 ? [0,0,1] : [1,0,0];
    var e2 = norm(cross(d, e1));
    var e1b = cross(d, e2);
    var out = [];
    for(var k = 0; k < 3; k++){
      var ph = k * 2 * Math.PI / 3;
      var dir = add(mul(d, -1/3), mul(e1b, Math.sqrt(8)/3*Math.cos(ph)), mul(e2, Math.sqrt(8)/3*Math.sin(ph)));
      out.push({ el:'H', pos: add(cPos, mul(dir, len || 1.09)) });
    }
    return out;
  }

  /* 正丁烷 C4H10 */
  (function(){
    var c1 = [-2.2, 0.6, 0], c2 = [-1.1, -0.1, 0.3], c3 = [1.1, 0.1, -0.3], c4 = [2.2, -0.5, 0];
    var atoms = [{el:'C',pos:c1},{el:'C',pos:c2},{el:'C',pos:c3},{el:'C',pos:c4}];
    atoms = atoms.concat(methylH(c1, c2)).concat(methylH(c4, c3));
    atoms.push({el:'H',pos:[c2[0]-0.41,c2[1]+0.86,c2[2]-0.3]});
    atoms.push({el:'H',pos:[c3[0]+0.41,c3[1]-0.86,c3[2]+0.3]});
    var bonds = [{a:0,b:1},{a:1,b:2},{a:2,b:3}];
    for(var k = 4; k < 7; k++) bonds.push({a:0,b:k});
    for(var k2 = 7; k2 < 10; k2++) bonds.push({a:3,b:k2});
    bonds.push({a:1,b:10},{a:2,b:11});
    G['butane'] = { kind:'molecule', formula:'C₄H₁₀', name:'正丁烷', atoms:atoms, bonds:bonds };
  })();

  /* 异丁烷 */
  (function(){
    var c2 = [0, 1.1, 0], c1 = [0, 0, 0], c3 = [-1.25, -0.55, 0], c4 = [1.25, -0.55, 0];
    var atoms = [{el:'C',pos:c1},{el:'C',pos:c2},{el:'C',pos:c3},{el:'C',pos:c4}];
    atoms = atoms.concat(methylH(c2, c1)).concat(methylH(c3, c1)).concat(methylH(c4, c1));
    atoms.push({el:'H',pos:[0,-0.35,0.9]});
    var bonds = [{a:0,b:1},{a:0,b:2},{a:0,b:3}];
    for(var k = 4; k < 13; k++) bonds.push({a: k < 7 ? 1 : (k < 10 ? 2 : 3), b:k});
    bonds.push({a:0,b:13});
    G['isobutane'] = { kind:'molecule', formula:'C₄H₁₀', name:'异丁烷', atoms:atoms, bonds:bonds };
  })();

  /* 乙醇 C2H5OH */
  (function(){
    var c1 = [-1.35, 0.15, 0], c2 = [0, 0.15, 0], o = [1.05, -0.35, 0];
    var nO = norm([o[0]-c2[0], o[1]-c2[1], o[2]-c2[2]]);
    var hO = add(o, mul(nO, 0.96));
    var atoms = [{el:'C',pos:c1},{el:'C',pos:c2},{el:'O',pos:o},{el:'H',pos:hO}];
    atoms = atoms.concat(methylH(c1, c2));
    atoms.push({el:'H',pos:[c2[0]-0.2,c2[1]+1.0,c2[2]]});
    atoms.push({el:'H',pos:[c2[0]-0.2,c2[1]-0.5,c2[2]+0.85]});
    var bonds = [{a:0,b:1},{a:1,b:2},{a:2,b:3}];
    for(var k = 4; k < 7; k++) bonds.push({a:0,b:k});
    bonds.push({a:1,b:7},{a:1,b:8});
    G['ethanol'] = { kind:'molecule', formula:'C₂H₅OH', name:'乙醇', atoms:atoms, bonds:bonds,
      sites:[{i:2,label:'—OH 官能团',color:'#ff9f43'},{i:3,label:'',color:'#ff9f43'}] };
  })();

  /* 乙酸 CH3COOH */
  (function(){
    var c1 = [-1.55, 0.1, 0], c2 = [0, 0.1, 0];
    var o2 = [0.62, -0.95, 0], o1 = [0.62, 1.15, 0];
    var atoms = [{el:'C',pos:c1},{el:'C',pos:c2},{el:'O',pos:o1},{el:'O',pos:o2},{el:'H',pos:[1.5,1.0,0]}];
    atoms = atoms.concat(methylH(c1, c2));
    var bonds = [{a:0,b:1},{a:1,b:2,order:2,piNormal:[0,0,1]},{a:1,b:3},{a:3,b:4}];
    for(var k = 5; k < 8; k++) bonds.push({a:0,b:k});
    G['acetic-acid'] = { kind:'molecule', formula:'CH₃COOH', name:'乙酸', atoms:atoms, bonds:bonds,
      sites:[{i:1,label:'—COOH 羧基',color:'#ff9f43'},{i:2,label:'',color:'#ff9f43'},{i:3,label:'',color:'#ff9f43'}] };
  })();

  /* 溴乙烷 */
  (function(){
    var c1 = [-1.2, 0, 0], c2 = [0.2, 0, 0], br = [1.75, 0, 0];
    var atoms = [{el:'C',pos:c1},{el:'C',pos:c2},{el:'Br',pos:br}];
    atoms = atoms.concat(methylH(c1, c2));
    atoms.push({el:'H',pos:[c2[0]-0.2,c2[1]+1.0,c2[2]]});
    atoms.push({el:'H',pos:[c2[0]-0.2,c2[1]-0.5,c2[2]+0.85]});
    var bonds = [{a:0,b:1},{a:1,b:2}];
    for(var k = 3; k < 6; k++) bonds.push({a:0,b:k});
    bonds.push({a:1,b:6},{a:1,b:7});
    G['bromoethane'] = { kind:'molecule', formula:'C₂H₅Br', name:'溴乙烷', atoms:atoms, bonds:bonds,
      sites:[{i:2,label:'—Br',color:'#37d94a'}] };
  })();

  /* 苯酚 C6H5OH */
  (function(){
    var atoms = [], r0 = 1.39;
    for(var i = 0; i < 6; i++){
      var ph = i * Math.PI / 3;
      atoms.push({ el:'C', pos:[Math.round(r0*Math.cos(ph)*1e4)/1e4, 0, Math.round(r0*Math.sin(ph)*1e4)/1e4] });
    }
    for(var j = 0; j < 5; j++){
      var ph2 = j * Math.PI / 3;
      atoms.push({ el:'H', pos:[Math.round(2.48*Math.cos(ph2)*1e4)/1e4, 0, Math.round(2.48*Math.sin(ph2)*1e4)/1e4] });
    }
    atoms.push({ el:'O', pos:[1.39 + 1.36, 0, 0] });
    atoms.push({ el:'H', pos:[1.39 + 2.2, 0.6, 0] });
    var bonds = [{a:0,b:1,aromatic:true},{a:1,b:2,aromatic:true},{a:2,b:3,aromatic:true},
      {a:3,b:4,aromatic:true},{a:4,b:5,aromatic:true},{a:5,b:0,aromatic:true},
      {a:0,b:7},{a:1,b:8},{a:2,b:9},{a:3,b:10},{a:4,b:11},{a:0,b:6},{a:6,b:12}];
    G['phenol'] = { kind:'molecule', formula:'C₆H₅OH', name:'苯酚', atoms:atoms, bonds:bonds,
      aromatic:{ ring:[0,1,2,3,4,5], radius:1.39, center:[0,0,0], normal:[0,1,0], text:'' },
      sites:[{i:6,label:'—OH 与苯环共轭',color:'#ff9f43'}] };
  })();

  /* 乙醛 CH3CHO */
  (function(){
    var c1 = [-1.4, 0.1, 0], c2 = [0, 0.1, 0], o = [0.75, 0.95, 0];
    var atoms = [{el:'C',pos:c1},{el:'C',pos:c2},{el:'O',pos:o},{el:'H',pos:[0.1,1.95,0]}];
    atoms = atoms.concat(methylH(c1, c2));
    var bonds = [{a:0,b:1},{a:1,b:2,order:2,piNormal:[0,0,1]},{a:1,b:3}];
    for(var k = 4; k < 7; k++) bonds.push({a:0,b:k});
    G['acetaldehyde'] = { kind:'molecule', formula:'CH₃CHO', name:'乙醛', atoms:atoms, bonds:bonds,
      sites:[{i:2,label:'—CHO 醛基',color:'#ff9f43'}] };
  })();

  /* 甲胺 CH3NH2 */
  (function(){
    var c = [0,0,0], n = [1.47, 0, 0];
    var atoms = [{el:'C',pos:c},{el:'N',pos:n}];
    atoms = atoms.concat(methylH(c, n));
    atoms.push({el:'H',pos:[n[0]+0.35,n[1]+0.85,n[2]]});
    atoms.push({el:'H',pos:[n[0]+0.35,n[1]-0.5,n[2]+0.7]});
    var bonds = [{a:0,b:1}];
    for(var k = 2; k < 5; k++) bonds.push({a:0,b:k});
    bonds.push({a:1,b:5},{a:1,b:6});
    G['methylamine'] = { kind:'molecule', formula:'CH₃NH₂', name:'甲胺', atoms:atoms, bonds:bonds,
      lonePairs:[{ center:n, dir:norm([0.3,0,1]) }] };
  })();

  /* 乙酰胺 CH3CONH2 */
  (function(){
    var c1 = [-1.6, 0, 0], c2 = [-0.2, 0, 0], o = [-0.2, 1.15, 0], n = [1.15, -0.2, 0];
    var atoms = [{el:'C',pos:c1},{el:'C',pos:c2},{el:'O',pos:o},{el:'N',pos:n},
      {el:'H',pos:[1.75,0.45,0]},{el:'H',pos:[1.55,-1.0,0.5]}];
    atoms = atoms.concat(methylH(c1, c2));
    var bonds = [{a:0,b:1},{a:1,b:2,order:2,piNormal:[0,0,1]},{a:1,b:3},{a:3,b:4},{a:3,b:5}];
    for(var k = 6; k < 9; k++) bonds.push({a:0,b:k});
    G['acetamide'] = { kind:'molecule', formula:'CH₃CONH₂', name:'乙酰胺', atoms:atoms, bonds:bonds,
      sites:[{i:3,label:'酰胺键（平面）',color:'#7aa2ff'}] };
  })();

  /* 葡萄糖（链状 / 吡喃环） */
  (function(){
    var C = [[ -2.2, 0.2, 0], [-1.1, -0.6, 0.4], [0, 0.2, 0.2], [1.0, -0.6, -0.3], [2.0, 0.2, 0.1], [3.0, -0.5, 0]];
    var atoms = C.map(function(p){ return { el:'C', pos:p }; });
    atoms.push({ el:'O', pos:[-2.9, -0.5, -0.5] });   /* 醛基 O */
    atoms.push({ el:'H', pos:[-2.6, 1.2, 0.4] });
    var bonds = [{a:0,b:1},{a:1,b:2},{a:2,b:3},{a:3,b:4},{a:4,b:5},{a:0,b:6,order:2,piNormal:[0,0,1]},{a:0,b:7}];
    function oh(i, dir){
      atoms.push({ el:'O', pos:add(C[i], mul(norm(dir), 1.4)) });
      bonds.push({ a:i, b:atoms.length - 1 });
    }
    oh(1,[0,1,0]); oh(2,[0.4,1,0]); oh(3,[0,-1,0.2]); oh(4,[0.6,1,0]); oh(5,[0.4,-1,0.2]);
    G['glucose-chain'] = { kind:'molecule', formula:'C₆H₁₂O₆', name:'葡萄糖（链状）', atoms:atoms, bonds:bonds };

    var ring = [], R = 1.6;
    for(var i2 = 0; i2 < 6; i2++){
      var a = Math.PI/6 + i2 * Math.PI/3;
      ring.push({ el: i2 === 5 ? 'O' : 'C', pos:[R*Math.cos(a), 0, R*Math.sin(a)] });
    }
    var rAtoms = ring.slice();
    var rBonds = [];
    for(var k = 0; k < 6; k++) rBonds.push({ a:k, b:(k+1)%6 });
    for(var k2 = 0; k2 < 5; k2++){
      var base = ring[k2].pos;
      var dirOut = norm([base[0], 0, base[2]]);
      rAtoms.push({ el:'O', pos: add(base, mul(dirOut, 0.9), [0, 0.55, 0]) });
      rBonds.push({ a:k2, b:rAtoms.length - 1 });
    }
    G['glucose-ring'] = { kind:'molecule', formula:'C₆H₁₂O₆', name:'葡萄糖（吡喃环）', atoms:rAtoms, bonds:rBonds,
      views:[
        { label:'链状', atoms:G['glucose-chain'].atoms, bonds:G['glucose-chain'].bonds,
          note:'链状结构中含有 —CHO 醛基，因此葡萄糖能发生银镜反应。' },
        { label:'环状', atoms:rAtoms, bonds:rBonds,
          note:'在水溶液中葡萄糖主要以吡喃环形式存在，链状与环状相互转化、达平衡。' }
      ] };
  })();

  /* 氨基酸（甘氨酸）与二肽 */
  (function(){
    var atoms = [{el:'N',pos:[-1.9,0,0]},{el:'C',pos:[-0.6,0.2,0]},{el:'C',pos:[0.8,0.2,0]},{el:'O',pos:[0.8,-0.9,0]},
      {el:'O',pos:[1.6,1.0,0]},{el:'H',pos:[2.4,0.8,0]},{el:'H',pos:[-2.4,0.6,0]},{el:'H',pos:[-2.3,-0.6,0.6]}];
    atoms = atoms.concat(methylH([-0.6,0.2,0], [0.8,0.2,0], 1.09).slice(0,2));
    var bonds = [{a:0,b:1},{a:1,b:2},{a:2,b:3,order:2,piNormal:[0,0,1]},{a:2,b:4},{a:4,b:5},{a:0,b:6},{a:0,b:7},{a:1,b:8},{a:1,b:9}];
    G['glycine'] = { kind:'molecule', formula:'H₂N—CH₂—COOH', name:'甘氨酸', atoms:atoms, bonds:bonds,
      sites:[{i:0,label:'氨基（碱性）',color:'#3b6cf0'},{i:2,label:'羧基（酸性）',color:'#ff9f43'}] };

    var atoms2 = [
      {el:'N',pos:[-3.2,0,0]},{el:'C',pos:[-2.0,0.2,0]},{el:'C',pos:[-1.0,-0.6,0]},{el:'O',pos:[-1.0,-1.7,0]},
      {el:'N',pos:[0.2,-0.3,0]},{el:'H',pos:[0.9,0.2,0]},{el:'C',pos:[0.6,-1.6,0]},{el:'C',pos:[0.2,-1.6,1.2]},
      {el:'O',pos:[0.2,-2.5,2.0]},{el:'O',pos:[-0.6,-0.9,1.6]}
    ];
    var bonds2 = [{a:0,b:1},{a:1,b:2},{a:2,b:3,order:2,piNormal:[0,0,1]},{a:2,b:4},{a:4,b:5},{a:4,b:6},{a:6,b:7},{a:7,b:8,order:2,piNormal:[1,0,0]},{a:7,b:9}];
    G['dipeptide'] = { kind:'molecule', formula:'二肽', name:'甘氨酰甘氨酸（二肽）', atoms:atoms2, bonds:bonds2,
      sites:[{i:2,label:'肽键 —CO—NH—',color:'#7aa2ff'},{i:4,label:'',color:'#7aa2ff'}] };
  })();

  /* 配合物 [Cu(NH₃)₄]²⁺、[Fe(SCN)]²⁺ */
  (function(){
    var atoms = [{ el:'Cu', pos:[0,0,0] }];
    var bonds = [];
    [[1.95,0,0],[0,1.95,0],[-1.95,0,0],[0,-1.95,0]].forEach(function(d, i){
      var n = add(d, [0, 0, i % 2 ? 0.9 : -0.9]);
      atoms.push({ el:'N', pos:n });
      atoms.push({ el:'H', pos:add(n, [0.55,0.55,0.35]) });
      atoms.push({ el:'H', pos:add(n, [-0.55,-0.35,0.6]) });
      atoms.push({ el:'H', pos:add(n, [0.2,-0.7,-0.55]) });
      bonds.push({ a:0, b:atoms.length - 3, dative:true });
      bonds.push({ a:atoms.length - 3, b:atoms.length - 2 });
      bonds.push({ a:atoms.length - 3, b:atoms.length - 1 });
    });
    G['cu-ammine'] = { kind:'molecule', formula:'[Cu(NH₃)₄]²⁺', name:'四氨合铜离子', atoms:atoms, bonds:bonds,
      sites:[{i:0,label:'中心离子 Cu²⁺（配位数 4）',color:'#e08a3c'}] };

    G['fe-thiocyanate'] = { kind:'molecule', formula:'[Fe(SCN)]²⁺', name:'硫氰合铁离子',
      atoms:[{ el:'Fe', pos:[-1.2,0,0] }, { el:'S', pos:[0.2,0,0] }, { el:'C', pos:[1.6,0,0] }, { el:'N', pos:[2.9,0,0] }],
      bonds:[{ a:0, b:1, dative:true }, { a:1, b:2 }, { a:2, b:3, order:3, piNormal:[0,1,0] }],
      sites:[{i:0,label:'中心离子 Fe³⁺（与 SCN⁻ 配位）',color:'#c96b4a'}] };
  })();

  /* 手性对：一对互为镜像的乳酸 */
  (function(){
    function lactic(mirror){
      var s = mirror ? -1 : 1;
      var c1 = [0,0,0], oh = [1.15, 0.35, 0], c2 = [-0.85, 0.95, 0], h = [-0.3, -0.95, 0];
      var atoms = [{el:'C',pos:c1},{el:'O',pos:oh},{el:'C',pos:c2},{el:'H',pos:h}];
      atoms.push({el:'O',pos:[0.45,1.35,-0.6]});
      atoms.push({el:'H',pos:[0.75,1.6,0.15]});
      atoms.push({el:'H',pos:[c2[0]*1.15,c2[1]+0.55,-0.7*s]});
      atoms.push({el:'H',pos:[c2[0]*1.15,c2[1]+0.55,0.7*s]});
      atoms.push({el:'H',pos:[c2[0]*1.15,c2[1]-0.6,0]});
      var bonds = [{a:0,b:1},{a:0,b:2},{a:0,b:3},{a:0,b:4},{a:4,b:5},{a:2,b:6},{a:2,b:7},{a:2,b:8}];
      return { atoms:atoms, bonds:bonds };
    }
    var a = lactic(false), b = lactic(true);
    G['lactic-acid'] = { kind:'molecule', formula:'C₃H₆O₃', name:'乳酸', atoms:a.atoms, bonds:a.bonds,
      views:[
        { label:'左旋体', atoms:a.atoms, bonds:a.bonds, note:'α-碳上连 4 个不同基团，是手性碳。' },
        { label:'右旋体（镜像）', atoms:b.atoms, bonds:b.bonds, note:'与左旋体互为镜像，旋转后仍不能重合。' }
      ] };
  })();

  /* 乙酸乙酯 + 水（酯化产物） */
  (function(){
    var atoms = [{el:'C',pos:[-2.4,0,0]},{el:'C',pos:[-1.2,0.3,0]},{el:'O',pos:[-0.4,1.3,0]},
      {el:'O',pos:[0.1,0.1,0]},{el:'C',pos:[1.4,-0.2,0]},{el:'C',pos:[2.6,0.4,0]}];
    atoms = atoms.concat(methylH([-2.4,0,0], [-1.2,0.3,0]));
    atoms = atoms.concat(methylH([2.6,0.4,0], [1.4,-0.2,0]));
    var bonds = [{a:0,b:1},{a:1,b:2,order:2,piNormal:[0,0,1]},{a:1,b:3},{a:3,b:4},{a:4,b:5}];
    for(var k = 6; k < 9; k++) bonds.push({a:0,b:k});
    for(var k2 = 9; k2 < 12; k2++) bonds.push({a:5,b:k2});
    G['ethyl-acetate'] = { kind:'molecule', formula:'CH₃COOCH₂CH₃', name:'乙酸乙酯', atoms:atoms, bonds:bonds };
  })();

  /* 乙酸与乙醇（酯化反应的反应物示意） */
  G['esterify'] = { kind:'molecule', formula:'CH₃COOH + C₂H₅OH', name:'乙酸 + 乙醇', atoms:[], bonds:[] };

  /* ============================================================
     晶体：晶胞（分数坐标，a = 1）
     ============================================================ */
  var CUBE = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  var FACES = [[0.5,0.5,0],[0.5,0.5,1],[0.5,0,0.5],[0.5,1,0.5],[0,0.5,0.5],[1,0.5,0.5]];
  var EDGES = [[0.5,0,0],[0.5,1,0],[0.5,0,1],[0.5,1,1],[0,0.5,0],[1,0.5,0],[0,0.5,1],[1,0.5,1],[0,0,0.5],[1,0,0.5],[0,1,0.5],[1,1,0.5]];

  G['sc-cell'] = { kind:'cell', type:'sc', name:'简单立方', cell:CUBE, bondDistance:1,
    atoms: CUBE.map(function(f){ return { el:'Po', frac:f, role:'vertex' }; }),
    radii:{ Po:0.5 } };
  G['bcc-cell'] = { kind:'cell', type:'bcc', name:'体心立方', cell:CUBE, bondDistance:SQ3/2,
    atoms: CUBE.map(function(f){ return { el:'Fe', frac:f, role:'vertex' }; }).concat([{ el:'Fe', frac:[0.5,0.5,0.5], role:'body' }]),
    radii:{ Fe:SQ3/4 } };
  G['fcc-cell'] = { kind:'cell', type:'fcc', name:'面心立方', cell:CUBE, bondDistance:SQ2/2,
    atoms: CUBE.map(function(f){ return { el:'Cu', frac:f, role:'vertex' }; }).concat(FACES.map(function(f){ return { el:'Cu', frac:f, role:'face' }; })),
    radii:{ Cu:SQ2/4 } };
  G['nacl-cell'] = { kind:'cell', type:'nacl', name:'氯化钠晶胞', cell:CUBE, bondDistance:0.5,
    atoms: CUBE.map(function(f){ return { el:'Na', frac:f, role:'vertex' }; })
      .concat(FACES.map(function(f){ return { el:'Na', frac:f, role:'face' }; }))
      .concat(EDGES.map(function(f){ return { el:'Cl', frac:f, role:'edge' }; }))
      .concat([{ el:'Cl', frac:[0.5,0.5,0.5], role:'body' }]),
    radii:{ Na:0.1802, Cl:0.3198 } };
  G['cscl-cell'] = { kind:'cell', type:'cscl', name:'氯化铯晶胞', cell:CUBE, bondDistance:SQ3/2,
    atoms: CUBE.map(function(f){ return { el:'Cl', frac:f, role:'vertex' }; }).concat([{ el:'Cs', frac:[0.5,0.5,0.5], role:'body' }]),
    radii:{ Cs:0.4156, Cl:0.4504 } };
  G['caf2-cell'] = { kind:'cell', type:'caf2', name:'氟化钙晶胞', cell:CUBE, bondDistance:SQ3/4,
    atoms: CUBE.map(function(f){ return { el:'Ca', frac:f, role:'vertex' }; })
      .concat(FACES.map(function(f){ return { el:'Ca', frac:f, role:'face' }; }))
      .concat([[0.25,0.25,0.25],[0.25,0.25,0.75],[0.25,0.75,0.25],[0.25,0.75,0.75],
               [0.75,0.25,0.25],[0.75,0.25,0.75],[0.75,0.75,0.25],[0.75,0.75,0.75]]
        .map(function(f){ return { el:'F', frac:f, role:'inside' }; })),
    radii:{ Ca:0.1858, F:0.2472 } };

  G['diamond'] = { kind:'cell', type:'diamond', name:'金刚石晶胞', cell:CUBE, bondDistance:SQ3/4,
    atoms: CUBE.map(function(f){ return { el:'C', frac:f, role:'vertex' }; })
      .concat(FACES.map(function(f){ return { el:'C', frac:f, role:'face' }; }))
      .concat([[0.25,0.25,0.25],[0.25,0.75,0.75],[0.75,0.25,0.75],[0.75,0.75,0.25]]
        .map(function(f){ return { el:'C', frac:f, role:'inside' }; })),
    radii:{ C:0.16 } };

  /* 硅晶体（与金刚石同构） */
  G['silicon'] = { kind:'cell', type:'diamond', name:'晶体硅', cell:CUBE, bondDistance:SQ3/4,
    atoms: CUBE.map(function(f){ return { el:'Si', frac:f, role:'vertex' }; })
      .concat(FACES.map(function(f){ return { el:'Si', frac:f, role:'face' }; }))
      .concat([[0.25,0.25,0.25],[0.25,0.75,0.75],[0.75,0.25,0.75],[0.75,0.75,0.25]]
        .map(function(f){ return { el:'Si', frac:f, role:'inside' }; })),
    radii:{ Si:0.22 } };

  /* 干冰：CO₂ 分子占据面心立方格点（笛卡尔坐标，世界尺度 1，晶胞棱长 3） */
  (function(){
    var a = 3, dCO = 1.16 / 5.62 * a, sites = [];
    for(var i = 0; i < 2; i++) for(var j = 0; j < 2; j++) for(var k = 0; k < 2; k++){
      sites.push([(i - 0.5) * a, (j - 0.5) * a, (k - 0.5) * a]);
    }
    FACES.forEach(function(f){ sites.push([(f[0] - 0.5) * a, (f[1] - 0.5) * a, (f[2] - 0.5) * a]); });
    var atoms = [], links = [];
    sites.forEach(function(s){
      atoms.push({ el:'C', pos:[s[0], s[1], s[2]] });
      atoms.push({ el:'O', pos:[s[0], s[1], s[2] + dCO] });
      atoms.push({ el:'O', pos:[s[0], s[1], s[2] - dCO] });
    });
    for(var x = 0; x < atoms.length; x++){
      if(atoms[x].el !== 'C') continue;
      for(var y = x + 1; y < atoms.length; y++){
        if(atoms[y].el !== 'C') continue;
        var dx = atoms[x].pos[0]-atoms[y].pos[0], dy = atoms[x].pos[1]-atoms[y].pos[1], dz = atoms[x].pos[2]-atoms[y].pos[2];
        if(Math.abs(Math.hypot(dx, dy, dz) - SQ2/2*a) < 1e-6) links.push({ a:x, b:y });
      }
    }
    G['dry-ice'] = { kind:'cell', type:'molecular', name:'干冰晶胞', cell:CUBE, worldScale:1,
      atoms:atoms, radii:{ C:0.42, O:0.50 }, bondDistance:dCO, interactions:links };
  })();

  /* 冰：四面体氢键局部结构 */
  (function(){
    var OO = 2.76, OH = 0.96;
    var dirs = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(function(d){ return norm(d); });
    var atoms = [{ el:'O', pos:[0,0,0] }];
    var b = norm(add(dirs[0], dirs[1]));
    var axis = norm(cross(dirs[0], dirs[1]));
    var half = 104.5 / 2 * Math.PI / 180;
    function rot(v, ax, ang){
      var c = Math.cos(ang), s = Math.sin(ang), k = cross(ax, v), d = ax[0]*v[0]+ax[1]*v[1]+ax[2]*v[2];
      return [ v[0]*c + k[0]*s + ax[0]*d*(1-c), v[1]*c + k[1]*s + ax[1]*d*(1-c), v[2]*c + k[2]*s + ax[2]*d*(1-c) ];
    }
    atoms.push({ el:'H', pos:mul(rot(b, axis, half), OH) });
    atoms.push({ el:'H', pos:mul(rot(b, axis, -half), OH) });
    var links = [];
    dirs.forEach(function(d){
      var op = mul(d, OO);
      atoms.push({ el:'O', pos:op });
      var t = norm(cross(d, [0,0,1]));
      atoms.push({ el:'H', pos:add(op, mul(t, OH)) });
      atoms.push({ el:'H', pos:add(op, mul(t, -OH)) });
      links.push({ a:0, b:atoms.length - 3 });
    });
    G['ice'] = { kind:'finite', name:'冰（氢键四面体）', lattice:null, worldScale:1,
      atoms:atoms, radii:{ O:0.62, H:0.30 }, bondDistance:OH*1.02, interactions:links };
  })();

  /* SiO₂：Si 8 / O 16 的共价网络 */
  (function(){
    var a = 3;
    function toWorld(f){ return [ (f[0]-0.5)*a, (f[1]-0.5)*a, (f[2]-0.5)*a ]; }
    var siFrac = [[0,0,0],[0.5,0.5,0],[0.5,0,0.5],[0,0.5,0.5],
      [0.25,0.25,0.25],[0.25,0.75,0.75],[0.75,0.25,0.75],[0.75,0.75,0.25]];
    var atoms = siFrac.map(function(f){ return { el:'Si', pos:toWorld(f) }; });
    var signs = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
    var oSet = {}, oCount = 0;
    siFrac.forEach(function(p, idx){
      var inner = idx >= 4;
      signs.forEach(function(d){
        var s = inner ? -1 : 1;
        var o = [ ((p[0]+s*d[0]/8)%1+1)%1, ((p[1]+s*d[1]/8)%1+1)%1, ((p[2]+s*d[2]/8)%1+1)%1 ];
        var key = o.map(function(x){ return Math.round(x*1000); }).join('|');
        if(oSet[key]) return;
        oSet[key] = 1; oCount++;
        atoms.push({ el:'O', pos:toWorld(o) });
      });
    });
    G['sio2'] = { kind:'cell', type:'silica', name:'二氧化硅晶胞', cell:CUBE, worldScale:a,
      atoms:atoms, radii:{ Si:0.22, O:0.16 }, bondDistance:SQ3/8 };
  })();

  /* 合金：置换固溶体（Cu 晶格掺 Zn）与间隙固溶体（C 填入 Fe 间隙） */
  G['alloy-substitutional'] = { kind:'cell', type:'fcc-alloy', name:'置换固溶体（黄铜）', cell:CUBE, bondDistance:SQ2/2,
    atoms: CUBE.map(function(f){ return { el:'Cu', frac:f, role:'vertex' }; })
      .concat(FACES.map(function(f, i){ return { el: i % 2 ? 'Zn' : 'Cu', frac:f, role:'face' }; })),
    radii:{ Cu:SQ2/4*0.92, Zn:SQ2/4*0.96 } };

  G['alloy-interstitial'] = { kind:'cell', type:'bcc-alloy', name:'间隙固溶体（钢）', cell:CUBE, bondDistance:SQ3/2,
    atoms: CUBE.map(function(f){ return { el:'Fe', frac:f, role:'vertex' }; })
      .concat([{ el:'Fe', frac:[0.5,0.5,0.5], role:'body' }])
      .concat([{ el:'C', frac:[0.5,0.25,0.25], role:'inside' }, { el:'C', frac:[0.5,0.75,0.75], role:'inside' }]),
    radii:{ Fe:SQ3/4*0.96, C:0.12 } };

  /* 硅酸盐层状结构（云母/高岭土简化）：硅氧四面体连成层，层间靠离子键 */
  (function(){
    var atoms = [], bonds = [], links = [];
    var a = 3;
    for(var ix = 0; ix < 3; ix++){
      for(var iz = 0; iz < 2; iz++){
        var cx = (ix - 1) * a, cz = (iz - 0.5) * a;
        atoms.push({ el:'Si', pos:[cx, 0, cz] });
        var si = atoms.length - 1;
        [[0,1.2,0],[1.1,-0.6,0],[-1.1,-0.6,0],[0,0.2,1.3]].forEach(function(d){
          atoms.push({ el:'O', pos:[cx + d[0], d[1], cz + d[2]] });
          bonds.push({ a:si, b:atoms.length - 1 });
        });
        if(ix < 2) links.push({ a:si, b:si + 5 });
      }
    }
    G['silicate-layer'] = { kind:'finite', name:'硅酸盐层状结构（简化）', lattice:null, worldScale:1,
      atoms:atoms, bonds:bonds, radii:{ Si:0.30, O:0.22 }, interactions:links };
  })();

  /* ============================================================
     函数型几何（R4/R5 用，只有参数）
     ============================================================ */
  G['energy-curve'] = { kind:'func', name:'焓变能量图',
    reactant:{ formula:'2H₂(g) + O₂(g)', energy:0 },
    product:{ formula:'2H₂O(l)', energy:-571.6 }, ea:180, reverseEa:751.6 };
  G['collision'] = { kind:'func', name:'碰撞模型', Ea:50, catalystDelta:8 };
  G['equilibrium'] = { kind:'func', name:'动态平衡',
    equation:'N₂O₄(g) ⇌ 2NO₂(g)', deltaH:57.2, K298:0.15, k0:0.05, EaF:100, EaR:42.8,
    initial:{ N2O4:0.10, NO2:0.00 } };
  G['galvanic'] = { kind:'func', name:'原电池' };
  G['electrolysis'] = { kind:'func', name:'电解池' };


  /* ============================================================
     补充几何（P2 复用）
     ============================================================ */
  /* NaCl 在水中解离：Na⁺、Cl⁻ 与 4 个水分子 */
  (function(){
    var atoms = [
      { el:'Na', pos:[-2.2, 0, 0] },
      { el:'Cl', pos:[2.4, 0, 0] }
    ];
    var bonds = [];
    var waters = [[-1.1, 1.5, 0.4, 0], [1.2, 1.4, -0.5, 1], [-1.0, -1.4, -0.4, 2], [1.3, -1.3, 0.6, 3]];
    waters.forEach(function(w){
      var c = [w[0], w[1], w[2]];
      atoms.push({ el:'O', pos:c });
      atoms.push({ el:'H', pos:[c[0]+0.6, c[1]+0.6, c[2]+0.2] });
      atoms.push({ el:'H', pos:[c[0]-0.6, c[1]+0.55, c[2]-0.2] });
    });
    G['nacl-hydration'] = { kind:'molecule', formula:'NaCl + H₂O', name:'NaCl 在水中解离',
      atoms:atoms, bonds:bonds,
      sites:[{i:0,label:'Na⁺（水合）',color:'#a35bf0'},{i:1,label:'Cl⁻（水合）',color:'#37d94a'}] };
  })();

  /* 聚乙烯链节（加聚产物片段） */
  (function(){
    var atoms = [], bonds = [];
    for(var i = 0; i < 4; i++){
      var x = -2.1 + i * 1.4;
      atoms.push({ el:'C', pos:[x, 0.35 * (i % 2), 0] });
    }
    for(var k = 0; k < 3; k++) bonds.push({ a:k, b:k+1 });
    for(var j = 0; j < 4; j++){
      atoms.push({ el:'H', pos:[atoms[j].pos[0]-0.2, atoms[j].pos[1]+1.0, 0] });
      atoms.push({ el:'H', pos:[atoms[j].pos[0]-0.2, atoms[j].pos[1]-0.5, 0.85] });
      bonds.push({ a:j, b:atoms.length - 2 });
      bonds.push({ a:j, b:atoms.length - 1 });
    }
    G['polyethylene'] = { kind:'molecule', formula:'[—CH₂—CH₂—]ₙ', name:'聚乙烯链段', atoms:atoms, bonds:bonds };
  })();

  /* 甘油 + 高级脂肪酸（油脂示意） */
  (function(){
    var atoms = [{el:'C',pos:[-1.1,0.6,0]},{el:'C',pos:[0,0.9,0]},{el:'C',pos:[1.1,0.5,0]}];
    var bonds = [{a:0,b:1},{a:1,b:2}];
    [[-2.1,0.1,0],[1.0,-0.5,0.8],[1.9,1.2,-0.5]].forEach(function(p, i){
      atoms.push({ el:'O', pos:p });
      bonds.push({ a:[0,1,2][i], b:atoms.length - 1 });
    });
    G['glycerol'] = { kind:'molecule', formula:'C₃H₈O₃', name:'甘油', atoms:atoms, bonds:bonds,
      sites:[{i:3,label:'—OH',color:'#ff9f43'},{i:4,label:'—OH',color:'#ff9f43'},{i:5,label:'—OH',color:'#ff9f43'}] };
  })();

  /* 蔗糖（二糖连接：两个环 + 糖苷键） */
  (function(){
    var atoms = [], bonds = [];
    [[-1.5, 0, 0], [1.5, 0, 0]].forEach(function(c, ci){
      var base = atoms.length;
      for(var i = 0; i < 6; i++){
        var a = Math.PI/6 + i * Math.PI/3;
        atoms.push({ el: i === 5 ? 'O' : 'C', pos:[c[0] + 1.3*Math.cos(a), 0.2*ci, c[2] + 1.3*Math.sin(a)] });
      }
      for(var k = 0; k < 6; k++) bonds.push({ a:base + k, b:base + (k+1)%6 });
      for(var k2 = 0; k2 < 5; k2++){
        var p = atoms[base + k2].pos;
        atoms.push({ el:'O', pos:[p[0]*1.25, p[1] + 0.7, p[2]*1.25] });
        bonds.push({ a:base + k2, b:atoms.length - 1 });
      }
    });
    atoms.push({ el:'O', pos:[0, -0.9, 0] });
    bonds.push({ a:0, b:atoms.length - 1 }, { a:12, b:atoms.length - 1 });
    G['sucrose'] = { kind:'molecule', formula:'C₁₂H₂₂O₁₁', name:'蔗糖', atoms:atoms, bonds:bonds,
      sites:[{i:atoms.length - 1,label:'糖苷键',color:'#7aa2ff'}] };
  })();

  /* 多肽链（简化：三个氨基酸残基 + 两个肽键） */
  (function(){
    var atoms = [], bonds = [];
    var xs = [-2.6, -0.9, 0.9, 2.6];
    xs.forEach(function(x, i){
      atoms.push({ el:'N', pos:[x, 0.8, 0] });
      atoms.push({ el:'C', pos:[x + 0.35, -0.3, 0] });
      atoms.push({ el:'C', pos:[x + 0.35, -1.6, 0] });
      atoms.push({ el:'O', pos:[x + 0.35, -2.4, 0.6] });
      bonds.push({ a:atoms.length - 4, b:atoms.length - 3 });
      bonds.push({ a:atoms.length - 3, b:atoms.length - 2 });
      bonds.push({ a:atoms.length - 2, b:atoms.length - 1 });
      if(i > 0){
        bonds.push({ a:atoms.length - 6, b:atoms.length - 4 });   /* 肽键 */
      }
    });
    G['polypeptide'] = { kind:'molecule', formula:'—CO—NH—', name:'多肽链（片段）', atoms:atoms, bonds:bonds };
  })();

  /* DNA 双螺旋（简化：两条糖-磷酸骨架 + 4 对碱基） */
  (function(){
    var atoms = [], bonds = [];
    var turns = 3, per = 8;
    for(var i = 0; i <= turns * per; i++){
      var t = i / per * Math.PI * 2;
      var y = i * 0.32 - 3.6;
      atoms.push({ el:'P', pos:[1.55*Math.cos(t), y, 1.55*Math.sin(t)] });
      bonds.push({ a:i, b:i + 1 });
      if(i % per === 0){
        atoms.push({ el:'C', pos:[1.05*Math.cos(t), y, 1.05*Math.sin(t)] });
        bonds.push({ a:atoms.length - 1, b:i });
      }
    }
    var n = atoms.length;
    for(var j = 0; j <= turns * per; j++){
      var t2 = j / per * Math.PI * 2 + Math.PI;
      var y2 = j * 0.32 - 3.6;
      atoms.push({ el:'P', pos:[1.55*Math.cos(t2), y2, 1.55*Math.sin(t2)] });
      bonds.push({ a:n + j, b:n + j + 1 });
    }
    G['dna'] = { kind:'molecule', formula:'DNA', name:'DNA 双螺旋（简化）', atoms:atoms, bonds:bonds };
  })();

  /* 线型 / 支链 / 网状 高分子对比 */
  (function(){
    var atoms = [], bonds = [];
    for(var i = 0; i < 7; i++){ atoms.push({ el:'C', pos:[-3 + i, 0, 0] }); }
    for(var k = 0; k < 6; k++) bonds.push({ a:k, b:k+1 });
    G['polymer-linear'] = { kind:'molecule', formula:'线型', name:'线型高分子', atoms:atoms, bonds:bonds };

    var a2 = [], b2 = [];
    for(var i2 = 0; i2 < 7; i2++){ a2.push({ el:'C', pos:[-3 + i2, 0, 0] }); }
    for(var k2 = 0; k2 < 6; k2++) b2.push({ a:k2, b:k2+1 });
    [[1, 1.1], [3, -1.1], [5, 1.1]].forEach(function(s){
      a2.push({ el:'C', pos:[-3 + s[0], s[1], 0] });
      b2.push({ a:s[0], b:a2.length - 1 });
    });
    G['polymer-branched'] = { kind:'molecule', formula:'支链', name:'支链高分子', atoms:a2, bonds:b2 };

    var a3 = [], b3 = [];
    for(var i3 = 0; i3 < 5; i3++) a3.push({ el:'C', pos:[-2 + i3, 0, 0] });
    for(var k3 = 0; k3 < 4; k3++) b3.push({ a:k3, b:k3+1 });
    for(var i4 = 0; i4 < 5; i4++) a3.push({ el:'C', pos:[-2 + i4, 1.8, 0] });
    for(var k4 = 0; k4 < 4; k4++) b3.push({ a:5 + k4, b:6 + k4 });
    b3.push({ a:1, b:5 }, { a:3, b:7 });
    G['polymer-network'] = { kind:'molecule', formula:'网状', name:'网状高分子（体型）', atoms:a3, bonds:b3 };
  })();


  /* ============================================================
     轮次六 · 长链反应库所需单体/链节片段（几何库唯一来源）
     ============================================================ */
  (function(){
    function A(el, x, y, z){ return { el:el, pos:[x, y, z || 0] }; }

    /* 丙烯 CH₂=CH-CH₃ */
    (function(){
      var a = [A('C',-1.3,0), A('C',0.05,0), A('C',1.4,0),
               A('H',-1.9,0.95), A('H',-1.9,-0.95), A('H',0.05,1.0)];
      methylH([1.4,0,0],[0.05,0,0]).forEach(function(h){ a.push(h); });
      var b = [{a:0,b:1,order:2,piNormal:[0,0,1]},{a:1,b:2},
               {a:0,b:3},{a:0,b:4},{a:1,b:5},{a:2,b:6},{a:2,b:7},{a:2,b:8}];
      G['propene'] = { kind:'molecule', formula:'C₃H₆', name:'丙烯', atoms:a, bonds:b };
    })();

    /* 己二酸 HOOC-(CH₂)₄-COOH */
    G['adipic-acid'] = { kind:'molecule', formula:'C₆H₁₀O₄', name:'己二酸',
      atoms:[A('C',-3.2,0.35), A('O',-3.2,1.55), A('O',-4.3,-0.25), A('H',-5.05,0.25),
             A('C',-1.9,0), A('C',-0.6,-0.3), A('C',0.7,0.25), A('C',2.0,-0.15),
             A('C',3.3,0.3), A('O',3.3,1.5), A('O',4.4,-0.25), A('H',5.15,0.25)],
      bonds:[{a:0,b:1,order:2},{a:0,b:2},{a:2,b:3},{a:0,b:4},{a:4,b:5},{a:5,b:6},
             {a:6,b:7},{a:7,b:8},{a:8,b:9,order:2},{a:8,b:10},{a:10,b:11}] };

    /* 己二胺 H₂N-(CH₂)₆-NH₂ */
    G['hexamethylenediamine'] = { kind:'molecule', formula:'C₆H₁₆N₂', name:'己二胺',
      atoms:[A('N',-3.6,0), A('H',-4.15,0.85), A('H',-4.2,-0.8),
             A('C',-2.35,0), A('C',-1.15,0.25), A('C',0.05,-0.2),
             A('C',1.25,0.15), A('C',2.45,-0.15), A('C',3.65,0.2),
             A('N',4.8,0), A('H',5.35,0.85), A('H',5.4,-0.8)],
      bonds:[{a:0,b:1},{a:0,b:2},{a:0,b:3},{a:3,b:4},{a:4,b:5},{a:5,b:6},
             {a:6,b:7},{a:7,b:8},{a:8,b:9},{a:9,b:10},{a:9,b:11}] };

    /* 对苯二甲酸 HOOC-C₆H₄-COOH */
    (function(){
      var a = [], b = [];
      var ring = [[1.25,0],[0.625,1.0825],[-0.625,1.0825],[-1.25,0],[-0.625,-1.0825],[0.625,-1.0825]];
      ring.forEach(function(p){ a.push(A('C', p[0], p[1])); });
      for(var i=0;i<6;i++) b.push({a:i,b:(i+1)%6,aromatic:true,order:(i%2===0?2:1)});
      a.push(A('C',2.65,0)); a.push(A('O',2.65,1.15)); a.push(A('O',3.75,0)); a.push(A('H',4.45,0.55));
      a.push(A('C',-2.65,0)); a.push(A('O',-2.65,1.15)); a.push(A('O',-3.75,0)); a.push(A('H',-4.45,0.55));
      b.push({a:0,b:6},{a:6,b:7,order:2},{a:6,b:8},{a:8,b:9});
      b.push({a:3,b:10},{a:10,b:11,order:2},{a:10,b:12},{a:12,b:13});
      G['terephthalic-acid'] = { kind:'molecule', formula:'C₈H₆O₄', name:'对苯二甲酸', atoms:a, bonds:b };
    })();

    /* 乙二醇 HO-CH₂-CH₂-OH */
    G['ethylene-glycol'] = { kind:'molecule', formula:'C₂H₆O₂', name:'乙二醇',
      atoms:[A('O',-2.3,0), A('H',-2.75,0.75), A('C',-1.1,0), A('C',0.25,0.2),
             A('O',1.45,-0.2), A('H',1.9,0.55)],
      bonds:[{a:0,b:1},{a:0,b:2},{a:2,b:3},{a:3,b:4},{a:4,b:5}] };

    /* 己内酰胺（七元环） */
    (function(){
      var a = [], b = [];
      for(var i=0;i<7;i++){
        var ang = -Math.PI/2 + i * 2*Math.PI/7;
        a.push(A(i===0 ? 'N' : 'C', 1.55*Math.cos(ang), 1.55*Math.sin(ang)));
      }
      for(var k=0;k<7;k++) b.push({a:k,b:(k+1)%7});
      var c6 = a[6].pos;
      a.push(A('O', c6[0] + c6[0]*0.62, c6[1] + c6[1]*0.62));
      var n0 = a[0].pos;
      a.push(A('H', n0[0], n0[1] - 0.85));
      b.push({a:6,b:7,order:2},{a:0,b:8});
      G['caprolactam'] = { kind:'molecule', formula:'C₆H₁₁NO', name:'己内酰胺（环状）', atoms:a, bonds:b };
    })();

    /* 己二异氰酸酯 O=C=N-(CH₂)₆-N=C=O */
    G['hexamethylene-diisocyanate'] = { kind:'molecule', formula:'C₈H₁₂N₂O₂', name:'己二异氰酸酯',
      atoms:[A('O',-4.5,0.9), A('C',-3.85,0), A('N',-2.85,0), A('C',-1.7,0.15),
             A('C',-0.5,-0.2), A('C',0.7,0.15), A('C',1.9,-0.2), A('C',3.1,0.1),
             A('C',4.3,0), A('N',5.45,0), A('C',6.45,0), A('O',7.1,0.9)],
      bonds:[{a:0,b:1,order:2},{a:1,b:2,order:2},{a:2,b:3},{a:3,b:4},{a:4,b:5},
             {a:5,b:6},{a:6,b:7},{a:7,b:8},{a:8,b:9},{a:9,b:10,order:2},{a:10,b:11,order:2}] };

    /* 1,4-丁二醇 HO-(CH₂)₄-OH */
    G['butanediol'] = { kind:'molecule', formula:'C₄H₁₀O₂', name:'1,4-丁二醇',
      atoms:[A('O',-2.5,0), A('H',-2.95,0.7), A('C',-1.25,0), A('C',0.1,0.2),
             A('C',1.4,-0.15), A('C',2.6,0.1), A('O',3.8,-0.1), A('H',4.25,0.6)],
      bonds:[{a:0,b:1},{a:0,b:2},{a:2,b:3},{a:3,b:4},{a:4,b:5},{a:5,b:6},{a:6,b:7}] };

    /* ---------- 链节片段（产物） ---------- */

    /* 乙丙橡胶链节 [-CH₂-CH₂-CH₂-CH(CH₃)-] */
    G['epdm-chain'] = { kind:'molecule', formula:'[-CH₂-CH₂-CH₂-CH(CH₃)-]ₙ', name:'乙丙橡胶链节（示意）',
      atoms:[A('C',0,0.2), A('C',0.75,-0.1), A('C',1.5,0.2), A('C',2.25,-0.1), A('C',2.9,0.65)],
      bonds:[{a:0,b:1},{a:1,b:2},{a:2,b:3},{a:3,b:4}] };

    /* 尼龙-6,6 链节 [-CO-(CH₂)₄-CO-NH-(CH₂)₆-NH-] */
    G['nylon66-chain'] = { kind:'molecule', formula:'[-CO-(CH₂)₄-CO-NH-(CH₂)₆-NH-]ₙ', name:'尼龙-6,6 链节',
      atoms:[A('C',0,0.2), A('O',0,1.1), A('C',0.65,-0.05), A('C',1.3,0.2), A('C',1.95,-0.1),
             A('C',2.6,0.2), A('C',3.25,-0.05), A('O',3.25,0.85), A('N',3.9,0.15),
             A('C',4.55,-0.05), A('C',5.2,0.2), A('C',5.85,-0.1), A('C',6.5,0.2),
             A('C',7.15,-0.05), A('C',7.8,0.2), A('N',8.45,-0.1)],
      bonds:[{a:0,b:1,order:2},{a:0,b:2},{a:2,b:3},{a:3,b:4},{a:4,b:5},{a:5,b:6},
             {a:6,b:7,order:2},{a:6,b:8},{a:8,b:9},{a:9,b:10},{a:10,b:11},{a:11,b:12},
             {a:12,b:13},{a:13,b:14},{a:14,b:15}] };

    /* PET 链节 [-CO-C₆H₄-CO-O-CH₂-CH₂-O-] */
    G['pet-chain'] = { kind:'molecule', formula:'[-CO-C₆H₄-CO-O-CH₂-CH₂-O-]ₙ', name:'PET 链节',
      atoms:[A('C',-0.45,0.2), A('O',-0.45,1.2), A('C',0.8,0), A('C',1.3,0.866),
             A('C',2.3,0.866), A('C',2.8,0), A('C',2.3,-0.866), A('C',1.3,-0.866),
             A('C',3.7,0.2), A('O',3.7,1.2), A('O',4.9,0.1), A('C',5.9,0.3),
             A('C',7.0,0), A('O',8.0,0.25)],
      bonds:[{a:0,b:1,order:2},{a:0,b:2},
             {a:2,b:3,aromatic:true,order:2},{a:3,b:4,aromatic:true},{a:4,b:5,aromatic:true,order:2},
             {a:5,b:6,aromatic:true},{a:6,b:7,aromatic:true,order:2},{a:7,b:2,aromatic:true},
             {a:5,b:8},{a:8,b:9,order:2},{a:8,b:10},
             {a:10,b:11},{a:11,b:12},{a:12,b:13}] };

    /* 尼龙-6 链节 [-NH-(CH₂)₅-CO-] */
    G['nylon6-chain'] = { kind:'molecule', formula:'[-NH-(CH₂)₅-CO-]ₙ', name:'尼龙-6 链节',
      atoms:[A('N',0,0.1), A('C',0.65,0.2), A('C',1.3,-0.05), A('C',1.95,0.2),
             A('C',2.6,-0.05), A('C',3.25,0.2), A('C',3.9,-0.05), A('O',3.9,0.95), A('H',0,0.95)],
      bonds:[{a:0,b:8},{a:0,b:1},{a:1,b:2},{a:2,b:3},{a:3,b:4},{a:4,b:5},{a:5,b:6},{a:6,b:7,order:2}] };

    /* 聚氨酯链节 [-CO-NH-(CH₂)₆-NH-CO-O-(CH₂)₄-O-] */
    G['polyurethane-chain'] = { kind:'molecule', formula:'[-CO-NH-(CH₂)₆-NH-CO-O-(CH₂)₄-O-]ₙ', name:'聚氨酯链节',
      atoms:[A('C',0,0.2), A('O',0,1.15), A('N',0.7,0.1),
             A('C',1.35,0.2), A('C',2.0,-0.05), A('C',2.65,0.2), A('C',3.3,-0.05),
             A('C',3.95,0.2), A('C',4.6,-0.05), A('N',5.3,0.05),
             A('C',6.0,0.2), A('O',6.0,1.15), A('O',7.2,0.05),
             A('C',7.8,0.2), A('C',8.45,-0.05), A('C',9.1,0.2), A('C',9.75,-0.05), A('O',10.7,0.1)],
      bonds:[{a:0,b:1,order:2},{a:0,b:2},{a:2,b:3},{a:3,b:4},{a:4,b:5},{a:5,b:6},
             {a:6,b:7},{a:7,b:8},{a:8,b:9},{a:9,b:10},{a:10,b:11,order:2},{a:10,b:12},
             {a:12,b:13},{a:13,b:14},{a:14,b:15},{a:15,b:16},{a:16,b:17}] };
  })();

    /* 自动补氢：保证单体/链节片段的价键完整（链节端点的开放键用 openEnds 标记） */
    (function(){
      function bsum(b){ return b.aromatic ? 1.5 : (b.order || 1); }
      function autoH(id, open){
        var g = G[id]; if(!g || !g.atoms) return;
        var n0 = g.atoms.length;
        var sum = [], nbr = [];
        for(var i=0;i<n0;i++){ sum[i]=0; nbr[i]=[]; }
        g.bonds = g.bonds || [];
        g.bonds.forEach(function(b){
          var o = bsum(b);
          sum[b.a] += o; sum[b.b] += o;
          nbr[b.a].push(b.b); nbr[b.b].push(b.a);
        });
        var openMap = {}; (open || []).forEach(function(i){ openMap[i] = 1; });
        var additions = [];
        for(var i=0;i<n0;i++){
          var a = g.atoms[i];
          var val = a.el === 'C' ? 4 : a.el === 'N' ? 3 : a.el === 'O' ? 2 : 0;
          if(!val) continue;
          var miss = Math.round(val - sum[i] - (openMap[i] || 0));
          if(miss <= 0) continue;
          var dx=0, dy=0, dz=0;
          nbr[i].forEach(function(j){
            var p = g.atoms[j].pos;
            var vx = p[0] - a.pos[0], vy = p[1] - a.pos[1], vz = p[2] - a.pos[2];
            var l = Math.hypot(vx, vy, vz) || 1;
            dx += vx / l; dy += vy / l; dz += vz / l;
          });
          var dl = Math.hypot(dx, dy, dz);
          if(dl < 0.15){ dx = 0; dy = 1; dz = 0; } else { dx = -dx / dl; dy = -dy / dl; dz = -dz / dl; }
          var refX = 0, refY = 1, refZ = 0;
          if(Math.abs(dy) > 0.85){ refX = 1; refY = 0; refZ = 0; }
          var p1x = dy * refZ - dz * refY, p1y = dz * refX - dx * refZ, p1z = dx * refY - dy * refX;
          var p1l = Math.hypot(p1x, p1y, p1z) || 1;
          p1x /= p1l; p1y /= p1l; p1z /= p1l;
          var p2x = dy * p1z - dz * p1y, p2y = dz * p1x - dx * p1z, p2z = dx * p1y - dy * p1x;
          var dirs = [];
          if(miss === 1) dirs.push([dx, dy, dz]);
          else if(miss === 2){
            dirs.push([dx*0.58 + p1x*0.81, dy*0.58 + p1y*0.81, dz*0.58 + p1z*0.81]);
            dirs.push([dx*0.58 - p1x*0.81, dy*0.58 - p1y*0.81, dz*0.58 - p1z*0.81]);
          } else {
            dirs.push([dx*0.34 + p1x*0.94, dy*0.34 + p1y*0.94, dz*0.34 + p1z*0.94]);
            dirs.push([dx*0.34 - p1x*0.47 + p2x*0.81, dy*0.34 - p1y*0.47 + p2y*0.81, dz*0.34 - p1z*0.47 + p2z*0.81]);
            dirs.push([dx*0.34 - p1x*0.47 - p2x*0.81, dy*0.34 - p1y*0.47 - p2y*0.81, dz*0.34 - p1z*0.47 - p2z*0.81]);
          }
          dirs.forEach(function(d){
            var l = Math.hypot(d[0], d[1], d[2]) || 1;
            additions.push({ from:i, pos:[a.pos[0] + d[0]/l*1.09, a.pos[1] + d[1]/l*1.09, a.pos[2] + d[2]/l*1.09] });
          });
        }
        additions.forEach(function(ad){
          var hi = g.atoms.length;
          g.atoms.push({ el:'H', pos:ad.pos });
          g.bonds.push({ a:ad.from, b:hi });
        });
      }
      autoH('propene', []);
      autoH('adipic-acid', []);
      autoH('hexamethylenediamine', []);
      autoH('terephthalic-acid', []);
      autoH('ethylene-glycol', []);
      autoH('caprolactam', []);
      autoH('hexamethylene-diisocyanate', []);
      autoH('butanediol', []);
      autoH('epdm-chain', [0, 3]);
      autoH('nylon66-chain', [0, 15]);
      autoH('pet-chain', [0, 13]);
      autoH('nylon6-chain', [0, 6]);
      autoH('polyurethane-chain', [0, 17]);
      autoH('polyethylene', [0, 3]);
      G['polyethylene'].openEnds = [0, 3];
      G['epdm-chain'].openEnds = [0, 3];
      G['nylon66-chain'].openEnds = [0, 15];
      G['pet-chain'].openEnds = [0, 13];
      G['nylon6-chain'].openEnds = [0, 6];
      G['polyurethane-chain'].openEnds = [0, 17];
    })();



  /* 供其它配置引用的小工具 */
  G._util = { norm:norm, mul:mul, add:add, cross:cross, methylH:methylH, tetra:tetra,
    CUBE:CUBE, FACES:FACES, EDGES:EDGES, SQ2:SQ2, SQ3:SQ3 };
})();