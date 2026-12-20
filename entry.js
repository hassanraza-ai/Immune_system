import {
  T,
  V,
  renderer,
  mesh,
  mat,
  flat,
  ball,
  tube,
  batch,
  sphere,
  lights,
  dispose,
  roughSphere,
  model,
  particles,
  rand,
  PI,
  membrane,
} from './graphics.js'
import { sites } from './data.js'

// Macro views locate the breach. Microbes are magnified independently of the anatomy.
export function createEntry(host, index) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(35, 1, 0.1, 75),
    group = new T.Group(),
    site = sites[index]
  lights(scene)
  scene.add(group)
  let target = V(0, 0, 1),
    shift = 0,
    drag,
    animated = [],
    blink
  const flesh = mat(0xc96b5b, { roughness: 0.63 }),
    pale = mat(0xf7af82, { roughness: 0.52 })
  const red = mat(0xac3142, { roughness: 0.48 }),
    rose = mat(0xdc5c6b, { roughness: 0.39 }),
    dark = mat(0x400d21, { roughness: 0.78 })
  const teal = mat(0x1abac5, { roughness: 0.29 }),
    ivory = mat(0xffeecb, { roughness: 0.36 })
  const loop = (x, y, z, r, h, color, width) => {
    const points = Array.from({ length: 49 }, (_, j) => [
      x + r * Math.cos((j * PI) / 24),
      y + h * Math.sin((j * PI) / 24),
      z,
    ])
    return tube(group, points, width, color, 64)
  }
  switch (index) {
    case 0: {
      // Paired beveled cut surfaces, a split in the epidermis and vessels in the dermis.
      const fat = []
      for (let j = -6; j <= 6; j++)
        for (let k = 0; k < 7; k++)
          fat.push([j * 0.43, -1.12 + rand(-0.12, 0.06), 1.3 - k * 0.44, 0.33, 0.42, 0.36])
      batch(group, roughSphere(2, 10), 0xe9a841, fat)
      for (let side of [-1, 1]) {
        const cut = new T.Shape()
        cut.moveTo(0.04, -1.56)
        cut.lineTo(2.69, -1.56)
        cut.lineTo(2.69, 1.56)
        cut.lineTo(0.15, 1.56)
        cut.lineTo(0.26, 0.85)
        cut.lineTo(0.08, 0.24)
        cut.lineTo(0.32, -0.47)
        cut.lineTo(0.17, -1.16)
        cut.closePath()
        for (const [y, h, m] of [
          [-1.02, 1.23, rose],
          [0.38, 0.42, flesh],
          [0.93, 0.13, pale],
        ]) {
          const geo = new T.ExtrudeGeometry(cut, {
            depth: h,
            bevelEnabled: true,
            bevelThickness: 0.082,
            bevelSize: 0.055,
            bevelSegments: 3,
          })
          let o = mesh(group, geo, m, 0, y, 0)
          o.rotation.x = -PI / 2
          o.scale.x = side
        }
        for (let i = 0; i < 8; i++) {
          const x = side * rand(0.72, 2.58),
            z = rand(-1.35, 1.38)
          tube(
            group,
            [
              [x, 0.98, z],
              [x + side * 0.1, 1.48, z],
              [x + side * 0.32, 1.72, z + 0.08],
            ],
            0.021,
            0x5e3427,
            8,
          )
        }
        for (let i = 0; i < 3; i++) {
          const x = side * (0.6 + i * 0.8)
          tube(
            group,
            [
              [x - 0.39, -0.76, 1.63],
              [x, -0.54, 1.67],
              [x, 0.1, 1.65],
              [x + 0.13, 0.14, 1.68],
              [x + 0.17, -0.48, 1.66],
              [x + 0.44, -0.7, 1.65],
            ],
            0.052,
            i % 2 ? 0x396aad : 0x9a1232,
            25,
          )
        }
      }
      tube(
        group,
        [
          [-2.6, -0.74, 1.62],
          [-1.3, -0.62, 1.65],
          [0, -0.76, 1.63],
          [1.8, -0.64, 1.62],
          [2.65, -0.7, 1.65],
        ],
        0.109,
        0x97142a,
      )
      for (let j = 0; j < 13; j++)
        ball(group, red, rand(-0.09, 0.09), 0.85 + rand(-0.2, 0.18), -1.5 + j * 0.24, 0.205, 0.21, 0.22)
      group.rotation.x = 0.36
      target.set(0, 1.17, 0)
      break
    }
    case 1: {
      // Cross-section through a nasal airway, with turbinates and a fringe of cilia.
      const outline = new T.Shape()
      outline.moveTo(-2.7, -0.78)
      outline.bezierCurveTo(-2.58, 0.22, -1.21, 0.35, -0.76, 1.88)
      outline.bezierCurveTo(0.25, 2.48, 2.59, 1.8, 2.59, 0.35)
      outline.lineTo(2.59, -1.97)
      outline.lineTo(1.46, -1.97)
      outline.lineTo(1.4, -0.9)
      outline.lineTo(-1.2, -0.89)
      outline.bezierCurveTo(-1.9, -0.96, -2.71, -1.3, -2.7, -0.78)
      let g = new T.ExtrudeGeometry(outline, {
        depth: 0.42,
        bevelThickness: 0.14,
        bevelSize: 0.15,
        bevelSegments: 6,
      })
      mesh(group, g, flesh, 0, 0, -0.6)
      ball(group, dark, 0.21, 0.31, 0.05, 2.07, 1.17, 0.26, 30)
      ball(group, dark, 1.88, -0.59, 0.1, 0.48, 1.46, 0.23)
      tube(
        group,
        [
          [-2.45, -0.83, 0.23],
          [-1.6, -0.45, 0.27],
          [-0.78, -0.36, 0.34],
          [1.25, -0.55, 0.36],
          [1.85, -1.85, 0.24],
        ],
        0.23,
        dark,
      )
      for (let j = 0; j < 3; j++) {
        let y = 1.03 - j * 0.57
        tube(
          group,
          [
            [1.84, y - 0.24, 0.4],
            [1.06, y, 0.42],
            [0.35, y + 0.06, 0.44],
            [-0.24 - j * 0.48, y - 0.09, 0.45],
          ],
          0.197,
          rose,
        )
      }
      const hairs = []
      for (let i = 0; i < 60; i++)
        hairs.push([-1.75 + i * 0.05, -0.55, 0.58, 0.018, rand(0.08, 0.18), 0.019, 0, 0, -0.25])
      batch(group, sphere(6), 0xe2f7de, hairs)
      target.set(-1.72, -0.38, 0.6)
      break
    }
    case 2: {
      ball(group, dark, 0, 0, 0, 2.56, 1.79, 1.38, 36)
      ball(group, rose, 0, -0.73, 1.02, 1.63, 0.53, 0.98, 34)
      ball(group, red, 0, 0.51, 1.21, 0.13, 0.37, 0.16)
      for (let s of [-1, 1]) {
        for (let j = -6; j <= 6; j++) {
          const x = 0.331 * j,
            z = 1.78 - j * j * 0.023,
            y = (0.91 - 0.009 * j * j) * s
          ball(group, rose, x, y + s * 0.18, z - 0.12, 0.336, 0.37, 0.34)
          let tooth = ball(group, ivory, x, y, z, 0.188, 0.285, 0.21, 18)
          tooth.rotation.z = j * 0.05 * s
        }
        let path = Array.from({ length: 25 }, (_, i) => {
          let a = (i * PI) / 24
          return [
            2.58 * Math.cos(a),
            s * 1.53 * Math.sin(a) * (s > 0 ? 1 - 0.16 * Math.exp(-Math.pow(5 * Math.cos(a), 2)) : 1),
            0.2 + 1.7 * Math.sin(a),
          ]
        })
        tube(group, path, 0.258, red, 54)
      }
      target.set(-1.37, 0.91, 1.69)
      break
    }
    case 3: {
      ball(group, mat(0xffe9db, { roughness: 0.26 }), 0, 0, 0, 2.28, 2.24, 2.24, 54)
      ball(group, teal, 0, 0, 2.02, 1.073, 1.073, 0.35, 48)
      loop(0, 0, 2.09, 1.04, 1.04, 0x163f51, 0.066)
      for (let i = 0; i < 100; i++) {
        let a = (i * PI) / 50,
          x = Math.cos(a),
          y = Math.sin(a)
        tube(
          group,
          [
            [0.42 * x, 0.42 * y, 2.35],
            [0.69 * x, 0.69 * y, 2.295],
            [0.96 * x, 0.96 * y, 2.17],
          ],
          rand(0.006, 0.022),
          [0x075869, 0x26948a, 0x265b68, 0xaeac65][i % 4],
          6,
        )
      }
      ball(group, 0x04121c, 0, 0, 2.32, 0.481, 0.481, 0.13, 32)
      ball(group, flat(0xffffff, 0.82), -0.34, 0.43, 2.44, 0.138, 0.165, 0.038)
      ball(group, flat(0xffffff, 0.64), -0.58, 0.27, 2.42, 0.052)
      for (let s of [-1, 1]) {
        let path = Array.from({ length: 35 }, (_, i) => {
          let a = (i * PI) / 34
          return [2.37 * Math.cos(a), s * 1.25 * Math.sin(a), 0.065 + 1.94 * Math.sin(a)]
        })
        tube(group, path, 0.137, flesh, 60)
        for (let i = -3; i <= 3; i++) {
          let y = i * 0.23
          tube(
            group,
            [
              [s * 2.16, y, 0.52],
              [s * 1.92, y + 0.04, 1.03],
              [s * 1.79, y - 0.07, 1.36],
              [s * 1.6, y + 0.03, 1.53],
            ],
            0.013,
            0xec8383,
            15,
          )
        }
      }
      blink = ball(
        group,
        mat(0xb5eafc, { transparent: true, opacity: 0.096, roughness: 0.18 }),
        0,
        0,
        0.05,
        2.38,
        2.32,
        2.39,
        48,
      )
      target.set(-1.15, -0.38, 2.08)
      break
    }
    case 4: {
      tube(
        group,
        [
          [0, 2.6, 0],
          [0, 1.96, 0],
          [0, 1.1, 0],
        ],
        0.399,
        pale,
      )
      for (let i = 0; i < 6; i++)
        loop(0, 0, -2.56 + i * 0.24, 0.396, 0.396, 0xecac93, 0.065).rotation.x = PI / 2
      for (let side of [-1, 1]) {
        tube(
          group,
          [
            [0, 1.2, 0],
            [side * 0.73, 0.73, 0],
            [side * 1.47, 0.49, 0],
          ],
          0.282,
          pale,
        )
        for (let k = 0; k < 3; k++) {
          let x = side * (0.65 + k * 0.75),
            y = k === 0 ? -1.1 : k === 1 ? -0.31 : -0.83
          tube(
            group,
            [
              [side * 1.16, 0.62, 0],
              [x, y + 0.55, 0],
              [x, y, 0],
            ],
            0.137,
            pale,
          )
          for (let i = 0; i < 14; i++) {
            const v = V().randomDirection().multiplyScalar(0.55)
            ball(group, membrane(0xec8f94, 2), x + v.x, y + v.y, v.z, 0.43, 0.45, 0.44, 15)
          }
          for (let c = 0; c < 2; c++)
            tube(
              group,
              Array.from({ length: 16 }, (_, i) => [
                x + 0.85 * Math.cos(i * 0.36),
                y + 0.84 * Math.sin(i * 0.36),
                0.4 * Math.cos(i + c) + 0.4,
              ]),
              0.044,
              c ? 0xdd2942 : 0x2e72b4,
              48,
            )
        }
      }
      target.set(1.46, 0.12, 1)
      break
    }
    case 5: {
      const villi = []
      for (let i = -4; i <= 4; i++)
        for (let j = -2; j <= 2; j++) {
          const x = i * 0.62,
            z = j * 0.62,
            h = rand(0.76, 1.52) - j * 0.22
          villi.push([x, h - 1.47, z, 0.346, h, 0.362, rand(-0.1, 0.1), 0, rand(-0.15, 0.15)])
          if (j === 2)
            for (let s of [-1, 1])
              tube(
                group,
                [
                  [x, -1.74, z + 0.26],
                  [x + s * 0.12, -0.97, z + 0.32],
                  [x + s * 0.11, h * 1.65 - 1.5, z + 0.283],
                  [x, h * 1.83 - 1.54, z + 0.18],
                ],
                0.037,
                s > 0 ? 0x4144a2 : 0xbf1f37,
                15,
              )
        }
      batch(group, roughSphere(3, 18), membrane(0xe79871, 2), villi)
      ball(group, rose, 0, -1.6, 0, 3.09, 0.42, 1.89)
      group.rotation.x = 0.18
      target.set(0.41, 0.52, 0.5)
      break
    }
  }
  // Render a small group approaching the vulnerable surface.
  for (let j = 0; j < 5; j++) {
    const m = model(site.threats[j % site.threats.length])
    m.scale.setScalar(0.143 + j * 0.009)
    group.add(m)
    animated.push(m)
  }
  const dust = particles(scene, 580)
  host.onpointerdown = (e) => {
    drag = [e.clientX, shift]
    host.setPointerCapture(e.pointerId)
  }
  host.onpointermove = (e) => {
    if (drag) shift = drag[1] + (e.clientX - drag[0]) * 0.014
  }
  host.onpointerup = host.onpointercancel = () => (drag = null)
  return {
    update(t) {
      let b = host.getBoundingClientRect(),
        sz = Math.max(1, Math.min(b.width, b.height))
      cam.aspect = innerWidth / innerHeight
      cam.position.z = (11.55 * innerHeight) / sz
      cam.setViewOffset(
        innerWidth,
        innerHeight,
        innerWidth * 0.5 - b.x - b.width * 0.5,
        innerHeight * 0.5 - b.y - b.height * 0.5,
        innerWidth,
        innerHeight,
      )
      group.rotation.y = shift + Math.sin(t * 0.36) * 0.19
      dust.position.x = 2 * Math.sin(t * 0.16)
      for (let j = 0; j < animated.length; j++) {
        let m = animated[j],
          p = 1 - ((t * 0.19 + j * 0.2) % 1)
        m.position
          .copy(target)
          .add(
            V(
              index === 1 ? -1.5 * p : Math.sin(8 * p + j) * 0.41,
              index === 1 ? -0.32 * p : 1.43 * p,
              1.11 * p + 0.21,
            ),
          )
        m.rotation.set(j, t * 0.85 + j, t * 0.5)
      }
      if (blink) blink.scale.y = 2.34 + 0.04 * Math.sin(t * 2)
      renderer.render(scene, cam)
    },
    dispose() {
      dispose(scene)
      for (let m of [flesh, pale, red, rose, dark, teal, ivory]) m.dispose()
    },
  }
}
