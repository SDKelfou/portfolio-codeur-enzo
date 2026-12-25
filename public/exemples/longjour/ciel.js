(() => {
  const VS = "attribute vec2 a;varying vec2 s;void main(){s=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
  const BRUIT = `
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 x){vec2 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(p),h2(p+vec2(1.,0.)),f.x),mix(h2(p+vec2(0.,1.)),h2(p+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float a=0.,b=.5;for(int i=0;i<6;i++){a+=b*n2(p);p=mat2(.8,-.6,.6,.8)*p*2.03+3.1;b*=.5;}return a;}
`;
  const RELIEF = `
vec3 vit(vec3 n,vec2 uv,float t){
  float feu=smoothstep(.45,.75,n.r)*smoothstep(.12,.35,n.r-n.b);
  float h=fract(sin(dot(floor(uv*70.),vec2(12.99,78.23)))*43758.5);
  n*=1.+feu*(.22*sin(t*(1.6+h*2.)+h*40.)+.10*sin(t*5.3+h*90.));
  float au=smoothstep(.06,.28,n.g-max(n.r,n.b*.92));
  float o=sin(uv.x*9.+t*.35)*.5+sin(uv.x*23.-t*.55+uv.y*6.)*.3+sin(uv.x*4.-t*.21)*.4;
  return n*(1.+au*o*.55);
}
vec3 jour(vec3 j,vec3 n,float k){
  vec3 a=mix(j,j*vec3(1.02,.62,.50),smoothstep(0.,.5,k));
  return mix(a,n,smoothstep(.35,1.,k));
}
vec2 creuse(sampler2D z,vec2 uv,vec2 c,float pousse,vec2 pan){
  vec2 p=uv;
  for(int i=0;i<7;i++){float d=texture2D(z,clamp(p,0.,1.)).r;p=c+(uv-c)*(1.-pousse*(.12+d))+pan*(d-.16);}
  return clamp(p,.002,.998);
}
`;

  class Toile {
    constructor(canvas, fs, options = {}) {
      this.c = canvas;
      const gl = canvas.getContext("webgl", { antialias: false, alpha: !!options.alpha, premultipliedAlpha: true, powerPreference: "high-performance" });
      this.gl = gl;
      this.ok = false;
      if (!gl) return;
      const cree = (t, src) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, src);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o));
        return o;
      };
      const p = gl.createProgram();
      gl.attachShader(p, cree(gl.VERTEX_SHADER, VS));
      gl.attachShader(p, cree(gl.FRAGMENT_SHADER, "precision highp float;varying vec2 s;" + fs));
      gl.bindAttribLocation(p, 0, "a");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return;
      gl.useProgram(p);
      this.p = p;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.u = {};
      this.n = 0;
      this.max = options.max || 1.75;
      this.ok = true;
      this.taille();
      new ResizeObserver(() => this.taille()).observe(canvas);
      canvas.addEventListener("webglcontextlost", () => { this.ok = false; canvas.classList.remove("pret"); });
    }
    loc(k) {
      if (!(k in this.u)) this.u[k] = this.gl.getUniformLocation(this.p, k);
      return this.u[k];
    }
    f(k, ...v) {
      const l = this.loc(k);
      if (l) this.gl["uniform" + v.length + "f"](l, ...v);
    }
    taille() {
      const r = Math.min(devicePixelRatio || 1, this.max);
      const w = Math.max(1, Math.round(this.c.clientWidth * r));
      const h = Math.max(1, Math.round(this.c.clientHeight * r));
      if (w !== this.c.width || h !== this.c.height) {
        this.c.width = w;
        this.c.height = h;
        this.gl.viewport(0, 0, w, h);
      }
      this.asp = w / h;
      this.f("uAsp", this.asp);
      this.f("uPx", 1 / w, 1 / h);
    }
    unite(nom) {
      const i = this.n++;
      this.gl.uniform1i(this.loc(nom), i);
      return i;
    }
    async image(url) {
      const r = await fetch(url);
      if (!r.ok) throw new Error(url);
      const b = await r.blob();
      if (self.createImageBitmap) {
        try { return await createImageBitmap(b, { colorSpaceConversion: "none" }); } catch { }
      }
      const im = new Image();
      im.src = URL.createObjectURL(b);
      await im.decode();
      return im;
    }
    pose(unite, im, repete) {
      const gl = this.gl;
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unite);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (im.close) im.close();
      return t;
    }
    dessine() {
      if (this.ok) this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    }
  }

  const FILM = BRUIT + RELIEF + `
uniform sampler2D tCab,tAile,tA,tB,tSol,tZ,tNu;
uniform float uNuit,uAsp,uCab,uZ,uStore,uMel,uT,uVoile,uScene,uPousse,uHz,uAile,uPres,uVit,uTrou,uRoul,uPart,uDef,uFil,uFlux;
uniform vec2 uHub,uEcr,uSouris,uDemi;
uniform vec3 uSoleil,uBord,uSoleilA,uBordA;
vec3 ciel(sampler2D t,vec2 uv){
  float b=max(uv.y-.405,0.)/.595;
  float v=.115*pow(b,1.35);
  float a=fract(uDef*.05),c=fract(uDef*.05+.5);
  vec2 dir=vec2(v,v*.10);
  vec3 x=texture2D(t,uv+dir*(a-.5)).rgb,y=texture2D(t,uv+dir*(c-.5)).rgb;
  return mix(x,y,abs(a-.5)*2.);
}
void main(){
  vec3 col;float ext=1.;
  if(uScene<.5){
    vec2 d=s-uEcr;
    float cr=cos(uRoul),sr=sin(uRoul);
    vec2 dr=mat2(cr,sr,-sr,cr)*vec2(d.x*uAsp,s.y-mix(uEcr.y+.02,.46,uVit));
    float zs=mix(1.,.74,uVit);
    vec2 cu=vec2(mix(.352,.50,uVit),.405)+dr*vec2(.40,.80)*zs+uSouris*vec2(.012,.006);
    cu.y+=.0012*sin(uT*1.7)+.0008*sin(uT*2.9);
    vec3 so=mix(uSoleil,uSoleilA,uMel),bo=mix(uBord,uBordA,uMel);
    col=ciel(tA,cu);
    if(uMel>.001)col=mix(col,ciel(tB,cu),uMel);
    vec2 fl=vec2(dr.x*.9+uDef*1.9,dr.y*4.2);
    float fi=n2(fl)*.55+n2(fl*2.3+7.)*.3+n2(fl*5.1+3.)*.15;
    fi=smoothstep(.60,.92,fi)*uFil;
    float pan=smoothstep(.05,.0,abs(d.x*uAsp*.8+d.y*.5-.06+uSouris.x*.25))*.07*(1.-smoothstep(.0,.5,uVit));
    float bl=1.-(1.-fi)*(1.-pan);
    col=mix(col,mix(vec3(1.,.95,.90),vec3(.22,.28,.44),uNuit),bl);ext*=1.-bl;
    float ici=step(abs(d.x*uAsp/uCab)*uHz/uZ,uDemi.x*2.2);
    vec2 w=(d*vec2(uAsp,1.)/mix(1.,1.5,uVit)-vec2(-.265,-.175)+uSouris*vec2(.018,.010)+vec2(0.,.0016*sin(uT*2.3)))/vec2(1.08,.5554)/mix(uAile,uPres,ici);
    w.x-=uVit*uVit*.10+uPart;
    if(w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){
      float al=texture2D(tAile,vec2(w.x,(w.y+3.)*.25)).r;
      float su=texture2D(tAile,vec2(w.x,w.y*.25)).r,am=texture2D(tAile,vec2(w.x,(w.y+1.)*.25)).r,ma=texture2D(tAile,vec2(w.x,(w.y+2.)*.25)).r;
      vec3 pe=mix(vec3(.90,.92,.95),vec3(1.,.20,.02),smoothstep(.3,.7,ma));
      vec3 li=pe*(su*su*so*.86+am*am*(bo*.62+so*.14));
      float wa=smoothstep(.1,.9,al);
      col=mix(col,sqrt(clamp(li,0.,1.)),wa);ext*=1.-wa;
    }
    vec2 c=uHub+(d+uSouris*vec2(-.004,-.003)*(1.-uVit))*vec2(uAsp/uCab,1.)*uHz/uZ;
    vec2 k=c-uHub;
    c=clamp(1.-abs(1.-abs(c)),.002,.998);
    {
      float m=texture2D(tCab,vec2(c.x,(c.y+2.)/3.)).r;
      float A=texture2D(tCab,vec2(c.x,c.y/3.)).r,B=texture2D(tCab,vec2(c.x,(c.y+1.)/3.)).r;
      A*=A;B*=B;
      A*=.88+.34*sin(c.x*4.+c.y*2.2+uRoul*30.);
      vec3 mur=A*so*2.5+B*bo;
      if(abs(k.x)<uDemi.x*1.5&&abs(k.y)<uDemi.y*1.35){
        float bas=-uDemi.y*1.08+uStore*uDemi.y*2.2;
        float e=k.y-bas;
        if(e<0.){
          float br=.80+.20*smoothstep(-.05,0.,e);
          vec3 st=(vec3(.83)*bo*.50+so*.13)*br*(1.-.35*smoothstep(uDemi.x*.6,uDemi.x*1.02,abs(k.x)));
          st*=1.-.45*smoothstep(.004,.0,abs(e+.026))*step(abs(k.x),uDemi.x*.34);
          st*=1.-.55*smoothstep(.0035,.0,abs(e));
          col=sqrt(clamp(st,0.,1.));ext=0.;
        }else col*=1.-.35*exp(-e*70.)*step(.02,uStore);
      }
      mur=sqrt(clamp(mur,0.,1.));
      float cm=smoothstep(.04,.96,m);
      col=mix(col,mur,cm);ext*=1.-cm;
    }
  }else{
    vec2 v=uAsp>1.1972?vec2(1.,1.1972/uAsp):vec2(uAsp/1.1972,1.);
    vec2 uv=vec2(.52,.47)+(s-.5)*v*.955;
    uv=creuse(tZ,uv,vec2(.525,.40),uPousse,uSouris*vec2(.020,.012));
    col=texture2D(tSol,uv).rgb;
    if(uNuit>.001)col=jour(col,vit(texture2D(tNu,uv).rgb,uv,uT),uNuit);
  }
  if(uVoile>.001){
    vec2 q=(s-.5)*vec2(uAsp,1.);vec4 v=vec4(0.);
    float g=uFlux*4.,b=fract(g)*.25,k=floor(g);
    for(int i=0;i<4;i++){
      float f=1.-float(i+1)*.25+b,id=float(i)+k;
      vec2 p=q*mix(5.2,.9,pow(f,.6))+vec2(h2(vec2(id,3.)),h2(vec2(id,9.)))*40.;
      float n=n2(p)*.52+n2(p*2.1+5.)*.27+n2(p*4.4+9.)*.14+n2(p*9.+2.)*.07;
      float l=n2(p+vec2(-.12,-.16))*.52+n2(p*2.1+vec2(4.75,4.66))*.27+.105;
      float th=mix(.80,.10,uVoile);
      float d=smoothstep(th,th+.28,n)*smoothstep(0.,.3,f)*(1.-smoothstep(.8,1.,f))*.95;
      v.rgb+=(1.-v.a)*d*mix(vec3(.62,.54,.68),vec3(1.,.95,.89),clamp(.6+(n-l)*2.6,0.,1.));v.a+=(1.-v.a)*d;
    }
    float pl=smoothstep(.8,1.,uVoile);v.rgb+=(1.-v.a)*pl*vec3(.85,.79,.81);v.a+=(1.-v.a)*pl;
    v.rgb*=mix(vec3(1.),vec3(.13,.17,.29),uNuit);
    col=col*(1.-v.a)+v.rgb;ext*=1.-v.a*(1.-uTrou);
  }
  col+=(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)*.014;
  float tr=uTrou;
  if(tr>0.&&tr<1.){float n=fb((s-.5)*vec2(uAsp,1.)*3.4+uT*.05);tr=smoothstep(n,n+.2,uTrou*1.2);}
  float al=1.-ext*tr;
  gl_FragColor=vec4(col*al,al);
}`;

  const FICHE = RELIEF + `
uniform sampler2D tSol,tNu,tZ;uniform float uAsp,uPousse,uZoom,uNuit,uT;uniform vec2 uSouris;
void main(){
  vec2 v=uAsp>1.1972?vec2(1.,1.1972/uAsp):vec2(uAsp/1.1972,1.);
  vec2 k=v*.84/uZoom;
  vec2 libre=max(vec2(.985)-k,0.)*.5;
  vec2 c=vec2(.5,mix(.47,.33,smoothstep(0.,1.,uNuit)))+clamp(uSouris,-1.,1.)*libre*.92;
  c=clamp(c,k*.5+.008,1.-k*.5-.008);
  vec2 uv=c+(s-.5)*k;
  uv=creuse(tZ,uv,vec2(.5,.42),uPousse,uSouris*vec2(.052,.030));
  vec3 col=texture2D(tSol,uv).rgb;
  if(uNuit>.001)col=jour(col,vit(texture2D(tNu,uv).rgb,uv,uT),uNuit);
  gl_FragColor=vec4(col,1.);
}`;

  const TERRE = `
uniform sampler2D tT,tR;uniform float uAsp,uRay;uniform vec2 uVue,uPx;
void main(){
  vec2 q=(s-.5)*vec2(uAsp,-1.)/uRay;
  float r=length(q);
  float bord=2.*uPx.y/uRay;
  if(r>1.+bord){gl_FragColor=vec4(0.);return;}
  float z=sqrt(max(1.-r*r,0.));
  vec3 n=vec3(q,z);
  float cl=cos(uVue.y),sl=sin(uVue.y);
  vec3 g=vec3(n.x,n.y*cl+n.z*sl,n.z*cl-n.y*sl);
  float lat=asin(clamp(g.y,-1.,1.)),lon=atan(g.x,g.z)+uVue.x;
  vec2 uv=vec2(fract(lon/6.2831853+.5),.5-lat/3.14159265);
  vec3 c=texture2D(tT,uv).rgb;
  float e=.0012;
  float h=texture2D(tR,uv).r,hx=texture2D(tR,uv+vec2(e,0.)).r,hy=texture2D(tR,uv+vec2(0.,e*2.)).r;
  vec3 est=normalize(vec3(n.z,0.,-n.x)+1e-4),nord=cross(n,est);
  vec3 m=normalize(n-est*(hx-h)*5.+nord*(hy-h)*5.);
  float mer=step(h,.004)*smoothstep(.10,.0,c.r-c.b*.5);
  c=pow(c,vec3(.80))*1.18;
  c=mix(c,c*.7+vec3(.01,.07,.16),mer*.8);
  vec3 L=normalize(vec3(-.55,.55,.75));
  float d=max(dot(m,L),0.);
  float sp=pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),26.)*mer;
  c*=mix(vec3(.05,.075,.15),vec3(1.28,1.24,1.18),smoothstep(.0,.95,d));c+=vec3(1.,.93,.85)*sp*.42;
  c=mix(c,vec3(.62,.80,.98),pow(1.-z,3.2)*.62*(.3+.7*d));
  float a=1.-smoothstep(1.-bord,1.+bord,r);
  gl_FragColor=vec4(clamp(c,0.,1.)*a,a);
}`;

  window.Ciel = { Toile, FILM, FICHE, TERRE };
})();
