/* Continuously advected ink, incompressible currents and surface-wave transport.
   Mouse forces act on the water velocity; the ink is carried by that velocity. */
(() => {
  'use strict';
  const VERTEX=`#version 300 es
  precision highp float;
  out vec2 vUv;
  void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
  const COMMON=`
  vec4 linearSample(sampler2D field,vec2 uv,vec2 size){
    vec2 p=clamp(uv,vec2(.5)/size,1.-vec2(.5)/size)*size-.5;
    vec2 base=floor(p),f=fract(p);vec2 st=(base+.5)/size;
    vec4 a=texture(field,st),b=texture(field,st+vec2(1./size.x,0.));
    vec4 c=texture(field,st+vec2(0.,1./size.y)),d=texture(field,st+1./size);
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
  }
  vec3 crispImage(sampler2D source,vec2 uv,vec2 size){
    // Catmull-Rom reconstruction: one source read per frame, rather than
    // repeatedly filtering the image's colors through the advection grid.
    vec2 p=uv*size-.5,base=floor(p),f=fract(p),f2=f*f,f3=f2*f;
    vec2 w0=-.5*f+f2-.5*f3,w1=1.-2.5*f2+1.5*f3;
    vec2 w2=.5*f+2.*f2-1.5*f3,w3=-.5*f2+.5*f3,w12=w1+w2;
    vec2 p0=(base-.5)/size,p12=(base+.5+w2/w12)/size,p3=(base+2.5)/size;
    vec3 result=texture(source,p0).rgb*w0.x*w0.y
      +texture(source,vec2(p12.x,p0.y)).rgb*w12.x*w0.y
      +texture(source,vec2(p3.x,p0.y)).rgb*w3.x*w0.y
      +texture(source,vec2(p0.x,p12.y)).rgb*w0.x*w12.y
      +texture(source,p12).rgb*w12.x*w12.y
      +texture(source,vec2(p3.x,p12.y)).rgb*w3.x*w12.y
      +texture(source,vec2(p0.x,p3.y)).rgb*w0.x*w3.y
      +texture(source,vec2(p12.x,p3.y)).rgb*w12.x*w3.y
      +texture(source,p3).rgb*w3.x*w3.y;
    return clamp(result,0.,1.);
  }
  vec2 transportVelocity(sampler2D velocity,sampler2D wave,vec2 uv,vec2 velocitySize,vec2 waveSize,float surface){
    vec2 v=linearSample(velocity,uv,velocitySize).xy,t=1./waveSize;
    vec2 slope=vec2(linearSample(wave,uv+vec2(t.x,0.),waveSize).r-linearSample(wave,uv-vec2(t.x,0.),waveSize).r,
      linearSample(wave,uv+vec2(0.,t.y),waveSize).r-linearSample(wave,uv-vec2(0.,t.y),waveSize).r);
    return v-clamp(slope*140.,vec2(-32.),vec2(32.))*surface*min(velocitySize.x,velocitySize.y)/160.;
  }`;
  const FLOW=`
  vec2 eddy(vec2 uv,vec2 center,float radius,float strength,float aspect){
    vec2 p=(uv-center)*vec2(aspect,1.);
    return vec2(-p.y,p.x)/radius*strength*exp(-dot(p,p)/(radius*radius));
  }
  vec2 ambientCurrent(vec2 uv,float time,float aspect,float scale){
    vec2 drift=vec2(sin(time*.055),sin(time*.041))*.018;
    return (eddy(uv,vec2(.22,.72)+drift,.29,3.8,aspect)
      +eddy(uv,vec2(.58,.23)-drift,.22,-3.1,aspect)
      +eddy(uv,vec2(.84,.65)+drift*.5,.24,1.5,aspect))*scale;
  }`;
  const FRAGMENTS={
    seed:`uniform sampler2D uImage;uniform vec2 uCover;uniform float uPalette;
      void main(){vec2 uv=(vUv-.5)*uCover+.5;outColor=uPalette>.5?vec4(uv,0.,1.):vec4(texture(uImage,uv).rgb,1.);}`,
    flowSeed:`uniform float uAspect,uScale;${FLOW}
      void main(){outColor=vec4(ambientCurrent(vUv,0.,uAspect,uScale),0.,1.);}`,
    forces:`uniform sampler2D uVelocity,uDye,uImage;uniform vec2 uTexel,uDyeSize;uniform float uDt,uTime,uAspect,uScale,uPalette;${FLOW}
      void main(){vec2 v=texture(uVelocity,vUv).xy;
      vec2 lap=texture(uVelocity,vUv-vec2(uTexel.x,0.)).xy+texture(uVelocity,vUv+vec2(uTexel.x,0.)).xy
        +texture(uVelocity,vUv-vec2(0.,uTexel.y)).xy+texture(uVelocity,vUv+vec2(0.,uTexel.y)).xy-4.*v;
      vec3 ink=linearSample(uDye,vUv,uDyeSize).rgb;
      if(uPalette>.5)ink=texture(uImage,ink.rg).rgb;
      float density=uPalette>.5?max(ink.r,max(ink.g,ink.b)):clamp((.88-dot(ink,vec3(.2126,.7152,.0722)))/.88,0.,1.);
      v+=(ambientCurrent(vUv,uTime,uAspect,uScale)-v)*(.22*uDt)+lap*(.12*uDt);
      v.y-=density*.45*uScale*uDt;outColor=vec4(clamp(v,vec2(-160.),vec2(160.)),0.,1.);}`,
    advect:`uniform sampler2D uSource,uVelocity,uWave;uniform vec2 uSize,uVelocitySize,uWaveSize;uniform float uDt,uDecay,uSurface;
      void main(){vec2 v=transportVelocity(uVelocity,uWave,vUv,uVelocitySize,uWaveSize,uSurface);vec2 uv=vUv-uDt*v/uVelocitySize;outColor=linearSample(uSource,uv,uSize)*uDecay;}`,
    splat:`uniform sampler2D uSource;uniform vec2 uPoint,uForce;uniform float uAspect,uRadius,uSwirl;
      void main(){vec2 p=(vUv-uPoint)*vec2(uAspect,1.);float fall=exp(-dot(p,p)/(uRadius*uRadius));
      vec2 axis=length(uForce)>.1?normalize(vec2(-uForce.y,uForce.x)):vec2(1.,0.);
      vec2 a=p-axis*uRadius*.45,b=p+axis*uRadius*.45;
      vec2 pair=(vec2(-a.y,a.x)*exp(-dot(a,a)/(uRadius*uRadius))-vec2(-b.y,b.x)*exp(-dot(b,b)/(uRadius*uRadius)))/uRadius;
      vec2 kick=uForce*fall+pair*uSwirl;
      outColor=vec4(clamp(texture(uSource,vUv).xy+kick,vec2(-160.),vec2(160.)),0.,1.);}`,
    curl:`uniform sampler2D uVelocity;uniform vec2 uTexel;
      void main(){float l=texture(uVelocity,vUv-vec2(uTexel.x,0.)).y,r=texture(uVelocity,vUv+vec2(uTexel.x,0.)).y;
      float b=texture(uVelocity,vUv-vec2(0.,uTexel.y)).x,t=texture(uVelocity,vUv+vec2(0.,uTexel.y)).x;
      outColor=vec4(.5*(r-l-t+b),0.,0.,1.);}`,
    confine:`uniform sampler2D uVelocity,uCurl;uniform vec2 uTexel;uniform float uDt;
      void main(){float l=abs(texture(uCurl,vUv-vec2(uTexel.x,0.)).r),r=abs(texture(uCurl,vUv+vec2(uTexel.x,0.)).r);
      float b=abs(texture(uCurl,vUv-vec2(0.,uTexel.y)).r),t=abs(texture(uCurl,vUv+vec2(0.,uTexel.y)).r);
      vec2 grad=.5*vec2(r-l,t-b);grad/=max(length(grad),.0001);
      vec2 force=vec2(grad.y,-grad.x)*texture(uCurl,vUv).r*.6;
      outColor=vec4(clamp(texture(uVelocity,vUv).xy+force*uDt,vec2(-160.),vec2(160.)),0.,1.);}`,
    divergence:`uniform sampler2D uVelocity;uniform vec2 uTexel;
      void main(){float l=texture(uVelocity,vUv-vec2(uTexel.x,0.)).x,r=texture(uVelocity,vUv+vec2(uTexel.x,0.)).x;
      float b=texture(uVelocity,vUv-vec2(0.,uTexel.y)).y,t=texture(uVelocity,vUv+vec2(0.,uTexel.y)).y;vec2 c=texture(uVelocity,vUv).xy;
      if(vUv.x<uTexel.x)l=-c.x;if(vUv.x>1.-uTexel.x)r=-c.x;if(vUv.y<uTexel.y)b=-c.y;if(vUv.y>1.-uTexel.y)t=-c.y;
      outColor=vec4(.5*(r-l+t-b),0.,0.,1.);}`,
    pressure:`uniform sampler2D uPressure,uDivergence;uniform vec2 uTexel;
      void main(){float l=texture(uPressure,vUv-vec2(uTexel.x,0.)).r,r=texture(uPressure,vUv+vec2(uTexel.x,0.)).r;
      float b=texture(uPressure,vUv-vec2(0.,uTexel.y)).r,t=texture(uPressure,vUv+vec2(0.,uTexel.y)).r;
      outColor=vec4((l+r+b+t-texture(uDivergence,vUv).r)*.25,0.,0.,1.);}`,
    project:`uniform sampler2D uVelocity,uPressure;uniform vec2 uTexel;
      void main(){float l=texture(uPressure,vUv-vec2(uTexel.x,0.)).r,r=texture(uPressure,vUv+vec2(uTexel.x,0.)).r;
      float b=texture(uPressure,vUv-vec2(0.,uTexel.y)).r,t=texture(uPressure,vUv+vec2(0.,uTexel.y)).r;
      vec2 v=texture(uVelocity,vUv).xy-.5*vec2(r-l,t-b);
      if(vUv.x<uTexel.x||vUv.x>1.-uTexel.x)v.x=0.;if(vUv.y<uTexel.y||vUv.y>1.-uTexel.y)v.y=0.;outColor=vec4(v,0.,1.);}`,
    correct:`uniform sampler2D uOriginal,uForward,uBackward,uVelocity,uWave;uniform vec2 uSize,uVelocitySize,uWaveSize;uniform float uDt;
      void main(){vec2 velocity=transportVelocity(uVelocity,uWave,vUv,uVelocitySize,uWaveSize,1.);
      vec2 pos=(vUv-uDt*velocity/uVelocitySize)*uSize-.5,base=(floor(pos)+.5)/uSize;
      vec4 a=texture(uOriginal,base),b=texture(uOriginal,base+vec2(1./uSize.x,0.));
      vec4 c=texture(uOriginal,base+vec2(0.,1./uSize.y)),d=texture(uOriginal,base+1./uSize);
      vec4 low=min(min(a,b),min(c,d)),high=max(max(a,b),max(c,d));
      vec4 corrected=texture(uForward,vUv)+.5*(texture(uOriginal,vUv)-texture(uBackward,vUv));outColor=vec4(clamp(corrected,low,high).rgb,1.);}`,
    waveSplat:`uniform sampler2D uWave;uniform vec2 uPoint;uniform float uAspect,uRadius,uAmplitude;
      void main(){vec2 p=(vUv-uPoint)*vec2(uAspect,1.);vec2 wave=texture(uWave,vUv).rg;
      float distance=length(p)/uRadius;
      float displacement=uAmplitude*exp(-distance*distance);
      wave+=vec2(displacement);outColor=vec4(wave,0.,1.);}`,
    waveStep:`uniform sampler2D uWave;uniform vec2 uTexel;
      void main(){vec2 state=texture(uWave,vUv).rg;float l=texture(uWave,vUv-vec2(uTexel.x,0.)).r,r=texture(uWave,vUv+vec2(uTexel.x,0.)).r;
      float b=texture(uWave,vUv-vec2(0.,uTexel.y)).r,t=texture(uWave,vUv+vec2(0.,uTexel.y)).r;
      float next=(2.*state.x-state.y+.245*(l+r+b+t-4.*state.x))*.993;
      vec2 edge=min(vUv,1.-vUv)/uTexel;next*=clamp(min(edge.x,edge.y)*.08,0.,1.);outColor=vec4(next,state.x,0.,1.);}`,
    display:`uniform sampler2D uDye,uWave,uText,uImage;uniform vec2 uDyeSize,uWaveSize,uImageSize;uniform float uInk,uTime,uAspect,uPalette;
      void main(){vec2 t=1./uWaveSize;
      float l=linearSample(uWave,vUv-vec2(t.x,0.),uWaveSize).r,r=linearSample(uWave,vUv+vec2(t.x,0.),uWaveSize).r;
      float b=linearSample(uWave,vUv-vec2(0.,t.y),uWaveSize).r,up=linearSample(uWave,vUv+vec2(0.,t.y),uWaveSize).r;
      vec2 water=vec2(vUv.x*uAspect,vUv.y);
      vec2 ambientNormal=vec2(.0035*cos(dot(water,vec2(5.2,3.7))-uTime*.24),.0028*sin(dot(water,vec2(-3.6,5.1))+uTime*.19));
      vec2 normal=vec2(r-l,up-b)+ambientNormal;vec2 uv=clamp(vUv+normal*.023,.0001,.9999);
      vec3 original=linearSample(uDye,uv,uDyeSize).rgb;
      if(uPalette>.5)original=crispImage(uImage,original.rg,uImageSize);
      vec3 color=uPalette>.5?original*mix(.45,1.55,uInk):mix(vec3(.858,.901,.874),original,mix(.35,1.65,uInk));
      // A warm area light enters from the upper right. Surface normals bend
      // its transmitted rays, so the highlights respond to the actual waves.
      vec2 bent=water+normal*.9;
      vec2 toLight=(water-vec2(uAspect*.94,.94))*vec2(.72,.85);
      float daylight=exp(-dot(toLight,toLight)*2.1);
      float rayAxis=bent.x-bent.y*.72+.012*sin(bent.y*5.3+uTime*.16);
      float rayA=(rayAxis-.20)/.085,rayB=(rayAxis-.64)/.13,rayC=(rayAxis-1.08)/.095;
      float rays=(exp(-rayA*rayA)*.7+exp(-rayB*rayB)*.55+exp(-rayC*rayC)*.3)*(.35+.65*daylight);
      float caustic=pow(.5+.5*sin(rayAxis*43.+sin(bent.y*6.1-uTime*.18)*1.2),14.)*rays;
      float light=dot(normal,normalize(vec2(-.65,.8)));
      float shine=pow(clamp(length(normal)*5.5,0.,1.),1.4)*.085+pow(clamp(light*5.,0.,1.),1.5)*.045;
      float shade=pow(clamp(-light*4.,0.,1.),1.6)*.07;
      if(uPalette<.5){
        float transmission=smoothstep(.08,.82,dot(original,vec3(.2126,.7152,.0722)));
        color*=mix(vec3(1.),vec3(1.018,1.002,.968),daylight*transmission);
        color+=vec3(1.,.77,.43)*transmission*(daylight*.027+rays*.045+caustic*.025);
        color+=vec3(1.,.82,.55)*shine;color*=1.-shade;
      }else{
        float coverage=smoothstep(.008,.25,max(original.r,max(original.g,original.b)));
        float phase=dot(original,vec3(.2126,.7152,.0722))*7.+uTime*.045+dot(normal,vec2(13.,18.));
        vec3 spectrum=.5+.5*cos(vec3(0.,2.1,4.2)+phase);
        color*=mix(vec3(1.),vec3(.92)+spectrum*.16,coverage*.35);
        color+=(vec3(.3,.94,1.)*.6+spectrum*.7)*shine*mix(.08,1.,coverage);
        color+=original*caustic*.018;color*=1.-shade*.8;
      }
      vec4 inkText=texture(uText,clamp(vUv+normal*.0015,0.,1.));color=mix(color,inkText.rgb,inkText.a);
      outColor=vec4(clamp(color,0.,1.),1.);}`
  };

  class InkFluid {
    constructor(canvas,image,textCanvas){
      this.canvas=canvas;this.image=image;this.textCanvas=textCanvas;this.ink=.5;this.palette=0;this.activity=0;this.waveLife=0;this.pending=[];this.width=0;this.height=0;this.flowing=true;
      const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
      if(!gl||!gl.getExtension('EXT_color_buffer_float'))throw Error('Floating-point WebGL2 is unavailable');
      this.gl=gl;this.programs={};this.resources=[];
      this.vao=gl.createVertexArray();gl.bindVertexArray(this.vao);
      const vertex=this.shader(gl.VERTEX_SHADER,VERTEX);
      for(const [name,source]of Object.entries(FRAGMENTS)){
        const fragment=this.shader(gl.FRAGMENT_SHADER,`#version 300 es\nprecision highp float;\nin vec2 vUv;out vec4 outColor;\n${COMMON}\n${source}`);
        const program=gl.createProgram();gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(`${name}: ${gl.getProgramInfoLog(program)}`);
        this.programs[name]={program,locations:new Map()};gl.deleteShader(fragment);
      }
      gl.deleteShader(vertex);this.imageTexture=this.upload(image);this.textTexture=this.upload(textCanvas);
      canvas.dataset.engine='webgl2-fluid';
    }
    shader(type,source){const g=this.gl,s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));return s;}
    upload(source,texture){
      const g=this.gl,t=texture||g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,source);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);return t;
    }
    target(w,h,fullFloat=false){
      const g=this.gl,texture=g.createTexture(),framebuffer=g.createFramebuffer();g.bindTexture(g.TEXTURE_2D,texture);
      g.texImage2D(g.TEXTURE_2D,0,fullFloat?g.RGBA32F:g.RGBA16F,w,h,0,g.RGBA,fullFloat?g.FLOAT:g.HALF_FLOAT,null);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
      g.bindFramebuffer(g.FRAMEBUFFER,framebuffer);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,texture,0);
      if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Incomplete simulation framebuffer');
      const target={texture,framebuffer,w,h};this.resources.push(target);return target;
    }
    pair(w,h,fullFloat=false){const pair={read:this.target(w,h,fullFloat),write:this.target(w,h,fullFloat)};pair.swap=()=>{[pair.read,pair.write]=[pair.write,pair.read];};return pair;}
    pass(name,target,configure){
      const g=this.gl,p=this.programs[name];g.useProgram(p.program);g.bindVertexArray(this.vao);g.bindFramebuffer(g.FRAMEBUFFER,target?.framebuffer||null);g.viewport(0,0,target?.w||this.canvas.width,target?.h||this.canvas.height);
      const location=name=>{if(!p.locations.has(name))p.locations.set(name,g.getUniformLocation(p.program,name));return p.locations.get(name);};
      configure?.({tex:(name,texture,unit)=>{g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,texture);g.uniform1i(location(name),unit);},f:(name,value)=>g.uniform1f(location(name),value),v:(name,x,y)=>g.uniform2f(location(name),x,y)});
      g.drawArrays(g.TRIANGLES,0,3);
    }
    clear(target){const g=this.gl;g.bindFramebuffer(g.FRAMEBUFFER,target.framebuffer);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);}
    resize(width,height,dpr){
      const sameSize=this.width===width&&this.height===height;
      if(this.canvas.width!==Math.round(width*dpr)||this.canvas.height!==Math.round(height*dpr)){this.canvas.width=Math.round(width*dpr);this.canvas.height=Math.round(height*dpr);}
      if(sameSize){this.updateText();return;}
      this.width=width;this.height=height;
      const g=this.gl;for(const target of this.resources){g.deleteFramebuffer(target.framebuffer);g.deleteTexture(target.texture);}this.resources=[];
      const longest=Math.max(width,height),sim=width<700?144:192,dye=width<700?768:1152,wave=width<700?384:512;
      this.sw=Math.max(64,Math.round(width/longest*sim));this.sh=Math.max(64,Math.round(height/longest*sim));
      this.dw=Math.max(256,Math.round(width/longest*dye));this.dh=Math.max(256,Math.round(height/longest*dye));
      this.ww=Math.max(128,Math.round(width/longest*wave));this.wh=Math.max(128,Math.round(height/longest*wave));
      this.velocity=this.pair(this.sw,this.sh);this.pressure=this.pair(this.sw,this.sh);this.divergence=this.target(this.sw,this.sh);this.curl=this.target(this.sw,this.sh);
      // Full precision avoids visible UV quantization on Retina screens.
      this.dye=this.pair(this.dw,this.dh,true);this.forward=this.target(this.dw,this.dh,true);this.backward=this.target(this.dw,this.dh,true);this.wave=this.pair(this.ww,this.wh);
      const imageAspect=this.image.naturalWidth/this.image.naturalHeight,screenAspect=width/height;
      this.cover=screenAspect>imageAspect?[1,imageAspect/screenAspect]:[screenAspect/imageAspect,1];
      this.updateText();this.reset();
    }
    updateText(){this.upload(this.textCanvas,this.textTexture);}
    setPalette(image,palette){
      this.image=image;this.palette=palette;this.upload(image,this.imageTexture);
      const imageAspect=image.naturalWidth/image.naturalHeight,screenAspect=this.width/this.height;
      this.cover=screenAspect>imageAspect?[1,imageAspect/screenAspect]:[screenAspect/imageAspect,1];
      this.reset();
    }
    reset(){
      for(const target of this.resources)this.clear(target);
      const configure=p=>{p.tex('uImage',this.imageTexture,0);p.v('uCover',...this.cover);p.f('uPalette',this.palette);};
      this.pass('seed',this.dye.read,configure);this.pass('seed',this.dye.write,configure);
      for(const target of [this.velocity.read,this.velocity.write])this.pass('flowSeed',target,p=>{p.f('uAspect',this.width/this.height);p.f('uScale',Math.min(this.sw,this.sh)/160);});
      this.activity=0;this.waveLife=0;this.waveAccumulator=0;this.fluidAccumulator=0;this.time=0;this.pending=[];this.draw();
    }
    touch(x,y,dx=0,dy=0,soft=false){
      this.pending.push({x,y:1-y,dx,dy:-dy,soft});if(this.pending.length>12)this.pending.shift();this.activity=1;this.waveLife=6;
    }
    splats(){
      for(const point of this.pending){
        this.pass('splat',this.velocity.write,p=>{p.tex('uSource',this.velocity.read.texture,0);p.v('uPoint',point.x,point.y);p.v('uForce',Math.max(-110,Math.min(110,point.dx*this.sw*8)),Math.max(-110,Math.min(110,point.dy*this.sh*8)));p.f('uAspect',this.width/this.height);p.f('uRadius',point.soft ? .035 : .065);p.f('uSwirl',point.soft?3:13);});this.velocity.swap();
        this.pass('waveSplat',this.wave.write,p=>{p.tex('uWave',this.wave.read.texture,0);p.v('uPoint',point.x,point.y);p.f('uAspect',this.width/this.height);p.f('uRadius',point.soft ? .016 : .026);p.f('uAmplitude',point.soft ? .16 : .85);});this.wave.swap();
      }this.pending=[];
    }
    fluidStep(dt){
        this.time+=dt;
        this.pass('forces',this.velocity.write,p=>{p.tex('uVelocity',this.velocity.read.texture,0);p.tex('uDye',this.dye.read.texture,1);p.tex('uImage',this.imageTexture,2);p.v('uTexel',1/this.sw,1/this.sh);p.v('uDyeSize',this.dw,this.dh);p.f('uDt',dt);p.f('uTime',this.time);p.f('uAspect',this.width/this.height);p.f('uScale',Math.min(this.sw,this.sh)/160);p.f('uPalette',this.palette);});this.velocity.swap();
        const advect=(target,source,size,time,surface=0)=>this.pass('advect',target,p=>{p.tex('uSource',source,0);p.tex('uVelocity',this.velocity.read.texture,1);p.tex('uWave',this.wave.read.texture,2);p.v('uSize',...size);p.v('uVelocitySize',this.sw,this.sh);p.v('uWaveSize',this.ww,this.wh);p.f('uDt',time);p.f('uDecay',1);p.f('uSurface',surface);});
        advect(this.velocity.write,this.velocity.read.texture,[this.sw,this.sh],dt);this.velocity.swap();
        this.pass('curl',this.curl,p=>{p.tex('uVelocity',this.velocity.read.texture,0);p.v('uTexel',1/this.sw,1/this.sh);});
        this.pass('confine',this.velocity.write,p=>{p.tex('uVelocity',this.velocity.read.texture,0);p.tex('uCurl',this.curl.texture,1);p.v('uTexel',1/this.sw,1/this.sh);p.f('uDt',dt);});this.velocity.swap();
        this.pass('divergence',this.divergence,p=>{p.tex('uVelocity',this.velocity.read.texture,0);p.v('uTexel',1/this.sw,1/this.sh);});
        this.clear(this.pressure.read);
        for(let i=0;i<20;i++){this.pass('pressure',this.pressure.write,p=>{p.tex('uPressure',this.pressure.read.texture,0);p.tex('uDivergence',this.divergence.texture,1);p.v('uTexel',1/this.sw,1/this.sh);});this.pressure.swap();}
        this.pass('project',this.velocity.write,p=>{p.tex('uVelocity',this.velocity.read.texture,0);p.tex('uPressure',this.pressure.read.texture,1);p.v('uTexel',1/this.sw,1/this.sh);});this.velocity.swap();
        advect(this.forward,this.dye.read.texture,[this.dw,this.dh],dt,1);
        advect(this.backward,this.forward.texture,[this.dw,this.dh],-dt,1);
        this.pass('correct',this.dye.write,p=>{p.tex('uOriginal',this.dye.read.texture,0);p.tex('uForward',this.forward.texture,1);p.tex('uBackward',this.backward.texture,2);p.tex('uVelocity',this.velocity.read.texture,3);p.tex('uWave',this.wave.read.texture,4);p.v('uSize',this.dw,this.dh);p.v('uVelocitySize',this.sw,this.sh);p.v('uWaveSize',this.ww,this.wh);p.f('uDt',dt);});this.dye.swap();
        this.activity*=Math.pow(.98,dt*60);
    }
    step(dt){
      if(!this.dye)return;dt=Math.min(dt,.05);this.splats();
      if(this.waveLife>0){this.waveAccumulator+=dt;while(this.waveAccumulator>=1/120){this.pass('waveStep',this.wave.write,p=>{p.tex('uWave',this.wave.read.texture,0);p.v('uTexel',1/this.ww,1/this.wh);});this.wave.swap();this.waveAccumulator-=1/120;}this.waveLife-=dt;if(this.waveLife<=0){this.clear(this.wave.read);this.clear(this.wave.write);this.waveAccumulator=0;}}
      this.fluidAccumulator+=dt;while(this.fluidAccumulator>=1/30){this.fluidStep(1/30);this.fluidAccumulator-=1/30;}
      this.draw();
    }
    draw(){if(!this.dye)return;this.pass('display',null,p=>{p.tex('uDye',this.dye.read.texture,0);p.tex('uWave',this.wave.read.texture,1);p.tex('uText',this.textTexture,2);p.tex('uImage',this.imageTexture,3);p.v('uDyeSize',this.dw,this.dh);p.v('uWaveSize',this.ww,this.wh);p.v('uImageSize',this.image.naturalWidth,this.image.naturalHeight);p.f('uInk',this.ink);p.f('uTime',this.time||0);p.f('uAspect',this.width/this.height);p.f('uPalette',this.palette);});}
    dispose(){const g=this.gl;for(const t of this.resources){g.deleteFramebuffer(t.framebuffer);g.deleteTexture(t.texture);}for(const p of Object.values(this.programs))g.deleteProgram(p.program);g.deleteTexture(this.imageTexture);g.deleteTexture(this.textTexture);g.deleteVertexArray(this.vao);}
  }

  // A small CPU fluid grid keeps ink moving on devices without float WebGL2.
  // Coordinates use the same bottom-left origin and equations as the GPU mode.
  class InkGrid {
    constructor(width,height){
      const longest=Math.max(width,height);this.w=Math.max(24,Math.round(width/longest*80));this.h=Math.max(24,Math.round(height/longest*80));
      this.aspect=width/height;this.scale=Math.min(this.w,this.h)/160;this.n=this.w*this.h;
      for(const name of ['velocity','temporary','next','transport'])this[name]=new Float32Array(this.n*2);
      for(const name of ['pressure','pressureNext','divergence','curl','density','wave','previousWave','nextWave'])this[name]=new Float32Array(this.n);
      this.reset();
    }
    ambient(x,y,time){
      let vx=0,vy=0;const driftX=Math.sin(time*.055)*.018,driftY=Math.sin(time*.041)*.018;
      for(const [cx,cy,radius,strength]of [[.22+driftX,.72+driftY,.29,3.8],[.58-driftX,.23-driftY,.22,-3.1],[.84+driftX*.5,.65+driftY*.5,.24,1.5]]){
        const px=(x-cx)*this.aspect,py=y-cy,weight=strength/radius*Math.exp(-(px*px+py*py)/(radius*radius))*this.scale;vx-=py*weight;vy+=px*weight;
      }return [vx,vy];
    }
    reset(){
      for(const name of ['velocity','temporary','next','transport','pressure','pressureNext','divergence','curl','density','wave','previousWave','nextWave'])this[name].fill(0);
      this.time=0;this.waveAccumulator=0;
      for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const i=(y*this.w+x)*2,v=this.ambient((x+.5)/this.w,(y+.5)/this.h,0);this.velocity[i]=v[0];this.velocity[i+1]=v[1];}
      this.transport.set(this.velocity);
    }
    sample(field,x,y,channel=0,stride=2){
      const px=Math.max(0,Math.min(this.w-1,x*this.w-.5)),py=Math.max(0,Math.min(this.h-1,y*this.h-.5));
      const x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(x0+1,this.w-1),y1=Math.min(y0+1,this.h-1),fx=px-x0,fy=py-y0;
      const a=field[(y0*this.w+x0)*stride+channel],b=field[(y0*this.w+x1)*stride+channel],c=field[(y1*this.w+x0)*stride+channel],d=field[(y1*this.w+x1)*stride+channel];
      return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;
    }
    touch(x,y,dx,dy,soft){
      y=1-y;dy=-dy;const radius=soft?.035:.065,fx=Math.max(-110*this.scale,Math.min(110*this.scale,dx*this.w*8)),fy=Math.max(-110*this.scale,Math.min(110*this.scale,dy*this.h*8));
      const length=Math.hypot(fx,fy),ax=length>.1?-fy/length:1,ay=length>.1?fx/length:0,strength=(soft?3:13)*this.scale;
      const wr=Math.max(soft?.016:.026,1.5/this.h),amplitude=soft?.08:.35;
      for(let row=0;row<this.h;row++)for(let col=0;col<this.w;col++){
        const index=row*this.w+col,i=index*2,px=((col+.5)/this.w-x)*this.aspect,py=(row+.5)/this.h-y,fall=Math.exp(-(px*px+py*py)/(radius*radius));
        const aX=px-ax*radius*.45,aY=py-ay*radius*.45,bX=px+ax*radius*.45,bY=py+ay*radius*.45;
        const a=Math.exp(-(aX*aX+aY*aY)/(radius*radius)),b=Math.exp(-(bX*bX+bY*bY)/(radius*radius));
        this.velocity[i]+=fx*fall+(-aY*a+bY*b)/radius*strength;this.velocity[i+1]+=fy*fall+(aX*a-bX*b)/radius*strength;
        const displacement=amplitude*Math.exp(-(px*px+py*py)/(wr*wr));this.wave[index]+=displacement;this.previousWave[index]+=displacement;
      }
    }
    step(dt){
      this.time+=dt;const w=this.w,h=this.h,v=this.velocity,tmp=this.temporary,next=this.next;
      const at=(field,x,y,c=0,stride=2)=>field[(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*stride+c];
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const index=y*w+x,i=index*2,target=this.ambient((x+.5)/w,(y+.5)/h,this.time);
        for(let c=0;c<2;c++){const lap=at(v,x-1,y,c)+at(v,x+1,y,c)+at(v,x,y-1,c)+at(v,x,y+1,c)-4*v[i+c];tmp[i+c]=v[i+c]+(target[c]-v[i+c])*.22*dt+lap*.12*dt;}
        tmp[i+1]-=this.density[index]*.45*this.scale*dt;
      }
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*2,px=(x+.5-dt*tmp[i])/w,py=(y+.5-dt*tmp[i+1])/h;next[i]=this.sample(tmp,px,py);next[i+1]=this.sample(tmp,px,py,1);}
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)this.curl[y*w+x]=.5*(at(next,x+1,y,1)-at(next,x-1,y,1)-at(next,x,y+1,0)+at(next,x,y-1,0));
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const index=y*w+x,i=index*2,gx=.5*(Math.abs(at(this.curl,x+1,y,0,1))-Math.abs(at(this.curl,x-1,y,0,1))),gy=.5*(Math.abs(at(this.curl,x,y+1,0,1))-Math.abs(at(this.curl,x,y-1,0,1))),m=Math.max(Math.hypot(gx,gy),.0001),strength=this.curl[index]*.6*dt;
        tmp[i]=Math.max(-160*this.scale,Math.min(160*this.scale,next[i]+gy/m*strength));tmp[i+1]=Math.max(-160*this.scale,Math.min(160*this.scale,next[i+1]-gx/m*strength));
      }
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*2,l=x===0?-tmp[i]:at(tmp,x-1,y),r=x===w-1?-tmp[i]:at(tmp,x+1,y),b=y===0?-tmp[i+1]:at(tmp,x,y-1,1),t=y===h-1?-tmp[i+1]:at(tmp,x,y+1,1);
        this.divergence[y*w+x]=.5*(r-l+t-b);
      }
      this.pressure.fill(0);
      for(let iteration=0;iteration<20;iteration++){
        const p=this.pressure,q=this.pressureNext;for(let y=0;y<h;y++)for(let x=0;x<w;x++)q[y*w+x]=(at(p,x-1,y,0,1)+at(p,x+1,y,0,1)+at(p,x,y-1,0,1)+at(p,x,y+1,0,1)-this.divergence[y*w+x])*.25;
        this.pressure=q;this.pressureNext=p;
      }
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*2,p=this.pressure;v[i]=x===0||x===w-1?0:tmp[i]-.5*(at(p,x+1,y,0,1)-at(p,x-1,y,0,1));v[i+1]=y===0||y===h-1?0:tmp[i+1]-.5*(at(p,x,y+1,0,1)-at(p,x,y-1,0,1));
      }
      this.waveAccumulator+=dt;
      while(this.waveAccumulator>=1/120){
        const wave=this.wave,previous=this.previousWave,out=this.nextWave;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,lap=at(wave,x-1,y,0,1)+at(wave,x+1,y,0,1)+at(wave,x,y-1,0,1)+at(wave,x,y+1,0,1)-4*wave[i],edge=Math.min(x,y,w-1-x,h-1-y);out[i]=(2*wave[i]-previous[i]+.245*lap)*.993*Math.min(1,edge*.5);}
        this.previousWave=wave;this.wave=out;this.nextWave=previous;this.waveAccumulator-=1/120;
      }
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*2,gx=at(this.wave,x+1,y,0,1)-at(this.wave,x-1,y,0,1),gy=at(this.wave,x,y+1,0,1)-at(this.wave,x,y-1,0,1);
        this.transport[i]=v[i]-Math.max(-32,Math.min(32,gx*140))*this.scale;this.transport[i+1]=v[i+1]-Math.max(-32,Math.min(32,gy*140))*this.scale;
      }
    }
  }

  class InkFallback {
    constructor(canvas,image,text){this.canvas=canvas;this.image=image;this.textCanvas=text;this.ctx=canvas.getContext('2d');this.ink=.5;this.palette=0;this.flowing=true;canvas.dataset.engine='cpu-fluid';}
    resize(width,height,dpr){
      if(this.width===width&&this.height===height){if(this.dpr!==dpr){this.dpr=dpr;this.canvas.width=Math.round(width*dpr);this.canvas.height=Math.round(height*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);}this.draw();return;}
      this.width=width;this.height=height;this.dpr=dpr;this.canvas.width=Math.round(width*dpr);this.canvas.height=Math.round(height*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);
      const resolution=width>=900?768:512;
      this.dw=Math.max(160,Math.round(width/Math.max(width,height)*resolution));this.dh=Math.max(160,Math.round(height/Math.max(width,height)*resolution));
      this.texture=document.createElement('canvas');this.texture.width=this.dw;this.texture.height=this.dh;this.textureContext=this.texture.getContext('2d',{willReadFrequently:true});
      const scale=Math.max(width/this.image.naturalWidth,height/this.image.naturalHeight),sw=width/scale,sh=height/scale;
      this.textureContext.drawImage(this.image,(this.image.naturalWidth-sw)/2,(this.image.naturalHeight-sh)/2,sw,sh,0,0,this.dw,this.dh);
      this.pixels=this.textureContext.getImageData(0,0,this.dw,this.dh);this.original=new Float32Array(this.dw*this.dh*3);
      for(let i=0;i<this.dw*this.dh;i++)for(let c=0;c<3;c++)this.original[i*3+c]=this.pixels.data[i*4+c];
      this.dye=new Float32Array(this.original.length);this.nextDye=new Float32Array(this.original.length);this.grid=new InkGrid(width,height);this.reset();
    }
    updateText(){this.draw();}
    setPalette(image,palette){const {width,height,dpr}=this;this.image=image;this.palette=palette;this.width=0;this.resize(width,height,dpr);}
    reset(){if(!this.grid)return;this.dye.set(this.original);this.grid.reset();this.accumulator=0;this.draw();}
    touch(x,y,dx=0,dy=0,soft=false){this.grid?.touch(x,y,dx,dy,soft);}
    step(dt){
      this.accumulator+=Math.min(dt,.05);let changed=false;
      while(this.accumulator>=1/30){
        const grid=this.grid,w=this.dw,h=this.dh,source=this.dye,target=this.nextDye;
        for(let y=0;y<grid.h;y++)for(let x=0;x<grid.w;x++){
          const px=Math.min(w-1,Math.floor((x+.5)/grid.w*w)),py=Math.min(h-1,Math.floor((1-(y+.5)/grid.h)*h)),i=(py*w+px)*3;
          grid.density[y*grid.w+x]=this.palette>.5?Math.max(source[i],source[i+1],source[i+2])/255:Math.max(0,(.88-(source[i]*.2126+source[i+1]*.7152+source[i+2]*.0722)/255)/.88);
        }
        grid.step(1/30);
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const u=(x+.5)/w,v=1-(y+.5)/h,vx=grid.sample(grid.transport,u,v),vy=grid.sample(grid.transport,u,v,1);
          const px=Math.max(0,Math.min(w-1,x-vx/30/grid.w*w)),py=Math.max(0,Math.min(h-1,y+vy/30/grid.h*h));
          const x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(x0+1,w-1),y1=Math.min(y0+1,h-1),fx=px-x0,fy=py-y0;
          for(let c=0;c<3;c++){const a=source[(y0*w+x0)*3+c],b=source[(y0*w+x1)*3+c],d=source[(y1*w+x0)*3+c],e=source[(y1*w+x1)*3+c];target[(y*w+x)*3+c]=(a+(b-a)*fx)*(1-fy)+(d+(e-d)*fx)*fy;}
        }
        this.dye=target;this.nextDye=source;this.accumulator-=1/30;changed=true;
      }if(changed)this.draw();
    }
    draw(){
      const c=this.ctx,w=this.width,h=this.height;if(!this.pixels)return;
      for(let i=0;i<this.dw*this.dh;i++)for(let channel=0;channel<3;channel++)this.pixels.data[i*4+channel]=this.dye[i*3+channel];
      this.textureContext.putImageData(this.pixels,0,0);c.clearRect(0,0,w,h);
      c.filter=this.palette>.5?`brightness(${.45+this.ink*1.1})`:`brightness(${1+(.5-this.ink)*.3}) contrast(${.6+this.ink*.8})`;c.drawImage(this.texture,0,0,w,h);
      c.filter='none';c.globalAlpha=1;
      if(typeof c.createRadialGradient==='function')this.paintLight();
      c.drawImage(this.textCanvas,0,0,w,h);
    }
    paintLight(){
      const c=this.ctx,w=this.width,h=this.height,grid=this.grid,time=grid.time,iridescent=this.palette>.5;
      c.save();c.globalCompositeOperation='soft-light';
      const glow=c.createRadialGradient(w*.94,h*.06,0,w*.94,h*.06,Math.max(w,h)*.95);
      glow.addColorStop(0,iridescent?'rgba(94,255,226,.24)':'rgba(255,220,161,.30)');glow.addColorStop(.5,iridescent?'rgba(135,112,255,.10)':'rgba(255,218,161,.12)');glow.addColorStop(1,'rgba(255,218,161,0)');c.fillStyle=glow;c.fillRect(0,0,w,h);
      c.globalCompositeOperation='screen';c.lineCap='round';c.shadowColor=iridescent?'rgba(79,244,230,.08)':'rgba(255,217,153,.12)';c.shadowBlur=18;
      for(const [axis,width,opacity]of [[.20,.085,.075],[.64,.13,.06],[1.08,.095,.04]]){
        const gradient=c.createLinearGradient(w*.8,0,w*.2,h);gradient.addColorStop(0,iridescent?`rgba(113,244,255,${opacity*.4})`:`rgba(255,225,172,${opacity})`);gradient.addColorStop(1,'rgba(255,217,153,0)');c.strokeStyle=gradient;c.lineWidth=h*width;c.beginPath();
        for(let i=0;i<=24;i++){
          const y=i/24,v=1-y,u=(axis+v*.72)/grid.aspect;
          const slope=grid.sample(grid.wave,u+1/grid.w,v,0,1)-grid.sample(grid.wave,u-1/grid.w,v,0,1);
          const offset=(slope*.9+.0035*Math.cos((u*grid.aspect*5.2+v*3.7)-time*.24))*h;
          const x=(axis+v*.72)*h-offset-Math.sin(v*5.3+time*.16)*h*.012;
          if(i===0)c.moveTo(x,y*h);else c.lineTo(x,y*h);
        }c.stroke();
      }c.restore();
    }
    dispose(){this.grid=null;this.dye=null;this.nextDye=null;this.original=null;}
  }
  window.InkFluid=InkFluid;window.InkFallback=InkFallback;window.InkGrid=InkGrid;
})();
