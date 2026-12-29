import { germs } from './data.js'
import { known } from './scouting.js'

// Abstract game rules. Each class creates a different spatial problem.
// Offensive actions cannot clear a sterile reaction.
export function resistance(r,n,m,a,t,watch){
  const family=germs[r.key][1]
  const open=r.fronts.filter(f=>f.pressure<.1).length
  if(family==='p'){
    const support=Math.min(1,(r.eosinophils||0)/45)
    return {power:.0018*r.eosinophils+.01*m+.045*a+support*.052*m,pace:.82}
  }
  if(family==='f'){
    r.anchor=Math.min(1,Math.max(0,(r.anchor??.4)+(open?.003:-.001)-Math.min(2,m)*.017))
    return {power:.125*n*(1-r.anchor*.83)+.11*m+.012*a,pace:.68+r.anchor*.26}
  }
  if(family==='v'){
    const exposed=!r.hiddenCells||watch
    return {power:(exposed?.012:0)*n+(exposed?.036:.012)*m+
      (exposed?.18:.04)*a+.25*t,pace:r.hiddenCells&&!watch?1.18:1}
  }
  const film=r.fronts.reduce((sum,f)=>sum+(f.film||0),0)/r.fronts.length
  return {power:(.217*n+.094*a)*(1-film*.67)+.128*m,pace:1+Math.min(2,open)*.13}
}
export function pressureHint(r){
  if(!known(r))return ''
  if(r.flare>0||r.pollen>0)return 'Regulate the reaction. Extra attackers can cause damage.'
  if(!r.key)return ''
  if(r.latent)return 'One early barrier action per contact. Save energy for a second front.'
  if(r.hiddenCells)return 'Concealed cells. Surveillance helps patrols find them.'
  if(r.key==='fungus')return 'Anchored patch. Send cleanup crews to loosen it.'
  if(r.key==='parasite')return 'Large target. Eosinophils and sustained support matter here.'
  if(r.fronts?.length>1)return r.fronts.filter(f=>f.pressure<.1).length+' pockets uncovered. Split your responders or flank the largest.'
  return ''
}
