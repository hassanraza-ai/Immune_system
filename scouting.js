import { germs } from './data.js'

// New contacts have an evidence clock. Previously identified contacts in
// older saves stay identified. Knowing the name never skips immune priming.
export function known(r) {
  return !r.key || !r.prime || r.evidence == null || r.evidence >= 60
}
export function observed(r) {
  if (!r.key) return ''
  if (known(r)) return germs[r.key][0]
  if (r.evidence < 18) return 'Unknown disturbance'
  return ({v:'Viral activity',b:'Bacterial activity',p:'Possible parasite',f:'Fungal activity'})[germs[r.key][1]]
}
export function investigate(s,r,i,watch,note) {
  if (known(r)) return
  const old = r.evidence
  r.evidence = Math.min(60,old + (watch ? 3 : 1))
  if (known(r) || old < 18 && r.evidence >= 18) {
    const text = (known(r) ? 'Identified · ' : 'First signs · ') + observed(r)
    s.discovery = {time:s.time,at:i,text}
    note(s,text,i,'discovery')
  }
}
