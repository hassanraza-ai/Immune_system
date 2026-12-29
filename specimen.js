import { T, model, mesh, membrane, ball, roughSphere, tube } from './graphics.js'

// Enlarged activity markers use different silhouettes as well as color.
const sentinels = {
  memory:[0xe9a0f8,.86,10],bcell:[0x6be6de,.88,12],
  helper:[0x84d6fa,.86,7], regulatory:[0xad8ffa,.83,5], plasma:[0xffcb67,.95,12],
  mystery:[0xcaa7ff,.86,9],
  pollen: [0xffbf45, .52, 12],
  mast: [0xe290ff, .95, 19],
  eosinophil: [0xff946f, .92, 24],
  atypical: [0x9de47b, .92, 8],
  nk: [0x95d8fa, .91, 7],
  dendritic: [0xffd4b4, .7, 8],
  platelet: [0xffbd9f, .78, 0],
}
export function specimen(key) {
  if (!Object.hasOwn(sentinels,key)) return model(key)
  const [color,r,n] = sentinels[key]
  const group = new T.Group()
  const shell = membrane(color, 2)
  mesh(group, roughSphere(n + 1, 16), shell).scale.set(r, key === 'platelet' ? .26 : r, r)
  if(key==='eosinophil') for(const side of [-1,1]) ball(group,0x904292,.32*side,.42,.48,.34)
  for (let j=0;j<n;j++) {
    const y=1-2*(j+.5)/n, a=2.39996*j, radial=Math.sqrt(1-y*y)
    const x=radial*Math.cos(a), z=radial*Math.sin(a)
    if(key==='dendritic') {
      tube(group, [[.45*x,.45*y,.45*z],[x+.14,y,z],[1.65*x,1.65*y,1.65*z]],.066,shell,7)
    } else {
      const dot = key==='mast' ? 0x7633a3 : key==='nk' ? 0x347ebd : 0xffdd70
      ball(group,dot,x*r,y*r,z*r,key==='pollen'?.105:.15,undefined,undefined,8)
    }
  }
  return group
}
