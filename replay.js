// Browse recorded readings only. Never advance the simulation or modify its save.
const meters = {
  body: 'Body',
  immune: 'Immune readiness',
  recovery: 'Recovery',
  energy: 'Energy',
  oxygen: 'Oxygen delivery',
  water: 'Hydration',
  nutrition: 'Nutrients',
  marrow: 'Marrow',
}
const validTime = (n) => Number.isSafeInteger(n) && n >= 0
const score = (n) => Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0

function date(time) {
  const pad = (n) => String(n).padStart(2, '0')
  return 'Day ' + (Math.floor(time / 1440) + 1) + ' · ' +
    pad(Math.floor(time / 60) % 24) + ':' + pad(time % 60)
}

const escape = (str) => str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function readings(s) {
  const rows = s?.history?.samples
  return Array.isArray(rows) ? rows.slice(-168).filter((r) => validTime(r?.time)) : []
}

function frame(s, rows, index) {
  const now = rows[index]
  const before = rows[index - 1]
  const events = Array.isArray(s.history.events) ? s.history.events.slice(-300) : []
  const start = before ? before.time + 1 : Math.max(0, now.time - 59)
  const recent = events.filter((e) =>
    validTime(e?.time) && e.time >= start && e.time <= now.time && typeof e.text === 'string')
  const bars = Object.entries(meters).map(([key, title]) => {
    const value = score(now[key])
    const delta = before ? value - score(before[key]) : null
    const change = delta === null ? '—' : (delta > 0 ? '+' : '') + delta
    return `<div style="display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:5px 10px">
      <span>${title}</span><b>${value}</b>
      <span style="min-width:3em;text-align:right;color:${delta < 0 ? '#ffb698' : '#89e0d0'}">${change}</span>
      <span aria-hidden="true" style="grid-column:1/-1;height:4px;border-radius:2px;background:#829cb844">
        <span style="display:block;height:100%;background:#59d9c2;border-radius:2px;width:${value}%"></span>
      </span>
    </div>`
  }).join('')
  return `<h3>${date(now.time)}</h3>
    <p>${before ? 'Scores and changes since ' + date(before.time) : 'First available scores'} · Scale 0–100</p>
    <div style="display:grid;gap:12px;font-variant-numeric:tabular-nums">${bars}</div>
    <h3>Events in this interval</h3>
    <p>${date(start)} – ${date(now.time)}</p>
    ${recent.length ? '<ol style="padding:0;list-style:none;overflow-wrap:anywhere">' +
      recent.map((e) => `<li style="padding:8px 0;border-top:1px solid #829cb844">
        <small style="display:block;color:#85dcd1">${date(e.time)}</small>${escape(e.text.slice(0, 400))}</li>`).join('') +
      '</ol>' : '<p>No saved events for this interval.</p>'}`
}

export function replayHTML(s) {
  const rows = readings(s)
  if (!rows.length) return '<p>No readings yet. Let the simulation run to record its first reading.</p>'
  const i = rows.length - 1
  return `<section aria-label="Recorded history">
    <p>Browse saved hourly readings without changing the live simulation.</p>
    <label for="historyScrub">Recorded time</label>
    <input type="range" id="historyScrub" min="0" max="${i}" step="1" value="${i}"
      aria-valuetext="${date(rows[i].time)}" aria-controls="historyFrame" ${i ? '' : 'disabled'}
      style="width:100%;height:40px;accent-color:#59d9c2;margin:0">
    <div style="display:flex;justify-content:space-between;flex-wrap:wrap">
      <small>${date(rows[0].time)}</small><small>${i ? date(rows[i].time) : 'Next reading on the hour'}</small>
    </div>
    <div id="historyFrame">${frame(s, rows, i)}</div>
  </section>`
}

export function updateReplay(s, el) {
  const rows = readings(s)
  const panel = el.ownerDocument.getElementById('historyFrame')
  if (!panel || !rows.length) return
  const i = Math.max(0, Math.min(rows.length - 1, Math.round(Number(el.value)) || 0))
  el.setAttribute('aria-valuetext', date(rows[i].time))
  panel.innerHTML = frame(s, rows, i)
}
