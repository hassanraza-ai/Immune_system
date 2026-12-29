import { trip } from './routes.js'

// X east, Z south. These are atlas units, not anatomical metres. Tactical
// coordinates are offsets in this space, not a separately simulated board.
export const places = [
  [-54,-28],[-4,-147],[0,-134],[7,-156],[-17,-86],[0,-18],[64,6],
  [-17,78],[19,164],[6,-94],[-14,-68],[21,-63],[16,42],[-16,-113],[0,-166],
]
export const districts=['Dermal ridge','Nasal passage','Oral mucosa','Corneal dome','Alveolar basin','Villus forest','Palm barrier','Patellar ridge','Sole barrier','Cardiac hub','Hepatic lobules','Blood filter','Marrow foundry','Lymph station','Protected cortex']
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
export const mix=(a,b,f)=>a+(b-a)*f
export const worldPoint=(i,p=[0,0])=>[places[i][0]+p[0],places[i][1]+p[1]]
export const localPoint=(i,p)=>[p[0]-places[i][0],p[1]-places[i][1]]
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function closest(p,limit=15){
  let result=0,d=Infinity
  for(let i=0;i<limit;i++){
    const n=distance(p,places[i])
    if(n<d){result=i;d=n}
  }
  return result
}
export const tileSize=12
export const tileKey=([x,z])=>Math.floor(x/tileSize)+','+Math.floor(z/tileSize)
export const shapes=[
  [0,-165,0,-140,19],[0,-132,0,-106,11],[0,-82,0,-65,35],
  [-24,-93,24,-93,18],[0,-56,0,-9,29],[0,-15,0,2,34]
]
for(const s of [-1,1]){
  const bone=(x,z,u,v,r)=>shapes.push([s*x,z,s*u,v,r])
  bone(31,-93,48,-53,12);bone(48,-53,64,0,10)
  bone(67,2,68,11,11)
  for(let j=-2;j<=2;j++)bone(68+j*3.4,11,70+j*4.2,22-Math.abs(j)*2,1.95)
  bone(14,3,17,72,15);bone(17,62,17,101,11);bone(17,95,18,150,10)
  bone(18,150,20,166,8);bone(19,165,26,169,7)
}
export function margin(x,z){
  let d=-Infinity
  for(const [a,b,c,e,r] of shapes){
    const u=c-a,v=e-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
    d=Math.max(d,r-Math.sqrt((x-a-t*u)**2+(z-b-t*v)**2))
  }
  return d
}
export function floorY(x,z){
  return .54*Math.sin(x*.21+z*.039)*Math.cos(z*.23)+.27*Math.sin(x*.43+z*.31)+.11*Math.cos(z*.75-x*.67)
}
export function constrain(p){
  let best=Infinity,q=p
  for(const [a,b,c,e,r] of shapes){
    const u=c-a,v=e-b,t=clamp(((p[0]-a)*u+(p[1]-b)*v)/(u*u+v*v||1),0,1)
    const x=a+t*u,z=b+t*v,d=Math.hypot(p[0]-x,p[1]-z)
    if(d<=r)return p
    if(d-r<best){best=d-r;q=[x+(p[0]-x)*r/d,z+(p[1]-z)*r/d]}
  }
  return q
}
// Shared trunks keep long journeys inside the arms, neck and legs.
const arm=s=>[[17*s,-91],[32*s,-96],[41*s,-75],[48*s,-53],[54*s,-35]]
const neck=[[2,-105],[1,-116],[0,-124]]
const lower=[[5,-64],[1,-41],[7,-19],[3,0]]
const bends=[
  arm(-1),[...neck,[-6,-135]],neck,[...neck,[8,-136]],
  [[-2,-85],[-10,-81]],[[4,-65],[-3,-51],[-5,-32]],arm(1),
  [...lower,[-13,14],[-19,48],[-14,72]],
  [...lower,[16,12],[14,55],[18,84],[15,118],[20,142]],
  [],[[2,-77],[-6,-69]],[[15,-74]], [...lower,[13,12],[19,27]], [[-5,-101]], [...neck,[4,-146]]
]
export function curve(knots,n=9){
  const points=[knots[0]],length=[0]
  for(let i=0;i<knots.length-1;i++){
    const a=knots[i-1]||knots[i],b=knots[i],c=knots[i+1],d=knots[i+2]||c
    for(let j=1;j<=n;j++){
      const f=j/n
      const p=b.map((v,k)=>.5*(2*v+(c[k]-a[k])*f+(2*a[k]-5*v+4*c[k]-d[k])*f*f+(3*(v-c[k])+d[k]-a[k])*f*f*f))
      length.push(length.at(-1)+distance(p,points.at(-1)))
      points.push(p)
    }
  }
  return {points,length,total:length.at(-1)}
}
export const paths=places.map((p,i)=>curve([places[9],...bends[i],worldPoint(i,[0,3.5])]))
export const branches=[curve([[0,-87],[-10,-93],[-19,-97],[-27,-89]]),curve([[3,-95],[13,-91],[23,-90],[27,-80]]),
  curve(arm(-1).concat([[-62,-5],[-66,10]])),curve([[3,0],[-17,20],[-17,80],[-19,120],[-19,165]]),
  curve([[-16,-89],[-25,-81],[-17,-74],[-8,-80]]),curve([[3,-94],[0,-103],[-1,-117]])]
export function along(path,f){
  const {points,length,total}=path
  const d=clamp(f,0,1)*total
  let lo=0,hi=length.length-1
  while(hi-lo>1){const mid=(hi+lo)>>1;if(length[mid]<d)lo=mid;else hi=mid}
  const t=(d-length[lo])/(length[hi]-length[lo]||1)
  return [mix(points[lo][0],points[hi][0],t),mix(points[lo][1],points[hi][1],t)]
}
export function orderPoint(o,time){
  const leg=trip(o,time)
  const p=along(paths[leg.path],leg.position)
  if(time>=o.arrive && o.xy){
    const q=worldPoint(o.to,o.xy),t=clamp((time-o.arrive)/1.6,0,1)
    return [mix(p[0],q[0],t),mix(p[1],q[1],t)]
  }
  if(o.launch && time-o.depart<1.8){
    const t=clamp((time-o.depart)/1.8,0,1)
    return [mix(o.launch[0],p[0],t),mix(o.launch[1],p[1],t)]
  }
  return p
}
export const toMini=([x,z])=>[(x+89)/178,(z+188)/370]
export const fromMini=([u,v])=>[u*178-89,v*370-188]
