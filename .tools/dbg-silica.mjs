
const SQ3 = Math.sqrt(3), a = 3;
function toWorld(f){ return [ (f[0]-0.5)*a, (f[1]-0.5)*a, (f[2]-0.5)*a ]; }
const fcc = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1],
  [0.5,0.5,0],[0.5,0.5,1],[0.5,0,0.5],[0.5,1,0.5],[0,0.5,0.5],[1,0.5,0.5],
  [0.25,0.25,0.25],[0.25,0.75,0.75],[0.75,0.25,0.75],[0.75,0.75,0.25]];
const pos = fcc.map(toWorld);
const bonds = [];
for(let i=0;i<pos.length;i++) for(let j=i+1;j<pos.length;j++){
  let dx=pos[j][0]-pos[i][0], dy=pos[j][1]-pos[i][1], dz=pos[j][2]-pos[i][2];
  dx -= Math.round(dx/a)*a; dy -= Math.round(dy/a)*a; dz -= Math.round(dz/a)*a;
  const d = Math.hypot(dx,dy,dz);
  if(Math.abs(d - SQ3/4*a) < 1e-6 && d > 1e-6) bonds.push([i,j]);
}
console.log('Si 原子数', pos.length, '键数', bonds.length);
const deg = new Array(pos.length).fill(0);
bonds.forEach(([i,j]) => { deg[i]++; deg[j]++; });
console.log('各原子键数', deg.join(','));
