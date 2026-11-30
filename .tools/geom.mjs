
const R = (v) => Math.round(v * 10000) / 10000;
const ang = (a,b) => {
  const d = a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const la = Math.hypot(...a), lb = Math.hypot(...b);
  return Math.acos(d/(la*lb))*180/Math.PI;
};
const out = {};
// 甲烷：正四面体
{
  const d = 1.09/Math.sqrt(3);
  out.CH4 = {
    atoms:[['C',[0,0,0],'C'],['H',[d,d,d]],['H',[d,-d,-d]],['H',[-d,d,-d]],['H',[-d,-d,d]]].map(([el,p,sym])=>({el,pos:p.map(R)})),
    angles: [ang([d,d,d],[d,-d,-d])]
  };
}
// 乙烷：交错式
{
  const cc=0.77, ch=1.09;
  const atoms=[{el:'C',pos:[-cc,0,0]},{el:'C',pos:[cc,0,0]}];
  const th=Math.acos(-1/3);
  const s=Math.sin(th), c=Math.cos(th);
  // 对 C1（轴 +x），三个 H 的方向 = c*u + s*(cos φ e1 + sin φ e2)
  for(let i=0;i<3;i++){
    const ph=i*2*Math.PI/3;
    atoms.push({el:'H',pos:[R(-cc + ch*(c)), R(ch*s*Math.cos(ph)), R(ch*s*Math.sin(ph))]});
  }
  for(let i=0;i<3;i++){
    const ph=i*2*Math.PI/3 + Math.PI/3;
    atoms.push({el:'H',pos:[R(cc - ch*c), R(ch*s*Math.cos(ph)), R(ch*s*Math.sin(ph))]});
  }
  out.C2H6 = { atoms, angles:[ang([atoms[2].pos[0]-atoms[0].pos[0],atoms[2].pos[1]-atoms[0].pos[1],atoms[2].pos[2]-atoms[0].pos[2]],[atoms[1].pos[0]-atoms[0].pos[0],atoms[1].pos[1]-atoms[0].pos[1],atoms[1].pos[2]-atoms[0].pos[2]])] };
}
// 乙烯：平面，120°
{
  const cc=0.67, ch=1.08, a=Math.PI/3;
  const atoms=[{el:'C',pos:[-cc,0,0]},{el:'C',pos:[cc,0,0]}];
  atoms.push({el:'H',pos:[R(-cc-ch*Math.cos(a)),R(ch*Math.sin(a)),0]});
  atoms.push({el:'H',pos:[R(-cc-ch*Math.cos(a)),R(-ch*Math.sin(a)),0]});
  atoms.push({el:'H',pos:[R(cc+ch*Math.cos(a)),R(ch*Math.sin(a)),0]});
  atoms.push({el:'H',pos:[R(cc+ch*Math.cos(a)),R(-ch*Math.sin(a)),0]});
  const v=(i,j)=>[atoms[i].pos[0]-atoms[j].pos[0],atoms[i].pos[1]-atoms[j].pos[1],atoms[i].pos[2]-atoms[j].pos[2]];
  out.C2H4={atoms, angles:[ang(v(0,1),v(2,0)), ang(v(1,0),v(4,1))]};
}
// 乙炔：直线
{
  const cc=0.60, ch=1.06;
  out.C2H2={atoms:[{el:'C',pos:[-cc,0,0]},{el:'C',pos:[cc,0,0]},{el:'H',pos:[-cc-ch,0,0]},{el:'H',pos:[cc+ch,0,0]}], angles:[180]};
}
// 苯：正六边形（xz 平面，法向 +y）
{
  const rc=1.39, rh=2.48;
  const atoms=[];
  for(let i=0;i<6;i++){ const ph=i*Math.PI/3; atoms.push({el:'C',pos:[R(rc*Math.cos(ph)),0,R(rc*Math.sin(ph))]}); }
  for(let i=0;i<6;i++){ const ph=i*Math.PI/3; atoms.push({el:'H',pos:[R(rh*Math.cos(ph)),0,R(rh*Math.sin(ph))]}); }
  const v=(i,j)=>[atoms[i].pos[0]-atoms[j].pos[0],atoms[i].pos[1]-atoms[j].pos[1],atoms[i].pos[2]-atoms[j].pos[2]];
  out.C6H6={atoms, angles:[ang(v(1,0),v(5,0))]};
}
// 水 104.5°
{
  const b=0.96, h=104.5/2*Math.PI/180;
  const dirs=[[Math.sin(h),-Math.cos(h),0],[-Math.sin(h),-Math.cos(h),0]];
  const atoms=[{el:'O',pos:[0,0,0]}].concat(dirs.map(d=>({el:'H',pos:d.map(x=>R(x*b))})));
  out.H2O={atoms, angles:[ang(dirs[0],dirs[1])]};
}
// 氨 107°
{
  const b=1.01, half=107/2*Math.PI/180;
  // 设 H 与 -y 方向夹角为 (180-107/2)? 直接用构造：H 与轴 -y 夹角 β，且两两夹角 107
  const cosA=Math.cos(107*Math.PI/180);
  // cosA = s^2*cos120 + c^2 = -s^2/2 + c^2, s^2+c^2=1
  const s2=(1-cosA)/1.5, s=Math.sqrt(s2), c=Math.sqrt(1-s2);
  const atoms=[{el:'N',pos:[0,0,0]}];
  for(let i=0;i<3;i++){ const ph=i*2*Math.PI/3; atoms.push({el:'H',pos:[R(b*s*Math.cos(ph)),R(-b*c),R(b*s*Math.sin(ph))]}); }
  out.NH3={atoms, angles:[ang([atoms[1].pos[0],atoms[1].pos[1],atoms[1].pos[2]],[atoms[2].pos[0],atoms[2].pos[1],atoms[2].pos[2]])], lonePairDir:[0,1,0]};
}
// CO2 180
out.CO2={atoms:[{el:'O',pos:[-1.16,0,0]},{el:'C',pos:[0,0,0]},{el:'O',pos:[1.16,0,0]}], angles:[180]};
// BF3 120
{
  const b=1.31, atoms=[{el:'B',pos:[0,0,0]}];
  for(let i=0;i<3;i++){ const ph=i*2*Math.PI/3; atoms.push({el:'F',pos:[R(b*Math.cos(ph)),0,R(b*Math.sin(ph))]}); }
  out.BF3={atoms, angles:[ang(atoms[1].pos,atoms[2].pos)]};
}
// HCl / H2 / NaCl
out.HCl={atoms:[{el:'H',pos:[-0.63,0,0]},{el:'Cl',pos:[0.64,0,0]}], angles:[]};
out.H2={atoms:[{el:'H',pos:[-0.37,0,0]},{el:'H',pos:[0.37,0,0]}], angles:[]};
out.NaCl={atoms:[{el:'Na',pos:[-1.35,0,0]},{el:'Cl',pos:[1.35,0,0]}], angles:[]};

for(const k in out){
  console.log(k, '角度:', out[k].angles.map(a=>a.toFixed(3)).join(' / '));
  console.log('  ', JSON.stringify(out[k].atoms));
}
