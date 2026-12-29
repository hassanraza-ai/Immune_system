import { T, renderer, lights, dispose } from './graphics.js'
import { places, paths, along, distance, closest, orderPoint, worldPoint, margin } from './geography.js'
import { navigation } from './navigation.js'
import { country } from './country.js'
import { cartography } from './cartography.js'
import { population, lensPoint } from './population.js'
import { anatomyWorld } from './anatomical-world.js'
import { sectionPoint } from './histology.js'
import { initialDepth,validDepth,layersPanel } from './depth.js'
import { coverage } from './intel.js'

export function createWorld(stage,prefs,api){
  const scene=new T.Scene()
  scene.background=new T.Color(0x041623)
  stage.dataset.scene=scene.uuid
  const atlas=anatomyWorld(scene)
  const nav=navigation(stage,prefs,{...api,indexMesh:()=>atlas.index,tap(q){
    if(atlas.index?!atlas.index.contains(...q):margin(...q)<-1)return
    const i=closest(q)
    if(distance(q,places[i])<Math.min(11,1.3+nav.N.d*.035))api.choose(i)
    else nav.fly(q,Math.min(nav.pose().d,82*nav.scale()))
  }})
  const map=cartography(stage,nav,{seek(q,i){
    if(api.trace(i))return
    api.manual()
    api.select(i)
    nav.fly(q,Math.min(nav.pose().d,36*nav.scale()))
  }})
  lights(scene)
  const terrain=country(scene),actors=population(scene)
  let layer=0,current=4,lastFrame='',version=0
  if(!validDepth(prefs.bodyDepth))prefs.bodyDepth=initialDepth()
  const depth=prefs.bodyDepth
  const panel=layersPanel(stage,depth,()=>{
    version++
    if(layer!==0)api.territory()
    const zoom=nav.scale()
    // Some systems span whole limbs. Ease out far enough to see them.
    if(depth.amounts.filter(Boolean).length===1 && nav.N.d<115 &&
      (depth.amounts[1]||depth.amounts[2]||depth.amounts[6])){
      nav.fly(nav.view(),118*Math.sqrt(zoom))
    }
  },()=>{
    api.manual()
    api.territory()
    nav.fly(sectionPoint(api.index()),Math.min(18,8.8*nav.scale()))
  })
  function update(elapsed,delta,s,index,vessel,following,lens){
    current=index
    const t=prefs.motion?elapsed:0
    const r=s.regions[index]
    const point=following?orderPoint(following,s.time+s.fraction):lensPoint(index,r,lens,t)
    const site=nav.update(point,following?(vessel?14:8)*nav.scale():3.5*Math.sqrt(nav.scale()))
    const p=nav.view(),d=nav.N.d
    if(!point && !nav.moving())api.locate(site,d/nav.scale(),distance(p,places[site]))
    // Paused terrain has no changing textures. Keep DOM commands responsive
    // while avoiding redraws of identical geometry on low-power devices.
    const frame=[atlas.status,version,stage.dataset.center,prefs.tier,innerWidth,innerHeight,renderer.getPixelRatio(),layer,index,lens,
      s.time,s.fraction,t,s.energy,s.marrow,s.orders.length,s.directive?.site,s.directive?.mode,
      s.regions.map(r=>[r.boost,r.relief]).join('/'),following?.id,document.querySelector('#mini').clientWidth].join('|')
    if(frame===lastFrame && !delta)return
    lastFrame=frame
    const watch=places.map((_,i)=>coverage(s,i))
    const strata=atlas.update(p,d,nav.scale(),t,layer,depth,watch,s)
    stage.dataset.anatomy=atlas.status
    stage.dataset.detail=strata.blend>.5?'regional':'local'
    panel.status(strata.blend<.5,atlas.status,index)
    terrain(p,d,t,s,layer,watch,strata)
    actors.update(p,d,t,s,index,lens,nav.scale())
    map.update(s,site,index,layer,watch,point,atlas.outline,strata)
    renderer.render(scene,nav.camera)
  }
  return {
    country:true,update,pose:nav.pose,restore:nav.restore,siteAt:map.siteAt,
    zoom(f){nav.zoom(f)},
    fly:nav.goTo,
    focus(level=1,i=api.index()){nav.goTo(i,Math.max(8,32/level))},
    flow(i){nav.fly(along(paths[i],.88),12*nav.scale())},
    layer(n){layer=n},
    screen(o){const p=actors.positions.get(o);return p?nav.project(...p):null},
    project:q=>nav.project(worldPoint(current,q)),
    ground:q=>nav.local(current,...q),
    dispose(){
      atlas.dispose()
      panel.dispose()
      map.dispose()
      nav.dispose()
      dispose(scene)
      delete stage.dataset.scene
      delete stage.dataset.center
      delete stage.dataset.site
      stage.replaceChildren()
    }
  }
}
