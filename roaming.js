import { T, V, renderer, mesh, flat, ball, dispose, PI, software } from './graphics.js'
import { clamp } from './simulation.js'
import {
  base,
  stops,
  beacons,
  objective,
  alertLevel,
  distance,
  supplies,
  expose,
  tickHost,
  log,
} from './host.js'
import { height, makeTerrain, onPath } from './terrain.js'
import { hiker } from './human.js'
import { sound } from './audio.js'

export function route(start, end, blocked) {
  const path = [],
    queue = [{ x: Math.round(start.x), z: Math.round(start.z) }],
    seen = new Set()
  const target = { x: Math.round(end.x), z: Math.round(end.z) }
  const directions = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
    [1, 1],
    [-1, -1],
    [-1, 1],
    [1, -1],
  ]
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]
    if (distance(here, target) <= 0.1) {
      for (let p = here; p.from; p = p.from) path.unshift({ x: p.x, z: p.z })
      path.push(end)
      return path
    }
    for (let [a, b] of directions) {
      const x = here.x + a,
        z = here.z + b,
        id = x * 120 + z
      if (seen.has(id) || Math.abs(x) > 45 || Math.abs(z) > 45) continue
      if (blocked(x, z) || blocked(x - a * 0.5, z - b * 0.5)) continue
      if (a && b && (blocked(x - a, z) || blocked(x, z - b))) continue
      seen.add(id)
      queue.push({ x, z, from: here })
    }
  }
  return []
}

export function createRoaming(host, canvas, ui, dispatch, draw) {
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
  const terrain = makeTerrain(scene)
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
  const avatar = hiker(scene)
  const visitors = [
    [1, 2, 0x7f81c6],
    [4, 5, 0xeaa64e],
    [3, 2, 0xd14844],
    [0, 1, 0x9a546a],
  ].map(([i, j, c], k) => ({
    model: hiker(scene, c, [0x965635, 0xf1b997, 0x6d4234, 0xe1a280][k], false),
    a: stops[i],
    b: stops[j],
  }))
  const marker = mesh(scene, new T.RingGeometry(0.32, 0.4, 32), flat(0x8cffff, 0.97))
  marker.rotation.x = -PI / 2
  const keys = new Set(),
    events = new AbortController(),
    opts = { signal: events.signal }
  let walking = [],
    stick = [0, 0],
    drag,
    zoom = 5.2,
    pitch = 0.32,
    stepTime = 0,
    lastSave = 0,
    notice = 0,
    auto = false,
    elapsed = 0,
    notify = -1
  const paused = () => document.querySelector('dialog[open]') || document.hidden
  const reset = () => {
    keys.clear()
    stick = [0, 0]
    drag = null
  }
  function walkTo(p) {
    walking = route(host, p, terrain.blocked)
    auto = walking.length > 0
    host.resting = false
    if (!auto) dispatch('msg', 'Pick open ground on the trail')
  }
  function navigate() {
    if (walking.length) {
      walking = []
      auto = false
    } else walkTo(stops[objective(host)])
  }
  function stop() {
    reset()
    auto = false
    walking = []
  }
  window.addEventListener('blur', reset, opts)
  window.addEventListener(
    'keydown',
    (e) => {
      if (paused() || e.metaKey || e.ctrlKey || e.altKey) return
      keys.add(e.code)
      if (e.repeat) return
      if (e.code === 'KeyG') navigate()
      if (e.code === 'KeyM') dispatch('map')
      if (e.code === 'KeyI') dispatch('control')
      if (e.code === 'KeyR') dispatch('rest')
      if (e.code === 'KeyE') dispatch(host.active ? 'control' : 'eat')
      if (e.code === 'Space') {
        e.preventDefault()
        dispatch('pause')
      }
    },
    opts,
  )
  window.addEventListener('keyup', (e) => keys.delete(e.code), opts)
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (paused()) return
      canvas.setPointerCapture(e.pointerId)
      drag = { x: e.clientX, y: e.clientY, yaw: host.yaw, pitch }
    },
    opts,
  )
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!drag) return
      host.yaw = drag.yaw - (e.clientX - drag.x) * 0.006
      pitch = clamp(drag.pitch + (e.clientY - drag.y) * 0.004, 0.12, 1.04)
    },
    opts,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) {
        const ray = new T.Raycaster()
        ray.setFromCamera(
          new T.Vector2((e.clientX * 2) / innerWidth - 1, 1 - (e.clientY * 2) / innerHeight),
          camera,
        )
        const hit = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), -height(host.x, host.z)), V())
        if (hit && Math.hypot(hit.x, hit.z) < 44) walkTo({ x: hit.x, z: hit.z })
      }
      drag = null
    },
    opts,
  )
  canvas.addEventListener('pointercancel', () => (drag = null), opts)
  canvas.addEventListener(
    'wheel',
    (e) => (zoom = clamp(zoom + Math.sign(e.deltaY) * 0.58, 3.3, 9)),
    opts,
  )
  const joystick = ui.querySelector('#stick')
  function moveStick(e) {
    const b = joystick.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      z = e.clientY - b.top - b.height / 2
    const m = Math.max(31, Math.hypot(x, z))
    stick = [x / m, z / m]
    joystick.firstElementChild.style.transform =
      'translate(' + stick[0] * 30 + 'px,' + stick[1] * 30 + 'px)'
  }
  joystick.onpointerdown = (e) => {
    joystick.setPointerCapture(e.pointerId)
    moveStick(e)
  }
  joystick.onpointermove = (e) => {
    if (joystick.hasPointerCapture(e.pointerId)) moveStick(e)
  }
  joystick.onlostpointercapture = () => {
    stick = [0, 0]
    joystick.firstElementChild.style.transform = ''
  }
  function update(t, dt) {
    let h = host
    if (paused()) dt = 0
    elapsed += dt
    const dx =
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft')) +
      stick[0]
    const dz =
      Number(keys.has('KeyS') || keys.has('ArrowDown')) -
      Number(keys.has('KeyW') || keys.has('ArrowUp')) +
      stick[1]
    let dirx = dx * Math.cos(h.yaw) + dz * Math.sin(h.yaw),
      dirz = -dx * Math.sin(h.yaw) + dz * Math.cos(h.yaw)
    if (Math.hypot(dx, dz) > 0.08) {
      walking = []
      auto = false
    }
    while (walking.length && distance(h, walking[0]) < 0.18) walking.shift()
    if (walking.length) {
      dirx = walking[0].x - h.x
      dirz = walking[0].z - h.z
      if (auto && !drag) {
        const future = walking[Math.min(4, walking.length - 1)]
        const a = Math.atan2(h.x - future.x, h.z - future.z) - h.yaw
        h.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 4.4)
      }
    }
    let magnitude = Math.hypot(dirx, dirz)
    const fast =
      (keys.has('ShiftLeft') || keys.has('ShiftRight') || Math.hypot(...stick) > 0.94 || auto) &&
      h.energy > 8
    const sick =
      (h.temperature > 38 ? 0.19 : 0) + (h.energy < 12 ? 0.22 : 0) + (h.active?.index === 4 ? 0.12 : 0)
    let speed = magnitude > 0.06 ? (fast ? 4.9 : 2.85) * (1 - sick) : 0
    const stride = walking.length ? Math.min(magnitude, dt * speed) : dt * speed
    if (stride > 0) {
      const x = h.x + (stride * dirx) / magnitude,
        z = h.z + (stride * dirz) / magnitude
      if (!terrain.blocked(x, z)) {
        h.x = x
        h.z = z
      } else if (!terrain.blocked(x, h.z) && Math.abs(x - h.x) > 0.001) h.x = x
      else if (!terrain.blocked(h.x, z) && Math.abs(z - h.z) > 0.001) h.z = z
      else {
        speed = 0
        auto = false
        walking = []
      }
      let turn = Math.atan2(dirx, dirz) - h.face
      h.face += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 15)
      if (speed && elapsed > stepTime) {
        stepTime = elapsed + 0.96 / speed
        sound('step')
      }
    }
    if (!walking.length) auto = false
    marker.visible = walking.length > 0
    if (marker.visible) {
      let p = walking.at(-1)
      marker.position.set(p.x, height(p.x, p.z) + 0.14, p.z)
    }
    const before = alertLevel(h)
    if (dt > 0) {
      tickHost(h, dt, speed > 0, fast)
      if (h.lost) {
        stop()
        dispatch('end')
        return
      }
      if (h.active?.incidental && h.active.load < 0.1) dispatch('minor')
      if (!h.active && speed > 0 && !onPath(h.x, h.z)) h.steps += dt * 2
      if (!h.active && !h.won) {
        let i = beacons.findIndex((p, i) => !h.cleared.includes(i) && distance(p, h) < 2.1)
        const incidental = i === -1 && h.steps > h.nextIncident && h.cleared.length < 6 && speed > 0
        if (i !== -1 || incidental) {
          if (incidental) i = h.incidents % 3 === 1 ? 3 : 0
          expose(h, i, incidental)
          stop()
          avatar.act(beacons[i].gesture)
          sound(['scratch', 'cough', 'scratch', 'scratch', 'cough', 'hit'][i])
          notify = elapsed + 1.75
          dispatch('exposed')
        } else if (h.cleared.length === 6 && distance(h, base) < 2.7) {
          stop()
          h.won = true
          dispatch('end')
          return
        }
      }
      if (notify > 0 && elapsed > notify) {
        notify = -1
        if (h.active) dispatch('control')
      }
      if (before < alertLevel(h) && h.active) {
        sound('alarm')
        dispatch('msg', 'Alert ' + alertLevel(h) + ' · ' + beacons[h.active.index].condition)
      }
      if (h.active && h.active.age > 10 && elapsed > notice) {
        notice = elapsed + 13
        const g = beacons[h.active.index].gesture
        avatar.act(g)
        if (g === 'cough') sound('cough')
      }
      supplies.forEach((item, j) => {
        if (distance(h, item) < 1.46 && !(h.picked[j] > h.elapsed) && h.pack < 5) {
          h.picked[j] = h.elapsed + 125
          h.pack++
          sound('pickup')
          dispatch('msg', 'Trail ration collected · ' + h.pack + ' in pack')
        }
      })
      if (elapsed > lastSave + 1) {
        lastSave = elapsed
        dispatch('save')
      }
    }
    const y = height(h.x, h.z)
    avatar.root.position.set(h.x, y + 0.085, h.z)
    avatar.root.rotation.y = h.face
    avatar.update(elapsed, dt, speed, h.resting, sick * 2.7)
    visitors.forEach(({ a, b, model }, i) => {
      let phase = h.elapsed * 0.123 + i * 1.33,
        k = 0.51 + 0.43 * Math.sin(phase),
        x = a.x + (b.x - a.x) * k,
        z = a.z + (b.z - a.z) * k
      model.root.visible = Math.hypot(h.x - x, h.z - z) < 32
      model.root.position.set(x, height(x, z) + 0.047, z)
      model.root.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + (Math.cos(phase) < 0 ? PI : 0)
      model.update(elapsed, dt, 1.52)
    })
    const goal = objective(h)
    terrain.update(elapsed, h, goal)
    const dusk = (1 - Math.cos(h.elapsed * 0.018)) * 0.5
    sky.material.uniforms.top.value.set(0x3899d4).lerp(new T.Color(0x776e9c), dusk)
    sky.material.uniforms.horizon.value.set(0xf9f1ce).lerp(new T.Color(0xff9154), dusk)
    sun.intensity = 2.12 - dusk * 0.83
    hemi.intensity = 1.57 - dusk * 0.5
    scene.fog.color.set(0xc4e2df).lerp(new T.Color(0xf2b293), dusk)
    const target = V(h.x, y + 1.17, h.z),
      offset = V(Math.sin(h.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(h.yaw) * Math.cos(pitch))
    let dist = zoom * (innerWidth < 600 ? 1.16 : 1)
    for (let k = 0.8; k < dist; k += 0.25) {
      let x = h.x + offset.x * k,
        z = h.z + offset.z * k
      if (terrain.solids.some((o) => o.w > 1.2 && Math.abs(o.x - x) < o.w && Math.abs(o.z - z) < o.d)) {
        dist = Math.max(1.45, k - 0.4)
        break
      }
    }
    camera.near = Math.max(0.09, dist * 0.52)
    camera.aspect = innerWidth / innerHeight
    camera.position.copy(target).addScaledVector(offset, dist)
    camera.lookAt(target.x, target.y + (innerWidth < 600 ? 0.36 : 0.33), target.z)
    camera.updateProjectionMatrix()
    sky.position.copy(camera.position)
    renderer.render(scene, camera)
    const dest = stops[goal],
      pos = V(dest.x, height(dest.x, dest.z) + 4.6, dest.z).project(camera)
    draw(h, goal, pos, !!walking.length, elapsed)
  }
  return {
    update,
    navigate,
    walkTo,
    stop,
    act: avatar.act,
    cancelNotice() {
      notify = -1
    },
    dispose() {
      events.abort()
      sun.shadow.dispose()
      renderer.shadowMap.enabled = false
      renderer.shadowMap.autoUpdate = true
      dispose(scene)
    },
  }
}
