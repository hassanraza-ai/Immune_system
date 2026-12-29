import { T, ball, tube, mat } from './graphics.js'

// Original schematic landmarks in the atlas coordinate system, mirrored
// across the sagittal plane. These meshes never enter the simulation.
export function landmarks(root) {
  const nerves = new T.Group(), muscles = new T.Group()
  root.add(nerves,muscles)
  const gold = new T.MeshBasicMaterial({color:0xffdb73})
  const fibre = (path, radius=.0024) => tube(nerves,path,radius,gold,18)
  fibre([[0,1.61,0],[0,1.47,-.047],[0,1.25,-.075],[0,1.01,-.06],[0,.89,-.056]],.006)
  for (const side of [-1,1]) {
    const mirror = p=>p.map(([x,y,z])=>[side*x,y,z])
    const branch = (p,r) => fibre(mirror(p),r)
    branch([[0,1.51,-.04],[.06,1.42,-.013],[.178,1.347,0],[.22,1.12,-.02],[.26,.945,.005],[.29,.81,.02]])
    branch([[0,1.04,-.062],[.075,.883,-.076],[.096,.709,-.062],[.096,.455,-.034],[.105,.245,-.037],[.093,.072,-.02],[.098,.036,.115]],.003)
    branch([[0,1.05,-.06],[.066,.912,.02],[.08,.69,.045],[.084,.46,.018],[.09,.224,.017]])
    branch([[0,1.57,-.01],[.02,1.59,.03],[.034,1.6,.076]])
    for(let j=0;j<9;j++) {
      const y=1.365-.033*j
      branch([[0,y,-.073],[.08,y-.015,-.06],[.13,y-.044,0],[.072,y-.065,.067]],.0016)
    }
    for (let j=-2;j<=2;j++) {
      branch([[.277,.88,.012],[.29+j*.008,.81,.02],[.303+j*.015,.742+Math.abs(j)*.011,.023]],.0015)
      branch([[.095,.085,-.022],[.096+j*.009,.045,.043],[.095+j*.016,.025,.136]],.0014)
    }
    // A tapered bundle between two attachment landmarks with a lighter insertion.
    const bundle = (a,b,w,d,c=0xc34249) => {
      const [from,to]=mirror([a,b]).map(p=>new T.Vector3(...p))
      const center=from.clone().lerp(to,.5)
      const unit=ball(muscles,mat(c),...center.toArray(),w,from.distanceTo(to)*.52,d,16)
      unit.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.clone().sub(from).normalize())
      const start=from.clone().lerp(to,.87)
      tube(muscles,[start.toArray(),start.clone().lerp(to,.7).toArray(),to.toArray()],w*.21,mat(0xf2ac8e),6)
    }
    bundle([.034,1.48,.012],[.158,1.39,-.033],.029,.048)
    bundle([.14,1.414,.004],[.206,1.278,.002],.052,.061,0xd96154)
    for(let j=0;j<4;j++) bundle([.014,1.393-j*.034,.064],[.164,1.35-j*.008,.047],.022,.032,j%2?0xd84e46:0xb83943)
    for(let j=0;j<4;j++) bundle([.034,1.245-j*.064,.081],[.032,1.188-j*.064,.081],.031,.023,0xd96154)
    bundle([.132,1.238,.02],[.079,1.005,.034],.041,.049)
    bundle([.169,1.338,-.047],[.069,1.075,-.084],.069,.028)
    for(const z of [-.031,.032]) {
      bundle([.188,1.315,z],[.225,1.094,z-.015],.033,.029)
      bundle([.225,1.096,z-.014],[.278,.882,z*.4],.027,.019,0xad3645)
      bundle([.08,.96,z],[.09,.464,z],.072,.049)
    }
    bundle([.095,.979,-.076],[.095,.789,-.083],.08,.064,0xb53646)
    bundle([.071,.445,-.04],[.098,.128,-.045],.046,.04)
    bundle([.11,.439,.012],[.093,.083,.012],.027,.021,0xdc6557)
  }
  nerves.visible=muscles.visible=false
  return { nerves, muscles }
}
