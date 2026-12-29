import {T,V,mesh,batch,roughSphere,software} from './graphics.js'
import {floorY,margin,distance,places} from './geography.js'

const rand=n=>.5+.5*Math.sin(43.56*n+Math.sin(5.4*n))
const at=(x,z,h)=>V(x,floorY(x,z)+h,z)

// Put the capillary pattern in membrane coordinates, so that the fine
// network expands with each sac and stays fixed when the camera turns.
function lining(){
  return new T.ShaderMaterial({
    transparent:true,
    uniforms:{time:{value:0},flow:{value:1},opacity:{value:1}},
    vertexShader:`
      uniform float time;
      varying vec3 N,local,eye;
      varying float seed;
      void main(){
        seed=instanceMatrix[3].x*42.+instanceMatrix[3].z;
        float breath=1.+.043*sin(time*1.36+sin(seed)*.22);
        local=position+vec3(sin(seed),cos(seed),sin(seed*.68));
        vec4 p=instanceMatrix*vec4(position*breath,1.);
        vec4 v=modelViewMatrix*p;
        eye=-v.xyz;
        N=normalMatrix*mat3(instanceMatrix)*normal;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 N,local,eye;
      varying float seed;
      uniform float time,flow,opacity;
      void main(){
        vec3 n=normalize(N),v=normalize(eye);
        vec3 q=local*5.3;
        q+=.81*sin(q.yzx*.93)+.4*cos(q.zxy*1.21);
        float web=sin(q.x*1.45)*cos(q.y)+sin(q.y*1.46)*cos(q.z)+sin(q.z*1.31)*cos(q.x);
        float width=.105+.036*sin(q.x+time*5.);
        float veins=(1.-smoothstep(width,width+max(.06,fwidth(web)),abs(web)))*flow;
        vec3 vessel=mix(vec3(.067,.11,.32),vec3(.59,.041,.084),smoothstep(-1.,1.,sin(q.z*.33+seed)));
        float rim=pow(1.-max(0.,dot(n,v)),2.);
        vec3 cell=mix(vec3(.42,.103,.155),vec3(.85,.33,.26),.5+.5*sin(seed));
        vec3 c=mix(cell,vessel,veins*.78);
        c*=.28+.8*max(0.,dot(n,normalize(vec3(-.4,.61,.6))));
        c+=rim*vec3(.34,.13,.18)+.18*pow(max(0.,dot(normalize(v+vec3(-.5,.86,.9)),n)),34.);
        gl_FragColor=vec4(c,opacity);
        #include <colorspace_fragment>
      }`
  })
}

// Attach illustrative air sacs directly to peripheral points of the
// displayed airway. Select spaced anchors on each side in atlas units.
export function airwayAnchors(pos){
  const anchors=[]
  for(const side of [-1,1]){
    const tips=[]
    for(let n=0;n<pos.length;n+=3){
      const x=pos[n],z=pos[n+2]
      if(x*side<7 || x*side>26 || z< -114 || z> -76)continue
      const score=Math.hypot(x-side*13,(z+97)*.63)
      if(score>7.8 && distance([x,z],places[9])>5)tips.push({x,z,score})
    }
    tips.sort((a,b)=>b.score-a.score)
    let count=0
    for(const {x,z} of tips){
      if(anchors.some(([a,b])=>Math.hypot(x-a,z-b)<3.45))continue
      anchors.push([x,z])
      if(++count===26)break
    }
  }
  return anchors
}

// One buffer for all branches. The radius and cartilage ridges taper
// along each airway, from the trachea to terminal bronchioles.
export function airways(root){
  const pos=[],idx=[],colors=[],sacs=[]
  function branch(points,start,end,steps){
    const path=new T.CatmullRomCurve3(points)
    const {normals,binormals}=path.computeFrenetFrames(steps,false)
    const sides=9,offset=pos.length/3
    for(let j=0;j<=steps;j++){
      const f=j/steps,p=path.getPointAt(f)
      const ridge=start>.43?.5+.5*Math.cos(j*Math.PI*.83):0
      const r=.64*(start*(1-f)+end*f)*(1+.12*ridge)
      for(let k=0;k<sides;k++){
        const a=k*Math.PI*2/sides
        const v=p.clone().addScaledVector(normals[j],r*Math.sin(a)).addScaledVector(binormals[j],r*Math.cos(a))
        pos.push(...v.toArray())
        colors.push(.59+.13*ridge,.224+.18*ridge,.136+.16*ridge)
        if(j<steps){
          const u=offset+j*sides+k,w=offset+j*sides+(k+1)%sides
          idx.push(u,u+sides,w,w,u+sides,w+sides)
        }
      }
    }
  }
  const fork=at(0,-102,1.7)
  branch([at(0,-118,.85),at(0,-112,1),fork],1.52,1.09,36)
  for(const s of [-1,1]){
    const hilum=at(s*11,-95,1.17)
    branch([fork,at(s*5,-98,1.24),hilum],1.05,.67,29)
    // Share proximal branches before diverging to individual lobules.
    const trunks=[-1,0,1].map((k,n)=>{
      const target=at(s*(n===1?18:14),-94+9*k,.82)
      const mid=at(s*(n===1?14:11.3),-95+5*k,1)
      branch([hilum,mid,target],.62,.36,12)
      return target
    })
    for(let j=0;j<9;j++){
      const a=(j+.23*rand(j))*Math.PI*2/9
      const length=4+rand(j+5)*2.8
      const base=at(s*(16+length*Math.cos(a)),-94+length*1.68*Math.sin(a),.48)
      const trunk=trunks[1+Math.round(Math.sin(a))]
      const bend=trunk.clone().lerp(base,.54)
      bend.x+=s*(rand(j+23)-.5)*2
      bend.y=.67+floorY(bend.x,bend.z)
      branch([trunk,bend,base],.36,.2,16)
      for(let side=-1;side<=1;side++){
        const key=s*(j+3)*17+side*4
        const angle=a+.24*side
        const d=length+1.4+rand(key)*2.65
        const x=s*(16+d*Math.cos(angle)),z=-94+d*1.87*Math.sin(angle)
        if(margin(x,z)<1.5 || distance([x,z],places[9])<4.7)continue
        const tip=at(x,z,.62),mid=base.clone().lerp(tip,.5)
        mid.z+=.4*side
        branch([base,mid,tip],.24,.113,8)
        const size=.38+.49*rand(key+8)
        for(let k=0;k<8;k++){
          const phase=k*2.399+key
          const radius=size*Math.sqrt(1-k/8)*1.33
          const p=at(x+Math.cos(phase)*radius,z+Math.sin(phase)*radius,.27+size*k*.104)
          const w=(.43+.33*rand(key+k))*size
          sacs.push([...p.toArray(),w*.95,w*1.16,w,0,phase,.24*Math.cos(key+k)])
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx);g.computeVertexNormals()
  const tree=mesh(root,g,new T.MeshPhongMaterial({vertexColors:true,transparent:true,side:T.DoubleSide}))
  const clusters=batch(root,roughSphere(6,software?9:14),lining(),sacs)
  let attached
  return (t,amount,blend,airway)=>{
    if(airway&&!attached){
      const poses=[]
      for(const [j,[x,z]] of airwayAnchors(airway).entries()){
        const size=.41+.53*rand(j*19)
        for(let k=0;k<9;k++){
          const phase=k*2.399+j
          const r=size*Math.sqrt(1-k/9)*1.36
          const p=at(x+r*Math.cos(phase),z+r*Math.sin(phase),.28+size*k*.096)
          const w=(.46+.28*rand(k+19*j))*size
          poses.push([...p.toArray(),w,w*1.18,w*.94,0,phase,.29*Math.cos(k+j)])
        }
      }
      attached=batch(root,clusters.geometry,clusters.material,poses)
    }
    tree.visible=clusters.visible=!airway
    if(attached)attached.visible=!!airway
    const u=clusters.material.uniforms
    u.time.value=t;u.flow.value=amount[4]
    u.opacity.value=tree.material.opacity=amount[3]*(1-blend)
  }
}
