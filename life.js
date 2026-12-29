import { stature,yearsOld } from './lifetime.js'
import { homePrint } from './juniper.js'
import { appearance, precipitation } from './appearance.js'
import { posture } from './care.js'
import { venues, extraWalker } from './venues.js'
import { stride as paceOf } from './lifestyle.js'
import { weather } from './climate.js'
import { T, V, renderer, mesh, ball, flat, dispose, software, PI } from './graphics.js'
import { height, makeTerrain } from './terrain.js'
import { moving } from './simulation.js'
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js'
import { KTX2Loader } from './vendor/loaders/KTX2Loader.js'
import { MeshoptDecoder } from './vendor/libs/meshopt_decoder.module.js'
import { sound } from './audio.js'

const assets = new Map()
function asset(name) {
  if (!assets.has(name))
    assets.set(
      name,
      loadAsset(name).catch((e) => {
        assets.delete(name)
        throw e
      }),
    )
  return assets.get(name)
}
async function loadAsset(name) {
  const ktx = new KTX2Loader().setTranscoderPath('./vendor/libs/basis/').detectSupport(renderer)
  try {
    return await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .setKTX2Loader(ktx)
      .loadAsync('./assets/' + name + '.glb')
  } finally {
    ktx.dispose()
  }
}
// Two-link arm pose using the rig's actual shoulder, elbow and wrist.
function reach(root, side, target, weight) {
  const shoulder = root.getObjectByName('upperarm_' + side),
    elbow = root.getObjectByName('forearm_' + side),
    hand = root.getObjectByName('hand_' + side)
  const base = shoulder.getWorldPosition(V()),
    end = root.localToWorld(V(...target)),
    axis = end.clone().sub(base)
  const a = base.distanceTo(elbow.getWorldPosition(V())),
    b = hand.getWorldPosition(V()).distanceTo(elbow.getWorldPosition(V()))
  const dist = T.MathUtils.clamp(axis.length(), Math.abs(a - b) + 0.001, a + b - 0.001)
  axis.normalize()
  const u = (dist * dist + a * a - b * b) / (2 * dist)
  const down = V(side === 'L' ? 0.35 : -0.35, -1, 0.2).applyQuaternion(
    root.getWorldQuaternion(new T.Quaternion()),
  )
  const bend = down.addScaledVector(axis, -down.dot(axis)).normalize()
  const pivot = base
    .clone()
    .addScaledVector(axis, u)
    .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - u * u)))
  function aim(bone, child, point) {
    let from = bone.getWorldPosition(V()),
      rot = bone.parent.getWorldQuaternion(new T.Quaternion()).invert()
    const unit = (p) => p.sub(from).applyQuaternion(rot).normalize()
    let q = new T.Quaternion().setFromUnitVectors(unit(child.getWorldPosition(V())), unit(point))
    bone.quaternion.slerp(q.multiply(bone.quaternion), weight)
  }
  aim(shoulder, elbow, pivot)
  aim(elbow, hand, end)
}

export function observe(el, report, prefs={motion:true}) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.055, 215)
  const hemi = new T.HemisphereLight(0xfffaff, 0x8ca087, 1.56)
  const sun = new T.DirectionalLight(0xffedbf, 2.12)
  sun.position.set(-32, 46, 24)
  scene.add(hemi, sun)
  const sky = mesh(
    scene,
    new T.SphereGeometry(170, 32, 25),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { horizon: { value: new T.Color(0xffe9be) }, top: { value: new T.Color(0x4ca4d3) } },
      vertexShader:
        'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir;uniform vec3 horizon;uniform vec3 top;void main(){
  vec3 n=normalize(dir);float solar=max(0.,dot(n,normalize(vec3(-.55,.32,-.85))));
  vec3 col=mix(horizon,top,smoothstep(-.15,.66,n.y))+vec3(1.,.79,.45)*pow(solar,25.)*.39;
  col+=vec3(1.,.8,.49)*smoothstep(.998,.9987,solar);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  }`,
    }),
  )
  scene.fog = new T.FogExp2(0xd8ebe0, 0.015)
  const landscape = new T.Group()
  scene.add(landscape)
  const terrain = makeTerrain(landscape)
  const forest=[]
  const viewVolume=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere()
  // Only send visible tree transforms to the GPU. Near trees use the
  // licensed meshes. Distant trees share small crown and trunk batches.
  function updateTrees() {
    camera.updateMatrixWorld()
    viewVolume.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const {items,near,crowns,trunks} of forest) {
      let n=0,f=0
      for(const item of items) {
        bounds.center.copy(item.center)
        bounds.radius=item.radius
        if(!viewVolume.intersectsSphere(bounds)) continue
        const distance=camera.position.distanceToSquared(item.center)
        if(distance<(software?11:25)**2) {
          for(const part of near)part.mesh.setMatrixAt(n,part.poses[item.i])
          n++
        } else {
          crowns.setMatrixAt(f,item.crown)
          trunks.setMatrixAt(f,item.trunk)
          f++
        }
      }
      for(const part of near) {
        part.mesh.count=n
        part.mesh.instanceMatrix.needsUpdate=true
      }
      for(const group of [crowns,trunks]){
        group.count=f
        group.instanceMatrix.needsUpdate=true
      }
    }
  }
  const activityStage=venues(scene)
  const walkers=[]
  let expression
  const joints=[]
  const restoreJoints=()=>{for (const [joint,rest] of joints)joint.quaternion.copy(rest)}
  const rain=precipitation(scene,software)
  if (!software) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 0.5, far: 145 })
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias = -0.00026
    sun.shadow.normalBias = 0.025
  }
  const fill = new T.DirectionalLight(0xd9edff, 0.85)
  scene.add(fill)
  const room = new T.Group()
  scene.add(room)
  const keepsakes=homePrint(room)
  const lamp = new T.PointLight(0xffac64, 2, 4)
  lamp.position.set(-0.96, 1.15, -0.9)
  room.add(lamp)
  box(room, 0x835437, 0, -0.16, 0, 11, 0.29, 11)
  for (let i = -5; i <= 5; i++) {
    box(room, i % 2 ? 0x69452a : 0x795539, i, 0, 0, 0.992, 0.035, 11)
    box(room, i % 2 ? 0x74412a : 0x805237, 0, 0.38 * i + 1.94, -2.85, 11, 0.37, 0.16)
  }
  box(room, 0x944f43, 0, 0.023, 0, 3.2, 0.04, 3.15)
  box(room, 0x643d29, -0.92, 0.34, -0.86, 0.67, 0.67, 0.67)
  box(room, 0x9f7154, -0.92, 0.7, -0.86, 0.72, 0.06, 0.72)
  ball(room, flat(0xffec99), -0.92, 0.99, -0.86, 0.18, 0.22, 0.18)
  const actor = new T.Group(),
    bed = new T.Group(),
    picnic = new T.Group()
  scene.add(actor, bed, picnic)
  const shadow = mesh(scene, new T.CircleGeometry(1, 24), flat(0x112326, 0.29))
  shadow.rotation.x = -PI / 2
  shadow.scale.set(0.47, 0.31, 1)
  function box(g, c, x, y, z, w, h, d) {
    return mesh(g, new T.BoxGeometry(w, h, d), c, x, y, z)
  }
  box(bed, 0x654132, 0, 0.15, 0, 1.1, 0.19, 2.25)
  box(bed, 0x497573, 0, 0.27, 0, 1.05, 0.18, 2.19)
  box(bed, 0xffdfbd, 0, 0.4, -0.8, 0.78, 0.19, 0.46)
  box(bed, 0x265e79, 0, 0.58, 0.33, 0.98, 0.46, 1.4)
  const apple = ball(picnic, 0xcf4024, 0, 0, 0, 0.064, 0.067, 0.064)
  box(apple, 0x532818, 0, 1, 0, 0.08, 0.32, 0.1)
  let model,
    mixer,
    actions,
    pose,
    drag,
    distance = 3.55,
    orbit = -0.62,
    tilt = 0.19,
    elapsed = 0,
    step = 0,
    loaded = false,
    dead = false,
    angle
  const handlers = new AbortController()
  const listen = (type, fn) => el.addEventListener(type, fn, { signal: handlers.signal })
  listen('pointerdown', (e) => {
    if (e.target !== el) return
    drag = [e.clientX, e.clientY, orbit, tilt]
    el.setPointerCapture(e.pointerId)
  })
  listen('pointermove', (e) => {
    if (drag) {
      orbit = drag[2] - (e.clientX - drag[0]) * 0.012
      tilt = T.MathUtils.clamp(drag[3] + (e.clientY - drag[1]) * 0.008, 0.02, 1.22)
    }
  })
  listen('pointerup', () => (drag = null))
  listen('pointercancel', () => (drag = null))
  listen('wheel', (e) => {
    distance = T.MathUtils.clamp(distance + e.deltaY * 0.003, 2.3, 7)
  })
  let friend, friendMixer, cot
  const clothes=[]
  for (const name of ['hiker', 'wooden-bed', 'young-spruce', 'apple-tree']) {
    asset(name)
      .then((g) => {
        if (dead) return
        if (name === 'hiker') {
          friend = g.scene
          friend.traverse(o=>{
            if(o.isMesh && o.material?.color){
              const base=o.material
              o.material=base.clone()
              clothes.push({o,base})
            }
          })
          for(let i=0;i<(software?2:5);i++){
            const walker=extraWalker(g,i)
            walkers.push(walker)
            scene.add(walker.clone)
          }
          friend.visible = false
          scene.add(friend)
          friendMixer = new T.AnimationMixer(friend)
          friendMixer.clipAction(g.animations.find((a) => a.name === 'look_around')).play()
        } else if (name === 'wooden-bed') {
          cot = g.scene
          cot.position.y = 0.05
          room.add(cot)
        } else {
          const list = terrain.trees.filter((o) => o.fruit === (name === 'apple-tree'))
          const fruit=name==='apple-tree'
          const proxy=(geometry,color)=>{
            const group=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({color,flatShading:true}),list.length)
            group.frustumCulled=false
            group.count=0
            landscape.add(group)
            return group
          }
          const crowns=proxy(fruit?new T.DodecahedronGeometry(.5):new T.ConeGeometry(.5,1,6),fruit?0x75914a:0x285a42)
          const trunks=proxy(new T.CylinderGeometry(.03,.046,1,4),0x563727)
          const near=[]
          const items=list.map(({x,y,z,h,angle},i)=>{
            const width=h*(fruit?.79:.54)
            const crown=new T.Matrix4().makeRotationY(angle).scale(V(width,h*.84,width))
            crown.setPosition(x,y+h*.59,z)
            const trunk=new T.Matrix4().makeScale(h,h*.46,h).setPosition(x,y+h*.23,z)
            return {i,center:V(x,y+.5*h,z),radius:h*.79,crown,trunk}
          })
          forest.push({items,near,crowns,trunks})
          g.scene.updateMatrixWorld()
          g.scene.traverse((source) => {
            if (!source.isMesh) return
            const geo = source.geometry.clone()
            const tree = new T.InstancedMesh(geo, source.material.clone(), list.length)
            const poses=[]
            tree.frustumCulled=false
            tree.count=0
            near.push({mesh:tree,poses})
            const temp = new T.Object3D()
            list.forEach(({ x, y, z, h, angle, fruit }, i) => {
              temp.position.set(x, y, z)
              temp.rotation.y = angle
              temp.scale.setScalar(h / (fruit ? 5.13 : 3.62))
              temp.updateMatrix()
              poses.push(temp.matrix.clone().multiply(source.matrixWorld))
            })
            tree.castShadow = tree.receiveShadow = true
            landscape.add(tree)
          })
          renderer.shadowMap.needsUpdate = true
        }
      })
      .catch((e) => console.error(e))
  }
  asset('sami')
    .then((g) => {
      if (dead) return
      model = g.scene
      expression=appearance(model)
      for(const name of ['head','chest','upperarm_L','upperarm_R','forearm_L','forearm_R','thigh_R']){
        const joint=model.getObjectByName(name)
        if(joint)joints.push([joint,joint.quaternion.clone()])
      }
      actor.add(model)
      mixer = new T.AnimationMixer(model)
      actions = Object.fromEntries(g.animations.map((a) => [a.name, mixer.clipAction(a)]))
      loaded = true
      report('')
    })
    .catch((e) => {
      console.error(e)
      if (!dead) report('Sami’s model could not load. Reopen this view to retry.')
    })
  return {
    update(t, dt, s) {
      if (!loaded) return
      elapsed += dt
      const walking = moving(s) && !s.inCare,
        asleep = s.routine === 'sleep' || !!s.inCare,
        eating = s.routine === 'eat' && !s.inCare,
        rest = s.routine === 'rest'
      const gesture = s.gestureEnd > s.time ? s.gesture : ''
      let h = height(s.x, s.z) + 0.078
      const pace = paceOf(s)
      const stride = walking ? s.fraction * pace * (0.6 + 0.004 * s.body) : 0
      const swimming=s.routine==='swim' && !s.inCare
      const visiting=s.routine==='family' && !s.inCare
      const indoors=s.inCare || asleep || visiting || swimming || s.routine==='clinic' || s.routine==='work' || s.routine==='school'
      const x = indoors ? 0 : s.x + Math.sin(s.face) * stride,
        z = indoors ? 0 : s.z + Math.cos(s.face) * stride
      if (indoors) h = 48
      const facing = indoors?0:s.face
      angle ??= facing
      angle += Math.atan2(Math.sin(facing - angle), Math.cos(facing - angle)) * Math.min(1, dt * 5)
      const growth=stature(s)
      actor.scale.setScalar(growth)
      actor.position.set(x, h, z)
      actor.rotation.set(0, angle, 0)
      if(indoors) angle=0
      activityStage(s,t,x,h,z,angle)
      keepsakes.update(s)
      room.visible = (asleep || visiting) && !s.inCare
      room.position.set(x, h, z)
      if (cot) cot.visible=asleep
      bed.visible = asleep && (!cot || s.inCare)
      bed.position.set(x, h, z)
      const talking = (s.inCare && s.story.visitUntil>s.time) || !asleep && (visiting || ['clinic','sport','meet'].includes(s.routine))
      walkers.forEach(({clone,mixer},i)=>{
        clone.visible=!indoors && (talking || s.routine==='walk' || s.routine==='train')
        if(!clone.visible)return
        const phase=t*.21+2.4*i
        const wx=x+(4+i*.83)*Math.sin(phase), wz=z+(4+i*.83)*Math.cos(phase)
        clone.position.set(wx,height(wx,wz)+.08,wz)
        clone.rotation.y=phase+PI/2
        mixer.update(dt)
      })
      if (friend) {
        friend.visible = talking
        if (talking) {
          const family=visiting || s.inCare
          for(const {o,base} of clothes){
            o.material.color.copy(base.color)
            if(family)o.material.color.multiply(new T.Color(0xffbb84)).offsetHSL(.075,.14,.02)
            if(s.routine==='clinic')o.material.color.offsetHSL(0,-.45,.26)
          }
          friend.scale.setScalar((family?.94:1)*(family||s.inCare||s.routine==='clinic'?1:growth))
          const px = s.inCare?1.05:x + Math.sin(angle + 0.4) * 1.23,
            pz = s.inCare?.48:z + Math.cos(angle + 0.4) * 1.23
          friend.position.set(px, indoors?h:height(px, pz) + 0.08, pz)
          friend.rotation.y = s.inCare?-2:angle + 0.4 + PI
          friendMixer.update(dt)
        }
      }
      shadow.visible = !asleep && !swimming
      shadow.position.set(x, h + 0.005, z)
      picnic.visible = eating
      if (asleep) {
        actor.position.set(x, h + 0.64, z + 0.86)
        actor.rotation.set(-PI / 2, 0, 0)
      }
      const anim = walking
        ? 'walk'
        : asleep || eating || rest || gesture
          ? 'idle'
          : s.routine === 'meet' && s.next - s.time < 12
            ? 'wave'
            : 'look_around'
      if (anim !== pose) {
        if (pose) {
          actions[pose].fadeOut(0.32)
          actions[anim].reset().fadeIn(0.32).play()
        } else actions[anim].reset().play()
        pose = anim
      }
      restoreJoints()
      const signs=posture(s)
      mixer.update(dt * (1-.23*signs.tired-.14*signs.limp) * (asleep ? 0.17 : s.routine === 'work' ? 0.66 : s.routine === 'train' ? 1.4 : 1))

      for(const [joint,rest] of joints)rest.copy(joint.quaternion)
      if (walking && elapsed - step > (s.routine === 'work' ? 0.77 : s.routine === 'train' ? .37 : 0.52)) {
        step = elapsed
        sound('step')
      }
      if (!asleep) {
        const {breath:distress,cold:chills,limp,tired,protect}=signs
        actor.rotation.x = Math.min(.105,Math.max(0,yearsOld(s)-59)*.004)+tired*.089 + distress * .105 + Math.sin(t * (2 + distress * 3)) * (.004 + distress * .024)
        actor.rotation.z = chills*.012*Math.sin(t*19) + (walking ? limp*.059*Math.max(0,Math.cos(t*6.4)):0)
        if(protect && !gesture && !swimming && !rest && !eating)
          reach(actor,'R',[.11,1.01,.2],protect*.8)
        const f = (s.gestureEnd - s.time - s.fraction) / 9
        const w = Math.min(1, Math.max(0, Math.min(f, 1 - f)) * 6)
        if (gesture === 'scratch') reach(actor, 'L', [-0.186, 1.04 + 0.042 * Math.sin(t * 14), 0.19], w)
        if (gesture === 'eye') reach(actor, 'L', [0.08, 1.58, 0.17], w)
        if (gesture === 'cough' || rest) {
          const chest = model.getObjectByName('chest')
          chest.rotateX(gesture ? w * (0.16 + 0.13 * Math.sin(t * 13)) : 0.12)
          reach(actor, 'R', gesture ? [-0.07, 1.45, 0.24] : [0.03, 1.08, 0.21], gesture ? w : 0.92)
        }
        if (swimming) {
          const stroke=t*3.5
          actor.rotation.set(1.21,0,.08*Math.sin(stroke))
          actor.position.set(0,h+.94+.045*Math.cos(stroke),.95*Math.sin(t*.41)-.65)
          for(const [side,sign] of [['L',1],['R',-1]]) {
            reach(actor,side,[.29*sign,1.39+.66*sign*Math.cos(stroke),.46*sign*Math.sin(stroke)],1)
          }
        } else if ((s.routine==='work'||s.routine==='school') && !s.inCare) {
          reach(actor,'L',[.21,.97,.58],.88)
          reach(actor,'R',[-.16,1.08+.14*Math.cos(t*4),.52],.94)
        } else if (s.routine==='sport') {
          const leg=model.getObjectByName('thigh_R')
          if(leg) leg.rotateX(-.55*Math.max(0,Math.sin(t*3)))
        }
        if (eating) {
          const eat = 0.5 + 0.5 * Math.sin(t * 2.6)
          reach(actor, 'R', [-0.155 + 0.1 * eat, 1.15 + 0.31 * eat, 0.34 - 0.13 * eat], 1)
          const hand = model.getObjectByName('hand_R')
          apple.position
            .copy(hand.getWorldPosition(V()))
            .add(V(0.022, 0.081, 0).applyQuaternion(actor.quaternion))
        }
      }
      const day = Math.max(
        0.06,
        Math.min(1, (Math.sin((((s.time % 1440) - 370) * PI) / 750) + 0.08) * 2.8),
      )
      const conditions = weather(s)
      expression.pose(s,t,conditions,indoors,signs,talking)
      rain(t,conditions,indoors,x,h,z,prefs.motion)
      const cloudy = conditions.sky === 'Overcast'
      const warm = conditions.sky === 'Hot'
      sky.material.uniforms.top.value.set(0x08132b).lerp(new T.Color(cloudy ? 0x899ca8 : 0x468fcc), day)
      sky.material.uniforms.horizon.value.set(0x284363).lerp(new T.Color(cloudy ? 0xc4d1d9 : warm ? 0xffbc7c : 0xffe4b1), day)
      scene.fog.color.set(0x0b1a32).lerp(new T.Color(0xd8ebe0), day)
      hemi.intensity = 1 + 1.36 * day
      sun.intensity = 0.25 + (cloudy ? .54 : 1.88) * day
      scene.fog.density = cloudy ? .029 : .015
      const phase = asleep ? 1.68 + orbit : angle + orbit - (talking ? 0.42 : 0) + (s.routine==='work'||s.routine==='school'?1.1:0)
      const target = V(x, h + (asleep ? 0.52 : growth), z)
      const pitch = asleep ? Math.max(0.48, tilt) : tilt
      camera.position
        .copy(target)
        .add(
          V(
            Math.sin(phase) * Math.cos(pitch),
            Math.sin(pitch),
            Math.cos(phase) * Math.cos(pitch),
          ).multiplyScalar(distance),
        )
      camera.aspect = innerWidth / innerHeight
      camera.fov = camera.aspect < 0.8 ? 65 : 48
      camera.updateProjectionMatrix()
      if (talking) target.add(V(Math.sin(angle + 0.4) * 0.6, 0, Math.cos(angle + 0.4) * 0.6))
      fill.position
        .copy(camera.position)
        .sub(target)
        .add(V(0, 1, 0))
      camera.lookAt(target)
      sky.position.copy(camera.position)
      landscape.visible=!indoors
      if(!indoors){
        updateTrees()
        terrain.update(t)
      }
      renderer.render(scene, camera)
    },
    dispose() {
      dead = true
      if (model) {
        restoreJoints()
        expression?.dispose()
        mixer?.stopAllAction()
        model.removeFromParent()
      }
      keepsakes.dispose()
      if (friend) {
        for(const {o,base} of clothes){o.material.dispose();o.material=base}
        friend.scale.setScalar(1)
        friendMixer.stopAllAction()
        friend.removeFromParent()
      }
      for(const walker of walkers)walker.dispose()
      if (cot) cot.removeFromParent()
      terrain.grain.dispose()
      handlers.abort()
      sun.shadow.dispose()
      dispose(scene)
    },
  }
}
