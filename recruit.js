// Pointer capture keeps a drag alive as it crosses the map and its labels.
export function recruit(dock,dispatch,notify){
  const ghost=document.querySelector('#dragCell')
  let drag=null
  function find(e){
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-act^="area:"]')
    if(target)return Number(target.dataset.act.split(':')[1])
    let best=-1,dist=39
    for(const point of document.querySelectorAll('.routes g[data-act]')){
      if(!point.getClientRects().length)continue
      const box=point.firstElementChild.getBoundingClientRect()
      const d=Math.hypot(e.clientX-box.x-box.width/2,e.clientY-box.y-box.height/2)
      if(d<dist){dist=d;best=Number(point.dataset.act.split(':')[1])}
    }
    return best
  }
  function clear(){
    drag=null
    ghost.hidden=true
    document.querySelector('.pin.dropping')?.classList.remove('dropping')
  }
  dock.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-unit]')
    if(!b || !e.isPrimary || e.button!==0)return
    drag={type:+b.dataset.unit,id:e.pointerId,x:e.clientX,y:e.clientY}
    b.setPointerCapture(e.pointerId)
    ghost.textContent=b.getAttribute('aria-label')
  })
  dock.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return
    drag.moved=true
    ghost.hidden=false
    ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'
    const i=find(e)
    document.querySelectorAll('.pin').forEach((p,j)=>p.classList.toggle('dropping',i===j))
  })
  dock.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    const {type,moved}=drag
    clear()
    if(!moved)return
    const i=find(e)
    if(i<0||i>8)notify('Drop on a tissue or its label')
    else dispatch(type,i)
  })
  for(const event of ['pointercancel','lostpointercapture'])dock.addEventListener(event,clear)
  dock.addEventListener('click',e=>{
    const b=e.target.closest('[data-unit]')
    if(!b)return
    if(!e.detail)dispatch(+b.dataset.unit)
    else if(Math.hypot(e.clientX-b.getBoundingClientRect().left-b.offsetWidth/2,e.clientY-b.getBoundingClientRect().top-b.offsetHeight/2)<b.offsetWidth*.7)
      notify('Drag onto a region or use its Respond panel')
  })
}
