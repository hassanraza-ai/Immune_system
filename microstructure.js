import {T,mesh} from './graphics.js'
import {floorY,tileSize,margin,clamp} from './geography.js'

const tau=2*Math.PI
const noise=(x,z)=>{
  const r=43758.54*Math.sin(x*119.7+z*365.13)
  return r-Math.floor(r)
}

// A shared, jittered lattice joins capillary beds across tile borders.
// Fine fibres, crypts and dendrites are decorative, never pathfinding nodes.
export function tissueTile(i,j,index){
  const positions=[],colors=[],params=[],indices=[]
  const inside=(x,z)=>index?index.contains(x,z):margin(x,z)>.3
  const color=new T.Color()
  function sweep(path,tint,radius,kind,sides=5){
    let previous=-1
    color.setHex(tint)
    for(let k=0;k<path.length;k++){
      const [x,z,y]=path[k],f=k/(path.length-1),r=radius(f)
      // Allow room for parallax above the compressed outer surface.
      const edge=1.32+r+Math.max(0,y)
      if(!inside(x,z)||!inside(x-edge,z)||!inside(x+edge,z)||!inside(x,z-edge)||!inside(x,z+edge)){
        previous=-1
        continue
      }
      const a=path[Math.max(0,k-1)],b=path[Math.min(path.length-1,k+1)]
      const dx=b[0]-a[0],dz=b[1]-a[1],dy=b[2]-a[2]
      const yaw=Math.atan2(dz,dx),u=Math.cos(yaw),v=Math.sin(yaw)
      const tilt=Math.atan2(dy,Math.hypot(dx,dz))
      const m=positions.length/3
      for(let h=0;h<sides;h++){
        const w=r*Math.cos(tau*h/sides),t=r*Math.sin(tau*h/sides)
        positions.push(x-v*w-u*t*Math.sin(tilt),floorY(x,z)+y+t*Math.cos(tilt),z+u*w-v*t*Math.sin(tilt))
        colors.push(color.r,color.g,color.b)
        params.push(kind,f,h/sides)
        if(previous>=0){
          const n=(h+1)%sides
          indices.push(previous+h,m+h,previous+n,previous+n,m+h,m+n)
        }
      }
      previous=m
    }
  }
  const samples=(n,fn)=>Array.from({length:n+1},(_,k)=>fn(k/n))
  const knot=(x,z)=>[x+3*noise(x,z),z+3*noise(z,x)]
  for(let a=0;a<2;a++)for(let b=0;b<2;b++){
    const u=i*tileSize+a*6,v=j*tileSize+b*6
    const [x,z]=knot(u,v),seed=noise(x,z)
    for(const [ex,ez] of [knot(u+6,v),knot(u,v+6)]){
      const dx=ex-x,dz=ez-z
      const arc=(f,bow)=>{
        const t=Math.sin(f*Math.PI)*(.19*Math.sin(f*tau+seed*11)+bow)
        return [x+dx*f-dz*t,z+dz*f+dx*t,.096+.046*Math.sin(tau*f)]
      }
      const red=noise(ex,z)>.41
      sweep(samples(20,f=>arc(f,.01)),red?0xb52e49:0x485895,f=>.065-.026*Math.sin(Math.PI*f),4)
      sweep(samples(14,f=>arc(f,.26)),red?0xef7370:0x759cc5,()=>.028,4)
    }
    // Cortex and dermis have different fibre arrangements.
    if(z< -159 && Math.abs(x)<18){
      for(let k=0;k<7;k++){
        const angle=k*tau/7+seed
        for(const side of [-1,1]){
          const q=angle+.37*side
          sweep(samples(7,f=>{
            const h=Math.max(0,f-.46)
            return [x+3*((f-h)*Math.cos(angle)+h*Math.cos(q)),z+3*((f-h)*Math.sin(angle)+h*Math.sin(q)),.22+.16*Math.cos(f*8+angle)]
          }),0xe8a8dd,f=>.025+.19*(1-f)**5,3)
        }
      }
    }else if(z> -46&&z< -5&&Math.abs(x)<18){
      for(let k=0;k<11;k++){
        const m=u+6*noise(x,k+z),n=v+6*noise(z,k+x)
        const h=.68+.81*noise(m,n)
        if(Math.hypot(m,n+18)<4.4)continue
        sweep(samples(7,f=>[m+.32*f*f,n+.13*Math.sin(4*f),-.24+h*f]),k%2?0xde8467:0xcd665d,
          f=>.28*(1-.35*f)*Math.sqrt(1-f**7)+.009,3,8)
      }
    }else if(Math.abs(x)>32 || z>2 || z< -125){
      const angle=seed*2.2
      for(let k=0;k<5;k++){
        sweep(samples(12,f=>[x+Math.cos(angle)*f*6+.44*Math.cos(7*f+k*.34),z+Math.sin(angle)*f*6+.28*Math.sin(8*f+k*.61),.02+.09*Math.sin(5*f+seed*3)]),
          k%2?0xf8b58d:0xce8482,f=>.009+.031*Math.sin(Math.PI*f),0,4)
      }
    }
  }
  const geo=new T.BufferGeometry()
  for(const [key,data] of [['position',positions],['color',colors],['params',params]])
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function microstructure(root){
  const tiles=new Map()
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{amount:{value:[0,0,0,0,0,0,0]},fade:{value:0},clock:{value:0},center:{value:new T.Vector2()}},
    vertexShader:`
      attribute vec3 params,color;
      varying vec3 ink,detail,N;
      varying vec2 point;
      void main(){
        N=normalMatrix*normal;ink=color;point=position.xz;detail=params;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float clock,fade,amount[7];
      uniform vec2 center;
      varying vec3 ink,detail,N;
      varying vec2 point;
      void main(){
        float a=fade*(1.-smoothstep(13.,21.,distance(point,center)));
        vec3 n=normalize(N);
        float light=.32+.75*abs(dot(n,normalize(vec3(-.52,.61,.7))));
        vec3 c=ink*light;
        float f=detail.y;
        if(detail.x>3.5){
          float pulse=pow(max(0.,sin(f*19.-clock*4.5)),14.);
          c+=ink*.75*pulse;
          a*=amount[4]*.8;
        }else if(detail.x>2.5){
          c*=.87+.13*sin(f*44.+sin(detail.z*24.)*3.);
          c+=vec3(.17,.068,.048)*smoothstep(.81,1.,f);
          a*=amount[3]*.82;
        }else a*=amount[0]*.93;
        gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }`
  })
  m.forceSinglePass=true
  let previous=''
  return ([x,z],d,t,index,amount,focus)=>{
    const u=m.uniforms
    u.center.value.set(x,z)
    u.amount.value=amount
    u.clock.value=t
    u.fade.value=clamp((51-d)/27,0,1)*(1-focus*.82)
    const a=Math.floor(x/tileSize),b=Math.floor(z/tileSize)
    const zone=u.fade.value>0?[a,b,!!index].join(','):''
    if(previous===zone)return
    previous=zone
    const keep=new Set()
    if(zone){
      for(let i=a-2;i<=a+2;i++)for(let j=b-2;j<=b+2;j++){
        const key=[i,j,!!index].join(',')
        keep.add(key)
        if(tiles.has(key))continue
        const g=tissueTile(i,j,index)
        if(!g.index.count){g.dispose();tiles.set(key,null);continue}
        const o=mesh(root,g,m)
        o.renderOrder=-5
        tiles.set(key,o)
      }
    }
    for(const [key,o] of tiles)if(!keep.has(key)){
      if(o){o.removeFromParent();o.geometry.dispose()}
      tiles.delete(key)
    }
    if(!zone)m.dispose()
  }
}
