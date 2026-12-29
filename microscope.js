import { known } from './scouting.js'
import { position } from './commanders.js'
import { sitePoint } from './skirmish.js'
import {
  T,
  renderer,
  software,
  mesh,
  mat,
  flat,
  halo,
  model,
  ball,
  tube,
  batch,
  sphere,
  lights,
  dispose,
  roughSphere,
  erythrocyte,
  particles,
  rand,
  PI,
  membrane,
} from './graphics.js'
import { sites, cells, germs } from './data.js'

const channel = (x) => 3.5 + 0.36 * Math.sin(x * 0.52)
const clamp = T.MathUtils.clamp

function environment(scene, index) {
  const site = sites[index],
    seam = []
  const tissue = new T.Group(),
    wall = new T.Group()
  scene.add(tissue)
  tissue.add(wall)
  const healed=new T.Group()
  tissue.add(healed)
  for(let j=-1;j<=1;j++){
    const points=Array.from({length:13},(_,k)=>[(k-6)*.22,.31+.025*Math.sin(k+j),.09*Math.cos(k*1.4)+.11*j])
    tube(healed,points,.046,mat(0xffccbd,{transparent:true,opacity:.77}),22)
  }
  healed.position.set(-.5,.09,-3.6)
  let base = new T.Color(site.color).multiplyScalar(0.48).add(new T.Color(0x110f25))
  scene.background = base.clone().multiplyScalar(0.09)
  scene.fog = new T.FogExp2(0x150c22, 0.009)
  const floor = mesh(tissue, new T.PlaneGeometry(95, 75), flat(0x140e22), 0, -0.58, 0)
  floor.rotation.x = -PI / 2
  const tile = [],
    nuclei = [],
    rim = [],
    cliffs = [],
    cilia = [],
    blood = []
  for (let i = -9; i <= 9; i++)
    for (let j = -10; j <= 10; j++) {
      let x = i * 1.69 + (j % 2) * 0.84 + rand(-0.18, 0.18),
        z = j * 1.51 + rand(-0.13, 0.13)
      if (Math.abs(z - channel(x)) < 1.12) continue
      tile.push([x, -0.48, z, rand(0.96, 1.21), rand(0.41, 0.55), rand(0.91, 1.16), 0, rand(0, 6)])
      nuclei.push([x + 0.1, -0.15, z, 0.43, 0.13, 0.33])
    }
  batch(tissue, roughSphere(2, software?7:10), membrane(base), tile)
  batch(tissue, sphere(8), membrane(base.clone().multiplyScalar(0.44)), nuclei)
  for (let i = -40; i <= 40; i++) {
    const x = i * 0.42
    for (let sign of [-1, 1])
      rim.push([x, -0.19, channel(x) + 1.19 * sign, 0.43, 0.41, 0.25, 0, rand(-0.3, 0.3)])
  }
  batch(tissue, roughSphere(2, 10), membrane(0x962336, 1), rim)
  for (let i = -29; i <= 29; i++) {
    let x = i * 0.57
    const gap = Math.abs(x) < 1.36
    for (let j = 0; j < 3; j++) {
      const layer = gap && j < 2 ? seam : cliffs
      let h = rand(0.62, 1.38) + j * 0.56,
        z = -6.35 - j * 0.9
      if (index === 5) layer.push([x, h * 0.46, z, 0.32, h * 0.97, 0.4, 0, 0, rand(-0.2, 0.2)])
      else if (index === 4) layer.push([x, h * 0.58, z, h * 0.76, h * 0.76, h * 0.76])
      else layer.push([x, h * 0.46, z, 0.74, h * 0.61, 0.82])
      if (index === 1 || index === 4)
        for (let k = 0; k < 6; k+=software?2:1)
          cilia.push([
            x + 0.09 * k,
            h * 1.16,
            z + 0.54,
            0.036,
            rand(0.43, 0.83),
            0.036,
            0,
            0,
            rand(-0.2, 0.2),
          ])
    }
  }
  batch(wall, roughSphere(3, software?8:12), membrane(base.clone().multiplyScalar(1.8)), cliffs)
  const seal = batch(wall, roughSphere(3, 12), membrane(base.clone().multiplyScalar(1.8)), seam)
  const brush = cilia.length && batch(wall, sphere(6), 0xeeadc6, cilia)
  if (index === 2) {
    for (let i = -3; i <= 3; i++) {
      let x = i * 3
      ball(wall, 0xfce3c8, x, 2, -8.3, 1.46, 2.3, 1.18, 22)
      ball(wall, 0xf2d0c6, x - 0.4, 3.5, -8.1, 0.81, 0.85, 1.04)
    }
  }
  if (index === 3) {
    let iris = ball(wall, 0x248eb2, 0, 0.4, -9, 5.6, 1.05, 3.81, 48)
    iris.rotation.x = 0.36
    ball(wall, 0x031023, 0, 1.48, -9, 2.26, 0.68, 1.62, 32).rotation.x = 0.36
    for (let i = 0; i < 60; i++) {
      const a = i * 0.105
      tube(
        wall,
        [
          [2 * Math.cos(a), 1.7 - 0.45 * Math.sin(a), -9 + 1.52 * Math.sin(a)],
          [4.8 * Math.cos(a), 1.02 - 1.04 * Math.sin(a), -9 + 3 * Math.sin(a)],
        ],
        0.039,
        i % 2 ? 0x77ebff : 0x226487,
        5,
      )
    }
  }
  for (let side of [-1, 1]) {
    let poses = []
    for (let j = 0; j < 55; j++)
      poses.push([
        side * rand(9.1, 12.5),
        rand(-0.39, 0.42),
        rand(-6, 3),
        rand(0.58, 1.3),
        rand(0.62, 1.24),
        rand(0.55, 1.23),
      ])
    batch(wall, roughSphere(1, 12), membrane(base.clone().multiplyScalar(1.3)), poses)
  }
  const vessel = new T.Group()
  scene.add(vessel)
  let path = Array.from({ length: 41 }, (_, i) => [i - 20, -0.08, channel(i - 20)])
  tube(
    vessel,
    path.map(([x, y, z]) => [x, y - 1.98, z]),
    2.08,
    0x4e0a21,
    96,
  ).scale.y = 0.36
  for (let side of [-1, 1]) {
    tube(
      vessel,
      path.map(([x, y, z]) => [x, 0.01, z + side * 1.09]),
      0.087,
      0xe05157,
      95,
    )
    tube(
      vessel,
      path.map(([x, y, z]) => [x, 0.23, z + side * 1.1]),
      0.026,
      flat(0xf76d67, 0.77),
      95,
    )
  }
  const reds = new T.InstancedMesh(erythrocyte(), membrane(0xbc1029, 1), software?56:76)
  scene.add(reds)
  reds.frustumCulled = false
  for (let i = 0; i < reds.count; i++)
    blood.push([rand(-17, 17), rand(-0.79, 0.79), rand(0.16, 0.28), rand(1.4, 2.4), rand(0.18, 0.54)])
  let body = new T.Object3D()
  // The cutaway closes around the camera during the intravascular view.
  const lumen = new T.Group()
  scene.add(lumen)
  const lining = new T.ShaderMaterial({
    uniforms: { tick: { value: 0 } },
    side: T.BackSide,
    vertexShader: `varying vec2 tex;varying vec3 p;uniform float tick;void main(){
   tex=uv;
   vec3 inflated=position+normal*.048*sin(18.*uv.x-tick*7.3);
   p=(modelViewMatrix*vec4(inflated,1.)).xyz;gl_Position=projectionMatrix*vec4(p,1.);
  }`,
    fragmentShader: `varying vec2 tex;varying vec3 p;uniform float tick;
  void main(){
   float a=tex.y*6.2831853,x=tex.x*155.;
   float tissue=sin(12.*a+1.7*sin(x*.3))+sin(19.*a-x*.51)+sin(25.*a+2.*cos(x*.35));
   float fold=sin(x+.6*tissue)+.38*sin(2.2*x+a*4.);
   float pulse=pow(.5+.5*cos(1.3*x-tick*3.),5.);
   float glow=.52+.055*tissue+.13*fold+pulse*.1+.22*cos(a-1.);
   vec3 c=mix(vec3(.035,.001,.012),vec3(.63,.025,.042),glow*glow);
   c=mix(c,vec3(.056,.001,.009),smoothstep(2.,11.,length(p)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,
  })
  tube(
    lumen,
    path.map(([x, , z]) => [x, 0.48, z]),
    1.32,
    lining,
    140,
  )

  const breach = halo(tissue, 0, 0.16, -4.7, 6, 0xff341a, 0.88)
  const injury = halo(tissue, 0, 0.12, -1, 12, 0xff3820, 0.53)
  const debris = batch(
    tissue,
    roughSphere(5, 8),
    membrane(0xad3240, 1),
    Array.from({ length: 80 }, () => [
      rand(-3, 3),
      rand(0.08, 0.32),
      rand(-5, -1),
      rand(0.06, 0.28),
      0.13,
      0.18,
    ]),
  )
  debris.frustumCulled = false
  // Smooth scattering lobes. Integrate a Gaussian density along the
  // camera ray through each sphere instead of drawing a flat glow sprite.
  for (const [x,y,z,r,color] of [[-3,2,-3.7,4.4,0x5389be],[2,.8,3.5,3.4,0xbc4049]]) {
    const scatter = new T.ShaderMaterial({
      uniforms:{hue:{value:new T.Color(color)}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,
      vertexShader:`varying vec3 local;varying vec3 eye;
        void main(){local=position;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 local;varying vec3 eye;uniform vec3 hue;
        void main(){vec3 d=normalize(local-eye);float nearPoint=max(0.,-dot(eye,d));
        vec3 p=eye+d*nearPoint;float density=exp(-3.*dot(p,p));
        float span=max(0.,length(local-eye)-nearPoint);
        gl_FragColor=vec4(hue,.16*density*min(1.,span));}`,
    })
    const haze=ball(tissue,scatter,x,y,z,r,r,r,16)
    haze.renderOrder=3
  }
  const dust = particles(scene)
  return (t, inside, region, lensX) => {
    tissue.visible = vessel.visible = !inside
    lumen.visible = inside
    healed.visible=!!region.scar
    if(healed.visible)healed.scale.x=Math.min(1.5,.32+region.scar*.025)
    breach.scale.setScalar(0.08 * region.wound)
    injury.scale.setScalar(0.16 * region.inflammation)
    debris.count = Math.round(region.damage * 0.8)
    seal.scale.set(1 - 0.009 * region.wound, 1 - 0.009 * region.wound, 1)
    if (brush) brush.position.x = 0.16 * Math.sin(t * 3)
    lining.uniforms.tick.value = t
    dust.position.set(Math.sin(t * 0.08) * 4, 0.46 * Math.sin(t * 0.6), Math.sin(t * 0.15))
    blood.forEach(([x, z, r, s, y], i) => {
      x = ((x + 17 + t * s) % 34) - 17
      body.position.set(x, inside ? y * 2 - 0.15 : y, channel(x) + z)
      body.rotation.set(0.25 * Math.sin(x + i), i, 0.45 * Math.sin(i + t * 1.2))
      // Fade traffic around the optic so a single red cell cannot cover the lens.
      const near = Math.abs(x - lensX)
      const radius=inside ? r * clamp((near - .72) / .86,0,1) : r
      const stretch=1+.18*Math.sin(x*.71-t*2+i)
      body.scale.set(radius*stretch,radius/Math.sqrt(stretch),radius/Math.sqrt(stretch))
      body.updateMatrix()
      reds.setMatrixAt(i, body.matrix)
    })
    reds.instanceMatrix.needsUpdate = true
  }
}

// All motion is sampled from the simulation clock, including paused frames.
// Enlarged activity markers use different silhouettes as well as color.
const sentinels = {
  helper:[0x84d6fa,.86,7], regulatory:[0xad8ffa,.83,5], plasma:[0xffcb67,.95,12],
  mystery:[0xcaa7ff,.86,9],
  pollen: [0xffbf45, .52, 12],
  mast: [0xe290ff, .95, 19],
  eosinophil: [0xff946f, .92, 24],
  atypical: [0x9de47b, .92, 8],
  nk: [0x95d8fa, .91, 7],
  dendritic: [0xffd4b4, .7, 8],
  platelet: [0xffbd9f, .78, 0],
}
function specimen(key) {
  if (!Object.hasOwn(sentinels,key)) return model(key)
  const [color,r,n] = sentinels[key]
  const group = new T.Group()
  const shell = membrane(color, 2)
  mesh(group, roughSphere(n + 1, 16), shell).scale.set(r, key === 'platelet' ? .26 : r, r)
  if(key==='eosinophil') for(const side of [-1,1]) ball(group,0x904292,.32*side,.42,.48,.34)
  for (let j=0;j<n;j++) {
    const y=1-2*(j+.5)/n, a=2.39996*j, radial=Math.sqrt(1-y*y)
    const x=radial*Math.cos(a), z=radial*Math.sin(a)
    if(key==='dendritic') {
      tube(group, [[.45*x,.45*y,.45*z],[x+.14,y,z],[1.65*x,1.65*y,1.65*z]],.066,shell,7)
    } else {
      const dot = key==='mast' ? 0x7633a3 : key==='nk' ? 0x347ebd : 0xffdd70
      ball(group,dot,x*r,y*r,z*r,key==='pollen'?.105:.15,undefined,undefined,8)
    }
  }
  return group
}

// Separate illustrative scale. Two binding tips dock on matching surface sites.
// This rendering does not create an order or change clearance in the simulation.
function bindingScene(key) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x080f22)
  lights(scene)
  const antibody = new T.Group()
  scene.add(antibody)
  const color = germs[key][2]
  ball(scene,color,0,-4.46,0,4,3.3,4,42)
  for (let j=0;j<54;j++) {
    const a = j*2.4, r = .95 + (j%17)*.15
    const x = r*Math.cos(a), z = r*Math.sin(a)
    const y = -4.46 + 3.3*Math.sqrt(1-r*r/16)
    ball(scene,color,x,y,z,.19,.24,.19,9)
  }
  for (const sign of [-1,1]) {
    const sx = sign*.69
    tube(antibody,[[sign*.1,1.3,0],[sign*.1,.56,0],[sign*.19,.23,0],[sx,-.49,0]],.119,mat(0xffcd64))
    tube(antibody,[[sign*.5,.16,0],[sign*.71,-.12,0],[sign*.86,-.38,0]],.082,mat(0xffefad))
    ball(antibody,0xffe8a0,sx,-.5,0,.16,.1,.15)
    ball(scene,color,sx,-1.05,0,.14,.3,.14)
    ball(scene,0x42e6d8,sx,-.73,0,.14,.14,.14)
  }
  return { scene, antibody, key }
}

const orientations = new WeakMap()
export function microscope(el, prefs = {}) {
  const camera = new T.PerspectiveCamera(43, 1, 0.04, 80)
  const events = new AbortController()
  let scene,
    animate,
    current,
    drag,
    binding,
    yaw = orientations.get(el)?.yaw || 0,
    pitch = orientations.get(el)?.pitch || 0
  const aim = new T.Vector3(0,.6,0)
  let range = 13.4, previousFrame
  const actors = new Map()
  function pointer(name, fn) {
    el.addEventListener(name, fn, { signal: events.signal })
  }
  pointer('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId)
    drag = e
  })
  pointer('lostpointercapture', () => (drag = null))
  pointer('pointermove', (e) => {
    if (drag?.pointerId !== e.pointerId) return
    yaw = clamp(yaw - (e.clientX - drag.clientX) * 0.006, -0.85, 0.85)
    pitch = clamp(pitch + (e.clientY - drag.clientY) * 0.005, -0.34, 0.75)
    drag = e
  })

  function reset() {
    if (scene) dispose(scene)
    actors.clear()
    if (binding) dispose(binding.scene)
    binding = null
    aim.set(0,.6,0)
    range = 13.4
  }
  function actor(id, key, size, x, y, z, phase) {
    let unit = actors.get(id)
    if (!unit) {
      unit = specimen(key)
      actors.set(id, unit)
      scene.add(unit)
    }
    unit.visible = true
    unit.position.set(x, y, z)
    unit.rotation.set(0.23 * Math.sin(phase), phase * 0.38, 0.34 * Math.cos(phase))
    unit.scale.setScalar(size)
  }

  let rim,relief,previousAlert=0,reliefAt=-10
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function update(t, dt, sim, index, vessel, follow = null, lens = 'field') {
    const now = performance.now()
    const motion=prefs.motion && !reduced.matches
    const blend = !motion || !previousFrame ? 1 : 1 - Math.exp(-.009*(now-previousFrame))
    previousFrame = now
    const local = sim.regions[index]
    const region = known(local) ? local : {...local,key:'mystery'}
    if (current !== index) {
      reset()
      current = index
      scene = new T.Scene()
      lights(scene)
      rim=new T.DirectionalLight(0xff6652,0)
      rim.position.set(-5,1,-3)
      relief=new T.DirectionalLight(0x8cffe8,0)
      relief.position.set(1,3,-3)
      scene.add(rim,relief)
      animate = environment(scene, region.site)
    }
    if(previousAlert>=3 && sim.alert<3)reliefAt=t
    previousAlert=sim.alert
    relief.intensity=motion?Math.max(0,1-(t-reliefAt)/2.5)*1.75:0
    rim.intensity=Math.min(2.6,(sim.alert>=3?1:0)+region.damage*.02+region.inflammation*.015)
    const transitX = o => -3.1 + 9 * (sim.time + sim.fraction - o.depart) / (o.arrive - o.depart)
    const lensX = follow && vessel ? transitX(follow) - 2.1 : -5 + .28 * Math.sin(t*.27)
    animate(t, vessel, region, lensX)
    for (const unit of actors.values()) unit.visible = false
    camera.aspect = innerWidth / innerHeight
    camera.fov = vessel ? 68 : 43
    camera.updateProjectionMatrix()
    if (!vessel && lens === 'binding' && region.key && !region.prime) {
      if (binding?.key !== region.key) {
        if (binding) dispose(binding.scene)
        binding = bindingScene(region.key)
      }
      const approach = motion ? Math.max(0, Math.cos(t*1.25)) : 0
      binding.antibody.position.y = .78*approach
      binding.antibody.rotation.y = .34*approach
      camera.position.setFromSphericalCoords(6.2/Math.min(1,camera.aspect),PI/2-.11-pitch*.5,yaw)
      camera.lookAt(0,0,0)
      renderer.render(binding.scene,camera)
      return
    }
    if (vessel) {
      const x = lensX
      camera.position.set(x, 0.52, channel(x))
      camera.lookAt(x + 3, 0.5 - pitch, channel(x + 3) + yaw)
    } else {

      // A resident macrophage surveys the tissue between responses.
      actor(
        'resident',
        'macro',
        0.72,
        -2.3 + 1.4 * Math.sin(t * 0.18),
        0.73,
        0.6 + Math.cos(t * 0.23),
        t * 0.4,
      )
      if (region.key && region.prime>0 && region.presentation<25)
        actor('sentinel','dendritic',.55,2.45,.84,-2+region.presentation*.16,t*.32)
      if(region.adaptive?.helper>18)actor('helper','helper',.54,1.2,.71,1.4,t*.36)
      if(region.adaptive?.plasma>10)actor('plasma','plasma',.68,-1.8,.76,1.2,t*.25)
      if(region.regulatory>13)actor('regulatory','regulatory',.53,.2,.68,1.55,t*.37)
      if (region.eosinophils>4)
        actor('eos','eosinophil',.61,1.42*Math.sin(t*.38),.66,-1.45+Math.cos(t*.36),t*.39)
      if (region.atypical>0)
        actor('atypical','atypical',.72,0,.34,-2.35,t*.14)
      if (region.nk>4)
        actor('nk','nk',.57,1.34*Math.sin(t*.55),.83,-2.35+Math.cos(t*.55),t*.62)
      if (region.mast>2)
        actor('mast','mast',.58,2.34,.72,-1.3,.1*t)
      for (let j=0;j<Math.ceil((region.pollen||0)/12);j++)
        actor('pollen'+j,'pollen',.53,-2.4+j*.84,.9+.2*Math.sin(j+t),-3+.5*Math.cos(j+t*.4),j+t*.45)
      for (let j=0;j<Math.ceil(region.wound/5);j++)
        actor('platelet'+j,'platelet',.29,Math.cos(j*2.4)*.65,.38+.07*Math.sin(t+j),-4.3+.57*Math.sin(j*2.4),j+t*.24)
      if(region.key){
        const viral=['rhino','adeno','noro','flu'].includes(region.key)
        let serial=0
        for(const f of region.fronts || [{p:sitePoint(region),mass:region.load}]){
          const [x,z]=f.p
          const concealed=viral && region.hiddenCells && !(sim.directive?.site===index && sim.directive.mode===1 && sim.energy>=1)
          if(viral && !region.latent)actor('infected'+serial,'infected',.72,x,.25,z,t*.15)
          const count=region.key==='parasite'||concealed?1:Math.max(1,Math.ceil(f.mass*.2))
          for(let j=0;j<count;j++){
            const angle=j*2.4+t*.06,rad=Math.sqrt(j)*.48
            const scale=region.key==='parasite'?.82:concealed?.13:.34
            actor(region.key+serial++,region.key,scale,x+rad*Math.cos(angle),
              concealed?.39:.54+.1*Math.sin(j+t),z+rad*Math.sin(angle),angle)
          }
        }
      }
    }
    let n = 0
    for (const order of sim.orders) {
      const { depart, arrive, until, type, to } = order
      if (to !== index || sim.time < depart || sim.time >= until || vessel !== sim.time < arrive)
        continue
      const key = cells[type].key
      if (vessel) {
        const x = transitX(order)
        actor(order, key, 0.38, x, 0.65, channel(x) + 0.38 * Math.sin(t + n), t)
      } else {
        const f = clamp((sim.time + sim.fraction - arrive) / Math.min(2, (until - arrive) * 0.22), 0, 1)
        const a = order.id * 2.4 + t * 0.24,
          r = 1.65 + 0.88 * Math.sin(order.id + t * 0.37)
        actor(
          order,
          key,
          type === 2 ? 0.41 : 0.59,
          r * Math.cos(a),
          .68 + .12 * Math.cos(a*3) + Math.sin(f*PI)*.79,
          3.5 + f * (r * Math.sin(a) - 4.8),
          t + order.id,
        )
        const cell=actors.get(order)
        const dest=order.xy||position(order,sim.time+sim.fraction)
        if(dest)cell.position.set(dest[0]*f,.66+Math.sin(f*PI)*.85,3.5+f*(dest[1]-3.5))
        if(order.contact>=0 && order.impact && region.key && f===1){
          const strike=motion?Math.pow(Math.max(0,Math.sin(t*4+order.id)),4):0
          cell.position.x+=(order.impact[0]-cell.position.x)*strike*.58
          cell.position.z+=(order.impact[1]-cell.position.z)*strike*.58
          cell.scale.multiplyScalar(1+.18*strike)
          if(strike>.25)actor('hit'+order.id,'platelet',strike*.23,order.impact[0],.96,order.impact[1],t)
        }
        const squeeze=motion?Math.sin(f*PI):0
        cell.scale.x*=1-.35*squeeze
        cell.scale.z*=1+.46*squeeze
      }
      n++
    }
    // A representative engulfment cycle. Only active phagocytes close on
    // the target. The shared simulation, never the renderer, clears the load.
    if(!vessel && region.key && !region.latent && region.load>0){
      const victim=actors.get(region.key+'0')
      const hunter=sim.orders.find(o=>o.type===1 && o.arrive<=sim.time && o.to===index && o.contact===0)
      const cell=actors.get(hunter||'resident')
      if(cell?.visible && victim?.visible){
        const phase=motion?(t*.23)%1:0
        const pull=clamp((phase-.08)*2.8,0,1)*(1-clamp((phase-.68)*3.5,0,1))
        cell.position.lerp(victim.position,pull*.85)
        cell.scale.multiplyScalar(1+.16*pull)
        victim.scale.multiplyScalar(1-.97*clamp((phase-.38)*6,0,1)*(1-clamp((phase-.84)*7,0,1)))
      }
    }
    // Follow the same order through vessel exit and into the tissue.
    const target = lens==='resident' ? 'resident' : lens==='pathogen' ? region.key+'0' : null
    const tracked = actors.get(follow || target)
    if (!vessel && !follow) {
      const close = tracked?.visible
      const point = close ? tracked.position : new T.Vector3(0,.6,0)
      aim.lerp(point,blend)
      const distance = !close ? 13.4 : lens==='resident' ? 4.7 : 2.65
      range += (distance-range)*blend
      const drift = motion && !close ? .045*Math.sin(t*.16) : 0
      camera.position.setFromSphericalCoords(range/Math.max(.61,Math.min(1,camera.aspect)),
        PI/2-.56-pitch,yaw+drift)
      camera.position.add(aim)
      camera.lookAt(aim)
    }
    if (follow && tracked?.visible) {
      const p = tracked.position
      if (vessel) {
        camera.position.set(lensX, .56 + pitch * .3, channel(lensX) + yaw * .35)
      } else {
        const distance = 5.5 / Math.min(1, Math.max(.58, camera.aspect))
        camera.position.setFromSphericalCoords(distance, Math.PI / 2 - .46 - pitch, yaw)
        camera.position.add(p)
      }
      camera.lookAt(p)
      for (const unit of actors.values()) {
        if (unit !== tracked && unit.position.distanceTo(camera.position) < 1) unit.visible = false
      }
    }
    for (const [id, unit] of actors) {
      if (!unit.visible) {
        dispose(unit)
        actors.delete(id)
      }
    }
    renderer.render(scene, camera)
  }
  function project(v){
    const p=v.clone().project(camera)
    return [Math.round((p.x+1)*innerWidth/2),Math.round((1-p.y)*innerHeight/2)]
  }
  return {
    update,
    screen(o){
      const actor=actors.get(o)
      return actor?.visible?project(actor.position):null
    },
    project([x,z]){return project(new T.Vector3(x,.66,z))},
    ground([x,y]){
      const ray=new T.Raycaster()
      ray.setFromCamera({x:x*2/innerWidth-1,y:1-y*2/innerHeight},camera)
      const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-.66),new T.Vector3())
      if(!point)return null
      return [point.x,point.z].map(n=>Math.round(clamp(n,-6,6)*10)/10)
    },
    dispose() {
      orientations.set(el, { yaw, pitch })
      events.abort()
      reset()
    },
  }
}
