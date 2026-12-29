import { T,mesh,dispose } from './graphics.js'
import { landmarks } from './anatomy.js'
import { toWorld,emphasis } from './depth.js'
import { clamp } from './geography.js'

// Group, colour, paint order. All structures use the same metre-to-map
// transform. Only the anterior axis is compressed for the overhead camera.
const parts={
  surface:[0,0x62a699,15],muscles:[1,0xb5424d,12],bones:[2,0xffe1af,2],
  brain:[3,0xd18bb9,5],eyes:[3,0xb6eef4,7],liver:[3,0x9f4745,5],
  gut:[3,0xfa9766,4],heart:[3,0xd83948,7],airway:[3,0xffc698,8],
  kidneys:[3,0xcc7174,3],spleen:[3,0x873b80,5],lung:[3,0xe67681,6],
  arteries:[4,0xff4235,10],veins:[4,0x378af9,9],lymph:[5,0x53ffb7,11],
  nerves:[6,0xffd255,13]
}
let pending
function load(){
  if(!pending)pending=fetch('./assets/systems.bin').then(r=>{
    if(!r.ok)throw Error('Missing systems.bin')
    return r.arrayBuffer()
  }).catch(e=>{pending=null;throw e})
  return pending
}
export function unpack(data){
  const view=new DataView(data),decoded=[]
  for(let off=0;off<data.byteLength;){
    const name=new TextDecoder().decode(new Uint8Array(data,off,12)).replace(/\0/g,'')
    const count=view.getUint32(off+12,true),n=view.getUint32(off+16,true)
    off+=20
    if(!parts[name]||!count||!n||n%3||off+count*6+n*2>data.byteLength)throw Error('Invalid structure')
    const src=new Int16Array(data,off,count*3),pos=new Float32Array(count*3)
    for(let i=0;i<src.length;i+=3)
      pos.set(toWorld([src[i]/1e4,src[i+1]/1e4,src[i+2]/1e4]),i)
    off+=count*6
    const indices=new Uint16Array(data,off,n)
    off+=n*2
    decoded.push({name,pos,indices})
  }
  return decoded
}

// Rasterize the very same surface triangles once for the inset. Keeping
// this independent of opacity allows orientation even with the skin hidden.
function silhouette({pos,indices}){
  const bitmap=document.createElement('canvas')
  bitmap.width=356;bitmap.height=740
  const ctx=bitmap.getContext('2d')
  ctx.setTransform(2,0,0,2,178,376)
  ctx.lineWidth=.36
  ctx.fillStyle=ctx.strokeStyle='#255161'
  for(let i=0;i<indices.length;i+=3){
    ctx.beginPath()
    for(let j=0;j<3;j++){
      const k=indices[i+j]*3
      ctx.lineTo(pos[k],pos[k+2])
    }
    ctx.closePath();ctx.fill();ctx.stroke()
  }
  return bitmap
}

function geometry(pos,indices){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  if(indices)g.setIndex(new T.BufferAttribute(indices,1))
  g.computeVertexNormals()
  return g
}
// Right lung is on screen left. Vary width from apex to diaphragm,
// indent the left medial edge and incise the oblique and horizontal fissures.
export function lung(side){
  const pos=[],index=[],groove=[],rows=48,columns=48
  for(let i=0;i<=rows;i++){
    const u=i/rows
    for(let j=0;j<columns;j++){
      const a=Math.PI*2*j/columns,co=Math.cos(a),sn=Math.sin(a)
      const humps=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.36)
      const notch=side===1?6.6*Math.exp(-(((u-.69)/.195)**2)):0
      const slant=.67+.15*sn-.14*co
      const line=Math.min(Math.abs(u-slant),side<0 && sn>-.4 && u<slant?Math.abs(u-.48+.035*co):1)
      const crease=Math.exp(-line*line*1600),radius=humps*(1-.075*crease)
      const x=side*(14.4+1.7*u+radius*(co*(9.1+5*u)+notch*(1-co)*.49))
      const z=-119+49*u-3.8*co*radius*u
      pos.push(x,5.4+(3.65+.7*u)*sn*radius,z)
      groove.push(crease)
      if(i<rows){
        const p=i*columns+j,q=i*columns+(j+1)%columns
        if(side===1)index.push(p,q,p+columns,q,q+columns,p+columns)
        else index.push(p,p+columns,q,q,p+columns,q+columns)
      }
    }
  }
  const g=geometry(pos,new Uint16Array(index))
  g.setAttribute('crease',new T.Float32BufferAttribute(groove,1))
  return g
}
function spleen(){
  const g=new T.SphereGeometry(1,28,20),p=g.attributes.position
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
    p.setXYZ(j,21+5.3*x-3*z+1.6*z*z,5+2.8*y,-63+10*z-.75*Math.sin(7*x))
  }
  g.computeVertexNormals()
  return g
}
function bundle(group){
  const pos=[]
  group.updateMatrixWorld(true)
  group.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry,p=g.attributes.position,v=new T.Vector3()
    for(let k=0;k<(g.index?.count??p.count);k++){
      v.fromBufferAttribute(p,g.index?g.index.getX(k):k).applyMatrix4(o.matrixWorld)
      pos.push(...toWorld(v.toArray()))
    }
  })
  return geometry(pos)
}
function glaze(name){
  const [id,color]=parts[name]
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{tint:{value:new T.Color(color)},alpha:{value:1},cut:{value:0},span:{value:1},origin:{value:new T.Vector2()},pulse:{value:0}},
    defines:{SHELL:id===0?1:0,OUTER:id<2?1:0,THREAD:id>=4?1:0,MUSCLE:id===1?1:0,LUNG:name==='lung'?1:0},
    vertexShader:`
      varying vec3 n,p,eye;varying float line;
      #if LUNG
        attribute float crease;
      #endif
      void main(){
        p=position;line=0.;
        #if LUNG
          line=crease;
        #endif
        n=normalize(normalMatrix*normal);
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 n,p,eye;varying float line;
      uniform float alpha,cut,span,pulse;
      uniform vec2 origin;
      uniform vec3 tint;
      void main(){
        vec3 N=normalize(n),V=normalize(eye);
        float rim=pow(1.-max(0.,dot(N,V)),2.);
        float light=max(0.,dot(N,normalize(vec3(-.6,.85,.52))));
        float shine=pow(max(0.,dot(N,normalize(V+vec3(-.4,.55,.83)))),28.);
        vec3 c=tint*(.32+light*.92+pulse)+vec3(.19,.12,.09)*shine+rim*.27*tint;
        float a=alpha;
        #if OUTER
          float plane=(p.x-origin.x)/span+.5;
          float mask=smoothstep(cut-.014,cut+.014,plane);
          if(cut>0.)a*=mask;
          if(cut>0. && cut<1.)c+=vec3(.5,.24,.07)*exp(-abs(plane-cut)*180.);
        #endif
        #if SHELL
          c+=vec3(.13,.4,.39)*rim;
          a*=.45+rim*1.2;
        #endif
        #if THREAD
          c+=tint*.58;
        #endif
        #if MUSCLE
          c*=.82+.23*sin(p.x*7.+p.z*.31+sin(p.z*.62));
        #endif
        #if LUNG
          float grain=sin(p.x*4.+sin(p.z*3.))*sin(p.z*4.);
          c*=(1.+grain*.105)*(1.-line*.82);
        #endif
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`
  })
}
export function anatomyWorld(scene){
  const root=new T.Group(),objects=[]
  scene.add(root)
  let dead=false
  const state={status:'loading',outline:null,dispose(){dead=true}}
  function add(name,g){
    const o=mesh(root,g,glaze(name))
    o.renderOrder=parts[name][2]
    // Hide posterior vessels behind a solid organ. Keep the bronchial tree
    // visible as a cutaway within the lung envelopes.
    if(name==='airway')o.material.depthTest=false
    o.visible=false
    objects.push({o,name,id:parts[name][0]})
  }
  load().then(data=>{
    if(dead)return
    const decoded=unpack(data)
    state.outline=silhouette(decoded.find(a=>a.name==='surface'))
    for(const {name,pos,indices} of decoded)add(name,geometry(pos,indices))
    add('lung',lung(-1));add('lung',lung(1));add('spleen',spleen())
    const tmp=new T.Group(),extra=landmarks(tmp)
    for(const name of ['nerves','muscles'])add(name,bundle(extra[name]))
    dispose(tmp)
    state.status='ready'
  }).catch(e=>{
    if(dead)return
    state.status='fallback'
    console.warn('Using the local terrain fallback',e)
    dispose(root)
  })
  state.update=(p,d,scale,t,layer,depth)=>{
    const amount=emphasis(depth,layer)
    const close=d/Math.sqrt(scale)
    const k=state.status==='ready'?clamp((close-49)/53,0,1):0
    const blend=k*k*(3-2*k)
    const width=Math.min(168,Math.max(45,d*.8*innerWidth/innerHeight))
    const beat=Math.pow(Math.max(0,Math.sin(t*7)),6)
    for(const {o,id,name} of objects){
      const u=o.material.uniforms
      let a=amount[id]*blend
      if(layer===8&&name==='veins'||layer===9&&name==='arteries')a*=.08
      if(id<2&&depth.peel===100)a=0
      o.visible=a>.002
      if(!o.visible)continue
      u.origin.value.set(...p)
      u.alpha.value=a
      o.material.depthWrite=a>.88 && (id===3 || id===2 || id===1)
      u.cut.value=depth.peel/100
      u.span.value=width
      u.pulse.value=name==='arteries'?.29*beat:0
      if(name==='heart'){
        const f=1-.049*beat
        o.scale.setScalar(f)
        o.position.set(5*(1-f),6*(1-f),-94*(1-f))
      }
      if(name==='lung'){
        const f=1+.016*Math.sin(t*1.35)
        o.scale.z=f;o.position.z=-114*(1-f)
      }
    }
    return {amount,blend,peel:depth.peel/100}
  }
  return state
}
