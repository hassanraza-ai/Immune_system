import { contactLight } from './contact-light.js'
import { defender,messengers } from './cell-motion.js'
import { recall } from './adaptive.js'
import { T,ring,ball,flat,dispose,software,tier } from './graphics.js'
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
  const signals=messengers(scene),light=contactLight(scene)
  let frame=0,clock=0
  const xyz=(q,h=.92)=>[q[0],floorY(...q)+h,q[1]]
  function place(id,key,[x,z],size,h,angle=0){
    const name=id+':'+key
    let obj=pool.get(name)
    if(!obj){
      obj=new T.Group()
      if(key.startsWith('#'))ring(obj,1,key,.065)
      else if(key.startsWith('@'))ball(obj,flat(key.slice(1)),0,0,0,1)
      else if(['macro','neutro','killer'].includes(key))defender(obj,key)
      else if(key==='film')ball(obj,flat(0xe1c768,.31),0,0,0,1,.54,1,18)
      else obj.add(specimen(key))
      scene.add(obj)
      pool.set(name,obj)
    }
    obj.visible=true
    obj.userData.live?.({time:clock+angle,hit:0,burst:false})
    obj.userData.used=frame
    obj.position.set(x,floorY(x,z)+h,z)
    obj.scale.setScalar(size)
    obj.rotation.y=angle
    return obj
  }
  function update(p,d,t,s,index,lens,scale=1){
    frame++
    clock=t
    light.begin(t,d/scale)
    positions.clear()
    const time=s.time+s.fraction
    const near=q=>distance(p,q)<d*1.3+9
    for(const [i,q] of places.entries()){
      if(!near(q))continue
      const r=s.regions[i],signal=report(s,i)
      if(signal && d/scale>24)place('alarm'+i,colors[signal],q,Math.max(4.4,d*.016)*(1+.065*Math.sin(t*4)),.58)
      if(i>=9 || d>91)continue
      const local=(id,k,size,a,b,h=.73,rot=t*.42)=>place(i+'-'+id,k,worldPoint(i,[a,b]),size,h,rot)
      light.shadow(patrol(i,t),.69)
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
      if(r.key && known(r) && d<28){
        const memory=recall(s,r.key)
        if(memory.b||memory.t)local('memory','memory',.48,-2.5,2.1)
        if(r.adaptive?.b>18)local('b','bcell',.53,-.48,1.66)
        if(r.adaptive?.helper>18)signals.arc(xyz(worldPoint(i,[1.2,1.4])),xyz(worldPoint(i,[-.48,1.66])),t*.6,8,0x9beaff)
        if(r.adaptive?.plasma>10)signals.arc(xyz(worldPoint(i,[-1.8,1.2])),xyz(worldPoint(i,fronts(r)[0].p)),t*.56,9,0xffe88f)
      }
      if(r.adaptive?.helper>18)local('help','helper',.54,1.2,1.4)
      if(r.adaptive?.plasma>10)local('plasma','plasma',.68,-1.8,1.2)
      if(r.regulatory>13)local('reg','regulatory',.53,.2,1.55)
      if(r.eosinophils>4)local('eos','eosinophil',.61,1.42*Math.sin(t*.38),-1.45+Math.cos(t*.36))
      if(r.atypical>0){
        for(let j=0;j<Math.ceil(r.atypical/9);j++){
          const a=j*2.4
          local('atypical'+j,'atypical',.6,.65*Math.sqrt(j)*Math.cos(a),-2.35+.65*Math.sqrt(j)*Math.sin(a),.41)
        }
        if(r.nk>4)signals.arc(xyz(worldPoint(i,[1.34*Math.sin(t*.55),-2.35+Math.cos(t*.55)])),xyz(worldPoint(i,[0,-2.35])),t*1.3,5,0x9ae4ff)
      }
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
        if(!r.latent)light.pocket(worldPoint(i,f.p),f)
        if(f.film>.08 && known(r))local('film'+k,'film',.86+1.04*f.film,x,z,.65)
        if(viral && !r.latent)local('infected'+k,'infected',.67,x,z,.25)
        const count=key==='parasite'||hidden||key==='mystery'?1:clamp(Math.ceil(f.mass*.22),1,software?9:22)
        if(key==='fungus'){
          for(let j=0;j<Math.ceil((r.anchor||.25)*7);j++){
            const a=j*2.4
            signals.arc(xyz(worldPoint(i,f.p),.34),xyz(worldPoint(i,[x+1.66*Math.cos(a),z+1.66*Math.sin(a)]),.29),0,17,0xffcea1,.074)
          }
        }
        for(let j=0;j<count;j++){
          const a=j*2.4+t*.08,rad=Math.sqrt(j)*.58
          const prey=local('path'+k+'-'+j,key,key==='parasite'?1.03:hidden?.17:.38,x+rad*Math.cos(a),z+rad*Math.sin(a),.82+.09*Math.sin(t+j),a)
          if(key==='parasite')prey.scale.y*=1+.34*Math.sin(t*3)
          if(j===0 && f.pressure>.1 && key!=='parasite')prey.scale.multiplyScalar(.72+.26*Math.cos(t*4))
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
      let hit=0,angle=o.id+Math.sin(t*.82+o.id)*.28
      const r=s.regions[o.to],burst=o.burst>time
      if(o.tactic==='mend' && time>=o.arrive && (r.damage||r.wound) && d<33){
        signals.arc(xyz(q),xyz(worldPoint(o.to,[0,-4.35]),1.94),t*.84,7,0x8affb2)
      }
      if(o.contact>=0 && o.impact && time>=o.arrive+1.6 && r.key && !concealed(s,o.to)){
        const target=worldPoint(o.to,o.impact)
        angle=-Math.atan2(target[1]-q[1],target[0]-q[0])
        hit=.5-.5*Math.cos(t*(burst?6:3)+o.id)
        const ranged=o.type>=2
        const strike=hit*hit
        if(!ranged)q=q.map((v,i)=>mix(v,target[i],strike*.36))
        if(d<42){
          const a=xyz(q),b=xyz(target)
          if(ranged)signals.arc(a,b,t*1.15,6,o.type===2?0xffdf66:0x95d0ff,.081)
          else signals.arc(b,a,t*.8,4,0xff8969,.066)
          if(strike>.74)place('hit'+o.id,'@#fff7a1',target,strike*.14,1.03)
        }
      }
      const h=.84+.61*clamp((o.arrive+1.6-time)/1.6,0,1)
      positions.set(o,[q,floorY(...q)+h])
      const radius=Math.max(.57,d*.009)
      light.shadow(q,radius)
      if(time>=o.arrive&&r.relief>time)light.relief(q,h,radius,o.id)
      const actor=place('unit'+o.id,d<83?unit.key:'@'+color,q,radius,h,angle)
      actor.userData.live?.({time:t+o.id,hit,burst})
      if(d<42){
        const entry=clamp(1-Math.abs(time-o.arrive)/2,0,1)
        actor.scale.y*=1-entry*.53
        actor.scale.z*=1-entry*.24
        actor.scale.x*=1+entry*.65
        const expiry=clamp((o.until-time)/8,0,1)
        if(expiry<1){
          actor.scale.multiplyScalar(.3+.7*expiry)
          signals.arc(xyz(q),xyz(worldPoint(o.to,[-2.3,.6])),t*.48,6,unit.color)
        }
        if(tier>0 && r.rally>time)signals.arc(xyz(places[o.to]),xyz(q),t*.65,5,0x61fff0)
      }
      place('ally'+o.id,color,q,radius*1.38,h-.23)
    }
    signals.finish()
    light.finish()
    for(const [name,obj] of pool){
      if(obj.userData.used===frame)continue
      obj.visible=false
      if(frame-obj.userData.used>80){dispose(obj);pool.delete(name)}
    }
  }
  return {update,positions}
}
