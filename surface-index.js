// A front projection of the atlas in the exact units used by the camera.
// Keep this index separate from the simulation so loading a mesh cannot
// change outcomes, travel time, replay, or save coordinates.
export function surfaceIndex(surface, density=5){
  const cols=density*178,rows=density*370
  const mask=new Uint8Array(cols*rows)
  const {pos,indices}=surface
  const x=k=>(pos[3*k]+89)*density-.5,z=k=>(pos[3*k+2]+188)*density-.5
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j],b=indices[j+1],c=indices[j+2]
    const ax=x(a),ay=z(a),bx=x(b),by=z(b),cx=x(c),cy=z(c)
    const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay
    const det=dx*ey-dy*ex
    if(Math.abs(det)<1e-8)continue
    const lo=Math.max(0,Math.ceil(Math.min(ax,bx,cx)))
    const hi=Math.min(cols-1,Math.max(ax,bx,cx))
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)))
    const bottom=Math.min(rows-1,Math.max(ay,by,cy))
    for(let y=top;y<=bottom;y++)for(let u=lo;u<=hi;u++){
      const f=((u-ax)*ey-(y-ay)*ex)/det
      const g=((y-ay)*dx-(u-ax)*dy)/det
      if(f>=-1e-7&&g>=-1e-7&&f+g<=1.0000001)mask[y*cols+u]=255
    }
  }
  const boundary=[]
  for(let j=cols;j<mask.length-cols;j++)
    if(mask[j]&&(!mask[j-1]||!mask[j+1]||!mask[j+cols]||!mask[j-cols]))
      boundary.push((j%cols+.5)/density-89,(Math.floor(j/cols)+.5)/density-188)
  if(!boundary.length)throw Error('Empty atlas surface')
  function contains(x,z){
    const u=Math.floor((x+89)*density),v=Math.floor((z+188)*density)
    return u>=0&&u<cols&&v>=0&&v<rows&&mask[v*cols+u]===255
  }
  function constrain(p){
    if(contains(...p))return p
    let best=Infinity,k=0
    for(let j=0;j<boundary.length;j+=2){
      const d=(p[0]-boundary[j])**2+(p[1]-boundary[j+1])**2
      if(d<best){k=j;best=d}
    }
    return [boundary[k],boundary[k+1]]
  }
  return {cols,rows,mask,contains,constrain}
}
