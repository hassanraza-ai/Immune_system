import { boat } from './juniper.js'
import { T, mesh, ball, flat, tube, mat, V } from './graphics.js'

// A cutaway station travels with each activity, outside the outdoor terrain.
// It has no bearing on exposure. All stage geometry is original.
export function venues(scene) {
  const stage = new T.Group()
  scene.add(stage)
  const groups = {}
  function area(name) {
    const g = new T.Group()
    stage.add(g)
    groups[name]=g
    return g
  }
  const block=(g,c,x,y,z,w,h,d)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z)
  function studio(g,floor,wall,trim) {
    block(g,floor,0,-.06,0,15,.12,15)
    block(g,wall,0,2,-3.8,14,4,.18)
    for(let j=-6;j<=6;j++) {
      block(g,trim,j,.03,-3.65,.95,.06,.12)
      block(g,trim,j,.003,0,.009,.006,15)
    }
    for(let j of [-1,1]) {
      block(g,0x315866,2.95*j,2.13,-3.67,2.22,1.76,.1)
      block(g,flat(0xaedff1),2.95*j,2.13,-3.6,2.08,1.62,.05)
      block(g,trim,2.95*j,2.13,-3.54,.06,1.69,.09)
      block(g,trim,2.95*j,2.13,-3.54,2.1,.06,.09)
    }
  }
  const work = area('work')
  studio(work,0xa77751,0xa9b4a9,0x573523)
  block(work,0x864728,0,.82,1.03,2.46,.12,.68)
  for(const side of [-1,1]) for(const z of [.8,1.28])
    block(work,0x283944,side*1.05,.38,z,.09,.76,.09)
  for(let j=0;j<4;j++) {
    block(work,0x643a26,.84,.91+j*.047,1.19,.58,.042,.14)
    block(work,0x5f392c,0,.66+j*.69,-3.22,2.56,.08,.62)
    for(let k=-3;k<=3;k++)block(work,[0x2e5257,0xa14b2e,0xf0bf6a][(k+j+3)%3],k*.31,.89+j*.69,-3.23,.23,.37,.31)
  }
  const project=boat(work)
  project.hull.position.set(.35,.71,-1.52)
  project.hull.rotation.y=-.21
  for(const x of [-.66,1.35]) {
    block(work,0x46382d,x,.68,-1.52,.16,.09,1.18)
    for(const side of [-1,1])block(work,0x5a4430,x,.33,-1.52+side*.45,.09,.7,.11)
  }
  // Rolled drawings, brass lamp and a hand plane on Sami's bench.
  const paper=block(work,0xb9e2da,-.55,.89,.99,.74,.014,.49)
  paper.rotation.y=.09
  for(const side of [-1,1])tube(work,[[-.85,.9,1],[-.54,.9,1+.11*side],[-.23,.9,1]],.006,0x206475,12)
  const plane=block(work,0x375467,-.12,.938,.78,.28,.09,.095)
  ball(plane,0xb35c2b,-.08,.075,0,.04)
  tube(work,[[1,.87,.86],[1,1.54,.83],[.83,1.62,.85],[.7,1.5,.86]],.018,0x425651)
  mesh(work,new T.CylinderGeometry(.06,.145,.16,18),0xebae49,.70,1.48,.86)
  ball(work,flat(0xffedb9),.7,1.4,.86,.059)
  const clinic = area('clinic')
  studio(clinic,0xafcbc5,0xdde6e1,0x4d9591)
  block(clinic,0xdcefed,0,.43,-2.6,3,.86,.95)
  block(clinic,0x44898a,0,.94,-2.6,3.1,.16,1)
  for (let i=0;i<5;i++) block(clinic,0x64807d,(i-2)*.58,.71,-2.11,.22,.04,.03)
  block(clinic,0x106960,0,2.14,-3.61,1.09,.33,.12)
  block(clinic,0x106960,0,2.14,-3.61,.33,1.09,.12)
  block(clinic,0x24303a,-1.43,1.24,-1.26,.79,.56,.12)
  const trace=Array.from({length:34},(_,i)=>[-1.77+i*.021,1.25+.16*([0,0,.2,-.5,1,-.6,0,.25,0][i%9]),-1.18])
  tube(clinic,trace,.009,mat(0x59ffaa),90)
  const ward=new T.Group()
  clinic.add(ward)
  block(ward,0xd9eeeb,0,.15,0,1.14,.27,2.35)
  for(const x of [-.58,.58])
    tube(ward,[[x,.12,-.8],[x,.76,-.72],[x,.79,.33],[x,.12,.41]],.027,0x94b8c4)
  block(ward,0x5c9ba3,.89,.37,-.89,.45,.74,.55)
  ball(ward,0x78cedb,.91,.87,-.85,.08,.14,.08)
  const monitor=ball(clinic,flat(0xaaffdf),-1.7,1.25,-1.165,.016)
  const pool=area('swim')
  studio(pool,0x5396a8,0x669da9,0xf6f3ec)
  const water=block(pool,mat(0x3fb8e5,{transparent:true,opacity:.53,roughness:.15,depthWrite:false}),0,1.37,0,14,.055,14)
  for(const x of [-1.5,1.5]) {
    block(pool,0x264a68,x,0,0,.19,.03,13)
    for(let j=-13;j<=13;j++)ball(pool,j%2?0xffffff:0xff693d,x,1.39,j*.46,.093,.088,.203,8)
  }
  const sport=area('sport')
  const football=ball(sport,0xf39542,0,.12,.74,.122,.122,.122)
  for(let j=0;j<5;j++)ball(football,0x41342a,Math.cos(j*1.26)*.91,.22,Math.sin(j*1.26)*.91,.24,.25,.24,7)
  return function(s,t,x,h,z,facing) {
    const active=s.inCare?'clinic':s.routine==='school'?'work':s.routine
    work.scale.setScalar(s.routine==='school'?.81:1)
    for (const name in groups) groups[name].visible=name===active
    stage.position.set(x,h,z)
    stage.rotation.y=facing
    ward.visible=!!s.inCare
    monitor.position.x=-1.77+.68*((t*.6)%1)
    monitor.position.y=1.25+.16*([0,0,.2,-.5,1,-.6,0,.25,0][Math.floor((monitor.position.x+1.77)/.021)%9])
    project.hull.visible=s.story.stage>=1||s.routine==='school'
    project.skin.visible=s.story.stage>=2||(s.routine==='school'&&s.story.school>=180)
    plane.position.x=-.12+.16*Math.sin(t*4)
    water.position.y=1.37+.025*Math.sin(t*3.2)
    football.position.z=.63+.49*(1-Math.cos(t*3))
    football.rotation.x=t*3
  }
}

// Reuse the licensed hiker's rig for distant spectators. Every copy gets
// independent bones and a separate mixer. Geometry stays in the asset cache.
export function extraWalker(g,index) {
  const source=g.scene
  const clone=source.clone(true)
  const originals=[], copies=[]
  source.traverse(node=>originals.push(node))
  clone.traverse(node=>copies.push(node))
  const paired=new Map(originals.map((o,i)=>[o,copies[i]]))
  const materials=[]
  for (const node of originals) {
    const twin=paired.get(node)
    if(node.isSkinnedMesh) {
      twin.skeleton=node.skeleton.clone()
      twin.skeleton.bones=node.skeleton.bones.map(b=>paired.get(b))
      twin.bind(twin.skeleton,node.bindMatrix)
    }
    if(node.isMesh && node.material?.color) {
      twin.material=node.material.clone()
      twin.material.color.offsetHSL((index+1)*.16,0,-.04*index)
      materials.push(twin.material)
    }
  }
  const mixer=new T.AnimationMixer(clone)
  const clip=g.animations.find(a=>a.name==='walk')||g.animations[0]
  mixer.clipAction(clip).play()
  clone.scale.multiplyScalar(.9+.035*index)
  clone.visible=false
  mixer.update(index*.32)
  return {clone,mixer,dispose(){
    clone.removeFromParent()
    clone.traverse(o=>o.skeleton?.dispose())
    mixer.stopAllAction()
    for(const m of materials)m.dispose()
  }}
}
