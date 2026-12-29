import {T,V,batch,sphere,erythrocyte,roughSphere} from './graphics.js'
import {clamp} from './geography.js'

// Geometry is in the same local space as the cutaway. A shrinking plug
// spans the tear while the surface cells close over it.
export function woundBed(parent,top){
  const g=new T.Group()
  parent.add(g)
  const material=color=>new T.MeshPhongMaterial({color,transparent:true,specular:0xe5ad96,shininess:52})
  const rng=n=>.5+.5*Math.sin(42.1*n+Math.sin(n*53)*24)
  const clot=[],web=[],fibres=[],fragments=[]
  function strand(poses,a,b,r){
    const p=V(...a),q=V(...b),d=q.clone().sub(p),len=d.length()
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()))
    poses.push([...p.lerp(q,.5).toArray(),r,len*.5,r,rot.x,rot.y,rot.z])
  }
  for(let j=0;j<58;j++){
    const x=rng(j)*2-1,y=rng(j+21),z=rng(j+7)
    clot.push([x*.92,top-.82*y,.32-z*1.4,.19,.062,.135,y*3,x*2,z*4])
    strand(web,[-1,top-.9*y,.27-1.35*z],[1,top-.64*z,.24-.95*rng(j+2)],.016+.012*y)
    strand(fibres,[x*.21,top+.13,-1.46+z*.73],[x*.24+.123,top+.14+y*.049,.49-y*.51],.032)
    if(j%4===0)fragments.push([x*.81,top-.4*y,.13-z,.082,.073,.19,x,y,z])
  }
  const platelets=batch(g,roughSphere(4,7),material(0xffb18c),clot)
  const fibrin=batch(g,sphere(6),material(0xffdf94),web)
  const collagen=batch(g,sphere(6),material(0xffc5b6),fibres)
  const grit=batch(g,roughSphere(12,6),material(0x634a36),fragments)
  const leak=new T.InstancedMesh(erythrocyte(),material(0xe7243c),26)
  leak.frustumCulled=false
  g.add(leak)
  const o=new T.Object3D()
  return (r,t,alpha,blood,cut,gap)=>{
    g.visible=(r.wound>0 || r.scar>0 || (r.lastDefense!=null && r.damage>1))&&cut<1
    if(!g.visible)return
    const sealed=r.incident?.clot??0
    for(const [obj,opacity] of [[platelets,blood],[fibrin,blood],[leak,blood],[grit,alpha],[collagen,alpha]]){
      obj.visible=opacity>.015
      obj.material.opacity=opacity
    }
    for(const part of [platelets,fibrin,grit])part.scale.x=Math.max(.08,gap)
    platelets.count=Math.ceil(clot.length*sealed*clamp(gap*4,0,1))
    fibrin.count=Math.ceil(web.length*sealed*clamp(gap*4,0,1))
    grit.count=Math.ceil(fragments.length*(1-sealed)*clamp(gap*3,0,1))
    collagen.count=r.wound?0:Math.ceil(fibres.length*clamp(((r.scar||0)+r.damage)/30,0,1))
    leak.count=Math.ceil(26*(1-sealed)*clamp(gap,0,1))
    for(let j=0;j<leak.count;j++){
      const u=(j*.618+t*.73)%1
      const x=(rng(j+12)*2-1)*gap
      o.position.set(x*(.34+u),.55+u*(top-.41)+Math.sin(u*3.14)*.42,.5-u*rng(j)*1.8)
      o.rotation.set(u*4,j,t*2+j)
      o.scale.setScalar(.128*Math.sin(u*3.14)**.45)
      o.updateMatrix()
      leak.setMatrixAt(j,o.matrix)
    }
    leak.instanceMatrix.needsUpdate=true
  }
}
