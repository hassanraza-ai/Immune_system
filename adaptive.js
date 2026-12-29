// Aggregate activity scores for gameplay. Memory is indexed by recognized
// target, and the two lineages have independent, bounded decay clocks.
export function remember(s,key) {
  s.recall ??= {}
  const before = s.recall[key]
  const strength = Math.min(5,1+(before?.encounters||0))
  s.recall[key] = {
    encounters:strength,
    bUntil:s.time+1440*(20+10*strength),
    tUntil:s.time+1440*(30+15*strength),
  }
  s.memory[key]=s.recall[key].bUntil
}
export function recall(s,key) {
  const memory=s.recall?.[key]
  return { b:(memory?.bUntil ?? s.memory[key])>s.time, t:(memory?.tUntil ?? s.memory[key])>s.time }
}
const step = (value, goal, rate) => Math.min(100,Math.max(0,value+(goal-value)*rate))
export function matching(s,r,viral) {
  const prior=recall(s,r.key)
  if (r.adaptive?.key!==r.key) r.adaptive={key:r.key,helper:0,cytotoxic:0,b:0,plasma:0,igm:0,iga:0,igg:0,complement:0}
  const a=r.adaptive
  const stage=r.prime ? r.presentation||0 : 100
  const activated=!r.prime
  a.helper=step(a.helper,Math.max(0,(stage-20)*1.35),prior.t?.05:.022)
  a.cytotoxic=step(a.cytotoxic,viral && activated ? a.helper : 0,prior.t?.065:.025)
  a.b=step(a.b,stage>40 ? a.helper : 0,prior.b?.065:.025)
  a.plasma=step(a.plasma,activated ? a.b : 0,.03)
  a.igm=step(a.igm,stage>65 ? a.b*(1-a.igg/120) : 0,.033)
  a.igg=step(a.igg,a.plasma,prior.b?.05:.012)
  a.iga=step(a.iga,r.site===0 ? 0 : a.plasma,.022)
  a.complement=step(a.complement,Math.min(100,(s.regions[10].boost>s.time?55:0)+
    (viral?.1:.45)*r.load+a.igm*.36+a.igg*.25),.035)
  return a.igm*.00024+a.iga*.00045+a.igg*.00048+a.cytotoxic*.00045+a.complement*.00024
}

export function matchingRows(s,r) {
  if (!r.key) return []
  const a=r.adaptive
  const m=recall(s,r.key)
  const results=[['Memory B cells',m.b?100:0],['Memory T cells',m.t?100:0]]
  if (a?.key===r.key) results.push(['Helper T activation',a.helper],['Cytotoxic T cells',a.cytotoxic],
    ['B cell expansion',a.b],['Plasma cells',a.plasma],['IgM',a.igm],['IgG',a.igg],['Mucosal IgA',a.iga],
    ['Complement',a.complement])
  return results
}
