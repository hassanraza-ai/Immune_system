import { T,V,batch,sphere,particles,tier,software } from './graphics.js'
import { places,distance,floorY,margin,clamp } from './geography.js'

// Separate instanced batches per layer. Movement is local to each seed,
// independent of camera position, host RNG and rendering resolution.
function habitat(root,i,build){
  const [x,z]=places[i],layers=new Map()
  function dot(layer,color,u,h,v,w,height=w,depth=w,tilt=0,yaw=0,roll=0){
    if(margin(x+u,z+v)<.1)return
    if(!layers.has(layer))layers.set(layer,{poses:[],colors:[]})
    const a=layers.get(layer)
    a.poses.push([x+u,h+floorY(x+u,z+v),z+v,w,height,depth,tilt,yaw,roll])
    a.colors.push(color)
  }
  function fibre(layer,c,p,q,w){
    const a=V(...p),b=V(...q),axis=b.clone().sub(a)
    const len=axis.length()
    if(len<.001)return
    const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize()))
    const mid=a.lerp(b,.5)
    dot(layer,c,mid.x,mid.y,mid.z,w,len*.57+w,w,e.x,e.y,e.z)
  }
  build(dot,fibre)
  const g=new T.Group()
  root.add(g)
  for(const [layer,{poses,colors}] of layers){
    const clock={value:0},activity={value:0}
    const m=new T.MeshPhongMaterial({color:0xffffff,specular:0x815962,shininess:36,transparent:true})
    m.onBeforeCompile=program=>{
      Object.assign(program.uniforms,{clock,activity})
      program.vertexShader='uniform float clock,activity;\n'+program.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 seed=instanceMatrix[3].xyz;
        float phase=seed.x*2.+seed.z*1.56;
        float t=clock*(1.+activity*.46);
        float tip=position.y+.93;
        transformed*=1.+.052*sin(phase+t*1.47);
        ${i===1?'transformed.x+=.64*tip*sin(phase+clock*5.);':''}
        ${i===5?'transformed.x+=.3*sin(t*1.55+phase);':''}
        ${i===3?'transformed.z+=.28*cos(t*1.2+phase);':''}
        ${i===12||i===13?'transformed*=1.+.19*sin(phase+t*3.);':''}
        ${i===9?'transformed*=1.+.18*pow(max(0.,sin(t*7.)),4.);':''}
      `)
    }
    m.customProgramCacheKey=()=>'habitat-'+i
    const o=batch(g,sphere(software?6:9),m,poses)
    const c=new T.Color()
    colors.forEach((color,j)=>o.setColorAt(j,c.setHex(color)))
    o.userData={layer,clock,activity}
  }
  return {g,i}
}

export function habitats(root){
  const parts=[]
  const site=(i,fn)=>parts.push(habitat(root,i,fn))
  // Hair canals and coiling sweat ducts beside skin sections.
  for(const i of [0,6,7,8])site(i,(dot,line)=>{
    for(const side of [-1,1]){
      const u=side*(i===8?3.5:4.9)
      for(let j=0;j<46;j++){
        const coil=k=>[u+.44*Math.cos(k*.55),.45+.36*Math.sin(k*.55),-3.8+.022*k]
        line(0,0xf69780,coil(j),coil(j+1),.083)
      }
      line(0,0xfbafa1,[u,.51,-2.87],[u-.28,2.5,-4.5],.115)
      if(i===0||i===7){
        dot(0,0xb86357,u-.48,1.14,-4.1,.41,1.22,.44,.08,0,-.24)
        line(0,0x552f39,[u-.6,.25,-4.1],[u+.31,4.1,-4.52],.093)
        for(let j=0;j<8;j++)dot(0,0xffc070,u-.95+.31*Math.cos(j),1.44+.24*Math.sin(j),-4.2+.22*Math.sin(j*2),.22)
      }
    }
  })
  site(1,dot=>{
    for(let j=0;j<190;j++){
      const x=Math.sin(j*31)*5.8,v=1.6+Math.cos(j*2.78)*.48
      dot(0,j%3?0x66d9cc:0xa7faf4,x,.34,v,.032,.43+.15*Math.cos(j),.032,0,0,.25*Math.sin(x))
      if(j%8===0)dot(0,0x80d3ae,x,.87,v,.26,.074,.18)
    }
  })
  site(2,dot=>{
    for(let j=0;j<128;j++){
      const x=Math.sin(j*13)*5.4,v=2+.6*Math.sin(j*5)
      dot(0,0xdd7e99,x,.2,v,.29,.42,.22,.21)
      dot(0,0xf8acb0,x,.63,v,.24,.13,.19)
    }
  })
  site(3,dot=>{
    for(let j=0;j<160;j++){
      const a=j*2.4,d=1+1.6*Math.abs(Math.cos(j*17))
      dot(0,j%3?0x53b2ce:0xc5ffff,d*Math.cos(a),.5+1.42*Math.sqrt(Math.max(0,1-d*d/7)),-7.8+d*Math.sin(a),.03,.035,.24,0,-a)
      if(j%4===0)dot(0,0xb6faff,5*Math.sin(a),.16,2.5+.36*Math.cos(a),.18,.077,.32)
    }
  })
  site(4,(dot,line)=>{
    for(let j=0;j<84;j++){
      const a=j*2.399,d=5.4+.9*Math.sin(j*31),x=d*Math.cos(a),v=d*Math.sin(a)
      if(v< -2)continue
      dot(3,j%2?0xdd978f:0xdf8079,x,.19,v,.47,.25,.41,0,a)
      if(j%2)line(4,0xcc4c68,[x,.4,v],[x-.53*Math.sin(a),.41,v+.53*Math.cos(a)],.045)
    }
  })
  // Mixed, passive gut flora remain distinct from hostile contacts.
  site(5,dot=>{
    for(let j=0;j<154;j++){
      const a=j*2.399,d=3.85+1.28*Math.sin(j*4.87)
      dot(3,[0x72deca,0xc0dc82,0x5fb1a3][j%3],d*Math.cos(a),.23+.18*Math.sin(j),d*Math.sin(a),.079,.095,j%3?.25:.092,.2,j*15)
    }
  })
  site(9,(dot,line)=>{
    for(const s of [-1,1])for(let j=0;j<20;j++){
      const p=k=>[s*(1.14+.62*Math.sin(k*.28)),4.16-.013*k*k,-3+.29*k]
      line(4,s===1?0xff846b:0x664fbb,p(j),p(j+1),.086)
    }
  })
  for(const i of [12,13])site(i,(dot,line)=>{
    for(let j=0;j<86;j++){
      const a=j*2.4,d=1.1+3.9*Math.sqrt(j/86)
      const p=[d*Math.cos(a),.86+.56*Math.cos(j*1.8),d*Math.sin(a)]
      const layer=i===12?2:5
      const tint=i===12?0xe45a62:0x67e6bc
      line(layer,i===12?0xf6c9a4:0x259b95,p,[p[0]*.75,.22,p[2]*.75],i===12?.11:.059)
      dot(layer,tint,...p,.23)
      dot(layer,j%3?tint:0xf1e3a4,p[0]+.28,p[1]+.11,p[2],.17)
    }
  })
  site(14,(dot,line)=>{
    for(let j=0;j<14;j++){
      const a=j*2.4,x=Math.cos(a)*6,z=Math.sin(a)*6
      dot(3,0xb49ce4,x,2.82,z,.38)
      for(let k=0;k<6;k++){
        const b=a+k*1.047
        const end=[x+1.7*Math.cos(b),2.36,z+1.7*Math.sin(b)]
        line(3,0x9175bc,[x,2.8,z],end,.066)
        for(const sign of [-1,1])line(3,0xe9b6ed,end,[end[0]+Math.cos(b+sign*.7),2.63,end[2]+Math.sin(b+sign*.7)],.04)
      }
    }
    for(let j=-28;j<=28;j++)dot(4,0xd7688b,j*.34,.56,3.5+Math.cos(j*.2),.2,.24,.49,0,.22)
  })
  const dust=particles(root,software?140:560)
  return (p,d,t,s,amount,blend,focus)=>{
    const alpha=1-clamp((d-21)/24,0,1)
    for(const {g,i} of parts){
      g.visible=alpha>0&&distance(places[i],p)<d*.79+10
      if(!g.visible)continue
      for(const o of g.children){
        const {clock,activity,layer}=o.userData
        clock.value=t
        activity.value=i===12?1-s.marrow/100:s.alert/5
        o.material.opacity=amount[layer]*alpha*(1-blend)
        o.material.depthWrite=o.material.opacity>.3
        o.visible=o.material.opacity>.01
      }
    }
    dust.visible=tier>0&&alpha>0
    if(!dust.visible)return
    dust.position.set(p[0],floorY(...p),p[1])
    dust.rotation.y=t*.037
    dust.geometry.setDrawRange(0,Math.floor(dust.geometry.attributes.position.count*[0,.33,.68,1][tier]))
    dust.material.opacity=.48*alpha*(1-.63*focus)
    dust.material.size=.074
    dust.material.color.setHex(s.alert>=3?0xff9f70:0xafffef)
  }
}
