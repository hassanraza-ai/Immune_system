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
    block(work,0x643a26,.35,.91+j*.067,1.16,.9,.055,.16)
    block(work,0x5f392c,0,.66+j*.69,-3.22,2.56,.08,.62)
    for(let k=-3;k<=3;k++)block(work,[0x2e5257,0xa14b2e,0xf0bf6a][(k+j+3)%3],k*.31,.89+j*.69,-3.23,.23,.37,.31)
  }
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
    const active=s.inCare?'clinic':s.routine
    for (const name in groups) groups[name].visible=name===active
    stage.position.set(x,h,z)
    stage.rotation.y=facing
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
