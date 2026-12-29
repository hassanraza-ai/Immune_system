import { T, ball, mesh, V, dispose } from './graphics.js'

// The CC0 Casual Walker rig has eye and jaw joints instead of face morphs.
// Their local Z axis points up in head space. Apply after the animation mixer.
export function appearance(model) {
  const head=model.getObjectByName('head')
  const jaw=model.getObjectByName('jaw')
  const eyes=['eye_L','eye_R'].map(id=>model.getObjectByName(id))
  const rest=jaw.quaternion.clone()
  const restEyes=eyes.map(o=>o.quaternion.clone())
  const cuff=new T.Group()
  model.getObjectByName('hand_L').add(cuff)
  const band=mesh(cuff,new T.TorusGeometry(.041,.01,8,20),0x235869)
  band.rotation.x=Math.PI/2
  ball(cuff,0xecad55,.04,.004,0,.011,.019,.018)
  const pen=mesh(head,new T.CylinderGeometry(.005,.005,.1,7),0xffc761,.112,.052,0)
  pen.rotation.x=1.24
  const hat=new T.Group(), cap=new T.Group()
  head.add(hat,cap)
  ball(hat,0x1c5968,0,.139,-.006,.121,.107,.127,26)
  ball(hat,0x153848,0,.113,-.002,.126,.044,.132,24)
  ball(hat,0xf19459,0,.248,-.014,.035)
  ball(cap,0x244d64,0,.138,-.005,.119,.088,.124,24)
  ball(cap,0xe67742,0,.111,.114,.11,.012,.092,24)
  ball(cap,0xf2ded2,0,.222,-.004,.016)
  // Rest transforms are restored before removing cached GLTF instances.
  return {
    pose(s,t,conditions,indoors,signs,talking) {
      const sleepy=s.routine==='sleep'||s.inCare&&!talking
      cuff.visible=!sleepy && s.routine!=='swim'
      pen.visible=s.routine==='work'&&!s.inCare
      const glance=talking?.095:.04*Math.sin(t*1.46)
      eyes.forEach((eye,i)=>{eye.quaternion.copy(restEyes[i]);eye.rotateZ(glance)})
      const phase=(t+.12*Math.sin(t*1.5))%4.48
      const blink=Math.max(0,1-Math.abs(phase-.115)/.115)
      const discomfort=Math.max(signs.tired,signs.cold,signs.protect*.7,signs.breath)
      const squeeze=sleepy ? 1 : Math.min(1,blink+.29*discomfort)
      for(const eye of eyes) eye.scale.z=1-.95*squeeze
      const speech=talking ? Math.max(0,Math.sin(t*12))*.08 : 0
      const yawn=s.gesture==='cough' && s.gestureEnd>s.time?.085:0
      jaw.quaternion.copy(rest)
      jaw.rotateX(-speech-yawn-.042*signs.breath)
      head.rotateX(.095*discomfort+(talking?.035*Math.sin(t*2.5):0))
      if(talking&&!s.inCare)head.rotateY(.19+.045*Math.sin(t*1.6))
      if(s.story.reliefUntil>s.time)head.rotateX(-.084*Math.sin(t*.92))
      hat.visible=!indoors && conditions.season==='Winter'
      cap.visible=!indoors && !hat.visible && (conditions.sky==='Hot' || s.routine==='train' || s.routine==='sport')
    },
    dispose(){
      eyes.forEach((eye,i)=>{eye.scale.z=1;eye.quaternion.copy(restEyes[i])})
      dispose(cuff)
      dispose(pen)
      jaw.quaternion.copy(rest)
      dispose(hat)
      dispose(cap)
    }
  }
}

export function precipitation(scene,lowDetail) {
  const count=lowDetail?160:420
  const positions=new Float32Array(6*count)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(positions,3))
  const fall=new T.LineSegments(geometry,new T.LineBasicMaterial({
    color:0xd7e8ff,transparent:true,opacity:.44,depthWrite:false
  }))
  fall.frustumCulled=false
  scene.add(fall)
  const seeds=Array.from({length:count},()=>V(18*Math.random()-9,Math.random()*10,18*Math.random()-9))
  return (t,conditions,indoors,x,y,z,motion)=>{
    fall.visible=!indoors && motion && conditions.sky==='Overcast'
    if(!fall.visible)return
    fall.position.set(x,y,z)
    const snow=conditions.season==='Winter'
    fall.material.opacity=snow?.82:.4
    for(let i=0;i<count;i++){
      const p=seeds[i]
      const px=p.x+(snow?.55:.09)*Math.sin(t+p.z)
      const py=9-(p.y+t*(snow?.74:7.6))%10
      const j=i*6
      positions[j]=px
      positions[j+1]=py
      positions[j+2]=positions[j+5]=p.z
      positions[j+3]=px+(snow?.017:.026)
      positions[j+4]=py+(snow?.025:.23)
    }
    geometry.attributes.position.needsUpdate=true
  }
}
