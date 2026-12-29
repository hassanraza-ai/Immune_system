import { T,mesh,sphere,batch,roughSphere,software } from './graphics.js'
import { cells } from './data.js'

// Local +X points toward the contact. The engulfing cup opens either side
// of the prey and the cortex closes behind it. Compute normals after motion.
export function defender(parent,key){
  const macro=key==='macro',killer=key==='killer'
  const tint=new T.Color(cells.find(c=>c.key===key).color)
  const uniforms={tint:{value:tint},now:{value:0},reach:{value:0},surge:{value:0},spread:{value:macro?1:killer?0:.63}}
  const skin=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
    uniform float now,reach,spread;
    varying vec3 eye,local;
    void main(){
      vec3 n=position;
      local=n;
      float r=sin(5.*n.x+now)*cos(n.y*4.+n.z*4.)+.42*cos(n.z*12.-now+n.y*6.);
      vec3 p=n*(1.+(.044+.061*spread)*r);
      float front=smoothstep(.13,1.,n.x);
      float lips=smoothstep(.05,.49,abs(n.z));
      p.x+=reach*front*(.34+spread*(1.35*lips-.52));
      p.z*=1.+.48*front*reach*spread;
      p.y*=.91-.18*reach*front;
      vec4 v=modelViewMatrix*vec4(p,1.);
      eye=-v.xyz;
      gl_Position=projectionMatrix*v;
    }`,
    fragmentShader:`
    uniform vec3 tint;
    uniform float surge;
    varying vec3 eye,local;
    void main(){
      vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
      vec3 v=normalize(eye),l=normalize(vec3(-.53,.75,.52));
      float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
      vec3 q=local*37.;
      float grain=sin(q.x+sin(q.y*1.8))*cos(q.z+q.y+cos(q.x));
      float diffuse=clamp((dot(n,l)+.48)/1.48,0.,1.);
      float flash=pow(max(0.,dot(n,normalize(l+v))),29.);
      vec3 c=mix(tint,vec3(1.,.64,.09),surge*.7)*(.16+.93*diffuse+.092*grain);
      c+=vec3(.57,.94,1.)*(.42*rim+.5*flash);
      gl_FragColor=vec4(c,.56+.33*rim+.044*grain);
      #include <colorspace_fragment>
    }`
  })
  const shell=mesh(parent,sphere(software?21:35),skin)
  shell.renderOrder=3
  const lobes=killer?[[0,.12,0,.7,.67,.66]]:macro?
    [[-.27,.15,-.19,.46,.54,.4],[-.11,.13,.27,.47,.5,.36]] :
    [[-.46,.14,-.08,.36,.38,.34],[.05,.17,-.36,.33,.34,.31],[.28,.15,.14,.39,.43,.37]]
  batch(parent,roughSphere(6,12),killer?0x312791:macro?0x164c62:0x403d91,lobes)
  const granules=[]
  for(let j=0;j<56;j++){
    const y=1-(j+.5)/28,r=Math.sqrt(1-y*y),a=j*2.39996
    const d=.65+.18*Math.sin(j*19),w=.049+.027*Math.sin(j*31)
    granules.push([d*Math.cos(a)*r,d*y,d*Math.sin(a)*r,w,w*.92,w])
  }
  batch(parent,sphere(6),killer?0xf7ba80:macro?0xffba93:0x83ece9,granules)
  parent.userData.live=({time,hit,burst})=>{
    uniforms.now.value=time
    uniforms.reach.value=hit
    uniforms.surge.value=burst?1:0
  }
}

// Single instanced draw for messengers, contact fragments and pulses.
export function messengers(scene){
  const capacity=384
  const dots=new T.InstancedMesh(sphere(5),new T.MeshBasicMaterial({transparent:true,opacity:.84,depthWrite:false}),capacity)
  const o=new T.Object3D(),c=new T.Color()
  dots.frustumCulled=false
  scene.add(dots)
  let used=0
  function arc(a,b,t,count,color,w=.055){
    for(let j=0;j<count && used<capacity;j++){
      const u=(t+j/count)%1,phase=Math.sin(u*Math.PI)
      o.position.set(a[0]+(b[0]-a[0])*u+.14*phase*Math.sin(j*3.8+t*4),
        a[1]+(b[1]-a[1])*u+.33*phase,a[2]+(b[2]-a[2])*u+.18*phase*Math.cos(j*7.2+t*5))
      o.scale.setScalar(w*(.2+phase))
      o.updateMatrix()
      dots.setMatrixAt(used,o.matrix)
      dots.setColorAt(used++,c.setHex(color))
    }
  }
  return {arc,finish(){
    dots.count=used
    dots.visible=used>0
    if(used){dots.instanceMatrix.needsUpdate=true;dots.instanceColor.needsUpdate=true}
    used=0
  }}
}
