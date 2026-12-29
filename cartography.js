import { sectionPoint,sectionLabels } from './histology.js'
import { areas } from './simulation.js'
import { places, districts, shapes, paths, branches, orderPoint, closest, distance, fromMini, clamp } from './geography.js'
import { resourcePin } from './lenses.js'
import { report, colors, concealed } from './intel.js'

const names=[
  [[-12,-94],'Bronchial tree'],[[-23,-80],'Air sacs'],[[-12,-79],'Pulmonary vessels'],
  [[-34,-96],'Shoulder'],[[34,-96],'Shoulder'],[[3,-97],'Lymphatic trunk'],
  [[0,-122],'Throat'],[[3,-63],'Aorta'],[[3,0],'Pelvic fork'],[[-17,48],'Femoral vessels'],
  [[17,83],'Knee'],[[0,-9],'Intestinal folds'],[[54,-35],'Forearm'],[[-66,10],'Palm'],
  [[-18,150],'Ankle'],[[15,119],'Shin'],[[18,-86],'Air sacs'],[[0,-36],'Abdominal vessels']
]
const threats={breach:'Breach',infection:'Infection',signal:'?',repair:'Repair'}
const percent=n=>Math.ceil(n||0)+'%'
function caption(s,i,layer,intel){
  const r=s.regions[i],signal=report(s,i),supply=resourcePin(layer,i,s)
  if(supply)return supply.label+(supply.dashed?' !':'')
  if(layer===3 && !concealed(s,i))return signal==='signal'?'?':percent(r.load)
  if(layer===4)return percent(r.inflammation)
  if(layer===5)return percent(r.damage)
  if(layer===6){
    const allies=s.orders.filter(o=>o.to===i)
    const here=allies.filter(o=>o.arrive<=s.time).length
    return here+' +'+(allies.length-here)
  }
  if(layer===7 && i===12)return percent(s.marrow)
  if(layer===2 && i<9)return Math.round(intel[i]*100)+'% watch'
  return threats[signal] || (r.boost>s.time?'Active':'')
}

export function cartography(stage,nav,api){
  const controller=new AbortController()
  const mini=document.querySelector('#mini'),where=document.querySelector('#where')
  const label=document.querySelector('#miniLabel'),ctx=mini.getContext('2d')
  const links=document.createElement('canvas')
  links.id='leaders'
  stage.append(links)
  const pin=(act,name)=>{
    const el=document.createElement(act?'button':'span')
    el.className=act?'pin':'feature'
    if(act)el.dataset.act=act
    el.textContent=name
    stage.append(el)
    return el
  }
  const pins=areas.map((a,i)=>pin('area:'+i,a.name))
  const features=names.map(([,n])=>pin('',n))
  const tags=Array.from({length:4},()=>pin('',''))
  const point=(x,y)=>{
    const box=mini.getBoundingClientRect()
    if(!box.width||x<box.x||y<box.y||x>box.right||y>box.bottom)return null
    return fromMini([(x-box.x)/box.width,(y-box.y)/box.height])
  }
  let skin=null
  function siteAt(x,y){
    const miniPoint=point(x,y)
    const q=miniPoint||nav.worldAt(x,y)
    if(!miniPoint && skin && !skin.contains(...q))return -1
    const i=closest(q)
    return distance(q,places[i])<Math.max(10,Math.min(19,nav.N.d*.037))?i:-1
  }
  let pointer=null
  const on=(type,fn)=>mini.addEventListener(type,fn,{signal:controller.signal})
  function seek(e){
    const q=point(e.clientX,e.clientY)
    if(!q)return
    const i=closest(q)
    label.textContent=areas[i].name
    if(e.pointerId!==pointer)return
    const snap=distance(q,places[i])<10
    api.seek(snap?places[i]:q,i)
  }
  on('pointerdown',e=>{
    pointer=e.pointerId
    mini.setPointerCapture(pointer)
    seek(e)
  })
  on('pointermove',seek)
  on('lostpointercapture',()=>{pointer=null})
  on('pointerleave',()=>label.textContent='Body • N ↑')
  function inset(s,intel,outline){
    if(!mini.clientWidth)return
    ctx.setTransform(2,0,0,2,178,376)
    ctx.clearRect(-89,-188,178,370)
    const path=(points,color,w,fill)=>{
      ctx.beginPath()
      for(const [x,z] of points)ctx.lineTo(x,z)
      ctx.strokeStyle=color
      ctx.lineWidth=w
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
      ctx.stroke()
    }
    const dot=([x,z],r,c)=>{
      ctx.beginPath()
      ctx.arc(x,z,r,0,Math.PI*2)
      ctx.fillStyle=c
      ctx.fill()
    }
    ctx.lineCap='round'
    if(outline)ctx.drawImage(outline,-89,-188,178,370)
    else for(const outer of [true,false])for(const [x,z,u,v,r] of shapes)
      path([[x,z],[u,v]],outer?'#65aaa9':'#174151',r*2+(outer?3:0))
    for(const p of [...paths,...branches])path(p.points,'#be647a',1.8)
    for(const [i,q] of places.entries()){
      const state=report(s,i)
      dot(q,6,'#082532')
      dot(q,4.3,i>=9?'#68ffcb':intel[i]<.6?'#78a6b4':'#ddfffc')
      if(state){
        dot(q,9,colors[state]+'72')
        dot(q,6.8,colors[state])
        ctx.fillStyle='#100a19'
        ctx.font='bold 13px sans-serif'
        ctx.fillText(state==='signal'?'?':state==='repair'?'+':'!',q[0]-3.8,q[1]+4.4)
      }
    }
    if(s.watch){
      const [x,z]=places[s.watch.current.site]
      path([[x,z-15],[x+15,z],[x,z+15],[x-15,z],[x,z-15]],'#ffda87',3.3)
    }
    for(const o of s.orders)dot(orderPoint(o,s.time+s.fraction),4.1,'#afff56')
    const footprint=[[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]].map(([x,y])=>nav.worldAt(x,y,false))
    path(footprint,'#96fff4',2,'#8affff29')
    ctx.save()
    ctx.translate(...nav.view())
    ctx.rotate(-nav.N.yaw)
    dot([0,0],9,'#081d2c')
    path([[0,-12],[7,7],[0,4],[-7,7]],'#092935',1.5,'#ffffff')
    ctx.restore()
  }
  function update(s,site,index,layer,intel,tracking,outline,depth){
    skin=depth.index
    inset(s,intel,outline)
    const w=innerWidth,h=innerHeight,d=nav.N.d,portrait=w<700
    const far=d>245
    stage.parentNode.classList.toggle('overview',far)
    const section=!tracking && site<9 && d<20 && distance(nav.view(),sectionPoint(site))<1.65
    const whereText=section?areas[site].name+' section':d>410?'Whole body':distance(nav.view(),places[site])>14?'Near '+areas[site].name:districts[site]
    const title=whereText+'  ·  '+Math.max(1,Math.round(545/d))+'×'
    if(where.textContent!==title)where.textContent=title
    if(links.width!==w||links.height!==h){links.width=w;links.height=h}
    const c=links.getContext('2d')
    c.clearRect(0,0,w,h)
    const low=w<=950&&h>600?215:portrait?158:68,high=h-(portrait?126:72)
    const occupied=[]
    // The moving symbol and remaining route use the same clock as combat.
    for(const o of s.orders){
      const now=s.time+s.fraction
      if(now<o.depart || now>=o.until)continue
      const point=nav.project(orderPoint(o,now))
      if(o.arrive>now && (layer===1 || far)){
        c.setLineDash([5,6]);c.strokeStyle='#adffbe';c.lineWidth=2
        c.beginPath()
        let pen=false
        for(let j=0;j<=60;j++){
          const [x,y]=nav.project(orderPoint(o,now+(o.arrive-now)*j/60))
          if(x===-10000){pen=false;continue}
          if(!pen)c.moveTo(x,y)
          else c.lineTo(x,y)
          pen=true
        }
        c.stroke();c.setLineDash([])
      }
      if(d>60){
        c.fillStyle='#b6ff9a';c.strokeStyle='#00463d';c.lineWidth=2
        c.beginPath();c.arc(...point,5,0,Math.PI*2);c.fill();c.stroke()
      }
    }
    const order=places.map((q,i)=>i).sort((a,b)=>nav.project(places[a])[1]-nav.project(places[b])[1])
    const spacing=Math.max(20,Math.min(h<570?20:30,(high-low)/8))
    const prev=[low-spacing,low-spacing]
    for(const i of order){
      const el=pins[i],[x,y]=nav.project(places[i])
      const show=!section && !(i===site && d/nav.scale()<=22 && layer===0) && x>5 && x<w-5 && y>(far?50:low-36) && y<high+50 && (d>9 || !tracking && d>6)
      el.hidden=!show
      if(!show)continue
      const state=report(s,i),text=caption(s,i,layer,intel)
      const title=areas[i].name+(text?' · '+text:'')
      if(el.textContent!==title)el.textContent=title
      el.classList.toggle('focus',index===i)
      const tone=colors[state] || (index===i?'#8dffdf':i>8?'#85e6f3':'#d4ebef')
      el.style.setProperty('--tone',tone)
      const side=Number(areas[i].side===1)
      let u=x,v=y-clamp(1300/d,34,95)
      if(far){
        u=w/2+(side?1:-1)*Math.min(w*.31,portrait?125:206)
        v=Math.max(prev[side]+spacing,y)
        const left=order.slice(order.indexOf(i)+1).filter(j=>areas[j].side===areas[i].side).length
        v=Math.min(v,high-left*spacing)
        prev[side]=v
      }else{
        u=clamp(u,63,w-63)
        v=clamp(v,low+21,high)
        if(occupied.some(([a,b])=>Math.abs(u-a)<111 && Math.abs(v-b)<30))v+=34
      }
      occupied.push([u,v])
      el.style.left=u+'px';el.style.top=v+'px'
      c.strokeStyle=tone+'ab';c.fillStyle=tone;c.lineWidth=1.25
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
      c.beginPath();c.arc(x,y,state?5:3,0,Math.PI*2);c.fill()
    }
    const labels=section?sectionLabels(site,depth,clamp(.14*d*w/h,.32,1)):[]
    tags.forEach((tag,j)=>{
      const item=labels[j]
      tag.hidden=!item
      if(!item)return
      const [x,y]=nav.project(item.p,item.y)
      if(x<0||x>w||y<0||y>h){tag.hidden=true;return}
      const right=x>w/2
      let u=w/2+(right?1:-1)*Math.min(w*.31,202)
      let v=clamp(y+(j<2?-90:86),low+35,high-78)
      if(w<700 && u>w-150 && v<innerHeight*.18+229)u=Math.max(67,w-164)
      for(const [a,b] of occupied)if(Math.abs(a-u)<142&&Math.abs(b-v)<29)v=b+32
      occupied.push([u,v])
      if(tag.textContent!==item.text)tag.textContent=item.text
      tag.style.left=u+'px';tag.style.top=v+'px'
      c.strokeStyle='#e0fff3';c.lineWidth=1
      c.beginPath();c.moveTo(u,v);c.lineTo(x,y);c.stroke()
      c.beginPath();c.arc(x,y,2.6,0,Math.PI*2);c.fillStyle='#a2ffdb';c.fill()
    })
    for(const [i,[q]] of names.entries()){
      const el=features[i],[x,y]=nav.project(q)
      el.hidden=section || d<14 || d>144 || x<68 || x>w-68 || y<low+24 || y>high-18 ||
        occupied.some(([a,b])=>Math.abs(x-a)<120 && Math.abs(y-b)<35)
      if(!el.hidden){
        occupied.push([x,y])
        el.style.left=x+'px';el.style.top=y+'px'
      }
    }
  }
  return {update,siteAt,dispose:()=>controller.abort()}
}
