// All sounds are generated locally. Only a gesture handler needs to wake audio.
let context, master, bed, loop, effects
let settings={}
const volume = (key,fallback=70) => Math.max(0,Math.min(100,Number(settings[key]??fallback)||0))*.01
export function mix(settingsObject) {
  settings=settingsObject
  if(effects) effects.gain.setTargetAtTime(volume('effects'),context.currentTime,.04)
  if(bed) updateMix()
}
let enabled = true
let active = false
const last = new Map()
let noiseBuffer
const intervals = {
  impact:.6, engulf:.7, crossing:.48, clearPocket:.7,
  alarm: 0.8,
  hit: 0.075,
  step: 0.17,
  cough: 0.65,
  scratch: 0.35,
  rest: 1,
  level: 0.6,
  pickup: 0.09,
  fever: 1.2,
  splash: 0.24,
}
const tau = Math.PI * 2

function wake() {
  const Audio = window.AudioContext || window.webkitAudioContext
  if (!Audio) return false
  if (!context) {
    try {
      context = new Audio()
    } catch {
      return false
    }
    master = context.createGain()
    master.gain.value = 0.6
    effects=context.createGain()
    effects.gain.value=volume('effects')
    effects.connect(master)
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.ratio.value = 8
    limiter.knee.value = 8
    master.connect(limiter).connect(context.destination)
  }
  if (context.state !== 'running') context.resume().catch(() => {})
  return true
}

// Eight slightly different double beats. The drones complete whole cycles
// and the filtered water noise fades at the seam.
function makeLoop() {
  const rate = 24000
  const buffer = context.createBuffer(1, rate * 8, rate)
  const data = buffer.getChannelData(0)
  let slow = 0,
    fast = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const noise = Math.random() * 2 - 1
    slow += 0.025 * (noise - slow)
    fast += 0.12 * (noise - fast)
    const swell = Math.sin((tau * t) / 8)
    data[i] =
      0.018 * Math.sin(tau * 55 * t + swell) +
      0.009 * Math.sin(tau * 82.5 * t - swell) +
      (fast - slow) * (0.036 + 0.015 * swell) * Math.min(1, t * 10, (8 - t) * 10)
  }
  function drop(start, pitch, bend, level, duration) {
    const offset = Math.round(start * rate)
    for (let i = 0; i < duration * rate; i++) {
      const u = i / (duration * rate)
      data[offset + i] +=
        level *
        Math.sin(((tau * i) / rate) * (pitch + (bend * u) / 2)) *
        Math.sin(Math.PI * u) *
        Math.exp(-5 * u)
    }
  }
  for (let k = 0; k < 8; k++) {
    const beat = k + 0.08 + 0.035 * Math.sin(k * 2)
    drop(beat, 92, -65, 0.38, 0.29)
    drop(beat + 0.19, 108, -70, 0.21, 0.22)
    if (k % 3 === 0) {
      drop(beat + 0.41, 330 + 22 * k, 300, 0.049, 0.17)
      drop(beat + 0.56, 495 + 22 * k, 360, 0.031, 0.12)
    }
  }
  return buffer
}

const textures=new Map()
function texture(kind) {
  if (textures.has(kind)) return textures.get(kind)
  const sampleRate=22050
  const buffer=context.createBuffer(1,sampleRate*8,sampleRate)
  const data=buffer.getChannelData(0)
  let air=0,low=0
  for(let i=0;i<data.length;i++) {
    const t=i/sampleRate, phase=t*tau/8
    const edge=Math.min(1,t*8,(8-t)*8)
    air+=.28*(Math.random()*2-1-air)
    low+=.045*(air-low)
    if(kind==='breath') data[i]=(air-low)*.115*(.5+.5*Math.sin(phase*2))**2*edge
    if(kind==='outside') data[i]=edge*(low*.22*(1+.32*Math.sin(phase*3))+
      .019*Math.sin(t*tau*1630+4*Math.sin(phase*38))*Math.max(0,Math.sin(phase*3))**20)
    if(kind==='flow') data[i]=low*.48*edge*(.65+.29*Math.sin(phase*9))
    // Original cyclic synth pad. Whole cycles meet at the loop boundary.
    if(kind==='pad') data[i]=.039*Math.sin(tau*t*110+Math.sin(phase))+
      .021*Math.cos(tau*t*165)*(.65+.35*Math.cos(phase))+
      .015*Math.sin(tau*t*247.5)*(.5-.5*Math.cos(phase*2))
    if(kind==='tension') data[i]=(.031*Math.sin(tau*t*82.5)+.016*Math.sin(tau*t*117))*
      (.4+.6*Math.max(0,Math.cos(tau*(t-.08)))**4)
  }
  textures.set(kind,buffer)
  return buffer
}
let currentView='map', lateral=0, alert=0, breathing=1, sheltered=false
let heart=0,lung=0,breach=0
export function acoustics(view,x,s,i,d=60) {
  const near=view==='life'?0:Math.min(1,90/Math.max(1,d))
  heart=i===9?near:0
  lung=(i===4?1:i===1||i===2?.55:0)*near
  breach=near*Math.min(1,(s.regions?.[i]?.wound||0)/24)
  currentView=view
  lateral=Math.max(-.82,Math.min(.82,(.033-x)*2.5))
  alert=s.alert
  breathing=1+Math.max(0,90-s.oxygen)*.008+alert*.055
  sheltered=s.inCare||['sleep','clinic','family','swim','work'].includes(s.routine)
  if(bed)updateMix()
}
function updateMix() {
  const now=context.currentTime
  const outside=currentView==='life'
  const levels={
    beat:volume('bodyVolume')*(outside?.16:.74+heart*.88+alert*.065),
    flow:volume('bodyVolume')*(currentView==='vessel'?1.75+alert*.14:outside?.12:.36+breach*.83+heart*.44),
    breath:volume('bodyVolume')*(outside?1.25:.37+lung*1.28),
    outside:volume('outdoor')*(outside?(sheltered?.23:1):.11),
    pad:volume('score',0),tension:volume('score',0)*alert/5
  }
  for(const [name,track] of Object.entries(bed)) {
    track.gain.gain.setTargetAtTime(levels[name],now,.16)
    if(track.pan)track.pan.pan.setTargetAtTime(name==='beat'?lateral:name==='flow'?-lateral*.46:0,now,.18)
    if(name==='flow')track.filter.frequency.setTargetAtTime(currentView==='vessel'?4800:750+breach*2300+heart*1200,now,.28)
    if(name==='breath')track.filter.frequency.setTargetAtTime(outside?4600:960+lung*5100,now,.28)
    if(name==='outside')track.filter.frequency.setTargetAtTime(outside&&!sheltered?4900:470,now,.15)
    if(name==='beat'||name==='tension'||name==='breath')
      track.source.playbackRate.setTargetAtTime(name==='breath'?breathing:1.14+.108*alert,now,.2)
  }
}
function syncBed() {
  if (enabled && active) {
    if (!wake() || bed) return
    bed={}
    const start=context.currentTime+.04
    for(const name of ['beat','flow','breath','outside','pad','tension']) {
      const source=context.createBufferSource()
      source.buffer=name==='beat' ? (loop ??= makeLoop()) : texture(name)
      source.loop=true
      const gain=context.createGain(),filter=context.createBiquadFilter()
      filter.frequency.value=10000
      gain.gain.value=0
      source.connect(filter).connect(gain)
      const pan=context.createStereoPanner?.()
      if(pan)gain.connect(pan).connect(master)
      else gain.connect(master)
      source.start(start)
      bed[name]={source,gain,filter,pan}
    }
    updateMix()
  } else if (bed) {
    for(const {source,gain} of Object.values(bed)) {
      gain.gain.setTargetAtTime(0,context.currentTime,.045)
      source.stop(context.currentTime+.3)
    }
    bed=null
  }
}

export function ambience(value) {
  active = Boolean(value)
  syncBed()
}

export function setSound(value) {
  enabled = Boolean(value)
  if (context) master.gain.setTargetAtTime(enabled ? 0.6 : 0, context.currentTime, 0.009)
  syncBed()
}

export function sound(name,pan=0) {
  if (!enabled || !wake()) return
  const now = context.currentTime
  const interval = intervals[name] ?? 0.035
  if (now - (last.get(name) ?? -Infinity) < interval) return
  last.set(name, now)

  const spatial=context.createStereoPanner && pan ? context.createStereoPanner():null
  if(spatial){
    spatial.pan.value=Math.max(-1,Math.min(1,pan))
    spatial.connect(effects)
  }
  const output=spatial||effects
  function tone(from, to, duration, level, delay = 0, wave = 'sine', attack = 0.006) {
    const start = now + delay
    const end = start + duration
    const osc = context.createOscillator()
    const env = context.createGain()
    osc.type = wave
    osc.frequency.setValueAtTime(from, start)
    osc.frequency.exponentialRampToValueAtTime(to, end)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(level, start + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, end)
    osc.connect(env).connect(output)
    osc.start(start)
    osc.stop(end)
  }
  // Share noise data across footsteps and other short, textured sounds.
  function rustle(from, to, duration, level, delay = 0) {
    if (!noiseBuffer) {
      noiseBuffer = context.createBuffer(1, 24000, 24000)
      const samples = noiseBuffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    const source = context.createBufferSource()
    source.buffer = noiseBuffer
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    const start = now + delay
    filter.frequency.setValueAtTime(from, start)
    filter.frequency.exponentialRampToValueAtTime(to, start + duration)
    const env = context.createGain()
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(level, start + duration * 0.13)
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    source.connect(filter).connect(env).connect(output)
    source.start(start, Math.random() * (noiseBuffer.duration - duration), duration)
  }
  function chord(notes, spacing, duration) {
    notes.forEach((hz, i) => {
      tone(hz * 0.99, hz, duration, 0.145, i * spacing, 'sine', 0.024)
      tone(hz * 2, hz * 2, duration * 0.55, 0.027, i * spacing)
    })
  }

  switch (name) {
    case 'surge':
      rustle(160,2200,.29,.21)
      tone(84,290,.24,.16)
      tone(163,49,.16,.14,.19)
      break
    case 'suture':
      rustle(1950,290,.32,.15)
      tone(470,135,.09,.055,.12)
      break
    case 'crossing':
      rustle(240,1340,.42,.23)
      rustle(1450,370,.38,.13,.17)
      tone(115,53,.27,.095,.09)
      break
    case 'engulf':
      rustle(580,155,.33,.125)
      tone(315,72,.24,.062,.025)
      break
    case 'impact':
      rustle(1200,270,.13,.1)
      tone(180,65,.12,.06)
      break
    case 'clearPocket':
      rustle(1160,2100,.29,.1)
      tone(212,470,.34,.05,.06)
      break
    case 'step':
      tone(115 + Math.random() * 18, 54, 0.14, 0.072)
      rustle(790, 280, 0.14, 0.11, 0.018)
      break
    case 'cough':
      rustle(1400, 420, 0.32, 0.38)
      tone(196, 96, 0.25, 0.092, 0.024, 'triangle')
      rustle(980, 350, 0.24, 0.24, 0.23)
      break
    case 'scratch':
      rustle(2600, 970, 0.16, 0.15)
      rustle(1250, 2900, 0.17, 0.13, 0.105)
      break
    case 'rest':
      tone(330, 329.63, 1.3, 0.081, 0, 'sine', 0.12)
      tone(220, 220, 1.5, 0.1, 0.22, 'sine', 0.16)
      break
    case 'level':
      chord([330, 440, 659.25, 880], 0.09, 0.72)
      break
    case 'pickup':
      tone(660, 670, 0.16, 0.068)
      tone(988, 996, 0.25, 0.076, 0.055)
      break
    case 'fever':
      for (const delay of [0, 0.21]) tone(125, 58, 0.29, 0.155, delay, 'triangle')
      tone(313, 285, 0.79, 0.062, 0, 'sine', 0.14)
      break
    case 'splash':
      rustle(700, 3600, 0.46, 0.26)
      tone(320, 780, 0.21, 0.078, 0.04)
      tone(540, 1050, 0.16, 0.05, 0.155)
      break
    case 'click':
      tone(970, 610, 0.067, 0.095)
      tone(410, 320, 0.085, 0.055)
      break
    case 'deploy':
      tone(150, 65, 0.3, 0.21)
      tone(370, 740, 0.18, 0.115, 0.024, 'triangle')
      tone(880, 880, 0.28, 0.072, 0.1)
      break
    case 'hit':
      tone(245, 53, 0.115, 0.135, 0, 'triangle', 0.003)
      tone(730, 160, 0.06, 0.045)
      break
    case 'kill':
      tone(420, 74, 0.23, 0.175, 0, 'triangle')
      tone(135, 43, 0.32, 0.185, 0.035)
      tone(820, 1230, 0.1, 0.048, 0.069)
      break
    case 'win':
      chord([220, 330, 440, 554.37, 659.25, 880], 0.11, 1.35)
      break
    case 'lose':
      chord([293.66, 220, 174.61, 146.83, 73.42], 0.2, 1.55)
      break
    case 'alarm':
      for (const delay of [0, 0.235]) tone(466, 390, 0.22, 0.135, delay, 'triangle', 0.026)
      break
    case 'heal':
      chord([659.25, 880, 987.77], 0.075, 0.54)
      break
    case 'pulse':
      tone(76, 330, 0.62, 0.24, 0, 'sine', 0.052)
      tone(660, 165, 0.68, 0.09, 0.048, 'triangle', 0.04)
      break
    case 'start':
      chord([164.81, 330, 493.88, 659.25], 0.085, 0.84)
      break
  }
}
