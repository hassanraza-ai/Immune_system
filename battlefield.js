import {T,V,renderer,mesh,mat,flat,ring,halo,model,ball,tube,batch,sphere,lights,dispose,roughSphere,erythrocyte,particles,rand,PI} from './graphics.js'
import {germs,cells} from './data.js'
import {channel,clamp,lanes} from './simulation.js'

function environment(scene,game){
 const {index,site}=game
 const wall=new T.Group();scene.add(wall)
 let base=new T.Color(site.color)
 scene.background=base.clone().multiplyScalar(.09)
 scene.fog=new T.FogExp2(scene.background,.019)
 const floor=mesh(scene,new T.PlaneGeometry(95,75),mat(base.clone().multiplyScalar(.55),{}),0,-.58,0)
 floor.rotation.x=-PI/2
 const tile=[],nuclei=[],rim=[],cliffs=[],cilia=[],blood=[]
 for(let i=-10;i<=10;i++)for(let j=-8;j<=8;j++){
  let x=i*1.69+(j%2)*.84+rand(-.18,.18),z=j*1.51+rand(-.13,.13)
  if(Math.abs(z-channel(x))<1.12)continue
  tile.push([x,-.48,z,rand(.96,1.21),rand(.38,.52),rand(.91,1.16),0,rand(0,6)])
  nuclei.push([x+.1,-.1,z,.41,.096,.33])
 }
 batch(scene,roughSphere(2,10),mat(base.clone().multiplyScalar(.615),{roughness:.59}),tile)
 batch(scene,sphere(8),mat(base.clone().multiplyScalar(.37),{}),nuclei)
 for(let i=-40;i<=40;i++){
  const x=i*.42
  for(let sign of [-1,1])rim.push([x,-.14,channel(x)+1.19*sign,.43,.41,.25,0,rand(-.3,.3)])
 }
 batch(scene,roughSphere(2,10),0xb13c50,rim)
 for(let i=-29;i<=29;i++){
  let x=i*.57
  let gap=game.lanes.some(l=>Math.abs(x-l)<1.36)
  for(let j=0;j<3;j++){
   if(gap&&j<2)continue
   let h=rand(.62,1.38)+j*.56,z=-6.35-j*.9
   if(index===5)cliffs.push([x,h*.46,z,.32,h*.97,.4,0,0,rand(-.2,.2)])
   else if(index===4)cliffs.push([x,h*.58,z,h*.76,h*.76,h*.76])
   else cliffs.push([x,h*.46,z,.74,h*.61,.82])
   if(index===1||index===4)for(let k=0;k<6;k++)cilia.push([x+.09*k,h*1.16,z+.54,.036,rand(.43,.83),.036,0,0,rand(-.2,.2)])
  }
 }
 batch(wall,roughSphere(3,12),mat(base.clone().multiplyScalar(1.25),{}),cliffs)
 if(cilia.length)batch(wall,sphere(6),0xeeadc6,cilia)
 if(index===2){
  for(let i=-3;i<=3;i++){
   let x=i*3
   ball(wall,0xfce3c8,x,2,-8.3,1.46,2.3,1.18,22)
   ball(wall,0xf2d0c6,x-.4,3.5,-8.1,.81,.85,1.04)
  }
 }
 if(index===3){
  let iris=ball(wall,0x248eb2,0,.4,-9,5.6,1.05,3.81,48)
  iris.rotation.x=.36
  ball(wall,0x031023,0,1.48,-9,2.26,.68,1.62,32).rotation.x=.36
  for(let i=0;i<60;i++){
   const a=i*.105
   tube(wall,[[2*Math.cos(a),1.7-.45*Math.sin(a),-9+1.52*Math.sin(a)],[4.8*Math.cos(a),1.02-1.04*Math.sin(a),-9+3*Math.sin(a)]],.039,i%2?0x77ebff:0x226487,5)
  }
 }
 for(let side of [-1,1]){
  let poses=[]
  for(let j=0;j<55;j++)poses.push([side*rand(9.1,12.5),rand(-.39,.42),rand(-6,3),rand(.58,1.3),rand(.62,1.24),rand(.55,1.23)])
  batch(wall,roughSphere(1,12),mat(base,{}),poses)
 }
 const vessel=new T.Group();scene.add(vessel)
 let path=Array.from({length:41},(_,i)=>[i-20,-.08,channel(i-20)])
 tube(vessel,path.map(([x,y,z])=>[x,y-1.98,z]),2.08,0x720e2b,96).scale.y=.36
 for(let side of [-1,1]){
  tube(vessel,path.map(([x,y,z])=>[x,.01,z+side*1.09]),.087,0xe05157,95)
  tube(vessel,path.map(([x,y,z])=>[x,.23,z+side*1.1]),.026,flat(0xf76d67,.77),95)
 }
 const reds=new T.InstancedMesh(erythrocyte(),mat(0xd11931,{roughness:.34}),98)
 scene.add(reds);reds.frustumCulled=false
 for(let i=0;i<reds.count;i++)blood.push([rand(-17,17),rand(-.79,.79),rand(.23,.39),rand(1.4,2.4),rand(.18,.54)])
 let body=new T.Object3D()
 let gates=[]
 for(let x of game.lanes){
  const g=new T.Group();scene.add(g);g.position.set(x,.14,-5.26)
  halo(g,0,0,0,4,0xff351f,.99);ring(g,1.06,0xff6b43,.062)
  for(let i=0;i<2;i++)for(let dir of [-1,1]){
   const o=mesh(g,new T.BoxGeometry(.55,.048,.118),flat(0xffbb8a),dir*.225,.04,i*.37-.27)
   o.rotation.y=.56*dir
  }
  gates.push(g)
 }
 for(let h of game.hosts){
  let cell=new T.Group();scene.add(cell);h.mesh=cell
  cell.position.set(h.x,0,h.z)
  ball(cell,mat(0x84c9c9,{transparent:true,opacity:.73,roughness:.18}),0,.23,0,.65,.51,.65,18)
  ball(cell,0x377590,0,.23,0,.39,.34,.39)
  ring(cell,.69,0x86ffe8,.037,.73).position.y=.1
  halo(cell,0,.06,0,2,0x35e7d4,.49)
 }
 const dust=particles(scene)
 return (t)=>{
  dust.position.set(Math.sin(t*.08)*4,.46*Math.sin(t*.6),Math.sin(t*.15))
  blood.forEach(([x,z,r,s,y],i)=>{
   x=(x+17+t*s)%34-17
   body.position.set(x,y,channel(x)+z);body.rotation.set(.25*Math.sin(x+i),i,.45*Math.sin(i+t*1.2))
   body.scale.setScalar(r);body.updateMatrix();reds.setMatrixAt(i,body.matrix)
  })
  reds.instanceMatrix.needsUpdate=true
  for(let g of gates){g.scale.setScalar(1+.09*Math.sin(t*4));g.visible=!(game.guard>0&&(index===0||index===5))}
  for(let h of game.hosts)h.mesh.visible=!h.infected
 }
}

export function createField(game){
 const scene=new T.Scene(),tactical=new T.OrthographicCamera(-12,12,8,-8,.1,90),pov=new T.PerspectiveCamera(53,1,.05,88)
 let cam=tactical,mode=0,time=0,follow,selected,dirty=true,zoom=1
 const objects=new Map(),fx=[],plane=new T.Plane(V(0,1,0),0),ray=new T.Raycaster()
 lights(scene)
 const updateEnv=environment(scene,game)
 const guide=new T.Group();scene.add(guide)
 ring(guide,.57,0x75ffe2)
 const line=new T.Line(new T.BufferGeometry().setFromPoints([V(),V(),V()]),new T.LineDashedMaterial({color:0x96ffe7,dashSize:.25,gapSize:.14,transparent:true,opacity:.93}))
 scene.add(line);line.frustumCulled=false
 const outline=ring(scene,1.07,0xffffff,.068)
 const marker=ring(scene,.75,0x70ffdd,.05,.8);marker.visible=false
 function add(a){
  const group=new T.Group();scene.add(group)
  const obj=model(a.key),ally=a.type!==undefined
  group.add(obj)
  const size=ally?[.55,.68,.57,.54][a.type]:a.host?.68:a.key==='strep'?.39:a.key==='coli'?.462:.48
  obj.scale.setScalar(size);obj.position.y=size+.13
  const color=ally?cells[a.type].color:germs[a.key][2]
  halo(group,0,.072,0,size*4,0,.85);halo(group,0,.089,0,size*3.45,color,.53)
  const circle=ring(group,size+.19,color,.049);circle.position.y=.115
  const bar=new T.Group();group.add(bar);bar.position.y=size*2+.47
  const bg=mesh(bar,new T.PlaneGeometry(1,.084),flat(0x081929,.86))
  const fg=mesh(bar,new T.PlaneGeometry(.96,.06),flat(ally?0x65ffe1:0xff724e),0,0,.012)
  const entry={group,obj,ally,size,bar,fg,seed:rand(0,6),born:time}
  objects.set(a,entry)
  return entry
 }
 function pulse(a,c,size=1){
  const g=new T.Group();scene.add(g);g.position.set(a.x,.16,a.z)
  ring(g,.8,c,.04);halo(g,0,0,0,1.7,c,.54)
  fx.push({g,start:time,len:.42,size})
 }
 function event(name,a,b){
  if(name==='attack'){
   const color=cells[a.type].color
   const g=new T.Group();scene.add(g)
   const v=V(a.x,.65,a.z),u=V(b.x,.6,b.z)
   tube(g,[v.toArray(),v.clone().lerp(u,.5).add(V(0,.23,0)).toArray(),u.toArray()],.054,flat(color,.93),6)
   fx.push({g,start:time,len:.18})
   const m=objects.get(a);if(m)m.attack=time
  }
  if(name==='deploy'||name==='move')pulse(a.rally,0x64ffde,1.6)
  if(name==='kill'||name==='hit'||name==='infection')pulse(a,name==='kill'?0xffd5a2:0xff405a,1.4)
  if(name==='heal')for(let x of game.lanes)pulse({x,z:-4.2},0x7dffe6,5)
 }
 function update(dt,sel){
  time+=dt;selected=sel;updateEnv(time)
  const active=new Set([...game.units,...game.enemies])
  for(let [a,m] of objects)if(!active.has(a)){dispose(m.group);objects.delete(a)}
  for(let a of active){
   const {group,obj,ally,size,bar,fg,seed,born,attack}=objects.get(a)||add(a)
   group.position.set(a.x,a.route?.39:0,a.z)
   obj.rotation.y=seed+time*(ally?.52:.88)
   obj.rotation.x=.28*Math.sin(seed+time*1.7)
   obj.position.y=size+.18+.085*Math.sin(seed+time*2.7)
   obj.scale.setScalar(size*Math.min(1,.18+(time-born)*4)*(attack!=null&&time-attack<.18?1.16:1))
   bar.visible=ally||a.hp<a.max
   fg.scale.x=clamp(ally?a.life/cells[a.type].life:a.hp/a.max,0,1);fg.position.x=(fg.scale.x-1)*.48
  }
  for(let i=fx.length-1;i>=0;i--){
   const {g,start,len,size}=fx[i],p=(time-start)/len
   if(size)g.scale.setScalar(.2+size*p)
   if(p>=1){dispose(g);fx.splice(i,1)}
  }
  guide.visible=line.visible=outline.visible=!!selected
  if(selected){
   let a=selected,b=a.rally
   outline.position.set(a.x,a.route?.57:.16,a.z)
   outline.scale.setScalar(.94+.075*Math.sin(time*6))
   guide.position.set(b.x,.15,b.z)
   let points=line.geometry.attributes.position
   points.setXYZ(0,a.x,.57,a.z)
   points.setXYZ(1,a.route?b.x:a.x,.57,a.route?channel(b.x):a.z)
   points.setXYZ(2,b.x,.19,b.z)
   points.needsUpdate=true;line.computeLineDistances()
  }
  const aspect=innerWidth/innerHeight
  if(mode===0){
   cam=tactical
   let tall=aspect<.91,span=Math.max(tall?23.5:15.7,(tall?15.8:19.8)/aspect)/zoom
   cam.left=-span*aspect/2;cam.right=-cam.left;cam.top=span/2;cam.bottom=-cam.top
   cam.position.set(0,21,15);cam.lookAt(0,0,tall?1.1:1.22)
  }else{
   cam=pov;cam.aspect=aspect
   let u=selected||game.units.at(-1)||game.enemies[0]||{x:0,z:2}
   let origin,aim
   if(mode===1){
    origin=V(u.x*.88+1.8,4.95,u.z+5.6);aim=V(u.x,.32,u.z-1.6)
   }else{
    const x=game.units.find(a=>a.route)?.x??(-5+Math.sin(time*.22)*3)
    origin=V(x-3.6,1.52,channel(x-3.6)+.34);aim=V(x+2,.31,channel(x+2)-.37)
   }
   if(dirty){cam.position.copy(origin);follow=aim.clone()}
   cam.position.lerp(origin,Math.min(1,dt*4));follow.lerp(aim,Math.min(1,dt*4));cam.lookAt(follow)
  }
  dirty=false;cam.updateProjectionMatrix()
  for(const m of objects.values())m.bar.quaternion.copy(cam.quaternion)
  renderer.render(scene,cam)
 }
 function pick(x,y){
  ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),cam)
  const hit=ray.ray.intersectPlane(plane,V())
  if(!hit)return null
  let near,dist=Infinity
  for(let a of game.units){
   const screen=V(a.x,.65+(a.route?.4:0),a.z).project(cam)
   let d=Math.hypot((screen.x+1)*innerWidth/2-x,(1-screen.y)*innerHeight/2-y)
   if(screen.z<1&&d<dist&&d<Math.max(19,Math.min(innerWidth,innerHeight)*.048)){near=a;dist=d}
  }
  return {x:clamp(hit.x,-8.4,8.4),z:clamp(hit.z,-5.07,3.41),near}
 }
 return {update,pick,event,view(i){mode=i;dirty=true;marker.visible=false},zoom(v){zoom=clamp(zoom+v,.85,1.23)},hover(x,y){
  const p=pick(x,y)
  marker.visible=!!p&&mode===0
  if(p)marker.position.set(p.x,.15,p.z)
 },clear(){marker.visible=false},dispose(){dispose(scene)}}
}
