export function edge(x,z) { return Math.sqrt((x/18)**2+(z/14)**2) / (1+.035*Math.sin(Math.atan2(z/14,x/18)*5)+.025*Math.cos(Math.atan2(z/14,x/18)*3)); }
export function height(x,z) { const r=edge(x,z); return r < .82 ? .48 : Math.max(-.25,.48-(r-.82)*3); }
export function onLand(x,z) { return Number.isFinite(x)&&Number.isFinite(z)&&edge(x,z)<.96; }
export function rng(seed) { let a=seed>>>0; return ()=> { a+=0x6D2B79F5; let t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// A small, deterministic A* grid. Diagonals cannot cut through building corners.
export function findPath(start,end,buildings,defs) {
  const step=.65, key=(x,z)=>x+','+z;
  const blocked=(x,z)=>!onLand(x*step,z*step)||buildings.some(b=> b.type!=='path'&&Math.hypot(b.x-x*step,b.z-z*step)<(defs[b.type]?.radius||1)*.87+.16);
  const sx=Math.round(start.x/step), sz=Math.round(start.z/step);
  let ex=Math.round(end.x/step),ez=Math.round(end.z/step);
  if(blocked(ex,ez)) { let best=Infinity; for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)if(!blocked(ex+a,ez+b)){const d=a*a+b*b;if(d<best){best=d;end={x:(ex+a)*step,z:(ez+b)*step};}} ex=Math.round(end.x/step);ez=Math.round(end.z/step); }
  const initial={x:sx,z:sz,g:0,f:0},open=[initial],seen=new Map([[key(sx,sz),initial]]),closed=new Set(); let last=null,iterations=0;
  while(open.length&&iterations++<4000){
    let i=0;for(let j=1;j<open.length;j++)if(open[j].f<open[i].f)i=j;
    const n=open.splice(i,1)[0],k=key(n.x,n.z);if(closed.has(k))continue;closed.add(k);
    if(n.x===ex&&n.z===ez){last=n;break;}
    for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const x=n.x+dx,z=n.z+dz,kk=key(x,z);
      if(closed.has(kk)||blocked(x,z)||(dx&&dz&&(blocked(n.x+dx,n.z)||blocked(n.x,n.z+dz))))continue;
      const g=n.g+(dx&&dz?1.414:1),old=seen.get(kk);if(old&&old.g<=g)continue;
      const q={x,z,g,f:g+Math.hypot(ex-x,ez-z),prev:n};seen.set(kk,q);open.push(q);
    }
  }
  if(!last)return [];
  const result=[];while(last.prev){result.push({x:last.x*step,z:last.z*step});last=last.prev;}return result.reverse();
}
