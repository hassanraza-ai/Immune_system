import { woundBed } from './repair.js'
import {T, V, batch, sphere, roughSphere, erythrocyte, dispose, software} from './graphics.js'
import {worldPoint,distance,clamp,floorY} from './geography.js'

// These enlarged sections lie along the back edge of each combat site.
// Their width and thickness are for legibility, not relative measurements.
const skin=['Outer scales','Epidermis','Dermis','Capillary loop']
export const sections=[skin,['Cilia','Nasal epithelium','Basement membrane','Capillary loop'],
  ['Oral surface','Squamous epithelium','Lamina propria','Capillary loop'],
  ['Tear film','Corneal epithelium','Stroma','Endothelium'],
  ['Air space','Alveolar lining','Basement membrane','Capillary bed'],
  ['Brush border','Villus epithelium','Lamina propria','Lacteal'],skin,skin,skin]
export const sectionPoint=i=>worldPoint(i,[0,-4.35])
export const opening=w=>clamp((w||0)/48,0,1)*1.45
const seed=k=>.5+.5*Math.sin(k*72.74+Math.cos(k*8.4)*5)
const front=x=>.24*Math.cos(x*.96)+.16*Math.cos(x*2.3)
const bed=x=>.15*Math.sin(x*1.2)+.052*Math.cos(x*3.68)
export function sectionLabels(i,depth,span=1){
  const [x,z]=sectionPoint(i)
  const y=floorY(x,z)+.28
  const h=i===4?.46:i===5?1.95:1.1
  const labels=[]
  const pos=(k,u,rise,v)=>{
    u*=span
    labels.push({text:sections[i][k],p:[x+u,z+front(u)+v],y:y+bed(u)+rise})
  }
  if(depth.amount[0]&&depth.peel<.6)pos(0,1.24,1+h,-.4)
  if(depth.amount[0]&&depth.peel<.46)pos(1,-.51,.95+h*.65,.14)
  if(depth.amount[3]&&depth.peel<.65)pos(2,-1.8,i===4?.98:.74,.16)
  if(i===3?depth.amount[3]:depth.amount[i===5?5:4])pos(3,.86,i===3?0:.48,.55)
  return labels
}

function section(i){
  const g=new T.Group(),[x,z]=sectionPoint(i)
  g.position.set(x,floorY(x,z)+.28,z)
  const skinSite=sections[i]===skin,nasal=i===1,eye=i===3,air=i===4,gut=i===5
  const half=eye?4.3:i===8?5.3:6.75
  const rowCount=eye||skinSite||i===2?4:1
  const materials=[],parts=new Map()
  const cut={value:-half},gap={value:0},damage={value:0}
  const unit=roughSphere(2,software?7:11)
  const cylinder=new T.CylinderGeometry(1,1,1,6)
  function add(kind,rgb,geo,pose){
    const id=kind+'-'+rgb+'-'+geo.uuid
    if(!parts.has(id))parts.set(id,{kind,rgb,geo,poses:[]})
    parts.get(id).poses.push(pose)
  }
  // Short instanced segments keep cilia, vascular loops and fibres inexpensive.
  function strand(kind,rgb,r,points){
    const axis=V(0,1,0)
    for(let j=1;j<points.length;j++){
      const a=V(...points[j-1]),b=V(...points[j]),d=b.clone().sub(a)
      const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(axis,d.clone().normalize()))
      add(kind,rgb,cylinder,[...a.lerp(b,.5).toArray(),r,d.length()+r*.6,r,rot.x,rot.y,rot.z])
    }
  }
  const wave=u=>gut?Math.pow(.5+.5*Math.cos(u*3.4),1.8)*1.35:air?.24*Math.cos(u*2.6):0
  const base=u=>1.05+bed(u)+wave(u)
  const surface=u=>base(u)+(air?.2:nasal?.86:gut?.48:rowCount*.235)
  const wound=skinSite||i===2?woundBed(g,surface(0)):null
  const cellColor=eye?0x84cbe9:air?0xef9d9a:gut?0xe69060:nasal?0x5cb5ae:0xda7774
  const n=Math.ceil(half/.17)
  for(let j=-n;j<=n;j++){
    const u=j*half/n,lip=front(u),h=base(u)
    // Tissue below the basement membrane. Elongated stromal fibres in
    // the cornea replace the vascular mesh used in other sections.
    for(let k=0;k<5;k++){
      const y=(h-.2)*(k/5)+.09
      add('bed',eye?0x558db2:k%2?0xa75462:0xb26068,unit,[u,y,lip-.58,.15,.25,.77,0,.04*Math.sin(k+j),.13*Math.sin(j)])
      if(j%3===0)add('bed',eye?0x45628e:0x733653,unit,[u,y,lip+.153,.09,.038,.055,0,0,.3*Math.sin(j*k)])
    }
    add('lining',eye?0xb4ecff:0xffc087,unit,[u,h,lip-.58,.16,.078,.88])
    if(eye)add('bed',0x8dcced,unit,[u,-.08,lip-.3,.14,.12,.64])
    if(j%2===0 || gut){
      for(let k=0;k<rowCount;k++){
        const height=air?.11:nasal?.445:gut?.265:.155
        const a=u+.056*Math.sin(j+k*1.21)
        const y=h+.135+height*.65+k*.222
        const w=air?.33:gut?.122:.228
        for(let m=0;m<3;m++){
          const q=lip-.42*m-.08
          add('outer',cellColor,unit,[a,y,q,w,height,.285,.02,.02,.08*Math.sin(j)])
          if(m===0)add('outer',eye?0x555799:0x763c72,unit,[a,y-.02,q+.243,w*.48,height*.55,.073])
        }
      }
      const top=surface(u)
      if(skinSite || i===2 || eye)for(let m=0;m<3;m++){
        const y=top+.065+seed(j+m)*.062
        add('outer',eye?0xbceeff:skinSite?0xf2af82:0xf9898e,unit,[u,y,lip-.04-m*.47,.288,.082,.37,0,j,.08*Math.cos(j)])
      }
      if(nasal||gut)for(let m=-2;m<=2;m++){
        const a=u+m*.056,r=nasal?.27+seed(j+m)*.18:.13
        strand('outer',nasal?0xb5f6dc:0xffdf95,.018,[[a,top,lip],[a+.05,top+r*.67,lip+.02],[a+.11,top+r,lip+.05]])
      }
      if(air && j%6===0)add('outer',0xffc28a,unit,[u,h+.32,lip-.12,.23,.23,.28])
    }
  }
  if(!eye){
    const run=(u,lane)=>[u,.29+bed(u)+lane*.17,.46+front(u)+.09*Math.cos(u*3)]
    for(const sign of [-1,1]){
      const path=[]
      for(let j=0;j<=72;j++)path.push(run((j/36-1)*half,sign))
      strand('blood',sign===1?0xb82340:0x326ca5,.093,path)
    }
    for(let j=-6;j<=6;j++){
      const u=j*half/7,loop=[]
      for(let k=0;k<=12;k++){
        const a=k*Math.PI/12,b=u-.32*Math.cos(a),v=run(b,Math.cos(a))
        v[1]+=(base(u)-.39)*Math.sin(a)
        loop.push(v)
      }
      strand('blood',0xf05450,.049,loop.slice(0,7))
      strand('blood',0x805995,.046,loop.slice(6))
      if(gut)strand('lymph',0x6ee5ba,.07,[[u,.19,front(u)+.34],[u,base(u)-.32,front(u)+.34]])
    }
    const lymph=[]
    for(let j=0;j<=70;j++){
      const u=half*(j/35-1)
      lymph.push([u,.16+bed(u),front(u)+.95+.14*Math.sin(u*2)])
      if(j%7===0)add('lymph',0x48d6ac,unit,[...lymph.at(-1),.21,.125,.125])
    }
    strand('lymph',0x36aa92,.074,lymph)
    if(skinSite){
      for(let j=-12;j<=12;j++){
        const a=j*half/13
        add('bed',0xf5b75a,unit,[a,.03,front(a)+.18,.33,.21,.345])
      }
    }
  }
  for(const {kind,rgb,geo,poses} of parts.values()){
    const m=new T.MeshPhongMaterial({color:rgb,shininess:21,specular:0x583947,transparent:true})
    if(kind==='outer'||kind==='lining'||kind==='bed'){
      m.customProgramCacheKey=()=>kind
      m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,{cut,gap,damage})
        shader.vertexShader='varying vec3 loc;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nloc=(instanceMatrix*vec4(position,1.)).xyz;')
        shader.fragmentShader='uniform float cut,gap,damage;varying vec3 loc;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          if(abs(loc.x+.07*sin(loc.y*9.))<gap*${kind==='bed'?'0.68':'1.0'})discard;
          if(loc.x<cut-${kind==='bed'?'4.6':kind==='lining'?'1.6':'0.'})discard;
          vec3 q=loc*32.;
          float web=sin(q.x+sin(q.y))+cos(q.y*.73+q.z)+sin(q.z*.85+q.x*.57);
          float granules=pow(max(0.,web*.333),6.)*(1.-smoothstep(.4,3.,length(fwidth(q))));
          diffuseColor.rgb*=.94+.12*sin(loc.x*4.+loc.y*3.)+.32*granules;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.032,.033),damage*exp(-abs(loc.x)*.47));
        `)
      }
    }
    const obj=batch(g,geo,m,poses)
    materials.push({kind,m,obj})
  }
  const rbc=eye?null:new T.InstancedMesh(erythrocyte(),new T.MeshPhongMaterial({color:0xff5145,transparent:true}),24)
  const temp=new T.Object3D()
  if(rbc){g.add(rbc);rbc.frustumCulled=false}
  return {g,update(t,r,{amount,blend,peel}){
    cut.value=(half+.42)*(peel*2-1)
    gap.value=opening(r.wound)
    damage.value=clamp((r.inflammation+r.damage)/80,0,1)
    const fade=1-clamp(blend*2,0,1)
    const alpha={outer:Math.sqrt(amount[0]),lining:Math.sqrt(amount[0]),bed:amount[3],blood:amount[4],lymph:amount[5]}
    wound?.(r,t,fade*alpha.outer,fade*alpha.blood,cut.value,gap.value)
    for(const {kind,m,obj} of materials){
      m.opacity=fade*alpha[kind]
      m.depthWrite=m.opacity>.38
      obj.visible=m.opacity>.01
    }
    if(rbc){
      rbc.visible=alpha.blood>0
      rbc.material.opacity=fade*alpha.blood
      for(let j=0;j<24;j++){
        const u=((j/24+t*.155)%1*2-1)*half
        temp.position.set(u,.47+bed(u),.55+front(u)+.09*Math.cos(u*3))
        temp.rotation.set(1.2+.2*Math.sin(t+j),0,.3)
        temp.scale.setScalar(.088)
        temp.updateMatrix();rbc.setMatrixAt(j,temp.matrix)
      }
      rbc.instanceMatrix.needsUpdate=true
    }
  }}
}

export function histology(root){
  // Only build sections near the camera. Keep neighbours warm while
  // panning across boundaries and release them on departure.
  const cache=new Map()
  return (p,d,t,s,depth)=>{
    let focus=0
    for(let i=0;i<9;i++){
      const near=distance(p,sectionPoint(i))
      focus=Math.max(focus,clamp((3.3-near)/2,0,1)*clamp((21-d)/5,0,1))
      if(near>42 || depth.blend>=.55){
        if(cache.has(i)){dispose(cache.get(i).g);cache.delete(i)}
        continue
      }
      if(near<23 && !cache.has(i)){
        const local=section(i)
        cache.set(i,local)
        root.add(local.g)
      }
      const part=cache.get(i)
      if(!part)continue
      // Reveal the enlarged cut surface only on close inspection.
      const fade=clamp((d-17)/14,0,1)
      part.g.visible=fade<1 && near<Math.min(23,d*1.1+9)
      if(part.g.visible)part.update(t,s.regions[i],{...depth,blend:Math.max(depth.blend,.5*fade)})
    }
    return focus
  }
}
