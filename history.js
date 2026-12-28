// History lives inside the local simulation save. Only copy fields used by the journal.
const hours = 7 * 24
const limit = 300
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

function sample(s) {
  const row = { time: s.time }
  for (const key of Object.keys(meters)) row[key] = score(s[key])
  if (Array.isArray(s.pools)) row.pools = s.pools.slice(0, 16).map(score)
  return row
}

function entry(e) {
  return {
    time: e.time,
    at: Number.isInteger(e.at) ? e.at : -1,
    kind: typeof e.kind === 'string' ? e.kind.slice(0, 32) : 'note',
    text: e.text.slice(0, 400),
  }
}

export function recordHistory(s) {
  if (!validTime(s.time)) return
  const old = s.history
  if (old?.version !== 1 || !Array.isArray(old.samples) || !Array.isArray(old.events))
    s.history = { version: 1, samples: [], events: [] }
  const { samples, events } = s.history
  const last = samples.at(-1)
  if (!last || (s.time % 60 === 0 && s.time > last.time)) samples.push(sample(s))
  if (samples.length > hours) samples.splice(0, samples.length - hours)

  // The live log is newest first. Include new orders even when paused, and preserve
  // repeated messages at the same minute across JSON save and resume.
  const log = Array.isArray(s.log) ? s.log : []
  const since = events.at(-1)?.time ?? -1
  let seen = 0
  while (seen < events.length && events[events.length - 1 - seen]?.time === since) seen++
  let count = 0
  while (count < log.length && log[count]?.time >= since) count++
  for (let i = count - 1; i >= 0; i--) {
    const e = log[i]
    if (e.time === since && seen-- > 0) continue
    if (validTime(e.time) && e.time <= s.time && typeof e.text === 'string') events.push(entry(e))
  }
  if (events.length > limit) events.splice(0, events.length - limit)
}

function journal(s) {
  recordHistory(s)
  return {
    version: 1,
    samples: s.history.samples.filter((r) => validTime(r?.time)).map(sample),
    events: s.history.events.filter((e) => validTime(e?.time) && typeof e.text === 'string').map(entry),
  }
}

function date(time) {
  const pad = (n) => String(n).padStart(2, '0')
  return 'Day ' + (Math.floor(time / 1440) + 1) + ' · ' +
    pad(Math.floor(time / 60) % 24) + ':' + pad(time % 60)
}

const escape = (str) => str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function graph(rows, key) {
  const first = rows[0].time
  const last = rows.at(-1)
  const span = last.time - first
  const values = rows.map((r) => r[key])
  const x = (r) => span ? Math.round(300 * (r.time - first) / span) : 0
  const y = (r) => 60 - r[key] * 0.6
  const points = rows.map((r) => x(r) + ',' + y(r).toFixed(1)).join(' ')
  return `<figure style="margin:0;padding:10px;border:1px solid #829cb866;border-radius:10px">
    <figcaption style="display:flex;justify-content:space-between;gap:8px">${meters[key]} <b>${last[key]}</b></figcaption>
    <svg viewBox="-4 -5 308 70" aria-hidden="true" style="display:block;width:100%;height:auto;color:#59d9c2">
      <path d="M0 0H300 M0 30H300 M0 60H300" stroke="currentColor" opacity=".3" stroke-dasharray="3 4"/>
      <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2.5"/>
      <circle cx="${x(last)}" cy="${y(last)}" r="3.5" fill="currentColor"/>
    </svg>
    <small>Start ${values[0]} · Low ${Math.min(...values)} · High ${Math.max(...values)}</small>
  </figure>`
}

export function historyHTML(s) {
  const { samples, events } = journal(s)
  const keys = Object.keys(meters)
  const charts = samples.length ? `
    <p>${date(samples[0].time)} — ${date(samples.at(-1).time)}</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:10px">
      ${keys.map((key) => graph(samples, key)).join('')}
    </div>
    <details style="margin:14px 0">
      <summary style="cursor:pointer">Read hourly values</summary>
      <div tabindex="0" role="region" aria-label="Hourly resource values" style="overflow:auto;max-height:14rem">
        <table style="white-space:nowrap;border-spacing:10px;text-align:right;font-size:13px">
          <thead><tr><th scope="col">Time</th>${keys.map((k) => '<th scope="col">' + meters[k] + '</th>').join('')}</tr></thead>
          <tbody>${samples.reverse().map((r) => '<tr><th scope="row">' + date(r.time) + '</th>' +
            keys.map((k) => '<td>' + r[k] + '</td>').join('') + '</tr>').join('')}</tbody>
        </table>
      </div>
    </details>` : ''
  return `<section aria-label="Resource history">
    <p>Up to seven days of hourly readings. Each graph shows a game score from 0 to 100 and the latest recorded value.</p>
    ${charts}
    <h3>Recent events</h3>
    <p>Newest first · Up to ${limit} entries</p>
    <ol style="list-style:none;padding:0;overflow-wrap:anywhere">
      ${events.reverse().map((e) => `<li style="padding:9px 0;border-top:1px solid #829cb844">
        <small style="display:block;color:#85dcd1">${date(e.time)}</small>${escape(e.text)}</li>`).join('')}
    </ol>
    ${events.length ? '' : '<p>No events recorded yet.</p>'}
  </section>`
}

export function exportHistory(s) {
  const file = new Blob([JSON.stringify(journal(s))], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'sami-history-day-' + (Math.floor(s.time / 1440) + 1) + '.json'
  document.body.append(link)
  try {
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
}
