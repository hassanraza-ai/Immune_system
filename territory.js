import { T, software } from './graphics.js'
import { known } from './scouting.js'

// A single point cloud runs along the same splines as the tracked cohorts.
// Pre-sample the splines once instead of creating thousands of scene nodes.
export function territory(root,paths,areas){
  const lanes=paths.filter(Boolean).map(p=>p.getSpacedPoints(128))
  const n=software?360:2688
  const geometry=new T.BufferGeometry()
  const xyz=new T.BufferAttribute(new Float32Array(n*3),3)
  const colors=new T.BufferAttribute(new Float32Array(n*3),3)
  geometry.setAttribute('position',xyz)
  geometry.setAttribute('color',colors)
  for(let i=0;i<n;i++)colors.setXYZ(i,...(i%13===0?[.57,1,.84]:i%2?[.87,.13,.18]:[.19,.57,1]))
  const flow=new T.Points(geometry,new T.PointsMaterial({vertexColors:true,transparent:true,
    size:software?1.35:1.7,sizeAttenuation:false,depthWrite:false,depthTest:false,opacity:.6}))
  flow.frustumCulled=false
  flow.renderOrder=6
  root.add(flow)
  const fields=areas.slice(0,9).map(a=>{
    const material=new T.ShaderMaterial({
      uniforms:{heat:{value:0},tick:{value:0},breach:{value:0},defenders:{value:0},tint:{value:new T.Color()}},
      transparent:true,depthWrite:false,depthTest:false,
      vertexShader:`varying vec2 coord;
        void main(){coord=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
          p.xy+=coord*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec2 coord;
        uniform float heat,tick,breach,defenders;uniform vec3 tint;
        void main(){
          float a=atan(coord.y,coord.x),d=length(coord);
          float edge=.63+.068*sin(5.*a+tick)+.04*cos(9.*a-tick*.7);
          float field=1.-smoothstep(edge-.31,edge+.1,d);
          float rim=1.-smoothstep(.012,.058,abs(d-edge));
          float wall=(1.-smoothstep(.014,.048,abs(d-.85)))*step(.19,fract(a*2.4))*step(1.,defenders);
          float wound=(1.-smoothstep(.01,.085,abs(coord.x-.1*sin(coord.y*14.))))*step(abs(coord.y),.43)*breach;
          vec3 color=mix(tint,vec3(.21,1.,.79),wall);
          color=mix(color,vec3(1.,.14,.08),wound);
          gl_FragColor=vec4(color,min(.96,field*(.25+.39*heat)+rim*.8+wall+wound));
        }`
    })
    const field=new T.Mesh(new T.PlaneGeometry(2,2),material)
    field.renderOrder=7
    field.position.fromArray(a.point)
    root.add(field)
    return field
  })
  return function update(t,s,reduced,layer,arrived,zoom,prefs){
    flow.visible=!reduced && layer<3
    if(flow.visible){
      const size=prefs.quality?n:Math.min(n,672)
      geometry.setDrawRange(0,size)
      flow.material.size=Math.min(4,1.35*zoom)
      flow.material.opacity=layer===1?.87:.42
      for(let i=0;i<size;i++){
        const lane=lanes[i%lanes.length]
        let f=(i*.618034+t*(.07+.02*(i%5)+s.alert*.006))%1
        const a=i*2.4,w=.003+.002*(i%3)
        const p=lane[Math.round(128*(i%2?f:1-f))]
        xyz.setXYZ(i,p.x+w*Math.sin(a),p.y+w*Math.cos(a),p.z+.001)
      }
      xyz.needsUpdate=true
    }
    fields.forEach((field,i)=>{
      const r=s.regions[i],pressure=Math.max(r.load,r.wound,r.damage*.7,r.inflammation*.45,r.flare||0)
      field.visible=layer<=2 && pressure>.6
      if(!field.visible)return
      const u=field.material.uniforms
      u.heat.value=pressure/100
      u.tick.value=reduced?0:t*(1+pressure*.013)
      u.defenders.value=arrived[i]
      u.breach.value=Math.min(1,r.wound/12)
      u.tint.value.setHex(!known(r)?0xb175ff:r.load && !r.latent?0xff3022:r.wound||r.flare||r.pollen||r.latent?0xffab32:0x33dca1)
      field.scale.setScalar(.027+Math.sqrt(pressure)*.0065)
    })
  }
}
