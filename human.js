import { T, mesh, ball, flat, V } from './graphics.js'
const pi = Math.PI
function joint(parent, x, y, z) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
function block(parent, m, x, y, z, w, h, d) {
  return mesh(parent, new T.BoxGeometry(w, h, d), m, x, y, z)
}
function limb(parent, m, y, r1, r2, length, z = 0) {
  const o = mesh(parent, new T.CylinderGeometry(r1, r2, length, 12), m, 0, y, z)
  return o
}
// Articulated hiker. Each foot swings from hip, knee and ankle. The upper body
// is a separate hierarchy so gestures can blend with the walking cycle.
export function hiker(parent, coat = 0xf27530, skin = 0xb56a45, hero = true) {
  const root = joint(parent, 0, 0, 0)
  const pelvis = joint(root, 0, 0.92, 0),
    trunk = joint(pelvis, 0, 0.06, 0)
  const trousers = 0x244157,
    boots = 0x402b28,
    hair = 0x291c20,
    pack = 0x19575c
  ball(pelvis, trousers, 0, 0.016, 0, 0.227, 0.167, 0.153)
  limb(trunk, coat, 0.284, 0.244, 0.2, 0.478).scale.z = 0.72
  ball(trunk, coat, 0, 0.492, 0, 0.261, 0.114, 0.161)
  ball(trunk, coat, 0, 0.045, 0, 0.22, 0.109, 0.157)
  limb(trunk, 0x253442, 0.035, 0.213, 0.216, 0.057).scale.z = 0.77
  block(trunk, 0xe4b055, 0, 0.044, 0.167, 0.081, 0.048, 0.014)
  block(trunk, 0x533c31, 0, 0.3, 0.171, 0.014, 0.425, 0.011)
  limb(trunk, skin, 0.603, 0.087, 0.089, 0.158)
  const head = joint(trunk, 0, 0.68, 0.014)
  ball(head, skin, 0, 0.097, 0.017, 0.167, 0.207, 0.17, 22)
  ball(head, skin, 0, 0.029, 0.047, 0.14, 0.117, 0.135)
  ball(head, skin, 0, 0.074, 0.189, 0.028, 0.038, 0.024)
  ball(head, hair, 0, 0.178, -0.018, 0.184, 0.173, 0.188, 20)
  ball(head, hair, 0, 0.088, -0.075, 0.174, 0.16, 0.124)
  ball(head, hair, 0, 0.011, 0.114, 0.135, 0.103, 0.078, 16)
  ball(head, skin, 0, 0.036, 0.13, 0.12, 0.075, 0.066)
  ball(head, 0x5c2f27, 0, 0.02, 0.196, 0.046, 0.007, 0.004)
  for (let s of [-1, 1]) {
    ball(head, skin, s * 0.165, 0.063, 0.016, 0.035, 0.053, 0.028)
    ball(head, hair, s * 0.062, 0.105, 0.172, 0.014, 0.019, 0.012)
    ball(head, hair, s * 0.062, 0.141, 0.166, 0.041, 0.009, 0.012).rotation.z = s * 0.08
  }
  if (hero) {
    ball(head, 0x163d4a, 0, 0.244, -0.005, 0.2, 0.121, 0.204, 20)
    limb(head, 0x276771, 0.215, 0.204, 0.208, 0.067)
    ball(head, 0x1d5662, 0, 0.199, 0.195, 0.194, 0.024, 0.144)
    block(head, 0xf1c157, 0, 0.26, 0.195, 0.077, 0.054, 0.009)
    ball(trunk, 0xc7502e, 0, 0.54, -0.119, 0.236, 0.109, 0.127)
    const bag = joint(trunk, 0, 0.29, -0.175)
    block(bag, pack, 0, 0, -0.057, 0.371, 0.42, 0.173)
    ball(bag, pack, 0, 0.204, -0.05, 0.194, 0.086, 0.111)
    block(bag, 0x2a7875, 0, -0.047, -0.164, 0.31, 0.24, 0.09)
    block(bag, 0x103643, 0, 0.075, -0.215, 0.308, 0.023, 0.011)
    block(bag, 0xf9b650, 0, -0.022, -0.214, 0.077, 0.066, 0.014).rotation.z = pi / 4
    const roll = limb(bag, 0xe3ac55, 0.251, 0.078, 0.078, 0.478, -0.061)
    roll.rotation.z = pi / 2
    for (let s of [-1, 1]) {
      const strap = limb(bag, 0x47372e, 0.251, 0.081, 0.081, 0.036, -0.061)
      strap.rotation.z = pi / 2
      strap.position.x = s * 0.125
      block(trunk, pack, s * 0.154, 0.354, 0.129, 0.061, 0.408, 0.043).rotation.z = -s * 0.09
      block(bag, 0x162d38, s * 0.14, 0.159, -0.152, 0.028, 0.17, 0.031)
      block(bag, 0xd8ac5a, s * 0.14, 0.113, -0.176, 0.038, 0.04, 0.018)
    }
    const bottle = limb(bag, 0x8ededd, -0.08, 0.042, 0.046, 0.208, -0.076)
    bottle.position.x = 0.212
    limb(bag, 0x26353c, 0.043, 0.029, 0.03, 0.038, -0.076).position.x = 0.212
  }
  const parts = []
  for (let s of [-1, 1]) {
    const hip = joint(pelvis, s * 0.113, 0, 0),
      knee = joint(hip, 0, -0.407, 0),
      foot = joint(knee, 0, -0.389, 0)
    limb(hip, trousers, -0.201, 0.113, 0.086, 0.409)
    ball(knee, trousers, 0, 0, 0, 0.089, 0.103, 0.095)
    limb(knee, trousers, -0.178, 0.089, 0.068, 0.358)
    limb(knee, boots, -0.341, 0.081, 0.081, 0.106)
    ball(foot, boots, 0, -0.021, 0.041, 0.093, 0.089, 0.163)
    block(foot, 0x152630, 0, -0.085, 0.049, 0.177, 0.049, 0.293)
    block(foot, 0xca8947, 0, 0.017, 0.119, 0.141, 0.021, 0.038)
    const arm = joint(trunk, s * 0.244, 0.485, 0),
      elbow = joint(arm, 0, -0.285, 0)
    ball(arm, coat, 0, 0, 0, 0.099, 0.106, 0.104)
    limb(arm, coat, -0.121, 0.098, 0.077, 0.243)
    limb(arm, 0xedbe78, -0.234, 0.082, 0.08, 0.037)
    limb(arm, skin, -0.265, 0.067, 0.068, 0.062)
    ball(elbow, skin, 0, 0, 0, 0.07)
    limb(elbow, skin, -0.121, 0.073, 0.048, 0.242)
    ball(elbow, skin, 0, -0.277, 0.012, 0.054, 0.089, 0.064)
    ball(elbow, skin, -s * 0.044, -0.256, 0.044, 0.029, 0.046, 0.036)
    if (hero && s < 0) limb(elbow, 0x152832, -0.2, 0.06, 0.058, 0.044)
    parts.push({ hip, knee, foot, arm, elbow, s })
  }
  const shade = mesh(root, new T.CircleGeometry(1, 18), flat(0x102d2f, 0.32), 0, 0.022, 0)
  shade.rotation.x = -pi / 2
  shade.scale.set(0.4, 0.26, 1)
  let cycle = 0,
    blend = 0,
    gesture = '',
    elapsed = 10
  return {
    root,
    act(name) {
      gesture = name
      elapsed = 0
    },
    update(t, dt, speed, resting = false, sick = 0) {
      cycle += dt * speed * 2.29
      blend += (Math.min(1, speed * 0.5) - blend) * Math.min(1, dt * 13)
      elapsed += dt
      const amount = elapsed < 2.1 ? Math.min(1, elapsed * 4, (2.1 - elapsed) * 3) : 0
      const cough = gesture === 'cough' ? amount * Math.abs(Math.sin(elapsed * 6)) : 0
      const wave = Math.sin(cycle),
        breath = Math.sin(t * (sick ? 4 : 2.5)) * 0.008
      pelvis.position.y = 0.92 + breath + Math.abs(wave) * blend * 0.053 - (resting ? 0.413 : 0)
      trunk.rotation.x =
        (resting ? 0.21 : 0) +
        blend * 0.095 +
        sick * 0.12 +
        cough * 0.32 +
        (gesture === 'gut' ? amount * 0.27 : 0)
      trunk.rotation.y = wave * blend * 0.12
      head.rotation.x = (resting ? 0.22 : 0) + sick * 0.12 + cough * 0.27 + amount * 0.11
      head.rotation.y = 0.12 * Math.sin(t * 0.93) * (1 - blend)
      for (let { hip, knee, foot, arm, elbow, s } of parts) {
        let stride = wave * s * blend
        hip.rotation.x = resting ? -1.38 : stride * 0.57 - 0.09 * blend
        knee.rotation.x = resting ? 1.56 : blend * (0.11 + 0.74 * Math.max(0, -Math.cos(cycle) * s))
        foot.rotation.x = resting ? -0.18 : -hip.rotation.x - knee.rotation.x + stride * 0.19
        arm.rotation.set(resting ? -0.65 : -stride * 0.47, 0.02 * s, 0.103 * s)
        elbow.rotation.set(resting ? -0.73 : -0.21 - blend * 0.31, 0, 0)
        if (amount > 0) {
          if (gesture === 'scratch') {
            arm.rotation.x -= amount * (s < 0 ? 0.79 : 1.13)
            arm.rotation.y += amount * (s < 0 ? 0.21 : -0.61)
            elbow.rotation.x -= amount * (s < 0 ? 0.37 : 1 + 0.17 * Math.sin(t * 17))
            elbow.rotation.z -= s * amount * 0.23
          } else if (s === 1 || gesture === 'gut') {
            arm.rotation.x -= amount * (gesture === 'gut' ? 0.45 : 1.08)
            elbow.rotation.x -= amount * (gesture === 'gut' ? 0.84 : 1.87)
            elbow.rotation.z -= s * amount * 0.45
            arm.rotation.y -= s * amount * 0.45
          }
        }
      }
    },
  }
}
