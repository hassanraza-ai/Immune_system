import { habitats } from './habitats.js'
import { airways } from './airways.js'
import { histology } from './histology.js'
import { T,V,mesh,mat,flat,tube,ball,ring,batch,sphere,membrane,erythrocyte,software,tier } from './graphics.js'
import { places,paths,branches,along,curve,margin,floorY,distance,clamp,tileKey,tileSize } from './geography.js'

const palette=[0xaf695f,0x529da7,0xb06485,0x478cca,0x417d87,0xaa6d4d,0xc77c6f,0x996564,0x956a84,0xb7485e,0x98525b,0x804982,0xd2833d,0x229783,0x7761ae]
const hash=(x,y)=>{const u=Math.sin(x*127.1+y*311.7)*43758;return u-Math.floor(u)}
const tau=Math.PI*2
const high=(x,z,h=0)=>[x,floorY(x,z)+h,z]

function ground(scene){
  const vertices=[],indices=[],shades=[],edge=[]
  const land=new T.Color(0x215468),pale=new T.Color(0x457c84)
  const tint=palette.map(c=>new T.Color(c))
  for(let z=-190;z<=180;z++)for(let x=-90;x<=90;x++){
    const k=edge.length,m=margin(x,z)
    edge.push(m)
    vertices.push(...high(x,z))
    const c=land.clone().lerp(pale,.45+.38*Math.sin(x*.19+z*.22))
    if(m>-3){
      for(let i=0;i<places.length;i++){
        const d=distance(places[i],[x,z])
        if(d<20)c.lerp(tint[i],.95*clamp((20-d)/12,0,1))
      }
      if(z< -68 && z> -100 && x>8)c.lerp(tint[4],.5)
    }
    shades.push(c.r,c.g,c.b)
    if(z>-190 && x>-90 && m>-3)indices.push(k-182,k-1,k,k-182,k,k-181)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('pigment',new T.Float32BufferAttribute(shades,3))
  geo.setAttribute('shore',new T.Float32BufferAttribute(edge,1))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const material=new T.ShaderMaterial({
    uniforms:{clock:{value:0},blend:{value:0},light:{value:1},focus:{value:V()},haze:{value:55},watch:{value:new Array(15).fill(1)},centers:{value:places.map(p=>new T.Vector2(...p))}},
    vertexShader:`attribute vec3 pigment;attribute float shore;
      varying vec3 base; varying vec3 pos; varying float rim;
      void main(){pos=position;base=pigment*(.82+.54*dot(normal,normalize(vec3(-1.,.65,-1.))));rim=shore;
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:`varying vec3 base;varying vec3 pos;varying float rim;
      uniform float clock,blend,light,haze,watch[15];uniform vec2 centers[15];uniform vec3 focus;
      vec2 rnd(vec2 p){vec3 h=fract(vec3(p.xyx)*vec3(.113,.127,.119));h+=dot(h,h.yzx+19.19);return fract((h.xx+h.yz)*h.zy);}
      void main(){
        if(rim<0.)discard;
        vec2 p=pos.xz*1.32;
        p+=.13*sin(p.yx*1.7);
        vec2 g=floor(p); vec2 q=fract(p);float d=3.;float second=3.;vec2 offset=vec2(0.);
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 ij=vec2(float(i),float(j));
          vec2 delta=ij+.2+.6*rnd(ij+g)-q;
          float r=dot(delta,delta);
          if(r<d){second=d;d=r;offset=delta;}else second=min(second,r);
        }
        float detail=1.-smoothstep(40.,180.,haze);
        float gap=smoothstep(0.,.21,second-d);
        float cell=.56+.48*gap-.22*exp(-32.*d)+.33*offset.y;
        float veins=abs(sin(pos.x*1.2+.53*pos.z+sin(pos.z*.73)*2.2));
        vec3 color=base*mix(.93,cell,detail)+.028*vec3(.1,.85,1.)*pow(veins,20.);
        // Surface relief, refracted light and soft contact shading.
        vec2 xy=pos.xz;
        float relief=gap*.13-.02*exp(-12.*d);
        vec3 normal=normalize(vec3(dFdx(relief),dFdy(relief),.04+fwidth(xy.x)+fwidth(xy.y)));
        float glint=pow(max(0.,dot(normal,normalize(vec3(.34,.52,.78)))),12.);
        float wave=.5+.5*sin(1.3*xy.x+sin(xy.y*.92+clock*.42)+.82*xy.y+clock*.21);
        float fibres=sin(19.*xy.y+11.*xy.x+4.*sin(xy.x+xy.y*.94));
        color*=1.+detail*(.13*wave+.17*normal.y-.075*fibres*(1.-smoothstep(17.,48.,haze)));
        color+=detail*(vec3(.074,.095,.115)*glint+.09*base*pow(wave,10.));
        color+=vec3(.048,.16,.17)*exp(-rim*.75);
        float cover=.28;
        for(int i=0;i<15;i++)cover=max(cover,watch[i]*(1.-smoothstep(5.,27.,distance(pos.xz,centers[i]))));
        color*=.42+.58*cover;
        float mist=smoothstep(haze*.41,haze*1.52,length(pos-focus));
        color=mix(color,vec3(.008,.038,.06),.8*mist);
        gl_FragColor=vec4(mix(color*light,vec3(.00121,.008,.0168),blend),1.);
        #include <colorspace_fragment>
      }`
  })
  mesh(scene,geo,material)
  return material.uniforms
}

// Generate small deterministic surface relief in the neighborhood of the
// camera. Shared boundary coordinates come from the same continuous floor.
function relief(scene){
  const tiles=new Map()
  let last=''
  return (p,d)=>{
    const key=tileKey(p)+(d>56?'far':'near')
    if(key===last)return
    last=key
    const keep=new Set()
    const [a,b]=p.map(v=>Math.floor(v/tileSize))
    const size=software?6:10
    const extent=software?1:2
    if(d<56)for(let i=a-extent;i<=a+extent;i++)for(let j=b-extent;j<=b+extent;j++){
      const id=i+','+j
      keep.add(id)
      if(tiles.has(id))continue
      const points=[]
      for(let m=0;m<size;m++)for(let n=0;n<size;n++){
        const x=(i+(m+.5)/size)*tileSize,z=(j+(n+.5)/size)*tileSize
        if(margin(x,z)<.25)continue
        const w=.18+.23*hash(x,z)
        points.push([...high(x,z,-.075),w,w*.47,w*.93,0,hash(z,x)*tau,0])
      }
      if(points.length)tiles.set(id,batch(scene,sphere(6),mat(0x44797d),points))
    }
    for(const [id,t] of tiles)if(!keep.has(id)){t.removeFromParent();t.dispose();tiles.delete(id)}
  }
}

// Optional orientation layers occupy the same ground as circulation.
function anatomy(scene){
  const overlays=new Map()
  const lines=[
    [[0,-152],[0,-104],[1,-70],[0,-36],[0,4]],
    ...[-1,1].flatMap(s=>[
      [[0,-101],[s*32,-96],[s*47,-54],[s*65,4],[s*69,17]],
      [[0,0],[s*14,8],[s*17,86],[s*18,150],[s*24,168]]
    ])
  ]
  for(const layer of [7,15,16]){
    const group=new T.Group()
    scene.add(group)
    overlays.set(layer,group)
    const c=layer===7?0xfff0c6:layer===15?0xffc954:0xbe3851
    for(const line of lines){
      for(let j=1;j<line.length;j++){
        const [x,z]=line[j-1],[u,v]=line[j]
        const half=Math.hypot(x-u,z-v)*.5
        if(layer===16){
          const o=ball(group,c,(x+u)/2,1.58,(z+v)/2,4,1.8,half)
          o.rotation.y=Math.atan2(u-x,v-z)
        }else{
          const w=layer===7?1.8:.56
          tube(group,[[x,2,z],[u,2,v]],w,flat(c),4)
          ball(group,c,x,2,z,w*1.55)
          if(layer===15)for(const s of [-1,1])
            tube(group,[[(x+u)*.5,2,(z+v)*.5],[u+s*5,2,v]],.22,flat(c),8)
        }
      }
    }
  }
  return layer=>overlays.forEach((g,i)=>g.visible=layer===i)
}

function landscape(scene){
  const land=[]
  for(const [i,[x,z]] of places.entries()){
    const g=new T.Group()
    scene.add(g)
    land.push(g)
    const lumps=[],spores=[],fade={value:1}
    const mid=floorY(x,z)
    const dot=(a,b,w,h=w)=>lumps.push([...high(a,b,h*.41),w,h,w])
    const root=(pts,r,c)=>tube(g,pts.map(([u,v,h])=>high(x+u,z+v,h)),r,c,20)
    if([0,6,7,8].includes(i)){
      // Lobules and connective fibres below the stratified skin.
      for(let j=-6;j<=6;j++)for(let n=0;n<3;n++){
        const u=x+j*.94,v=z-6.5-n*.84+.22*Math.cos(j)
        if(margin(u,v)>.6)dot(u,v,.43+.24*hash(u,v),.5+.27*hash(v,u))
      }
    }else if(i===4){
      g.userData.animate=airways(g)
    }else if(i===5){
      for(let k=0;k<240;k++){
        const a=k*2.399,r=6+hash(k,1)*13,u=x+r*Math.cos(a),v=z+r*Math.sin(a)*.78
        dot(u,v,.43+hash(k,8)*.28,1.1+hash(k,4)*1.9)
      }
      for(let k=-2;k<=2;k++)root(Array.from({length:16},(_,j)=>[j*1.8-13,9+k*1.4+.66*Math.sin(j),.51]),.69,0xb86461)
    }else if(i===14){
      for(let k=-5;k<=5;k++)root(Array.from({length:20},(_,j)=>[(j-9)*1.15,k*1.76+.62*Math.sin(j*.79+k),1.45+.7*Math.sin(j*.18)]),.82,0xad8cc8)
      for(let j=0;j<52;j++)dot(x+13*Math.cos(j*tau/52),z+11*Math.sin(j*tau/52),.76,1.55)
    }else if(i===9){
      for(const s of [-1,1])lumps.push([x+s*1.77,mid+2,z,2.72,2.61,4.25,.09,-s*.46,.17])
      root([[0,0,2],[0,-3,5],[3,-4,4],[4,-6,.4]],.86,0xf1615c)
    }else if(i===13||i===12){
      for(let j=0;j<6;j++){
        const a=j*tau/6,u=x+Math.cos(a)*3.3,v=z+Math.sin(a)*2.7
        dot(u,v,1.45,i===12?2.35:1.24)
        for(let k=0;k<7;k++)spores.push([...high(u+Math.cos(k)*.78,v+Math.sin(k)*.78,i===12?3:1.53),.26])
        tube(g,[high(u,v,.81),high(x,z,2),high(x,z+3.5,.49)],.26,0x76ead2,12)
      }
      const halo=ring(g,4.9,0x8affe5,.21,.86)
      halo.position.set(x,mid+1,z)
    }else if(i===3){
      dot(x,z-7.8,2.45,1.7)
      ball(g,0x1a456b,x,mid+2.19,z-7.8,1.62,.52,1.62)
      ball(g,0x071f3a,x,mid+2.66,z-7.8,.72,.26,.72)
    }else{
      for(let j=0;j<70;j++){
        const u=x+Math.cos(j*2.4)*(5+hash(j,i)*4),v=z+Math.sin(j*2.4)*(5+hash(i,j)*4)
        if(margin(u,v)>1 && (i>2||v>z-3||v<z-6.5))dot(u,v,i<3?.24:1.24,(i<3?1:1.7)+hash(j,4))
      }
    }
    if(lumps.length)batch(g,sphere(software?7:11),membrane([0xb37a75,0x85c2cc,0xe78284,0xb9e4fc,0xcb7996,0xe09474,0xcf847b,0xc27b78,0x945272,0xd33b52,0xa85752,0xb16293,0xffaf63,0x5ed6ac,0xa4bcfc][i],0,fade),lumps)
    if(spores.length)batch(g,sphere(7),flat(i===12?0xffe6a1:0xc3f4ec),spores)
    if(i===4)continue
    // Shared materials are also used by units. Only terrain fades on zoom.
    const materials=new Map()
    g.traverse(o=>{
      if(!o.material?.shared)return
      const src=o.material
      if(!materials.has(src)){
        const m=src.clone()
        m.transparent=true
        materials.set(src,m)
      }
      o.material=materials.get(src)
    })
    const layer=i===13?5:i===12?2:3
    g.userData.animate=(t,amount,blend)=>{
      fade.value=amount[layer]*(1-blend)
      for(const [src,m] of materials){
        m.opacity=src.opacity*fade.value
        m.depthWrite=src.depthWrite&&m.opacity>.6
      }
    }
  }
  return land
}

export function country(scene){
  const local=new T.Group()
  scene.add(local)
  const sections=histology(local),environment=habitats(local)
  const floor=ground(local),surface=relief(local),land=landscape(local),highlight=anatomy(local)
  const runs=[...paths,...branches],vessel=new T.Group(),motes=new T.Group()
  local.add(vessel,motes)
  const channels=[]
  const red=mat(0x9f213f,{roughness:.36}),blue=mat(0x226492,{roughness:.34})
  const pulse={value:0}
  for(const m of [red,blue]){
    m.onBeforeCompile=shader=>{
      shader.uniforms.pulse=pulse
      shader.vertexShader='uniform float pulse; varying vec3 wall; varying float beat;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        wall=position;
        beat=pow(max(0.,sin(pulse-length(position.xz-vec2(6.,-94.))*.26)),6.);
        transformed+=normal*.028*beat;
      `)
      shader.fragmentShader='varying vec3 wall; varying float beat;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 q=wall*9.;
        float seam=abs(sin(q.x+.55*q.y)+.7*sin(q.z+cos(q.x*.73))+.4*sin(q.y));
        float edge=1.-smoothstep(.05,.14+fwidth(seam),seam);
        diffuseColor.rgb*=.97+.26*beat-.29*edge;
      `)
    }
  }
  const rims=mat(0xff756e,{emissive:0x88212c}),cool=mat(0x63bbed,{emissive:0x183456})
  for(const [i,path] of runs.entries()){
    const strips=[[],[],[],[]]
    const steps=Math.max(12,Math.ceil(path.total/.74))
    const w=i>=places.length?.27:.62
    for(let j=0;j<=steps;j++){
      const [x,z]=along(path,j/steps),[u,v]=along(path,(j+.2)/steps)
      const a=j===steps?Math.atan2(z-strips[0].at(-1)[2],x-strips[0].at(-1)[0])+Math.PI/2:Math.atan2(v-z,u-x)+Math.PI/2
      for(const [k,r] of [0,-w,w,2.3*w].entries()){
        strips[k].push(high(x+Math.cos(a)*r,z+Math.sin(a)*r,k===3?.21:.26))
      }
    }
    const g=new T.Group()
    vessel.add(g)
    tube(g,strips[0],w,red,steps)
    tube(g,strips[1],w*.18,rims,steps)
    tube(g,strips[2],w*.18,rims,steps)
    tube(g,strips[3],w*.62,blue,steps)
    // Tapered capillary arcade returning from the arterial to venous side.
    const a=strips[0].at(-1),b=strips[3].at(-1)
    const mid=a.map((v,j)=>(v+b[j])*.5)
    const dx=(b[0]-a[0])*.6,dz=(b[2]-a[2])*.6
    ball(g,red,...a,w*.99)
    ball(g,blue,...b,w*.62)
    tube(g,[a,[mid[0]+dz,mid[1]+.12,mid[2]-dx],b],w*.35,red,10)
    channels.push({g,path})
  }
  const back=paths[13].points.map(([x,z])=>high(x-1.4,z,.43))
  const lymph=tube(local,back,.27,mat(0x50e1ae,{transparent:true}),50)
  const disc=new T.InstancedMesh(erythrocyte(),mat(0xee4555),software?106:410)
  disc.frustumCulled=false
  motes.add(disc)
  const matrix=new T.Object3D()
  const dustGeo=new T.BufferGeometry(), n=software?900:3300
  const buf=new T.BufferAttribute(new Float32Array(n*3),3)
  dustGeo.setAttribute('position',buf)
  const dots=new T.Points(dustGeo,new T.PointsMaterial({color:0xffbe9d,size:.11,transparent:true,opacity:.92}))
  dots.frustumCulled=false
  motes.add(dots)
  return (p,d,t,s,layer,intel,{amount,blend,peel})=>{
    const focus=sections(p,d,t,s,{amount,blend,peel})
    local.visible=blend<1
    if(!local.visible)return
    environment(p,d,t,s,amount,blend,focus)
    floor.clock.value=t
    pulse.value=t*(7+s.alert*.56)
    floor.blend.value=blend
    highlight(layer)
    vessel.visible=layer!==10 && amount[4]>0 && focus<.98
    motes.visible=vessel.visible && focus<.55
    lymph.visible=amount[5]>0 && focus<.9
    lymph.material.transparent=true
    lymph.material.opacity=amount[5]*(1-blend)
    for(const mat of [red,rims,cool,blue]){
      mat.transparent=true
      mat.opacity=amount[4]*(1-blend)*(1-focus)
      mat.depthWrite=mat.opacity>.55
    }
    floor.focus.value.set(p[0],0,p[1])
    floor.haze.value=d
    floor.light.value=s.alert>=4?.88:1
    floor.watch.value=intel
    surface(p,d)
    for(const {g,path} of channels){
      g.visible=d>130 || path.points.some(q=>distance(p,q)<d*1.35+9)
    }
    land.forEach((g,i)=>{
      const strength=amount[i===13?5:i===12?2:3]
      g.visible=strength>0 && blend<.99 && distance(p,places[i])<d*1.5+(i===4?56:22)
      if(g.visible)g.userData.animate?.(t,amount,blend)
    })
    red.emissive.setHex(layer===1||layer===8?0xaa1832:0x390618)
    blue.emissive.setHex(layer===9?0x1068b3:0x061d37)
    cool.color.setHex(layer===9?0x96ddff:0x63bbed)
    lymph.scale.y=layer===2?2:1
    if(!motes.visible)return
    let used=0
    for(let j=0;j<n;j++){
      const lane=runs[j%runs.length]
      const returning=j%4===1
      const travel=(j*.6180339+(t*2.7-.06*Math.sin(t*7))/lane.total+1)%1
      const f=returning?1-travel:travel
      let [x,z]=along(lane,f)
      const wide=j%runs.length<places.length
      if(returning){
        const [u,v]=along(lane,Math.min(1,f+.001))
        const angle=Math.atan2(v-z,u-x)+Math.PI/2
        x+=Math.cos(angle)*(wide?1.426:.621)
        z+=Math.sin(angle)*(wide?1.426:.621)
      }
      const h=wide?(returning?.68:.93):(returning?.46:.57)
      const y=floorY(x,z)+h,w=(wide?.25:.11)*(returning?.62:1)
      buf.setXYZ(j,x+w*Math.sin(j),y,z+w*Math.cos(j))
      if(used>=disc.instanceMatrix.count*[.38,.65,.89,1][tier] || d>92 || Math.hypot(x-p[0],z-p[1])>d*1.1)continue
      matrix.position.set(x+w*Math.sin(j),y+.048,z+w*Math.cos(j))
      matrix.scale.setScalar((.17+.044*Math.sin(j*31))*(wide?1:.58)*(returning?.78:1))
      matrix.rotation.set(.63*Math.sin(j+t),j,.74*Math.cos(t+j*2))
      matrix.updateMatrix()
      disc.setMatrixAt(used++,matrix.matrix)
    }
    disc.count=used
    disc.instanceMatrix.needsUpdate=true
    buf.needsUpdate=true
    dots.material.size=clamp(.008*d,.07,.86)
  }
}
