// All colour constants in this stylised renderer are in display space.
// World-space shading keeps shadows and material detail stable when crossing cells.
export const vertex=`
in float paint;
in float code;
out vec3 pos;
out vec3 nor;
out vec3 col;
out vec2 tc;
flat out int kind;
flat out float seed;
uniform float clock;
uniform vec3 eye;
uniform vec2 rightXZ;
uniform float wind;
uniform float rain;
uniform float snow;
void bend(inout vec3 p,inout vec3 n,vec2 joint,float theta){
  float c=cos(theta),s=sin(theta);
  mat2 rot=mat2(c,s,-s,c);
  p.xy=rot*(p.xy-joint)+joint;
  n.xy=rot*n.xy;
}
void pose(inout vec3 p,inout vec3 n,vec3 aux){
  float t=aux.x,gait=aux.y,look=aux.z;
  int piece=int(mod(seed,32.));
  float side=piece%2==1?1.:-1.;
  float walk=clamp(gait,0.,1.);
  float run=clamp(gait-1.,0.,1.);
  bool skate=gait<-.42;
  float swing=side*sin(t)*walk;
  float knee=.14+walk*.21+max(0.,-side*cos(t))*(.57+run*.53)*walk;
  float hip=(.43+.29*run)*swing+.16*walk+.05;
  float lean=.061*walk+.17*run+.036*sin(t*.52);
  float bob=sin(t*2.-1.61)*(.022+.023*run)*walk;
  if(skate){
    float slide=side*sin(t);
    hip=.45*slide+.36;
    knee=.62+.22*slide;
    swing=slide*1.48;
    lean=.39;bob=.04*sin(t*2.)-.088;
    if(piece>=1&&piece<=6)p.z+=side*(.89-p.y)*(.14+.12*cos(t)*side);
  }
  if(piece>=1&&piece<=6){
    if(piece>=5)bend(p,n,vec2(.02,.096),knee-hip+.17*max(.0,cos(t)*side)*walk);
    if(piece>=3)bend(p,n,vec2(0.,.482),-knee);
    bend(p,n,vec2(0.,.902),hip);
  }else if(piece!=19){
    if(piece>=7&&piece<=10){
      float arm=-swing*.46-.125;
      float elbow=.225+.96*run+.086*walk-.154*swing;
      if(gait<.03&&!skate){
        arm+=.09*cos(t*.53);
        if(look>.53&&side>0.){arm=.32;elbow=1.97+.11*cos(t);}
        if(look<.18&&side<0.){arm=.74;elbow=1.64+.3*sin(t*2.);}
      }
      if(piece>=9)bend(p,n,vec2(0.,1.157),elbow);
      bend(p,n,vec2(0.,1.45),arm);
    }
    if(piece==12){
      float a=.148*sin(t*.4+look*37.);
      mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
      p.xz=rot*p.xz;n.xz=rot*n.xz;
    }
    bend(p,n,vec2(0.,.94),-lean);
    p.z+=.018*sin(t+look);
  }
  p.y+=bob;
  if(piece==19){p.y-=bob;}
}
void main(){
  kind=int(mod(code,256.));
  seed=floor(code/256.);
  col=vec3(floor(paint/65536.),mod(floor(paint/256.),256.),mod(paint,256.))/255.;
  tc=uv;
  vec3 p=position,n=normal;
#ifdef USE_INSTANCING
  vec3 aux=vec3(instanceMatrix[0][3],instanceMatrix[1][3],instanceMatrix[2][3]);
  if(kind==58||kind==59){
    vec3 pivot=vec3(uv.x,uv.y,seed*.01-4.);
    float spin=aux.y/uv.y,c=cos(spin),s=sin(spin);
    mat2 roll=mat2(c,-s,s,c);
    p-=pivot;
    p.xy=roll*p.xy;
    n.xy=roll*n.xy;
    if(pivot.x>0.){
      float steer=(fract(aux.z)-.5)*2.;
      c=cos(steer);s=sin(steer);
      mat2 yaw=mat2(c,s,-s,c);
      p.xz=yaw*p.xz;
      n.xz=yaw*n.xz;
    }
    p+=pivot;
    kind=kind==58?2:0;
  }else if(kind==66){
    seed=mod(floor(aux.z),32.);
  }
  // Local +x is the leading end. Fold the gangway into the wedge between
  // the two car bodies, accounting for a change of slope as well as yaw.
  if(kind==74){
    p.x*=max(.08,aux.x+2.*(aux.y*p.z-aux.z*p.y));
    kind=0;
  }
  if(kind==67)seed=aux.y;
  if(kind==70)col*=instanceColor;
  if(kind==71||kind==72){
    // Sliding leaves. The side and travel direction are packed in the material.
    float signX=mod(seed,2.)<.5?-1.:1.;
    float signZ=mod(floor(seed*.5),2.)<.5?-1.:1.;
    p.x+=signX*.687*aux.z;
    p.z+=signZ*.065*smoothstep(0.,.16,aux.z);
    kind=kind==71?2:68;
    seed=mod(seed,4.);
  }
  if(aux.y<-.5&&aux.x<-.5&&(kind==67||kind==68||kind==73)){
    kind=3;
    col=vec3(.105,.148,.17);
  }
  if(kind==54||kind==55||kind==56){
    if(kind==54)col*=instanceColor;
    if(kind==56||kind==55)seed=aux.x;
  }
  if(kind>=60&&kind<=65){
    pose(p,n,aux);
    if(kind==60)col*=instanceColor;
    if(kind==61)col*=.767+.266*aux.z;
    if(kind==62)col*=vec3(.66+.44*aux.z,.69+aux.z*.42,.84+aux.z*.22);
    if(kind==63){
      if(rain<.2||aux.z<.49)p=vec3(0.);
      col*=instanceColor;
    }
    if(kind==64&&snow<.5)p=vec3(0.);
    if(kind==65&&snow>.5)p=vec3(0.);
    kind=0;
  }
  p=mat3(instanceMatrix)*p+instanceMatrix[3].xyz;
  n=mat3(instanceMatrix)*n;
#endif
  pos=(modelMatrix*vec4(p,1.)).xyz;
  nor=mat3(modelMatrix)*n;
  if(kind==79){
    float lift=max(0.,pos.y-13.378);
    pos.x+=.13*lift*sin(11.*clock+seed);
    pos.z+=.088*lift*sin(7.*clock+seed*.32);
    pos.y+=lift*(.27*sin(15.*clock+seed*4.)+.12*sin(20.*clock));
  }
  if(kind==77){
    vec2 uv=pos.xz-vec2(5641.4,-12711.7);
    float v=dot(uv,vec2(.083773,.996485));
    float roll=sin(uv.x*1.31+v*1.17-7.7*clock)+.74*sin(uv.x*2.46-v*1.81+11.*clock);
    pos.y+=.236*roll*smoothstep(3.,15.,v)*smoothstep(-.3,.8,pos.y);
  }
  if((kind>=32 && kind<42)||kind==50){
    if(seed==0.){
      // Distant impostors share the view's horizontal axis. No per-root
      // camera azimuth, and no division by the horizontal viewing distance.
      vec2 R=vec2(viewMatrix[0][0],viewMatrix[2][0]);
      vec2 d=vec2(-R.y,R.x);
      float u=uv.x-.5, v=uv.y-.56;
      pos.xz+=R*u*normal.x;
      pos.y+=uv.y*normal.y;
      nor=normalize(vec3(R.x*u*2.5+d.x*.58,v*2.7+.18,R.y*u*2.5+d.y*.58));
      seed=normal.z;
    }else{
      bool top=seed>=256.&&seed<512.;
      float phase=mod(seed,256.)/255.;
#ifndef SHADOW_PASS
      float bend=top?.68:uv.y*uv.y;
      float sway=sin(clock*(1.15+phase)+phase*6.+position.x*.047)*wind;
      pos.xz+=vec2(.093,.047)*sway*bend*(kind>=38?.35:1.);
#endif
      seed=phase+(top?2.:seed>=512.?4.:0.);
    }
  }
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(pos-cameraPosition),1.);
  if(kind==47)gl_Position.z-=gl_Position.w*.00000023;
}
`
export const head=`
precision highp sampler2DArray;
precision highp sampler2DShadow;
in vec3 pos;
in vec3 nor;
in vec3 col;
in vec2 tc;
flat in int kind;
flat in float seed;
out vec4 frag;
uniform float clock;
uniform float snow;
uniform float autumn;
uniform float night;
uniform float rain;
uniform float overcast;
uniform vec3 cloudTint;
uniform float cloudAz;
uniform sampler2D cloudMap;
uniform float skyBlend;
uniform sampler2D oldSky;
uniform vec3 oldSkyTransform;
uniform float wet;
uniform float thunder;
uniform float strikeAz;
uniform float wind;
uniform float lampTime;
uniform vec3 sun;
uniform vec3 sunColor;
uniform vec3 skyColor;
uniform vec3 ambient;
uniform vec3 haze;
uniform vec3 eye;
uniform vec4 follow;
uniform float density;
uniform float ultra;
uniform float skyAz;
uniform float skyAlt;
uniform float skyScale;
uniform vec3 skyTint;
uniform float flash;
uniform sampler2D skyMap;
uniform sampler2D surface;
uniform sampler2DArray mats;
uniform sampler2DArray walls;
uniform sampler2DArray plants;
uniform sampler2D signMap;
uniform sampler2D railMap;
uniform sampler2DShadow smNear;
uniform sampler2DShadow smFar;
uniform mat4 lightNear;
uniform mat4 lightFar;
uniform float shadowAmount;
uniform sampler2DShadow smMoving;
uniform mat4 lightMoving;
uniform vec4 nearMap,farMap,movingMap,texel;
uniform vec4 beacon;
const float PI=3.141592654;
float sat(float f){return clamp(f,0.,1.);}
float hash(vec2 x){
  vec3 p=fract(vec3(x.xyx)*.1031);
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
vec3 sky(vec3 d){
  float side=atan(d.x,d.z)-atan(sun.x,sun.z);
  float y=asin(clamp(d.y,-.99,1.));
  float t=max(0.,y)*.63662;
  t=mix(t*skyScale,t,smoothstep(.05,.38,t));
  t+=.012;
  vec2 coords=vec2(skyAz+side*.159154943,min(t,.999));
  // atan wraps at due north. The hemisphere is continuous there, its derivative is not.
  vec2 gx=dFdx(coords),gy=dFdy(coords);
  gx.x-=round(gx.x);gy.x-=round(gy.x);
  vec3 base=textureGrad(skyMap,coords,gx,gy).rgb;
  if(skyBlend<.999){
    float oy=max(0.,y)*.63662;
    oy=mix(oy*oldSkyTransform.z,oy,smoothstep(.05,.38,oy));
    vec2 prev=vec2(oldSkyTransform.x+(atan(d.x,d.z)-oldSkyTransform.y)*.159154943,min(.999,oy+.012));
    base=mix(textureGrad(oldSky,prev,gx,gy).rgb,base,skyBlend);
  }
  base*=skyTint;
  if(overcast>.0001){
    vec2 cc=vec2(cloudAz+atan(d.x,d.z)*.159154943+clock*.00047,min(.999,max(0.,y)*.63662+.012));
    vec3 cover=textureGrad(cloudMap,cc,gx,gy).rgb*cloudTint;
    // A second, slower-moving cloud layer above the storm front.
    float bank=noise(d.xz*4./(.28+max(0.,d.y))+vec2(clock*.016,clock*.003));
    cover*=1.+(.13+.23*thunder)*(bank-.513);
    base=mix(base,cover,overcast);
  }
  float l=sat(dot(d,sun));
  float glow=pow(l,11.);
  base+=vec3(.21,.102,.028)*glow*(1.-night)*(1.-overcast);
  base=mix(base,base*vec3(.98,.93,1.01)+vec3(.025,.022,.06),night);
  base=mix(base,haze+sunColor*.33*glow,.94*(1.-smoothstep(.0,.179,max(0.,d.y))));
  base+=(1.-overcast)*sunColor*(.32*pow(l,1700.)+.17*pow(l,66.)+.44*smoothstep(.999959,.999995,l));
  return mix(haze,base,smoothstep(-.01,.03,d.y))+flash*vec3(.44,.5,.64);
}
vec3 fogColor(vec3 v){
  return haze+sunColor*(pow(sat(dot(v,sun)),6.)*.24+pow(sat(dot(v,sun)),50.)*.22)+vec3(.34,.41,.53)*flash;
}
vec3 atmosphere(vec3 c,vec3 V,float d){
  vec3 fog=fogColor(V);
  float k=density*mix(1.,.58,clamp(eye.y*.00085,0.,1.));
  float f=1.-exp(-d*k*(.73+.42*min(1.,d/2500.)));
  f=max(f,smoothstep(2980.+ultra*395.,5680.+ultra*695.,d));
  c=mix(c,fog,f);
  c+=sunColor*.102*pow(sat(dot(V,sun)),18.)*(1.-exp(-d*.009));
  return c;
}
// WebGL 2 performs the four depth comparisons and bilinear weighting in
// one filtered shadow lookup. The surrounding four-tap kernel is unchanged.
float pcf(sampler2DShadow map,vec3 p,float bias){
  return texture(map,vec3(p.xy,p.z-bias));
}
float inMap(vec3 p,vec4 params){
  vec2 d=abs(p.xy-.5-params.xy);
  return params.w*(1.-smoothstep(.31,.43,max(max(d.x,d.y),abs(p.z-.5))));
}
float shade(vec3 P,vec3 N){
  if(shadowAmount<.01)return 1.;
  vec3 sn=normalize(N);
  float slope=1.-max(0.,dot(sn,sun));
  vec3 normalOffset=sn*(.38+1.02*slope);
  vec3 a=(lightNear*vec4(P+nearMap.z*normalOffset,1.)).xyz*.5+.5;
  float nearWeight=inMap(a,nearMap);
  float farVis=1.,nearVis=1.;
  float bias=.39+.62*slope;
  if(nearWeight<1.&&farMap.w>0.){
    vec3 b=(lightFar*vec4(P+farMap.z*normalOffset,1.)).xyz*.5+.5;
    float farWeight=inMap(b,farMap);
    if(farWeight>0.)farVis=mix(1.,pcf(smFar,b,texel.y*bias),farWeight);
  }
  if(nearWeight>0.){
    float depth=texel.x*bias;
    if(nearMap.z>.35)nearVis=pcf(smNear,a,depth);
    else{
      vec2 off=texel.w*vec2(.63,.31);
      nearVis=(pcf(smNear,a+vec3(off,0.),depth)+pcf(smNear,a-vec3(off,0.),depth)+pcf(smNear,a+vec3(-off.y,off.x,0.),depth)+pcf(smNear,a+vec3(off.y,-off.x,0.),depth))*.25;
    }
  }
  float visible=mix(farVis,nearVis,nearWeight);
  // The nearest occluder wins. A car under an awning cannot darken the
  // building's shadow twice, and its old position never survives a frame.
  if(visible>0.&&movingMap.w>0.){
    vec3 c=(lightMoving*vec4(P+movingMap.z*normalOffset,1.)).xyz*.5+.5;
    float w=inMap(c,movingMap);
    if(w>0.)visible=min(visible,mix(1.,pcf(smMoving,c,texel.z*bias),w));
  }
  return mix(1.,visible,shadowAmount);
}
vec3 light(vec3 base,vec3 N,float vis,float ao){
  float up=N.y*.5+.5;
  float ndl=dot(N,sun);
  vec3 bounce=mix(vec3(.65,.56,.46),vec3(1.08,1.12,1.18),up);
  vec3 diff=ambient*bounce*(.96+.068*ndl)+sunColor*max(ndl,0.)*vis;
  // Diffuse light from the open sky and the street opposite a vertical wall.
  float wallLight=(1.-abs(N.y))*(1.-sat(ndl)*vis);
  diff+=ambient*vec3(.155,.194,.249)*wallLight;
  diff+=vec3(.5,.61,.83)*flash;
  return base*diff*ao;
}
vec3 detail(int id,vec2 coord){
  return texture(mats,vec3(coord,float(id))).rgb;
}
float gray(vec3 c){return dot(c,vec3(.26,.6,.14));}
vec2 wallUV(vec3 p,vec3 N){
  return abs(N.y)>.66?p.xz:vec2(abs(N.x)>.7?p.z:p.x,p.y);
}
vec3 glass(vec3 N,vec3 V,vec3 base,float v){
  vec3 refl=reflect(V,N);
  float fres=pow(1.-abs(dot(N,V)),3.);
  float vertical=smoothstep(-.15,.58,refl.y);
  vec3 windows=skyColor*mix(.33,.93,vertical)*vec3(.9,.97,1.);
  vec3 c=mix(base,base*.42+windows*.54,.39+fres*.54);
  return c*(.72+.38*v)+sunColor*pow(sat(dot(refl,sun)),53.)*.5;
}
vec4 leaf(){
  float layer=kind==50?8.:float(kind-32);
  bool top=seed>=2.&&seed<4.;
  vec4 a=texture(plants,vec3(tc.x,1.-tc.y,top?10.+layer:layer));
  if(top)a.a*=1.-smoothstep(.405,.481,length(tc-.5));
  // The lower stem is modelled in the near ring. Don't double it in the card.
  if(seed>=4.&&abs(tc.x-.5)<.035&&tc.y<(kind==36?.53:kind==35?.09:.339))a.a=0.;
  return a;
}
vec2 fieldUV(){return (pos.xz-vec2(-28672.,-23040.))/vec2(57344.,41984.);}
`
export const depth=head+`
void main(){
  if(kind==50||kind==78||kind==79)discard;
  if(kind>=32 && kind<42&&leaf().a<.44)discard;
  frag=vec4(1.);
}
`
export const solid=head+`
void main(){
  vec3 N=normalize(nor);
  vec3 ray=pos-eye;float d=length(ray);vec3 V=ray/d;
  vec3 base=col;
  float ao=1.,metal=0.,illum=0.,spec=0.;
  vec3 emit=vec3(0.);
  bool tree=kind>=32&&kind<42;
  // When following rail stock, fade only obstructions between the lens
  // and its subject. Keep their shadows and the far bank intact.
  if(follow.w>0.){
    #ifndef USE_INSTANCING
    if(d<min(1.24,follow.w*.25))discard;
    #endif
    if(tree&&kind<40){
      float along=dot(ray,follow.xyz);
      float cover=1.-smoothstep(.72*follow.w,follow.w,along);
      float radius=length(ray-along*follow.xyz);
      cover*=1.-smoothstep(.34*along+1.8,.54*along+3.6,radius);
      if(cover>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
    }
  }
  if(tree||kind==50){
    vec4 a=leaf();
    if(a.a<.39)discard;
    bool top=seed>=2.&&seed<4.;
    if(!top&&kind<40&&tc.y>.52&&tc.y>1.27+.675*V.y)discard;
    float f=fract(seed);
    float y=top?mix(.51,.845,sat(N.y)):tc.y;
    bool pine=kind==35||kind==36;
    bool grass=kind>=40;
    float branch=1.-step(a.r,a.g);
    vec3 tone=col;
    if(!pine)tone=mix(col,mix(vec3(.78,.31,.085),vec3(.91,.69,.2),f),autumn*(.7+.3*f));
    vec3 wood=kind==33?vec3(.88,.845,.776):pine?vec3(.539,.374,.262):vec3(.411,.321,.226);
    base=mix(tone*(a.g*.92+.183),wood*(.53+.53*a.g),branch);
    if(d<65.&&kind<40){
      float grains=gray(detail(0,pos.xz*.69+pos.y*vec2(.553,.47)))-.52;
      base*=1.+grains*.44*(1.-smoothstep(29.,65.,d));
    }
    if(kind==50)base=col*(.97+a.g*.44);
    base=mix(base,vec3(.86,.89,.92),snow*smoothstep(.38,.89,a.g+.26*nor.y)*(.85-.68*branch));
    float lit=shade(pos,N);
    if(top)lit=mix(lit,1.,.17);
    float glow=pow(sat(dot(V,sun)),4.)*.29;
    vec3 c=base*(ambient*vec3(1.,1.015,1.06)+sunColor*lit*(.19+.57*max(0.,dot(N,sun))+glow));
    c*=grass?.755+y*.36:.673+.37*smoothstep(.035,.85,y);
    frag=vec4(atmosphere(c,V,d),1.);
    return;
  }
  vec2 uv=wallUV(pos,N);
  float coating=wet*smoothstep(.25,1.,N.y);
  float v=shade(pos,N);
  if(kind>=16&&kind<32){
    int k=kind-16;
    vec2 t=vec2(tc.x+mod(seed,4.),-tc.y+floor(seed*.25))*.25;
    vec4 a=texture(walls,vec3(t,float(k)));
    float tint=clamp((a.a-.77)*4.45,0.,1.);
    vec3 wall=mix(vec3(1.),col/.824,tint);
    base=a.rgb*wall;
    if(d<240.){
      float tex=(gray(detail(k==2?4:5,uv*(k==2?.36:.27)))-.50);
      base*=1.+(k==2?.51:.31)*tex*(1.-smoothstep(130.,240.,d))*tint;
      if(ultra>.5&&d<62.){
        float grain=gray(detail(5,uv*1.79))-.50;
        base*=1.+.32*grain*tint*(1.-smoothstep(23.,62.,d));
      }
    }
    if(a.a<.60){
      float room=hash(floor(tc)+vec2(seed*4.3,seed));
      float bl=smoothstep(.02,.1,a.a)*(1.-smoothstep(.49,.58,a.a));
      float on=lampTime*step(.48,room)*bl;
      vec3 lightColor=mix(vec3(1.25,.72,.31),vec3(.96,.93,.78),hash(vec2(seed,room)));
      emit=lightColor*on*(.45+.76*gray(a.rgb));
      base=glass(N,V,a.rgb,v);
      spec=.38;
    }
    ao=.74+.26*smoothstep(.0,1.6,tc.y);
  }else if(kind==86){
    // Elevated streets sit above the terrain light mask. Coordinates are
    // pole phase and signed distance to the lamp row, independent of LOD.
    float paint=step(1.5,seed);
    float paving=step(.5,seed)-paint;
    float tex=seed<.5?gray(detail(1,uv*.14))/.35:gray(detail(3,uv*.54))/.46;
    base*=mix(1.,clamp(tex,.47,1.53),.48-.27*paving-.33*paint);
    float r=length(vec2((fract(tc.x+.5)-.5)*1.84,tc.y*.057));
    float pool=1.-smoothstep(.08,1.22,r);
    emit=base*vec3(.89,.924,1.)*lampTime*(.182+.813*pool+.195*paint)*(.98+.21*wet-.18*paving);
    spec=.049+.38*wet;
  }else if(kind==85){
    emit=base*1.79;
  }else if(kind==84){
    vec2 b=vec2(dot(pos.xz,vec2(.834,.532))/.86,pos.y/.38);
    b.x+=floor(b.y)*.5;
    vec2 l=abs(fract(b)-.5);
    float joint=max(smoothstep(.47,.497,l.x),smoothstep(.43,.487,l.y));
    base*=.56+.32*hash(floor(b))+.61*gray(detail(3,uv*.42))-.227*joint;
    emit=base*.074;
  }else if(kind==83){
    // Indoor pavement, warm bands of light beneath the ceiling fixtures.
    vec2 q=pos.xz-vec2(-4192.72,-668.83);
    float u=dot(q,vec2(-.491547,.870851));
    float v=abs(dot(q,vec2(-.870851,-.491547)));
    float r=length(vec2(mod(u+.68,6.31)-3.155,min(abs(v-2.85),abs(v-8.53))));
    float pool=1.-smoothstep(.1,4.62,r);
    base*=.76+.53*gray(detail(3,uv*.42));
    emit=base*vec3(.947,.9,.812)*(.18+.38*pool);
    spec=.08;
  }else if(kind==82){
    emit=base*(.135+.425*lampTime);spec=.116;
  }else if(kind==81){
    // Enamel under the quay's lights. Preserve its colour after sunset.
    emit=base*lampTime*.81;spec=.17;
  }else if(kind==80){
    // The raised promenade sits above the terrain's baked lamp map.
    float l=length(vec2(mod(tc.x+14.,28.)-14.,tc.y));
    float glow=1.-smoothstep(.3,12.4,l);
    base*=.80+.39*gray(detail(5,uv*.285));
    emit=base*vec3(.72,.767,.82)*lampTime*glow*glow;
    spec=.22*wet;
  }else if(kind==79){
    emit=base*(1.52+.37*sin(17.*clock+seed));
  }else if(kind==78){
    // The beak and radial nozzles are drained in winter. Shift highlights
    // along ascending and descending water independently.
    if(snow>.5)discard;
    float phase=pos.y*(seed<1.5?1.:-1.)*11.-clock*36.+6.*tc.x;
    float bubbles=sin(phase)+.57*sin(phase*2.35+3.*tc.x);
    if(bubbles<-.47&&d<63.)discard;
    base*=.83+.24*bubbles;
    emit=base*(.24+.51*lampTime+.18*bubbles);spec=.51;
  }else if(kind==75){
    // World-sized sleeper pattern. The two rails and the contact wire
    // remain geometry, even at grazing angles.
    float distTie=abs(fract(tc.x/.685)-.5)*.685;
    float edge=abs(tc.y);
    float aa=clamp(fwidth(tc.x),.008,.26);
    float fade=1.-smoothstep(.24,.62,fwidth(tc.x));
    float slat=(1.-smoothstep(.116-aa,.116+aa,distTie))*(1.-smoothstep(1.25,1.33,edge));
    float rock=.54+.73*gray(detail(3,pos.xz*1.18))+.23*noise(pos.xz*17.);
    base*=rock;
    base=mix(base,vec3(.325,.292,.268)*rock,mix(.29,slat,fade));
    base*=.81+.19*smoothstep(.037,.174,abs(edge-.76));
    base*=1.-.22*smoothstep(1.61,1.86,edge);
  }else if(kind==76){
    vec2 u=pos.xz+pos.y*.56;
    float moss=smoothstep(.12,.87,tc.y+.54*(noise(u*.36)-.5));
    float gravel=gray(detail(3,u*.65))/.45;
    float grass=gray(detail(0,u*.28))/.52;
    base=mix(vec3(.414,.376,.331)*gravel,vec3(.319,.365,.192)*grass,moss);
    base*=.723+.441*noise(u*.329);
    base*=1.-.18*smoothstep(.77,1.,tc.y);
  }else if(kind==1||kind==14||kind==6||kind==11||kind==7||kind==8||kind==51){
    float tx;
    if(kind==14)tx=gray(detail(4,uv*.38))/.46;
    else if(kind==7)tx=gray(detail(6,uv*.17))/.396;
    else if(kind==11){
      vec2 bark=vec2(pos.x*.73+pos.z*.36,pos.y);
      tx=gray(detail(7,bark*vec2(1.21,.61)))/.345;
      if(col.r>.63){
        float knots=smoothstep(.62,.82,noise(bark*vec2(6.,53.))+.12*noise(pos.xz*15.));
        tx=(.99+(tx-1.)*.45)*(1.-.7*knots);
      }else tx*=.78+.42*noise(bark*vec2(57.,4.));
    }
    else if(kind==8)tx=gray(detail(1,uv*.14))/.35;
    else if(kind==6)tx=gray(detail(10,uv*.42))/.31;
    else tx=gray(detail(5,uv*.295))/.51;
    base*=mix(1.,clamp(tx,.43,1.52),kind==14||kind==11?.87:kind==1?.23:.52);
    if(kind==7){
      float seam=smoothstep(.935,.985,fract((pos.x*.7+pos.z*.44)*1.37));
      base*=1.-seam*.11*(1.-smoothstep(40.,160.,d));metal=.22;
    }
  }else if(kind>=42&&kind<=46){
    // Separate courses, log shadows and corrugated metal with antialiased seams.
    float freq=kind==43?4.33:kind==44?6.29:kind==45?6.73:kind==42?7.22:8.4;
    float a=(kind==46||kind==42?tc.x:kind==45?uv.x:uv.y)*freq;
    float att=1.-smoothstep(.13,.6,fwidth(a));
    float seam=1.-smoothstep(.012,.121,abs(fract(a)-.5));
    float bump=kind==43?.179:kind==46?.094:.041;
    float textureFactor=kind==42?1.:kind==46?gray(detail(6,uv*.152))/.396:gray(detail(10,(kind==45?uv.yx:uv)*vec2(.235,.53)))/.31;
    base*=mix(1.,clamp(textureFactor,.48,1.52),kind==46?.245:.49);
    base*=1.+att*(bump*sin(6.283*a)-seam*.345);
    if(kind==42){
      base*=1.+att*(.105*smoothstep(.22,.28,fract(a))-.07*smoothstep(.6,.65,fract(a)));
      metal=.26;
    }else if(kind==45)base*=1.+.142*(hash(vec2(floor(a),0.))-.5)*att;
    else if(kind==46)metal=.18;
  }else if(kind==66){
    vec2 plate=vec2((mod(seed,8.)+tc.x)/8.,(61.+floor(seed/8.)-tc.y)/64.);
    base=texture(signMap,plate).rgb;
    emit=base*(.12+.51*lampTime);
  }else if(kind==67){
    // Directional amber / white matrix displays, legible through mip levels.
    vec2 uv=(vec2(mod(seed,2.),floor(seed*.5))+vec2(.008+.984*tc.x,.04+.92*(1.-tc.y)))*vec2(.5,.03125);
    float textMask=texture(railMap,uv).r;
    float dots=1.-smoothstep(.29,.51,length(fract(tc*vec2(95.,11.))-.5));
    textMask*=mix(.63+.56*dots,1.,smoothstep(4.,16.,d));
    emit=col*textMask*(1.04+lampTime*.43);
    base=vec3(.044,.052,.065)+textMask*col*.3;
  }else if(kind==68||kind==73){
    vec2 t=tc;
    t.x+=.054*(dot(V,vec3(-N.z,0.,N.x)));
    vec2 uv=(vec2(mod(seed,4.),floor(mod(seed,8.)*.25))+clamp(vec2(t.x,1.-t.y),.006,.994))*.25+vec2(0.,.5);
    vec3 cabin=texture(railMap,uv).rgb;
    vec3 R=reflect(V,N);
    float facing=abs(dot(V,N));
    vec3 skyRefl=sky(vec3(R.x,max(R.y,.01),R.z));
    float edge=smoothstep(-.2,.64,R.y);
    float fade=1.-smoothstep(60.,158.,d);
    float tint=kind==73?.81:1.;
    vec3 reflected=mix(vec3(.086,.111,.135),skyRefl,.11+edge*.57);
    base=mix(col*.55,cabin*vec3(.71,.82,.87)*tint,fade*.7);
    base=mix(base,reflected,.26+.52*pow(1.-facing,3.));
    spec=.65;
    emit=cabin*vec3(.9,.91,.85)*lampTime*fade*(kind==73?.59:1.07);
  }else if(kind==69){
    // Fine hanging points and roof net lights. Collapse to a continuous
    // glow beyond pixel resolution rather than aliasing at a distance.
    vec2 grid=tc*vec2(seed,seed>70.?4.:18.);
    vec2 cell=floor(grid);
    float drop=hash(cell+vec2(73.,9.));
    float twinkle=.78+.22*sin(3.1*clock+drop*57.);
    vec2 px=fract(grid)-.5;
    px.x+=.13*sin(6.*tc.y+cell.x);
    float bulb=1.-smoothstep(.12,.34,length(px));
    float amp=pow(max(0.,1.-length(px)*1.38),2.);
    float fadeBulbs=smoothstep(.45,1.65,length(fwidth(grid)));
    vec3 hue=mix(col,vec3(.93,.99,1.),smoothstep(.51,.92,drop));
    float w=mix(amp+bulb*1.35,.38,fadeBulbs)*twinkle;
    if(w<.115)discard;
    base=col*.29;
    emit=hue*w*(1.13+lampTime*.78);
  }else if(kind==70){metal=.39;spec=.09;}
  else if(kind==54){metal=.68;spec=.11;}
  else if(kind==55){if(seed>=0.)emit=base*(.47+1.35*lampTime);else base*=.84;}
  else if(kind==56){if(seed>=0.)emit=base*(.24+1.02*lampTime+seed*.7);else base*=.65;}
  else if(kind==57){
    float phase=mod(clock+step(2.5,seed)*18.,36.);
    int idx=int(mod(seed,3.));
    bool on=idx==0?phase>=17.:idx==1?phase>=14.5&&phase<17.:phase<14.5;
    if(on)emit=base*1.26;else base*=.13;
  }
  else if(kind==2||kind==10)metal=kind==2?.44:1.;
  else if(kind==3||kind==4){base=glass(N,V,col,v);spec=.65;emit=kind==4?vec3(.9,.58,.29)*lampTime:vec3(0.);}
  else if(kind==5||kind==12||kind==13){emit=col*(kind==5?lampTime*1.44+.09:1.2);}
  else if(kind==48){
    vec2 uvG=vec2((mod(seed,4.)+tc.x)/4.,(floor(seed/4.)+1.-tc.y)/16.);
    vec4 a=texture(signMap,uvG);if(a.a<.34)discard;base=a.rgb*col;emit=base*.48*lampTime;
    if(seed>=32.&&seed<40.||seed>=52.&&seed<55.){
      base=glass(N,V,base,v)*1.27;
      spec=.71;
      emit=a.rgb*vec3(.9,.7,.44)*lampTime*(seed<40.?1.82:.55);
    }
  }else if(kind==52||kind==53){
    float mask=texture(signMap,tc).a;if(mask<.32)discard;
    emit=base*(kind==53?.28+1.15*lampTime:.19*lampTime);
  }
  if(kind!=8&&kind!=3&&kind!=79&&kind!=83&&kind!=85&&(kind!=86||seed==1.))base=mix(base,vec3(.89,.9,.95),snow*smoothstep(.48,.91,N.y));
  vec3 c=light(base,N,v,ao);
  if(metal+spec+coating>.001){
    vec3 R=reflect(V,N);
    float rim=pow(1.-sat(abs(dot(V,N))),3.);
    c+=sunColor*pow(sat(dot(R,sun)),41.)*v*(metal+.28*spec+coating*.5);
    c+=skyColor*(rim+.08)*(.2*metal+.36*spec+.28*coating);
    if(spec>.02&&d<490.){
      vec3 skyRefl=sky(normalize(vec3(R.x,max(.015,R.y),R.z)));
      float outline=noise(atan(R.x,R.z)*vec2(9.,48.)+pos.xz*.033);
      float horizon=smoothstep(.035,.173,R.y+outline*.092);
      skyRefl*=.38+.62*horizon;
      c=mix(c,skyRefl,(.285+rim*.49+.183*horizon*step(.595,spec))*spec*(1.-smoothstep(250.,490.,d)));
    }
    c+=base*metal*(.085+.17*R.y);
  }
  frag=vec4(atmosphere(c+emit,V,d),1.);
}
`
export const terrain=head+`
uniform sampler2D control;
uniform sampler2D nightMap;
uniform float hasMask;
void main(){
  vec3 P=pos,N=normalize(nor);
  vec3 ray=P-eye;float d=length(ray);vec3 V=ray/d;
  vec3 field=texture(surface,fieldUV()).rgb;
  vec2 local=kind==47?fract(P.xz/512.):tc;
  vec4 map=hasMask>.5?texture(control,local):vec4(0.,0.,0.,1.);
  // Canvas data arrive premultiplied on some WebGL implementations.
  float coverage=min(map.r,min(map.g,map.b));
  float line=smoothstep(.039,.92,coverage);
  if(kind==47){
    vec2 px=clamp(fwidth(tc)*.545,vec2(.004),vec2(1.,6.));
    float w=col.r,cycle=round(col.b*255.);
    float profile=clamp((w+px.x-abs(tc.x))/(2.*px.x),0.,min(1.,w/px.x));
    if(cycle>1.){
      float dash=cycle>20.?8.:1.76;
      profile*=smoothstep(-px.y,px.y,dash-abs(mod(tc.y+cycle*.5,cycle)-cycle*.5));
    }
    if(profile<.012)discard;
    line=profile*col.g;
    N=vec3(0.,1.,0.);
  }
  vec3 weights=max(vec3(0.),map.rgb-coverage);
  float asphalt=smoothstep(.036,.90,weights.r),stone=smoothstep(.045,.87,weights.g),dirt=smoothstep(.12,.9,weights.b);
  float road=sat(dot(weights,vec3(1.)));
  vec2 p=P.xz;
  float fine=1.-smoothstep(340.,950.,d);
  float macro=texture(mats,vec3(p*.0091,8.)).g;
  float trees=sat(field.b*2.);
  float sparkle=0.;
  float grassTex=1.,asphaltTex=1.,pavingTex=1.,dirtTex=1.;
  // Derivatives precede the material branches: stable mip choice along
  // mixed road edges without four anisotropic samples on every surface.
  vec2 dx=dFdx(p),dy=dFdy(p);
  if(fine>.001){
    if(max(asphalt,max(stone,dirt))<.999)
      grassTex=mix(1.,gray(textureGrad(mats,vec3(p*.264,0.),dx*.264,dy*.264).rgb)/.52,.78*fine);
    if(asphalt>.001||line>.001||wet>.002||map.b>.75){
      asphaltTex=mix(1.,gray(textureGrad(mats,vec3(p*.172,1.),dx*.172,dy*.172).rgb)/.35,.98*fine);
      if(ultra>.5&&d<47.&&asphalt>.06){
        vec2 q=p.yx*1.13;
        float pea=gray(textureGrad(mats,vec3(q,1.),dx.yx*1.13,dy.yx*1.13).rgb);
        asphaltTex*=1.+.49*clamp(pea-.35,-.13,.21)*(1.-smoothstep(14.,47.,d));
      }
    }
    if(stone>.001){
      mat2 stoneUV=mat2(.895,.446,-.446,.895)*.326;
      pavingTex=mix(1.,gray(textureGrad(mats,vec3(stoneUV*p,2.),stoneUV*dx,stoneUV*dy).rgb)/.284,.69*fine);
    }
    if(dirt>.001)dirtTex=mix(1.,gray(textureGrad(mats,vec3(p*.16,3.),dx*.16,dy*.16).rgb)/.45,.72*fine);
  }
  vec3 grass=mix(vec3(.365,.413,.222),vec3(.171,.25,.134),trees);
  grass=mix(grass,grass*vec3(1.35,.929,.76),autumn);
  grass*=grassTex*(.585+.79*macro+.32*field.g);
  vec3 soil=vec3(.436,.415,.377)*(.59+field.g*.72)*dirtTex;
  // Unpainted terrain vertices are white. Track tiles may restore infield turf.
  float grassCover=kind==0?max(field.r,1.-col.r):field.r;
  vec3 c=mix(soil,grass,smoothstep(.07,.66,grassCover));
  if(p.x> -12526.&&p.x< -11891.&&p.y> -5590.&&p.y< -5310.){
    float fieldCover=1.-smoothstep(.008,.026,length(map.rgb-vec3(6.,0.,16.)/255.));
    float blades=noise(p*.042)+.46*noise(p*.13);
    vec3 meadow=mix(vec3(.338,.404,.157),vec3(.57,.537,.243),smoothstep(.35,1.32,blades));
    c=mix(c,meadow*grassTex*(.73+.48*macro),fieldCover);
  }
  c=mix(c,vec3(.313,.317,.328)*asphaltTex,asphalt);
  c=mix(c,vec3(.558,.529,.509)*pavingTex,stone);
  c=mix(c,vec3(.63,.55,.417)*dirtTex,dirt);
  // Worn pale carriageways and concrete inter-track panels have their
  // own surface weights, distinct from the darker patched through roads.
  if(asphalt>.1&&stone>.06){
    float pale=smoothstep(.18,.325,weights.g)*smoothstep(.585,.826,weights.r);
    c=mix(c,vec3(.535,.515,.493)*mix(1.,asphaltTex,.53),pale);
  }
  // Authored athletics surfaces share one control texture with their markings.
  if(p.x< -16464.&&p.x> -16745.&&p.y>70.&&p.y<354.&&map.b>.8&&map.g<.65){
    vec3 turf=mix(vec3(.167,.402,.188),vec3(.214,.458,.216),smoothstep(.04,.21,weights.r));
    vec3 mat=mix(turf,vec3(.674,.292,.204),smoothstep(.28,.54,weights.r));
    mat=mix(mat,vec3(.152,.398,.495),smoothstep(.72,.89,weights.r));
    c=mix(c,mat*mix(1.,grassTex,.66)*(.904+.185*macro),smoothstep(.80,.968,map.b));
  }
  // Blue channel reserved on the two rubber courts in the Nevsky square.
  if(p.x< -16698.&&p.x> -16841.&&p.y< -70.&&p.y> -184.&&map.b>.75&&map.g<.14){
    vec3 mat=mix(vec3(.83,.55,.239),vec3(.63,.28,.185),smoothstep(.26,.52,map.r));
    c=mix(c,mix(mat,vec3(.235,.242,.252),smoothstep(.59,.91,map.r))*(.8+.2*asphaltTex),smoothstep(.75,.96,map.b));
  }
  float wear=clamp(.97+(asphaltTex-1.)*.68+(macro-.5)*.33,.38,1.);
  c=mix(c,vec3(.886,.87,.831)*mix(1.,asphaltTex,.29),line*wear);
  c=mix(c,vec3(.27,.35,.358),smoothstep(.72,.985,field.b)*(1.-hasMask));
  if(snow>.01){
    float patchiness=sat(.79-.26*asphalt+macro*.36);
    c=mix(c,vec3(.905,.938,.98)*(.73+.39*gray(detail(9,p*.15))),patchiness*snow);
  }
  float sh=shade(P,N);
  vec3 lit=light(c,N,sh,clamp(map.a,.45,1.));
  float glint=pow(sat(dot(reflect(V,N),sun)),14.)*sh;
  lit+=sunColor*glint*mix(.022,.109,road);
  if(wet>.002){
    float fall=pow(1.-sat(-V.y),2.46);
    float pool=smoothstep(.41,.745,noise(p*.41)*.73+noise(p*1.75)*.27);
    float paved=max(road,line);
    vec3 R=reflect(V,N);R.y=max(.046,R.y+.094*(asphaltTex-1.));
    lit=mix(lit,lit*(.905-.29*paved),wet);
    lit=mix(lit,sky(R),wet*(.042+fall*.37+pool*.222)*paved);
    if(rain>.005&&d<37.&&paved>.14){
      // Concentric capillary ripples expand from independent impacts.
      vec2 q=p*2.69;
      float offset=hash(floor(q)),phase=offset*117.+clock*(1.83+offset);
      vec2 ij=floor(q)+floor(phase);
      vec2 delta=fract(q)-(.246+.5*vec2(hash(ij),hash(ij+51.)));
      float age=fract(phase),radius=length(delta);
      float edge=max(.023,min(.15,fwidth(radius)));
      float ring=1.-smoothstep(.006,edge,abs(radius-.292*age));
      float spray=(1.-smoothstep(.0,.107,radius))*(1.-smoothstep(.03,.21,age));
      float ripple=(ring*(1.-age)*(.061+.133*pool)+spray*.33)*step(.42,offset);
      lit+=ripple*(.71+.26*skyColor)*paved*rain*(1.-smoothstep(14.,36.,d));
    }
  }
  if(lampTime>.02){
    vec3 lamps=texture(nightMap,local).rgb;
    vec3 lights=lamps.r*vec3(1.,.616,.251)+lamps.g*vec3(.763,.818,.928)+lamps.b*vec3(.26,.619,1.);
    lights+=vec3(.194,.111,.04)*smoothstep(.52,.95,asphalt)*max(0.,.96-fine);
    lit+=lights*lampTime*(c*1.44+.24)*(.81+wet*.63);
  }
  float pool=max(0.,1.-distance(P.xz,beacon.xz)*.085);
  lit+=pool*pool*vec3(.75,.61,.37)*beacon.w;
  frag=vec4(atmosphere(lit,V,d),1.);
}
`
export const skyVert=`
out vec3 ray;
out vec3 pos;
out vec3 nor;
out vec3 col;
out vec2 tc;
flat out int kind;
flat out float seed;
void main(){
  pos=position;nor=normal;col=vec3(1.);tc=uv;kind=0;seed=0.;
  ray=position;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=clip.xyww;
}`
export const skyFrag=head+`
in vec3 ray;
void main(){
  vec3 dir=normalize(ray);
  vec3 c=sky(dir);
  if(flash>.04){
    vec2 axis=vec2(sin(strikeAz),cos(strikeAz));
    float slope=dir.y;
    float channel=dot(dir.xz,vec2(axis.y,-axis.x))-.143*slope;
    channel+=.031*noise(vec2(floor(slope*118.),strikeAz))+.054*noise(vec2(slope*24.,strikeAz));
    float bolt=(1.-smoothstep(.00045,.003,abs(channel)))*smoothstep(.008,.063,slope)*(1.-smoothstep(.215,.335,slope));
    c+=vec3(.83,.93,1.)*flash*(2.71*bolt+.55*exp(-abs(channel)*13.))*step(.6,dot(axis,dir.xz));
  }
  if(night>.3){
    vec2 p=dir.xz/max(.01,dir.y);
    float star=step(.9987,hash(floor(p*165.)))*sat(dir.y*2.);
    c+=star*.32*night*(1.-overcast);
  }
  frag=vec4(c,1.);
}
`
export const water=head+`
uniform sampler2D reflectionMap;
uniform mat4 reflectionMatrix;
uniform float hasReflection;
uniform float frost;
uniform vec4 wake;
float waves(vec2 p){
  return noise(p*vec2(1.1,3.6)+vec2(.28,-.59)*clock)*.55+
    noise(p*vec2(2.9,9.7)+vec2(.14,1.1)*clock)*.27+
    noise(p*vec2(.32,.59)+vec2(.13,.16)*clock)*.7;
}
void main(){
  vec3 ray=pos-eye;float d=length(ray);vec3 V=ray/d;
  vec2 p=mat2(.8,.6,-.6,.8)*pos.xz;
  if(frost>.5){
    if(kind==77)discard;
    // Ice lives in world coordinates. Waves, wakes and mirror textures are never sampled.
    vec3 up=vec3(0.,1.,0.);
    float sh=shade(pos,up);
    float flake=gray(detail(9,p*.19));
    float drifts=noise(p*vec2(.016,.05)+13.)*.55+noise(p*vec2(.13,.15))*.3+noise(p*vec2(.58,1.86))*.15;
    float snowDepth=smoothstep(.31,.715,drifts+.05*flake);
    float vein=0.;
    if(d<218.){
      vec2 q=p*vec2(.078,.132);
      q+=vec2(.318*noise(q*1.39),.42*noise(q*1.11+21.))+.02*noise(p*1.46)+.003*noise(p*11.);
      vec2 base=floor(q);
      vec2 nearest=vec2(9.);
      for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){
        vec2 s=base+vec2(float(i),float(j));
        vec2 diff=s+.18+.64*vec2(hash(s),hash(s+81.7))-q;
        float u=dot(diff,diff);
        nearest=vec2(min(nearest.x,u),min(nearest.y,max(nearest.x,u)));
      }
      float dist=nearest.y-nearest.x;
      vein=(1.-smoothstep(.001,.007+.00035*d,dist))*(1.-smoothstep(24.,205.,d));
    }
    vec3 sheet=mix(vec3(.41,.56,.62),vec3(.64,.749,.822),noise(p*.043))*(.962+.087*flake);
    vec3 powder=vec3(.882,.918,.96)*(.79+.344*flake);
    vec3 c=mix(sheet,powder,snowDepth);
    c+=vein*(1.-snowDepth*.91)*vec3(.41,.397,.359);
    c=light(c,up,sh,.96);
    c/=1.+.39*max(.0,max(c.r,max(c.g,c.b))-.632);
    float backLight=pow(sat(dot(reflect(V,up),sun)),35.);
    c+=sh*sunColor*backLight*(.095+.19*(1.-snowDepth));
    c+=.046*skyColor*pow(1.-sat(-V.y),3.)*(1.-snowDepth);
    frag=vec4(atmosphere(c,V,d),1.);
    return;
  }
  // Two fixed wave scales avoid distortion as the viewer moves over the river.
  float blend=smoothstep(28.,185.,d);
  float w=mix(waves(p),waves(p*.17),blend);
  vec2 dn=vec2(w)-mix(vec2(waves(p+vec2(.085,0.)),waves(p+vec2(0.,.07))),vec2(waves(p*.17+vec2(.085,0.)),waves(p*.17+vec2(0.,.07))),blend);
  dn*=1.-.89*smoothstep(85.,860.,d);
  float b=sin(.83*p.y-.7*clock+noise(p*.09)*5.);
  b*=1.-.93*smoothstep(100.,700.,d);
  vec3 N=normalize(vec3((dn.x+.038*b),1.,dn.y+.032*b));
  vec3 reflected=reflect(V,N);
  float fres=pow(1.-sat(-V.y),3.);
  vec3 env=sky(vec3(reflected.x,abs(reflected.y),reflected.z));
  if(hasReflection>.5){
    vec4 clip=reflectionMatrix*vec4(pos,1.);
    vec2 q=clip.xy/clip.w*.5+.5;
    q+=vec2(dn.x*.026,dn.y*.055)*(.69+fres*.46);
    if(clip.w>0.&&min(q.x,q.y)>.0&&max(q.x,q.y)<1.)env=mix(env,textureLod(reflectionMap,q,1.78*smoothstep(200.,1150.,d)).rgb,.87);
  }
  float sh=shade(pos,vec3(0.,1.,0.));
  vec3 deep=vec3(.103,.239,.264)*(.75+ambient*.76)*(1.-night*.74);
  vec3 c=mix(deep,env,.29+.62*fres);
  float l=sat(dot(reflected,sun));
  c+=sh*sunColor*(pow(l,320.)*.46+pow(l,1500.)*1.52);
  c+=.035*(w-.61)*(1.-.87*smoothstep(85.,810.,d));
  c*=.85+.15*sh;
  if(kind==2||kind==77){
    // The tail race points south-east. Froth streams away from individual
    // cutwaters, breaking into slower patches as it merges with the river.
    vec2 r=pos.xz-vec2(5641.4,-12711.7);
    vec2 uv=mat2(.996485,.083773,-.083773,.996485)*r;
    float v=uv.y;
    if(v<160.&&v>0.&&uv.x>0.&&uv.x<388.){
      float edge=min(uv.x,388.-uv.x);
      float jet=abs(fract(uv.x/16.867)-.5)*2.;
      float gate=1.-smoothstep(.57,.94,jet);
      vec2 p=vec2(uv.x,v-clock*6.7+1.34*sin(uv.x*.3724+clock));
      float swirl=noise(uv*.062-vec2(0.,clock*.25));
      p.x+=2.9*swirl;
      float wash=.45*noise(p*vec2(.28,.12))+.35*noise(p*.68)+.2*noise(p*1.85);
      float band=1.-smoothstep(9.,143.,v+(swirl-.51)*61.+jet*17.);
      float foam=smoothstep(.23,.78,wash+.21*band);
      float weight=smoothstep(0.,9.,edge)*band*(.62*foam+.37*gate+.13);
      if(kind==77){
        weight=.98;
        foam=smoothstep(.21,.83,wash+.175*smoothstep(9.,15.,v));
        foam*=.72+.28*smoothstep(3.,12.,v);
      }
      vec3 tint=mix(vec3(.191,.358,.368),vec3(.862,.887,.851),foam);
      vec3 froth=light(tint,N,sh,.96);
      froth/=1.+.77*max(.0,max(froth.r,max(froth.g,froth.b))-.671);
      c=mix(c,froth,sat(weight));
    }
  }
  vec2 rel=pos.xz-wake.xy;
  vec2 pp=vec2(dot(rel,vec2(cos(wake.z),sin(wake.z))),dot(rel,vec2(-sin(wake.z),cos(wake.z))));
  float trail=1.-smoothstep(.0,1.65,abs(abs(pp.x)-.28*pp.y-.53)+w*.39);
  c+=max(.0,trail)*smoothstep(-1.,2.,pp.y)*(1.-smoothstep(4.,25.,pp.y))*wake.w*vec3(.8,.87,.9);
  frag=vec4(atmosphere(c,V,d),1.);
}`
