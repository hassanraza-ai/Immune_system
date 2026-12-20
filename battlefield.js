import {
  T,
  V,
  renderer,
  mesh,
  mat,
  flat,
  ring,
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
import { germs, cells } from './data.js'
import { channel, clamp } from './simulation.js'

function environment(scene, game) {
  const { index, site } = game
  const tissue = new T.Group(),
    wall = new T.Group()
  scene.add(tissue)
  tissue.add(wall)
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
  batch(tissue, roughSphere(2, 10), membrane(base), tile)
  batch(tissue, sphere(8), membrane(base.clone().multiplyScalar(0.44)), nuclei)
  for (let i = -40; i <= 40; i++) {
    const x = i * 0.42
    for (let sign of [-1, 1])
      rim.push([x, -0.19, channel(x) + 1.19 * sign, 0.43, 0.41, 0.25, 0, rand(-0.3, 0.3)])
  }
  const rimMesh = batch(tissue, roughSphere(2, 10), membrane(0x962336, 1), rim)
  for (let i = -29; i <= 29; i++) {
    let x = i * 0.57
    let gap = game.lanes.some((l) => Math.abs(x - l) < 1.36)
    for (let j = 0; j < 3; j++) {
      if (gap && j < 2) continue
      let h = rand(0.62, 1.38) + j * 0.56,
        z = -6.35 - j * 0.9
      if (index === 5) cliffs.push([x, h * 0.46, z, 0.32, h * 0.97, 0.4, 0, 0, rand(-0.2, 0.2)])
      else if (index === 4) cliffs.push([x, h * 0.58, z, h * 0.76, h * 0.76, h * 0.76])
      else cliffs.push([x, h * 0.46, z, 0.74, h * 0.61, 0.82])
      if (index === 1 || index === 4)
        for (let k = 0; k < 6; k++)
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
  batch(wall, roughSphere(3, 12), membrane(base.clone().multiplyScalar(1.8)), cliffs)
  if (cilia.length) batch(wall, sphere(6), 0xeeadc6, cilia)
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
  const reds = new T.InstancedMesh(erythrocyte(), membrane(0xbc1029, 1), 76)
  scene.add(reds)
  reds.frustumCulled = false
  for (let i = 0; i < reds.count; i++)
    blood.push([rand(-17, 17), rand(-0.79, 0.79), rand(0.19, 0.34), rand(1.4, 2.4), rand(0.18, 0.54)])
  let body = new T.Object3D()
  let gates = []
  for (let x of game.lanes) {
    const g = new T.Group()
    tissue.add(g)
    g.position.set(x, 0.14, -5.26)
    halo(g, 0, 0, 0, 4, 0xff351f, 0.99)
    ring(g, 1.06, 0xff6b43, 0.062)
    for (let i = 0; i < 2; i++)
      for (let dir of [-1, 1]) {
        const o = mesh(
          g,
          new T.BoxGeometry(0.55, 0.048, 0.118),
          flat(0xffbb8a),
          dir * 0.225,
          0.04,
          i * 0.37 - 0.27,
        )
        o.rotation.y = 0.56 * dir
      }
    gates.push(g)
  }
  for (let h of game.hosts) {
    let cell = new T.Group()
    tissue.add(cell)
    h.mesh = cell
    cell.position.set(h.x, 0, h.z)
    ball(
      cell,
      mat(0x84c9c9, { transparent: true, opacity: 0.73, roughness: 0.18 }),
      0,
      0.23,
      0,
      0.65,
      0.51,
      0.65,
      18,
    )
    ball(cell, 0x377590, 0, 0.23, 0, 0.39, 0.34, 0.39)
    ring(cell, 0.69, 0x86ffe8, 0.037, 0.73).position.y = 0.1
    halo(cell, 0, 0.06, 0, 2, 0x35e7d4, 0.49)
  }
  // The cutaway closes around the camera during the intravascular view.
  const lumen = new T.Group()
  scene.add(lumen)
  const lining = new T.ShaderMaterial({
    uniforms: { tick: { value: 0 } },
    side: T.BackSide,
    vertexShader: `varying vec2 tex;varying vec3 p;void main(){
   tex=uv;p=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(p,1.);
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
  const plug = new T.Group()
  tissue.add(plug)
  if (index === 0 || index === 5)
    for (let x of game.lanes) {
      const bits = []
      for (let i = 0; i < 72; i++)
        bits.push([
          x + rand(-1.17, 1.17),
          rand(0.08, 0.73),
          rand(-5.83, -5.02),
          0.25,
          0.15,
          0.26,
          rand(-1, 1),
        ])
      batch(plug, sphere(8), index === 0 ? 0xd28369 : 0x64e6cd, bits)
      for (let j = 0; j < 12; j++)
        tube(
          plug,
          [
            [x - 1, 0.39, -5.56],
            [x + rand(-0.55, 0.55), 0.96, -5.66],
            [x + 1, 0.53, -5.17],
          ],
          0.025,
          flat(0xffedd2, 0.76),
          12,
        )
    }
  const dust = particles(scene)
  return (t, mode) => {
    tissue.visible = mode !== 2
    lumen.visible = mode === 2
    vessel.visible = mode !== 2
    rimMesh.visible = mode !== 2
    plug.visible = game.guard > 0
    plug.scale.y = Math.max(0.02, Math.min(1, game.guard * 2))
    lining.uniforms.tick.value = t
    dust.position.set(Math.sin(t * 0.08) * 4, 0.46 * Math.sin(t * 0.6), Math.sin(t * 0.15))
    blood.forEach(([x, z, r, s, y], i) => {
      x = ((x + 17 + t * s) % 34) - 17
      body.position.set(x, y, channel(x) + z)
      body.rotation.set(0.25 * Math.sin(x + i), i, 0.45 * Math.sin(i + t * 1.2))
      body.scale.setScalar(r)
      body.updateMatrix()
      reds.setMatrixAt(i, body.matrix)
    })
    reds.instanceMatrix.needsUpdate = true
    for (let g of gates) {
      g.scale.setScalar(1 + 0.09 * Math.sin(t * 4))
      g.visible = !(game.guard > 0 && (index === 0 || index === 5))
    }
    for (let h of game.hosts) h.mesh.visible = !h.infected
  }
}

export function createField(game) {
  const scene = new T.Scene(),
    tactical = new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 90),
    pov = new T.PerspectiveCamera(56, 1, 0.05, 88)
  let cam = tactical,
    mode = 0,
    time = 0,
    follow,
    selected,
    dirty = true,
    zoom = 1
  const objects = new Map(),
    fx = [],
    plane = new T.Plane(V(0, 1, 0), 0),
    ray = new T.Raycaster()
  lights(scene)
  const updateEnv = environment(scene, game)
  const guide = new T.Group()
  scene.add(guide)
  ring(guide, 0.57, 0x75ffe2)
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints([V(), V(), V()]),
    new T.LineDashedMaterial({
      color: 0x96ffe7,
      dashSize: 0.25,
      gapSize: 0.14,
      transparent: true,
      opacity: 0.93,
    }),
  )
  scene.add(line)
  line.frustumCulled = false
  const outline = ring(scene, 1.07, 0xffffff, 0.068)
  const marker = ring(scene, 0.75, 0x70ffdd, 0.05, 0.8)
  marker.visible = false
  function add(a) {
    const group = new T.Group()
    scene.add(group)
    const obj = model(a.key),
      ally = a.type !== undefined
    group.add(obj)
    const size = ally
      ? [0.55, 0.68, 0.57, 0.54][a.type]
      : a.host
        ? 0.68
        : a.key === 'strep'
          ? 0.39
          : a.key === 'coli'
            ? 0.462
            : 0.48
    obj.scale.setScalar(size)
    obj.position.y = size + 0.13
    const color = ally ? cells[a.type].color : germs[a.key][2]
    halo(group, 0, 0.072, 0, size * 4.6, 0, 0.99)
    halo(group, 0, 0.089, 0, size * 3.7, color, 0.52)
    const circle = ring(group, size + 0.19, color, 0.049)
    circle.position.y = 0.115
    const bar = new T.Group()
    group.add(bar)
    bar.position.y = size * 2 + 0.47
    const bg = mesh(bar, new T.PlaneGeometry(1, 0.084), flat(0x081929, 0.86))
    const fg = mesh(bar, new T.PlaneGeometry(0.96, 0.06), flat(ally ? 0x65ffe1 : 0xff724e), 0, 0, 0.012)
    const entry = { group, obj, ally, size, bar, fg, seed: rand(0, 6), born: time }
    objects.set(a, entry)
    return entry
  }
  function pulse(a, c, size = 1) {
    const g = new T.Group()
    scene.add(g)
    g.position.set(a.x, 0.16, a.z)
    ring(g, 0.8, c, 0.04)
    halo(g, 0, 0, 0, 1.7, c, 0.54)
    fx.push({ g, start: time, len: 0.42, size })
  }
  function event(name, a, b) {
    if (name === 'attack') {
      const color = cells[a.type].color
      const g = new T.Group()
      scene.add(g)
      const v = V(a.x, 0.65, a.z),
        u = V(b.x, 0.6, b.z)
      if (a.type < 2) {
        // Two lobes of the cell membrane close around a nearby particle.
        g.position.copy(v)
        const direction = u.clone().sub(v)
        const side = V(-direction.z, 0, direction.x).normalize()
        for (const sign of [-1, 1]) {
          const mid = direction
            .clone()
            .multiplyScalar(0.72)
            .addScaledVector(side, sign * 0.49)
          const tip = direction
            .clone()
            .multiplyScalar(1.23)
            .addScaledVector(side, sign * 0.18)
          tube(g, [[0, 0, 0], mid.toArray(), tip.toArray()], 0.136, membrane(color, 2), 10)
        }
        fx.push({ g, start: time, len: 0.46, engulf: true })
      } else {
        tube(
          g,
          [
            v.toArray(),
            v
              .clone()
              .lerp(u, 0.5)
              .add(V(0, 0.23, 0))
              .toArray(),
            u.toArray(),
          ],
          0.054,
          flat(color, 0.93),
          6,
        )
        fx.push({ g, start: time, len: 0.18 })
      }
      const m = objects.get(a)
      if (m) m.attack = time
    }
    if (name === 'deploy' || name === 'move') pulse(a.rally, 0x64ffde, 1.6)
    if (name === 'kill' || name === 'hit' || name === 'infection')
      pulse(a, name === 'kill' ? 0xffd5a2 : 0xff405a, 1.4)
    if (name === 'heal') for (let x of game.lanes) pulse({ x, z: -4.2 }, 0x7dffe6, 5)
  }
  function update(dt, sel) {
    time += dt
    selected = sel
    updateEnv(time, mode)
    const active = new Set([...game.units, ...game.enemies])
    for (let [a, m] of objects)
      if (!active.has(a)) {
        dispose(m.group)
        objects.delete(a)
      }
    for (let a of active) {
      const { group, obj, ally, size, bar, fg, seed, born, attack } = objects.get(a) || add(a)
      group.visible = mode !== 2 || !!a.route
      group.position.set(a.x, a.route ? (mode === 2 ? -0.04 : 0.39) : 0, a.z)
      obj.rotation.y = seed + time * (ally ? 0.52 : 0.88)
      obj.rotation.x = 0.28 * Math.sin(seed + time * 1.7)
      obj.position.y = size + 0.18 + 0.085 * Math.sin(seed + time * 2.7)
      obj.scale.setScalar(
        size *
          (ally ? 1 : 0.6 + (0.4 * a.hp) / a.max) *
          Math.min(1, 0.18 + (time - born) * 4) *
          (attack != null && time - attack < 0.18 ? 1.16 : 1),
      )
      bar.visible = mode !== 2 && (ally || a.hp < a.max)
      fg.scale.x = clamp(ally ? a.life / cells[a.type].life : a.hp / a.max, 0, 1)
      fg.position.x = (fg.scale.x - 1) * 0.48
    }
    for (let i = fx.length - 1; i >= 0; i--) {
      const { g, start, len, size, engulf } = fx[i],
        p = (time - start) / len
      g.visible = mode !== 2
      if (engulf) g.scale.setScalar(Math.max(0.01, Math.sin(PI * p)))
      if (size) g.scale.setScalar(0.2 + size * p)
      if (p >= 1) {
        dispose(g)
        fx.splice(i, 1)
      }
    }
    guide.visible = line.visible = outline.visible = !!selected && mode !== 2
    if (selected) {
      let a = selected,
        b = a.rally
      outline.position.set(a.x, a.route ? 0.57 : 0.16, a.z)
      outline.scale.setScalar(0.94 + 0.075 * Math.sin(time * 6))
      guide.position.set(b.x, 0.15, b.z)
      let points = line.geometry.attributes.position
      points.setXYZ(0, a.x, 0.57, a.z)
      points.setXYZ(1, a.route ? b.x : a.x, 0.57, a.route ? channel(b.x) : a.z)
      points.setXYZ(2, b.x, 0.19, b.z)
      points.needsUpdate = true
      line.computeLineDistances()
    }
    const aspect = innerWidth / innerHeight
    if (mode === 0) {
      cam = tactical
      let tall = aspect < 0.91,
        span = Math.max(tall ? 23.5 : 15.7, (tall ? 15.8 : 19.8) / aspect) / zoom
      cam.left = (-span * aspect) / 2
      cam.right = -cam.left
      cam.top = span / 2
      cam.bottom = -cam.top
      cam.position.set(0, 21, 15)
      cam.lookAt(0, 0, tall ? 1.1 : 1.22)
    } else {
      cam = pov
      cam.aspect = aspect
      cam.fov = mode === 2 ? 71 : 55
      let u = selected || game.units.at(-1) || game.enemies[0] || { x: 0, z: 2 }
      let origin, aim
      if (mode === 1) {
        origin = V(u.x * 0.88 + 1.8, 4.95, u.z + 5.6)
        aim = V(u.x, 0.32, u.z - 1.6)
      } else {
        const x = game.units.find((a) => a.route)?.x ?? -5 + Math.sin(time * 0.22) * 3
        origin = V(x - 3.6, 1.13, channel(x - 3.6) + 0.12)
        aim = V(x + 2, 0.44, channel(x + 2))
      }
      if (dirty) {
        cam.position.copy(origin)
        follow = aim.clone()
      }
      cam.position.lerp(origin, Math.min(1, dt * 4))
      follow.lerp(aim, Math.min(1, dt * 4))
      cam.lookAt(follow)
    }
    dirty = false
    cam.updateProjectionMatrix()
    for (const m of objects.values()) m.bar.quaternion.copy(cam.quaternion)
    renderer.render(scene, cam)
  }
  function pick(x, y) {
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), cam)
    const hit = ray.ray.intersectPlane(plane, V())
    if (!hit) return null
    let near,
      dist = Infinity
    for (let a of game.units) {
      const screen = V(a.x, 0.65 + (a.route ? 0.4 : 0), a.z).project(cam)
      let d = Math.hypot(((screen.x + 1) * innerWidth) / 2 - x, ((1 - screen.y) * innerHeight) / 2 - y)
      if (screen.z < 1 && d < dist && d < Math.max(19, Math.min(innerWidth, innerHeight) * 0.048)) {
        near = a
        dist = d
      }
    }
    return { x: clamp(hit.x, -8.4, 8.4), z: clamp(hit.z, -5.07, 3.41), near }
  }
  return {
    update,
    pick,
    event,
    view(i) {
      mode = i
      dirty = true
      marker.visible = false
    },
    zoom(v) {
      zoom = clamp(zoom + v, 0.85, 1.23)
    },
    hover(x, y) {
      const p = pick(x, y)
      marker.visible = !!p && mode === 0
      if (p) marker.position.set(p.x, 0.15, p.z)
    },
    clear() {
      marker.visible = false
    },
    dispose() {
      dispose(scene)
    },
  }
}
