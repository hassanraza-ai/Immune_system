import { pattern } from './skirmish.js'
import { cells } from './data.js'
import { tactics, fatigue } from './commanders.js'

// Only presentation and in-progress strokes live here. Accepted paths enter
// the authoritative minute simulation through the regular input recorder.
export function controls(stage, api) {
  const panel=document.querySelector('#battle')
  const ink=document.querySelector('#ink')
  const plot=document.querySelector('#plot')
  const selected=new Set()
  let boxing=false,drawing=false, routing=false, stroke=null, panelKey='', home=-1
  const ready=()=>api.sim().orders.filter(o=>o.to===api.site() && o.arrive<=api.sim().time)
  function clear(){
    selected.clear()
    boxing=drawing=routing=false
    stroke=null
    ink.innerHTML=''
    plot.hidden=true
  }
  function send(kind,points) {
    const error=api.order({kind,ids:[...selected],points})
    if(!error && kind==='withdraw')selected.clear()
    drawing=false
  }
  function press(kind,value){
    const groups=ready()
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
    if(kind==='move'){drawing=!drawing;boxing=false}
    if(kind==='order')send(value)
  }
  const button=(action,label,on=false)=>'<button data-act="'+action+'" aria-pressed="'+on+'">'+label+'</button>'
  function refresh(visible){
    if(home!==api.site()) { selected.clear();drawing=false;home=api.site() }
    panel.hidden=!visible
    if(!visible && !routing) {ink.innerHTML='';stroke=null;drawing=false;return}
    if(routing) return
    const groups=ready()
    for(const id of selected)if(!groups.some(o=>o.id===id))selected.delete(id)
    if(!selected.size)drawing=false
    const s=api.sim()
    const chips=groups.map(o=>button('pick:'+o.id,cells[o.type].name+' #'+o.id,selected.has(o.id)))
    const group=groups.find(o=>selected.has(o.id))
    const status=boxing?'Drag a box around your cells':drawing?'Drag a path on tissue or tap a position':group?
      selected.size+' selected · '+(tactics[group.tactic]||'Patrol')+(group.contact>=0 && s.regions[home].key?' · Contact':'')+' · '+Math.round(Math.max(...groups.filter(o=>selected.has(o.id)).map(o=>fatigue(o,s.time))))+'% fatigue':
      groups.length?'Select a cell or drag it into position':'Call a patrol or send reinforcements'
    const html='<div class="battleTitle">'+pattern(s.regions[home])+' · '+status+'</div><div class="battleRow">'+
      (groups.length?chips.join('')+button('box','Select',boxing)+button('all','All'):'')+
      button('panel','Deploy')+button('order:rally',s.regions[home].rally>s.time?'Signal active':'Rally · 9 ⚡')+'</div>'+
      (group?'<div class="battleRow">'+button('move',drawing?'Cancel path':'Move',drawing)+
        button('order:hunt','Pursue')+button('order:line','Line')+button('order:hold','Hold')+button('order:surround','Surround')+button('order:guard','Shield')+
        button('order:auto','Patrol')+button('order:withdraw','Withdraw')+button('clear','×')+'</div>':'')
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
        html+='<ellipse class="front '+(f.pressure>.1?'engaged':'free')+'" cx="'+x+'" cy="'+(y+radius*.3)+'" rx="'+radius+'" ry="'+radius*.49+'"/>'
      }
      for(const o of ready()) {
        const pos=w.screen(o)
        if(!pos)continue
        if(selected.has(o.id)) {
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
      html+=boxing?line([[x,y],[u,y],[u,v],[x,v],[x,y]]):line(stroke.screen)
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
    let closest=-1,distance=41
    for(const g of stage.querySelectorAll('.routes g[data-act]')){
      if(!g.getClientRects().length)continue
      const rect=g.firstElementChild.getBoundingClientRect()
      const d=Math.hypot(e.clientX-rect.x-rect.width/2,e.clientY-rect.y-rect.height/2)
      if(d<distance){closest=Number(g.dataset.act.split(':')[1]);distance=d}
    }
    return closest
  }
  function down(e){
    if(stroke || !e.isPrimary || e.button!==0)return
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
    const {unit,screen}=stroke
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
    }else if(unit && screen.length===1)press('pick',unit)
    else{
      if(unit && !selected.has(unit)){selected.clear();selected.add(unit)}
      const points=screen.map(p=>api.world()?.ground?.(p)).filter(Boolean)
      if(!points.length)api.notify('Choose a point inside the tissue')
      else send('move',points)
    }
    api.refresh()
  },true)
  stage.addEventListener('lostpointercapture',()=>{stroke=null},true)
  stage.addEventListener('pointercancel',()=>{stroke=null},true)
  return {clear,press,refresh,paint,tracing:()=>routing}
}
