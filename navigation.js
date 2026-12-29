import { T,V } from './graphics.js'
import { clamp,closest,places,constrain,floorY,distance,localPoint } from './geography.js'

const keys=new Set(['KeyW','KeyS','KeyA','KeyD','KeyR','KeyF','KeyE','KeyZ','Equal','Minus','Home'])
const turn=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a)]
const targetY=([x,z])=>floorY(x,z)+.85
export function navigation(stage,prefs,api){
  const camera=new T.PerspectiveCamera(45,1,.05,1400)
  const ctl=new AbortController()
  const pointers=new Map(), held=new Set(),ray=new T.Raycaster()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const scale=()=>Math.max(1,innerHeight/innerWidth*.84)
  const max=()=>Math.max(545,285*innerHeight/innerWidth)*1.06
  const N={x:places[4][0],z:places[4][1],d:36*scale(),yaw:0}
  let previousMax=max(),goal={...N},last=0,dragged=false,tween=null,trackingLast=false
  const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:ctl.signal})
  const motion=()=>!reduced.matches && prefs.motion!==false
  const pose=()=>({...goal,zoom:Math.max(1,38/goal.d)})
  const view=()=>[N.x,N.z]
  function set(point,d=goal.d,yaw=goal.yaw){
    const p=api.indexMesh?.()?.constrain(point)??constrain(point)
    goal={x:p[0],z:p[1],d:clamp(d,3.2,max()),yaw}
  }
  function restore(p,instant=false){
    if(!p)return
    tween=null
    set([p.x,p.z],p.d,p.yaw)
    if(instant)Object.assign(N,goal)
  }
  function fly(point,d=goal.d){
    const from={...N}
    set(point,d)
    const length=distance(view(),point)
    const rise=Math.max(0,Math.min(max(),length*.63)-Math.max(from.d,goal.d))
    tween=motion() && length>14 ? {from,rise,start:performance.now(),duration:Math.min(1280,440+length*4.4)}:null
  }
  function stop(){
    tween=null
    goal={...N}
    api.manual()
  }
  function worldAt(x,y,refine=true){
    ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
    const dir=ray.ray.direction,eye=camera.position
    let h=0,p
    for(let i=0;i<(refine?4:1);i++){
      const t=(h-eye.y)/Math.min(-.04,dir.y)
      p=[eye.x+t*dir.x,eye.z+t*dir.z]
      h=targetY(p)
    }
    return p
  }
  function project([x,z],y=floorY(x,z)+.85){
    const q=V(x,y,z).project(camera)
    return q.z>1 || q.z< -1?[-10000,-10000]:[(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2]
  }
  function zoom(f,anchor){
    tween=null
    if(!f){
      goal={x:0,z:0,d:max(),yaw:0}
      return
    }
    const d=clamp(goal.d/f,3.2,max())
    const k=anchor?clamp(1-d/goal.d,-.35,.82):0
    set([goal.x+k*((anchor?.[0]||0)-goal.x),goal.z+k*((anchor?.[1]||0)-goal.z)],d)
  }
  function pan(x,z){
    const [a,b]=turn(x,z,goal.yaw)
    set([goal.x+a,goal.z+b])
  }
  const spread=()=>{
    const [a,b]=[...pointers.values()]
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  on(stage,'contextmenu',e=>e.preventDefault())
  on(stage,'wheel',e=>{
    e.preventDefault()
    if(api.busy())return
    if(tween)stop()
    else api.manual()
    const wasFull=goal.d>=max()*.86
    const p=worldAt(e.clientX,e.clientY)
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-320,320)*.0026),wasFull&&e.deltaY>0?null:p)
  })
  on(stage,'pointerdown',e=>{
    if(e.target!==stage || api.busy() || pointers.size>=2)return
    if(!pointers.size){stop();dragged=false}
    if(pointers.size)dragged=true
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY})
    stage.setPointerCapture(e.pointerId)
  })
  on(stage,'pointermove',e=>{
    const a=pointers.get(e.pointerId)
    if(!a)return
    const b=pointers.size===2?spread():0
    const dx=e.clientX-a.x,dy=e.clientY-a.y
    if(Math.hypot(e.clientX-a.sx,e.clientY-a.sy)>4)dragged=true
    a.x=e.clientX;a.y=e.clientY
    if(b>3){
      const [u,v]=pointers.values()
      zoom(spread()/b,worldAt((u.x+v.x)*.5,(u.y+v.y)*.5))
    }else if(e.buttons===2||e.shiftKey)goal.yaw-=dx*.009
    else if(dragged)pan(-dx*N.d*.83/innerHeight,-dy*N.d*.98/innerHeight)
  })
  on(stage,'pointerup',e=>{
    if(!pointers.delete(e.pointerId))return
    if(!dragged&&e.button===0)api.tap(worldAt(e.clientX,e.clientY))
  })
  for(const event of ['lostpointercapture','pointercancel'])on(stage,event,e=>pointers.delete(e.pointerId))
  on(window,'keydown',e=>{
    if(!keys.has(e.code)||e.altKey||e.ctrlKey||e.metaKey||api.busy()||e.target.matches('select,input,textarea'))return
    e.preventDefault()
    if(!held.size && !e.repeat)stop()
    held.add(e.code)
    if(e.code==='Home')zoom(0)
    if(e.code==='Equal'||e.code==='Minus')zoom(e.code==='Equal'?1.55:.645)
  })
  on(window,'keyup',e=>held.delete(e.code))
  on(window,'blur',()=>{pointers.clear();held.clear()})
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
  function update(tracking,zoomLevel){
    const now=performance.now(),dt=Math.min(.1,Math.max(.001,(now-last)/1000))
    last=now
    if(previousMax!==max()){
      if(goal.d>=previousMax-.1)N.d=goal.d=max()
      else goal.d=Math.min(goal.d,max())
      previousMax=max()
    }
    if(tracking){
      if(!trackingLast)fly(tracking,zoomLevel)
      else set(tracking,zoomLevel)
    }else if(held.size && !api.busy()){
      const speed=dt*goal.d*.64
      pan(speed*axis('KeyD','KeyA'),speed*axis('KeyS','KeyW'))
      goal.yaw+=dt*axis('KeyE','KeyZ')*1.6
      if(axis('KeyR','KeyF'))zoom(Math.exp(dt*axis('KeyR','KeyF')*2))
    }
    trackingLast=!!tracking
    if(tween && motion()){
      const t=clamp((now-tween.start)/tween.duration,0,1)
      const u=t*t*(3-2*t)
      for(const k of ['x','z','d','yaw'])N[k]=tween.from[k]+(goal[k]-tween.from[k])*u
      N.d+=tween.rise*Math.sin(u*Math.PI)
      if(t===1)tween=null
    }else{
      tween=null
      const f=motion()?1-Math.exp(-dt*(tracking?21:14)):1
      for(const k of ['x','z','yaw'])N[k]+=(goal[k]-N[k])*f
      N.d*=Math.pow(goal.d/N.d,f)
    }
    const pitch=.72+.835*clamp(Math.log(Math.max(1,N.d/7))/4.1,0,1)
    const h=targetY(view()),r=Math.cos(pitch)*N.d
    camera.position.set(N.x+r*Math.sin(N.yaw),h+N.d*Math.sin(pitch),N.z+r*Math.cos(N.yaw))
    camera.lookAt(N.x,h,N.z)
    camera.aspect=innerWidth/innerHeight
    camera.far=Math.max(500,N.d+480)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const site=closest(view())
    stage.dataset.center=[N.x,N.z,N.d,N.yaw].map(v=>v.toFixed(2)).join(',')
    stage.dataset.site=site
    return site
  }
  return {camera,N,pose,restore,project,view,fly,stop,zoom,scale,worldAt,update,
    goTo:(i,d)=>fly(places[i],d*scale()),
    local(i,x,y){const p=localPoint(i,worldAt(x,y));return p.map(n=>Math.round(clamp(n,-6,6)*10)/10)},
    moving:()=>!!tween||Math.abs(goal.d-N.d)>2||distance(view(),[goal.x,goal.z])>1,
    dispose:()=>ctl.abort()}
}
