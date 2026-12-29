import { T,ring,ball,flat,dispose,software } from './graphics.js'
import { known } from './scouting.js'
import { specimen } from './specimen.js'
import { cells } from './data.js'
import { places, worldPoint, floorY, distance, clamp, orderPoint, mix } from './geography.js'
import { concealed, report, colors } from './intel.js'

const patrol=(i,t)=>worldPoint(i,[-2.3+1.4*Math.sin(t*.18),.6+Math.cos(t*.23)])
const fronts=r=>r.fronts?.length?r.fronts:[{p:[0,-1.85],mass:r.load}]
export function lensPoint(i,r,lens,t){
  if(lens==='field' || i>=9)return null
  return lens==='resident'?patrol(i,t):worldPoint(i,fronts(r)[0].p)
}
export function population(scene){
  const pool=new Map(),positions=new Map()
  let frame=0
  function place(id,key,[x,z],size,h,angle=0){
    const name=id+':'+key
    let obj=pool.get(name)
    if(!obj){
      obj=new T.Group()
      if(key.startsWith('#'))ring(obj,1,key,.065)
      else if(key.startsWith('@'))ball(obj,flat(key.slice(1)),0,0,0,1)
      else obj.add(specimen(key))
      scene.add(obj)
      pool.set(name,obj)
    }
    obj.visible=true
    obj.userData.used=frame
    obj.position.set(x,floorY(x,z)+h,z)
    obj.scale.setScalar(size)
    obj.rotation.y=angle
    return obj
  }
  function update(p,d,t,s,index,lens){
    frame++
    positions.clear()
    const time=s.time+s.fraction
    const near=q=>distance(p,q)<d*1.3+9
    for(const [i,q] of places.entries()){
      if(!near(q))continue
      const r=s.regions[i],signal=report(s,i)
      if(signal)place('alarm'+i,colors[signal],q,Math.max(4.4,d*.016)*(1+.065*Math.sin(t*4)),.58)
      if(i>=9 || d>91)continue
      const local=(id,k,size,a,b,h=.73,rot=t*.42)=>place(i+'-'+id,k,worldPoint(i,[a,b]),size,h,rot)
      place('resident'+i,'macro',patrol(i,t),.69,.81,t*.41)
      if(r.wound>0 || r.scar>0){
        const width=.2+Math.min(1.65,(r.wound||0)/42)
        const gap=local('scar',r.wound?'@#581630':'@#bf8b92',width,0,-4.3,.25,0)
        gap.scale.set(width+.72,.18,width*.49)
        for(let j=0;j<Math.ceil(r.wound/6);j++){
          const a=j*2.4
          local('clot'+j,'platelet',.31,Math.cos(a)*width,-4.3+.45*width*Math.sin(a),.47+.06*Math.sin(t+j))
        }
      }
      if(concealed(s,i))continue
      if(r.key && r.prime>0 && r.presentation<25)local('scan','dendritic',.55,2.45,-2+r.presentation*.16)
      if(r.adaptive?.helper>18)local('help','helper',.54,1.2,1.4)
      if(r.adaptive?.plasma>10)local('plasma','plasma',.68,-1.8,1.2)
      if(r.regulatory>13)local('reg','regulatory',.53,.2,1.55)
      if(r.eosinophils>4)local('eos','eosinophil',.61,1.42*Math.sin(t*.38),-1.45+Math.cos(t*.36))
      if(r.atypical>0)local('atypical','atypical',.72,0,-2.35,.34)
      if(r.nk>4)local('nk','nk',.57,1.34*Math.sin(t*.55),-2.35+Math.cos(t*.55))
      if(r.mast>2)local('mast','mast',.58,2.34,-1.3)
      for(let j=0;j<Math.ceil((r.pollen||0)/12);j++)
        local('pollen'+j,'pollen',.53,-2.4+j*.84,-3+.5*Math.cos(j+t*.4))
      if(!r.key)continue
      const key=known(r)?r.key:'mystery'
      const viral=['rhino','adeno','noro','flu'].includes(key)
      const hidden=viral && r.hiddenCells && !(s.directive?.site===i && s.directive.mode===1 && s.energy>=1)
      for(const [k,f] of fronts(r).entries()){
        const [x,z]=f.p
        if(viral && !r.latent)local('infected'+k,'infected',.67,x,z,.25)
        const count=key==='parasite'||hidden||key==='mystery'?1:clamp(Math.ceil(f.mass*.22),1,software?9:22)
        for(let j=0;j<count;j++){
          const a=j*2.4+t*.08,rad=Math.sqrt(j)*.58
          local('path'+k+'-'+j,key,key==='parasite'?.82:hidden?.17:.38,x+rad*Math.cos(a),z+rad*Math.sin(a),.82+.09*Math.sin(t+j),a)
        }
        if(!k && lens==='binding' && i===index){
          for(const sign of [-1,1]){
            const u=.52+.32*(1+Math.sin(t*2))
            const y=local('bind'+sign,'antibody',.26,x+sign*u,z,1.06,0)
            y.rotation.z=sign*1.96
          }
        }
      }
    }
    for(const o of s.orders){
      if(time<o.depart||time>=o.until)continue
      let q=orderPoint(o,time)
      if(!near(q))continue
      const unit=cells[o.type],color='#'+unit.color.toString(16).padStart(6,'0')
      if(o.contact>=0 && o.impact && time>=o.arrive+1.6 && s.regions[o.to].key){
        const target=worldPoint(o.to,o.impact)
        const strike=Math.pow(Math.max(0,Math.sin(t*4+o.id)),4)
        q=q.map((v,i)=>mix(v,target[i],strike*.56))
        if(strike>.25)place('hit'+o.id,'@#fff7a1',target,strike*.27,1.01)
      }
      const h=.84+.61*clamp((o.arrive+1.6-time)/1.6,0,1)
      positions.set(o,[q,floorY(...q)+h])
      const radius=Math.max(.57,d*.009)
      place('unit'+o.id,d<83?unit.key:'@'+color,q,radius,h,t*.38+o.id)
      place('ally'+o.id,color,q,radius*1.38,h-.23)
    }
    for(const [name,obj] of pool){
      if(obj.userData.used===frame)continue
      obj.visible=false
      if(frame-obj.userData.used>80){dispose(obj);pool.delete(name)}
    }
  }
  return {update,positions}
}
