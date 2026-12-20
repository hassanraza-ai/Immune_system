import { T, V, renderer, mesh, ball, tube, dispose, flat } from './graphics.js'
import { areas, active } from './simulation.js'
import { cells } from './data.js'

const palette = {
  bones: [0x88cada, 0.34],
  brain: [0x8fcbef, 0.77],
  eyes: [0xeeffff, 0.94],
  arteries: [0xff4d53, 0.88],
  veins: [0x278eff, 0.85],
  liver: [0xad4c5e, 0.85],
  gut: [0xff9877, 0.89],
  heart: [0xfc3046, 1],
  airway: [0xffffff, 0.7],
  lymph: [0x4dfdaa, 0.92],
  kidneys: [0xaf6081, 0.92],
}
let raw
async function read() {
  if (!raw)
    raw = fetch('./assets/systems.bin')
      .then((r) => {
        if (!r.ok) throw Error('Atlas download failed')
        return r.arrayBuffer()
      })
      .catch((e) => {
        raw = null
        throw e
      })
  return raw
}
function anatomy(root, data) {
  const view = new DataView(data)
  const objects = []
  for (let off = 0; off < data.byteLength; ) {
    const name = new TextDecoder().decode(new Uint8Array(data, off, 12)).replace(/\0/g, '')
    const count = view.getUint32(off + 12, true),
      indices = view.getUint32(off + 16, true)
    off += 20
    const g = new T.BufferGeometry()
    const p = Float32Array.from(new Int16Array(data, off, count * 3), (v) => v / 1e4)
    off += count * 6
    g.setAttribute('position', new T.BufferAttribute(p, 3))
    g.setIndex(new T.BufferAttribute(new Uint16Array(data, off, indices), 1))
    off += indices * 2
    g.computeVertexNormals()
    if (name === 'surface') {
      const surface = mesh(
        root,
        g,
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          vertexShader:
            'varying float f; void main(){vec3 n=normalize(normalMatrix*normal); f=pow(1.-abs(n.z),2.3);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: 'varying float f;void main(){gl_FragColor=vec4(.23,.78,1.,.085+.88*f);}',
        }),
      )
      surface.renderOrder = 6
      continue
    }
    const [color, opacity] = palette[name]
    const vessel = ['arteries', 'veins'].includes(name)
    const o = mesh(
      root,
      g,
      new T.MeshPhongMaterial({
        color,
        emissive: new T.Color(color).multiplyScalar(vessel ? 0.36 : 0.12),
        transparent: true,
        opacity,
        depthWrite: false,
        specular: 0x394348,
        shininess: 32,
      }),
    )
    o.renderOrder = vessel ? 4 : name === 'bones' ? 0 : 2
    objects.push({ o, name, opacity, vessel })
  }
  for (const sign of [-1, 1]) {
    const lung = ball(
      root,
      new T.MeshPhongMaterial({ color: 0xf78999, opacity: 0.54, transparent: true, depthWrite: false }),
      sign * 0.08,
      1.322,
      -0.007,
      0.06,
      0.117,
      0.077,
      36,
    )
    lung.rotation.z = sign * 0.17
    lung.renderOrder = 1
    objects.push({ o: lung, name: 'lung', opacity: 0.54 })
  }
  return objects
}

const heart = areas[9].point
const branch = [
  [
    [-0.048, 1.405, 0.016],
    [-0.168, 1.39, 0.008],
    [-0.208, 1.153, -0.04],
  ],
  [
    [0.017, 1.387, 0.01],
    [0.026, 1.485, 0.014],
    [0.034, 1.545, 0.044],
  ],
  [
    [-0.029, 1.407, 0.013],
    [-0.034, 1.487, 0.025],
  ],
  [
    [0.023, 1.405, 0.012],
    [0.039, 1.515, 0.022],
  ],
  [[-0.016, 1.31, 0.044]],
  [
    [-0.015, 1.216, 0],
    [-0.005, 1.105, 0.023],
  ],
  [
    [0.056, 1.412, 0.009],
    [0.165, 1.381, 0],
    [0.206, 1.153, -0.043],
    [0.248, 1.015, 0.027],
  ],
  [
    [-0.016, 1.154, 0.011],
    [0, 0.976, 0.003],
    [-0.077, 0.83, 0.014],
    [-0.082, 0.641, 0.023],
  ],
  [
    [-0.016, 1.154, 0.011],
    [0, 0.976, 0.003],
    [0.077, 0.83, 0.014],
    [0.084, 0.67, 0.019],
    [0.085, 0.472, -0.028],
    [0.084, 0.273, 0],
    [0.087, 0.089, -0.03],
  ],
  [],
  [[0, 1.224, 0.05]],
  [[0, 1.206, 0.038]],
  [
    [0, 0.966, 0.004],
    [0.078, 0.803, 0.014],
  ],
  [[-0.031, 1.412, 0.01]],
  [
    [0.02, 1.389, 0.014],
    [0.024, 1.518, 0.008],
  ],
]
const paths = branch.map((b, i) =>
  i === 9 ? null : new T.CatmullRomCurve3([heart, ...b, areas[i].point].map((p) => V(...p))),
)
function lymphatics(root) {
  const system = new T.Group()
  root.add(system)
  for (const d of [-1, 1]) {
    const points = [
      [0.087, 0.088, 0],
      [0.09, 0.44, 0],
      [0.066, 0.867, 0],
      [0.023, 1.089, 0.042],
      [0.014, 1.268, 0.032],
      [0.053, 1.405, 0.029],
      [0.042, 1.49, 0.026],
    ]
    const arm = [
      [0.275, 0.851, 0],
      [0.21, 1.109, 0],
      [0.141, 1.323, 0.016],
      [0.053, 1.405, 0.029],
    ]
    for (const line of [points, arm])
      tube(
        system,
        line.map(([x, y, z]) => [x * d, y, z]),
        0.002,
        flat(0x32d6a1, 0.82),
        32,
      )
    for (const i of [points[1], points[2], points[3], points[6], arm[2], arm[1]]) {
      for (let k = -1; k <= 1; k++)
        ball(
          system,
          flat(0x66ffd0),
          i[0] * d + 0.008 * k,
          i[1] + 0.013 * k,
          i[2],
          0.005,
          0.007,
          0.005,
          8,
        )
    }
  }
  return system
}
export function createAtlas(el, report) {
  const scene = new T.Scene(),
    root = new T.Group(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 8)
  scene.add(root, new T.HemisphereLight(0xd8efff, 0x8998bd, 1.47))
  const l = new T.DirectionalLight(0xfffffb, 2.05)
  l.position.set(-3, 6, 4)
  scene.add(l)
  cam.position.z = 3
  const lymph = lymphatics(root)
  const traffic = paths.map(
    (path) =>
      path &&
      mesh(
        root,
        new T.TubeGeometry(path, 64, 0.00185, 5),
        new T.MeshBasicMaterial({
          color: 0x56ffe7,
          transparent: true,
          opacity: 0.7,
          depthTest: false,
          depthWrite: false,
        }),
      ),
  )
  traffic.forEach((line) => {
    if (line) line.renderOrder = 7
  })
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ depthTest: false, depthWrite: false, transparent: true }),
    192,
  )
  dots.frustumCulled = false
  dots.renderOrder = 8
  root.add(dots)
  const temp = new T.Object3D(),
    c = new T.Color()
  const pins = Array.from(el.querySelectorAll('.pin'))
  const lines = Array.from(el.querySelectorAll('.routes > g'))
  let parts = [],
    drag,
    angle = 0,
    zoom = 1,
    layer = 0,
    disposed = false
  const apply = () => {
    for (const { name, opacity, vessel, o } of parts) {
      o.material.opacity =
        layer === 0
          ? opacity
          : layer === 1
            ? vessel || name === 'heart'
              ? 1
              : opacity * 0.21
            : name === 'lymph'
              ? 1
              : opacity * 0.23
    }
    lymph.visible = layer === 2
  }
  read()
    .then((data) => {
      if (!disposed) {
        parts = anatomy(root, data)
        apply()
        report('')
      }
    })
    .catch((e) => {
      console.error(e)
      if (!disposed) report('Anatomy unavailable. Reopen this view to retry.')
    })
  const listeners = new AbortController()
  function listen(type, fn) {
    el.addEventListener(type, fn, { signal: listeners.signal })
  }
  listen('pointerdown', (e) => {
    if (e.target !== el) return
    drag = [angle, e.clientX]
    el.setPointerCapture(e.pointerId)
  })
  listen('pointermove', (e) => {
    if (drag) angle = drag[0] + (e.clientX - drag[1]) * 0.014
  })
  listen('pointerup', () => (drag = null))
  listen('pointercancel', () => (drag = null))
  listen('wheel', (e) => {
    zoom = T.MathUtils.clamp(zoom * Math.exp(-e.deltaY * 0.0013), 1, 4)
  })
  return {
    layer(n) {
      layer = n
      apply()
    },
    zoom(n) {
      if (!n) angle = 0
      zoom = n ? T.MathUtils.clamp(zoom * n, 1, 4) : 1
    },
    update(t, dt, s, index) {
      const b = el.getBoundingClientRect()
      if (!b.width || !b.height) return
      const anchor = areas[index].point,
        unit = Math.min(b.height / 1.79, b.width / 0.88) * zoom
      const cx = b.x + b.width / 2,
        cy = b.y + b.height * 0.5
      const factor = Math.min(1, (zoom - 1) * 1.15)
      const ox = (anchor[0] * Math.cos(angle) + anchor[2] * Math.sin(angle)) * factor
      const oy = 0.858 + (anchor[1] - 0.858) * factor
      Object.assign(cam, {
        left: ox - cx / unit,
        right: ox + (innerWidth - cx) / unit,
        top: oy + cy / unit,
        bottom: oy - (innerHeight - cy) / unit,
      })
      cam.updateProjectionMatrix()
      root.rotation.y = angle
      const point = V()
      let count = 0
      function dot(p, r, color) {
        temp.position.copy(p)
        temp.scale.setScalar(r)
        temp.updateMatrix()
        dots.setMatrixAt(count, temp.matrix)
        dots.setColorAt(count++, c.set(color))
      }
      const orderRoutes = new Set(s.orders.filter((o) => o.arrive > s.time).map((o) => o.to))
      for (const [i, path] of paths.entries()) {
        if (!path) continue
        const light = orderRoutes.has(i)
        traffic[i].visible = light || index === i || layer === 1
        traffic[i].material.opacity = light ? 0.95 : index === i ? 0.52 : 0.23
        for (let j = 0; j < 6; j++) {
          const f = (t * (0.128 + i * 0.001) + i * 0.47 + j / 6) % 1
          dot(path.getPoint(f, point), 0.0027, j % 3 ? 0xff878b : 0x9bffff)
        }
      }
      for (const [k, o] of s.orders.entries()) {
        const at = s.time + s.fraction
        const p = paths[o.to].getPoint(Math.min(1, (at - o.depart) / (o.arrive - o.depart)), point)
        if (at >= o.arrive) {
          p.x += 0.022 * Math.sin(t * 1.6 + k * 2.41)
          p.y += 0.022 * Math.cos(t * 1.6 + k * 2.41)
        }
        dot(p, o.auto ? 0.008 : 0.013, cells[o.type].color)
      }
      dots.count = count
      dots.instanceMatrix.needsUpdate = true
      dots.instanceColor.needsUpdate = true
      root.updateMatrixWorld()
      for (const [i, a] of areas.entries()) {
        const p = point.set(...a.point).applyMatrix4(root.matrixWorld)
        const x = b.width / 2 + (p.x - ox) * unit,
          y = b.height / 2 - (p.y - oy) * unit
        const pin = pins[i],
          g = lines[i],
          r = s.regions[i],
          focus = index === i
        const visible = x >= 0 && x <= b.width && y >= 0 && y <= b.height
        const ly = b.height * a.y
        const start = a.side === 1 ? b.width - pin.offsetWidth - 4 : pin.offsetWidth + 4
        const bend = start - a.side * Math.min(28, Math.abs(x - start) * 0.38)
        const status =
          r.load > 0.4 && !r.latent
            ? 'hot'
            : active(r) > 0.6
              ? 'warn'
              : r.boost > s.time || s.orders.some((o) => o.to === i)
                ? 'on'
                : ''
        const cls = status + (focus ? ' focus' : '')
        const pulse = 0.5 + 0.5 * Math.sin(t * 3.5)
        if (status === 'hot' || status === 'warn') {
          g.children[1].lastChild.setAttribute('r', 10 + pulse * 9)
          g.children[1].lastChild.style.fill = 'currentColor'
          g.children[1].lastChild.style.fillOpacity = 0.18 + 0.16 * pulse
        } else if (g.children[1].lastChild.style.fill) {
          g.children[1].lastChild.removeAttribute('style')
          g.children[1].lastChild.setAttribute('r', 10)
        }
        if (pin.dataset.cls !== cls) {
          pin.className = 'pin ' + cls
          g.setAttribute('class', cls)
          pin.dataset.cls = cls
        }
        g.style.display = visible ? '' : 'none'
        pin.style.opacity = visible ? '1' : '.55'
        g.children[0].setAttribute('d', 'M' + start + ' ' + ly + 'H' + bend + 'L' + x + ' ' + y)
        g.children[1].setAttribute('transform', 'translate(' + x + ',' + y + ')')
      }
      renderer.render(scene, cam)
    },
    dispose() {
      disposed = true
      listeners.abort()
      dispose(scene)
    },
  }
}
