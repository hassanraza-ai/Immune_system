export const stops = [
  [0, 12],
  [-25, 6],
  [-24, -21],
  [0, -34],
  [27, -17],
  [27, 13],
  [0, 35],
].map(([x, z]) => ({ x, z }))
export const trails = [
  [6, 0],
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 0],
  [0, 3],
  [2, 4],
  [6, 5],
  [6, 1],
]
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const lake = { x: 14, z: -3, rx: 8, rz: 10 }
