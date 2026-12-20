import { icon } from './icons.js'
import { sites, pad } from './data.js'
import {
  newHost,
  stops,
  trails,
  lake,
  base,
  supplies,
  beacons,
  alerts,
  distance,
  alertLevel,
  objective,
  tickHost,
  resolve,
  raiseFever,
  localDefense,
  eat,
} from './host.js'
import { createRoaming } from './roaming.js'
import { sound } from './audio.js'

const key = 'immune-pinewater-v2'
const $ = (s) => document.querySelector(s)
export function loadHost() {
  try {
    let h = JSON.parse(localStorage.getItem(key))
    if (h?.session === 1 && Array.isArray(h.cleared) && h.started) return h
  } catch {}
  return null
}
export function saveHost(h) {
  if (!h) return
  try {
    localStorage.setItem(key, JSON.stringify(h))
  } catch {}
}
const meters = [
  ['Body', 'body', '#54e7b1'],
  ['Immune', 'immune', '#72dcff'],
  ['Recovery', 'capacity', '#bbabff'],
  ['Energy', 'energy', '#ffcd67'],
]
const vitalBars = (h) =>
  meters
    .map(
      ([label, k, c]) =>
        `<div class="vital" style="--tone:${c}"><span>${label}</span><i><u style="width:${h[k]}%"></u></i><b>${Math.ceil(h[k])}</b></div>`,
    )
    .join('')
const msg = (iconKey, label, action, cls = '', disabled = false) =>
  `<button data-act="host:${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${icon(iconKey)}<span>${label}</span></button>`
const mini = (action, ic, title) =>
  `<button class="small" data-act="host:${action}" title="${title}" aria-label="${title}">${icon(ic)}</button>`
function chart(c, h, goal) {
  const g = c.getContext('2d'),
    s = c.width / 100
  g.save()
  g.setTransform(s, 0, 0, s, 50 * s, 50 * s)
  const circle = (x, z, r, color) => {
    g.beginPath()
    g.arc(x, z, r, 0, 7)
    g.fillStyle = color
    g.fill()
  }
  circle(0, 0, 50, '#123d50')
  circle(0, 0, 45.5, '#afaf7a')
  circle(0, 0, 44, '#2b604f')
  g.strokeStyle = '#bbb681'
  g.lineWidth = 1.15
  for (let [i, j] of trails) {
    g.beginPath()
    g.moveTo(stops[i].x, stops[i].z)
    g.lineTo(stops[j].x, stops[j].z)
    g.stroke()
  }
  g.fillStyle = '#378ca1'
  g.beginPath()
  g.ellipse(lake.x, lake.z, lake.rx, lake.rz, 0, 0, 7)
  g.fill()
  g.fillStyle = '#ffe6a2'
  for (let [j, item] of supplies.entries())
    if (!(h.picked[j] > h.elapsed)) g.fillRect(item.x - 0.84, item.z - 0.84, 1.68, 1.68)
  stops.forEach((p, i) => {
    const selected = i === goal
    let tone = h.cleared.includes(i) ? '#50f2bd' : selected ? '#ffcb59' : '#d2eaed'
    circle(p.x, p.z, selected ? 4 : 3, '#0a1c24')
    circle(p.x, p.z, selected ? 3.1 : 2.28, tone)
    if (c.width > 400) {
      g.font = 'bold 3.6px sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = '#092327'
      g.fillText(i === 6 ? 'H' : i + 1, p.x, p.z)
    }
  })
  g.save()
  g.translate(h.x, h.z)
  g.rotate(-h.yaw)
  circle(0, 0, 3.65, '#082831')
  g.fillStyle = 'white'
  g.beginPath()
  g.moveTo(0, -4.5)
  g.lineTo(3, 2.6)
  g.lineTo(0, 1.5)
  g.lineTo(-3, 2.6)
  g.fill()
  g.restore()
  g.font = 'bold 5px sans-serif'
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.fillText('N', 0, -43.5)
  g.restore()
}
export function patrol(h, canvas, ui, { modal, toast, close, atlas, defend, home, restart, options }) {
  if (!h.started)
    h.log.push({
      at: 0,
      text: 'Station radio · A storm cut power to six beacons. Restore the lights and return home.',
    })
  h.started = true
  saveHost(h)
  ui.innerHTML = `<button class="vitals" data-act="host:control" title="Inspect body and immune status"><div class="vhead">${icon('pulse')}<b>Sami</b><em id="hostTemp"></em></div><div id="meters">${vitalBars(h)}</div></button>
 <div class="roamTop">${mini('map', 'map', 'Trail map')}${mini('pause', 'pause', 'Pause patrol')}</div>
 <button id="mapOrb" data-act="host:map" aria-label="Trail map"><canvas width="300" height="300"></canvas></button>
 <div id="waypoint"><b></b><i></i></div>
 <div class="quest"><div><em id="objective"></em><b id="destination"></b></div>${msg('next', 'Walk there', 'go', 'go')}</div>
 <div id="stick"><i></i></div>
 <div class="hostControls">${msg('shield', 'Defenses', 'control', 'defenses')}${msg('rest', 'Rest', 'rest')}${msg('food', 'Eat', 'eat')}</div>
 <div id="trailHelp">WASD to move &nbsp; · &nbsp; Shift to run &nbsp; · &nbsp; Drag to look around</div>
 <div id="heat"></div>`
  let lastPaint = -1
  const set = (q, t) => {
    let el = $(q)
    if (el && el.textContent !== t) el.textContent = t
  }
  function draw(h, goal, pos, walking, t) {
    const wp = $('#waypoint')
    wp.hidden = !!h.active || pos.z > 1 || Math.abs(pos.x) > 0.95 || pos.y > 1 || h.won
    wp.style.left = (1 + pos.x) * 50 + '%'
    wp.style.top = Math.max(innerWidth < 600 ? 23 : 11, (1 - pos.y) * 50) + '%'
    if (t - lastPaint < 0.1) return
    lastPaint = t
    const level = alertLevel(h),
      active = h.active
    chart($('#mapOrb canvas'), h, goal)
    ui.classList.toggle('danger', !!active)
    $('#heat').style.opacity = String(Math.max(0, (h.temperature - 37.5) * 0.36))
    set('#hostTemp', h.temperature.toFixed(1) + '°C')
    $('#hostTemp').classList.toggle('hot', h.temperature >= 38)
    let bars = document.querySelectorAll('#meters .vital')
    meters.forEach(([, k], i) => {
      bars[i].querySelector('b').textContent = Math.ceil(h[k])
      bars[i].querySelector('u').style.width = h[k] + '%'
    })
    const dist = Math.round(distance(h, stops[goal]))
    set('#waypoint b', dist + ' m')
    set(
      '#objective',
      active
        ? 'Alert ' + level + ' · ' + alerts[level]
        : 'Pinewater  /  ' + h.cleared.length + ' of 6 beacons',
    )
    set(
      '#destination',
      active
        ? beacons[active.index].condition + ' · ' + Math.ceil(active.load) + '%'
        : h.resting
          ? 'Resting · ' + (distance(h, base) < 4 ? 'Station' : 'Field')
          : stops[goal].name + ' · ' + dist + ' m',
    )
    set('.go span', active ? 'Respond' : walking ? 'Stop' : 'Walk there')
    set('[data-act="host:rest"] span', h.resting ? 'Get up' : 'Rest')
    set('[data-act="host:eat"] span', 'Eat · ' + h.pack)
    $('#trailHelp').hidden = h.elapsed > 17 || !!active
    if (h.elapsed < 17)
      set(
        '#trailHelp',
        h.elapsed < 8
          ? 'After the storm, restore all six beacons and return to the ranger station.'
          : 'WASD to move · Shift to run · Drag to look around',
      )
    $('[data-act="host:eat"]').disabled = !h.pack || h.energy >= 99
  }
  const world = createRoaming(h, canvas, ui, dispatch, draw)
  const save = () => saveHost(h)
  function control() {
    world.cancelNotice()
    let a = h.active,
      b = a && beacons[a.index],
      level = alertLevel(h)
    const header = `<div class="statusRow"><b>${alerts[level]} · ${h.temperature.toFixed(1)}°C</b><em>${Math.ceil(h.energy)} energy</em></div>`
    if (!a) {
      modal(
        'Host status',
        header +
          `<div class="readout">${vitalBars(h)}</div>
   <p><b>Body</b> is Sami’s health. Recovery caps how much health can return. Rest rebuilds both, especially at the station.</p><p><b>Immune health</b> affects reinforcement speed. Running, fever and battles use energy. Pick up food along the paths to refuel.</p>
   <p>When a breach appears, open Defenses to activate a local response, trigger fever or command cells directly.</p>
   ${msg('map', 'Inspect body', 'body')}${msg('book', 'Patrol log', 'log')}${msg('back', 'Return to trail', 'close', 'primary')}`,
      )
      return
    }
    const minor = a.incidental
    const activeTime = a.barrier > 0 ? ' · active ' + Math.ceil(a.barrier) + 's' : ''
    modal(
      b.condition,
      header +
        `<p>${minor ? a.story + ' Use the local defense early to clear this minor incident.' : b.event}</p>
  <div class="burden"><span>${sites[a.index].area}</span><b>Load ${Math.ceil(a.load)}%</b></div><div class="track"><div style="background:#ff9564;height:100%;width:${a.load}%"></div></div>
  <div class="choicesHost">
  <button class="toolChoice" data-act="host:local" ${a.cooldown > 0 || h.energy < b.cost ? 'disabled' : ''}><div><b>${b.tool}</b><strong>${a.cooldown > 0 ? Math.ceil(a.cooldown) + 's' : b.cost + ' energy'}</strong></div><span>${a.barrier > 0 ? b.effect + activeTime : b.benefit}</span></button>
  <button class="toolChoice" data-act="host:fever" ${a.load < 28 || a.feverWait > 0 || h.energy < 18 ? 'disabled' : ''}><div><b>Fever response</b><strong>${h.boost ? 'Active' : a.feverWait > 0 ? Math.ceil(a.feverWait) + 's' : a.load < 28 ? 'Load 28+' : '18 energy needed'}</strong></div><span>${h.boost ? 'Stronger response for ' + Math.ceil(h.boost) + 's. Launch defense now.' : 'Raises the temperature target and boosts cell deployment for 18s. Drains energy.'}</span></button></div>
  ${msg('shield', 'Command cells', 'defend', 'primary')}${msg('map', 'Locate in body', 'body')}${msg('back', 'Keep exploring', 'close', 'subtle')}`,
    )
  }
  function trailMap() {
    modal(
      'Pinewater',
      `<div class="kicker">${h.cleared.length} / 6 trail beacons restored</div><div class="mapPanel"><canvas width="600" height="600"></canvas><div>${stops.map((s, i) => `<button data-act="host:target${i}" class="${objective(h) === i ? 'selected' : ''}"><b>${i === 6 ? 'H' : i + 1}</b> ${s.name} ${h.cleared.includes(i) ? icon('check') : ''}</button>`).join('')}</div></div>
  <p>Tap a location to walk there. The white arrow marks Sami’s heading. Yellow squares are supplies. Rest at the ranger station for faster recovery.</p>
  ${msg('pulse', 'Host status', 'control')}${msg('back', 'Back to patrol', 'close', 'primary')}`,
    )
    chart($('.mapPanel canvas'), h, objective(h))
  }
  function pause() {
    modal(
      'Patrol paused',
      `<p>Restore all six beacons and bring Sami back to the ranger station. Walk under a lantern to investigate. Manage his defenses when an infection appears.</p>
  <p class="fine">WASD or arrows · Shift to run · Drag to orbit · G to navigate · M for map · I for defenses · R to rest</p>
  ${msg('play', 'Resume', 'close', 'primary')}${msg('book', 'Patrol log', 'log')}${msg('settings', 'Settings', 'settings')}${msg('reset', 'New patrol', 'restart')}${msg('back', 'Save and exit', 'home')}`,
    )
  }
  function end() {
    save()
    modal(
      h.won ? 'Patrol complete' : 'Patrol ended',
      `<div class="kicker">Pinewater · ${h.cleared.length} of 6 restored</div>
  <p>${h.won ? 'All six lights are shining again. Sami checks in with the station and the ferry crew reopens the trails.' : 'Sami ran out of strength. The rescue crew took him to safety. Next time, respond early and rest between encounters.'}</p>
  <div class="readout">${vitalBars(h)}</div>
  ${msg('reset', 'New patrol', 'new', 'primary')}${msg('back', 'Main menu', 'home')}`,
    )
    $('#dialog [data-act=close]').remove()
  }
  function dispatch(action, arg) {
    if (action.startsWith('target')) {
      const i = Number(action.slice(6))
      if (!h.active && !h.cleared.includes(i) && i < 6) h.guide = i
      close()
      world.stop()
      world.walkTo(stops[i])
      save()
      return
    }
    switch (action) {
      case 'msg':
        toast(arg)
        return
      case 'save':
        save()
        return
      case 'exposed':
        toast(
          h.active.incidental ? 'Trail incident' : beacons[h.active.index].name + ' · Exposure detected',
        )
        break
      case 'minor':
        resolve(h, true, 100, 0)
        sound('level')
        toast('Barrier restored')
        break
      case 'go':
        if (h.active) control()
        else world.navigate()
        break
      case 'map':
        trailMap()
        break
      case 'rest':
        world.stop()
        h.resting = !h.resting
        sound('rest')
        break
      case 'eat':
        if (eat(h)) {
          world.act('eat')
          sound('pickup')
          toast('Trail ration · +35 energy')
        } else toast(h.pack ? 'Energy is full' : 'Find a supply crate')
        break
      case 'local':
        if (localDefense(h)) {
          sound('heal')
          if (h.active.incidental && h.active.load < 0.1) {
            resolve(h, true, 100, 0)
            close()
            toast('Barrier restored')
            break
          }
          control()
        }
        break
      case 'fever':
        if (raiseFever(h)) {
          sound('fever')
          control()
        }
        break
      case 'control':
        control()
        break
      case 'pause':
        pause()
        break
      case 'end':
        sound(h.won ? 'win' : 'lose')
        end()
        break
      case 'log':
        modal(
          'Patrol log',
          `<div class="journal">${h.log.map((entry) => '<p><b>' + pad(Math.floor(entry.at / 60)) + ':' + pad(entry.at % 60) + '</b> ' + String(entry.text).replaceAll('&', '&amp;').replaceAll('<', '&lt;') + '</p>').join('') || '<p>No incidents yet. Head for a golden lantern.</p>'}</div>${msg('back', 'Return to patrol', 'close', 'primary')}`,
        )
        break
      case 'settings':
        options()
        break
      case 'home':
        save()
        home()
        return
      case 'restart':
        modal(
          'New patrol?',
          `<p>Replace this saved patrol? Your standalone mission scores will stay.</p>${msg('reset', 'Start over', 'new', 'primary')}${msg('back', 'Cancel', 'pause')}`,
        )
        break
      case 'new':
        restart()
        return
      case 'close':
        close()
        break
      case 'body':
        save()
        atlas(h.active?.index ?? Math.min(5, objective(h)))
        return
      case 'defend':
        if (h.active) {
          save()
          defend(h.active.index)
        }
        return
    }
    save()
  }
  if (h.won || h.lost) end()
  return {
    ...world,
    dispatch,
    dispose() {
      save()
      world.dispose()
    },
  }
}
