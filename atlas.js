import { territory } from './territory.js'
import { known } from './scouting.js'
import { landmarks } from './anatomy.js'
import { resourcePin } from './lenses.js'
import { trip } from './routes.js'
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
// The stage survives view switches but is replaced for each new game.
const cameraMemory = new WeakMap()
const scales = {
  3: ['load', 'Pathogen load', '#ff8795'],
  4: ['inflammation', 'Inflammation', '#ffc564'],
  5: ['damage', 'Damage', '#d7a3ff'],
}
function reading(layer, i, r, arrived, traveling, marrow) {
  if (layer === 7 && i === 12)
    return {
      color: '#c1e6ff',
      label: Math.floor(marrow),
      description: 'Reserve ' + Math.floor(marrow) + ' of 100',
      strength: marrow / 100,
    }
  if (areas[i].organ) return
  if (layer === 6)
    return {
      color: '#68f5d4',
      label: arrived + (traveling ? ' +' + traveling : ''),
      description: arrived + ' groups on site, ' + traveling + ' in transit',
      strength: Math.min(1, arrived / 13),
      dashed: traveling > 0,
    }
  if (scales[layer]) {
    const [key, name, color] = scales[layer]
    const label = Math.ceil(r[key]) + '%'
    const dashed = layer === 3 && r.latent > 0
    return {
      color,
      label,
      description: name + ' ' + label + (dashed ? ', incubating' : ''),
      strength: r[key] / 100,
      dashed,
    }
  }
}
function stylePin(pin, g, i, layer, status, focus, metric) {
  const name = areas[i].name
  const lit = metric && (metric.strength > 0 || metric.dashed || layer === 7)
  const cls = (metric ? (lit ? 'on' : '') : status) + (focus ? ' focus' : '')
  const key = [layer, cls, metric?.description].join('/')
  if (pin.dataset.cls === key) return
  pin.dataset.cls = key
  pin.className = 'pin ' + cls
  g.setAttribute('class', cls)
  pin.textContent = metric ? name + ' ' + metric.label : name
  pin.title = metric ? name + ' · ' + metric.description : name
  pin.setAttribute('aria-label', pin.title)
  pin.setAttribute('aria-pressed', String(focus))
  for (const element of [pin, g]) {
    if (lit) element.style.setProperty('--accent', metric.color)
    else element.style.removeProperty('--accent')
  }
  const halo = g.children[1].lastChild
  halo.removeAttribute('style')
  halo.setAttribute('r', 10)
  if (lit) {
    const size = Math.sqrt(metric.strength)
    halo.setAttribute('r', 8 + 19 * size)
    halo.style.opacity = 1
    halo.style.fill = 'currentColor'
    halo.style.fillOpacity = 0.16 + 0.3 * size
    halo.style.strokeWidth = 2
    if (metric.dashed) halo.style.strokeDasharray = '4 3'
  }
}
export function createAtlas(el, report, prefs = {}) {
  const scene = new T.Scene(),
    root = new T.Group(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 8)
  scene.add(root, new T.HemisphereLight(0xd8efff, 0x8998bd, 1.47))
  const l = new T.DirectionalLight(0xfffffb, 2.05)
  l.position.set(-3, 6, 4)
  scene.add(l)
  cam.position.z = 3
  const lymph = lymphatics(root)
  let extra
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
    512,
  )
  dots.frustumCulled = false
  dots.renderOrder = 8
  root.add(dots)
  const drawTerritory=territory(root,paths,areas)
  const temp = new T.Object3D(),
    c = new T.Color()
  const pins = Array.from(el.querySelectorAll('.pin'))
  const lines = Array.from(el.querySelectorAll('.routes > g'))
  const saved = cameraMemory.get(el)
  const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const arrived = new Uint16Array(areas.length)
  const traveling = new Uint16Array(areas.length)
  let parts = [],
    anchor,
    lastFrame = performance.now(),
    angle = saved?.angle ?? 0,
    targetZoom = saved?.zoom ?? 1,
    zoom = targetZoom,
    layer = 0,
    disposed = false
  const apply = () => {
    for (const { name, opacity, vessel, o } of parts) {
      if (name === 'bones') o.material.color.set(layer === 7 ? '#c1e6ff' : palette.bones[0])
      let alpha = opacity
      if (layer === 1) alpha = vessel || name === 'heart' ? 1 : opacity * 0.21
      else if (layer === 2) alpha = name === 'lymph' ? 1 : opacity * 0.23
      else if (layer === 7) alpha = name === 'bones' ? 1 : opacity * 0.07
      else if (layer === 8 || layer === 9)
        alpha = name === (layer === 8 ? 'arteries' : 'veins') ? 1 : name === 'heart' ? .65 : opacity * .1
      else if (layer === 10) alpha = vessel || name === 'bones' ? opacity*.08 : .95
      else if (layer === 15 || layer === 16) alpha = name === 'bones' ? .14 : .035
      else if (layer >= 11) {
        const highlight = [
          ['lung','airway','heart'], ['gut','liver'], ['brain'], ['kidneys','heart']
        ][layer-11]
        alpha = highlight.includes(name) ? .95 : opacity*.18
      }
      else if (layer >= 3) alpha = opacity * (vessel && layer === 6 ? 0.65 : 0.28)
      o.material.opacity = alpha
    }
    lymph.visible = layer === 2
    if (!extra && layer >= 15) extra = landmarks(root)
    if (extra) {
      extra.nerves.visible = layer === 15
      extra.muscles.visible = layer === 16
    }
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
  const pointers = new Map()
  const separation = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
  }
  function magnify(factor) {
    if(targetZoom>=8.9 && factor>1.03){
      el.dispatchEvent(new Event('enterTissue'))
      return
    }
    targetZoom = T.MathUtils.clamp(targetZoom * factor, 1, 9)
  }
  listen('pointerdown', (e) => {
    if (pointers.size === 2 || (!pointers.size && e.target !== el)) return
    pointers.set(e.pointerId, e)
    el.setPointerCapture(e.pointerId)
  })
  listen('pointermove', (e) => {
    const previous = pointers.get(e.pointerId)
    if (!previous) return
    const before = pointers.size === 2 ? separation() : 0
    pointers.set(e.pointerId, e)
    if (pointers.size === 1) angle += (e.clientX - previous.clientX) * 0.014
    else if (before > 2) magnify(separation() / before)
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(type, (e) => pointers.delete(e.pointerId))
  listen('wheel', (e) => {
    e.preventDefault()
    magnify(Math.exp(-e.deltaY * 0.0013))
  })
  return {
    layer(n) {
      layer = n
      apply()
    },
    zoom(n) {
      if (n) magnify(n)
      else {
        angle = 0
        targetZoom = 1
      }
    },
    pose() { return {angle, zoom:targetZoom} },
    restore(pose, instant=false) {
      if (!pose) return
      angle=pose.angle
      targetZoom=pose.zoom
      if (instant) zoom=targetZoom
    },
    focus(level = 4.5) { targetZoom = level },
    update(t, dt, s, index, vessel, tracking) {
      const b = el.getBoundingClientRect()
      if (!b.width || !b.height) return
      // UI transitions use wall time so inspection also works while paused.
      const now = performance.now()
      l.color.setHex(s.alert>=4 ? 0xff9986 : s.alert>=3 ? 0xffd3ba : 0xfffffb)
      const reduced = reducedMotion?.matches || prefs.motion === false
      const blend = reduced ? 1 : 1 - Math.exp(-0.016 * (now - lastFrame))
      lastFrame = now
      zoom += (targetZoom - zoom) * blend
      if (Math.abs(targetZoom - zoom) < 0.001) zoom = targetZoom
      if (!anchor) anchor = [...areas[index].point]
      const follow = zoom === 1 ? 1 : blend
      for (let j = 0; j < 3; j++) anchor[j] += (areas[index].point[j] - anchor[j]) * follow
      const unit = Math.min(b.height / 1.79, b.width / 0.88) * zoom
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
      if (!reduced) {
        const pulse = Math.sin(t*(7.3+s.alert*.8))
        const breath = Math.sin(t*(1.45+s.alert*.24))
        for (const {name,o} of parts) {
          if (name==='heart') {
            const k=1+.025*pulse
            o.scale.setScalar(k)
            o.position.fromArray(heart).multiplyScalar(1-k)
          } else if (name==='lung') {
            o.scale.set(.06+.003*breath,.117+.004*breath,.077+.003*breath)
          }
        }
      }
      const point = V()
      let count = 0
      function dot(p, r, color) {
        temp.position.copy(p)
        temp.scale.setScalar(r)
        temp.updateMatrix()
        dots.setMatrixAt(count, temp.matrix)
        dots.setColorAt(count++, c.set(color))
      }
      arrived.fill(0)
      traveling.fill(0)
      for (const o of s.orders) {
        if (o.arrive > s.time) {
          traveling[o.to]++
          if (trip(o, s.time + s.fraction).inbound) traveling[o.origin]++
        }
        else arrived[o.to]++
      }
      for (const [i, path] of paths.entries()) {
        if (!path) continue
        const light = traveling[i] > 0
        traffic[i].visible = light || index === i || layer === 1
        traffic[i].material.opacity = light ? 0.95 : index === i ? 0.52 : 0.23
        if (reduced || layer > 2) continue
        for (let j = 0; j < 6; j++) {
          const f = (t * (0.128 + i * 0.001) + i * 0.47 + j / 6) % 1
          dot(path.getPoint(f, point), 0.0027, j % 3 ? 0xff878b : 0x9bffff)
        }
      }
      for (const [k, o] of s.orders.entries()) {
        const at = s.time + s.fraction
        const leg = trip(o, at)
        const p = paths[leg.path].getPointAt(leg.position, point)
        if (at >= o.arrive) {
          const phase = (reduced ? 0 : t * 1.6) + (o.id ?? k) * 2.41
          p.x += 0.022 * Math.sin(phase)
          p.y += 0.022 * Math.cos(phase)
        }
        if(!reduced && at<o.arrive) {
          for(let j=3;j>0;j--) {
            const earlier=at-j*1.3
            if(earlier<=o.depart)continue
            const tail=trip(o,earlier)
            dot(paths[tail.path].getPointAt(tail.position),.008-j*.0016,cells[o.type].color)
          }
        }
        if (tracking === o) dot(p, .021, 0xffffff)
        dot(p, o.auto ? 0.008 : 0.013, cells[o.type].color)
      }
      drawTerritory(t,s,reduced,layer,arrived,zoom,prefs)
      dots.count = count
      dots.instanceMatrix.needsUpdate = true
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true
      root.updateMatrixWorld()
      // Update labels together before measuring widths for the projected leader lines.
      for (const [i, r] of s.regions.entries()) {
        const metric = resourcePin(layer,i,s) || reading(layer, i, r, arrived[i], traveling[i], s.marrow)
        const status =
          r.load > 0.4 && !r.latent
            ? 'hot'
            : active(r) > 0.6
              ? 'warn'
              : r.boost > s.time || arrived[i] || traveling[i]
                ? 'on'
                : ''
        const g = lines[i]
        stylePin(pins[i], g, i, layer, status, index === i, metric)
        const signal=metric?'':!known(r)?'?':status==='hot'?'!':r.wound>1?'✧':r.key?'?':r.damage>.5?'✚':''
        if(signal) pins[i].dataset.state=signal
        else delete pins[i].dataset.state
        if (!metric && (status === 'hot' || status === 'warn')) {
          const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 3.5)
          const halo = g.children[1].lastChild
          halo.setAttribute('r', 10 + pulse * 9)
          halo.style.fill = 'currentColor'
          halo.style.fillOpacity = 0.18 + 0.16 * pulse
        }
      }
      for (const [i, a] of areas.entries()) {
        const p = point.set(...a.point).applyMatrix4(root.matrixWorld)
        const x = b.width / 2 + (p.x - ox) * unit,
          y = b.height / 2 - (p.y - oy) * unit
        const pin = pins[i],
          g = lines[i]
        const visible = x >= 0 && x <= b.width && y >= 0 && y <= b.height
        const ly = b.height * a.y
        const start = a.side === 1 ? b.width - pin.offsetWidth - 4 : pin.offsetWidth + 4
        const bend = start - a.side * Math.min(28, Math.abs(x - start) * 0.38)
        g.style.display = visible ? '' : 'none'
        pin.style.opacity = visible ? '1' : '.55'
        g.children[0].setAttribute('d', 'M' + start + ' ' + ly + 'H' + bend + 'L' + x + ' ' + y)
        g.children[1].setAttribute('transform', 'translate(' + x + ',' + y + ')')
      }
      renderer.render(scene, cam)
    },
    dispose() {
      cameraMemory.set(el, { angle, zoom: targetZoom })
      disposed = true
      listeners.abort()
      dispose(scene)
    },
  }
}
