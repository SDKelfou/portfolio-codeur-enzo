/* Les six mondes : formes du relief, matières, ambiances et points de vue. Tout est calculé, rien n'est téléchargé. Unité : le kilomètre. */
(() => {
  const BASE = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 x){vec2 p=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(p),h1(p+vec2(1,0)),f.x),mix(h1(p+vec2(0,1)),h1(p+vec2(1,1)),f.x),f.y);}
const mat2 R2=mat2(.8,-.6,.6,.8);
float fbm(vec2 p,int n){float a=0.,b=.5;for(int i=0;i<n;i++){a+=b*vn(p);p=R2*p*2.03+3.1;b*=.5;}return a;}
float rid(vec2 p,int n){float a=0.,b=.5,w=1.;for(int i=0;i<n;i++){float v=1.-abs(2.*vn(p)-1.);v*=v;a+=v*b*w;w=clamp(v*1.6,0.,1.);p=R2*p*2.07+5.7;b*=.5;}return a;}
`;
  const EROSION = `
vec3 ero(vec2 p,vec2 dir){
  vec2 ip=floor(p),fp=fract(p);vec3 va=vec3(0);float wt=0.;
  for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){
    vec2 o=vec2(i,j),pp=fp-o-h2(ip+o)*.5;float w=exp(-dot(pp,pp)*2.);wt+=w;
    float m=dot(pp,dir)*6.2831853;va+=vec3(cos(m),-sin(m)*dir)*w;
  }
  return va/wt;
}
float creuse(vec2 p,float b,vec2 g,float f,float amp,float serre){
  vec2 dir=g.yx*vec2(1.,-1.)*serre;float s=length(dir);if(s>1.6)dir*=1.6/s;
  vec3 e=vec3(0);float a=.5;
  for(int i=0;i<5;i++){e+=ero(p*f,dir+e.zy*vec2(1.,-1.)*.45)*a*vec3(1.,1.,1.);a*=.5;f*=2.05;}
  return b+e.x*amp*smoothstep(.02,.75,length(g));
}
`;
  const relief = (corps) => `#version 300 es
precision highp float;precision highp int;uniform vec2 uCoin;uniform float uPas;out vec4 o;
${BASE}${EROSION}${corps}
void main(){vec2 p=uCoin+gl_FragCoord.xy*uPas;vec2 m=monde(p);float a=floor(m.x*64.)/64.;o=vec4(a,m.x-a,m.y,1.);}`;

  const MONDES = {
    fuji: {
      n: 0, demi: 5, borne: 7, boucle: false,
      relief: `
float B(vec2 p){
  float r=length(p*vec2(1.,1.06))*(1.+.10*(fbm(p*1.3+4.,3)-.5));
  float c=2.75*exp(-max(r,.20)*.98);
  c-=.20*smoothstep(.25,.03,r);
  return c+.05+(fbm(p*1.1+9.,5)-.42)*.34*smoothstep(.9,3.2,r);
}
vec2 monde(vec2 p){
  float b=B(p),e=.006;vec2 g=vec2(B(p+vec2(e,0))-b,B(p+vec2(0,e))-b)/e;
  float r=length(p);
  float h=creuse(p,b,g,2.6,.085*smoothstep(.16,.55,r),.95);
  h+=(fbm(p*34.,4)-.5)*.014+(vn(vec2(atan(p.y,p.x)*13.,r*2.))-.5)*.05*smoothstep(.18,.3,r)*smoothstep(1.4,.35,r);
  float lac=length((p-vec2(1.55,2.75))*vec2(.62,1.))+(fbm(p*2.6,4)-.5)*.75;
  h=mix(h,-.035+.05*smoothstep(.45,.78,lac),smoothstep(1.02,.50,lac));
  float bord=smoothstep(4.2,5.,max(abs(p.x),abs(p.y)));h=mix(h,.06,bord);
  float f=smoothstep(1.02,.72,h+(fbm(p*5.,4)-.5)*.5)*smoothstep(.012,.03,h);
  f*=smoothstep(.30,.42,fbm(p*2.2+31.,4)+.10*smoothstep(.1,.5,h));
  return vec2(h,f);
}`,
      sol: `
vec3 matiere(vec3 p,vec3 n,float f,vec4 a,vec4 b,vec4 c,out float bosse,out float lisse){
  float y=p.y;bosse=1.;lisse=0.;
  vec3 roche=mix(vec3(.135,.078,.060),vec3(.055,.045,.046),a.r);roche*=.55+.9*b.a;
  vec3 herbe=mix(vec3(.085,.092,.030),vec3(.19,.135,.052),a.a);
  vec3 col=mix(roche,herbe,smoothstep(.9,.4,y)*smoothstep(.62,.86,n.y));
  vec3 bois=mix(vec3(.026,.045,.016),vec3(.23,.085,.018),smoothstep(.46,.70,a.r*.5+c.r*.5));
  bois=mix(bois,vec3(.24,.135,.03),smoothstep(.60,.78,c.a));bois*=.25+.85*c.g;
  col=mix(col,bois,f);
  float ne=smoothstep(1.02,1.30,y+(a.r-.5)*.62+(b.r-.5)*.30+(n.y-.6)*.5);
  col=mix(col,vec3(.86,.90,.96),ne);bosse=mix(1.,.28,ne);lisse=ne;
  return col;
}`,
      eau: { fond: [0.07, 0.08, 0.06], abs: [95, 42, 30], prof: [0.006, 0.03, 0.045], vague: 0.6 },
      nuage: { y0: 0.42, y1: 0.80, couv: 0.56, dens: 26, ech: 0.62, trou: [1.45, 2.55, 1.35] },
      arbre: { forme: "sapin", taille: 0.017, cel: 0.0125, a: [0.030, 0.052, 0.018], b: [0.27, 0.095, 0.018], c: [0.26, 0.145, 0.03] },
      brume: 0.045, lampes: 260,
      vues: [["Le sommet", 1.5, 1.95, 2.4, 0, 1.55, 0], ["Le cratère", 0.12, 2.62, 0.95, 0, 2.05, -0.1], ["Le lac", 1.77, 0.09, 3.45, 0.3, 0.75, 0.2], ["La forêt", 2.55, 0.42, 1.5, 0.9, 0.55, 0.2], ["Sur les nuages", -3.6, 1.0, 1.9, 0, 1.05, 0]],
    },
    tuamotu: {
      n: 1, demi: 4, borne: 6.5, boucle: false,
      relief: `
vec2 monde(vec2 p){
  vec2 q=p*vec2(.86,1.18);float an=atan(q.y,q.x),r=length(q);
  float R=1.95+.42*sin(an*2.+.6)+.16*sin(an*3.+2.)+.07*sin(an*7.);
  float d=r-R+(fbm(p*3.,4)-.5)*.20;
  float dedans=smoothstep(.10,-.25,d);
  float fond=mix(-.42,-.0035,smoothstep(.40,.06,d));
  fond=mix(fond,-.013-.020*fbm(p*2.2+3.,4)*smoothstep(-.2,-1.1,d),dedans);
  fond+=dedans*.013*smoothstep(.60,.74,vn(p*11.))*smoothstep(.45,.6,fbm(p*3.+8.,3));
  float pas=smoothstep(.36,.50,fbm(vec2(an*2.6,3.)+p*.35,4));
  float motu=smoothstep(.13,.015,abs(d+.01)+(fbm(p*9.,4)-.5)*.10)*pas;
  float h=fond+motu*(.0165+.004*fbm(p*20.,3));
  for(int i=0;i<7;i++){
    vec2 c=(h2(vec2(float(i),7.))-.5)*vec2(3.3,2.1);float s=.10+.16*h1(vec2(float(i),3.));
    float l=length((p-c)*vec2(1.,1.+.5*h1(vec2(float(i),9.))))+(fbm(p*7.+float(i),4)-.5)*.13;
    float ile=smoothstep(s,s*.45,l);
    h=mix(h,max(h,.0055+.030*s*8.*pow(ile,1.6)*(.8+.4*fbm(p*9.,3))),smoothstep(s*1.75,s*.80,l));
  }
  float f=smoothstep(.0042,.0070,h);
  return vec2(h,f);
}`,
      sol: `
vec3 matiere(vec3 p,vec3 n,float f,vec4 a,vec4 b,vec4 c,out float bosse,out float lisse){
  bosse=.6;lisse=0.;
  vec3 sable=vec3(.80,.69,.52)*(.86+.24*b.r);sable*=mix(.62,1.,smoothstep(.0002,.0022,p.y));
  vec3 bois=mix(vec3(.030,.070,.018),vec3(.085,.125,.032),a.r)*(.3+1.1*c.g);
  return mix(sable,bois,f*smoothstep(.25,.5,a.a+f*.35));
}`,
      eau: { fond: [0.80, 0.72, 0.54], abs: [118, 20, 13], prof: [0.002, 0.045, 0.125], vague: 0.8 },
      nuage: { y0: 0.75, y1: 1.25, couv: 0.36, dens: 24, ech: 0.62, trou: [0, 0, 0] },
      arbre: { forme: "palmier", taille: 0.017, cel: 0.0145, a: [0.045, 0.095, 0.022], b: [0.08, 0.135, 0.030], c: [0.14, 0.15, 0.04] },
      objets: "voilier", nObj: 9, brume: 0.022, lampes: 170,
      villas: [[-0.72, 0.45, 0.3, -0.6, 4.4, 44], [-1.15, 0.05, 1.02, 2.5, 3.9, 46], [0.45, 0.75, 0.28, 1.2, 5.2, 34], [1.2, 0.72, 0.36, 0, 5, 30]],
      vues: [["Le lagon", 0.4, 0.55, 3.1, 0, 0, 0.4], ["Au ras de l'eau", 0.9, 0.035, 1.25, -0.2, 0.012, 0.15], ["Le motu", -1.5, 0.12, 1.7, -0.6, 0.0, 0.5], ["Vue du ciel", 0, 2.7, 1.9, 0, 0, 0], ["Le grand large", 3.7, 0.28, -1.4, 0.5, 0, -0.2]],
    },
    namib: {
      n: 2, demi: 5, borne: 60, boucle: true,
      relief: `
float dune(vec2 p,float s){
  float v=p.x+.34*sin(p.y*1.25+s)+.17*sin(p.y*2.9+s*2.)+(fbm(p*.9+s,4)-.5)*1.15;
  float f=fract(v);float t=f<.66?f/.66:(1.-f)/.34;
  float am=.55+.65*fbm(p*.55+s*3.,3);
  return pow(smoothstep(0.,1.,t)*.35+t*.65,1.12)*am;
}
vec2 monde(vec2 p){
  float a=dune(p*.95,1.7),b=dune(vec2(p.y,-p.x)*.62+3.,5.2);
  float h=.36*max(a,b*.78)+.085*a*b+.03*dune(p*3.4+7.,2.1)*(.35+a);
  float lit=abs(p.x-.35-.62*sin(p.y*.8)-.24*sin(p.y*1.9+1.))+(fbm(p*3.,3)-.5)*.12;
  float pan=smoothstep(.62,.20,lit);
  h=mix(h+.012,.010+.0016*fbm(p*9.,3),pan);
  return vec2(h,smoothstep(.75,1.,pan)*.16+smoothstep(.2,.6,pan)*(1.-smoothstep(.6,.95,pan))*.25);
}`,
      sol: `
vec3 matiere(vec3 p,vec3 n,float f,vec4 a,vec4 b,vec4 c,out float bosse,out float lisse){
  bosse=.12;lisse=0.;
  vec3 s=mix(vec3(.62,.235,.075),vec3(.74,.36,.14),a.r);s*=.90+.2*b.r;
  float pan=smoothstep(.026,.012,p.y)*smoothstep(.95,.995,n.y);
  vec3 arg=mix(vec3(.72,.66,.56),vec3(.60,.53,.43),b.g)*(.72+.38*smoothstep(.20,.42,c.g));
  bosse=mix(.12,.5,pan);
  return mix(s,arg,pan);
}`,
      eau: null,
      nuage: { y0: 0.02, y1: 0.15, couv: 0.30, dens: 7, ech: 0.8, trou: [0, 0, 0] },
      arbre: { forme: "acacia", taille: 0.012, cel: 0.034, a: [0.075, 0.095, 0.03], b: [0.12, 0.115, 0.04], c: [0.15, 0.11, 0.05] },
      objets: "ballon", nObj: 7, brume: 0.05, lampes: 70,
      vues: [["La grande dune", 1.0, 0.50, 1.7, 0.1, 0.12, -0.8], ["La vallée blanche", 0.72, 0.05, 1.3, 0.62, 0.05, -1.4], ["Les crêtes", -1.4, 0.55, 0.6, -2.8, 0.15, -1.6], ["Avec les ballons", 0.7, 0.72, 0.3, 0.2, 0.42, -2.0]],
    },
    along: {
      n: 3, demi: 4, borne: 60, boucle: true,
      relief: `
float pitons(vec2 p,float s,float g){
  vec2 q=p*s,ip=floor(q);float h=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 c=ip+vec2(i,j);vec2 r=h2(c+g);if(h1(c+g*2.)<.34)continue;
    vec2 d=q-c-.18-.64*r;float an=r.x*6.28;d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;d.y*=.62+.5*r.y;
    float w=.15+.17*r.y;
    float l=length(d)+(fbm(q*2.6+g,4)-.5)*.30+(vn(q*9.)-.5)*.045;
    float t=clamp(1.-l/w,0.,1.);
    float prof=smoothstep(0.,.13,t)*.58+.42*pow(t,.9);
    prof+=.16*smoothstep(.12,.5,t)*(fbm(q*5.+g,4)-.5)*2.;
    h=max(h,prof*(.42+.58*h1(c+g*5.)));
  }
  return h;
}
vec2 monde(vec2 p){
  float a=pitons(p,1.45,3.),b=pitons(p+7.3,3.1,11.),d=pitons(p+2.1,6.5,23.);
  float h=max(max(a*.47,b*.23),d*.065);
  h=h>.0?h:0.;
  float x=h+(fbm(p*22.,4)-.5)*.022*smoothstep(.01,.06,h);
  float t=x-.028+.012*fbm(p*2.,3);
  t=mix(t,max(t,.0028),smoothstep(-.012,-.004,t)*step(.62,vn(p*2.7)));
  return vec2(t,smoothstep(.010,.030,t));
}`,
      sol: `
vec3 matiere(vec3 p,vec3 n,float f,vec4 a,vec4 b,vec4 c,out float bosse,out float lisse){
  bosse=1.25;lisse=0.;
  float st=.5+.5*sin(p.y*520.+a.r*9.);
  vec3 roche=mix(vec3(.30,.285,.255),vec3(.115,.115,.108),b.a*.7+a.r*.4);roche*=.80+.25*st;
  roche=mix(roche,vec3(.36,.25,.15),smoothstep(.60,.75,a.a)*.6);
  vec3 vert=mix(vec3(.022,.048,.014),vec3(.070,.100,.026),a.r*.6+c.r*.4)*(.28+1.15*c.g);
  float v=smoothstep(.20,.52,n.y+(b.r-.5)*.55+(a.a-.5)*.45)*f;
  vec3 col=mix(roche,vert,v);
  col=mix(col,vec3(.055,.06,.05),smoothstep(.0055,.0015,p.y+(b.r-.5)*.002)*smoothstep(.9,.6,n.y));
  col=mix(col,vec3(.62,.54,.38),smoothstep(.0052,.0028,p.y)*smoothstep(.90,.97,n.y));
  return col;
}`,
      eau: { fond: [0.28, 0.33, 0.22], abs: [130, 42, 60], prof: [0.010, 0.058, 0.050], vague: 0.36 },
      nuage: { y0: 0.004, y1: 0.12, couv: 0.40, dens: 10, ech: 1.05, trou: [0, 0, 0] },
      arbre: { forme: "arbre", taille: 0.0095, cel: 0.0085, a: [0.026, 0.055, 0.015], b: [0.055, 0.088, 0.022], c: [0.095, 0.11, 0.032] },
      objets: "jonque", nObj: 16, brume: 0.17, lampes: 210,
      vues: [["La baie", 0.2, 0.42, 1.9, 0, 0.06, 0], ["En kayak", -0.75, 0.012, 1.35, -0.28, 0.05, 1.71], ["Entre les pitons", -0.63, 0.15, 0.92, -0.3, 0.07, -0.5], ["Au-dessus de la brume", 1.4, 0.75, 1.6, 0, 0.0, -0.4]],
    },
    patagonie: {
      n: 4, demi: 5.5, borne: 60, boucle: true,
      relief: `
float tour(vec2 p,vec2 c,float w,float H,float g){
  vec2 d=p-c;d+=(vec2(fbm(p*3.4+g,4),fbm(p*3.4+g+9.,4))-.5)*w*.75;
  float l=mix(length(d*vec2(1.,1.25)),max(abs(d.x*.92+d.y*.38),abs(d.y*.92-d.x*.38))*1.12,.6)/w;
  float t=clamp(1.-l,0.,1.);
  return H*(smoothstep(0.,.55,t)*.52+.48*pow(t,1.15));
}
float B(vec2 p){
  float m=rid(p*.62+vec2(3.,1.),4);
  float ch=smoothstep(2.6,.2,abs(p.y+.55+.5*sin(p.x*.8)));
  float h=.10+.95*m*m*(.45+.75*ch)+.42*ch*fbm(p*.9+4.,3);
  float val=smoothstep(1.35,.15,length((p-vec2(.35,2.25))*vec2(.62,1.)));
  return mix(h,.02,val);
}
vec2 monde(vec2 p){
  float b=B(p),e=.008;vec2 g=vec2(B(p+vec2(e,0))-b,B(p+vec2(0,e))-b)/e;
  float h=creuse(p,b,g,1.9,.19,1.25);
  float T=tour(p,vec2(.10,-.70),.62,1.35,1.);
  T=max(T,tour(p,vec2(-.52,-.62),.40,.86,2.));T=max(T,tour(p,vec2(.70,-.80),.42,.92,3.));
  T=max(T,tour(p,vec2(-.95,-.86),.34,.62,4.));T=max(T,tour(p,vec2(1.18,-.62),.32,.55,5.));T=max(T,tour(p,vec2(.38,-.50),.22,.62,6.));
  float fente=rid(vec2(p.x*7.+p.y*2.,p.y*3.),4);
  h+=T*(.90+.20*fente);
  h+=(fbm(p*26.,4)-.5)*.030;
  float lac=length((p-vec2(.35,2.15))*vec2(.60,1.))+(fbm(p*2.4+2.,4)-.5)*.62;
  h=mix(h,-.045+.07*smoothstep(.45,.85,lac),smoothstep(1.02,.55,lac));
  float f=smoothstep(.62,.40,h+(fbm(p*5.,4)-.5)*.34)*smoothstep(.012,.03,h)*smoothstep(.36,.46,fbm(p*2.4+12.,4));
  return vec2(h,f);
}`,
      sol: `
vec3 matiere(vec3 p,vec3 n,float f,vec4 a,vec4 b,vec4 c,out float bosse,out float lisse){
  bosse=1.15;lisse=0.;
  vec3 granit=mix(vec3(.42,.33,.26),vec3(.21,.185,.175),a.r*.8+b.a*.4);
  granit=mix(granit,vec3(.50,.35,.22),smoothstep(1.0,1.9,p.y)*.5*a.a);granit*=.60+.75*b.a;
  vec3 herbe=mix(vec3(.25,.185,.075),vec3(.135,.115,.045),a.a);
  vec3 col=mix(granit,herbe,smoothstep(.66,.42,p.y)*smoothstep(.66,.86,n.y));
  vec3 bois=mix(vec3(.034,.050,.017),vec3(.21,.052,.015),smoothstep(.40,.62,a.r*.5+c.r*.5))*(.32+1.05*c.g);
  col=mix(col,bois,f);
  float ne=smoothstep(.62,.98,p.y+(a.r-.5)*.50+(b.r-.5)*.22)*smoothstep(.40,.66,n.y+(b.a-.5)*.28);
  col=mix(col,vec3(.86,.90,.96),ne);bosse=mix(1.15,.25,ne);lisse=ne;
  return col;
}`,
      eau: { fond: [0.20, 0.24, 0.22], abs: [80, 20, 17], prof: [0.012, 0.115, 0.155], vague: 0.55 },
      nuage: { y0: 0.80, y1: 1.18, couv: 0.34, dens: 20, ech: 0.75, trou: [0.2, 2.2, 1.6] },
      arbre: { forme: "sapin", taille: 0.015, cel: 0.0125, a: [0.034, 0.055, 0.018], b: [0.25, 0.060, 0.014], c: [0.27, 0.13, 0.028] },
      brume: 0.05, lampes: 40,
      vues: [["Le Fitz Roy", 0.75, 1.15, 2.1, 0.08, 1.12, -0.7], ["Le lac", 0.9, 0.06, 3.0, 0.1, 0.72, -0.6], ["Face à la paroi", -0.3, 1.45, 0.55, 0.12, 1.3, -0.75], ["La forêt rouge", -1.5, 0.35, 2.5, -0.2, 0.55, 0.2], ["Derrière les tours", -1.7, 1.75, -2.3, 0, 1.05, -0.6]],
    },
    disko: {
      n: 5, demi: 4, borne: 60, boucle: true,
      relief: `
float bergs(vec2 p,float s,float g,float den){
  vec2 q=p*s,ip=floor(q);float h=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 c=ip+vec2(i,j);vec2 r=h2(c+g);if(h1(c+g*2.)>den)continue;
    vec2 d=q-c-.2-.6*r;float an=r.y*6.28;d=mat2(cos(an),-sin(an),sin(an),cos(an))*d;
    d+=(vec2(vn(q*3.+g),vn(q*3.+g+7.))-.5)*.16;
    float w=.17+.20*r.x,l=0.;
    for(int k=0;k<6;k++){float t=float(k)*1.0472+(h1(c+float(k))-.5)*.7;l=max(l,dot(d,vec2(cos(t),sin(t)*1.35))/(.72+.5*h1(c-float(k)-4.)));}
    float t=1.-l/w;if(t<=0.)continue;
    float pente=.62+.95*dot(d/w,vec2(cos(an),sin(an)))*(.35+.6*r.y);
    float gra=abs(vn(q*4.2+g*3.)*2.-1.);
    float haut=(pente+.42*(rid(q*2.4+g,4)-.35))*(.50+.5*h1(c+g*7.));
    h=max(h,smoothstep(0.,.10,t)*max(haut,.12)*(1.-.24*smoothstep(.16,.0,gra)));
  }
  return h;
}
vec2 monde(vec2 p){
  float a=bergs(p,.95,2.,.55),b=bergs(p+4.7,2.3,9.,.58),d=bergs(p+1.7,5.6,17.,.5);
  float h=max(max(a*.185,b*.085),d*.026);
  h=h>.0?h+.004*fbm(p*50.,3):-.05;
  float c=smoothstep(2.7,3.7,-p.y+(fbm(p*1.3,4)-.5)*1.3);
  if(c>0.){float m=rid(p*1.1+5.,6);h=max(h,mix(-.05,.05+.75*m*m*c+.12*c*fbm(p*6.,4),smoothstep(.0,.25,c)));}
  return vec2(h,0.);
}`,
      sol: `
vec3 matiere(vec3 p,vec3 n,float f,vec4 a,vec4 b,vec4 c,out float bosse,out float lisse){
  bosse=.8;lisse=.8;
  vec3 ne=vec3(.86,.91,.97);
  vec3 gl=mix(vec3(.42,.66,.82),vec3(.70,.84,.92),a.r*.6+b.r*.5);
  gl=mix(gl,vec3(.12,.42,.62),smoothstep(.62,.78,c.g)*.55);
  vec3 col=mix(gl,ne,smoothstep(.45,.80,n.y+(b.r-.5)*.3));
  col=mix(col,vec3(.10,.34,.46),smoothstep(.007,.0,p.y+(b.r-.5)*.004));
  if(p.z<-2.4){float r=smoothstep(.74,.52,n.y+(b.g-.5)*.4)*smoothstep(-2.4,-2.9,p.z);col=mix(col,vec3(.15,.125,.115)*(.6+.8*b.a),r);bosse=mix(.8,1.2,r);}
  return col;
}`,
      eau: { fond: [0.03, 0.10, 0.12], abs: [70, 30, 24], prof: [0.003, 0.028, 0.045], vague: 0.26 },
      nuage: { y0: 0.02, y1: 0.16, couv: 0.24, dens: 7, ech: 0.8, trou: [0, 0, 0] },
      arbre: { forme: "glace", taille: 0.0105, cel: 0.0115, a: [0.80, 0.88, 0.95], b: [0.66, 0.82, 0.92], c: [0.88, 0.92, 0.97] },
      objets: "chalutier", nObj: 6, brume: 0.055, lampes: 0,
      vues: [["Le champ de glace", 0.4, 0.34, 2.2, 0, 0.02, 0], ["Au pied du mur", -0.43, 0.018, 1.04, -0.13, 0.06, 1.56], ["Le fjord", 1.6, 0.22, 0.2, 0.3, 0.12, -3.0], ["Tout voir", -1.2, 1.15, 2.6, 0, 0, -0.8]],
    },
  };

  /* Trois lumières : [soleil (azimut, hauteur), couleur, zénith, horizon, ambiance, lueur] */
  const HEURES = [
    { az: 0.75, el: 0.72, sol: [3.5, 3.25, 2.85], zen: [0.10, 0.26, 0.62], hor: [0.60, 0.75, 0.92], amb: [0.36, 0.47, 0.64], lueur: 0.35, nuit: 0, bk: 1, lu: 0.6, teinte: [1, 0.93, 0.8] },
    { az: -1.7, el: 0.23, sol: [4.2, 1.95, 0.85], zen: [0.15, 0.21, 0.50], hor: [1.05, 0.52, 0.32], amb: [0.34, 0.31, 0.42], lueur: 1, nuit: 0, bk: 1.25, lu: 1.3, teinte: [1, 0.55, 0.25] },
    { az: 0.55, el: 0.62, sol: [0.62, 0.84, 1.36], zen: [0.007, 0.017, 0.055], hor: [0.055, 0.098, 0.205], amb: [0.066, 0.104, 0.200], lueur: 0.15, nuit: 1, bk: 1, lu: 0.35, teinte: [0.4, 0.55, 1] },
  ];
  window.LJMondes = { MONDES, HEURES, relief, BASE };
})();
