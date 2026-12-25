/* Moteur du survol : relief calculé sur la puce graphique, eau, nuages en volume, arbres et objets en instances. WebGL 2, sans bibliothèque. */
(() => {
  const { MONDES, HEURES, relief } = window.LJMondes;
  /* La course du soleil : d'une lumière à l'autre sans coupure. Entre jour et nuit, un astre se couche avant que l'autre se lève. */
  const mel = (a, b, k) => a + (b - a) * k, mel3 = (a, b, k) => a.map((x, i) => mel(x, b[i], k));
  const versAstre = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
  const fondu = (a, b, k) => {
    const q = k * k * (3 - 2 * k), r = {};
    for (const n of ["zen", "hor", "amb", "teinte"]) r[n] = mel3(a[n], b[n], q);
    for (const n of ["lueur", "nuit", "bk", "lu"]) r[n] = mel(a[n], b[n], q);
    if (Math.abs(a.nuit - b.nuit) < 0.5) {
      let d = (b.az - a.az) % 6.28318;
      if (Math.abs(d) > 3.14159) d -= Math.sign(d) * 6.28318;
      return { ...r, sol: mel3(a.sol, b.sol, q), az: a.az + d * q, el: mel(a.el, b.el, q) };
    }
    const s = k < 0.5 ? a : b, f = Math.abs(2 * k - 1), g = f * f * (3 - 2 * f);
    return { ...r, sol: s.sol.map((x) => x * g), az: s.az, el: s.el * mel(0.1, 1, g) };
  };
  const TRI = "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}";
  const TETE = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;\n";
  const COMMUN = `
uniform sampler2D uH,uN,uB;uniform vec3 uCam,uL,uSol,uZen,uHor,uAmb;uniform float uDemi,uBoucle,uT,uBrume,uLueur,uNuit,uAur,uMel;uniform sampler2D uM;
vec2 uvp(vec2 p){return p/(2.*uDemi)+.5;}
vec4 tN(vec2 p){vec4 t=texture(uN,uvp(p));if(uMel>.002)t.z=mix(t.z,texture(uM,uvp(p)).z,uMel);return t;}
vec2 plie(vec2 p){if(uBoucle<.5)return p;vec2 t=mod(p+uDemi,4.*uDemi);return mix(t,4.*uDemi-t,step(2.*uDemi,t))-uDemi;}
vec2 sens(vec2 p){if(uBoucle<.5)return vec2(1);return 1.-2.*mod(floor(uvp(p)),2.);}
float haut(vec2 p){vec4 t=textureLod(uH,uvp(p),0.);return t.x+t.y;}
float hautL(vec2 p,float l){vec4 t=textureLod(uH,uvp(p),l);return t.x+t.y;}
vec3 norm3(vec4 t,vec2 p){vec2 s=t.xy*sens(p);return normalize(vec3(s.x,sqrt(max(1.-dot(s,s),.0004)),s.y));}
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 cielBase(vec3 d){
  float y=max(d.y,0.);float s=max(dot(d,uL),0.);
  vec3 c=mix(uHor,uZen,pow(1.-exp(-y*3.4),.8));
  c+=uSol*(.10*pow(s,5.)*uLueur*(1.-.6*y)+.12*pow(s,60.));
  return c;
}
vec3 ciel(vec3 d){
  vec3 c=cielBase(d);float s=dot(d,uL);
  c+=uSol*mix(6.,5.,uNuit)*smoothstep(mix(.99978,.99980,uNuit),mix(.99989,.99987,uNuit),s);
  if(d.y>0.){
    vec2 q=d.xz/(d.y+.22);
    float ci=texture(uB,q*.16+uT*.0006).r*.6+texture(uB,q*vec2(.55,.20)+3.).a*.4;
    c=mix(c,uHor*1.05+uSol*.05,smoothstep(.50,.80,ci)*.42*smoothstep(.02,.25,d.y)*(1.-.75*uNuit));
    if(uNuit>.02){
      float nu=uNuit*uNuit;vec3 g=d*190.;vec3 k=floor(g);float r=hh(k.xy+k.z*37.3);vec3 f=fract(g)-.5;
      float e=smoothstep(.976,1.,r)*smoothstep(.34,.0,length(f))*(.6+.4*sin(uT*(1.+r*3.)+r*900.));
      float vl=pow(max(1.-abs(dot(d,normalize(vec3(.55,.35,.62)))),0.),7.)*(texture(uB,q*.5).r*.9+.1);
      c+=nu*(e*vec3(.9,1.,1.25)*3.2*smoothstep(0.,.2,d.y)+vl*vec3(.11,.115,.20));
      if(uAur>.5){
        float a=0.;vec2 z=d.xz/(d.y+.12);
        float jt=hh(d.xy*913.+d.z*77.);for(int i=0;i<10;i++){float fi=(float(i)+jt)*.1;vec2 w=z*(1.+fi*.55);float n=texture(uB,w*vec2(.055,.10)+vec2(uT*.0022,uT*.0009)).r;
          a+=pow(max(1.-abs(n-.5)*7.5,0.),2.)*(1.-fi)*(.55+.45*texture(uB,w*.9+uT*.004).g);}
        a*=.1*smoothstep(.03,.25,d.y);
        c+=nu*a*mix(vec3(.10,1.45,.62),vec3(.55,.25,1.15),smoothstep(.25,.75,d.y+a*.2))*1.5;
      }
    }
  }
  return c;
}
vec3 brume(vec3 c,vec3 p){
  vec3 v=p-uCam;float l=length(v);vec3 d=v/max(l,1e-5);
  float k=2.1;float dy=d.y*k;float f=abs(dy)>1e-3?(1.-exp(-min(l*dy,40.)))/dy:l;
  float o=1.-exp(-uBrume*exp(-max(uCam.y,0.)*k)*max(f,0.)-uBrume*.12*l);
  return mix(c,cielBase(normalize(vec3(d.x,max(d.y,.0)+.03,d.z))),clamp(o,0.,1.));
}
vec3 fin(vec3 x){x=max(x,0.)*.70;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
vec3 lumi(vec3 alb,vec3 n,float om,float ao){
  float d=max(dot(n,uL),0.);
  vec3 a=uAmb*(.55+.45*n.y)+uSol*.045*(.5-.5*n.y);
  a+=uSol*.06*max(dot(n,normalize(vec3(-uL.x,.15,-uL.z))),0.);
  return alb*(uSol*d*om+a*ao);
}
`;
  const VS_SOL = COMMUN + `
layout(location=0) in vec2 g;uniform mat4 uVP;uniform vec2 uC;uniform float uS,uNb,uLod;out vec3 vP;
void main(){
  float d=max(abs(g.x),abs(g.y))/(uNb*.5);float m=smoothstep(.72,.96,d);
  vec2 q=g-mod(g,2.)*m;vec2 p=uC+q*uS;
  float h=hautL(p,uLod+m);vP=vec3(p.x,h,p.y);gl_Position=uVP*vec4(vP,1.);
}`;
  const FS_SOL = (m) => COMMUN + `
in vec3 vP;out vec4 o;uniform vec3 uDed;
${m.sol}
vec4 tri(vec3 p,vec3 w,float s){return texture(uB,p.xz*s)*w.y+texture(uB,p.zy*s)*w.x+texture(uB,p.xy*s)*w.z;}
void main(){
  vec2 e=abs(vP.xz-uDed.xy);if(max(e.x,e.y)<uDed.z)discard;
  float dist=length(vP-uCam);
  vec4 t=tN(vP.xz);vec3 n=norm3(t,vP.xz);
  float f=texture(uH,uvp(vP.xz)).z*smoothstep(.34,.60,n.y);
  vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;
  vec3 q=vP;q.xz=plie(vP.xz);
  vec4 a=tri(vP,w,1.7),b=tri(vP,w,14.),c=tri(vP,w,mix(38.,24.,step(.5,f)));
  vec4 c0=tri(vP.zyx,w.zyx,8.3);c=mix(c,c0,.45);c.g=mix(c.g*1.15,.46,smoothstep(.9,4.,dist));
  float bo,li;vec3 alb=matiere(q,n,f,a,b,c,bo,li);
  float pr=1./(1.+dist*dist*1.4);
  vec4 fi=tri(vP,w,96.);
  float r1=(b.g-.5)*1.1+(b.r-.5)*.9,r2=(fi.g-.5)*.9+(fi.b-.5)*.5;
  vec3 T=normalize(cross(n,vec3(0.,.02,1.))),B=cross(T,n);
  float px=1.;
  vec4 b1=tri(vP+T*.0035,w,14.)-b,b2=tri(vP+B*.0035,w,14.)-b,a1=tri(vP+T*.02,w,1.7)-a,a2=tri(vP+B*.02,w,1.7)-a;
  const vec4 K=vec4(.65,.06,0.,.45);
  vec2 gr=vec2(dot(b1,K),dot(b2,K))*3.0*smoothstep(9.,1.,dist)*(1.-.6*f)+vec2(dot(a1,K),dot(a2,K))*2.6;
  gr+=vec2(dot(tri(vP+T*.0006,w,96.)-fi,K),dot(tri(vP+B*.0006,w,96.)-fi,K))*3.0*smoothstep(1.4,.05,dist);
  if(f>.4)gr+=vec2(tri(vP+T*.002,w,24.).g-c.g,tri(vP+B*.002,w,24.).g-c.g)*2.6*smoothstep(12.,1.,dist);
  n=normalize(n-(T*gr.x+B*gr.y)*bo);
  ${m.n === 2 ? "float rp=sin(vP.x*1500.+vP.z*420.+a.r*16.+b.r*3.);n=normalize(n+vec3(.16,0.,.05)*rp*smoothstep(.55,.02,dist)*smoothstep(.02,.05,vP.y));" : ""}
  alb*=mix(1.,.74+.52*fi.r,smoothstep(1.6,.1,dist)*(1.-li*.6));
  float ao=t.a*(1.-.35*f*(1.-c.g));
  vec3 col=lumi(alb,n,t.z,ao);
  ${m.n === 5 ? "col+=vec3(.02,.17,.26)*uSol*.20*pow(1.-max(n.y,0.),2.)*(.4+.6*t.z);" : ""}
  if(li>.0){vec3 v=normalize(uCam-vP);col+=uSol*li*.10*pow(max(dot(n,normalize(v+uL)),0.),26.)*t.z;}
  ${m.eau ? "if(vP.y<0.)col*=.7;" : ""}
  ${m.n === 0 ? "vec3 mer=(uSol*(.30+.35*max(uL.y,0.))+uAmb*1.1)*.72*(.86+.28*texture(uB,vP.xz*.11).r);col=mix(col,mer,smoothstep(5.,8.5,length(vP.xz))*smoothstep(.75,1.1,uCam.y));" : ""}
  o=vec4(fin(brume(col,vP)),1.);
}`;
  const VS_EAU = COMMUN + `uniform mat4 uVP;out vec3 vP;
void main(){vec2 g=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vP=vec3(uCam.x+g.x*50.,0.,uCam.z+g.y*50.);gl_Position=uVP*vec4(vP,1.);}`;
  const v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join()})`;
  const FS_EAU = (m) => COMMUN + `
in vec3 vP;out vec4 o;
vec2 onde(vec2 p,float s,vec2 v){float e=.012;vec2 u=p*s+v*uT;float a=texture(uB,u).r;return vec2(texture(uB,u+vec2(e,0)).r-a,texture(uB,u+vec2(0,e)).r-a)/e;}
void main(){
  vec2 p=vP.xz;vec3 V=uCam-vP;float dist=length(V);V/=dist;
  float h=haut(p);if(h>.0015)discard;
  float loin=1./(1.+dist*dist*.30);
  vec2 g=onde(p,3.1,vec2(.010,.006))*.030+onde(p,9.,vec2(-.018,.022))*.034+onde(p.yx,31.,vec2(.05,.03))*.030*smoothstep(3.,.2,dist)+onde(p,88.,vec2(-.12,.10))*.020*smoothstep(.6,.03,dist);
  g*=${m.eau.vague.toFixed(2)}*mix(.35,1.,loin);
  vec3 n=normalize(vec3(-g.x,1.,-g.y));
  float fond=haut(p+g*.02*min(1.,-h*60.));fond=min(fond,0.);
  float d=-fond;float trajet=d*(1.+.6/max(V.y,.25));
  vec4 tn=tN(p);
  vec4 bt=mix(texture(uB,p*6.),texture(uB,p.yx*2.3+.4),.55),bt2=texture(uB,p*31.);
  vec3 fo=${v3(m.eau.fond)}*(.72+.5*bt.r);
  ${m.n === 1 ? "float co=smoothstep(.56,.70,bt2.g*.45+bt.g*.55)*smoothstep(.003,.006,d);fo=mix(fo,vec3(.16,.17,.09),co*.75);" : ""}
  float ca=pow(1.-abs(texture(uB,p*24.+g*2.+uT*.012).r-texture(uB,p*27.-uT*.010).a)*1.7,7.);
  fo*=1.+ca*1.2*smoothstep(.03,.002,d)*smoothstep(1.4,.1,dist);
  vec3 ab=exp(-trajet*${v3(m.eau.abs)});
  vec3 lum=uSol*max(uL.y,.12)*tn.z+uAmb;
  vec3 sous=(fo*ab+${v3(m.eau.prof)}*(1.-ab))*lum;
  float F=.02+.98*pow(1.-max(dot(n,V),0.),5.);
  vec3 R=reflect(-V,normalize(vec3(-g.x*.42,1.,-g.y*.42)));R.y=abs(R.y)+.004;
  vec3 ref=ciel(R)*.96;
  float t=.012;vec3 q;bool vu=false;
  for(int i=0;i<18;i++){q=vP+R*t;if(q.y>2.6)break;if(q.y<haut(q.xz)){vu=true;break;}t*=1.34;}
  if(vu){vec4 u=tN(q.xz);vec3 m2=norm3(u,q.xz);float f=texture(uH,uvp(q.xz)).z;
    vec3 al=mix(${m.n === 5 ? "vec3(.62,.78,.88)" : m.n === 1 ? "vec3(.55,.47,.34)" : "vec3(.20,.18,.16)"},${m.n === 0 || m.n === 4 ? "vec3(.16,.10,.03)" : "vec3(.06,.10,.03)"},f);
    ref=brume(lumi(al,m2,u.z,u.a),q);}
  vec3 col=mix(sous,ref,clamp(F,0.,1.));
  vec3 H=normalize(V+uL);float ec=pow(max(dot(n,H),0.),mix(260.,1400.,loin));
  col+=uSol*ec*mix(1.2,5.,loin)*tn.z*(.15+F*3.);
  float vg=.5+.5*sin(d*${m.n === 1 ? "2600." : "3400."}-uT*1.1+bt.r*9.);
  float ec2=smoothstep(.0042,.0,d)*smoothstep(.42,.75,bt2.r*.5+vg*.55)+smoothstep(.0011,.0,d)*.8;
  ${m.n === 1 ? "float rx=smoothstep(.016,.010,d)*smoothstep(1.75,2.15,length(p*vec2(.86,1.18)))*smoothstep(.0045,.007,d)*smoothstep(.60,.82,texture(uB,p*23.+uT*.006).r*.55+bt2.a*.55)*.8;ec2=max(ec2,rx);" : ""}
  col=mix(col,vec3(.86)*lum,clamp(ec2,0.,1.)*.75);
  o=vec4(fin(brume(col,vP)),1.);
}`;
  const VS_ARBRE = (m) => COMMUN + `
layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in float k;uniform mat4 uVP;uniform float uNb,uCel;out vec3 vP,vN,vC;out float vO,vK;
void main(){
  float nb=uNb;vec2 id=vec2(float(gl_InstanceID)-nb*floor(float(gl_InstanceID)/nb),floor(float(gl_InstanceID)/nb))-nb*.5+floor(uCam.xz/uCel);
  vec2 r=vec2(hh(id),hh(id+71.7));float r3=hh(id+13.1),r4=hh(id-37.9);
  vec2 p=(id+r)*uCel;vec4 t=textureLod(uH,uvp(p),0.);float h=t.x+t.y;
  vec4 tn=textureLod(uN,uvp(p),0.);if(uMel>.002)tn.z=mix(tn.z,textureLod(uM,uvp(p),0.).z,uMel);vec3 n=norm3(tn,p);
  float dist=length(vec3(p.x,h,p.y)-uCam);
  ${m.arbre.forme === "glace"
    ? "float champ=smoothstep(.46,.60,textureLod(uB,p*.42,0.).r+.10*r4);float ok=step(h,-.004)*step(r3,champ);h=.0;float ta=uCel*(.36+.42*r4);n=vec3(0,1,0);"
    : `float ok=step(r3,t.z*1.15-.06)*step(.0016,h)*step(${m.n === 3 ? ".42" : ".60"},n.y);float ta=${m.arbre.taille.toFixed(4)}*(.55+.75*r4);`}
  ta*=ok*smoothstep(nb*uCel*.5,nb*uCel*.36,dist);
  float an=r3*40.;mat2 M=mat2(cos(an),-sin(an),sin(an),cos(an));
  vec3 q=a;q.xz=M*q.xz;vec3 nn=b;nn.xz=M*nn.xz;
  ${m.arbre.forme === "glace" ? "q.y=q.y*.16+sin(uT*.7+r3*20.)*.012;" : "float ve=sin(uT*1.5+p.x*30.+r3*6.)*.035+sin(uT*3.1+r4*30.)*.012;q.x+=ve*a.y*a.y;q.xz*=.85+.4*r;"}
  vP=vec3(p.x,h-ta*.03,p.y)+q*ta;vN=nn;vK=k;
  vec3 A=${v3(m.arbre.a)},B=${v3(m.arbre.b)},C=${v3(m.arbre.c)};
  float cc=${m.n === 0 || m.n === 4 ? "textureLod(uB,p*1.7,0.).r*.62+r4*.40" : "r4"};
  vC=mix(A,B,smoothstep(.42,.62,cc));vC=mix(vC,C,step(.86,r3/max(t.z,.2)));vC*=.75+.5*hh(id+5.);
  vO=tn.z;gl_Position=ta<=0.?vec4(2.,2.,2.,1.):uVP*vec4(vP,1.);
}`;
  const FS_ARBRE = (m) => COMMUN + `in vec3 vP,vN,vC;in float vO,vK;out vec4 o;
void main(){
  vec3 n=normalize(vN);vec3 v=normalize(uCam-vP);
  ${m.arbre.forme === "glace" ? "" : "if(!gl_FrontFacing&&vK>.5)n=-n;"}
  vec3 al=vK<.0?vec3(.10,.07,.05):vC*mix(.38,1.15,clamp(vK-1.,0.,1.));
  ${m.arbre.forme === "arbre" || m.arbre.forme === "acacia" ? `if(vK>.5){vec3 w=abs(n);w/=w.x+w.y+w.z;vec4 f=texture(uB,vP.xz*260.)*w.y+texture(uB,vP.zy*260.)*w.x+texture(uB,vP.xy*260.)*w.z;
    float d=length(vP-uCam);if(f.r+f.g*.5<mix(.62,.20,max(dot(n,v),0.))*smoothstep(1.2,.05,d))discard;al*=mix(1.,.35+1.3*f.g,smoothstep(1.5,.1,d));n=normalize(n+(f.rga-.45)*1.3);}` : ""}
  ${m.arbre.forme === "glace" ? "vec4 f=texture(uB,vP.xz*90.);al*=.80+.35*f.r;n=normalize(n+vec3(f.r-.5,0.,f.a-.5)*.35);" : ""}
  vec3 c=lumi(al,n,vO,${m.arbre.forme === "glace" ? "1." : ".45+.55*clamp(vK-1.,0.,1.)"});
  ${m.arbre.forme === "glace" ? "" : "c+=al*uSol*.34*vO*pow(max(dot(-v,uL),0.),3.)*step(.5,vK);c+=al*uSol*.06*vO;"}
  o=vec4(fin(brume(c,vP)),1.);
}`;
  const VS_OBJET = COMMUN + `
layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in float k;uniform mat4 uVP;uniform vec4 uO[24];uniform float uTaille;out vec3 vP,vN;out float vK,vI;
void main(){vec4 i=uO[gl_InstanceID];float c=cos(i.w),s=sin(i.w);mat2 M=mat2(c,s,-s,c);vec3 q=a,n=b;q.xz=M*q.xz;n.xz=M*n.xz;vP=i.xyz+q*uTaille;vN=n;vK=k;vI=float(gl_InstanceID);gl_Position=uVP*vec4(vP,1.);}`;
  const FS_OBJET = COMMUN + `in vec3 vP,vN;in float vK,vI;out vec4 o;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 al=vec3(.16,.085,.045);float em=0.;
  int k=int(vK+.5);
  if(k==1)al=vec3(.50,.13,.05);else if(k==2)al=vec3(.86,.84,.80);else if(k==3)al=vec3(.62,.05,.03);
  else if(k==4){al=vec3(1.,.55,.20);em=1.;}
  else if(k==5){float z=floor(fract(vI*.37+atan(vN.z,vN.x)/6.2832)*16.);vec3 A=mix(vec3(.85,.16,.03),mix(vec3(.05,.12,.28),vec3(.88,.60,.08),step(.5,fract(vI*.41))),step(.4,fract(vI*.29)));al=mod(z,2.)<.5?A:vec3(.86,.80,.70);em=.35;}
  vec3 c=lumi(al,n,1.,1.)+al*uSol*.10*max(dot(-n,uL),0.);c+=al*em*uNuit*(k==4?3.5:.55)*vec3(1.,.62,.30);
  o=vec4(fin(brume(c,vP)),1.);}`;
  const VS_OISEAU = COMMUN + `uniform mat4 uVP;uniform vec4 uV[4];out vec3 vP;
void main(){int i=gl_InstanceID;vec4 v=uV[i/12];float f=float(i-(i/12)*12);float a=hh(vec2(f,v.w)),b=hh(vec2(f+9.,v.w));
  float r=.10+.05*a;float an=uT*(.16/(.6+a*.2))+v.w*2.+a*1.5;vec3 c=v.xyz+vec3(cos(an)*r*1.6,(b-.5)*.035+sin(uT*.4+b*6.)*.008,sin(an)*r);
  vec3 d=normalize(vec3(-sin(an)*1.6,0.,cos(an))),s=vec3(d.z,0.,-d.x);
  float bt=sin(uT*(7.+a*3.)+b*20.);
  vec3 Q[6]=vec3[6](vec3(.5,0,0),vec3(-.35,0,0),vec3(-.1,1.,1.),vec3(.5,0,0),vec3(-.35,0,0),vec3(-.1,-1.,1.));
  vec3 q=Q[gl_VertexID];vP=c+(d*q.x+s*q.y*1.15+vec3(0,1,0)*(q.z*bt*.62))*.0030;gl_Position=uVP*vec4(vP,1.);}`;
  const FS_OISEAU = COMMUN + `in vec3 vP;out vec4 o;void main(){o=vec4(fin(brume(uAmb*.22+uSol*.02,vP)),1.);}`;
  const VS_LAMPE = COMMUN + `layout(location=0) in vec4 a;uniform mat4 uVP;uniform float uHt;out float vI;out vec3 vP;
void main(){vP=a.xyz;gl_Position=uVP*vec4(a.xyz,1.);float d=length(a.xyz-uCam);gl_PointSize=clamp(uHt*.019*(.6+a.w)/d,2.2,uHt*.10);vI=(.75+.25*sin(uT*(1.5+a.w*4.)+a.w*50.))*smoothstep(14.,2.,d);}`;
  const FS_LAMPE = COMMUN + `in float vI;in vec3 vP;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float g=pow(max(1.-r,0.),2.6)*.75+smoothstep(.22,.05,r);o=vec4(vec3(1.,.60,.24)*g*vI*uNuit,0.);}`;

  const FS_CUIT = TETE + `uniform sampler2D uH;uniform vec3 uL;uniform float uDemi,uPas;out vec4 o;
float H(vec2 u){vec4 t=textureLod(uH,u,0.);return t.x+t.y;}
void main(){
  vec2 u=gl_FragCoord.xy*uPas;float e=uPas,k=1./(4.*uDemi*e);
  float a=H(u-vec2(e,0)),b=H(u+vec2(e,0)),c=H(u-vec2(0,e)),d=H(u+vec2(0,e));
  vec3 n=normalize(vec3((a-b)*k,1.,(c-d)*k));
  float h=max(H(u),0.)+.0015,l=length(uL.xz);vec2 di=uL.xz/l;float pe=uL.y/l,om=1.,t=2.*uDemi*e*1.4;
  for(int i=0;i<56;i++){float y=h+t*pe;if(y>3.)break;float g=H(u+di*t/(2.*uDemi));om=min(om,.5+(y-g)*16./(t+.02));if(om<=0.)break;t*=1.105;t+=.002;}
  float ao=0.;
  for(int i=0;i<10;i++){float an=float(i)*.6283+.3;vec2 q=vec2(cos(an),sin(an));float m=0.;
    for(int j=0;j<4;j++){float r=.012*pow(2.5,float(j));m=max(m,(H(u+q*r/(2.*uDemi))-h)/r);}
    ao+=1.-m/sqrt(1.+m*m);}
  o=vec4(n.xz,smoothstep(0.,1.,clamp(om,0.,1.)),pow(clamp(ao*.1,0.,1.),1.25));
}`;
  const FS_NUAGE = (m) => COMMUN + `
uniform sampler2D uZ;uniform sampler3D uD;uniform vec2 uTai;uniform vec3 uDx,uDy,uDz;uniform float uPres,uLoin,uGrain,uCouv;out vec4 o;
const float Y0=${m.nuage.y0.toFixed(3)},Y1=${m.nuage.y1.toFixed(3)};
float dens(vec3 p,bool fin2){
  float y=(p.y-Y0)/(Y1-Y0);if(y<0.||y>1.)return 0.;
  vec4 gd=textureLod(uB,p.zx*.043+.17,0.);
  vec2 w=p.xz*${m.nuage.ech.toFixed(3)}+uT*vec2(.0035,.0012)+(gd.ra-.5)*1.3;
  float c=textureLod(uB,w*.33,0.).r*.62+textureLod(uB,w*.95+.3,0.).a*.38;
  ${m.nuage.trou[2] ? `c-=.42*smoothstep(${(m.nuage.trou[2] * 1.25).toFixed(3)},${(m.nuage.trou[2] * 0.45).toFixed(3)},length(p.xz-vec2(${m.nuage.trou[0].toFixed(2)},${m.nuage.trou[1].toFixed(2)})));` : ""}
  float pr=smoothstep(0.,.18,y)*smoothstep(1.,.30,y);
  float s=smoothstep(1.-uCouv-.10,1.-uCouv+.22,c+.08)*pr;
  if(s<=0.)return 0.;
  vec3 q=p*vec3(2.1,2.6,2.1)*${(m.nuage.y1 - m.nuage.y0 > 0.3 ? 1 : 1.7).toFixed(2)}+vec3(uT*.006,0.,uT*.002)+(gd.arr-.5)*vec3(2.,.6,2.);
  float n=textureLod(uD,q,0.).r;if(fin2)n=n*.72+textureLod(uD,q*3.7+.4,0.).r*.28;
  return max(s-(1.-n)*.92,0.)*${m.nuage.dens.toFixed(1)}*2.2;
}
void main(){
  vec2 u=gl_FragCoord.xy/uTai;vec3 rd=normalize(uDz+uDx*(u.x*2.-1.)+uDy*(u.y*2.-1.));
  float z=texture(uZ,u).r*2.-1.;float dz=2.*uPres*uLoin/(uLoin+uPres-z*(uLoin-uPres));
  float mx=dz/dot(rd,normalize(uDz));if(z>.99999)mx=60.;
  float a=(Y0-uCam.y)/rd.y,b=(Y1-uCam.y)/rd.y;float t0=max(min(a,b),0.),t1=min(max(a,b),min(mx,24.));
  o=vec4(0.);if(t1<=t0)return;
  float N=float(PAS);float gr=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uGrain*.618);
  float T=1.;vec3 C=vec3(0);float mu=dot(rd,uL);
  float ph=mix(.55+.45*mu*mu,1.9*pow(.5+.5*mu,7.)+.5,.6);
  float lg=min(t1-t0,16.);
  for(int i=0;i<PAS;i++){
    float x0=float(i)/N,x1=float(i+1)/N;float t=t0+lg*pow((float(i)+gr)/N,2.);float dt=lg*(x1*x1-x0*x0);
    vec3 p=uCam+rd*t;float d=dens(p,t<3.5);if(d<=.001)continue;
    float s=dens(p+uL*.035,false)*.035+dens(p+uL*.10,false)*.07;
    float y=(p.y-Y0)/(Y1-Y0);
    vec3 l=uSol*(exp(-s*1.1)*.74+exp(-s*.22)*.13)*ph+uAmb*(.38+.85*y);
    float e=exp(-d*dt);vec3 c=l*.82;
    c=brume(c,p);
    C+=T*(1.-e)*c;T*=e;if(T<.02)break;
  }
  float al=1.-T;o=vec4(al>.001?fin(C/al)*al:vec3(0),al);
}`;
  const FS_CIEL = COMMUN + `uniform vec2 uTai;uniform vec3 uDx,uDy,uDz;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/uTai;o=vec4(fin(ciel(normalize(uDz+uDx*(u.x*2.-1.)+uDy*(u.y*2.-1.)))),1.);}`;
  const FS_FIN = TETE + `uniform sampler2D uA,uW,uB;uniform vec2 uTai,uSp;uniform float uVoile,uT,uNuit,uLu,uVit,uFlux;uniform vec3 uTeinte;out vec4 o;
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
/* Traversée : six rideaux de nuages éclairés, du plus proche au plus loin, qui grossissent et passent de chaque côté. */
vec4 rafale(vec2 q,float V){
  vec4 s=vec4(0.);float g=uFlux*6.,b=fract(g)/6.,k=floor(g);
  vec3 cl=mix(vec3(1.),uTeinte,.20),om=mix(vec3(.52,.57,.74),uTeinte*.9,.16);
  vec2 ld=normalize(uSp-.5+vec2(.001,.25))*.028;
  for(int i=0;i<6;i++){
    float f=1.-float(i+1)/6.+b,id=float(i)+k;
    vec2 p=q*mix(1.05,.13,pow(f,.6))+vec2(hh(vec2(id,3.)),hh(vec2(id,9.)))*7.;
    float n=texture(uB,p).r*.60+texture(uB,p*2.6+.3).r*.27+texture(uB,p*6.3+.7).r*.13;
    float l=texture(uB,p+ld).r*.60+texture(uB,(p+ld)*2.6+.3).r*.27+.065;
    float th=mix(.74,.16,V)-.10*dot(q,q);
    float d=smoothstep(th,th+.26,n)*smoothstep(0.,.30,f)*(1.-smoothstep(.82,1.,f))*.94;
    s.rgb+=(1.-s.a)*d*mix(om,cl,clamp(.62+(n-l)*4.2,0.,1.));s.a+=(1.-s.a)*d;
  }
  float p1=smoothstep(.80,1.,V);s.rgb+=(1.-s.a)*p1*mix(om,cl,.6);s.a+=(1.-s.a)*p1;
  return s;
}
void main(){
  vec2 u=gl_FragCoord.xy/uTai,e=.75/vec2(textureSize(uW,0));vec2 c=u-.5;
  vec3 a=texture(uA,u).rgb;
  float fl=uVit*dot(c,c);if(fl>.004){vec3 s=a;for(int i=1;i<5;i++)s+=texture(uA,u-c*fl*.10*float(i)).rgb;a=s/5.;}
  vec4 w=texture(uW,u)*.16;for(int i=0;i<8;i++){float an=float(i)*.7854+.2;float ra=i%2==0?1.5:2.9;w+=texture(uW,u+e*ra*vec2(cos(an),sin(an)))*.105;}
  vec3 r=a*(1.-w.a)+w.rgb;
  float as=uTai.x/uTai.y;
  if(uLu>.001){vec2 q=(u-uSp)*vec2(as,1.);float l=length(q);r+=uTeinte*uLu*(.20*exp(-l*3.2)+.10*exp(-l*14.));}
  r=mix(vec3(dot(r,vec3(.3,.59,.11))),r,.98);r=mix(r,r*r*(3.-2.*r),.28);
  r*=1.-dot(c,c)*.55;
  if(uVoile>.001){
    vec4 ra=rafale(c*vec2(as,1.),uVoile);
    r=r*(1.-ra.a)+ra.rgb*mix(vec3(1.),vec3(.13,.17,.29),uNuit);
  }
  r+=(hh(gl_FragCoord.xy+fract(uT)*61.)-.5)*.016;o=vec4(r,1.);
}`;

  /* --- Géométries --- */
  const Forme = () => {
    const v = [];
    const tri = (a, b, c, k, n) => {
      if (!n) {
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const l = Math.hypot(...n) || 1;
        n = n.map((x) => x / l);
        n = [n, n, n];
      }
      const ks = Array.isArray(k) ? k : [k, k, k];
      [a, b, c].forEach((p, i) => v.push(...p, ...n[i], ks[i]));
    };
    const quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k); };
    return { v, tri, quad };
  };
  const alea = (g) => () => ((g = (g * 16807) % 2147483647) / 2147483647);
  const cylindre = (F, p, q, r0, r1, n, k) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832;
      const P = (o, r, t) => [o[0] + Math.cos(t) * r, o[1], o[2] + Math.sin(t) * r];
      F.quad(P(p, r0, a), P(q, r1, a), P(q, r1, b), P(p, r0, b), k);
    }
  };
  const FORMES = {
    sapin() {
      const F = Forme(), r = alea(77);
      cylindre(F, [0, 0, 0], [0, 0.3, 0], 0.035, 0.03, 4, -1);
      const n = 7;
      for (let e = 0; e < 5; e++) {
        const y0 = 0.12 + e * 0.165, y1 = y0 + 0.30, R = 0.27 * (1 - e * 0.17);
        for (let i = 0; i < n; i++) {
          const a = ((i + e * 0.5) / n) * 6.2832, b = a + 6.2832 / n, m = (a + b) / 2;
          const j = 0.8 + r() * 0.35, d = -0.05 * r();
          const A = [Math.cos(a) * R * 0.72, y0 + 0.05, Math.sin(a) * R * 0.72], B = [Math.cos(b) * R * 0.72, y0 + 0.05, Math.sin(b) * R * 0.72], M = [Math.cos(m) * R * j, y0 + d, Math.sin(m) * R * j], S = [0, y1, 0];
          F.tri(S, M, A, [1.95, 1.75, 1.05]);
          F.tri(S, B, M, [1.95, 1.05, 1.75]);
        }
      }
      return F.v;
    },
    boule(F, c, R, ap, g, k0) {
      const r = alea(g), n = 7, m = 4, P = [];
      for (let j = 0; j <= m; j++) {
        P.push([]);
        for (let i = 0; i < n; i++) {
          const t = (j / m) * 3.1416, a = ((i + j * 0.5) / n) * 6.2832, q = j === 0 || j === m ? 1 : 0.82 + r() * 0.36;
          P[j].push([c[0] + Math.sin(t) * Math.cos(a) * R * q, c[1] + Math.cos(t) * R * ap * q, c[2] + Math.sin(t) * Math.sin(a) * R * q]);
        }
      }
      const k = (p) => 1.1 + 0.9 * Math.min(1, Math.max(0, (p[1] - c[1]) / (R * ap) * 0.5 + 0.5)) * k0;
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const a = P[j][i], b = P[j][(i + 1) % n], d = P[j + 1][i], e = P[j + 1][(i + 1) % n];
        const o = j % 2;
        const N = (p) => { const u = [p[0] - c[0], (p[1] - c[1]) / ap, p[2] - c[2]], l = Math.hypot(...u) || 1; return u.map((x) => x / l); };
        const T = (x, y, z) => F.tri(x, y, z, [k(x), k(y), k(z)], [N(x), N(y), N(z)]);
        T(a, b, o ? e : d);
        T(o ? a : b, e, d);
      }
    },
    arbre() {
      const F = Forme();
      cylindre(F, [0, 0, 0], [0.02, 0.5, 0], 0.045, 0.03, 4, -1);
      FORMES.boule(F, [0, 0.62, 0], 0.34, 0.9, 5, 1);
      FORMES.boule(F, [0.22, 0.46, 0.1], 0.22, 0.85, 9, 0.8);
      FORMES.boule(F, [-0.2, 0.5, -0.12], 0.24, 0.8, 14, 0.85);
      return F.v;
    },
    acacia() {
      const F = Forme();
      cylindre(F, [0, 0, 0], [0.08, 0.6, 0], 0.03, 0.02, 4, -1);
      cylindre(F, [0.06, 0.4, 0], [-0.18, 0.66, 0.05], 0.018, 0.012, 3, -1);
      FORMES.boule(F, [0.08, 0.72, 0], 0.42, 0.24, 5, 1);
      FORMES.boule(F, [-0.24, 0.68, 0.08], 0.24, 0.28, 8, 0.9);
      return F.v;
    },
    palmier() {
      const F = Forme(), r = alea(41);
      let p = [0, 0, 0];
      for (let i = 0; i < 4; i++) {
        const t = (i + 1) / 4, q = [0.16 * t * t, 0.78 * t, 0.03 * t];
        cylindre(F, p, q, 0.022 - i * 0.003, 0.019 - i * 0.003, 4, -1);
        p = q;
      }
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * 6.2832 + r() * 0.35, L = 0.36 + r() * 0.1, m = 0.12 + r() * 0.16, c = Math.cos(a), s = Math.sin(a);
        const P = (t, w) => { const x = L * t; const y = m * Math.sin(t * 2.2) - 0.30 * t * t * t; return [p[0] + c * x - s * w, p[1] + y - Math.abs(w) * 0.55, p[2] + s * x + c * w]; };
        const W = [0.012, 0.062, 0.058, 0.0];
        for (let j = 0; j < 3; j++) {
          const t0 = j / 3, t1 = (j + 1) / 3, k0 = 1.45 + t0 * 0.4, k1 = 1.45 + t1 * 0.4;
          for (const g of [1, -1]) {
            F.tri(P(t0, 0), P(t0, g * W[j]), P(t1, 0), [k0, k0, k1]);
            F.tri(P(t0, g * W[j]), P(t1, g * W[j + 1]), P(t1, 0), [k0, k1, k1]);
          }
        }
      }
      return F.v;
    },
    glace() {
      const F = Forme(), n = 9, R = [1, 0.84, 1.08, 0.94, 1.02, 0.8, 0.96, 1.1, 0.88], P = (i, y, k) => { const a = (i / n) * 6.2832 + 0.2; return [Math.cos(a) * R[i % n] * k, y, Math.sin(a) * R[i % n] * k]; };
      for (let i = 0; i < n; i++) {
        F.tri([0, 1, 0], P(i + 1, 0.9, 0.97), P(i, 0.9, 0.97), 2);
        F.quad(P(i, 0.9, 0.97), P(i + 1, 0.9, 0.97), P(i + 1, -0.6, 1.02), P(i, -0.6, 1.02), 1.7);
      }
      return F.v;
    },
    coque(F, L, l, h, k, k2) {
      const S = [], n = 8;
      for (let i = 0; i <= n; i++) {
        const t = i / n, w = l * Math.pow(Math.sin(Math.min(1, 0.12 + t * 0.95) * 3.1416), 0.55), y = h * (1 + 0.75 * Math.pow(Math.abs(t * 2 - 1), 2.5)), x = (t - 0.5) * L;
        S.push([[x, y, w], [x * 0.88, -0.05, w * 0.45], [x * 0.88, -0.05, -w * 0.45], [x, y, -w]]);
      }
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < 3; j++) F.quad(S[i][j], S[i][j + 1], S[i + 1][j + 1], S[i + 1][j], k);
        F.quad([S[i][0][0], h * 0.85, S[i][0][2] * 0.92], [S[i + 1][0][0], h * 0.85, S[i + 1][0][2] * 0.92], [S[i + 1][3][0], h * 0.85, S[i + 1][3][2] * 0.92], [S[i][3][0], h * 0.85, S[i][3][2] * 0.92], k2);
      }
    },
    boite(F, a, b, k, k2) {
      const [x, y, z] = a, [X, Y, Z] = b;
      F.quad([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z], k);
      F.quad([X, y, z], [x, y, z], [x, Y, z], [X, Y, z], k);
      F.quad([X, y, Z], [X, y, z], [X, Y, z], [X, Y, Z], k);
      F.quad([x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z], k);
      F.quad([x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z], k2 ?? k);
    },
    voile(F, x, y0, y1, l0, l1, k, bosse, lattes) {
      const n = lattes, P = (i, u) => { const t = i / n, l = l0 + (l1 - l0) * Math.pow(t, 1.6), e = 0.06 * Math.sin(t * 9.4); return [x + (u - 0.35) * l + t * 0.05, y0 + (y1 - y0) * t + u * 0.05, bosse * Math.sin(u * 3.1416) + (u > 0.9 ? e * 0.2 : 0)]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) F.quad(P(i, j / 4), P(i, (j + 1) / 4), P(i + 1, (j + 1) / 4), P(i + 1, j / 4), k);
    },
    jonque() {
      const F = Forme();
      FORMES.coque(F, 1.5, 0.22, 0.13, 0, 0);
      FORMES.boite(F, [-0.55, 0.11, -0.14], [0.15, 0.27, 0.14], 0, 0);
      FORMES.boite(F, [-0.50, 0.17, -0.145], [0.10, 0.215, 0.145], 4, 0);
      for (const [x, h, l] of [[-0.42, 0.95, 0.42], [0.02, 1.28, 0.58], [0.48, 0.9, 0.40]]) {
        cylindre(F, [x, 0.1, 0], [x, h + 0.05, 0], 0.013, 0.008, 4, 0);
        FORMES.voile(F, x, 0.32, h, l, l * 0.45, 1, 0.08, 6);
      }
      return F.v;
    },
    voilier() {
      const F = Forme();
      FORMES.coque(F, 1.2, 0.15, 0.09, 2, 0);
      FORMES.boite(F, [-0.22, 0.07, -0.08], [0.16, 0.14, 0.08], 2, 2);
      cylindre(F, [0.05, 0.05, 0], [0.05, 1.5, 0], 0.010, 0.006, 4, 2);
      const a = (t, u) => [0.03 - u * 0.52 * (1 - t), 0.2 + t * 1.25, 0.09 * Math.sin(u * 3.14) * (1 - t)];
      const b = (t, u) => [0.60 - t * 0.55 - u * 0.42 * (1 - t), 0.14 + t * 1.1, 0.08 * Math.sin(u * 3.14) * (1 - t)];
      for (const P of [a, b]) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) F.quad(P(i / 4, j / 3), P(i / 4, (j + 1) / 3), P((i + 1) / 4, (j + 1) / 3), P((i + 1) / 4, j / 3), 2);
      return F.v;
    },
    chalutier() {
      const F = Forme();
      FORMES.coque(F, 1.3, 0.24, 0.17, 3, 0);
      FORMES.boite(F, [-0.42, 0.14, -0.14], [-0.02, 0.46, 0.14], 2, 3);
      FORMES.boite(F, [-0.40, 0.32, -0.145], [-0.015, 0.40, 0.145], 4, 2);
      cylindre(F, [0.18, 0.12, 0], [0.18, 0.85, 0], 0.014, 0.010, 4, 2);
      cylindre(F, [-0.2, 0.46, 0], [-0.2, 0.75, 0], 0.012, 0.010, 4, 2);
      return F.v;
    },
    ballon() {
      const F = Forme(), n = 16, m = 10, P = (i, j) => { const t = j / m, a = (i / n) * 6.2832; const r = t < 0.72 ? Math.sin(Math.min(1, t * 1.02) * 2.0) * 0.5 : 0.5 * Math.sin(0.72 * 1.02 * 2) * (1 - (t - 0.72) / 0.28 * 0.82); const y = t < 0.72 ? 0.45 - 0.0 + Math.cos(t * 2.0) * 0.55 : 0.45 + Math.cos(1.44) * 0.55 - (t - 0.72) * 1.35; return [Math.cos(a) * Math.max(r, 0.001), y, Math.sin(a) * Math.max(r, 0.001)]; };
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
        const N = q.map((p) => { const d = [p[0], (p[1] - 0.42) * 0.8, p[2]], l = Math.hypot(...d) || 1; return d.map((x) => x / l); });
        F.tri(q[0], q[1], q[2], 5, [N[0], N[1], N[2]]);
        F.tri(q[0], q[2], q[3], 5, [N[0], N[2], N[3]]);
      }
      FORMES.boite(F, [-0.06, -0.36, -0.06], [0.06, -0.26, 0.06], 0, 0);
      for (const [x, z] of [[-0.05, -0.05], [0.05, -0.05], [0.05, 0.05], [-0.05, 0.05]]) cylindre(F, [x, -0.27, z], [x * 1.4, 0.13, z * 1.4], 0.003, 0.003, 3, 0);
      return F.v;
    },
  };
  const OBJ = { jonque: 0.030, voilier: 0.024, chalutier: 0.026, ballon: 0.060 };

  /* --- Bruits : une texture 2D à 4 canaux et un volume 3D, tous deux raccordables --- */
  const mat = (cam, asp, fov, pres, loin) => {
    const cy = Math.cos(cam.lacet), sy = Math.sin(cam.lacet), cp = Math.cos(cam.tangage), sp = Math.sin(cam.tangage), cr = Math.cos(cam.roulis), sr = Math.sin(cam.roulis);
    const f = [sy * cp, sp, -cy * cp], d0 = [cy, 0, sy], h0 = [-sy * sp, cp, cy * sp];
    const d = d0.map((x, i) => x * cr + h0[i] * sr), h = h0.map((x, i) => x * cr - d0[i] * sr);
    const t = Math.tan(fov / 2), e = [cam.x, cam.y, cam.z], dot = (a) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
    const a = 1 / (t * asp), b = 1 / t, k = -(loin + pres) / (loin - pres), l = (-2 * loin * pres) / (loin - pres);
    const df = -dot(f);
    return {
      vp: new Float32Array([a * d[0], b * h[0], -k * f[0], f[0], a * d[1], b * h[1], -k * f[1], f[1], a * d[2], b * h[2], -k * f[2], f[2], a * dot(d), b * dot(h), k * df + l, -df]),
      f, dx: d.map((x) => x * t * asp), dy: h.map((x) => x * t),
    };
  };

  class Survol {
    constructor(canvas, petit) {
      this.c = canvas;
      this.petit = petit;
      const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
      this.ok = false;
      if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return;
      const inf = gl.getExtension("WEBGL_debug_renderer_info");
      if (inf && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(inf.UNMASKED_RENDERER_WEBGL)) && !/survol=force/.test(location.search)) return;
      this.gl = gl;
      this.par = gl.getExtension("KHR_parallel_shader_compile");
      gl.getExtension("EXT_texture_filter_anisotropic");
      this.ok = true;
      this.ech = petit ? 0.65 : 0.8;
      this.heure = 1;
      this.vide = gl.createVertexArray();
      this.cache = {};
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.ok = false; this.perdu?.(); });
    }
    async prog(vs, fs, cle) {
      if (cle && this.cache[cle]) return this.cache[cle];
      const gl = this.gl, p = gl.createProgram(), S = [];
      for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const o = gl.createShader(t);
        gl.shaderSource(o, s.startsWith("#version") ? s : TETE + s);
        gl.compileShader(o);
        gl.attachShader(p, o);
        S.push(o);
      }
      gl.linkProgram(p);
      if (this.par) while (!gl.isContextLost() && !gl.getProgramParameter(p, this.par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16));
      else await new Promise((r) => setTimeout(r, 0));
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("shader " + (cle || "") + " " + S.map((o) => gl.getShaderInfoLog(o)).join("\n"));
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(p, n); }
      const o = { p, u };
      if (cle) this.cache[cle] = o;
      return o;
    }
    tex(w, h, int, fmt, type, data, filtre, bord, mips) {
      const gl = this.gl, t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, t);
      if (mips) gl.texStorage2D(gl.TEXTURE_2D, mips, int, w, h);
      else gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, data);
      if (mips && data) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, fmt, type, data); gl.generateMipmap(gl.TEXTURE_2D); }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : filtre);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtre);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, bord);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, bord);
      return t;
    }
    maille(v, tailles, idx) {
      const gl = this.gl, a = gl.createVertexArray();
      gl.bindVertexArray(a);
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, v instanceof Float32Array ? v : new Float32Array(v), gl.STATIC_DRAW);
      const pas = tailles.reduce((x, y) => x + y, 0);
      let o = 0;
      tailles.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, pas * 4, o * 4); o += n; });
      if (idx) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }
      gl.bindVertexArray(null);
      return { a, n: idx ? idx.length : v.length / pas };
    }
    async attente() {
      const gl = this.gl, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      for (let i = 0; i < 2000 && !gl.isContextLost(); i++) {
        await new Promise((r) => setTimeout(r, 4));
        const e = gl.clientWaitSync(s, 0, 0);
        if (e === gl.ALREADY_SIGNALED || e === gl.CONDITION_SATISFIED) break;
      }
      gl.deleteSync(s);
    }
    async cuit(P, tex, n, pose, tuile, avance) {
      const gl = this.gl, fb = gl.createFramebuffer(), jeton = this.jeton;
      for (let y = 0; y < n; y += tuile) for (let x = 0; x < n; x += tuile) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        gl.viewport(0, 0, n, n);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(x, y, tuile, tuile);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.useProgram(P.p);
        pose(P.u);
        gl.bindVertexArray(this.vide);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.disable(gl.SCISSOR_TEST);
        await this.attente();
        if (this.jeton !== jeton || gl.isContextLost()) { gl.deleteFramebuffer(fb); throw new Error("abandon"); }
        avance?.((y * n + x * tuile + tuile * tuile) / (n * n));
      }
      return fb;
    }
    async commun() {
      if (this.B) return;
      const gl = this.gl;
      const n = 512, m = this.petit ? 48 : 64, bruit = await window.LJBruit(n, m);
      this.B = this.tex(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bruit.plat, gl.LINEAR, gl.REPEAT, 10);
      const an = gl.getExtension("EXT_texture_filter_anisotropic");
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, this.petit ? 2 : 6);
      await new Promise((r) => setTimeout(r, 0));
      this.D = gl.createTexture();
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_3D, this.D);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, m, m, m, 0, gl.RED, gl.UNSIGNED_BYTE, bruit.volume);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      this.nb = this.petit ? 128 : 192;
      const N = this.nb, V = new Float32Array((N + 1) ** 2 * 2), I = new Uint32Array(N * N * 6);
      let k = 0;
      for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { V[k++] = x - N / 2; V[k++] = y - N / 2; }
      k = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = y * (N + 1) + x, b = a + N + 1; I[k++] = a; I[k++] = b; I[k++] = a + 1; I[k++] = a + 1; I[k++] = b; I[k++] = b + 1; }
      this.grille = this.maille(V, [2], I);
    }
    async charge(id, heure, avance = () => {}) {
      const gl = this.gl, m = MONDES[id];
      this.pret = false;
      this.trans = null;
      this.ombres = false;
      this.mel = 0;
      this.libere();
      this.m = m;
      const jeton = (this.jeton = {});
      const vivant = () => { if (this.jeton !== jeton || gl.isContextLost()) throw new Error("abandon"); };
      const pas = this.petit ? 26 : 48;
      const progs = Promise.all([
        this.prog(VS_SOL, FS_SOL(m), id + "s"), m.eau ? this.prog(VS_EAU, FS_EAU(m), id + "e") : null,
        this.prog(VS_ARBRE(m), FS_ARBRE(m), id + "a"), this.prog(VS_OBJET, FS_OBJET, "o"), this.prog(VS_OISEAU, FS_OISEAU, "b"),
        this.prog(VS_LAMPE, FS_LAMPE, "l"), this.prog(TRI, FS_NUAGE(m).replaceAll("PAS", pas), id + "n"), this.prog(TRI, FS_CIEL, "c"), this.prog(TRI, FS_FIN, "f"),
      ]);
      progs.catch(() => null);
      await this.commun();
      vivant();
      avance(0.12);
      const R = await this.prog(TRI, relief(m.relief), id + "r"), C = await this.prog(TRI, FS_CUIT, "q");
      vivant();
      const n = this.n = this.taille0 || (this.petit ? 1024 : 2048), bord = m.boucle ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE;
      this.C = C;
      this.H = this.tex(n, n, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR, bord, Math.log2(n) + 1);
      this.N = this.tex(n, n, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR, bord, Math.log2(n) + 1);
      const k = 256, T = this.tex(k, k, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.NEAREST, gl.CLAMP_TO_EDGE);
      const pose = (q) => (u) => { gl.uniform2f(u.uCoin, -m.demi, -m.demi); gl.uniform1f(u.uPas, (2 * m.demi) / q); };
      const f1 = await this.cuit(R, T, k, pose(k), k);
      vivant();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f1);
      const F = new Float32Array(k * k * 4);
      gl.readPixels(0, 0, k, k, gl.RGBA, gl.FLOAT, F);
      this.cpu = { k, h: Float32Array.from({ length: k * k }, (_, i) => F[i * 4] + F[i * 4 + 1]), f: Float32Array.from({ length: k * k }, (_, i) => F[i * 4 + 2]) };
      gl.deleteFramebuffer(f1);
      gl.deleteTexture(T);
      const f2 = await this.cuit(R, this.H, n, pose(n), n / 8, (x) => avance(0.15 + 0.5 * x));
      vivant();
      gl.deleteFramebuffer(f2);
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, this.H);
      gl.generateMipmap(gl.TEXTURE_2D);
      await this.eclaire(heure, (x) => avance(0.65 + 0.25 * x));
      vivant();
      [this.pS, this.pE, this.pA, this.pO, this.pB, this.pL, this.pN, this.pC, this.pF] = await progs;
      vivant();
      this.arbre = this.maille(FORMES[m.arbre.forme](), [3, 3, 1]);
      this.objet = m.objets ? this.maille(FORMES[m.objets](), [3, 3, 1]) : null;
      this.place();
      this.taille(true);
      avance(1);
      this.pret = true;
    }
    async eclaire(heure, avance, doux) {
      const gl = this.gl, h = HEURES[heure], L = versAstre(h.az, h.el);
      const X = this.N2 || this.tex(this.n, this.n, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR, this.m.boucle ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE, Math.log2(this.n) + 1);
      const m = this.m, f = await this.cuit(this.C, X, this.n, (u) => {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.H);
        gl.uniform1i(u.uH, 0);
        gl.uniform3f(u.uL, ...L);
        gl.uniform1f(u.uDemi, m.demi);
        gl.uniform1f(u.uPas, 1 / this.n);
      }, this.n / 8, avance);
      gl.deleteFramebuffer(f);
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, X);
      gl.generateMipmap(gl.TEXTURE_2D);
      if (!this.H) return;
      this.N2 = this.N;
      this.N = X;
      this.heure = heure;
      if (doux === "garde") { this.mel = 0; this.ombres = false; return; }
      if (doux) { this.mel = 1; this.ombres = true; return; }
      this.trans = null;
      this.ombres = false;
      this.mel = 0;
      this.regle(h);
    }
    regle(h) { this.lum = h; this.L = versAstre(h.az, h.el); }
    /* La lumière change tout de suite, les ombres suivent en fondu dès qu'elles sont prêtes. */
    vire(heure) { this.trans = { de: this.lum, a: HEURES[heure], k: 0 }; }
    fond(t) {
      const q = this.trans, dt = Math.max(0, Math.min(0.25, t - (this.tv ?? t)));
      this.tv = t;
      if (this.ombres) { this.mel = Math.max(0, this.mel - dt / 1.2); if (!this.mel) this.ombres = false; }
      if (!q) return;
      q.k = Math.min(1, q.k + dt / 2.4);
      this.regle(q.k < 1 ? fondu(q.de, q.a, q.k) : { ...q.a });
      if (q.k >= 1) this.trans = null;
    }
    sol(x, z) {
      const { k, h } = this.cpu, m = this.m, q = (v) => {
        let u = (v / (2 * m.demi) + 0.5);
        if (m.boucle) { u = ((u % 2) + 2) % 2; if (u > 1) u = 2 - u; }
        return Math.min(k - 1.001, Math.max(0, u * k - 0.5));
      };
      const a = q(x), b = q(z), i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, o = j * k + i;
      return (h[o] * (1 - f) + h[o + 1] * f) * (1 - g) + (h[o + k] * (1 - f) + h[o + k + 1] * f) * g;
    }
    place() {
      const m = this.m, r = alea(4242), P = [], gl = this.gl;
      const cherche = (test, R) => { for (let i = 0; i < 400; i++) { const x = (r() - 0.5) * 2 * R, z = (r() - 0.5) * 2 * R; if (test(x, z, this.sol(x, z))) return [x, z]; } return null; };
      this.obj = [];
      for (let i = 0; i < (m.nObj || 0); i++) {
        const air = m.objets === "ballon";
        const p = air ? [(r() - 0.5) * 3 + 0.3, (r() - 0.5) * 3 - 0.9] : cherche((x, z, h) => h < -0.006 && [0, 1, 2, 3, 4, 5, 6, 7].every((a) => this.sol(x + Math.cos(a * 0.785) * 0.07, z + Math.sin(a * 0.785) * 0.07) < -0.004), i < 5 ? 0.9 : 2.2);
        if (p) this.obj.push({ x: p[0], z: p[1], y: air ? this.sol(...p) + 0.18 + r() * 0.42 : 0, a: r() * 6.28, r: air ? 0.05 : 0.012 + r() * 0.02, v: (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.05) });
      }
      const foyers = Array.from({ length: 9 }, () => cherche((x, z, h) => (m.n === 3 ? h < -0.008 : h > 0.004 && h < 0.42), m.n === 3 ? 1.7 : m.demi * 0.62)).filter(Boolean);
      for (let i = 0; i < (m.lampes || 0); i++) {
        const c = foyers[i % foyers.length], a = r() * 6.28, d = Math.pow(r(), 1.4) * (m.n === 1 ? 0.26 : 0.36), x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d, h = this.sol(x, z);
        if (m.n === 1 ? h < -0.0015 && h > -0.03 : m.n === 3 ? h < -0.002 : h > 0.002 && h < 0.6) P.push(x, Math.max(h, 0) + 0.003, z, r());
      }
      /* Villas sur pilotis : des chapelets de lumières posés sur l'eau. */
      for (const [cx, cz, R, a0, a1, n] of m.villas || []) for (let i = 0; i < n; i++) {
        const a = mel(a0, a1, (i + r() * 0.3) / n), q = R * (1 + (i % 2 ? 0.07 : 0)), x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
        if (this.sol(x, z) < 0.002) P.push(x, 0.005, z, 2.2 + r() * 1.4);
      }
      this.nl = P.length / 4;
      this.lampes = this.maille(new Float32Array(P.length ? P : 4), [4]);
      const lo = this.lo = new Float32Array(24 * 4);
      this.lampesObj = this.maille(lo, [4]);
      gl.bindVertexArray(this.lampesObj.a);
      this.lob = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lob);
      gl.bufferData(gl.ARRAY_BUFFER, lo, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
      gl.bindVertexArray(null);
      const v = m.vues.map((q) => q.slice(1));
      this.vol = Float32Array.from([0, 1, 2, 3].flatMap((i) => { const q = v[i % v.length]; const x = q[0] * 0.45 + q[3] * 0.55, z = q[2] * 0.45 + q[5] * 0.55; return [x, Math.max(this.sol(x, z), 0) + 0.10 + i * 0.03, z, i + 1.5]; }));
    }
    libere() {
      const gl = this.gl;
      for (const k of ["H", "N", "N2"]) { if (this[k]) gl.deleteTexture(this[k]); this[k] = null; }
      for (const k of ["arbre", "objet", "lampes", "lampesObj"]) { if (this[k]) gl.deleteVertexArray(this[k].a); this[k] = null; }
    }
    taille(force) {
      const gl = this.gl, r = Math.min(devicePixelRatio || 1, this.petit ? 2 : 1.5) * this.ech;
      const w = Math.max(2, Math.round(this.c.clientWidth * r)), h = Math.max(2, Math.round(this.c.clientHeight * r));
      if (!force && this.w === w && this.h === h) return;
      this.w = this.c.width = w;
      this.h = this.c.height = h;
      const q = this.cib;
      if (q) { [q.a, q.z, q.w].forEach((t) => gl.deleteTexture(t)); [q.f, q.g, q.k].forEach((t) => gl.deleteFramebuffer(t)); [q.rc, q.rz].forEach((t) => gl.deleteRenderbuffer(t)); }
      const c = (this.cib = {}), ms = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
      c.rc = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, c.rc);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.RGBA8, w, h);
      c.rz = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, c.rz);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w, h);
      c.f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.f);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c.rc);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, c.rz);
      c.a = this.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR, gl.CLAMP_TO_EDGE);
      c.z = this.tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null, gl.NEAREST, gl.CLAMP_TO_EDGE);
      c.g = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.g);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.a, 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, c.z, 0);
      const d = this.petit ? 2.6 : 2;
      c.wx = Math.max(2, Math.round(w / d));
      c.wy = Math.max(2, Math.round(h / d));
      c.w = this.tex(c.wx, c.wy, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.LINEAR, gl.CLAMP_TO_EDGE);
      c.k = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.k);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.w, 0);
    }
    pose(P, M, t) {
      const gl = this.gl, u = P.u, h = this.lum, c = this.cam, m = this.m;
      gl.useProgram(P.p);
      gl.uniform1i(u.uH, 0); gl.uniform1i(u.uN, 1); gl.uniform1i(u.uB, 2); gl.uniform1i(u.uZ, 3); gl.uniform1i(u.uD, 4); gl.uniform1i(u.uM, 7); gl.uniform1f(u.uMel, this.N2 ? this.mel || 0 : 0);
      gl.uniform3f(u.uCam, c.x, c.y, c.z);
      gl.uniform3f(u.uL, ...this.L);
      gl.uniform3f(u.uSol, ...h.sol); gl.uniform3f(u.uZen, ...h.zen); gl.uniform3f(u.uHor, ...h.hor); gl.uniform3f(u.uAmb, ...h.amb);
      gl.uniform1f(u.uDemi, m.demi); gl.uniform1f(u.uBoucle, m.boucle ? 1 : 0); gl.uniform1f(u.uT, t);
      gl.uniform1f(u.uBrume, m.brume * h.bk); gl.uniform1f(u.uLueur, h.lueur); gl.uniform1f(u.uNuit, h.nuit); gl.uniform1f(u.uAur, m.n === 5 ? 1 : 0);
      if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, M.vp);
      if (u.uDx) { gl.uniform3f(u.uDx, ...M.dx); gl.uniform3f(u.uDy, ...M.dy); gl.uniform3f(u.uDz, ...M.f); }
      return u;
    }
    dessine(cam, t, { voile = 0, vitesse = 0, zone = null, flux = 0 } = {}) {
      if (!this.ok || !this.pret) return;
      const gl = this.gl, m = this.m, c = this.cib, w = this.w, h = this.h;
      this.cam = cam;
      this.fond(t);
      const pres = 0.0012, loin = 60, asp = w / h, fov = cam.fov * (asp < 0.8 ? 1.22 : 1), M = mat(cam, asp, fov, pres, loin);
      const lie = (i, x, type = gl.TEXTURE_2D) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(type, x); };
      lie(0, this.H); lie(1, this.N); lie(2, this.B); lie(3, null); lie(4, this.D, gl.TEXTURE_3D); lie(7, this.N2);
      /* Tant qu'on regarde par le hublot, on ne calcule que ce que la vitre laisse voir. */
      const coupe = (W, H) => { if (zone) gl.scissor(Math.floor(zone[0] * W), Math.floor(zone[1] * H), Math.ceil((zone[2] - zone[0]) * W) + 1, Math.ceil((zone[3] - zone[1]) * H) + 1); };
      if (zone) gl.enable(gl.SCISSOR_TEST);
      coupe(w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.f);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      let u;
      if (cam.y < 1.6) {
        const nb = m.arbre.forme === "glace" ? (this.petit ? 150 : 230) : m.arbre.forme === "acacia" ? (this.petit ? 60 : 90) : this.petit ? 84 : 150;
        u = this.pose(this.pA, M, t);
        gl.uniform1f(u.uNb, nb);
        gl.uniform1f(u.uCel, m.arbre.cel);
        gl.bindVertexArray(this.arbre.a);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, this.arbre.n, nb * nb);
      }
      if (this.objet && this.obj.length) {
        const O = new Float32Array(24 * 4);
        this.obj.forEach((o, i) => {
          const a = o.a + t * o.v, air = m.objets === "ballon";
          const x = o.x + Math.cos(a) * o.r, z = o.z + Math.sin(a) * o.r, y = o.y + (air ? Math.sin(t * 0.12 + o.a) * 0.03 : Math.sin(t * 0.9 + o.a) * 0.0006);
          O.set([x, y, z, a + (o.v > 0 ? 1.57 : -1.57)], i * 4);
          this.lo.set([x, y + (air ? -0.004 : 0.0075), z, 0.8], i * 4);
        });
        u = this.pose(this.pO, M, t);
        gl.uniform4fv(u.uO, O);
        gl.uniform1f(u.uTaille, OBJ[m.objets]);
        gl.bindVertexArray(this.objet.a);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, this.objet.n, this.obj.length);
      }
      u = this.pose(this.pB, M, t);
      gl.uniform4fv(u.uV, this.vol);
      gl.bindVertexArray(this.vide);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, 48);
      u = this.pose(this.pS, M, t);
      const N = this.nb, s0 = this.petit ? 0.005 : 0.0032, texel = (2 * m.demi) / this.n;
      gl.uniform1f(u.uNb, N);
      gl.bindVertexArray(this.grille.a);
      const haut = Math.max(0, Math.floor(Math.log2(Math.max(cam.y - Math.max(0, this.sol(cam.x, cam.z)), 0.02) / 0.5)));
      let ded = [0, 0, 0];
      for (let l = Math.min(haut, 3); l < (this.petit ? 8 : 8); l++) {
        const s = s0 * 2 ** l, cx = Math.floor(cam.x / (2 * s)) * 2 * s, cz = Math.floor(cam.z / (2 * s)) * 2 * s;
        gl.uniform2f(u.uC, cx, cz);
        gl.uniform1f(u.uS, s);
        gl.uniform1f(u.uLod, Math.max(0, Math.log2(s / texel)));
        gl.uniform3f(u.uDed, ...ded);
        gl.drawElements(gl.TRIANGLES, this.grille.n, gl.UNSIGNED_INT, 0);
        ded = [cx, cz, (N / 2) * s * 0.968];
      }
      if (this.pE) {
        this.pose(this.pE, M, t);
        gl.bindVertexArray(this.vide);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.depthMask(false);
      gl.depthFunc(gl.EQUAL);
      u = this.pose(this.pC, M, t);
      gl.uniform2f(u.uTai, w, h);
      gl.depthRange(1, 1);
      gl.depthFunc(gl.LEQUAL);
      gl.bindVertexArray(this.vide);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.depthRange(0, 1);
      if (this.lum.nuit > 0.02) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        u = this.pose(this.pL, M, t);
        gl.uniform1f(u.uHt, h);
        if (this.nl) { gl.bindVertexArray(this.lampes.a); gl.drawArrays(gl.POINTS, 0, this.nl); }
        if (this.objet) {
          gl.bindBuffer(gl.ARRAY_BUFFER, this.lob);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lo);
          gl.bindVertexArray(this.lampesObj.a);
          gl.drawArrays(gl.POINTS, 0, this.obj.length);
        }
        gl.disable(gl.BLEND);
      }
      gl.depthMask(true);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, c.f);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, c.g);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, c.k);
      gl.viewport(0, 0, c.wx, c.wy);
      coupe(c.wx, c.wy);
      lie(3, c.z);
      u = this.pose(this.pN, M, t);
      gl.uniform2f(u.uTai, c.wx, c.wy);
      gl.uniform1f(u.uPres, pres);
      gl.uniform1f(u.uLoin, loin);
      gl.uniform1f(u.uGrain, 0);
      gl.uniform1f(u.uCouv, m.nuage.couv * (this.lum.couv ?? 1));
      gl.bindVertexArray(this.vide);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      coupe(w, h);
      lie(5, c.a);
      lie(6, c.w);
      u = this.pose(this.pF, M, t);
      gl.uniform1i(u.uA, 5);
      gl.uniform1i(u.uW, 6);
      gl.uniform2f(u.uTai, w, h);
      gl.uniform1f(u.uVoile, voile);
      gl.uniform1f(u.uVit, vitesse);
      gl.uniform1f(u.uFlux, flux);
      const L = this.L, d = M.f[0] * L[0] + M.f[1] * L[1] + M.f[2] * L[2];
      const px = (M.vp[0] * L[0] + M.vp[4] * L[1] + M.vp[8] * L[2]) / Math.max(d, 0.01), py = (M.vp[1] * L[0] + M.vp[5] * L[1] + M.vp[9] * L[2]) / Math.max(d, 0.01);
      let cache = 1;
      for (let i = 1; i < 14 && cache; i++) { const q = 0.03 * 1.45 ** i; if (cam.y + L[1] * q < this.sol(cam.x + L[0] * q, cam.z + L[2] * q)) cache = 0; }
      this.lu = (this.lu ?? 0) + (cache * Math.max(0, Math.min(1, (d - 0.3) * 2)) - (this.lu ?? 0)) * 0.12;
      gl.uniform2f(u.uSp, px * 0.5 + 0.5, py * 0.5 + 0.5);
      gl.uniform1f(u.uLu, this.lu * this.lum.lu);
      gl.uniform3f(u.uTeinte, ...this.lum.teinte);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (zone) gl.disable(gl.SCISSOR_TEST);
      this.M = M;
    }
  }
  window.LJSurvol = { Survol, MONDES };
})();
