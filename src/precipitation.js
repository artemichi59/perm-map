import * as T from 'three'
import {STATIC,MOVING} from './shadow-grid'
import {rand} from './geo'

// Real metre-scale streaks and flakes, with two density ranges wrapped
// around the viewer. Each particle keeps its position in the world when
// the camera turns. The ordinary z buffer hides it behind the scenery.
// A small overhead depth pass keeps the rain out of covered passages.
const vertex=`
uniform vec3 eye;
uniform float clock, rain, flurry, thunder;
uniform vec2 drift;
uniform mat4 coverMatrix;
uniform sampler2D cover;
uniform float screenH;
in vec4 seed;
out vec2 st;
out float opacity;
out float isFlake;
void main(){
  float flake=step(rain,flurry);
  float strength=max(flurry,rain);
  float id=seed.w;
  float varA=fract(id*173.211);
  float varB=fract(id*27.729);
  float nearLayer=step(.685,varA);
  float scale=mix(47.,17.8,nearLayer);
  float velocity=mix(9.9+varB*4.8,1.55+varB*1.03,flake);
  vec2 air=mix(drift,drift*.264+vec2(.48*sin(clock*.77+id*93.),.61*cos(clock*.61+id*56.)),flake);
  vec3 speed=vec3(air.x,-velocity,air.y);
  vec3 source=seed.xyz*scale+vec3(air.x*(varB+.75),-clock*velocity,air.y*(varB+.75));
  vec3 p=mod(source-eye+.5*scale,scale)-.5*scale;
  float d=length(p);
  float falloff=(1.-smoothstep(.33,.51,d/scale))*smoothstep(.56,1.76,d);
  vec4 light=coverMatrix*vec4(p+eye,1.);
  vec3 c=light.xyz*.5+.5;
  if(c.z>texture(cover,c.xy).r+.00026)falloff=0.;
  float fade=smoothstep(id*.88,id*.88+.12,strength);
  float alpha=mix(.143+.382*nearLayer,.34+.51*nearLayer,flake);
  opacity=alpha*falloff*fade*(.68+varB*.51)*min(1.,strength*2.);
  st=position.xy;isFlake=flake;
  if(opacity<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 up=mix(normalize(vec3(1.24+2.21*thunder,-velocity,.491)),vec3(0.,1.,0.),flake);
  vec3 right=mix(normalize(cross(up,p)),vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x),flake);
  up=mix(up,vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y),flake);
  float pixel=2.*d/(screenH*projectionMatrix[1][1]);
  float width=mix(max(.0045+varB*.002,pixel*.83),max(.018+varB*.015,pixel*1.69),flake);
  float len=mix(min((.075+.098*varB)*(1.+.32*thunder),.031*d),width,flake);
  p+=up*position.y*len+right*position.x*width;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
}
`
const fragment=`
in vec2 st;
in float opacity;
in float isFlake;
uniform float night, flash;
out vec4 colour;
void main(){
  float r=length(st);
  float mask=1.-smoothstep(.16,1.,r);
  vec3 tint=mix(vec3(.868,.927,1.),vec3(.61,.738,.96),night)+flash*.44;
  if(isFlake>.5)tint+=vec3(.106,.089,.059);
  colour=vec4(tint,opacity*mask);
}
`
export class Precipitation {
  constructor(view){
    this.view=view
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
    geo.setIndex([0,1,2,0,2,3])
    const R=rand(83711),n=23040,values=new Float32Array(n*4)
    for(let i=0;i<values.length;i++)values[i]=R()
    geo.setAttribute('seed',new T.InstancedBufferAttribute(values,4))
    const target=this.target=new T.WebGLRenderTarget(384,384)
    target.depthTexture=new T.DepthTexture(384,384,T.UnsignedIntType)
    const lens=this.lens=new T.OrthographicCamera(-33,33,33,-33,.1,430)
    lens.up.set(0,0,-1);lens.layers.set(STATIC);lens.layers.enable(MOVING)
    const u=this.uniforms={...view.u,drift:{value:new T.Vector2()},screenH:{value:720},cover:{value:target.depthTexture},coverMatrix:{value:new T.Matrix4()}}
    this.mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,glslVersion:T.GLSL3}))
    this.mesh.renderOrder=256;this.mesh.frustumCulled=false
    view.scene.add(this.mesh)
    this.center=new T.Vector3(1e6,0,0)
    this.last=-1000
  }
  update(dt){
    const {scene,renderer:r,camera,high,depth,time}=this.view
    const u=this.uniforms,c=this.lens,p=camera.position
    this.mesh.visible=Math.max(u.rain.value,u.flurry.value)>.006
    if(!this.mesh.visible)return
    this.mesh.geometry.instanceCount=high?23040:12288
    u.screenH.value=r.domElement.height
    u.drift.value.x+=dt*(1.24+2.21*u.thunder.value)
    u.drift.value.y+=dt*.491
    if(this.center.distanceToSquared(p)>64||time-this.last>1.5){
      this.last=time;this.center.copy(p)
      c.position.copy(p);c.position.y+=225
      c.lookAt(p);c.updateMatrixWorld()
      u.coverMatrix.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
      r.setRenderTarget(this.target)
      this.view.visibility.select(c)
      scene.overrideMaterial=depth;r.render(scene,c);scene.overrideMaterial=null
    }
  }
}
