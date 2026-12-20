import * as T from './vendor/three.module.min.js'
import {cells,germs,sites} from './data.js'
export {T}
export const V=(...p)=>new T.Vector3(...p)
export const rand=(a,b)=>a+Math.random()*(b-a)
export const PI=Math.PI
export let renderer
export function init(){
 if(renderer)return
 renderer=new T.WebGLRenderer({canvas:document.querySelector('#world'),alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.setClearColor(0,0)
}
export function resize(quality){
 renderer.setPixelRatio(Math.min(devicePixelRatio,quality?1.7:1))
 renderer.setSize(innerWidth,innerHeight,false)
}
const cache=new Map()
function shared(k,create){if(!cache.has(k)){let a=create();a.shared=true;cache.set(k,a)}return cache.get(k)}
export function dispose(group){
 group.traverse(o=>{
  if(o.geometry&&!o.geometry.shared)o.geometry.dispose()
  if(o.material&&!o.material.shared)o.material.dispose()
  if(o.isInstancedMesh)o.dispose()
 })
 group.removeFromParent()
}
export function lights(scene){
 scene.add(new T.HemisphereLight(0xd4f6ff,0xb65f85,1.34))
 for(let [color,p,x,y,z] of [[0xffe8d5,2.3,-6,10,5],[0x62e8ff,3,3,4,-6],[0xff695f,1.6,7,1,1]]){
  let l=new T.DirectionalLight(color,p);l.position.set(x,y,z);scene.add(l)
 }
}
export function mat(c,extra){
 if(extra)return new T.MeshStandardMaterial({color:c,roughness:.49,...extra})
 return shared('m'+c,()=>mat(c,{}))
}
export const flat=(c,a=1)=>shared('f'+c+'-'+a,()=>new T.MeshBasicMaterial({color:c,opacity:a,transparent:a<1,depthWrite:a===1,side:T.DoubleSide}))
export function mesh(parent,g,m,x=0,y=0,z=0){
 let o=new T.Mesh(g,typeof m==='number'?mat(m):m)
 o.position.set(x,y,z);parent.add(o);return o
}
export const sphere=(n=14)=>shared('s'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.72)))
export function ball(parent,color,x,y,z,w,h=w,d=w,n=14){
 let o=mesh(parent,sphere(n),color,x,y,z);o.scale.set(w,h,d);return o
}
export function tube(parent,points,r,m,segments=20){
 return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),segments,r,7),m)
}
export function ring(group,r,c,w=.042,alpha=.9){
 const o=mesh(group,shared('r'+r+':'+w,()=>new T.RingGeometry(r-w,r,56)),flat(c,alpha))
 o.rotation.x=-PI/2;return o
}
function spot(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 for(const [v,c] of [[0,1],[.22,.7],[.65,.2],[1,0]])g.addColorStop(v,'rgba(255,255,255,'+c+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(canvas)
}
export function halo(group,x,y,z,r,c,a=.6){
 let o=mesh(group,shared('p',()=>new T.PlaneGeometry(1,1)),shared('glow'+c+a,()=>new T.MeshBasicMaterial({map:shared('spot',spot),transparent:true,depthWrite:false,opacity:a,color:c,blending:c?T.AdditiveBlending:T.NormalBlending})),x,y,z)
 o.rotation.x=-PI/2;o.scale.setScalar(r);return o
}
export function roughSphere(seed=0,n=30){
 return shared('rough'+seed+'-'+n,()=>{
 let g=sphere(n).clone(),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const v=V().fromBufferAttribute(p,i),{x,y,z}=v
  v.multiplyScalar(1+.05*Math.sin(5*x+seed)*Math.cos(6*y+z*4)+.033*Math.cos(x*18-z*11)*Math.sin(y*14+seed))
  p.setXYZ(i,v.x,v.y,v.z)
 }
 g.computeVertexNormals();return g})
}
export function erythrocyte(){
 return shared('rbc',()=>{
 const g=sphere(18).clone(),p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const y=p.getY(i);p.setY(i,y*(.18+.86*(1-y*y)))
 }
 g.computeVertexNormals();return g})
}
// Build repeated details as one draw call per material.
export function batch(group,geo,m,poses){
 const o=new T.InstancedMesh(geo,typeof m==='number'?mat(m):m,poses.length)
 const b=new T.Object3D()
 poses.forEach(([x,y,z,w,h=w,d=w,a=0,f=0,s=0],i)=>{
  b.position.set(x,y,z);b.scale.set(w,h,d);b.rotation.set(a,f,s);b.updateMatrix();o.setMatrixAt(i,b.matrix)
 });group.add(o);return o
}
export function model(key,detail=false){
 const group=new T.Group(),unit=cells.find(c=>c.key===key),color=unit?.color||germs[key]?.[2]||0x63f6e1
 const core=shared('core'+color,()=>mat(color,{emissive:color,emissiveIntensity:.14,roughness:.36}))
 if(key==='antibody'){
  for(let i=-1;i<=1;i++){
   let Y=new T.Group();group.add(Y);Y.position.set(.74*i,-Math.abs(i)*.3,i*.22);Y.rotation.set(-.66,0,-i*.52)
   for(let sign of [-1,1])tube(Y,[[0,-.61,0],[0,.03,0],[.46*sign,.66,0]],.116,core,6)
  }
 }else if(key==='coli'){
  const o=mesh(group,shared('bac',()=>new T.CapsuleGeometry(.49,1.25,6,14)),core);o.rotation.z=1.35
  for(let k=-1;k<=1;k++)tube(group,Array.from({length:10},(_,i)=>[.8+i*.16,k*.21+Math.sin(i*.95+k)*.19,k*.1+i*k*.043]),.027,core,15)
 }else if(key==='strep'||key==='staph'||key==='pneumo'){
  const a=key==='pneumo'?.56:.41
  for(let i=0;i<(key==='pneumo'?2:key==='strep'?5:9);i++){
   let v=key==='staph'?[.58*Math.sin(i*2.4),(i%3-1)*.5,.58*Math.cos(i*2.4)]:key==='pneumo'?[i-.5,0,0]:[(i-2)*.65,.22*Math.sin(i*1.8),.21*Math.sin(i)]
   ball(group,core,...v,a,a,a)
  }
  if(key==='pneumo')ball(group,flat(0xffb77b,.2),0,0,0,1.27,.76,.76)
 }else{
  const viral=!unit&&key!=='infected'
  const geo=viral?shared('virus',()=>new T.IcosahedronGeometry(.78,1)):roughSphere(key.length,detail?60:23)
  mesh(group,geo,core)
  const count=viral?40:detail?1250:96
  const poses=[],spines=[]
  for(let i=0;i<count;i++){
   const y=1-2*(i+.5)/count,t=2.39996*i,k=Math.sqrt(1-y*y),v=V(k*Math.sin(t),y,k*Math.cos(t))
   const w=viral?.108:rand(.055,detail?.13:.174)
   const dir=v.clone().multiplyScalar(viral?(key==='rhino'||key==='noro'?.76:1.14):rand(.91,1.02))
   poses.push([...dir.toArray(),w,w*1.1,w])
   if(viral&&dir.length()>1){
    let rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v))
    spines.push([...v.multiplyScalar(.94).toArray(),.042,.24,.042,rot.x,rot.y,rot.z])
   }
  }
  batch(group,sphere(detail?8:6),viral?0xffb3de:core,poses)
  if(spines.length)batch(group,sphere(6),core,spines)
  if(key==='macro')for(let i=0;i<8;i++){
   let a=i*PI/4
   let o=ball(group,core,Math.cos(a),0,Math.sin(a),.53,.29,.28);o.rotation.y=-a
  }
  if(key==='infected'||key==='killer'){
   for(let i=-1;i<=1;i++)ball(group,key==='killer'?0x3755c9:0x6b1a8e,i*.48,.85-Math.abs(i)*.16,.17,.32)
  }
 }
 return group
}
export function particles(scene,n=370){
 const g=new T.BufferGeometry(),p=[]
 for(let i=0;i<n;i++)p.push(rand(-19,19),rand(.2,9),rand(-16,14))
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const dust=new T.Points(g,new T.PointsMaterial({map:shared('spot',spot),color:0xc4fbff,size:.13,opacity:.5,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(dust);return dust
}
