import { T, sphere, software } from './graphics.js'
import { floorY,clamp } from './geography.js'

// Ground shadows, pockets of irritated tissue, and temporary membranes all
// follow the displayed positions. They never participate in picking.
export function contactLight(scene){
  const clock={value:0}
  const matrix=new T.Object3D()
  const color=new T.Color()
  function pool(g,n,vertex,fragment){
    const uniforms={clock}
    const vars='uniform float clock; varying vec3 k,local,N,eye;\n'
    const m=new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,
      vertexShader:vars+`
        void main(){
          k=instanceColor;local=position;
          vec3 p=position;
          ${vertex}
          vec4 v=modelViewMatrix*instanceMatrix*vec4(p,1.);
          N=normalMatrix*mat3(instanceMatrix)*normal;
          eye=-v.xyz;
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:vars+'void main(){\n'+fragment+'\n#include <colorspace_fragment>\n}'
    })
    const o=new T.InstancedMesh(g,m,n)
    o.frustumCulled=false
    o.renderOrder=-1
    o.count=0
    scene.add(o)
    return o
  }
  const ground=pool(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),160,'',`
    float d=length(local.xz);
    if(d>1.) discard;
    vec3 c=vec3(.008,.001,.009);
    float a=exp(-d*d*5.)*(1.-smoothstep(.7,1.,d))*k.y;
    if(k.x>.5){
      vec2 q=local.xz;
      float arc=atan(q.y,q.x);
      float r=d*(1.+.075*sin(7.*arc+clock*.55)+.06*cos(11.*arc-2.*d));
      float breath=.5+.5*sin(clock*2.6-8.*r+k.z);
      float threads=pow(abs(sin(12.*arc+2.*sin(arc*5.+r*7.))),14.);
      c=mix(vec3(.13,.002,.036),vec3(.95,.11,.034),breath*(.28+.69*threads));
      a=k.y*(1.-smoothstep(.21,.93,r))*(.57+.24*breath+.18*threads);
    }
    gl_FragColor=vec4(c,a);
  `)
  const shell=pool(sphere(software?14:24),48,`
    float ripple=sin(p.x*8.+clock*1.3)*cos(p.z*9.-clock+p.y*4.);
    p*=1.+.054*ripple;
    p.y*=.93;
  `,`
    vec3 n=normalize(N);
    float edge=pow(1.-max(0.,dot(n,normalize(eye))),2.);
    float wave=.5+.5*cos(10.*local.y+clock*3.+k.z);
    float seam=sin(local.z*21.+sin(local.x*17.+clock)+local.y*9.);
    float glint=pow(max(0.,dot(n,normalize(vec3(-.5,.58,.8)))),24.);
    vec3 c=mix(vec3(.91,.30,.058),vec3(.046,.79,.92),k.x);
    c+=vec3(.5,.65,.68)*(glint+.25*wave);
    gl_FragColor=vec4(c,k.y*(.025+.76*edge+.26*glint+.13*wave*pow(abs(seam),16.)));
  `)
  shell.renderOrder=4
  let fade=0
  function add(o,[x,z],h,r,mode,strength,seed){
    if(!fade||o.count>=o.instanceMatrix.count)return
    matrix.position.set(x,floorY(x,z)+h,z)
    matrix.scale.setScalar(r)
    matrix.updateMatrix()
    o.setMatrixAt(o.count,matrix.matrix)
    o.setColorAt(o.count++,color.setRGB(mode,strength*fade,seed))
  }
  return {
    begin(t,d){clock.value=t;fade=clamp((46-d)/22,0,1);ground.count=shell.count=0},
    shadow(q,r){add(ground,q,.36,1.55*r,0,.68,0)},
    pocket(q,f){
      const strength=clamp(f.mass/32,.16,1)
      add(ground,q,.4,1.26+strength,1,.55+.29*strength,f.phase||0)
      if(f.pressure>.1){
        const t=.5+.5*Math.sin(clock.value*4.3+(f.phase||0))
        add(shell,q,.82,.61+.38*t,0,.21+.68*(1-t),f.phase||0)
      }
    },
    relief(q,h,r,id){add(shell,q,h,r*1.36,1,.96,id)},
    finish(){
      for(const o of [ground,shell]){
        o.visible=o.count>0
        if(o.visible){
          o.instanceMatrix.needsUpdate=true
          o.instanceColor.needsUpdate=true
        }
      }
    }
  }
}
