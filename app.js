import { patrol, loadHost, saveHost } from './patrol.js'
import { newHost, beacons, resolve, tuneBattle, alertLevel, battleVitals } from './host.js'
let host = null
import { T, V, init, renderer, resize, model, lights, dispose } from './graphics.js'
import { sites, cells, germs, pad, responses } from './data.js'
import { Battle } from './simulation.js'
import { createField } from './battlefield.js'
import { createEntry } from './entry.js'
import { createAtlas } from './atlas.js'
import { sound, setSound, ambience } from './audio.js'
import { icon } from './icons.js'

const $ = (s) => document.querySelector(s),
  ui = $('#ui'),
  dialog = $('#dialog'),
  canvas = $('#world'),
  dust = $('#dust')
let prefs = {
  sound: true,
  quality: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  difficulty: 'Normal',
  scores: {},
}
try {
  Object.assign(prefs, JSON.parse(localStorage.getItem('immune-v1')))
} catch {}
function save() {
  try {
    localStorage.setItem('immune-v1', JSON.stringify(prefs))
  } catch {}
}
setSound(prefs.sound)
let mode,
  world,
  game,
  site = 0,
  acting,
  selected,
  noticeTimer,
  view = 0,
  speed = 1,
  paused = false,
  guideIndex = 0,
  modalBack,
  firstOrder = false
const nextSite = () =>
  Math.max(
    0,
    sites.findIndex((_, i) => !prefs.scores[i]),
  )
const count = () => Object.keys(prefs.scores).length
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
  dialog.close()
  modalBack = null
  world?.dispose()
  world = null
  game = null
  paused = false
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
      resize(prefs.quality)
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
function story(fresh = false) {
  host = fresh ? newHost() : loadHost() || newHost()
  if (!reset('roam')) return
  ambience(false)
  world = patrol(host, canvas, ui, {
    modal,
    toast,
    close,
    atlas,
    defend: briefing,
    home,
    restart: () => story(true),
    options,
  })
  world.update(0, 0)
}
function home() {
  if (host) saveHost(host)
  host = null
  reset('home')
  ambience(false)
  const stored = loadHost()
  const resume = stored && !stored.lost && !stored.won
  ui.innerHTML = `
 <header><div class="identity"><img src="./mark.svg" alt=""><div class="pulse"><svg viewBox="0 0 94 26"><path d="M0 14H24L29 9 34 15H39L44 2 51 24 56 14H65L69 10 73 14H94"/></svg><b>72 <em>BPM</em></b></div></div>${settings()}</header>
 <section class="hero"><h1>IMMUNE<br><strong>SYSTEM</strong></h1>
 <p>Command the cells. Defend the body.</p>
 <nav>
 <button class="primary" data-act="start">${icon('play')}<span>${resume ? 'Resume story' : 'Start story'}</span>${icon('next')}</button>
 ${btn('atlas', 'map', 'Body map')}${btn('guide', 'book', 'Field guide')}
 </nav></section>
 <button class="specimen" data-act="neutro"><i class="target"></i><div class="leader"></div><div class="tag"><b>Neutrophil</b><span>White blood cell</span></div>${icon('right')}</button>
 <footer><div class="status"><i></i> System online</div><privacy-settings></privacy-settings><span>V2.0</span></footer>`
}
function modal(title, content, back = null) {
  modalBack = back
  dialog.innerHTML =
    '<header><h2>' + title + '</h2>' + small('close', 'close', 'Close') + '</header>' + content
  if (!dialog.open) dialog.showModal()
}
function close() {
  if (mode === 'roam' && (host?.won || host?.lost)) return
  if (modalBack) {
    const fn = modalBack
    modalBack = null
    fn()
    return
  }
  if (game?.over) return
  if (game?.offered && !game.response) return
  dialog.close()
  if (game) {
    paused = false
    ambience(true)
  }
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
 ${row('motion', 'Menu particles', 'On', 'Off')}
 ${row('quality', 'Render resolution', 'High', 'Standard')}
 <button class="choice" data-act="difficulty"><span>Difficulty</span><b>${prefs.difficulty} ${icon('right')}</b></button>
 </div><privacy-settings></privacy-settings><p>Difficulty applies when you start a mission. Progress is saved on this device.</p>
 ${document.fullscreenEnabled ? btn('full', 'full', 'Toggle fullscreen') : ''}`,
    game ? pause : mode === 'roam' ? () => world.dispatch('pause') : null,
  )
}
function pause() {
  paused = true
  ambience(false)
  modal(
    'Paused',
    `<p>${game.site.name} · Wave ${game.wave || 1} of ${game.site.waves}</p>
 ${btn('close', 'play', 'Resume', 'primary')}${btn('help', 'book', 'How to play')}${btn('settings', 'settings', 'Settings')}
 ${host ? btn('return', 'back', 'Withdraw to trail') : btn('retry', 'reset', 'Restart mission') + btn('atlas', 'map', 'Exit to body map')}${btn('home', 'back', 'Main menu')}`,
  )
}
function help() {
  modal(
    'Field orders',
    `<p><b>Protect the aqua tissue.</b> Red arrows mark entry points. Stop all waves before tissue integrity reaches zero.</p>
 <p><b>Recruit.</b> Select an available card, then tap a location. Signal points replenish over time. Defenders travel in the blood vessel, exit near your target and hunt automatically.</p>
 <p><b>Redirect.</b> Tap a defender, then another location. White rings show selection. Bars over defenders show time left. Use ${game.site.guard} when pressure builds.</p>
 <p>${game.site.effect}</p><p>1–4 deploy · Q barrier · C camera · Space pause · Esc cancel or pause</p>
 ${btn('close', 'back', 'Back')}`,
    pause,
  )
}
function atlas(i = nextSite()) {
  if (!reset('atlas')) return
  ambience(true)
  ui.innerHTML = `<header>${host ? btn('return', 'back', 'Return to trail', 'back') : btn('home', 'back', 'Main menu', 'back')}${settings()}</header>
 <div class="workspace"><section class="directory"><div class="kicker">${host ? 'Sami · ' + (host.active ? 'Alert ' + alertLevel(host) : 'Stable') : 'Campaign / ' + count() + ' of 6 cleared'}</div>
 <h2>Body map</h2><div id="locations">${sites.map((s, j) => `<button data-act="site:${j}"><em>${pad(j + 1)}</em>${s.name}${icon((host ? host.cleared.includes(j) : prefs.scores[j]) ? 'check' : 'right')}</button>`).join('')}</div>
 </section><section class="scan"><div id="anatomy"></div><div class="tools">${btn('layer', 'eye', 'All systems')}${small('focus', 'zoom', 'Focus on site')}</div></section>
 <section id="details"></section></div>`
  world = createAtlas($('#anatomy'), choose)
  if (host?.active) document.querySelectorAll('.pin')[host.active.index]?.classList.add('breached')
  choose(i)
}
function choose(i) {
  site = i
  world.set(i)
  let s = sites[i]
  document.querySelectorAll('#locations button').forEach((b, j) => {
    b.classList.toggle('chosen', j === i)
    if (j === i) b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
  if (host) {
    const active = host.active?.index === i
    $('#details').innerHTML =
      `<div class="kicker ${active ? 'red' : ''}">${active ? 'Active breach' : host.cleared.includes(i) ? 'Recovered' : 'Stable'} · ${s.area}</div><h2>${active ? beacons[i].condition : s.name}</h2>
    <p>${active ? host.active.story || beacons[i].event : s.lesson}</p><div class="stats"><div><em>Natural defense</em><b>${beacons[i].tool}</b></div><div><em>Infection load</em><b>${active ? Math.ceil(host.active.load) : 0}%</b></div><div><em>Body temperature</em><b>${host.temperature.toFixed(1)}°C</b></div></div>
    ${active ? btn('brief', 'shield', 'Command cells', 'primary') : host.active ? btn('site:' + host.active.index, 'focus', 'Show breach', 'primary') : btn('return', 'back', 'Return to trail', 'primary')}`
    return
  }
  $('#details').innerHTML =
    `<div class="kicker red"><i></i> ${prefs.scores[i] ? 'Replay' : 'Breach'} &nbsp; / &nbsp; ${s.area}</div><h2>${s.title}</h2>
 <p>${s.info}</p><div class="stats"><div><em>Threats</em><b>${s.threats.map((k) => germs[k][0]).join(' & ')}</b></div>
 <div><em>Local defense</em><b>${s.guard}</b></div>
 <div><em>Waves</em><b>${pad(s.waves)} &nbsp; · &nbsp; ${prefs.difficulty}</b></div></div>
 ${prefs.scores[i] ? '<p class="memory">Memory bonus · +20 starting signal<br>Best tissue integrity ' + prefs.scores[i] + '%</p>' : ''}
 ${btn('brief', 'play', 'View mission', 'primary')}`
}
const catalog = [
  ...cells.map((c) => [c.key, c.name, c.role, c.desc]),
  ...Object.entries(germs).map(([k, g]) => [
    k,
    g[0],
    { v: 'Virus', b: 'Bacterium', i: 'Host tissue' }[g[1]],
    g[5],
  ]),
]
function guide(i = 0) {
  if (!reset('guide')) return
  ui.innerHTML = `<header>${btn('home', 'back', 'Main menu', 'back')}${settings()}</header>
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
    `<div class="kicker">${pad(guideIndex + 1)} / ${pad(catalog.length)} &nbsp; · &nbsp; ${role}</div><h2>${name}</h2><p>${desc}</p><div class="stats"><div><em>${guideIndex < 4 ? 'Signal cost' : 'Encounter'}</em><b>${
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
 <p>The game compresses days into minutes. It assumes matching antibodies and activated T cells are available. Signal points, cooldowns, cell lifetimes and instant tissue replacement are game rules.</p>
 <a href="https://github.com/hassanraza-ai/Immune_system/blob/main/SCIENCE.md" target="_blank" rel="noopener">Read the research notes and sources ↗</a><p><a href="https://github.com/hassanraza-ai/Immune_system/blob/main/WORLD-SCIENCE.md" target="_blank" rel="noopener">Explore fever, fatigue and repair ↗</a></p>`,
  )
}
function briefing(i) {
  if (!reset('brief')) return
  site = i
  ambience(true)
  sound('pulse')
  const s = sites[i]
  ui.innerHTML = `<header>${btn('mapBack', 'back', 'Body map', 'back')}${settings()}</header>
 <section class="briefing">
 <article>
 <div class="kicker red"><i></i> Mission ${pad(i + 1)} &nbsp; / &nbsp; ${s.area}</div>
 <h2>${s.title}</h2>
 <p>${s.info}</p>
 <p class="instruction">${host ? 'Signal supply reflects Sami’s energy and immune health. Choose a card, then tap tissue near a red breach. Your cells fight automatically.' : i === 0 ? 'Select a defender card, then tap the tissue near the red arrows. Your cells will travel through the blood vessel and fight automatically.' : 'Stop all ' + s.waves + ' waves. Select a deployed defender and tap the tissue to redirect it.'}</p>
 <div class="defense">${icon('shield')}<div><b>${s.guard}</b><p>${s.effect}</p></div></div>
 ${btn('launch', 'play', 'Start defense', 'primary')}
 </article><div id="entry"><div class="caption">${icon('focus')} ${s.name} &nbsp; · &nbsp; Drag to rotate</div></div>
 </section>`
  world = createEntry($('#entry'), i)
}
function launch(i) {
  if (!reset('battle')) return
  site = i
  acting = null
  selected = null
  view = 0
  speed = 1
  firstOrder = false
  game = new Battle(i, prefs.difficulty, !!prefs.scores[i], event)
  if (host?.active) tuneBattle(host, game)
  world = createField(game)
  ambience(true)
  sound('start')
  const s = game.site
  ui.innerHTML = `<div class="hud">
 <header><div class="meter">${icon('shield')}<div><em>Tissue <b id="hp"></b></em><div class="track"><div id="health"></div></div></div></div>
 <div class="wave"><em>${s.name} &nbsp; / &nbsp; ${s.area}</em><b id="wave"></b></div>
 <div class="actions"><button class="small" data-act="speed">1×</button>${small('pause', 'pause', 'Pause')}</div></header>
 <div class="views">${btn('view', 'eye', 'Tactical')}${small('help', 'book', 'How to play')}</div>
 ${host ? '<div class="linkStatus">Sami · ' + Math.ceil(host.body) + ' HP · ' + (host.boost ? 'Fever boost' : host.active.barrier ? 'Barrier active' : Math.floor(host.energy) + ' energy') + '</div>' : ''}
 <div class="console"><div id="hint"></div><div class="slots"><div class="energy">${icon('signal')}<strong id="signal"></strong><em>Signal</em></div>
 ${game.options.map((j) => `<button data-act="cell:${j}" class="card"><div><i class="avatar a${j}"></i><b>${icon('signal')}${cells[j].cost}</b></div><span>${cells[j].name.replace('phage', '<wbr>phage')}</span><em>${cells[j].role}</em></button>`).join('')}
 <button data-act="protect" class="card special" title="${s.effect}"><div>${icon('shield')}<b id="cool"></b></div><span>${s.guard}</span><em>Local defense</em></button>
 </div></div></div>`
  canvas.onpointerdown = (e) => {
    if (paused || game.over || e.button !== 0) return
    if (view === 2) {
      camera(0)
      return
    }
    const p = world.pick(e.clientX, e.clientY)
    if (!p) return
    if (acting !== null) {
      const unit = game.deploy(acting, p.x, p.z)
      if (!unit) {
        toast(game.units.length >= 12 ? 'All 12 response slots are occupied' : 'Waiting for more signal')
        return
      }
      selected = unit
      acting = null
      firstOrder = true
    } else if (p.near) {
      selected = selected === p.near ? null : p.near
      sound('click')
    } else if (selected) {
      game.order(selected, p.x, p.z)
      sound('deploy')
    } else toast('Select a defender card first')
    world.clear()
    hud()
  }
  canvas.onpointermove = (e) => {
    if (acting !== null || selected) world.hover(e.clientX, e.clientY)
    else world.clear()
  }
  canvas.onwheel = (e) => world.zoom(-Math.sign(e.deltaY) * 0.07)
  hud()
  world.update(0, null)
}
function responseMenu() {
  paused = true
  ambience(false)
  sound('pulse')
  const choices = ['recruitment']
  if (game.options.includes(0)) choices.push('complement')
  if (game.options.includes(2)) choices.push('antibodies')
  choices.push('repair')
  modal(
    'Reinforcements',
    `<div class="kicker">First wave cleared</div><p>Choose one response for the rest of this mission.</p>
 ${choices
   .map((key) => {
     const [label, info, effect] = responses[key]
     return `<button class="reinforce" data-act="reinforce:${key}"><span><b>${label}</b><br>${info}<br><strong>${effect}</strong></span>${icon('right')}</button>`
   })
   .join('')}`,
  )
  dialog.querySelector('[data-act=close]').remove()
}
function chooseResponse(key) {
  if (!game.reinforce(key)) return
  sound('heal')
  close()
  hud()
  toast(responses[key][0] + ' · ' + responses[key][2])
  const cost = $('[data-act="cell:2"] b')
  if (cost) cost.innerHTML = icon('signal') + game.cost(2)
}
function event(name, a, b) {
  if (host && name === 'deploy') host.energy = Math.max(0, host.energy - 1.1)
  world.event(name, a, b)
  if (name === 'response') {
    responseMenu()
    return
  }
  if (name === 'win' || name === 'lose') {
    finish(name === 'win')
    return
  }
  if (name === 'wave' && game.wave > 1)
    toast('Wave ' + game.wave + ' · ' + game.site.threats.map((k) => germs[k][0]).join(' + '))
  if (name === 'infection') toast('Infected tissue · send killer T cells')
  if (['hit', 'deploy', 'kill', 'heal'].includes(name)) sound(name)
  if (name === 'expire' && selected === a) {
    selected = null
    world.clear()
  }
}
function finish(win) {
  paused = true
  ambience(false)
  sound(win ? 'win' : 'lose')
  const score = Math.ceil(game.integrity)
  if (win) {
    prefs.scores[site] = Math.max(score, prefs.scores[site] || 0)
    save()
  }
  if (host?.active) {
    const condition = beacons[site].condition
    resolve(host, win, score, game.sent)
    saveHost(host)
    modal(
      win ? 'Infection contained' : 'Defense failed',
      `<div class="kicker">${condition}</div>
    <div class="score"><div><strong>${Math.ceil(host.body)}</strong>Body</div><div><strong>${Math.ceil(host.immune)}</strong>Immune</div><div><strong>${Math.ceil(host.energy)}</strong>Energy</div></div><p>${win ? game.site.lesson : 'Sami is weakened. Rest, refuel and try a different response.'}</p>
    <p>${host.cleared.length} of 6 beacons restored. ${host.cleared.length === 6 ? 'Return to the ranger station.' : ''}</p>
    ${btn('return', 'next', host.lost ? 'Patrol report' : 'Return to trail', 'primary')}`,
    )
    dialog.querySelector('[data-act=close]').remove()
    return
  }
  const complete = count() === 6
  modal(
    win ? (complete ? 'Body defended' : 'Site secured') : 'Tissue lost',
    `<div class="kicker">${game.site.name} &nbsp; · &nbsp; ${game.difficulty}</div>
 <div class="score"><div><strong>${score}%</strong>Tissue</div><div><strong>${game.cleared}</strong>Cleared</div><div><strong>${game.sent}</strong>Orders</div></div>
 <p>${win ? game.site.lesson : game.site.info}</p>
 ${win && !complete ? btn('continue', 'next', 'Next mission', 'primary') : btn('retry', 'reset', 'Play again', 'primary')}
 ${btn('atlas', 'map', 'Body map')}${btn('home', 'back', 'Main menu')}`,
  )
  dialog.querySelector('[data-act=close]').remove()
}
function hud() {
  if (!game) return
  const set = (id, text) => {
    if ($(id).textContent !== text) $(id).textContent = text
  }
  if (host)
    set(
      '.linkStatus',
      Math.ceil(host.body) +
        ' HP · ' +
        Math.floor(host.energy) +
        ' energy · ' +
        host.temperature.toFixed(1) +
        '°C' +
        (host.boost ? ' ↑' : ''),
    )
  set('#hp', Math.ceil(game.integrity) + '%')
  $('#health').style.width = game.integrity + '%'
  set('#signal', String(Math.floor(game.signal)))
  const waiting =
    !game.queue.length && !game.enemies.length && game.wave > 0 && game.wave < game.site.waves
  set(
    '#wave',
    waiting
      ? 'Next wave in ' + Math.ceil(game.until) + 's'
      : 'Wave ' + pad(game.wave || 1) + ' / ' + pad(game.site.waves),
  )
  set('#cool', game.guard ? 'Active' : game.cooldown ? Math.ceil(game.cooldown) + 's' : 'Ready')
  for (let j of game.options) {
    let b = $('[data-act="cell:' + j + '"]')
    b.title = cells[j].desc
    b.disabled = game.cost(j) > game.signal || game.units.length >= 12
    b.classList.toggle('chosen', j === acting)
  }
  $('.special').disabled = game.cooldown > 0
  $('.special').classList.toggle('chosen', game.guard > 0)
  let hint =
    view === 2
      ? 'Bloodstream · Tap the scene to return'
      : acting !== null
        ? 'Tap tissue to route ' + cells[acting].name.toLowerCase() + ' here'
        : selected
          ? cells[selected.type].name + ' selected · Tap to redirect'
          : !firstOrder
            ? 'Select ' +
              (game.options.includes(0) ? 'a neutrophil' : 'an antibody') +
              ' below to defend the tissue'
            : game.guard
              ? game.site.guard + ' active'
              : 'Select a defender or recruit another'
  set('#hint', hint)
}
function camera(i) {
  view = i
  world.view(view)
  $('[data-act=view] span').textContent = ['Tactical', 'Cell view', 'Bloodstream'][view]
  hud()
}
function recruit(j) {
  if (!game.options.includes(j) || game.cost(j) > game.signal) return
  if (view !== 0) camera(0)
  selected = null
  acting = acting === j ? null : j
  world.clear()
  hud()
}
function action(act) {
  const [key, arg] = act.split(':'),
    n = Number(arg)
  switch (key) {
    case 'reinforce':
      chooseResponse(arg)
      break
    case 'home':
      home()
      break
    case 'audio':
    case 'pref': {
      let k = arg || 'sound'
      prefs[k] = !prefs[k]
      save()
      setSound(prefs.sound)
      if ($('[data-act=audio]'))
        $('[data-act=audio]').outerHTML = small(
          'audio',
          prefs.sound ? 'sound' : 'mute',
          prefs.sound ? 'Mute sound' : 'Enable sound',
        )
      if (renderer) {
        resize(prefs.quality)
        if (game && paused) world.update(0, selected)
        if (mode === 'roam' && dialog.open) world.update(0, 0)
      }
      if (key === 'pref') options()
      break
    }
    case 'difficulty': {
      let levels = ['Relaxed', 'Normal', 'Severe']
      prefs.difficulty = levels[(levels.indexOf(prefs.difficulty) + 1) % 3]
      save()
      options()
      if (mode === 'atlas') choose(site)
      break
    }
    case 'full':
      ;(document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => toast('Fullscreen unavailable'))
      break
    case 'host':
      world.dispatch(arg)
      break
    case 'return':
      if (host) saveHost(host)
      story()
      break
    case 'start':
      {
        const h = loadHost()
        story(h?.won || h?.lost)
      }
      break
    case 'mapBack':
      atlas(site)
      break
    case 'brief':
      briefing(site)
      break
    case 'atlas':
      atlas(game ? site : nextSite())
      break
    case 'guide':
    case 'neutro':
      guide()
      break
    case 'item':
      item(n)
      break
    case 'next':
    case 'prev':
      item(guideIndex + (key === 'next' ? 1 : -1))
      break
    case 'science':
      science()
      break
    case 'site':
      choose(n)
      break
    case 'layer':
      $('[data-act=layer] span').textContent = world.layer()
      break
    case 'focus':
      $('[data-act=focus]').classList.toggle('chosen', world.toggle())
      break
    case 'settings':
      options()
      break
    case 'close':
      close()
      break
    case 'launch':
    case 'retry':
      launch(site)
      break
    case 'continue':
      briefing(nextSite())
      break
    case 'cell':
      recruit(n)
      break
    case 'pause':
      pause()
      break
    case 'help':
      paused = true
      ambience(false)
      help()
      break
    case 'protect':
      if (game.protect()) toast(game.site.effect)
      break
    case 'speed':
      speed = speed === 1 ? 2 : speed === 2 ? 0.5 : 1
      $('[data-act=speed]').textContent = speed + '×'
      break
    case 'view':
      camera((view + 1) % 3)
      break
  }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]')
  if (!b) return
  if (b.dataset.act !== 'audio') sound('click')
  action(b.dataset.act)
})
dialog.oncancel = (e) => {
  e.preventDefault()
  if (!game?.offered || game.response) close()
}
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (dialog.open) {
    if (e.code === 'Space' && game && !game.over && dialog.querySelector('[data-act=retry]')) {
      e.preventDefault()
      close()
    }
    return
  }
  if (game) {
    if (e.code === 'Space') {
      e.preventDefault()
      pause()
    }
    if (e.key === 'Escape') {
      if (selected || acting !== null) {
        selected = null
        acting = null
        world.clear()
        hud()
      } else pause()
    }
    if ('1234'.includes(e.key)) recruit(+e.key - 1)
    if (e.code === 'KeyQ') action('protect')
    if (e.code === 'KeyC') action('view')
  } else if (e.key === 'Escape' && mode === 'roam') world.dispatch('pause')
  else if (e.key === 'Escape' && host) story()
  else if (e.key === 'Escape' && mode !== 'home') home()
  else if (mode === 'guide' && e.key.startsWith('Arrow')) action(e.key === 'ArrowLeft' ? 'prev' : 'next')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game && !dialog.open) pause()
  if (document.hidden && mode === 'roam' && !dialog.open) world.dispatch('pause')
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
    resize(prefs.quality)
    if (game && paused) world.update(0, selected)
    if (mode === 'roam' && dialog.open) world.update(0, 0)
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
let previous = 0,
  lastHud = 0
function loop(ms) {
  const t = ms * 0.001,
    dt = Math.min(0.18, t - previous)
  previous = t
  if (mode === 'home') motes(t)
  else if (mode === 'battle') {
    if (!paused) {
      let left = dt * speed
      while (left > 0 && !game.over && !paused) {
        let step = Math.min(left, 0.05)
        if (host) battleVitals(host, game, step)
        game.tick(step)
        left -= step
      }
      world.update(dt * speed, selected)
      if (t - lastHud > 0.1) {
        hud()
        lastHud = t
      }
    }
  } else if (mode !== 'roam' || !dialog.open) world?.update(t, dt)
  requestAnimationFrame(loop)
}
window.addEventListener('pagehide', () => {
  if (host) saveHost(host)
})
window.addEventListener('resize', size)
size()
home()
requestAnimationFrame(loop)
