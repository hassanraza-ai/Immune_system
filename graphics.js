import * as T from './vendor/three.module.min.js'
import { cells, germs, sites } from './data.js'
export { T }
export const V = (...p) => new T.Vector3(...p)
export const rand = (a, b) => a + Math.random() * (b - a)
export const PI = Math.PI
export let renderer,
  software = false
export function init() {
  if (renderer) return
  renderer = new T.WebGLRenderer({
    canvas: document.querySelector('#world'),
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0, 0)
  const ctx = renderer.getContext(),
    ext = ctx.getExtension('WEBGL_debug_renderer_info')
  software =
    !!ext && /llvmpipe|SwiftShader|software/i.test(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL))
}
export let tier=2
export function resize(quality) {
  tier=Number.isInteger(quality) && quality>=0 && quality<=3 ? quality : quality?2:1
  const budget = (software?[132000,195000,345000,550000]:[500000,980000,2400000,4200000])[tier]
  renderer.setPixelRatio(
    Math.min(devicePixelRatio, [.8,1,1.7,2.25][tier], Math.sqrt(budget / (innerWidth * innerHeight))),
  )
  renderer.setSize(innerWidth, innerHeight, false)
}
const cache = new Map()
function shared(k, create) {
  if (!cache.has(k)) {
    let a = create()
    a.shared = true
    cache.set(k, a)
  }
  return cache.get(k)
}
export function dispose(group) {
  group.traverse((o) => {
    if (o.geometry && !o.geometry.shared) o.geometry.dispose()
    if (o.material && !o.material.shared) o.material.dispose()
    if (o.isInstancedMesh) o.dispose()
  })
  group.removeFromParent()
}
export function lights(scene) {
  scene.add(new T.HemisphereLight(0xd4f6ff, 0xb65f85, 1.34))
  for (let [color, p, x, y, z] of [
    [0xffe8d5, 2.3, -6, 10, 5],
    [0x62e8ff, 3, 3, 4, -6],
    [0xff695f, 1.6, 7, 1, 1],
  ]) {
    let l = new T.DirectionalLight(color, p)
    l.position.set(x, y, z)
    scene.add(l)
  }
}
export function mat(c, extra) {
  if (extra) return new T.MeshStandardMaterial({ color: c, roughness: 0.49, ...extra })
  return shared('m' + c, () => mat(c, {}))
}
export const flat = (c, a = 1) =>
  shared(
    'f' + c + '-' + a,
    () =>
      new T.MeshBasicMaterial({
        color: c,
        opacity: a,
        transparent: a < 1,
        depthWrite: a === 1,
        side: T.DoubleSide,
      }),
  )
export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(g, typeof m === 'number' ? mat(m) : m)
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
export const sphere = (n = 14) => shared('s' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.72)))
export function ball(parent, color, x, y, z, w, h = w, d = w, n = 14) {
  let o = mesh(parent, sphere(n), color, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function tube(parent, points, r, m, segments = 20) {
  return mesh(
    parent,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), segments, r, 7),
    m,
  )
}
export function ring(group, r, c, w = 0.042, alpha = 0.9) {
  const o = mesh(
    group,
    shared('r' + r + ':' + w, () => new T.RingGeometry(r - w, r, 56)),
    flat(c, alpha),
  )
  o.rotation.x = -PI / 2
  return o
}
function spot() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [v, c] of [
    [0, 1],
    [0.22, 0.7],
    [0.65, 0.2],
    [1, 0],
  ])
    g.addColorStop(v, 'rgba(255,255,255,' + c + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}
export function halo(group, x, y, z, r, c, a = 0.6) {
  let o = mesh(
    group,
    shared('p', () => new T.PlaneGeometry(1, 1)),
    shared(
      'glow' + c + a,
      () =>
        new T.MeshBasicMaterial({
          map: shared('spot', spot),
          transparent: true,
          depthWrite: false,
          opacity: a,
          color: c,
          blending: c ? T.AdditiveBlending : T.NormalBlending,
        }),
    ),
    x,
    y,
    z,
  )
  o.rotation.x = -PI / 2
  o.scale.setScalar(r)
  return o
}
export function roughSphere(seed = 0, n = 30) {
  return shared('rough' + seed + '-' + n, () => {
    let g = sphere(n).clone(),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const v = V().fromBufferAttribute(p, i),
        { x, y, z } = v
      v.multiplyScalar(
        1 +
          0.05 * Math.sin(5 * x + seed) * Math.cos(6 * y + z * 4) +
          0.033 * Math.cos(x * 18 - z * 11) * Math.sin(y * 14 + seed),
      )
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  })
}
export function erythrocyte() {
  return shared('rbc', () => {
    const g = sphere(software?12:18).clone(),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      p.setY(i, y * (0.18 + 0.86 * (1 - y * y)))
    }
    g.computeVertexNormals()
    return g
  })
}
// Build repeated details as one draw call per material.
export function batch(group, geo, m, poses) {
  const o = new T.InstancedMesh(geo, typeof m === 'number' ? mat(m) : m, poses.length)
  const b = new T.Object3D()
  poses.forEach(([x, y, z, w, h = w, d = w, a = 0, f = 0, s = 0], i) => {
    b.position.set(x, y, z)
    b.scale.set(w, h, d)
    b.rotation.set(a, f, s)
    b.updateMatrix()
    o.setMatrixAt(i, b.matrix)
  })
  group.add(o)
  return o
}
export function model(key, detail = false) {
  const group = new T.Group(),
    unit = cells.find((c) => c.key === key),
    color = unit?.color || germs[key]?.[2] || 0x63f6e1
  const core = membrane(color, 2)
  if (key === 'antibody') {
    for (let i = -1; i <= 1; i++) {
      let Y = new T.Group()
      group.add(Y)
      Y.position.set(0.74 * i, -Math.abs(i) * 0.3, i * 0.22)
      Y.rotation.set(-0.66, 0, -i * 0.52)
      for (let sign of [-1, 1])
        tube(
          Y,
          [
            [0, -0.61, 0],
            [0, 0.03, 0],
            [0.46 * sign, 0.66, 0],
          ],
          0.116,
          core,
          6,
        )
    }
  } else if (key==='fungus') {
    for(let j=-2;j<=2;j++){
      tube(group,[[0,-1,0],[.14*j,-.3,.06*j],[.33*j,.48,-.04*j],[.54*j,.85,.2]],.067,core)
      ball(group,color,.54*j,.85,.2,.135)
    }
  } else if (key==='parasite') {
    tube(group,Array.from({length:24},(_,j)=>[(j-12)*.12,.42*Math.sin(j*.44),.26*Math.cos(j*.31)]),.132,core,40)
    ball(group,color,-1.44,0,.26,.18)
  } else if (key === 'coli') {
    const o = mesh(
      group,
      shared('bac', () => new T.CapsuleGeometry(0.49, 1.25, 6, 14)),
      core,
    )
    o.rotation.z = 1.35
    for (let k = -1; k <= 1; k++)
      tube(
        group,
        Array.from({ length: 10 }, (_, i) => [
          0.8 + i * 0.16,
          k * 0.21 + Math.sin(i * 0.95 + k) * 0.19,
          k * 0.1 + i * k * 0.043,
        ]),
        0.027,
        core,
        15,
      )
  } else if (key === 'strep' || key === 'staph' || key === 'pneumo') {
    const a = key === 'pneumo' ? 0.56 : 0.41
    for (let i = 0; i < (key === 'pneumo' ? 2 : key === 'strep' ? 5 : 9); i++) {
      let v =
        key === 'staph'
          ? [0.58 * Math.sin(i * 2.4), ((i % 3) - 1) * 0.5, 0.58 * Math.cos(i * 2.4)]
          : key === 'pneumo'
            ? [i - 0.5, 0, 0]
            : [(i - 2) * 0.65, 0.22 * Math.sin(i * 1.8), 0.21 * Math.sin(i)]
      ball(group, core, ...v, a, a, a)
    }
    if (key === 'pneumo') ball(group, flat(0xffb77b, 0.2), 0, 0, 0, 1.27, 0.76, 0.76)
  } else {
    const viral = !unit && key !== 'infected'
    const geo = viral
      ? shared('virus', () => new T.IcosahedronGeometry(0.78, 1))
      : roughSphere(key.length, detail ? 60 : 23)
    mesh(group, geo, core)
    const count = viral ? 36 : detail ? 970 : 58
    const poses = [],
      spines = []
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count,
        t = 2.39996 * i,
        k = Math.sqrt(1 - y * y),
        v = V(k * Math.sin(t), y, k * Math.cos(t))
      const w = viral ? 0.108 : rand(0.055, detail ? 0.106 : 0.18)
      const dir = v
        .clone()
        .multiplyScalar(viral ? (key === 'rhino' || key === 'noro' ? 0.76 : 1.14) : rand(0.91, 1.02))
      poses.push([...dir.toArray(), w, w * 1.1, w])
      if (viral && dir.length() > 1) {
        let rot = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v))
        spines.push([...v.multiplyScalar(0.94).toArray(), 0.042, 0.24, 0.042, rot.x, rot.y, rot.z])
      }
    }
    batch(group, sphere(detail ? 8 : 6), viral ? 0xffb3de : core, poses)
    if (spines.length) batch(group, sphere(6), core, spines)
    if (key === 'macro')
      for (let i = 0; i < 8; i++) {
        let a = (i * PI) / 4
        let o = ball(group, core, Math.cos(a), 0, Math.sin(a), 0.53, 0.29, 0.28)
        o.rotation.y = -a
      }
    if (key === 'infected' || key === 'killer') {
      for (let i = -1; i <= 1; i++)
        ball(
          group,
          key === 'killer' ? 0x3755c9 : 0x6b1a8e,
          i * 0.48,
          0.85 - Math.abs(i) * 0.16,
          0.17,
          0.32,
        )
    }
  }
  return group
}
export function particles(scene, n = 370) {
  const g = new T.BufferGeometry(),
    p = []
  for (let i = 0; i < n; i++) p.push(rand(-19, 19), rand(0.2, 9), rand(-16, 14))
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const dust = new T.Points(
    g,
    new T.PointsMaterial({
      map: shared('spot', spot),
      color: 0xc4fbff,
      size: 0.13,
      opacity: 0.5,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(dust)
  return dust
}

// Shared membrane grain, generated once so the game has no external texture requests.
function grain() {
  const n = 256,
    values = new Uint8Array(n * n).fill(38)
  for (let step of [1, 2, 4, 8, 16, 32]) {
    const k = n / step,
      grid = Array.from({ length: k * k }, () => Math.random() * 31)
    for (let i = 0; i < n * n; i++) {
      let x = (i % n) / step,
        y = Math.floor(i / n) / step,
        u = Math.floor(x),
        v = Math.floor(y)
      x -= u
      y -= v
      const a = grid[v * k + u] * (1 - x) + grid[v * k + ((u + 1) % k)] * x
      const b = grid[((v + 1) % k) * k + u] * (1 - x) + grid[((v + 1) % k) * k + ((u + 1) % k)] * x
      values[i] += a * (1 - y) + b * y
    }
  }
  const tex = new T.DataTexture(values, n, n, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}
export function membrane(c, style = 0, fade) {
  const color = new T.Color(c)
  const create = () =>
      new T.ShaderMaterial({
        transparent:style===2 || !!fade,
        depthWrite:style!==2,
        uniforms: {
          pigment: { value: color },
          grain: { value: shared('grain', grain) },
          style: { value: style },
          fade: fade || { value: 1 },
        },
        vertexShader: `
  varying vec3 n;varying vec3 v; varying vec3 w;varying vec2 st;varying float ao;
  void main(){
   vec4 p=vec4(position,1.);
   vec3 norm=normal;
   #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    mat3 m=mat3(instanceMatrix);
    norm=m*(norm/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
   #endif
   w=(modelMatrix*p).xyz;vec4 mv=modelViewMatrix*p;
   v=-mv.xyz;n=normalize(normalMatrix*norm);st=uv;ao=position.y;
   gl_Position=projectionMatrix*mv;
  }`,
        fragmentShader: `
  varying vec3 n;varying vec3 v;varying vec3 w;varying vec2 st;varying float ao;
  uniform vec3 pigment;uniform sampler2D grain;uniform float style,fade;
  void main(){
   vec3 N=normalize(n);vec3 V=normalize(v);
   float grain1=texture2D(grain,st*vec2(3.,1.6)).r-.49;
   float light=dot(N,normalize(vec3(-.5,.83,.35)));
   float edge=pow(1.-max(0.,dot(V,N)),2.6);
   float gloss=pow(max(0.,dot(N,normalize(V+vec3(-.5,.8,.22)))),22.);
   float bounce=max(0.,dot(N,normalize(vec3(.6,.7,-.48))));
   vec3 color=pigment*(.24+.86*max(0.,light)+.13*bounce+grain1*1.19);
   color+=vec3(.66,.88,1.)*(.18*gloss+(.08+.6*bounce)*edge);
   if(style<.5){
    float broad=texture2D(grain,w.xz*.11).r;
    float occlusion=smoothstep(-.25,.76,ao);
    color=(pigment*(.3+.62*light+grain1*1.5+broad*.38)+vec3(.05,.022,.09)*bounce+.07*gloss)*(.24+occlusion*.76);
    color+=vec3(.015,.057,.09)*edge*max(0.,light);
    color*=.7+.29*cos(w.x*.58+w.z*.38);
   }else if(style<1.5){
    color=pigment*(.16+.93*max(0.,light)+.25*bounce+grain1*.77);
    color+=vec3(1.,.16,.083)*edge*(.38+.6*bounce)+gloss*vec3(.34,.17,.15);
   }
   color=mix(color,vec3(.007,.009,.025),smoothstep(27.,46.,length(v))*.68);
   gl_FragColor=vec4(max(color,vec3(0.)),fade*(style>1.5 ? .62+.34*edge : 1.));
   #include <colorspace_fragment>
  }`,
      })
  return fade ? create() : shared('mem' + color.getHex() + ':' + style, create)
}
