import { briefing,watchChip } from './watch-panel.js'
import { startWatch,abilities } from './watch.js'
import { pressureHint } from './pressure.js'
import { runClock, quiet } from './pace.js'
import { recruit } from './recruit.js'
import { highlight, allowFocus, arrivalShot, spatialCue } from './director.js'
import { storyReport, caption } from './story.js'
import { observed, known } from './scouting.js'
import { defenseHistory } from './encounters.js'
import { controls } from './battle.js'
import { gauges, situation, forces, stanceCards, routeCard, crossing } from './field.js'
import { stances, tactics, detail } from './commanders.js'
import { validLens, lensOptions } from './lenses.js'
import { previewHTML, observeUntil } from './planning.js'
import { age, lifestyles, restoreLife, lifeReport } from './lifestyle.js'
import { command, startRecording, progress, decisionHTML, decisionFrame } from './chronicle.js'
import { localPolicy, immuneReadout, strategies } from './network.js'
import { weather } from './climate.js'
import { assignGroups, trip, journeyMinutes, orderWork } from './routes.js'
import { courseHint } from './courses.js'
import { production, restorePools, poolCosts } from './reserves.js'
import { recordHistory, historyHTML, exportHistory } from './history.js'
import { replayHTML, updateReplay } from './replay.js'
import { symptoms } from './care.js'
import { restoreSupplies, explanations, recruitment, supply } from './physiology.js'
import { T, V, init, renderer, resize, model, lights, dispose } from './graphics.js'
import { sites, cells, germs, pad } from './data.js'
import { createWorld } from './body-world.js'
import { concealed } from './intel.js'
import { observe } from './life.js'
import {
  create,
  day,
  label,
  levels,
  areas,
  priorities,
  activity,
  condition,
  costs,
  unavailable,
} from './simulation.js'
import { sound, setSound, ambience, mix, acoustics } from './audio.js'
import { icon } from './icons.js'

const $ = (s) => document.querySelector(s),
  ui = $('#ui'),
  dialog = $('#dialog'),
  canvas = $('#world'),
  dust = $('#dust')
let prefs = {
  profile: 0,
  sound: true,
  effects: 70,
  bodyVolume: 70,
  outdoor: 70,
  score: 0,
  cinematic: true,
  quickDays: false,
  minimumAlert: 0,
  contrast: false,
  alerts: true,
  advanced: false,
  quality: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
}
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('immune-v1')))
} catch {}
const tiers=['Economy','Balanced','High','Ultra']
if(!Number.isInteger(prefs.tier)||!tiers[prefs.tier])prefs.tier=prefs.quality?2:1
if (!Number.isInteger(prefs.profile) || !lifestyles[prefs.profile]) prefs.profile = 0
function save() {
  try {
    localStorage.setItem('immune-v1', JSON.stringify(prefs))
  } catch {}
}
mix(prefs)
setSound(prefs.sound)
let saveWarning = false
let mode,
  world,
  noticeTimer,
  guideIndex = 0,
  modalBack,
  sim,
  index = 0,
  tab = 'map',
  speed = 1,
  paused = false,
  following = null,
  elapsed = 0,
  lastPaint = -1,
  lastSave = 0,
  layer = 0,
  lapse = null,
  lens = 'field',
  lensKey = null,
  tour = null,
  returnPose = null,
  bookmark = null,
  battle,
  transferId = 0
const keySave = 'immune-continuous-v3'
const slot = profile => profile === 0 ? keySave : keySave + '-' + profile
function load(profile = prefs.profile) {
  try {
    const data = JSON.parse(localStorage.getItem(slot(profile)))
    if (data?.version === 3 && data.regions.length === areas.length) {
      data.profile = profile
      return assignGroups(restorePools(restoreSupplies(restoreLife(data, profile))))
    }
  } catch {}
  return null
}
function persist() {
  if (sim)
    try {
      localStorage.setItem(slot(sim.profile), JSON.stringify(sim))
      saveWarning = false
    } catch {
      if (!saveWarning) toast('Storage unavailable. Progress will stay in this tab only.')
      saveWarning = true
    }
}
function toast(msg) {
  const o = $('#notice')
  o.textContent = msg
  o.classList.add('show')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => o.classList.remove('show'), 2600)
}
const btn = (act, i, label, cls = '') =>
  '<button data-act="' +
  act +
  '" class="' +
  cls +
  '">' +
  (i ? icon(i) : '') +
  '<span>' +
  label +
  '</span></button>'
const small = (act, i, title) =>
  '<button class="small" data-act="' +
  act +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(i) +
  '</button>'
const settings = () =>
  '<div class="actions">' +
  small('audio', prefs.sound ? 'sound' : 'mute', prefs.sound ? 'Mute sound' : 'Enable sound') +
  small('settings', 'settings', 'Settings') +
  '</div>'
function reset(target) {
  stopFocus()
  bannerUntil=0
  tour = returnPose = bookmark = null
  battle=null
  following = null
  dialog.close()
  modalBack = null
  world?.dispose()
  world = null
  paused = false
  ui.className = ''
  mode = target
  document.body.className = target
  canvas.hidden = target === 'home'
  dust.hidden = target !== 'home'
  ui.innerHTML = ''
  $('#notice').classList.remove('show')
  canvas.onpointerdown = canvas.onpointermove = canvas.onwheel = null
  if (target !== 'home') {
    try {
      init()
      resize(prefs.tier)
    } catch (err) {
      console.error(err)
      home()
      modal(
        '3D unavailable',
        '<p>This game needs WebGL 2. Enable hardware acceleration or try a recent version of Chrome, Firefox or Safari.</p>',
      )
      return false
    }
  }
  return true
}
function home() {
  persist()
  sim = null
  reset('home')
  ambience(false)
  const stored = load()
  const resume = !!stored
  ui.innerHTML = `
 <header><div class="identity"><img src="./mark.svg" alt=""><div class="pulse"><svg viewBox="0 0 94 26"><path d="M0 14H24L29 9 34 15H39L44 2 51 24 56 14H65L69 10 73 14H94"/></svg><b>72 <em>BPM</em></b></div></div>${settings()}</header>
 <section class="hero"><h1>IMMUNE<br><strong>SYSTEM</strong></h1>
 <p>Command the cells. Defend the body.</p>
 <nav>
 <button class="primary" data-act="start">${icon('play')}<span>${resume ? 'Resume simulation' : 'Start simulation'}</span>${icon('next')}</button>
 ${btn('life', 'eye', 'Observe Sami')}${btn('guide', 'book', 'Field guide')}
 </nav></section>
 <button class="specimen" data-act="neutro"><i class="target"></i><div class="leader"></div><div class="tag"><b>Neutrophil</b><span>White blood cell</span></div>${icon('right')}</button>
 <footer><div class="status"><i></i> ${lifestyles[prefs.profile].name}</div><privacy-settings></privacy-settings><span>V7.0<span class="edition"> · The Endless Watch</span></span></footer>`
}
function modal(title, content, back = null) {
  modalBack = back
  dialog.innerHTML =
    '<header><h2>' + title + '</h2>' + small('close', 'close', 'Close') + '</header>' + content
  if (!dialog.open) {
    dialog.showModal()
    if(mode==='live')ambience(false)
  }
}
function close() {
  if (lapse) {
    lapse = null
    persist()
    draw()
  }
  if (modalBack) {
    const fn = modalBack
    modalBack = null
    fn()
    return
  }
  dialog.close()
}
function soundPanel() {
  const sliders=[['effects','Effects and alerts'],['bodyVolume','Heart, flow and breathing'],
    ['outdoor','Outdoor ambience'],['score','Adaptive music']]
  modal('Sound and alerts',sliders.map(([key,title])=>
    '<label class="mixer">'+title+' <output>'+prefs[key]+'%</output><input type="range" min="0" max="100" data-mix="'+key+'" value="'+prefs[key]+'"></label>').join('')+
    '<p>Incident banners and sounds start at the selected alert level. The activity log always records events.</p>'+
    '<label class="mixer">Alert threshold<select id="alertFloor">'+
    levels.map((name,n)=>'<option value="'+n+'" '+(prefs.minimumAlert===n?'selected':'')+'>'+n+' · '+name+'</option>').join('')+
    '</select></label>'+btn('settings','back','Settings'))
  dialog.scrollTop=0
}
function options() {
  const row = (k, label, yes, no) =>
    '<button class="choice" data-act="pref:' +
    k +
    '"><span>' +
    label +
    '</span><b>' +
    (prefs[k] ? yes : no) +
    '</b></button>'
  modal(
    'Settings',
    `<div class="choices">
 ${row('sound', 'Sound & ambience', 'On', 'Off')}
 ${row('advanced', 'Interface', 'Advanced', 'Standard')}
 ${row('alerts', 'Incident banners and chimes', 'On', 'Off')}
 ${row('quickDays','Speed through quiet hours','Auto','Off')}
 ${row('cinematic','Emergency and arrival slow motion','On','Off')}
 ${row('motion', 'Map motion and particles', 'On', 'Off')}
 ${row('contrast','Pattern and text cues','High contrast','Standard')}
 <label class="mixer">Graphics<select id="graphicsTier">${tiers.map((name,i)=>'<option value="'+i+'" '+(prefs.tier===i?'selected':'')+'>'+name+'</option>').join('')}</select></label>
</div>${btn('mixer','sound','Sound and alerts')}${btn('profiles','map','Lifestyles · '+lifestyles[prefs.profile].name)}
 <privacy-settings></privacy-settings><p>Your simulation is saved on this browser. Time stops while the page is hidden or a menu is open.</p>
 ${document.fullscreenEnabled ? btn('full', 'full', 'Toggle fullscreen') : ''}
 ${mode === 'live' ? btn('tour','eye','Cinematic observer')+btn('slow','play','Slow observation · ¼×') : ''}
 ${mode === 'live' ? btn('restart', 'reset', 'Start a new simulation') : ''}`,
  )
}
const catalog = [
  ...cells.map((c) => [c.key, c.name, c.role, c.desc]),
  ...Object.entries(germs).map(([k, g]) => [
    k,
    g[0],
    { v: 'Virus', b: 'Bacterium', f:'Fungus',p:'Parasite', i: 'Host tissue' }[g[1]],
    g[5],
  ]),
]
function guide(i = 0) {
  if (!reset('guide')) return
  ambience(false)
  ui.innerHTML = `<header>${btn(sim ? 'start' : 'home', 'back', sim ? 'Resume simulation' : 'Main menu', 'back')}${settings()}</header>
 <div class="workspace"><section class="directory"><div class="kicker">Cell library</div><h2>Field guide</h2><div id="catalog">${catalog.map((a, j) => `<button data-act="item:${j}"><em>${pad(j + 1)}</em>${a[1]}</button>`).join('')}</div></section>
 <section class="scan"><div id="viewer"></div><div class="tools">${small('prev', 'back', 'Previous specimen')}<span>Drag to rotate</span>${small('next', 'next', 'Next specimen')}</div></section><section id="details"></section></div>`
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(38, 1, 0.05, 55),
    host = $('#viewer')
  lights(scene)
  let obj,
    angle = 0,
    drag
  host.onpointerdown = (e) => {
    drag = [e.clientX, angle]
    host.setPointerCapture(e.pointerId)
  }
  host.onpointermove = (e) => {
    if (drag) angle = drag[1] + (e.clientX - drag[0]) * 0.015
  }
  host.onpointerup = host.onpointercancel = () => (drag = null)
  world = {
    set(k) {
      if (obj) dispose(obj)
      obj = model(k, true)
      scene.add(obj)
      angle = 0
    },
    update(t, dt) {
      const b = host.getBoundingClientRect()
      cam.aspect = innerWidth / innerHeight
      cam.position.z = (3.2 * innerHeight) / Math.max(1, Math.min(b.width, b.height)) / 0.68
      cam.setViewOffset(
        innerWidth,
        innerHeight,
        innerWidth * 0.5 - b.x - b.width * 0.5,
        innerHeight * 0.5 - b.y - b.height * 0.5,
        innerWidth,
        innerHeight,
      )
      if (!drag && prefs.motion) angle += dt * 0.24
      obj.rotation.set(-0.26, angle, 0.17)
      renderer.render(scene, cam)
    },
    dispose() {
      dispose(scene)
    },
  }
  item(i)
}
function item(i) {
  guideIndex = (i + catalog.length) % catalog.length
  const [k, name, role, desc] = catalog[guideIndex]
  world.set(k)
  document.querySelectorAll('#catalog button').forEach((b, j) => {
    b.classList.toggle('chosen', j === guideIndex)
    if (j === guideIndex) b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
  $('#details').innerHTML =
    `<div class="kicker">${pad(guideIndex + 1)} / ${pad(catalog.length)} &nbsp; · &nbsp; ${role}</div><h2>${name}</h2><p>${desc}</p><div class="stats"><div><em>${guideIndex < 4 ? 'Energy cost' : 'Encounter'}</em><b>${
      guideIndex < 4
        ? cells[guideIndex].cost
        : sites
            .filter(
              (s) =>
                s.threats.includes(k) ||
                (k === 'infected' && s.threats.some((t) => germs[t][1] === 'v')),
            )
            .map((s) => s.name)
            .join(', ')
    }</b></div></div>
 <p class="fine">Stylized models, enlarged for play. Real immune responses are coordinated by local signals, not direct brain orders.</p>${btn('science', 'book', 'Behind the biology')}`
}
function science() {
  modal(
    'Behind the biology',
    `
 <p>Skin and mucous surfaces are the first line of defense. After a breach, tissue cells and resident sentinels signal for help. White blood cells adhere to nearby vessel walls and squeeze into tissue.</p>
 <p>Dendritic cells carry antigens to lymph nodes. Activated B cells can become antibody-secreting plasma cells. Killer T cells recognize infected cells. Some B and T cells remain as memory cells.</p>
 <p>Matching defenses develop after a delay. Repeated exposures can trigger faster recognition. The game compresses time and simplifies immunity, circulation, illness and recovery. It is an educational illustration.</p>
 <a href="https://github.com/hassanraza-ai/Immune_system/blob/main/SCIENCE.md" target="_blank" rel="noopener">Read the research notes and sources ↗</a><p><a href="https://github.com/hassanraza-ai/Immune_system/blob/main/WORLD-SCIENCE.md" target="_blank" rel="noopener">Explore fever, fatigue and repair ↗</a></p>`,
  )
}
const tabs = [
  ['map', 'map', 'Overview'],
  ['tissue', 'zoom', 'Close up'],
  ['vessel', 'pulse', 'Flow'],
  ['life', 'eye', 'Sami’s life'],
]
const metrics = [
  ['body', 'Body health', '#6bf0ca'],
  ['immune', 'Immune health', '#5cc6fc'],
  ['recovery', 'Recovery', '#b39bff'],
  ['energy', 'Energy', '#ffcd68'],
]
const safe = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function duration(minutes) {
  return minutes >= 60 ? Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm' : minutes + 'm'
}
function showGuide() {
  modal(
    'Running the body',
    `<p>Drag a responder onto a tissue or its name. Its number shows energy cost. Alternatively pick a flashing region or tap Respond. Choose a group to deploy. Open Policy for body-wide standing orders. Redirect moves a group that has already arrived. Tap the three resources for body details and History.</p><p>Sami lives independently. Open Local signals to choose surveillance, repair or regulation. Prioritize a site to give it first access to automatic recruitment. Reserves shows supply costs. Browse History for graphs and saved readings. He may get hurt, encounter microbes or feel unwell. Inflammation recruits a small natural response automatically. Select a region or an event to intervene.</p>
 <p><b>Move across the body</b> · Drag or use WASD. Wheel, pinch or hold R/F to zoom. Turn with right drag or Z/E. Home shows the whole body. Tap or drag on the inset to travel. The white arrow is your heading and the outline is your view. Green dots are groups. Amber means early signals or repair. Red means infection. Dim areas have limited coverage.</p>
  <p><b>Layers</b> · Adjust each structure’s visibility, choose Solo to isolate it or drag Peel back to look underneath. Select a tissue and use Inspect tissue section to see its lining. Reset restores the standard layers.</p>
 <p><b>Unknown disturbance</b> · Tap Investigate to direct Surveillance here. It costs energy, gathers evidence three times faster and continues after identification. Switch back to Balance under Local signals when you’re done. Matching defenses have a separate preparation time.</p>
 <p><b>Tissue tactics</b> · Coral rings show uncovered pockets. Mint rings show contact. Tap a fighter, drag a box with Select or use All. Pursue follows moving targets. Line intercepts pressure across the tissue. Surround works once allies reach opposite sides. Drag a route or tap Move and a destination. Get close to threats for stronger attacks. Hold limits growth and closes wounds. Shield protects tissue. Surround uses two or more groups and builds fatigue. Orders cost 2 energy per group. Withdraw ends duty. Rally costs 9 energy and 5 recovery for 80 minutes of chemical attraction.</p>
 <p><b>Close up</b> centers on the selected site. <b>Flow</b> flies to a vessel. Follow a group from Redirect to ride with it. <b>Sami’s life</b> shows his routine. Tap his caption to open his diary. Switching views keeps the same clock running.</p>
 <p>On an idle map, an emergency may briefly zoom in and slow time. Touch or press a key to take over. You can turn off emergency focus under Settings. Raise Adaptive music under Sound and alerts to hear the pulse.</p>
 <p><b>The Living Battlefield</b> · Tap a defender for its wheel, drag it across the tissue or press All and choose Orders. Tap a coral pocket to intercept. The ? in the field bar explains costs. Life summary lists past defenses.</p>
 <p>Use neutrophils against bacteria and macrophages for cleanup. Matching antibodies and killer T cells need time to develop. Select organs such as the marrow or brain to support the whole body.</p>
 <p>1× advances three simulated minutes per second. Press Space to pause. Press 1–4 to dispatch cells or Q for a local defense. Energy returns through rest and meals. Open the resource readings to see what limits recovery. On phones, tap the temperature.</p>
 <p>This is a simplified learning model. Routes, time scales and meters are illustrative.</p>
 ${btn('science', 'book', 'Behind the biology')}${btn('guide', 'zoom', 'Browse the field guide')}<p><a href="https://github.com/hassanraza-ai/Immune_system/blob/main/THIRD_PARTY.md" target="_blank" rel="noopener">Model credits and licenses ↗</a></p>`,
  )
}
let lastWatch=0,showResultUntil=0
function live(view = 'map', fresh = false) {
  if (!reset('live')) return
  sim = (!fresh && load()) || create(undefined, true, prefs.profile)
  recordHistory(sim)
  startWatch(sim)
  lastWatch=sim.watch.recent[0]?.id||0
  showResultUntil=0
  startRecording(sim)
  index = 4
  speed = 1
  paused = false
  elapsed = lastInput = 0
  lastPaint = -1
  layer = 0
  persist()
  ui.innerHTML = `<div id="shell">
 <div class="topbar"><button data-act="home" class="wordmark" title="Main menu" aria-label="Main menu"><img src="mark.svg" alt=""><span>IMMUNE <b>SYSTEM</b></span></button>
 <div class="switch">${tabs.map(([id, ico, name]) => btn('view:' + id, ico, name)).join('')}</div>
 <div class="actions">${small('help', 'book', 'How to play')}${small('settings', 'settings', 'Settings')}</div></div>
 <div class="timeline"><button id="summary" data-act="summary"></button><div id="clock"></div>
 <div id="times">${small('pause', 'pause', 'Pause simulation')}${[1, 5, 20].map((n) => btn('rate:' + n, null, n + '×')).join('')}</div></div>
 <button data-act="endTour" id="endTour" hidden>Exit observer</button>
 <aside id="moment" role="status" hidden></aside>
 <button id="humanStory" data-act="diary"></button>
 <section id="fieldHud" aria-label="Command">
  <button id="gauges" data-act="summary" aria-label="Body status and history"></button>
  <button id="mission" data-act="watch" title="Open mission briefing"></button>
  <button id="situation" data-act="respond"></button>
  <button id="posture" data-act="policies"></button>
  <button id="troops" data-act="forces"></button>
 </section>
 <section id="draft" aria-label="Drag reinforcements"><b>Drag to tissue</b>${cells.map((c,i)=>'<button data-unit="'+i+'" title="Drag '+c.name+' onto a tissue · Enter sends to selection" aria-label="'+c.name+'" style="--tone:#'+c.color.toString(16)+'"><i></i><span>'+['Neu','Mac','Ab','T'][i]+'</span><small></small></button>').join('')}</section>
 <div id="dragCell" hidden></div>
 <svg id="ink" aria-hidden="true"></svg>
 <section id="battle" hidden aria-label="Cell commands"></section>
 <button id="plot" data-act="cancelTrace" hidden>Drag to another tissue or tap its name · Cancel ×</button>
 <div id="stage"></div>
 <div id="where"></div>
 <div id="navigator" role="region" aria-label="Body minimap">
  <button data-act="minimize" aria-label="Toggle minimap" aria-expanded="true"><span id="miniLabel">Body • N ↑</span></button>
  <canvas width="356" height="740" id="mini" aria-label="Drag to travel across the body"></canvas>
  <small>▲ You · ● Group</small>
 </div><div id="mapTools"></div><div id="wait"></div>
 <aside id="monitor"><section><div class="overline">Host monitor ${icon('pulse')}</div>
 <div id="person"></div>
 ${metrics.map(([k, name, c]) => `<div class="meter" style="--tone:${c}"><div>${name}<strong id="${k}"></strong></div><div class="track"><i id="bar-${k}"></i></div></div>`).join('')}
 <button id="supplies" data-act="supplies" aria-label="Inspect body resources"></button>
 <button id="alert" data-act="area:14"></button></section>
 <section><div class="overline">Active sites <b id="nactive"></b></div><div id="watch"></div></section>
 <section class="feed"><div class="overline">Activity log <button data-act="history">History</button><button data-act="log">All</button></div><div id="recent"></div></section></aside>
 <aside id="command"><button data-act="panel" class="fold">Close orders ×</button><div id="region"></div><div id="inspect"></div>
 <button data-act="directive:1" id="scout" hidden>Investigate 3× · uses energy</button>
 <section id="dispatch"><div class="overline">Deploy response <b id="power"></b></div>
 <button id="signals" data-act="signals"></button><div id="advanced"></div><div id="allocation"><button data-act="priority" id="priority"></button><button data-act="reserves">Reserves</button></div><div id="units">${cells.map((cell, i) => `<button data-act="send:${i}" style="--cell:#${cell.color.toString(16)}"><i></i><span>${cell.name}<small></small></span><em></em></button>`).join('')}</div></section>
 <section class="local"><button data-act="send:4" id="support">${icon('shield')}<span></span><em></em></button><p id="hint"></p><button id="plan" data-act="plan">Preview an order</button></section></aside>
 <button id="mobilePanel" data-act="panel"></button>
 </div>`
  ambience(true)
  ui.classList.toggle('contrast',prefs.contrast)
  ui.classList.toggle('advanced',prefs.advanced)
  recruit($('#draft'),(type,to=index)=>{
    const error=command(sim,'send',to,type)
    if(error){toast(error);return}
    if(to!==index){manual();index=to;world.fly(to,30)}
    persist()
    sound('deploy')
    toast(cells[type].name+' → '+areas[to].name+' · '+(sim.orders.at(-1).arrive-sim.time)+' min')
    draw()
  },toast,(x,y)=>world?.siteAt?.(x,y)??-1)
  battle=controls($('#stage'),{
    sim:()=>sim, site:()=>index, world:()=>world, go:action, notify:toast, refresh:draw,
    order(p){
      const error=command(sim,'tactic',index,p)
      if(!error){persist();sound(p.kind==='surge'?'surge':p.kind==='mend'?'suture':'deploy')}
      toast(error || tactics[p.kind]+' · '+areas[index].name)
      return error
    }
  })
  switchView(view)
}
function set(selector, html) {
  const el = $(selector)
  if (el && el._last !== html) {
    el.innerHTML = html
    el._last = html
  }
}
function markView(v) {
  tab = v
  $('#shell').dataset.view = v
  for (const [id] of tabs) $('[data-act="view:' + id + '"]').classList.toggle('chosen', v === id)
}
function manual(){
  following=null
  lens='field'
  bookmark=null
  if(tour)stopTour(false)
  if(tab==='vessel')markView('map')
}
function visiblePriorities(s){
  return priorities(s).filter(i=>!concealed(s,i))
}
function switchView(v,follow=null){
  stopFocus()
  battle?.clear()
  lens='field'
  following=follow
  const el=$('#stage'),wait=$('#wait'),tool=$('#mapTools')
  const inside=world?.country
  markView(v)
  const report=text=>{wait.textContent=text;wait.hidden=!text}
  report('')
  if(v==='life'){
    if(inside)returnPose=world.pose()
    world?.dispose()
    el.replaceChildren()
    tool.innerHTML=`<span id="caption"></span>${small('expand','full','Toggle wide view')}`
    report('Loading Sami…')
    world=observe(el,report,prefs)
  }else{
    if(!inside){
      world?.dispose()
      el.replaceChildren()
      tool.innerHTML=`<span id="caption"></span><button id="stopFollow" data-act="untrack" hidden>Exit</button>
        <div class="selector"><select id="overlay" aria-label="Map layer">${layers.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select>${small('legend','book','Layer legend')}</div>
        ${small('lenses','zoom','Track cells')}${small('expand','full','Toggle wide view')}
        <div class="magnify"><button data-act="zoom:0.7" aria-label="Zoom out">−</button>${small('zoom:0', 'focus', 'Whole body')}<button data-act="zoom:1.45" aria-label="Zoom in">+</button></div>`
      world=createWorld(el,prefs,{
        index:()=>index,manual,territory:()=>selectLayer(0),
        busy:()=>dialog.open||battle.tracing(),
        choose:i=>action('area:'+i),
        select(i){index=i;ui.classList.remove('open')},
        trace(i){
          if(!battle.tracing())return false
          if(i<9)action('area:'+i)
          return true
        },
        locate(i,d,range){
          if(tour || shot || battle.tracing() || ui.classList.contains('open'))return
          if(d<90 && range<14 && index!==i){index=i;bookmark=null}
          if(tab==='vessel')return
          const next=d<=22 && range<10 && i===index && i<9?'tissue':'map'
          if(tab!==next)markView(next)
        }
      })
      selectLayer(layer)
      if(returnPose)world.restore(returnPose,true)
    }
    if(!follow){
      if(v==='tissue')world.fly(index,15)
      else if(v==='vessel')world.flow(index)
      else if(inside)world.zoom(0)
    }
  }
  draw()
}
const layers = [
  ['Territory','Drag to travel. Wheel or pinch to zoom. Yellow means exposure or healing, orange means a breach and red means infection.'],
  ['Blood flow','Lights trace circulation. Bright routes show groups traveling toward a region.'],
  ['Lymph','Green marks the lymph corridor. Watch percentages estimate local coverage from sentinels, memory, lymph activity, patrols and surveillance.'],
  ['Illness','Numbers estimate pathogen load. A question mark shows incomplete evidence.'],
  ['Inflammation','Percentages show local inflammatory activity. It can persist during recovery.'],
  ['Damage','Percentages show remaining damage. A recovering site may still need repair.'],
  ['Defenses','The first count shows groups on site. The second shows groups in transit.'],
  ['Skeleton','The skeleton shows where bones support the body. The marrow marker shows the reserve available for recruitment.'],
  ['Arteries','Outgoing vessels are highlighted. Moving lights are illustrative group paths.'],
  ['Veins','Return vessels are highlighted. Group paths are schematic and share a central heart waypoint.'],
  ['Organs','Hides blood vessels so you can see organ terrain.'],
  ['Oxygen','Whole-body oxygen delivery at the lungs, from 0 to 100. An exclamation mark means below 45.'],
  ['Nutrients','Whole-body nutrient reserve at the intestine, from 0 to 100. An exclamation mark means below 45.'],
  ['Temperature','Core temperature at the brain in °C. An exclamation mark indicates fever from 38 °C.'],
  ['Hydration','Whole-body water reserve at the heart, from 0 to 100. An exclamation mark means below 45.'],
  ['Nerves','Gold lines trace selected nerve pathways from the spinal cord into the limbs. Branches are schematic.'],
  ['Muscles','Red bundles show the position of major muscle groups along the limbs.']
]
function selectLayer(n) {
  layer = n
  world.layer(n)
  $('#overlay').value = String(n)
  $('#overlay').title = layers[n][1]
}
document.addEventListener('change', e => {
  if(e.target.id==='graphicsTier'){
    prefs.tier=Number(e.target.value)
    prefs.quality=prefs.tier>=2
    if(renderer)resize(prefs.tier)
    save()
  }
  if(e.target.id === 'overlay' && world?.country) selectLayer(Number(e.target.value))
})
dialog.addEventListener('input', e => {
  if (e.target.id==='alertFloor') {
    prefs.minimumAlert=Number(e.target.value)
    save()
  }
  const channel=e.target.dataset.mix
  if (channel) {
    prefs[channel]=e.target.valueAsNumber
    e.target.parentElement.querySelector('output').textContent=prefs[channel]+'%'
    mix(prefs)
    save()
  }
  if(e.target.id === 'decisionTime') {
    const time = e.target.valueAsNumber
    e.target.setAttribute('aria-valuetext','Day '+(Math.floor(time/1440)+1)+' '+label(time))
    $('#decisionFrame').innerHTML = decisionFrame(sim, time)
  }
  if(e.target.id === 'historyScrub') updateReplay(sim, e.target)
})
function lines(list) {
  return list.filter(o=>o.kind!=='incident'||o.at<0||!concealed(sim,o.at))
    .map(
      (o) =>
        `<button class="event ${o.kind}" data-act="${o.at >= 0 ? 'area:' + o.at : 'view:life'}"><time>${label(o.time)}</time><span>${safe(o.text)}</span></button>`,
    )
    .join('')
}
const unitNotes = [
  'Engulf bacteria',
  'Clear debris and bacteria',
  'Bind free particles',
  'Remove infected cells',
]
function resourceReport() {
  return (
    '<div class="resources">' +
    explanations(sim)
      .map(([k, name, why]) => `<div><b>${name} · ${Math.floor(sim[k])}/100</b><br>${why}</div>`)
      .join('') +
    `<p>Energy regeneration and tissue repair run at ${Math.round(supply(sim) * 100)}% of their current potential. The lowest available supply of oxygen, water or nutrients limits both.</p>
<p>Neutrophils use ${recruitment[0]} marrow points and macrophage reinforcements use ${recruitment[1]}. Natural recruitment uses 2. These scores are game units.</p>${btn('area:12', 'shield', 'Inspect marrow')}</div>`
  )
}
function productionPanel() {
  const rates=production(sim)
  const onSite = sim.orders.filter(o=>o.arrive<=sim.time).length
  const jobs=sim.queue.map(({type,goal},i)=>'<li>'+cells[type].name+' to '+goal.toFixed(1)+
    (i===0?' · '+Math.ceil(Math.max(0,goal-sim.pools[type])/Math.max(.0001,rates[type]))+' min at current rate':' · waiting')+'</li>')
  const cards=cells.map((c,i)=>'<button class="groupCard" data-act="queue:'+i+'"><b>'+c.name+' · '+
    sim.pools[i].toFixed(1)+' / 100</b><span>+'+(rates[i]*60).toFixed(2)+' per hour · Queue up to '+poolCosts[i]+'</span></button>')
  return '<p>'+onSite+' groups on site use '+(onSite*.008*60).toFixed(2)+' energy per hour. Current production uses '+
    (rates.reduce((sum,x)=>sum+x,0)*.03*60).toFixed(2)+' nutrients per hour.</p>'+
    (jobs.length?'<ol>'+jobs.join('')+'</ol>'+btn('queue:-1','reset','Clear queue'):'<p>All four reserves refill automatically.</p>')+
    (prefs.advanced ? '<p>Queue up to four targets. The first borrows up to 45% of each other active line until its target is reached. Deployments can delay completion.</p>'+cards.join('') :
      '<p>Use the Advanced interface in Settings to prioritize production.</p>')
}
function localSignals() {
  const site = sim.regions[index]
  const rows = immuneReadout(sim, index)
  const tactic = sim.directive?.site === index ? sim.directive.mode : 0
  const graph = rows.map(([name,value]) =>
    '<div class="signalRow"><span>'+name+'</span><meter min="0" max="100" value="'+value+'"></meter><b>'+value+'</b></div>'
  ).join('')
  const choices = strategies.map(([name,desc],i) =>
    '<button class="groupCard" aria-pressed="'+(i===tactic)+'" data-act="directive:'+i+'"><b>'+name+
    (i===tactic?' · selected':'')+'</b><span>'+desc+'</span></button>'
  ).join('')
  const assigned = sim.directive && areas[sim.directive.site]
  modal(areas[index].name+' signals',
    (graph || '<p>Quiet tissue. Resident cells are on watch.</p>')+
    '<p>Activity scores run from 0 to 100. One site can have extra support at a time. Balance clears that assignment.'+
    (assigned?' Current site · '+assigned.name+'.':'')+'</p>'+choices)
  dialog.scrollTop=0
}
function draw() {
  const s = sim
  const masked=concealed(s,index)
  const r = masked?{...s.regions[index],key:null,latent:0,load:0}:s.regions[index],
    a = areas[index],
    list = visiblePriorities(s)
  set('#gauges',gauges(s))
  $('#mission').classList.toggle('folded',!!prefs.watchFold)
  const result=s.watch.recent[0]
  if(result&&result.id!==lastWatch){
    lastWatch=result.id
    showResultUntil=performance.now()+3400
    if(result.outcome==='won'&&!lapse)sound('heal')
  }
  set('#mission',watchChip(s,prefs.watchFold,performance.now()<showResultUntil))
  if(world?.country)document.querySelectorAll('#draft button').forEach((b,i)=>{
    b.querySelector('small').textContent='−'+costs(s,i)
    b.classList.toggle('short',s.energy<costs(s,i)||s.marrow<recruitment[i]||s.pools[i]<poolCosts[i])
  })
  set('#situation',situation(s,list))
  set('#posture',icon('shield')+stances[s.stance||0][0]+' · Policy')
  set('#troops',icon('pulse')+s.orders.length+(s.orders.length===1?' group':' groups')+' · Redirect')
  $('#shell').dataset.alert=s.alert
  battle?.refresh(tab==='tissue'&&!following&&lens==='field'&&!tour&&!ui.classList.contains('open')&&!ui.classList.contains('wide'))
  const hot = r.load && !r.latent,
    illness = condition(r)
  const mood = s.alert >= 3 ? 'hot' : s.alert ? 'warn' : ''
  const onDuty = s.orders.filter((o) => o.to === index)
  acoustics(tab,areas[shot?.at ?? index].point[0],s,shot?.at??index,world?.pose?.().d)
  const sky = weather(s)
  if(tab==='life')set('#humanStory','<b>Sami, '+age(s)+' · '+activity[s.routine]+' ↗</b><span>'+safe(caption(s))+'</span>')
  const current = [activity[s.routine], ...symptoms(s)].join(' · ')
  set('#person', `<div><b>Sami</b><strong>${s.temp.toFixed(1)}°C</strong></div><span>${current}</span><small class="weather">${sky.season} · ${sky.sky}${sky.pollen?" · Pollen":""}</small>`)
  for (const [k] of metrics) {
    set('#' + k, Math.floor(s[k]) + '%')
    $('#bar-' + k).style.width = s[k] + '%'
  }
  set(
    '#supplies',
    explanations(s)
      .map(
        ([k, name]) =>
          `<span>${name}<b class="${s[k] < 45 ? 'low' : ''}">${Math.floor(s[k])}</b></span>`,
      )
      .join(''),
  )
  set('#alert', `<i class="${mood}"></i>${levels[s.alert]} <span>Alert ${s.alert}</span>`)
  set('#summary', `<i class="${mood}"></i><span>${s.temp.toFixed(1)}°C · ${list.length} active</span>`)
  set('#clock', `<span>${prefs.quickDays && quiet(s) && speed===1 && !paused && !tour && tab==='map' && !ui.classList.contains('open')?'Auto 20×':'Day '+day(s)}</span><b>${label(s.time)}${speed===.25?' · ¼×':''}</b>`)
  const pb = $('[data-act="pause"]')
  set('[data-act="pause"]', icon(paused ? 'play' : 'pause'))
  pb.setAttribute('aria-label', (pb.title = paused ? 'Resume simulation' : 'Pause simulation'))
  document
    .querySelectorAll('#times button')
    .forEach((b, i) =>
      b.classList.toggle('chosen', i === 0 ? paused : !paused && speed === [1, 5, 20][i - 1]),
    )
  set('#nactive', String(list.length))
  set(
    '#watch',
    list.length
      ? list
          .map((i) => {
            let x = s.regions[i]
            return `<button data-act="area:${i}"><i class="${x.load && !x.latent ? 'hot' : 'warn'}"></i><b>${areas[i].name}</b><span>${condition(x)}</span></button>`
          })
          .join('')
      : '<p>All barriers stable</p>',
  )
  set('#recent', lines(s.log.slice(0, 5)))
  set(
    '#region',
    `<div class="overline">${a.organ ? 'System support' : 'Selected region'}<button data-act="regionInfo" aria-label="Region details">${icon('book')}</button></div>
 <div class="place"><b>${a.name}</b><span class="${hot ? 'hot' : illness === 'Healthy' ? '' : 'warn'}">${r.boost > s.time ? 'Boosted' : illness}</span></div>
 ${
   a.organ
     ? `<p>${a.help}</p>`
     : `<div class="agent">${!known(r) ? observed(r)+' · '+Math.floor(r.evidence*100/60)+'% scanned' : r.key ? observed(r) + (r.latent ? ' · incubation' : ' · '+({v:'virus',b:'bacteria',p:'parasite',f:'fungus'})[germs[r.key][1]]) : r.wound > 0 ? 'Broken skin or lining' : 'No confirmed threat'}</div>
 <div class="readings"><div>Load<b>${Math.ceil(r.load)}%</b></div><div>Inflamed<b>${Math.ceil(r.inflammation)}%</b></div><div>Damage<b>${Math.ceil(r.damage)}%</b></div></div>
  ${r.scar?'<div class="scar">Healed here · '+r.injuries+(r.injuries===1?' scar · ':' scars · ')+Math.round(.35*r.scar)+'% slower repair</div>':''}
 <div class="deployed">${onDuty.length ? '<button data-act="track">Follow</button>' : ''}${onDuty.filter((o) => o.arrive > s.time).length} in transit <span>·</span> ${onDuty.filter((o) => o.arrive <= s.time).length} on site</div>`
 }`,
  )
  set('#inspect', (tab === 'map' ? btn('focusRegion','zoom','Focus') : btn('view:map','map','Map')) +
    (!a.organ && tab !== 'tissue' ? btn('view:tissue','focus','Close up') : '') +
    (following ? btn('resumeTrack','eye','#'+following.id) : ''))
  $('#dispatch').hidden = a.organ
  const focus = localPolicy(s,index)
  $('#scout').hidden=a.organ||localPolicy(s,index)===1
  const assigned = s.directive?.site === index
  set('#signals', icon('pulse')+'Local signals <b>'+(assigned && !focus ? 'Low supply' : strategies[focus][0])+'</b>')
  set('#advanced', prefs.advanced ? '<div class="advancedData">' + cells.map((c,i) =>
    '<span>'+c.name+' <b>'+s.pools[i].toFixed(1)+' / −'+poolCosts[i]+'</b></span>'
  ).join('') + '</div><p>Readiness / cost · Repair '+Math.round(supply(s)*100)+'%</p>' : '')
  const priority = s.priority === index
  set('#priority', priority ? '★ First in line' : 'Prioritize site')
  $('#priority').setAttribute('aria-pressed', String(priority))
  $('#priority').title = 'Give this site first access to natural recruitment when supplies run low.'
  set('#power', 'Marrow ' + Math.floor(s.marrow) + ' &nbsp; ' + icon('signal') + Math.floor(s.energy))
  for (let i = 0; i < 5; i++) {
    const b = $('[data-act="send:' + i + '"]')
    const blocked = unavailable(s, index, i)
    b.disabled = !!blocked
    b.title = blocked || (i === 4 ? a.help : cells[i].desc)
    const cost = costs(s, i)
    if (i < 4) {
      b.style.setProperty('--ready', Math.floor(s.pools[i]) + '%')
      b.title += ' · Reserve ' + Math.floor(s.pools[i]) + '/100 · Cost ' + poolCosts[i]
    }
    if (recruitment[i]) b.title += ' · ' + recruitment[i] + ' marrow'
    const orders = onDuty.filter((o) => o.type === i)
    const travel = orders.find((o) => o.arrive > s.time)
    const info = travel
      ? (travel.auto ? 'Natural · ' : 'Arrives in ') + duration(travel.arrive - s.time)
      : orders.length
        ? orders.length === 1 && orders[0].auto
          ? 'Natural response'
          : orders.length + ' on site'
        : blocked === 'Awaiting recognition' && r.key && known(r)
          ? 'Ready in ~' + duration(Math.ceil(r.prime / ((s.regions[13].boost > s.time ? 3 : 1)*(focus===1?2:focus===2?.5:1))))
          : blocked || unitNotes[i]
    set(
      '[data-act="send:' + i + '"] em',
      i === 4 && r.boost > s.time ? duration(r.boost - s.time) : icon('signal') + cost,
    )
    if (i === 4) set('#support span', blocked === 'No open wound' || blocked?.startsWith('Barrier spent') ? blocked : a.tool)
    else
      set(
        '[data-act="send:' + i + '"] small',
        (blocked && i < 4 && orders.length ? blocked : info) +
          (!blocked ? ' · '+journeyMinutes(s,a.point,i)+'m' : '') +
          (recruitment[i] ? ' · ' + recruitment[i] + ' marrow' : ''),
      )
  }
  set(
    '#hint',
    (r.pollen>0 && !r.key ? 'Pollen is irritating the lining. Clear it with local defenses or choose Regulate in Local signals.' : '') || (!known(r) ? (focus===1?'Surveillance active. Switch back in Local signals to conserve energy.':'Local defenses are investigating. Surveillance diverts energy here.') : pressureHint(r) || courseHint(s,index)) || (a.organ
      ? r.boost > s.time
        ? 'Active throughout the body.'
        : index === 13
          ? 'Immune memories · ' +
            Object.keys(s.memory).filter((k) => s.memory[k] > s.time).length +
            ' known. Effect lasts 3h 30m.'
          : 'Effect lasts 3h 30m.'
      : r.boost > s.time
        ? 'Local defense is active.'
        : r.wound > 0
          ? 'Barrier opening · ' + Math.ceil(r.wound) + '%. ' + a.help
          : a.help),
  )
  set(
    '#mobilePanel',
    `<b>${a.name}</b><span>${illness}</span>${icon('signal')}${Math.floor(s.energy)}<strong>${ui.classList.contains('open') ? 'Close' : 'Respond'}</strong>`,
  )
  if ($('#stopFollow')) $('#stopFollow').hidden = !following && lens==='field'
  const cameraName = lens==='resident' ? 'Resident macrophage' : lens==='field' ? '' :
    lens==='binding' ? 'Binding illustration · '+germs[r.key]?.[0] : germs[r.key]?.[0]
  if($('#caption'))$('#caption').hidden=tab!=='life' && !following && !cameraName && tab!=='vessel'
  set(
    '#caption',
    following ? '#'+following.id+' · '+cells[following.type].name + ' · ' + (tab === 'vessel' ? trip(following,s.time+s.fraction).phase : a.name) :
    tab === 'life'
      ? 'Sami · ' + current
      : tab === 'tissue'
        ? a.name + ' · ' + (cameraName || illness)
        : 'Bloodstream · ' + a.name,
  )
}
function inspect(view,target){
  switchView(view,target && sim.orders.includes(target)?target:null)
  if(view==='tissue' && !following && bookmark?.index===index && validLens(sim.regions[index],bookmark.lens,bookmark.key)){
    lens=bookmark.lens
    lensKey=bookmark.key
  }
}
function nextShot() {
  const shot = tour.shot++ % 5
  tour.next = elapsed + (shot===0 ? 6 : 9)
  if (shot===0) {
    index = visiblePriorities(sim)[0] ?? tour.index
    if (areas[index].organ) index=4
    switchView('map')
    world.restore({x:0,z:0,d:900,yaw:0})
  } else if (shot===1) {
    world.focus(6)
  } else if (shot===2) {
    const order = sim.orders.find(o=>o.to===index && o.arrive>sim.time) || sim.orders.find(o=>o.to===index)
    inspect(order && order.arrive>sim.time ? 'vessel' : 'tissue',order)
  } else if (shot===3) {
    switchView('tissue')
    const r = sim.regions[index]
    lensKey=r.key
    lens=validLens(r,'pathogen',lensKey)?'pathogen':'resident'
  } else inspect('life')
}
function stopTour(restore) {
  const old = tour
  tour=null
  $('#endTour').hidden=true
  ui.classList.remove('wide')
  if (!restore) return
  index=old.index
  const target=sim.orders.includes(old.follow)?old.follow:null
  switchView(target && old.tab==='vessel' && sim.time>=target.arrive ? 'tissue' : old.tab,target)
  world.restore?.(old.pose,true)
  lens=old.lens
  lensKey=old.key
  paused=old.paused
  speed=old.speed
  ambience(!paused)
}
function action(act) {
  const [key, arg] = act.split(':'),
    n = Number(arg)
  if (tour && !['pause','rate','endTour','audio'].includes(key)) stopTour(false)
  switch (key) {
    case 'minimize':
      $('[data-act=minimize]').setAttribute('aria-expanded',String(!$('#navigator').classList.toggle('collapsed')))
      break
    case 'tour':
      dialog.close()
      tour = { index, tab, lens, key:lensKey, follow:following, shot:0, paused, speed, pose:world.pose?.() }
      paused=false
      speed=1
      ambience(true)
      ui.classList.remove('open')
      ui.classList.add('wide')
      $('#endTour').hidden=false
      nextShot()
      break
    case 'endTour':
      if (tour) stopTour(true)
      break
    case 'slow':
      dialog.close()
      speed=.25
      paused=false
      ambience(true)
      break
    case 'start':
      live()
      break
    case 'life':
      live('life')
      break
    case 'home':
      home()
      break
    case 'trace':
      dialog.close()
      ui.classList.remove('wide','open')
      switchView('map')
      world.zoom(0)
      selectLayer(1)
      battle.press('trace')
      break
    case 'fieldGuide':
      modal('Field orders',`<p>Tap an arrived defender to open its wheel. Tap more cells to add them, use Select to draw a box, or press All. Drag a defender to move the group.</p>
      <h3>Cover the field</h3><p>With defenders selected, gold dots show where moving pockets are heading in the next 30 minutes. Tap a coral pocket to intercept it. Mint shows contact. Sweep splits groups among pockets. Pursue concentrates on the leading pocket. Flank needs two allies on opposite sides. Shield protects tissue.</p>
      <h3>Shape a route</h3><p>Draw a Loop for a repeating patrol. With two or more groups, drag Rank across a lane to post a line. More opens the full list, including withdrawal. Follow on the single-cell wheel rides with that group.</p>
      <h3>Choose the cost</h3><p>Field maneuvers use 2 energy per group. Surge costs 5 energy and 3 recovery each. It increases force for 18 minutes, adds fatigue and can injure tissue. It recharges in 75 minutes. Mend spends recovery at the breach and stops attacks. Macrophages repair fastest and weaken biofilm.</p>
      <p>Deploy sends reinforcements at the displayed energy price. Tap a dim option to see what it needs. Details opens local signals. Rally draws natural patrols for 9 energy and 5 recovery.</p>`+btn('slow','play','Play at ¼×'))
      break
    case 'reinforce': case 'moreOrders': case 'wheel': case 'rank': case 'circuit': case 'box': case 'pick': case 'all': case 'move': case 'clear': case 'order': case 'cancelTrace':
      battle.press(key,key==='pick'?n:arg)
      break
    case 'respond': {
      const front=visiblePriorities(sim)[0]
      action(front===undefined?'view:life':'area:'+front)
      break
    }
    case 'policies':
      modal('Standing orders',stanceCards(sim))
      break
    case 'stance': {
      const error=command(sim,'tactic',index,{kind:'stance',mode:n})
      dialog.close()
      if (!error) persist()
      toast(error || stances[n][0]+' defense')
      break
    }
    case 'forces':
      modal('On duty',forces(sim)||'<p>No groups deployed. Pick a region to call reinforcements.</p>')
      break
    case 'cohort': {
      const o=sim.orders.find(x=>x.id===n)
      if(!o)break
      transferId=o.id
      modal(cells[o.type].name+' #'+o.id,btn('join:'+n,'eye','Follow group')+
        '<p>'+areas[o.to].name+' · '+orderWork(o,sim.regions[o.to],sim.time)+'</p>'+
        (o.type>=2?'<p>This response is matched to its current target.</p>':o.arrive>sim.time?'<p>Redirect after arrival.</p>':
        btn('trace','map','Trace a route on the map')+'<h3>Redirect to</h3>'+areas.slice(0,9).map((_,i)=>i===o.to?'':routeCard(sim,o,i)).join('')))
      dialog.scrollTop=0
      break
    }
    case 'join': {
      const j=sim.orders.findIndex(o=>o.id===n)
      if(j>=0){ index=sim.orders[j].to; action('follow:'+j) }
      break
    }
    case 'route': {
      const o=sim.orders.find(x=>x.id===transferId)
      if(!o || n<0 || n>=9||n===o.to){toast('Choose another tissue');break}
      const reason=detail(sim,o.to,{kind:'route',ids:[o.id],to:n},areas)
      if(reason){
        modal('Cannot redirect', '<p>'+areas[o.to].name+' → '+areas[n].name+' · '+reason+'</p>'+btn('forces','back','Choose another group')+btn('close','back','Cancel'))
        break
      }
      modal('Move this group?',crossing(sim,o,n)+btn('transfer:'+n,'play','Commit transfer')+btn('close','back','Cancel'))
      dialog.scrollTop=0
      break
    }
    case 'transfer': {
      const o=sim.orders.find(x=>x.id===transferId)
      const error=o ? command(sim,'tactic',o.to,{kind:'route',ids:[o.id],to:n}):'Group retired'
      dialog.close()
      if(error){toast(error);break}
      persist()
      ui.classList.remove('open','wide')
      index=n
      switchView('vessel',o)
      toast('Group #'+o.id+' moving to '+areas[n].name)
      break
    }
    case 'focusRegion':
      ui.classList.remove('open')
      world.focus()
      break
    case 'resumeTrack':
      if (following) {
        ui.classList.remove('open')
        switchView(sim.time < following.arrive ? 'vessel' : 'tissue', following)
      }
      break
    case 'view':
      if(tab==='tissue' && !following) bookmark={index,lens,key:lensKey}
      dialog.close()
      ui.classList.remove('open', 'wide')
      inspect(arg, (arg==='tissue' && following?.arrive<=sim.time) ||
        (arg==='vessel' && following?.arrive>sim.time) ? following : null)
      break
    case 'help':
      showGuide()
      break
    case 'guide':
      persist()
      guide()
      break
    case 'neutro':
      guide(0)
      break
    case 'item':
      item(n)
      break
    case 'prev':
      item(guideIndex - 1)
      break
    case 'next':
      item(guideIndex + 1)
      break
    case 'science':
      science()
      break
    case 'mixer':
      soundPanel()
      break
    case 'settings':
      options()
      break
    case 'close':
      close()
      break
    case 'profiles':
      modal('Lifestyles', '<p>Choose Growing up to start at age ten. Each routine has a separate timeline on this browser. Only the open timeline advances.</p>' +
        lifestyles.map((p,i) => {
          const saved = i === sim?.profile ? sim : load(i)
          const status = saved ? 'Age '+age(saved)+' · Day ' + day(saved) + ' · ' + label(saved.time) : 'New'
          return '<button class="groupCard" data-act="profile:'+i+'"><b>'+p.name+' · '+status+'</b><span>'+p.detail+'</span></button>'
        }).join(''))
      break
    case 'profile':
      if (!Number.isInteger(n) || !lifestyles[n]) break
      if (sim?.profile === n && mode === 'live') {
        dialog.close()
        break
      }
      if (sim) {
        persist()
        if (saveWarning) {
          modal('Could not switch', '<p>Free some browser storage to save the current timeline before switching.</p>')
          break
        }
      }
      prefs.profile = n
      save()
      live('map')
      break
    case 'lapse':
      modal('Time lapse','<p>Advance this timeline with automatic defenses and all existing orders. Stop at any time. The clock pauses if alert level 4 or urgent care is reached. Elapsed time is saved.</p>'+
        ([1,7,30,365].map(days=>btn('skip:'+days,'play',days===365?'One year':days===1?'One day':days+' days')).join(''))+'<p>For a longer view, let the simulation handle even severe events until the next birthday. You can stop at any time.</p>'+btn('birthday','play','Observe to birthday'))
      break
    case 'birthday':
    case 'skip':
      if (key==='skip' && ![1,7,30,365].includes(n)) break
      paused = true
      ambience(false)
      lapse = { start:sim.time, end:key==='birthday'?(Math.floor(sim.time/525600)+1)*525600:sim.time+n*1440, saved:sim.time,auto:key==='birthday' }
      modal('Time lapse','<p id="passage">Starting…</p><progress id="passed" max="'+(lapse.end-sim.time)+'" value="0"></progress>'+btn('close','pause','Stop here'))
      break
    case 'watch':
      modal('The Endless Watch',briefing(sim,index,prefs.watchFold))
      dialog.scrollTop=0
      break
    case 'watchFold':
      prefs.watchFold=!prefs.watchFold
      save()
      dialog.close()
      break
    case 'watchGo':
      action('revisit:'+sim.watch.current.site)
      selectLayer(0)
      break
    case 'rush':
    case 'relief':
    case 'pledge':
    case 'watchSend':
    case 'watchSignal': {
      const site=key==='rush'||key==='relief'?n:sim.watch.current.site
      const kind=key==='watchSend'?'send':key==='watchSignal'?'directive':'ability'
      const error=command(sim,kind,site,kind==='ability'?key:n)
      const text=kind==='send'?(n===4?areas[site].tool+' active':cells[n].name+' arriving in '+(sim.orders.at(-1)?.arrive-sim.time)+'m'):
        kind==='directive'?strategies[n][0]+' active':abilities[key]+' active'
      if(!error){persist();sound(key==='relief'?'heal':'deploy')}
      modal('The Endless Watch',briefing(sim,index,prefs.watchFold,error||areas[site].name+' · '+text))
      break
    }
    case 'revisit':
      if(!Number.isInteger(n)||n<0||n>8)return
      dialog.close()
      manual()
      index=n
      ui.classList.remove('open','wide')
      switchView('tissue')
      break
    case 'diary':
      modal('By the lake',storyReport(sim)+btn('report','book','Life summary'))
      break
    case 'report':
      modal('Life summary', btn('lapse','play','Time lapse')+lifeReport(sim)+btn('history','back','History')+defenseHistory(sim,areas))
      break
    case 'restart':
      modal(
        'New simulation',
        `<p>This will replace the ${lifestyles[prefs.profile].name} timeline on this device. Your other timelines are kept.</p>${btn('fresh', 'reset', 'Replace and start again')}${btn('close', null, 'Cancel')}`,
      )
      break
    case 'fresh':
      live('map', true)
      break
    case 'supplies':
      modal('Body resources', resourceReport())
      break
    case 'track': {
      const groups = sim.orders.map((o,i)=>({o,i})).filter(({o})=>o.to===index)
      modal('Follow a group', groups.map(({o,i}) =>
        '<button class="groupCard" data-act="follow:'+i+'"><b>#'+o.id+' · '+cells[o.type].name+
        (o.auto?' · Natural':'')+'</b><span>'+areas[o.origin].name+' → Heart → '+areas[o.to].name+
        '</span><span>'+orderWork(o,sim.regions[index],sim.time)+' · '+
        (o.arrive>sim.time?'ETA '+duration(o.arrive-sim.time):duration(o.until-sim.time)+' remaining')+'</span></button>'
      ).join('')+'<p>The routes are schematic. The camera follows this group until it retires or you exit.</p>')
      break
    }
    case 'follow': {
      const order = sim.orders[n]
      if(!order || order.to!==index) break
      dialog.close()
      ui.classList.remove('open','wide')
      switchView(order.arrive>sim.time?'vessel':'tissue',order)
      break
    }
    case 'lenses':
      modal('Tissue cameras', '<p>'+areas[index].name+' · Drag to adjust the view. Detection unlocks a pathogen close-up. Recognition adds an illustrative binding view.</p>'+
        lensOptions(sim.regions[index]).map(([id,name,help])=>
          '<button class="groupCard" data-act="lens:'+id+'"><b>'+name+'</b><span>'+help+'</span></button>').join(''))
      break
    case 'lens':
      dialog.close()
      following = null
      if (tab !== 'tissue') switchView('tissue')
      if(arg==='field')world.fly(index,15)
      lens = arg
      lensKey = sim.regions[index].key
      break
    case 'untrack':
      manual()
      world.fly(index,15)
      break
    case 'signals':
      localSignals()
      break
    case 'directive':
      command(sim,'directive',index,n)
      persist()
      dialog.close()
      toast(strategies[n][0]+' · '+areas[index].name)
      break
    case 'priority':
      command(sim,'priority',index)
      persist()
      toast(sim.priority < 0 ? 'Automatic triage restored' : areas[index].name+' has first access to natural recruitment')
      break
    case 'plan': {
      const choices = areas[index].organ ? [4] : [0,1,2,3,4]
      modal('Preview an order', '<p>'+areas[index].name+' · Choose a response to compare it with waiting. Previewing leaves your timeline unchanged.</p>' +
        choices.map(i=>{
          const reason = unavailable(sim,index,i)
          const name = i===4 ? areas[index].tool : cells[i].name
          return '<button class="groupCard" data-act="preview:'+i+'" '+(reason?'disabled':'')+'><b>'+name+'</b><span>'+
            (reason || costs(sim,i)+' energy · '+recruitment[i]+' marrow'+(i<4?' · '+poolCosts[i]+' readiness':''))+'</span></button>'
        }).join(''))
      dialog.scrollTop = 0
      break
    }
    case 'preview':
      modal('Order forecast',previewHTML(sim,index,n)+btn('accept:'+n,'play','Issue this order')+btn('plan','back','Other responses'))
      dialog.scrollTop = 0
      break
    case 'accept':
      dialog.close()
      action('send:'+n)
      break
    case 'queue': {
      const error=command(sim,'queue',n>=2?13:12,n)
      if (!error) persist()
      modal('Production', (error?'<p role="alert">'+error+'</p>':'')+productionPanel()+btn('reserves','back','Reserves'))
      break
    }
    case 'production':
      modal('Production',productionPanel()+btn('reserves','back','Reserves'))
      break
    case 'reserves':
      modal('Immune reserves', btn('production','pulse','Production and upkeep')+'<p>Each bar shows readiness out of 100. Dispatching a group uses the amount on the right.</p>' +
        cells.map((c,i)=>'<div class="reserveRow"><b>'+c.name+'</b><span>'+Math.floor(sim.pools[i])+' / 100</span><strong>−'+poolCosts[i]+'</strong></div>').join('') +
        '<p>Natural patrols use 2 marrow and 2 readiness. Production depends on immune health, oxygen, hydration and nutrients. Marrow support accelerates innate replenishment. Lymph support accelerates adaptive replenishment.</p><p>First access · '+(areas[sim.priority]?.name || 'Highest need')+'</p>'+
        btn('area:12','shield','Inspect marrow')+btn('area:13','map','Inspect lymph nodes'))
      break
    case 'legend':
      modal(layers[layer][0],'<p>'+layers[layer][1]+'</p><p>The minimap points north. The white arrow shows your heading. Green dots are deployed groups. Numbers and distances are game estimates.</p>')
      break
    case 'history':
      modal('Host history',btn('report','book','Life summary')+btn('compare','pulse','Compare decisions')+btn('replay','play','Browse hourly readings')+btn('export','book','Download history (JSON)')+historyHTML(sim))
      dialog.scrollTop=0
      break
    case 'export':
      exportHistory(sim)
      break
    case 'compare':
      modal('Decision replay', decisionHTML(sim)+btn('history','back','History'))
      dialog.scrollTop = 0
      break
    case 'replay':
      modal('Review readings',replayHTML(sim)+btn('history','back','History'))
      dialog.scrollTop=0
      break
    case 'summary':
    case 'log':
      modal(
        'Host activity',
        $('#person').outerHTML.replace('id="person"', 'class="person"') +
          metrics.map(([k, name]) => name + ' ' + Math.floor(sim[k]) + '%').join(' · ') +
          '<p>' +
          levels[sim.alert] +
          ' · Alert ' +
          sim.alert +
          '</p>' +
          btn('history','book','History and graphs') +
          resourceReport() +
          '<div class="allEvents">' +
          lines(sim.log) +
          '</div>',
      )
      break
    case 'regionInfo':
      modal(
        areas[index].name,
        `<p>${areas[index].help}</p><p>${known(sim.regions[index]) && sim.regions[index].key ? germs[sim.regions[index].key][5] : ''}</p>${!areas[index].organ ? btn('view:tissue', 'zoom', 'Inspect tissue') + btn('view:vessel', 'pulse', 'See blood flow') : ''}${btn('help', 'book', 'How to play')}`,
      )
      break
    case 'panel':
      ui.classList.remove('wide')
      ui.classList.toggle('open')
      break
    case 'expand':
      ui.classList.remove('open')
      ui.classList.toggle('wide')
      break
    case 'area':
      if(battle.tracing()){
        battle.clear()
        action('route:'+n)
        break
      }
      bookmark=null
      lens = 'field'
      following = null
      dialog.close()
      ui.classList.remove('wide')
      index = n
      if(tab==='life')switchView('map')
      if(tab==='vessel')markView('map')
      world.fly(index,tab==='tissue' && !areas[index].organ?15:32)
      ui.classList.add('open')
      $('#command').scrollTop = 0
      break
    case 'layer':
      selectLayer(n)
      break
    case 'zoom':
      manual()
      world.zoom(n)
      break
    case 'rate':
      speed = n
      paused = false
      ambience(true)
      break
    case 'pause':
      paused = !paused
      if(paused)persist()
      ambience(!paused)
      break
    case 'call':
    case 'send': {
      const error = command(sim, 'send', index, n)
      if (error) toast(error)
      else {
        persist()
        sound(n === 4 ? 'heal' : 'deploy')
        toast(n === 4 ? areas[index].tool + ' active' : cells[n].name + ' → ' + areas[index].name+' · '+(sim.orders.at(-1).arrive-sim.time)+' min')
      }
      break
    }
    case 'audio':
    case 'pref': {
      const k = arg || 'sound'
      prefs[k] = !prefs[k]
      save()
      setSound(prefs.sound)
      ui.classList.toggle('contrast',prefs.contrast)
      ui.classList.toggle('advanced',prefs.advanced)
      if ($('[data-act=audio]'))
        $('[data-act=audio]').outerHTML = small(
          'audio',
          prefs.sound ? 'sound' : 'mute',
          prefs.sound ? 'Mute sound' : 'Enable sound',
        )
      if (renderer) resize(prefs.tier)
      if (key === 'pref') options()
      break
    }
    case 'full':
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => toast('Fullscreen unavailable'))
      break
  }
  if (mode === 'live') draw()
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (!b || b.disabled) return
  if (b.dataset.act !== 'audio') sound('click')
  action(b.dataset.act)
})
dialog.addEventListener('close',()=>{
  if(!dialog.open)ambience(mode==='live' && !paused && !document.hidden)
})
dialog.oncancel = (e) => {
  e.preventDefault()
  close()
}
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (mode === 'live') {
    if (e.code === 'Space') {
      e.preventDefault()
      action('pause')
    }
    if (e.key === 'Escape') {
      if (battle?.tracing()) action('cancelTrace')
      else if (tour) action('endTour')
      else if (ui.classList.contains('open')) action('panel')
      else options()
    }
    if ('1234'.includes(e.key)) action('send:' + (Number(e.key) - 1))
    if (e.code === 'KeyQ') action('send:4')
  } else if (mode === 'guide') {
    if (e.key === 'Escape') home()
    if (e.key.startsWith('Arrow')) action(e.key === 'ArrowLeft' ? 'prev' : 'next')
  }
})
const ctx = dust.getContext('2d'),
  points = Array.from({ length: 105 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
    Math.random(),
  ])
function size() {
  dust.width = innerWidth
  dust.height = innerHeight
  if (renderer) {
    resize(prefs.tier)
  }
}
function motes(t) {
  ctx.clearRect(0, 0, dust.width, dust.height)
  if (!prefs.motion) return
  for (let [x, y, k, phase] of points) {
    ctx.fillStyle = 'rgba(175,252,255,' + (0.24 + 0.18 * Math.sin(phase * 6 + t * k)) + ')'
    ctx.beginPath()
    ctx.arc(
      ((x + t * (0.002 + 0.005 * k)) % 1) * innerWidth,
      ((y + 1 - ((t * 0.004 * k) % 1)) % 1) * innerHeight,
      0.35 + 1.32 * k,
      0,
      7,
    )
    ctx.fill()
  }
}
let shot=null, lastInput=0, bannerUntil=0, bannerTimer
const held=new Set()
function stopFocus() {
  if(!shot)return
  if(shot.pose)world?.restore?.(shot.pose)
  shot=null
  if($('#moment')) $('#moment').hidden=true
}
function interrupt() {
  lastInput=elapsed
  stopFocus()
}
document.addEventListener('pointerdown',e=>{held.add(e.pointerId);interrupt()},true)
for(const name of ['pointerup','pointercancel'])document.addEventListener(name,e=>{held.delete(e.pointerId);interrupt()},true)
for(const name of ['keydown','wheel'])document.addEventListener(name,interrupt,true)
window.addEventListener('blur',()=>{held.clear();interrupt()})
function present(event,before) {
  if(event.type==='incident' && event.at>=0 && concealed(sim,event.at))return
  const banner=$('#moment')
  const pose=world?.pose?.()
  if(!shot && allowFocus(event,prefs,{
    view:tab, idle:elapsed-lastInput, zoom:pose?.zoom,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    busy:tour||following||held.size||battle?.tracing()||ui.matches('.open,.wide')||
      dialog.open||paused||!$('#wait').hidden||layer!==0
  })){
    shot={pose,at:event.at,end:elapsed+3.2}
    world.focus(3.2,event.at)
  }
  if(!shot && arrivalShot(event,prefs,{
    view:tab,idle:elapsed-lastInput,zoom:pose?.zoom,follow:following,before,
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
    busy:tour||held.size||battle?.tracing()||ui.matches('.open,.wide')||paused||dialog.open
  })){
    shot={at:event.at,end:elapsed+1.55,arrival:true}
    if(tab==='map' && !following){shot.pose=pose;world.focus(2.3,event.at)}
  }
  if(event.type==='incident' && sim.alert<2 && elapsed<bannerUntil)return
  if(shot && event.type!=='critical' && event.type!=='recovery' && !(event.type==='arrival' && shot.arrival))return
  if(shot && event.type==='recovery')stopFocus()
  const place=areas[event.at]?.name
  const title=event.type==='critical' ? event.text+' · '+levels[sim.alert] : event.text
  banner.textContent=(place && !['incident','recovery'].includes(event.type)?place+' · ':'')+title+
    (shot?' · Slow motion':'')
  banner.dataset.kind=event.type
  banner.hidden=false
  bannerUntil=elapsed+(shot?3.2:2.5)
  clearTimeout(bannerTimer)
  bannerTimer=setTimeout(()=>{banner.hidden=true},shot?3200:2500)
  sound(event.cue,Math.max(-.86,Math.min(.86,-(areas[event.at]?.point[0]||0)*2.5)))
}
let previous
function loop(ms) {
  const t = ms * 0.001,
    dt = Math.min(0.65, t - (previous ?? t))
  previous = t
  if (mode === 'home') motes(t)
  else if (mode === 'live') {
    if (lapse && !document.hidden) {
      const deadline = performance.now()+8
      let result
      do {
        if(lapse.auto){
          progress(sim,Math.min(64,lapse.end-sim.time))
          result=sim.time>=lapse.end?'done':''
        } else result = observeUntil(sim, lapse.end, 32)
      } while (!result && performance.now() < deadline)
      set('#passage','Day '+day(sim)+' · '+label(sim.time)+' · '+levels[sim.alert])
      $('#passed').value = sim.time - lapse.start
      if (result || sim.time-lapse.saved >= 7*1440) {
        persist()
        lapse.saved = sim.time
      }
      if (result || saveWarning) {
        lapse = null
        const reason = saveWarning ? 'Storage unavailable. Time lapse stopped.' :
          result==='care' ? 'Sami needs attention. Time lapse stopped.' : 'Time lapse complete.'
        modal('Clock paused','<p>'+reason+'</p>'+btn('close','map','Inspect the body')+lifeReport(sim))
        dialog.scrollTop = 0
        draw()
      }
    }
    const delta = paused || dialog.open || document.hidden ? 0 : dt
    if (delta) {
      const before=sim.time
      const previousAlert=sim.alert
      const lastGesture=sim.gestureEnd
      const approach=following && tab==='vessel' && prefs.motion && prefs.cinematic &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches && following.arrive>before
      const step=delta*3*(shot?.arrival?Math.min(.72,speed):speed*(shot?.22:1))
      runClock(sim,approach?Math.min(step,following.arrive-before-sim.fraction):step,prefs.quickDays && speed===1 && !tour &&
        !shot && !held.size && tab==='map' && !ui.classList.contains('open') && !battle?.tracing())
      elapsed += delta
      if(shot && elapsed>=shot.end)stopFocus()
      if(elapsed>=bannerUntil && !$('#moment').hidden)$('#moment').hidden=true
      if(prefs.alerts && Math.max(sim.alert,previousAlert)>=prefs.minimumAlert) {
        const event=highlight(sim,before,previousAlert)
        if(event)present(event,before)
      }
      if(tab==='tissue' && sim.time>before && prefs.sound){
        const cue=spatialCue(sim,index,before)
        if(cue)sound(cue.name,cue.pan)
      }
      if (lastGesture !== sim.gestureEnd && ['scratch', 'cough'].includes(sim.gesture))
        sound(sim.gesture)
      if (t - lastSave > 4) {
        lastSave = t
        persist()
      }
    }
    if (tour && delta && elapsed>=tour.next) nextShot()
    if (t - lastPaint > 0.2) {
      draw()
      lastPaint = t
    }
    if (following && !sim.orders.includes(following)) {
      following = null
      toast('Group retired · returning to local view')
      draw()
    } else if (following && tab === 'vessel' && sim.time >= following.arrive) {
      markView('tissue')
      draw()
    }
    if (tab==='tissue' && !validLens(sim.regions[index],lens,lensKey)) {
      lens = 'field'
      bookmark=null
      world.fly(index,15)
      toast('Target cleared · returning to tissue')
      draw()
    }
    if (!dialog.open) world?.update(elapsed, delta, sim, shot?.at ?? index, tab === 'vessel', following, lens)
    battle?.paint()
  } else world?.update(t, dt)
  requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange', () => {
  previous = undefined
  if (document.hidden) persist()
  ambience(mode === 'live' && !paused && !document.hidden && !dialog.open)
})
window.addEventListener('pagehide', persist)
window.addEventListener('resize', size)
size()
home()
requestAnimationFrame(loop)
