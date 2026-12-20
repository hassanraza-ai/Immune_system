import { T, V, mesh, flat, ball, dispose, PI } from './graphics.js'
import { base, stops, beacons, trails, lake, supplies, distance } from './host.js'

export const water = (x, z) => ((x - lake.x) / lake.rx) ** 2 + ((z - lake.z) / lake.rz) ** 2 < 1.06
export const height = (x, z) =>
  0.45 * Math.sin(x * 0.18) * Math.cos(z * 0.149) + 0.32 * Math.sin(0.196 * z + 0.15 * x) + 0.55
export const cabins = [
  [7, 35],
  [-32, 5],
  [35, -18],
  [26, -26],
  [35, -29],
  [-32, -20],
  [-10, -35],
  [-18, 28],
  [32, 20],
]
export function onPath(x, z) {
  return trails.some(([i, j]) => {
    const a = stops[i],
      b = stops[j],
      u = b.x - a.x,
      v = b.z - a.z
    let t = Math.min(1, Math.max(0, ((x - a.x) * u + (z - a.z) * v) / (u * u + v * v)))
    return Math.hypot(a.x + t * u - x, a.z + t * v - z) < 2.3
  })
}
export function makeTerrain(scene) {
  let seed = 8149
  const rnd = (a, b) => a + ((b - a) * (seed = (seed * 16807) % 2147483647)) / 2147483647
  const geo = {
    cube: new T.BoxGeometry(1, 1, 1),
    rock: new T.DodecahedronGeometry(1),
    cone: new T.ConeGeometry(1, 1, 9),
    log: new T.CylinderGeometry(1, 1, 1, 9),
    patch: new T.CircleGeometry(1, 16),
    tip: new T.ConeGeometry(1, 1, 4),
  }
  const sets = {},
    solids = [],
    clouds = [],
    rotors = [],
    lit = [],
    things = [],
    stems = []
  function add(k, c, x, y, z, w, h, d, a = 0, b = 0, r = 0) {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    o.rotation.set(a, b, r)
    o.scale.set(w, h, d)
    o.updateMatrix()
    ;(sets[k] ??= []).push([o.matrix, new T.Color(c)])
  }
  const box = (...p) => add('cube', ...p)
  const rock = (...p) => add('rock', ...p)
  const shadow = (x, y, z, w, d) => add('patch', 0x193329, x, y + 0.035, z, w, d, 1, -PI / 2)
  const land = new T.PlaneGeometry(110, 110, 145, 145)
  land.rotateX(-PI / 2)
  const p = land.attributes.position,
    col = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = Math.hypot(x, z)
    const y = height(x, z) - Math.max(0, r - 44) * 0.77
    p.setY(i, y)
    const c = new T.Color().setHSL(
      0.212 + 0.029 * Math.sin(0.31 * x + Math.sin(z * 0.54)),
      0.39 + rnd(0, 0.13),
      0.42 + 0.055 * Math.cos(0.34 * z + 0.22 * x) + rnd(-0.018, 0.018),
    )
    if (r > 43) c.set(0xe5c485)
    col.push(c.r, c.g, c.b)
  }
  land.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  land.computeVertexNormals()
  mesh(scene, land, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })).receiveShadow =
    true
  const ocean = mesh(
    scene,
    new T.PlaneGeometry(460, 460),
    new T.MeshPhongMaterial({ color: 0x319ba6, shininess: 42 }),
    0,
    -0.62,
    0,
  )
  ocean.rotation.x = -PI / 2
  const pond = mesh(
    scene,
    new T.CircleGeometry(1, 65),
    new T.MeshPhongMaterial({ color: 0x339baf, shininess: 64 }),
    lake.x,
    1.52,
    lake.z,
  )
  pond.rotation.x = -PI / 2
  pond.scale.set(lake.rx, lake.rz, 1)
  for (let i = 0; i < 86; i++) {
    const a = i * 0.073,
      x = lake.x + lake.rx * Math.cos(a),
      z = lake.z + lake.rz * Math.sin(a)
    rock(i % 3 ? 0x79937b : 0xb6b69a, x, 1, z, 0.71, randH(i) + 0.69, 0.72)
    if (i % 3 === 0) box(0x9cdad3, 14 + rnd(-4, 4), 1.536, -3 + rnd(-6, 6), rnd(0.18, 1.13), 0.01, 0.069)
  }
  function randH(i) {
    return 0.22 * Math.sin(i * 3.5)
  }
  for (let i = 0; i < 112; i++) {
    let a = i * 2.399,
      r = rnd(60, 100),
      x = r * Math.cos(a),
      z = r * Math.sin(a),
      h = rnd(12, 36),
      w = rnd(12, 29)
    add('cone', i % 3 ? 0x5b878a : 0x589189, x, h * 0.5 - 4, z, w, h, w, 0, a)
    add('cone', 0xeaf1ec, x, h * 0.88 - 4, z, w * 0.256, h * 0.26, w * 0.256, 0, a)
  }
  // Joined strips follow the ground profile. A wider shoulder softens the path edges.
  for (let [i, j] of trails) {
    let a = stops[i],
      b = stops[j],
      len = distance(a, b),
      u = (b.x - a.x) / len,
      v = (b.z - a.z) / len
    const pos = [],
      indices = [],
      colors = []
    for (let k = 0; k <= Math.ceil(len * 2); k++) {
      const t = k / Math.ceil(len * 2),
        x = a.x + t * (b.x - a.x),
        z = a.z + t * (b.z - a.z)
      for (let m = 0; m < 5; m++) {
        const s = [-1.89, -1.4, 0, 1.4, 1.89][m] + rnd(-0.126, 0.126),
          xx = x + v * s,
          zz = z - u * s
        pos.push(xx, height(xx, zz) + 0.04 + (i + j) * 0.00045, zz)
        const c = new T.Color(m === 0 || m === 4 ? 0xa7ad5e : 0xe0b77b).multiplyScalar(rnd(0.93, 1.02))
        colors.push(c.r, c.g, c.b)
        if (m && k) {
          let q = k * 5 + m
          indices.push(q - 6, q - 5, q, q, q - 1, q - 6)
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    mesh(scene, g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })).receiveShadow =
      true
    for (let j = 0; j < len * 3; j++) {
      let t = rnd(0, len),
        w = rnd(-1.53, 1.53),
        x = a.x + t * u + v * w,
        z = a.z + t * v - u * w
      rock(
        j % 2 ? 0xb48a54 : 0xfde0ac,
        x,
        height(x, z) + 0.051,
        z,
        rnd(0.018, 0.103),
        0.01,
        rnd(0.03, 0.084),
      )
    }
  }
  for (let [x, z] of stops.map((s) => [s.x, s.z])) {
    add('patch', 0xddb777, x, height(x, z) + 0.06, z, 1.95, 1.95, 1, -PI / 2)
  }
  for (let i = 0; i < cabins.length; i++) {
    let [x, z] = cabins[i],
      y = height(x, z),
      timber = 0x623e31,
      paint = [0xda8754, 0xd88850, 0x658b94, 0xddba79][i % 4]
    solids.push({ x, z, w: 3.61, d: 2.82 })
    shadow(x, y, z, 4.5, 3.7)
    box(0x666965, x, y - 0.07, z, 6.3, 1.4, 4.75)
    box(paint, x, y + 1.82, z, 6.03, 3, 4.6)
    for (let s of [-1, 1]) {
      box(i % 3 === 1 ? 0x3f6473 : 0x963f32, x + s * 1.66, y + 4, z, 4.18, 0.26, 5.72, 0, 0, -s * 0.54)
      box(timber, x + s * 2.92, y + 1.79, z + 2.32, 0.19, 3.2, 0.23)
      for (let k of [-1, 1]) {
        box(0xffdf9f, x + s * 1.82, y + 1.94, z + 2.32 * k, 1.26, 1.34, 0.13)
        box(0x37617a, x + s * 1.82, y + 1.94, z + 2.4 * k, 1.03, 1.12, 0.058)
        box(0xfdf5d6, x + s * 1.82, y + 1.94, z + 2.44 * k, 1.07, 0.063, 0.045)
        box(0xfdf5d6, x + s * 1.82, y + 1.94, z + 2.44 * k, 0.066, 1.15, 0.045)
        box(timber, x + s * 1.82, y + 1.27, z + 2.43 * k, 1.43, 0.12, 0.29)
      }
    }
    for (let k = 0; k < 11; k++) box(paint, x, y + 3.31 + k * 0.148, z, 5.94 - k * 0.512, 0.16, 4.59)
    box(timber, x, y + 1.49, z + 2.37, 1.32, 2.12, 0.14)
    box(0xc6a780, x, y + 0.44, z + 2.77, 1.65, 0.31, 0.78)
    box(0x7b4e42, x - 1.7, y + 4.37, z - 0.78, 0.73, 2.13, 0.73)
    box(0xb19e8b, x - 1.7, y + 5.45, z - 0.78, 0.94, 0.23, 0.94)
    for (let k = -2; k <= 2; k++) box(timber, x + k * 1.32, y + 1, z - 2.32, 0.14, 1.6, 0.17)
  }
  const blocked = (x, z) =>
    Math.hypot(x, z) > 43.6 ||
    water(x, z) ||
    solids.some((o) => Math.abs(x - o.x) < o.w && Math.abs(z - o.z) < o.d)
  for (let i = 0; i < 376; i++) {
    const a = rnd(0, PI * 2),
      r = Math.sqrt(rnd(0.014, 1)) * 44,
      x = r * Math.cos(a),
      z = r * Math.sin(a),
      y = height(x, z)
    if (
      onPath(x, z) ||
      blocked(x, z) ||
      stops.some((s) => distance({ x, z }, s) < 4) ||
      supplies.some((s) => distance({ x, z }, s) < 1.7)
    )
      continue
    if (Math.abs(x) < 3 && z > 15) continue
    let h = rnd(3.3, 8.2)
    const orchard = x < -15 && z < -10
    if (orchard) h = 4.4
    shadow(x + 0.18, y, z + 0.21, h * 0.29, h * 0.235)
    add('log', 0x6a4435, x, y + h * 0.28 - 0.25, z, h * 0.035, h * 0.67, h * 0.035)
    solids.push({ x, z, w: 0.41, d: 0.41 })
    if (orchard || i % 5 === 1) {
      const c = orchard ? 0x80a642 : i % 2 ? 0xe8a244 : 0x89ac47
      for (let j = -1; j <= 1; j++)
        rock(
          c,
          x + j * h * 0.142,
          y + h * (j === 0 ? 0.81 : 0.64),
          z + h * 0.086 * j,
          h * 0.293,
          h * 0.33,
          h * 0.251,
        )
      if (orchard)
        for (let j = 0; j < 12; j++)
          rock(0xdc4731, x + rnd(-1, 1), y + rnd(2, 3.65), z + 1.03, 0.12, 0.137, 0.12)
    } else {
      const hues = i % 2 ? [0x185946, 0x217757, 0x3a9064] : [0x174c4a, 0x236551, 0x35805e]
      for (let j = 0; j < 3; j++)
        add(
          'cone',
          hues[j],
          x,
          y + h * (0.409 + j * 0.204),
          z,
          h * (0.264 - 0.048 * j),
          h * 0.471,
          h * (0.264 - 0.048 * j),
          0,
          0.42 * j,
        )
    }
  }
  for (let i = 0; i < 3800; i++) {
    let x = rnd(-44, 44),
      z = rnd(-44, 44),
      y = height(x, z)
    if (Math.hypot(x, z) > 43.8 || onPath(x, z) || water(x, z)) continue
    if (i % 19 === 0) rock(i % 3 ? 0x8b9a87 : 0x707f77, x, y - 0.08, z, 0.41, 0.36, 0.61)
    else if (i % 4 === 0) {
      const c = i % 12 ? 0xfde695 : 0xff8562
      for (let j = 0; j < 3; j++) rock(c, x + randH(j), y + 0.19, z + 0.2 * j, 0.068, 0.074, 0.069)
    } else
      for (let s of [-1, 1])
        add(
          'tip',
          i % 2 ? 0x65953f : 0x86ad4d,
          x + s * 0.07,
          y + 0.1,
          z,
          0.059,
          rnd(0.24, 0.52),
          0.062,
          0,
          0.4,
          s * 0.42,
        )
  }
  // A wooden fence along the trailhead and split-rail fences by the orchard.
  for (let [x, z, n] of [
    [-3.12, 19, 6],
    [3.12, 14, 5],
    [-20, -18, 4],
    [-30, -26, 5],
    [23, 4, 4],
  ]) {
    for (let i = 0; i <= n; i++) {
      const zz = z + i * 1.88,
        y = height(x, zz)
      box(0x774930, x, y + 0.49, zz, 0.176, 1.26, 0.176)
      if (i < n)
        for (let h of [0.42, 0.89]) {
          let end = height(x, zz + 1.88)
          box(0xb77c49, x, (y + end) / 2 + h, zz + 0.94, 0.115, 0.12, 1.98, -Math.atan2(end - y, 1.88))
        }
    }
    solids.push({ x, z: z + n * 0.94, w: 0.26, d: n * 0.94 + 0.08 })
  }
  // Windmill with rotating sails.
  const millY = height(5, -36)
  solids.push({ x: 5, z: -36, w: 2, d: 2 })
  mesh(scene, new T.CylinderGeometry(1.24, 1.85, 6, 14), 0xf4d6aa, 5, millY + 2.95, -36)
  add('cone', 0xa04e35, 5, millY + 6.94, -36, 1.81, 2.22, 1.81)
  const rotor = new T.Group()
  rotor.position.set(5, millY + 5.5, -34.39)
  scene.add(rotor)
  for (let i = 0; i < 4; i++) {
    const o = new T.Group()
    rotor.add(o)
    o.rotation.z = (i * PI) / 2
    mesh(o, new T.BoxGeometry(0.15, 3.5, 0.15), 0x69432c, 0, 1.75, 0)
    mesh(o, new T.BoxGeometry(0.54, 2.35, 0.083), 0xfff0c7, 0.27, 2.265, -0.016)
  }
  ball(rotor, 0x6e4026, 0, 0, 0.15, 0.3)
  // Canvas tents at the lakeside camp, wooden platforms and a moored ferry.
  for (let [x, z, c] of [
    [23, 18, 0xdd7947],
    [32, 11, 0x47908a],
    [30, 6, 0xd4a347],
  ]) {
    let y = height(x, z)
    solids.push({ x, z, w: 1.9, d: 1.95 })
    for (let dir of [-1, 1]) {
      box(c, x + dir * 0.84, y + 0.76, z, 2.68, 0.11, 3.94, 0, 0, dir * -0.872)
      box(0x61422e, x + dir * 1.74, y + 0.16, z + 1.93, 0.085, 0.64, 0.079)
    }
    box(0xe4dac0, x, y + 1.8, z, 0.109, 0.094, 4.17)
    box(0x69412f, x, y + 0.86, z + 1.72, 0.088, 1.96, 0.09)
    box(0x374734, x, y + 0.065, z, 3.48, 0.14, 3.64)
  }
  for (let k = 0; k < 42; k++) {
    const x = -26 - k * 0.56
    let deckY = height(Math.max(x, -43), 7)
    box(k % 2 ? 0xaf7742 : 0xb8804d, x, deckY + 0.073, 7, 0.543, 0.183, 2.41)
    if (k % 4 === 0)
      for (let dir of [-1, 1]) add('log', 0x5d3d2e, x, deckY - 0.51, 7 + dir * 1.24, 0.115, 2.53, 0.115)
  }
  for (let s of [-1, 1]) {
    box(0x173d56, -51, -0.24, 7 + s * 2.35, 3.92, 1.03, 4.7)
    box(0xf1e8c5, -51, 0.37, 7 + s * 2.35, 3.92, 0.35, 4.7)
    box(0xd45c39, -51, 0.61, 7 + s * 2.35, 3.92, 0.155, 4.7)
  }
  box(0xe3e3cb, -51, 1.49, 7, 3.2, 1.73, 5.86)
  box(0x205066, -51, 1.85, 7, 3.28, 0.68, 5.95)
  box(0xb14e35, -51, 2.56, 7, 3.59, 0.29, 6.26)
  add('log', 0xe59533, -51, 3.12, 8, 0.51, 1.36, 0.51)
  for (let j = -2; j <= 2; j++) box(0xdcd8b9, -49.33, 1.83, 7 + j * 1.16, 0.09, 0.72, 0.13)
  for (let i = 0; i < 3; i++) {
    const x = -27 + i * 2,
      z = -24,
      y = height(x, z)
    box(0xb17444, x, y + 0.32, z, 1.38, 0.67, 1.19)
    for (let j = 0; j < 18; j++)
      rock(0xde4533, x + rnd(-0.56, 0.56), y + 0.71, z + rnd(-0.49, 0.49), 0.14, 0.14, 0.14)
  }
  const grid = [...beacons, base]
  for (let [i, s] of grid.entries()) {
    const { x, z } = s,
      y = height(x, z),
      timber = 0x72412a
    for (let dir of [-1, 1]) {
      box(timber, x + dir * 1.48, y + 1.62, z, 0.22, 3.53, 0.22)
      box(0xc6965d, x + dir * 1.48, y + 3.35, z, 0.31, 0.27, 0.3)
      box(timber, x + dir * 1.27, y + 2.79, z, 0.144, 0.89, 0.14, 0, 0, dir * 0.71)
    }
    box(timber, x, y + 3.26, z, 3.73, 0.35, 0.37)
    box(0xf6bb54, x, y + 3.51, z, 3.93, 0.155, 0.49)
    const lantern = mesh(
      scene,
      new T.OctahedronGeometry(0.345),
      new T.MeshBasicMaterial({ color: 0xffcc6c }),
      x,
      y + 2.71,
      z,
    )
    lit.push(lantern)
    box(timber, x, y + 3.05, z, 0.076, 0.37, 0.07)
    // Direction flags and a hanging trail number.
    box(0x164a50, x + 1.54, y + 2.26, z + 0.14, 0.6, 1.05, 0.08)
    for (let k = 0; k < 3; k++)
      box(0xffdf99, x + 1.54, y + 2.07 + k * 0.145, z + 0.19, 0.36, 0.054, 0.02)
    const marker = mesh(scene, new T.RingGeometry(1.59, 1.66, 48), flat(0xffec8d, 0.86), x, y + 0.15, z)
    marker.rotation.x = -PI / 2
    stems.push(marker)
  }
  for (let item of supplies) {
    const { x, z } = item,
      y = height(x, z)
    let supply = new T.Group()
    scene.add(supply)
    things.push(supply)
    supply.position.set(x, y, z)
    mesh(supply, new T.BoxGeometry(0.88, 0.65, 0.64), 0xbe763f, 0, 0.36, 0)
    mesh(supply, new T.BoxGeometry(0.93, 0.121, 0.69), 0xf6bc65, 0, 0.714, 0)
    for (let sign of [-1, 1])
      mesh(supply, new T.BoxGeometry(0.105, 0.757, 0.703), 0x724534, 0.292 * sign, 0.379, 0)
    for (let j = -1; j <= 1; j++) ball(supply, 0xf35136, j * 0.22, 0.85, 0, 0.135)
  }
  for (let i = 0; i < 16; i++) {
    const cloud = new T.Group()
    scene.add(cloud)
    const a = i * 2.399
    cloud.position.set(59 * Math.cos(a), rnd(11, 27), 59 * Math.sin(a))
    for (let k = -2; k <= 2; k++)
      ball(cloud, flat(0xfff8eb), k * 2, 0.38 * Math.cos(k), 0, 3.5, k === 0 ? 2.15 : 1.37, 2.86, 8)
    clouds.push(cloud)
  }
  for (const [key, poses] of Object.entries(sets)) {
    let material =
      key === 'patch'
        ? new T.MeshBasicMaterial({ transparent: true, opacity: 0.33, depthWrite: false })
        : new T.MeshLambertMaterial({ flatShading: true })
    const o = new T.InstancedMesh(geo[key], material, poses.length)
    poses.forEach(([matrix, c], i) => {
      o.setMatrixAt(i, matrix)
      o.setColorAt(i, c)
    })
    o.receiveShadow = o.castShadow = key !== 'patch'
    scene.add(o)
  }
  return {
    blocked,
    solids,
    update(t, h, goal) {
      rotor.rotation.z = t * 0.38
      lit.forEach((o, i) => {
        o.rotation.y = t
        o.material.color.set(h.cleared.includes(i) ? 0x49ffbc : goal === i ? 0xffcb37 : 0xfff2c9)
        stems[i].visible = i === goal && !h.active
        stems[i].scale.setScalar(0.95 + 0.06 * Math.sin(t * 3))
      })
      things.forEach((o, i) => (o.visible = !(h.picked[i] > h.elapsed)))
      clouds.forEach((o, i) => (o.rotation.y = t * 0.009 + i))
    },
  }
}
