// This local display state never enters a save, a replay or the simulation.
export const strata=[
  ['skin','Barrier','#f3bf95'],['muscle','Muscle','#e67873'],
  ['bones','Skeleton','#e8e2ce'],['organs','Organs','#f698b4'],
  ['blood','Blood vessels','#ff645b'],['lymph','Lymphatics','#6ce7bb'],
  ['nerves','Nerves','#ffd366']
]
export const defaults=[44,14,36,100,92,86,0]
export const initialDepth=()=>({amounts:[...defaults],peel:30})
export function validDepth(p){
  return Array.isArray(p?.amounts) && p.amounts.length===strata.length &&
    [...p.amounts,p.peel].every(v=>Number.isFinite(v)&&v>=0&&v<=100)
}
export const toWorld=([x,y,z])=>[x*224,5.9+z*39,176-y*208]
export function emphasis(depth,layer){
  const values=depth.amounts.map(n=>n/100)
  const highlight=({1:4,2:5,7:2,8:4,9:4,10:3,15:6,16:1})[layer]
  if(highlight!=null){
    for(let i=0;i<values.length;i++)values[i]*=i===0?.65:.22
    if(depth.amounts[highlight]>0 || highlight===6)values[highlight]=1
  }
  return values
}
export function layersPanel(stage,depth,change,inspect){
  const panel=document.createElement('section')
  panel.id='depth'
  panel.setAttribute('aria-label','Anatomical layers')
  panel.innerHTML=`<button id="layersToggle" aria-expanded="false" aria-controls="layerStack"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 7 12 2 22 7 12 12Z M2 12 12 17 22 12 M2 17 12 22 22 17"/></svg>Layers</button>
    <div id="layerStack" hidden>
      <div class="depthTitle">Tissue depth <button id="depthReset">Reset</button></div>
      <label for="peel">Peel back <output id="peelValue"></output></label>
      <input id="peel" type="range" min="0" max="100" step="1">
      <div class="depthEnds"><span>Surface</span><span>Interior</span></div>
      ${strata.map(([key,name,color],i)=>`<div class="depthRow" style="--dye:${color}">
        <button data-hide="${i}" aria-label="Toggle ${name}"><i></i>${name}</button>
        <input type="range" aria-label="${name} opacity" data-alpha="${i}" min="0" max="100" step="1">
        <button class="solo" data-solo="${i}" aria-label="Isolate ${name}">Solo</button>
      </div>`).join('')}
      <button id="inspectSection">Inspect tissue section</button>
      <p id="depthHint"></p>
    </div>`
  stage.parentNode.append(panel)
  const toggle=panel.querySelector('#layersToggle'),stack=panel.querySelector('#layerStack')
  const peel=panel.querySelector('#peel'),hint=panel.querySelector('#depthHint')
  const rows=[...panel.querySelectorAll('.depthRow')]
  function show(open){
    toggle.setAttribute('aria-expanded',String(open))
    stack.hidden=!open
  }
  function refresh(){
    peel.value=depth.peel
    panel.querySelector('output').textContent=depth.peel+'%'
    rows.forEach((row,i)=>{
      const n=depth.amounts[i]
      row.querySelector('input').value=n
      row.querySelector('[data-hide]').setAttribute('aria-pressed',String(n>0))
      row.querySelector('[data-solo]').setAttribute('aria-pressed',String(n>0&&depth.amounts.filter(Boolean).length===1))
    })
  }
  refresh()
  let restore=null
  function apply(){refresh();change()}
  panel.addEventListener('input',e=>{
    if(e.target===peel)depth.peel=+peel.value
    else if(e.target.hasAttribute('data-alpha'))depth.amounts[+e.target.dataset.alpha]=+e.target.value
    apply()
  })
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.id==='inspectSection'){
      if(!depth.amounts[0] || depth.peel>80){
        Object.assign(depth,initialDepth());restore=null;apply()
      }
      show(false);inspect();return
    }
    if(b===toggle){show(stack.hidden);return}
    if(b.id==='depthReset'){Object.assign(depth,initialDepth());restore=null}
    if(b.hasAttribute('data-hide')){
      const i=+b.dataset.hide
      depth.amounts[i]=depth.amounts[i]?0:100
    }
    if(b.hasAttribute('data-solo')){
      const i=+b.dataset.solo
      if(b.getAttribute('aria-pressed')==='true'){
        depth.amounts=restore||[...defaults];restore=null
      }else{
        if(!restore)restore=[...depth.amounts]
        depth.amounts=strata.map((_,j)=>i===j?100:0)
      }
    }
    apply()
  })
  const ctl=new AbortController()
  document.addEventListener('pointerdown',e=>{
    if(!stack.hidden && !panel.contains(e.target))show(false)
  },{capture:true,signal:ctl.signal})
  document.addEventListener('keydown',e=>{
    if(e.code==='Escape'&&!stack.hidden&&!document.querySelector('dialog[open]')){
      show(false);e.stopImmediatePropagation();toggle.focus()
    }
  },{capture:true,signal:ctl.signal})
  return {
    status(local,state,region){
      panel.querySelector('#inspectSection').hidden=region>=9
      const text=state==='fallback'?'Anatomy unavailable. Showing the tissue map.':
        state==='loading'?'Loading anatomical structures…':
        local?'Peel the lining to expose vessels. Zoom out to see the whole organ.':'Peel across the body to expose underlying structures.'
      if(hint.textContent!==text)hint.textContent=text
    },
    dispose(){ctl.abort();panel.remove()}
  }
}
