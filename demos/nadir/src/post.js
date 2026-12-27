import * as THREE from "three";
import { COMMON, QUAD_VS } from "./glsl.js";

const ATMOS = `
${COMMON}
in vec2 vUv;
out vec4 o;
uniform sampler2D uDepth;
uniform mat4 uInv;
uniform vec3 uCam;
uniform float uMode,uShaft,uBeam,uSteps,uFrame;
uniform vec3 uLampP,uLampD;

float field(vec3 p,out float top){
  vec2 q=p.xz*.00155+uT*.0007;
  float a=texture(uNoise,vec3(q.x,.31,q.y)).r;
  float b=texture(uNoise,vec3(q.y*2.3+.4,.77,q.x*2.3)).r;
  top=238.+a*52.+b*22.;
  return top-p.y;
}
float dens(vec3 p,bool fine){
  float top;
  float d=field(p,top);
  if(d<-22.||p.y<205.) return 0.;
  vec3 q=p+vec3(uT*1.1,0.,uT*.5);
  float n=texture(uNoise,q*vec3(.0082,.0105,.0082)).r;
  float v=d+(n-.52)*58.;
  if(fine){
    float w=texture(uNoise,q*.031).g;
    v+=(w-.5)*15.;
  }
  return sat(v*.055);
}

void main(){
  float z=texture(uDepth,vUv).r;
  vec4 w=uInv*vec4(vUv*2.-1.,z*2.-1.,1.);w/=w.w;
  vec3 v=w.xyz-uCam;float dist=length(v);vec3 rd=v/dist;
  if(z>=1.) dist=1e5;
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uFrame);
  if(uMode<.5){
    vec3 col=vec3(0.);float T=1.;
    float t0=0.,t1=min(dist,3400.);
    const float TOP=326.;
    if(uCam.y>TOP){ if(rd.y>=-1e-4){o=vec4(0.,0.,0.,1.);return;} t0=(TOP-uCam.y)/rd.y; }
    else if(rd.y>0.) t1=min(t1,(TOP-uCam.y)/rd.y);
    if(t0<t1){
      float t=t0,mu=dot(rd,uSun);
      float ph=mix(.55,2.6,pow(sat(mu*.5+.5),7.))+.9*pow(sat(mu),24.);
      float st=max(2.2,t*.014);
      t+=st*j;
      vec3 far=skyOver(normalize(vec3(rd.x,.015,rd.z)));
      for(int i=0;i<110;i++){
        if(float(i)>uSteps||t>t1||T<.015) break;
        vec3 p=uCam+rd*t;
        float d=dens(p,t<1100.)*smoothstep(3.,30.,t);
        st=max(2.2,t*.0145);
        if(d>.003){
          float l=dens(p+uSun*11.,false)*.8+dens(p+uSun*30.,false)*1.2+dens(p+uSun*62.,false)*1.2;
          float li=exp(-l*1.25)*.82+exp(-l*.32)*.18;
          float pw=1.-.55*exp(-d*5.);
          float hh=sat((p.y-225.)/75.);
          vec3 amb=mix(vec3(.060,.090,.27),vec3(.17,.23,.56),hh);
          vec3 c=vec3(1.75,.74,.38)*li*ph*pw+amb*.72;
          c=mix(c,far*.92,1.-exp(-t*.00062));
          float a=1.-exp(-d*st*.13);
          col+=T*a*c;T*=1.-a;
        } else st*=1.25;
        t+=st;
      }
    }
    o=vec4(col,T);
  } else {
    float mx=min(dist,82.);
    vec3 acc=vec3(0.);
    float n=uSteps*.42,st=mx/n;
    vec2 sl=uSun.xz/1.9;
    for(float i=0.;i<n;i++){
      float t=(i+j)*st;
      vec3 p=uCam+rd*t;
      if(p.y>0.) break;
      if(uShaft>.001){
        vec2 q=p.xz-sl*p.y*.42;
        float s=texture(uNoise,vec3(q*.021,uT*.012)).r*texture(uNoise,vec3(q.yx*.047+.3,uT*.019+.5)).g;
        s=smoothstep(.22,.52,s);
        acc+=waterCol(p.y*.35)*vec3(1.5,1.25,1.1)*s*exp(p.y*.021)*exp(-t*.026)*uShaft;
      }
      if(uBeam>.001){
        vec3 l=p-uLampP;float ld=length(l);
        float c=dot(l/ld,uLampD);
        float k=smoothstep(.86,.985,c)*exp(-ld*.075)/(1.+ld*ld*.018);
        k*=.7+.6*texture(uNoise,p*.09+vec3(0.,uT*.02,0.)).r;
        acc+=vec3(.42,.80,1.)*k*uBeam*exp(-t*.02);
      }
    }
    o=vec4(acc*st*.06,1.);
  }
}`;

const COMP = `
${COMMON}
in vec2 vUv;
out vec4 o;
uniform sampler2D uColor,uDepth,uAtm;
uniform vec2 uAtmRes;
uniform mat4 uInv;
uniform vec3 uCam;
uniform float uMode,uWhite,uOver,uGlow;
uniform vec3 uHome;

vec3 at(vec2 u,float z){vec4 w=uInv*vec4(u*2.-1.,z*2.-1.,1.);return w.xyz/w.w;}

void main(){
  float z=texture(uDepth,vUv).r;
  vec3 wp=at(vUv,z);
  vec3 v=wp-uCam;float d=length(v);vec3 rd=v/d;
  vec3 lens=uCam+rd*.55;
  float line=lens.y-wave(lens.xz*1.).x*.55;
  bool under=line<0.&&uCam.y<3.;
  vec2 uv=vUv;
  float edge=exp(-abs(line)*70.)*step(abs(uCam.y),2.);
  uv.y+=edge*.03;
  vec3 col=texture(uColor,uv).rgb;
  bool sky=z>=1.;
  vec2 g=vUv*uAtmRes-.5;vec2 b=floor(g),f=g-b;
  vec4 atm=vec4(0.);float ws=0.;
  for(int i=0;i<4;i++){
    vec2 k=vec2(i&1,i>>1);
    vec2 u=(b+k+.5)/uAtmRes;
    float zz=texture(uDepth,u).r;
    float dd=distance(at(u,zz),uCam);
    float w=((k.x>.5?f.x:1.-f.x)*(k.y>.5?f.y:1.-f.y)+.001)/(1e-3+abs(dd-d)/d);
    atm+=texture(uAtm,u)*w;ws+=w;
  }
  atm/=ws;
  if(under){
    float cy=min(uCam.y,0.);
    vec3 wc=waterCol(cy+rd.y*34.);
    wc*=1.+.5*pow(sat(dot(rd,normalize(vec3(uSun.x*.5,1.,uSun.z*.5)))),3.)*smoothstep(-90.,0.,cy);
    vec3 ext=mix(vec3(.052,.019,.0145),vec3(.030,.015,.0125),smoothstep(-20.,-180.,cy));
    vec3 T=exp(-ext*min(d,900.));
    col=col*T+wc*(1.-T);
    if(uGlow>.001){
      vec3 q=uCam-uHome;float bb=dot(rd,q),cc=dot(q,q);
      float s=1./sqrt(max(cc-bb*bb,4.));
      float l=s*(atan((min(d,160.)+bb)*s)-atan(bb*s));
      col+=(vec3(.05,.42,.55)*.55+vec3(.9,.5,.2)*.22)*l*uGlow*.26;
    }
    col+=atm.rgb;
  } else {
    if(uOver>.5){
      if(!sky){
        float h=1.-exp(-d*.00042);
        col=mix(col,skyOver(normalize(vec3(rd.x,max(rd.y,.02),rd.z))),h);
      }
      if(uMode<.5) col=col*atm.a+atm.rgb;
    } else {
      vec3 hc=skyUnder(normalize(vec3(rd.x,max(rd.y,.0),rd.z)));
      if(!sky){
        float h=1.-exp(-d*.00062*exp(-max(wp.y,0.)*.0025)-pow(d*.00048,2.)*2.2);
        col=mix(col,hc,h);
        col=mix(col,skyUnder(normalize(vec3(rd.x,.4,rd.z)))*1.05,smoothstep(168.,218.,wp.y)*smoothstep(8.,60.,d));
      }
    }
    float m=1.-exp(-min(d,400.)*.05*uWhite);
    float n=texture(uNoise,uCam*vec3(.012,.021,.012)+rd*.42+vec3(uT*.012,0.,0.)).r*.65+texture(uNoise,uCam*vec3(.03,.05,.03)+rd*.9+vec3(uT*.03,0.,0.)).r*.35;
    vec3 wcol=mix(vec3(.09,.19,.43),vec3(.62,.58,.70),sat(.38+rd.y*.6+(n-.5)*2.6+.55*max(dot(rd,uSun),0.)));
    col=mix(col,wcol,m);
  }
  col=mix(col,vec3(.55,.80,.86)*mix(.35,1.,sat(rd.y*2.+.6)),edge*.55);
  o=vec4(col,1.);
}`;

const DOWN = `
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uTh;
vec3 s(vec2 d){vec3 c=min(texture(uTex,vUv+d*uPx).rgb,vec3(24.));if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh*2.6,l);}return c;}
void main(){vec3 c=s(vec2(0.))*4.;c+=s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.));o=vec4(c/8.,1.);}`;

const UP = `
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex,uBase;uniform vec2 uPx;uniform float uMix;
vec3 s(vec2 d){return texture(uTex,vUv+d*uPx).rgb;}
void main(){vec3 c=s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.))+2.*(s(vec2(-1.,1.))+s(vec2(1.,1.))+s(vec2(-1.,-1.))+s(vec2(1.,-1.)));o=vec4(texture(uBase,vUv).rgb+c/12.*uMix,1.);}`;

const FINAL = `
precision highp float;in vec2 vUv;out vec4 o;uniform sampler2D uTex,uBloom;uniform float uAmt,uExp,uT,uAsp,uShade;
vec3 aces(vec3 v){
  v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;
  vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;
  return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);
}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec2 c=vUv-.5;
  vec2 ca=c*dot(c,c)*.006;
  vec3 col=vec3(texture(uTex,vUv+ca).r,texture(uTex,vUv).g,texture(uTex,vUv-ca).b);
  col+=texture(uBloom,vUv).rgb*uAmt;
  float vg=dot(c*vec2(min(uAsp,1.),1.),c*vec2(min(uAsp,1.),1.));
  col*=1.-vg*.55;
  float sh=uAsp>1.?smoothstep(.72,.12,vUv.x):smoothstep(.62,.30,vUv.y);
  sh=max(sh,smoothstep(.76,.93,vUv.x)*step(1.,uAsp)*.95);
  col*=mix(vec3(1.),vec3(.20,.21,.30),sh*uShade);
  col*=mix(1.,.55,smoothstep(.84,1.,vUv.y));
  col=aces(col*uExp*1.55);
  col=mix(col*12.92,1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,col));
  col+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.022;
  o=vec4(col,1.);
}`;

export function createPost(renderer, shared, q) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
  const mk = (fs, uniforms) =>
    new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: QUAD_VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
  const U = (v) => ({ value: v });
  const half = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const depth = new THREE.DepthTexture(4, 4, THREE.FloatType);
  const rtScene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.samples, depthTexture: depth });
  const rtAtm = new THREE.WebGLRenderTarget(4, 4, half);
  const rtHdr = new THREE.WebGLRenderTarget(4, 4, half);
  const N = 5;
  const downs = Array.from({ length: N }, () => new THREE.WebGLRenderTarget(4, 4, half));
  const ups = Array.from({ length: N - 1 }, () => new THREE.WebGLRenderTarget(4, 4, half));
  const inv = new THREE.Matrix4();
  const res = new THREE.Vector2();
  const s = {
    uDepth: U(depth), uInv: U(inv), uCam: U(new THREE.Vector3()), uMode: U(0), uShaft: U(0), uBeam: U(0), uSteps: U(q.steps), uFrame: U(0),
    uLampP: U(new THREE.Vector3()), uLampD: U(new THREE.Vector3(0, 0, 1)), uWhite: U(0), uOver: U(1), uGlow: U(0), uHome: U(new THREE.Vector3(0, -297, 0)),
  };
  const mAtm = mk(ATMOS, { ...shared, ...s });
  const mComp = mk(COMP, { ...shared, ...s, uColor: U(rtScene.texture), uAtm: U(rtAtm.texture), uAtmRes: U(new THREE.Vector2()) });
  const mDown = mk(DOWN, { uTex: U(null), uPx: U(new THREE.Vector2()), uTh: U(0) });
  const mUp = mk(UP, { uTex: U(null), uBase: U(null), uPx: U(new THREE.Vector2()), uMix: U(1) });
  const mFinal = mk(FINAL, { uTex: U(rtHdr.texture), uBloom: U(ups[0].texture), uAmt: U(0.3), uExp: U(1), uT: shared.uT, uAsp: U(1), uShade: U(0) });
  const pass = (m, target) => {
    quad.material = m;
    renderer.setRenderTarget(target);
    renderer.render(scene, cam);
  };
  return {
    s, final: mFinal.uniforms, depth, res,
    setSize(w, h) {
      res.set(w, h);
      rtScene.setSize(w, h);
      rtHdr.setSize(w, h);
      const aw = Math.max(2, Math.round(w * q.atm));
      const ah = Math.max(2, Math.round(h * q.atm));
      rtAtm.setSize(aw, ah);
      mComp.uniforms.uAtmRes.value.set(aw, ah);
      mFinal.uniforms.uAsp.value = w / h;
      let x = w, y = h;
      for (let i = 0; i < N; i++) {
        x = Math.max(2, x >> 1);
        y = Math.max(2, y >> 1);
        downs[i].setSize(x, y);
        if (i < N - 1) ups[i].setSize(x, y);
      }
    },
    render(opaque, clear, camera) {
      s.uFrame.value = (s.uFrame.value + 0.61803399) % 1;
      renderer.setRenderTarget(rtScene);
      renderer.clear();
      renderer.render(opaque, camera);
      inv.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      s.uCam.value.copy(camera.position);
      pass(mAtm, rtAtm);
      pass(mComp, rtHdr);
      renderer.setRenderTarget(rtHdr);
      renderer.render(clear, camera);
      let src = rtHdr;
      for (let i = 0; i < N; i++) {
        mDown.uniforms.uTex.value = src.texture;
        mDown.uniforms.uPx.value.set(1 / src.width, 1 / src.height);
        mDown.uniforms.uTh.value = i === 0 ? 1.0 : 0;
        pass(mDown, downs[i]);
        src = downs[i];
      }
      for (let i = N - 2; i >= 0; i--) {
        mUp.uniforms.uTex.value = src.texture;
        mUp.uniforms.uBase.value = downs[i].texture;
        mUp.uniforms.uPx.value.set(0.5 / src.width, 0.5 / src.height);
        mUp.uniforms.uMix.value = 0.85;
        pass(mUp, ups[i]);
        src = ups[i];
      }
      pass(mFinal, null);
    },
  };
}
