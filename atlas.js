import {
  T,
  V,
  renderer,
  mesh,
  flat,
  mat,
  ball,
  tube,
  batch,
  sphere,
  lights,
  dispose,
  roughSphere,
} from './graphics.js'
import { sites } from './data.js'
let bodyData
export function createAtlas(host, select) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 90)
  const body = new T.Group()
  scene.add(body)
  lights(scene)
  const organs = new T.Group(),
    vessels = new T.Group(),
    nodes = new T.Group()
  body.add(organs, vessels, nodes)
  let alive = true,
    angle = 0,
    zoom = 1,
    focus = false,
    skin,
    layer = 0,
    idx = 0
  function makeSkin(b) {
    if (!alive) return
    const count = new Int32Array(b, 0, 1)[0],
      geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(b, 4, count * 3), 3))
    geo.setIndex(new T.BufferAttribute(new Uint16Array(b, 4 + count * 12), 1))
    geo.computeVertexNormals()
    skin = mesh(
      body,
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          'varying vec3 N; varying vec3 P; void main(){N=normalize(normalMatrix*normal);P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec3 N; varying vec3 P; void main(){float r=pow(1.-abs(normalize(N).z),2.);float k=0.12+0.75*r+0.065*sin(P.y*160.0);gl_FragColor=vec4(.21,.83,1.,k);}',
      }),
    )
  }
  if (bodyData) makeSkin(bodyData)
  else
    fetch('./body.bin')
      .then((r) => r.arrayBuffer())
      .then((b) => makeSkin((bodyData = b)))
      .catch(() => {})
  const red = 0xef4055,
    blue = 0x287fdd,
    green = 0x2ee7aa
  const lymph = []
  for (let side of [-1, 1]) {
    const S = (x, y, z) => [x * side, y, z]
    const lung = ball(
      organs,
      mat(0xe79ab0, { transparent: true, opacity: 0.69 }),
      ...S(0.87, 4.17, 0.3),
      0.71,
      1.24,
      0.69,
      26,
    )
    lung.rotation.z = side * 0.24
    ball(organs, 0x9c485e, ...S(0.77, 2.34, -0.09), 0.38, 0.61, 0.3).rotation.z = 0.23 * side
    let brain = mesh(organs, roughSphere(1), 0xeb9aaa, ...S(0.316, 7.72, 0.38))
    brain.scale.set(0.47, 0.65, 0.87)
    for (let j = 0; j < 9; j++)
      ball(
        organs,
        0xf8a7b9,
        ...S(
          0.33 + 0.14 * Math.sin(j * 4),
          7.43 + 0.47 * Math.cos(j * 0.7),
          0.45 + 0.51 * Math.sin(j * 0.7),
        ),
        0.26,
        0.24,
        0.3,
      )
    ball(organs, 0xe3eff4, ...S(0.32, 7.29, 1.26), 0.164)
    ball(organs, 0x155d76, ...S(0.32, 7.29, 1.398), 0.084, 0.085, 0.04)
    ball(organs, 0x11182d, ...S(0.32, 7.29, 1.428), 0.04)
    ball(organs, 0xc57677, ...S(0.108, 6.97, 1.33), 0.093, 0.227, 0.23)
    tube(organs, [[0, 5.97, 0.61], [0, 4.77, 0.62], S(0.8, 4.18, 0.5)], 0.095, 0xc6e0ef)
    for (let i = 0; i < 5; i++)
      tube(
        organs,
        [S(0.55, 4.38, 0.48), S(0.87, 4.55 - i * 0.18, 0.57), S(1.17, 4.69 - i * 0.28, 0.49)],
        0.032,
        0xe7d4cd,
      )
    for (let j = 0; j < 3; j++) {
      const parent = j === 2 ? nodes : vessels,
        r = [0.064, 0.055, 0.025][j],
        c = [red, blue, green][j],
        d = 0.14 * (j - 1)
      const arm = [
        S(0.1 + d, 4.58, 0.33),
        S(1.81, 5.22 + d, 0.21),
        S(2.56, 4.48 + d, 0.25),
        S(3.51, 3.34 + d, 0.59),
        S(4.18, 2.59 + d, 1.64),
        S(4.53, 1.91 + d, 2.32),
      ]
      const leg = [
        S(0.1 + d, 1.21, 0.22),
        S(0.9 + d, 0.08, 0.52),
        S(1.28 + d, -2.13, 0.44),
        S(1.53 + d, -3.71, 0.17),
        S(1.91 + d, -5.42, -0.05),
        S(2.24 + d, -7.41, 0.12),
        S(2.31 + d, -7.89, 1.06),
      ]
      const neck = [
        S(0.15 + d, 4.45, 0.38),
        S(0.38 + d, 5.58, 0.5),
        S(0.28 + d, 6.62, 0.53),
        S(0.57 + d, 7.35, 0.55),
        S(0.24 + d, 8, 0.43),
      ]
      for (let a of [arm, leg, neck]) tube(parent, a, r, c, 32)
      if (j === 2) {
        for (const a of [arm, leg, neck])
          for (let p of a.slice(1, 4)) lymph.push([...p, 0.095, 0.12, 0.09])
        continue
      }
      for (let i = 0; i < 5; i++) {
        tube(
          parent,
          [
            arm[5],
            S(4.55 + (i - 2) * 0.117, 1.58 + d * 0.3, 2.59),
            S(4.48 + (i - 2) * 0.14, 1.19 + d * 0.3, 2.91 - 0.11 * Math.abs(i - 2)),
          ],
          0.018,
          c,
          8,
        )
        const y = 3.8 - i * 0.52
        tube(parent, [[d, y, 0.21], S(0.69, y + 0.15, 0.37), S(1.22, y - 0.2, 0.21)], 0.026, c, 9)
      }
      for (let i of [-1, 1]) {
        tube(
          parent,
          [
            leg[1],
            S(1.18 + i * 0.32 + d, -1.97, 0.29),
            leg[3],
            S(1.95 + i * 0.19 + d, -5.75, 0.13),
            leg[5],
          ],
          0.024,
          c,
        )
        tube(
          parent,
          [
            arm[1],
            S(2.56 + i * 0.18, 4.47 + d, 0.22),
            arm[3],
            S(4.1 + i * 0.12, 2.63 + d, 1.66),
            arm[5],
          ],
          0.024,
          c,
        )
      }
    }
  }
  batch(nodes, sphere(10), flat(green), lymph)
  tube(
    vessels,
    [
      [0.33, 4.07, 0.86],
      [0.22, 4.85, 0.57],
      [-0.17, 4.7, 0.3],
      [-0.12, 1.13, 0.2],
    ],
    0.117,
    red,
  )
  tube(
    vessels,
    [
      [-0.07, 5.36, 0.36],
      [0.08, 4.1, 0.48],
      [0.09, 1.13, 0.2],
    ],
    0.094,
    blue,
  )
  const heart = new T.Group()
  organs.add(heart)
  heart.position.set(0.26, 3.99, 0.87)
  ball(heart, 0xcc2a46, 0, 0, 0, 0.49, 0.66, 0.41, 24).rotation.z = 0.5
  ball(heart, 0xda4764, -0.17, 0.21, 0, 0.38, 0.37, 0.42)
  ball(organs, 0xa54c48, -0.62, 2.79, 0.58, 0.97, 0.51, 0.56, 26).rotation.z = 0.16
  ball(organs, 0xed907c, 0.66, 2.59, 0.6, 0.52, 0.48, 0.41).rotation.z = -0.52
  ball(organs, 0x8c4474, 1.11, 2.76, 0.12, 0.24, 0.49, 0.26)
  tube(
    organs,
    [
      [-1, 1, 0.63],
      [-1, 2.08, 0.72],
      [0, 1.96, 0.9],
      [1.08, 2.15, 0.68],
      [0.97, 0.82, 0.78],
      [0.18, 0.61, 0.77],
      [0, 0.14, 0.31],
    ],
    0.186,
    0xd3746c,
  )
  for (let i = 0; i < 4; i++)
    tube(
      organs,
      [
        [-0.73, 1.75 - i * 0.25, 0.73],
        [-0.4, 1.66 - i * 0.25, 0.86],
        [0.38, 1.76 - i * 0.25, 0.88],
        [0.72, 1.66 - i * 0.25, 0.76],
      ],
      0.121,
      0xf0ab87,
    )
  ball(organs, 0xc24961, 0, 6.62, 1.306, 0.29, 0.092, 0.217)
  for (let i = -4; i <= 4; i++)
    ball(organs, 0xffedcd, i * 0.055, 6.635, 1.514 - 0.007 * i * i, 0.03, 0.032, 0.023)
  let buttons = sites.map((s, i) => {
    let btn = document.createElement('button')
    btn.className = 'pin'
    btn.setAttribute('aria-label', s.name)
    btn.innerHTML = '<i></i><span>' + s.name + '</span>'
    btn.onclick = () => select(i)
    host.append(btn)
    return btn
  })
  let drag
  host.onpointerdown = (e) => {
    if (e.target.closest('button')) return
    drag = [e.clientX, angle]
    host.setPointerCapture(e.pointerId)
  }
  host.onpointermove = (e) => {
    if (drag) angle = drag[1] + (e.clientX - drag[0]) * 0.012
  }
  host.onpointerup = host.onpointercancel = () => (drag = null)
  return {
    set(i) {
      idx = i
      angle = 0
      buttons.forEach((b, j) => b.classList.toggle('active', i === j))
    },
    toggle() {
      focus = !focus
      angle = 0
      return focus
    },
    layer() {
      layer = (layer + 1) % 3
      organs.visible = layer === 0
      vessels.visible = layer !== 2
      nodes.visible = layer !== 1
      return ['All systems', 'Blood vessels', 'Lymphatics'][layer]
    },
    update(t) {
      let b = host.getBoundingClientRect(),
        aspect = innerWidth / innerHeight
      if (!b.width) return
      let p = sites[idx].point,
        goal = focus ? (idx > 0 && idx < 4 ? 4 : 2.2) : 1
      zoom += (goal - zoom) * 0.105
      const h = Math.max((18 * innerHeight) / b.height, (10.8 * innerHeight) / b.width) / zoom
      const z = 1 - 1 / zoom,
        offX = ((b.x + b.width / 2 - innerWidth / 2) / innerHeight) * h,
        offY = ((innerHeight / 2 - b.y - b.height / 2) / innerHeight) * h
      body.rotation.y = angle
      const target = V(...p)
        .applyAxisAngle(V(0, 1, 0), angle)
        .multiplyScalar(z / (1 - 1 / (idx > 0 && idx < 4 ? 4 : 2.2)))
      cam.left = (-h * aspect) / 2
      cam.right = (h * aspect) / 2
      cam.top = h / 2
      cam.bottom = -h / 2
      cam.position.set(target.x - offX, target.y - offY, 30)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      heart.scale.setScalar(1 + 0.085 * Math.pow(Math.max(0, Math.sin(t * 7.5)), 8))
      renderer.render(scene, cam)
      buttons.forEach((btn, i) => {
        const v = V(...sites[i].point)
          .applyMatrix4(body.matrixWorld)
          .project(cam)
        const x = ((1 + v.x) * innerWidth) / 2 - b.x,
          y = ((1 - v.y) * innerHeight) / 2 - b.y
        btn.style.left = x + 'px'
        btn.style.top = y + 'px'
        btn.hidden = focus && idx !== i
      })
    },
    dispose() {
      alive = false
      dispose(scene)
    },
  }
}
