// Shading in atlas space locks creases, fibres and cell boundaries to tissue
// even when the camera turns or the anatomical relief changes height.
export const tissueLight=`
  uniform float micro,clock,watch;
  uniform vec4 signals[9];
  vec2 tissueSeed(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.xx+a.yz)*a.zy);
  }
  vec3 tissue(vec3 c,vec3 point,vec3 N,float rim){
    vec2 x=point.xz;
    vec2 q=x*1.06+.36*sin(x.yx*.78+sin(x*.64));
    q+=.082*sin(3.1*x.yx+sin(x*1.8));
    #if HEART
      q=mat2(.84,.54,-.54,.84)*q;
      q=vec2(q.x*3.3+.57*sin(q.y),q.y*.31);
    #elif GUT
      q*=vec2(1.25,1.85);
    #elif LUNG
      q*=1.18;
    #elif SHELL
      q*=1.64;
    #endif
    vec2 origin=floor(q);
    vec2 uv=fract(q);
    vec2 offset=vec2(0.);
    float first=5.,second=5.,seed=0.;
    for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
      vec2 ij=vec2(float(k),float(j));
      vec2 noise=tissueSeed(origin+ij);
      vec2 v=ij+.09+.82*noise-uv;
      float d=dot(v,v);
      if(d<first){second=first;first=d;offset=v;seed=noise.x;}
      else second=min(d,second);
    }
    float gap=sqrt(second)-sqrt(first);
    float wall=smoothstep(.0,.098,gap);
    vec2 center=offset+vec2(seed-.5,.48-seed)*.18;
    float nucleus=dot(center*vec2(1.2,.82),center*vec2(1.2,.82));
    float relief=wall*.14+.42*exp(-first*4.)+.08*exp(-nucleus*35.);
    vec3 normal=normalize(vec3(-dFdx(relief),-dFdy(relief),.016+length(fwidth(q))));
    float light=max(0.,dot(normal,normalize(vec3(-.45,.57,.73))));
    float shine=pow(max(0.,dot(normal,normalize(vec3(-.27,.36,.89)))),14.);
    float detail=1.-smoothstep(.12,.52,length(fwidth(q)));
    float grain=tissueSeed(floor(x*37.)).x-.5;
    float border=exp(-gap*28.);
    vec3 ink=c*vec3(.57,.47,.61);
    #if SHELL
      ink=mix(c,vec3(.21,.052,.057)*(.57+.43*abs(N.z)),.92);
      float dermal=sin(13.*x.x+2.1*x.y+sin(x.y)+1.2*sin(.76*x.x+5.*x.y));
      ink*=1.+.082*dermal;
    #endif
    #if LUNG
      ink*=.42+.53*wall;
      ink*=.63+.37*smoothstep(.04,.24,first);
      ink=mix(ink,vec3(.33,.035,.07),border*.8);
    #endif
    #if BRAIN
      ink*=.88+.12*sin(x.x*2.+.75*x.y+sin(x.y*1.4)*2.);
    #endif
    float stains=.56*exp(-nucleus*49.);
    vec2 fine=x*7.4+.6*sin(x.yx*6.);
    vec2 radial=fract(fine)-.5;
    float beads=exp(-dot(radial,radial)*23.)*tissueSeed(floor(fine)).y;
    ink*=1.+.42*beads*(1.-smoothstep(.4,1.,length(fwidth(fine))));
    vec3 cytoplasm=ink*(.51+.53*light+.2*seed+.14*grain);
    cytoplasm+=vec3(.067,.039,.057)*shine;
    cytoplasm=mix(cytoplasm,vec3(.089,.018,.093),stains);
    cytoplasm+=ink*(.26*border-.24*(1.-wall));
    float wave=sin(.85*x.y+.47*x.x+1.6*sin(x.x+clock*.23)+clock*.47);
    cytoplasm+=vec3(.016,.012,.021)*pow(max(0.,wave),8.);
    // Subsurface scattering along cell walls and a thin wet film.
    float film=pow(max(0.,dot(normal,normalize(vec3(.42,.26,.89)))),22.);
    float fringe=exp(-gap*11.)*(.62+.38*sin(x.y*9.+x.x*6.+clock*.6));
    cytoplasm+=vec3(.035,.046,.055)*film+vec3(.05,.015,.012)*fringe;
    vec3 color=mix(ink,cytoplasm,detail)*(.58+.32*watch);
    vec2 response=vec2(0.);
    for(int i=0;i<9;i++){
      vec4 s=signals[i];
      vec2 d=x-s.xy+.27*sin(x.yx*2.+seed*2.);
      response+=s.zw*(1.-smoothstep(1.,85.,dot(d,d)));
    }
    float beat=.5+.5*sin(7.*clock-x.y*.9+sin(x.x));
    float flare=min(1.,response.x);
    float lesion=smoothstep(.18,.86,response.y*(.53+.56*seed+.17*wave));
    color*=vec3(1.+flare*(.26+.17*beat),1.-.36*flare,1.-.29*flare);
    color+=vec3(.15,.022,.006)*fringe*flare;
    color=mix(color,vec3(.07,.012,.036)*(.56+.71*light),lesion*.83);
    return color;
  }
`
