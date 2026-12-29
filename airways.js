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
      const r=(start*(1-f)+end*f)*(1+.12*ridge)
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
    for(let j=0;j<6;j++){
      const a=(j+.09*rand(j))*Math.PI/3
      const base=at(s*(17+6.8*Math.cos(a)),-86+7*Math.sin(a),.55)
      const bend=hilum.clone().lerp(base,.54)
      bend.x+=s*(rand(j+23)-.5)*2
      bend.y=.67+floorY(bend.x,bend.z)
      branch([hilum,bend,base],.49,.23,18)
      for(let side=-1;side<=1;side++){
        const key=s*(j+3)*17+side*4
        const angle=a+.35*side
        const d=8.6+rand(key)*3.4
        const x=s*(17+d*Math.cos(angle)),z=-86+d*Math.sin(angle)
        if(margin(x,z)<1.5 || distance([x,z],places[9])<4.7)continue
        const tip=at(x,z,.62),mid=base.clone().lerp(tip,.5)
        mid.z+=.4*side
        branch([base,mid,tip],.24,.113,8)
        const size=.77+.52*rand(key+8)
        for(let k=0;k<10;k++){
          const phase=k*2.399+key
          const radius=size*Math.sqrt(1-k/10)*1.33
          const p=at(x+Math.cos(phase)*radius,z+Math.sin(phase)*radius,.38+size*k*.134)
          const w=(.51+.31*rand(key+k))*size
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
  return (t,amount,blend)=>{
    const u=clusters.material.uniforms
    u.time.value=t;u.flow.value=amount[4]
    u.opacity.value=tree.material.opacity=amount[3]*(1-blend)
  }
}
