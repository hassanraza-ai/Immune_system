import { T, mesh, tube, mat } from './graphics.js'

// Planks are curved strips cut from the same hull as the cross ribs.
function plank(u,v){
  const breadth=Math.max(0,1-u*u)
  return [u*1.73,.28*u**4+.4*(1-Math.cos(v)),breadth*.46*Math.sin(v)]
}
export function boat(parent){
  const hull=new T.Group()
  parent.add(hull)
  const skin=new T.Group()
  hull.add(skin)
  for(let side of [-1,1]){
    const vertices=[],colors=[],indices=[]
    for(let strip=0;strip<10;strip++){
      const tint=new T.Color([0xb46530,0xc47d41,0xd7944c,0xaf582d][strip%4])
      if(strip===8)tint.setHex(0x147679)
      for(let j=0;j<=28;j++){
        const u=j/14-1
        const idx=vertices.length/3
        for(let k of [0,1]){
          vertices.push(...plank(u,side*(strip+k*.989)*.15))
          const grain=.96+.04*Math.sin(u*8+strip*3)
          colors.push(tint.r*grain,tint.g*grain,tint.b*grain)
        }
        if(j)indices.push(idx-2,idx-1,idx,idx,idx-1,idx+1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    g.computeVertexNormals()
    mesh(skin,g,mat(0xffffff,{side:T.DoubleSide,vertexColors:true,roughness:.38}))
    tube(hull,Array.from({length:17},(_,j)=>plank(j/8-1,side*1.5)),.023,0x70371c,36)
    const bench=mesh(skin,new T.BoxGeometry(.26,.027,.72),0xf1b762,side*.77,.34,0)
    bench.rotation.z=side*.04
  }
  for(let i=-4;i<=4;i++){
    const rib=tube(hull,Array.from({length:11},(_,j)=>plank(i*.19,(j-5)*.3)),.015,0x8d492a,14)
    rib.position.y=.013
  }
  return {hull,skin}
}

// A hand-drawn lake print with progressively visible boats and a wood frame.
export function homePrint(room){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=288
  const c=canvas.getContext('2d')
  const sky=c.createLinearGradient(0,0,0,288)
  sky.addColorStop(0,'#5188a7');sky.addColorStop(.57,'#ffc58b');sky.addColorStop(1,'#31747b')
  c.fillStyle=sky;c.fillRect(0,0,512,288)
  c.fillStyle='#ffe5ab';c.beginPath();c.arc(325,114,49,0,2*Math.PI);c.fill()
  for(let k=0;k<3;k++){
    c.fillStyle=['#62758b','#415e6d','#254a54'][k]
    c.beginPath();c.moveTo(0,188)
    for(let x=0;x<=512;x+=4)c.lineTo(x,96+24*k+24*Math.sin(x/43+k)+9*Math.cos(x/17+k*7)+4*Math.sin(x*3))
    c.lineTo(512,188);c.fill()
  }
  c.fillStyle='#225669';c.fillRect(0,188,512,100)
  for(let j=0;j<155;j++){
    c.fillStyle=j%4?'#417f89':'#ebaf73'
    c.fillRect((j*139)%508,190+(j*37)%96,9+(j%35),2)
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  mesh(room,new T.BoxGeometry(1.97,1.16,.09),0x3c2620,0,1.87,-2.68)
  mesh(room,new T.PlaneGeometry(1.88,1.07),new T.MeshBasicMaterial({map:texture}),0,1.87,-2.629)
  const model=boat(room)
  model.hull.scale.setScalar(.32)
  model.hull.position.set(.41,1.045,-2.38)
  mesh(room,new T.BoxGeometry(1.55,.065,.43),0xbb7f48,.45,1.01,-2.48)
  const pennant=mesh(room,new T.ConeGeometry(.12,.27,3),0xeda744,-.12,1.21,-2.38)
  return {update(s){model.hull.visible=s.story.stage>=3;pennant.visible=s.story.relays>0},dispose(){texture.dispose()}}
}
