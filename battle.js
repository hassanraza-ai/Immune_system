import { woundPhase } from './encounters.js'
import { concealed } from './intel.js'
import { pattern,drift } from './skirmish.js'
import { cells } from './data.js'
import { costs,unavailable,areas } from './simulation.js'
import { tactics, fatigue } from './commanders.js'

// Only presentation and in-progress strokes live here. Accepted paths enter
// the authoritative minute simulation through the regular input recorder.
export function controls(stage, api) {
  const panel=document.querySelector('#battle')
  const ink=document.querySelector('#ink')
  const plot=document.querySelector('#plot')
  const selected=new Set()
  const wheel=document.createElement('div')
  wheel.id='ordersWheel'
  wheel.hidden=true
  wheel.setAttribute('role','group')
  wheel.setAttribute('aria-label','Field orders')
  panel.after(wheel)
  function openWheel(x=innerWidth/2,y=innerHeight*.42){
    const many=selected.size>1
    const items=[
      ['order:hunt','Pursue'],['order:sweep','Sweep'],[many?'rank':'move',many?'Rank':'Move'],
      ['order:mend','Mend'],['circuit','Loop'],['order:surge','Surge'],
      [many?'order:surround':'follow',many?'Flank':'Follow'],['order:guard','Shield']
    ]
    wheel.innerHTML=items.map(([cmd,label],j)=>{
      const a=j*Math.PI/4
      return '<button data-wheel="'+cmd+'" style="--x:'+Math.round(105*Math.sin(a))+'px;--y:'+Math.round(-93*Math.cos(a))+'px">'+label+'</button>'
    }).join('')+'<button aria-label="Close field orders" data-wheel="close">'+selected.size+' ×</button>'
    const top=innerHeight>560?innerWidth<700?Math.min(innerHeight*.18+348,innerHeight*.58):185:125
    const bottom=panel.getBoundingClientRect().top-122
    wheel.style.left=Math.max(144,Math.min(innerWidth-144,x))+'px'
    wheel.style.top=(bottom<top?innerHeight*.48:Math.max(top,Math.min(bottom,y)))+'px'
    wheel.dataset.count=String(selected.size)
    wheel.hidden=false
  }
  wheel.addEventListener('click',e=>{
    const cmd=e.target.closest('button')?.dataset.wheel
    if(!cmd)return
    wheel.hidden=true
    if(cmd==='follow')api.go('join:'+selected.values().next().value)
    else if(cmd!=='close')api.go(cmd)
  })
  wheel.addEventListener('keydown',e=>{if(e.key==='Escape'){wheel.hidden=true;panel.querySelector('[data-act=wheel]')?.focus()}})
  let dispatch=false,expanded=false,boxing=false,drawing=false, routing=false, stroke=null, panelKey='', home=-1
  const ready=()=>api.sim().orders.filter(o=>o.to===api.site() && o.arrive<=api.sim().time)
  function clear(){
    selected.clear()
    wheel.hidden=true
    dispatch=expanded=boxing=drawing=routing=false
    stroke=null
    ink.innerHTML=''
    plot.hidden=true
  }
  function send(kind,points,phase) {
    const error=api.order({kind,ids:[...selected],points,phase})
    if(!error && kind==='withdraw')selected.clear()
    drawing=false
  }
  function press(kind,value){
    wheel.hidden=true
    if(kind==='wheel'&&selected.size){openWheel();wheel.firstElementChild.focus();return}
    const groups=ready()
    if(kind==='reinforce'){
      dispatch=!dispatch
      expanded=false
      return
    }
    dispatch=false
    if(kind==='moreOrders')expanded=!expanded
    if(kind==='trace'){
      clear()
      routing=true
      plot.hidden=false
    }
    if(kind==='cancelTrace')clear()
    if(kind==='pick'){
      if(selected.has(value))selected.delete(value)
      else selected.add(value)
      drawing=false
    }
    if(kind==='all'){
      selected.clear()
      groups.forEach(o=>selected.add(o.id))
    }
    if(kind==='clear')clear()
    if(kind==='box'){boxing=!boxing;drawing=false}
    if(['move','circuit','rank'].includes(kind)){drawing=drawing===kind?false:kind;boxing=false}
    if(kind==='order')send(value)
  }
  const button=(action,label,on=false)=>'<button data-act="'+action+'" aria-pressed="'+on+'">'+label+'</button>'
  function refresh(visible){
    if(home!==api.site()) { if(!routing)clear();home=api.site() }
    panel.hidden=!visible
    if(!visible){wheel.hidden=true;dispatch=false}
    if(!visible && !routing) {ink.innerHTML='';stroke=null;drawing=false;return}
    if(routing) return
    const groups=ready()
    for(const id of selected)if(!groups.some(o=>o.id===id))selected.delete(id)
    if(!wheel.hidden && wheel.dataset.count!==String(selected.size))wheel.hidden=true
    if(!selected.size){drawing=expanded=false;wheel.hidden=true}
    const s=api.sim()
    const chips=groups.map(o=>button('pick:'+o.id,cells[o.type].name+' #'+o.id,selected.has(o.id)))
    const group=groups.find(o=>selected.has(o.id))
    const r=s.regions[home]
    const readout=concealed(s,home)?'Patrol':pattern(r)
    const hint=r.wound?woundPhase(r)+' · '+Math.ceil(r.wound):r.atypical?'Growth '+Math.ceil(r.atypical):
      !r.latent&&r.key?(r.fronts||[]).filter(f=>f.pressure<.1).length+' open · '+Math.ceil(r.load)+' load':r.scar?'Scar · '+Math.round(r.scar):''
    const draws={move:'Drag a path or tap a position',rank:'Drag a line between formation endpoints',circuit:'Draw a repeating patrol route'}
    const status=boxing?'Drag a box around your cells':drawing?draws[drawing]:group?
      selected.size+' selected · '+(tactics[group.tactic]||'Patrol')+(group.contact>=0 && s.regions[home].key?' · Contact':'')+' · '+Math.round(Math.max(...groups.filter(o=>selected.has(o.id)).map(o=>fatigue(o,s.time))))+'% fatigue'+(group.burst>s.time?' · Surge '+(group.burst-s.time)+'m':group.cool>s.time?' · Cooling '+(group.cool-s.time)+'m':''):
      groups.length?'Select a cell or drag it into position':'Call a patrol or send reinforcements'
    const reinforcements=dispatch?'<div class="battleRow reinforcement">'+[0,1,2,3,4].map(type=>{
      const name=type===4?areas[home].tool:['Neu','Mac','Ab','T'][type]
      const reason=unavailable(s,home,type)
      return '<button data-act="call:'+type+'" title="'+(reason||(cells[type]?.name||name))+'" '+(reason?'aria-disabled="true"':'')+'>'+name+' · '+costs(s,type)+'</button>'
    }).join('')+'</div>':''
    const html='<div class="battleTitle"><strong>'+readout+'</strong>'+(hint?' · '+hint:'')+' · '+status+'</div><div class="battleRow">'+
      (group?button('wheel','◎ Orders')+button('moreOrders',expanded?'Less':'More',expanded)+button('clear','Clear'):'')+
      button('reinforce','Deploy',dispatch)+
      (groups.length?button('box','Select',boxing)+button('all','All'):'')+
      button('fieldGuide','?')+button('order:rally',s.regions[home].rally>s.time?'Signal active':'Rally · 9 ⚡')+button('panel','Details')+chips.join('')+'</div>'+reinforcements+
      (group&&expanded?'<div class="battleRow">'+button('move',drawing==='move'?'Cancel path':'Move',drawing==='move')+
        button('order:hunt','Pursue')+button('order:line','Line')+button('order:hold','Hold')+button('order:surround','Surround')+button('order:guard','Shield')+
        button('order:sweep','Sweep')+button('rank','Rank',drawing==='rank')+button('circuit','Loop',drawing==='circuit')+
        button('order:mend','Mend')+button('order:surge','Surge · 5 ⚡ each')+button('order:auto','Patrol')+button('order:withdraw','Withdraw')+'</div>':'')
    if(panelKey!==html){
      panelKey=html
      const focus=panel.contains(document.activeElement)?document.activeElement.dataset.act:null
      const scroll=[...panel.querySelectorAll('.battleRow')].map(r=>r.scrollLeft)
      panel.innerHTML=html
      panel.querySelectorAll('.battleRow').forEach((r,i)=>r.scrollLeft=scroll[i]||0)
      if(focus)panel.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true})
    }
  }
  const line=points=>'<polyline points="'+points.map(p=>p.join(',')).join(' ')+'"/>'
  const circle=([x,y],r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
  function paint(){
    let html=''
    const w=api.world()
    if(!panel.hidden && w?.screen){
      const r=api.sim().regions[api.site()]
      if(!r.latent)for(const f of r.fronts||[]){
        const [x,y]=w.project(f.p)
        if(!Number.isFinite(x+y))continue
        const radius=Math.round(Math.max(18,Math.min(95,Math.hypot(...w.project([f.p[0]+1,f.p[1]]).map((v,i)=>v-[x,y][i])))))
        if(selected.size && r.key && !concealed(api.sim(),home) && Number.isFinite(f.phase)){
          const path=[0,6,12,18,24,30].map(t=>w.project(drift(r,f,t-1)))
          const end=path.at(-1)
          if(Math.hypot(x-end[0],y-end[1])>9)html+='<path class="forecast" d="M'+path.map(q=>q.join(' ')).join(' L')+'"/><circle class="future" cx="'+end[0]+'" cy="'+end[1]+'" r="5"/>'
        }
        html+='<ellipse class="front '+(f.pressure>.1?'engaged':'free')+'" cx="'+x+'" cy="'+(y+radius*.3)+'" rx="'+radius+'" ry="'+radius*.49+'"/>'
      }
      for(const o of ready()) {
        const pos=w.screen(o)
        if(!pos)continue
        if(o.burst>api.sim().time)html+='<circle class="burst" cx="'+pos[0]+'" cy="'+pos[1]+'" r="34"/>'
        if(selected.has(o.id)) {
          if(o.tactic==='pin'){
            const f=r.fronts?.find(f=>f.phase===o.focus)
            if(f && !r.latent)html+=line([pos,w.project(f.p)])
          }
          if(o.course)html+=line(o.course.map(p=>w.project(p)))
          html+=circle(pos,26)+circle(pos,31)
          if(o.contact>=0 && o.impact && r.key && !r.latent){
            const [x,y]=w.project(o.impact)
            html+='<path class="strike" d="M'+pos.join(' ')+' L'+x+' '+y+'"/>'
          }
        }else html+=circle([pos[0],pos[1]-23],4)
      }
    }
    if(stroke && stroke.screen.length){
      const [x,y]=stroke.screen[0],[u,v]=stroke.screen.at(-1)
      html+=boxing?line([[x,y],[u,y],[u,v],[x,v],[x,y]]):line(drawing==='rank'?[[x,y],[u,v]]:stroke.screen)
    }
    if(ink.innerHTML!==html)ink.innerHTML=html
  }
  function point(e){return [Math.round(e.clientX),Math.round(e.clientY)]}
  function sample(e) {
    const screen=point(e), last=stroke.screen.at(-1)
    if(last && Math.hypot(screen[0]-last[0],screen[1]-last[1])<10)return
    if(stroke.screen.length>= (routing?90:18))stroke.screen.pop()
    stroke.screen.push(screen)
  }
  function target(e) {
    const attr=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-act^="area:"]')?.dataset.act
    if(attr)return Number(attr.split(':')[1])
    return api.world()?.siteAt?.(e.clientX,e.clientY)??-1
  }
  function down(e){
    wheel.hidden=true
    if(e.target.closest("button") || stroke || !e.isPrimary || e.button!==0)return
    if(!routing && panel.hidden)return
    let group
    if(!routing && !drawing && !boxing) {
      let distance=35
      for(const o of ready()){
        const xy=api.world()?.screen?.(o)
        if(!xy)continue
        const d=Math.hypot(e.clientX-xy[0],e.clientY-xy[1])
        if(d<distance){group=o;distance=d}
      }
      if(selected.size){
        const r=api.sim().regions[api.site()]
        if(!r.latent)for(const f of r.fronts||[]){
          const [x,y]=api.world().project(f.p)
          if(Math.hypot(e.clientX-x,e.clientY-y)<Math.min(distance,31)){
            e.preventDefault();e.stopImmediatePropagation()
            stage.setPointerCapture(e.pointerId)
            stroke={screen:[],id:e.pointerId,phase:f.phase}
            sample(e)
            return
          }
        }
      }
      if(!group)return
    }
    e.preventDefault()
    e.stopImmediatePropagation()
    stage.setPointerCapture(e.pointerId)
    stroke={screen:[],id:e.pointerId,unit:group?.id}
    sample(e)
  }
  stage.addEventListener('pointerdown',down,true)
  stage.addEventListener('pointermove',e=>{if(stroke?.id===e.pointerId)sample(e)},true)
  stage.addEventListener('pointerup',e=>{
    if(!stroke||stroke.id!==e.pointerId)return
    sample(e)
    const {unit,screen,phase}=stroke
    stroke=null
    if(routing) {
      const to=target(e)
      if(to<0||to>=9){api.notify('End on a tissue marker');return}
      clear()
      api.go('route:'+to)
    }else if(boxing){
      selected.clear()
      const [x,y]=screen[0],[u,v]=screen.at(-1)
      for(const o of ready()){
        const p=api.world().screen(o)
        if(p && (p[0]-x)*(p[0]-u)<=0 && (p[1]-y)*(p[1]-v)<=0)selected.add(o.id)
      }
      boxing=false
    }else if(phase!==undefined){
      if(screen.length===1)send('pin',undefined,phase)
    }else if(unit && screen.length===1){
      if(!selected.has(unit))press('pick',unit)
      expanded=false
      api.refresh()
      openWheel(...screen[0])
    }
    else{
      if(unit && !selected.has(unit)){selected.clear();selected.add(unit)}
      const points=screen.map(p=>api.world()?.ground?.(p)).filter(Boolean)
      if(!points.length)api.notify('Choose a point inside the tissue')
      else send(drawing||'move',points)
    }
    api.refresh()
  },true)
  stage.addEventListener('lostpointercapture',()=>{stroke=null},true)
  stage.addEventListener('pointercancel',()=>{stroke=null},true)
  return {clear,press,refresh,paint,tracing:()=>routing}
}
