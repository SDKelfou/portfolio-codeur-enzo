import {
  AgXToneMapping, BackSide, BufferAttribute, BufferGeometry, Color, DoubleSide, LinearFilter, LinearMipmapLinearFilter, Mesh,
  MeshBasicMaterial, NoColorSpace, PlaneGeometry, PMREMGenerator, Scene, ShaderChunk, ShaderMaterial, SphereGeometry, SRGBColorSpace,
  TextureLoader, Vector3, WebGLRenderer,
} from "./lib/three.js";

const COURBE = "color = AgXOutsetMatrix * color;";
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  COURBE,
  `color = pow(max(color, vec3(0.0)), vec3(1.32));
float gris = dot(color, vec3(0.2126, 0.7152, 0.0722));
color = max(gris + 1.2 * (color - gris), vec3(0.0));
${COURBE}`,
);

export const TEINTES = {
  ambre: { nom: "Ambre", sigma: [0.07, 1.4, 5.2], piece: [1, 1.5, 1.15] },
  griotte: { nom: "Griotte", sigma: [0.24, 4.7, 5.0], piece: [1.1, 0.72, 0.8] },
  mousse: { nom: "Mousse", sigma: [1.35, 0.36, 3.0], piece: [0.62, 1.7, 0.7] },
};

export const BASE = new URL("./", import.meta.url).href;
export const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function rendu(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.5;
  return renderer;
}

export function chargerTexture(chemin, retourner = true) {
  return new Promise((ok, non) => {
    new TextureLoader().load(BASE + chemin, (t) => {
      t.colorSpace = NoColorSpace;
      t.flipY = retourner;
      t.generateMipmaps = true;
      t.minFilter = LinearMipmapLinearFilter;
      t.magFilter = LinearFilter;
      t.anisotropy = 8;
      ok(t);
    }, undefined, non);
  });
}

export function ecrireTour(g, profil, seg, polaire) {
  const n = profil.length;
  const pos = g.attributes.position.array;
  const nor = g.attributes.normal.array;
  const uv = g.attributes.uv.array;
  const s = [0];
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(profil[i][0] - profil[i - 1][0], profil[i][1] - profil[i - 1][1]));
  const total = s[n - 1] || 1;
  const versLeHaut = profil[0][1] < profil[n - 1][1];
  let o = 0;
  for (let i = 0; i < n; i++) {
    const a = profil[Math.max(0, i - 1)];
    const b = profil[Math.min(n - 1, i + 1)];
    let dr = b[0] - a[0];
    let dy = b[1] - a[1];
    if (polaire && profil[i][0] < 1e-5) dy = 0;
    const l = Math.hypot(dr, dy) || 1;
    dr /= l;
    dy /= l;
    let k = s[i] / total;
    if (polaire && versLeHaut) k = 1 - k;
    for (let j = 0; j <= seg; j++, o++) {
      const t = (j / seg) * Math.PI * 2;
      const c = Math.cos(t);
      const d = Math.sin(t);
      pos[o * 3] = profil[i][0] * c;
      pos[o * 3 + 1] = profil[i][1];
      pos[o * 3 + 2] = profil[i][0] * d;
      nor[o * 3] = dy * c;
      nor[o * 3 + 1] = -dr;
      nor[o * 3 + 2] = dy * d;
      uv[o * 2] = polaire ? 0.5 + 0.5 * k * c : j / seg;
      uv[o * 2 + 1] = polaire ? 0.5 + 0.5 * k * d : k;
    }
  }
  g.attributes.position.needsUpdate = true;
  g.attributes.normal.needsUpdate = true;
  g.attributes.uv.needsUpdate = true;
}

export function tour(profil, seg = 128, polaire = false) {
  const n = profil.length;
  const g = new BufferGeometry();
  const t = n * (seg + 1);
  g.setAttribute("position", new BufferAttribute(new Float32Array(t * 3), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(t * 3), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(t * 2), 2));
  const idx = [];
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j;
      const b = a + seg + 1;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  g.setIndex(idx);
  ecrireTour(g, profil, seg, polaire);
  return g;
}

export const BRUIT = `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.55;}return s*.98;}
`;

export const FENETRE = `
uniform float uLune;
const vec3 VERS=vec3(-.6946,.3756,.6138);
float carreau(vec3 q,float f){
float a=smoothstep(.72-f,.72+f,q.y)*(1.-smoothstep(1.98-f,1.98+f,q.y))*smoothstep(.62-f,.62+f,q.z)*(1.-smoothstep(1.62-f,1.62+f,q.z));
a*=smoothstep(.022-f,.022+f,abs(q.z-1.12))*smoothstep(.016-f,.016+f,abs(q.y-1.14))*smoothstep(.016-f,.016+f,abs(q.y-1.56));return a;}
float gobo(vec3 p){float t=(-1.8-p.x)/VERS.x;return t<0.?0.:carreau(p+VERS*t,.014);}
float vitre(vec3 p,vec3 r){if(r.x>-.02)return 0.;return carreau(p+r*((-1.8-p.x)/r.x),.02);}
`;

export const VERTEX = `
varying vec3 vP;varying vec3 vO;varying vec3 vN;varying vec2 vUv;
void main(){vUv=uv;vO=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}
`;

export const SORTIE = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

export function verre(commun, motif, centre, proche, force) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      ...commun,
      tMotif: { value: motif },
      uCentre: { value: new Vector3(...centre) },
      uProche: { value: proche },
      uForce: { value: force },
      uChaud: { value: 0 },
    },
    vertexShader: VERTEX,
    fragmentShader: `
uniform float uOn,uForce,uProche,uMotif,uPoudre,uChaud,uStudio;uniform vec3 uSigma,uCentre,uFond;uniform sampler2D tMotif;
varying vec3 vP,vO,vN;varying vec2 vUv;
${BRUIT}${FENETRE}
void main(){
vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(cameraPosition-vP);
float m=texture2D(tMotif,vUv).r*uMotif;
vec3 dx=dFdx(vP),dy=dFdy(vP);float hx=dFdx(m),hy=dFdy(m);
vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);
vec3 g=sign(det)*(hx*r1+hy*r2);n=normalize(abs(det)*n-g*.0007);
float a=fbm(vO*vec3(1.,.55,1.)*24.+3.),b=vn(vO*150.);
float tau=max(.05,.42+(1.7*(a-.40)+.30*(b-.5))*uPoudre+m*1.6);
vec3 corps=exp(-uSigma*tau)*.62;
float d=distance(vO,uCentre);float irr=.24+.76*uProche*uProche/(d*d);
vec3 feu=mix(vec3(1.,.36,.10),vec3(1.),smoothstep(.0,.8,uOn));
vec3 emis=exp(-uSigma*tau*1.22)*irr*uForce*uOn*feu;
float ndv=clamp(dot(n,v),0.,1.);
emis*=mix(.72,1.,ndv)*(1.-.4*m);
float gl=gobo(vP+n*.002);float nl=max(0.,dot(n,VERS));
vec3 lune=vec3(.30,.55,1.)*uLune;
vec3 amb=lune*(.045+.05*max(0.,n.z)+.04*max(0.,n.y))+uStudio*uFond*(.42+.35*n.y);
vec3 dif=corps*(lune*gl*nl*1.55+amb+uStudio*(1.-.8*min(1.,uOn))*vec3(1.,.95,.9)*(.75*max(0.,dot(n,normalize(vec3(-.6,.7,.7))))+.22*max(0.,dot(n,normalize(vec3(.9,.2,.3))))));
float f=.04+.96*pow(1.-ndv,5.);vec3 r=reflect(-v,n);
vec3 env=lune*(vitre(vP,r)*3.2+.05*smoothstep(-.2,.8,r.y));
float bx=smoothstep(.62,.72,dot(r,normalize(vec3(-.75,.45,.6))))*smoothstep(.02,.05,abs(r.y-.42));
float by=smoothstep(.90,.95,dot(r,normalize(vec3(.95,.25,.35))));
env+=uStudio*(vec3(1.,.97,.93)*(bx*3.4+by*1.4)+uFond*.5);
vec3 c=dif*(1.-f)+env*f+emis;
float veine=fbm(vO*vec3(16.,34.,16.)+uOn);
vec3 fusion=mix(vec3(.62,.045,.002),vec3(1.45,.44,.03),clamp(pow(ndv,1.8)*(.15+1.5*veine),0.,1.))*(.75+1.1*smoothstep(.0,.09,.33-vO.y));
c=mix(c,fusion,uChaud);
gl_FragColor=vec4(c,1.);${SORTIE}}`,
  });
}

function scenette(renderer, fond, panneaux) {
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(20, 32, 16), new MeshBasicMaterial({ color: new Color(...fond), side: BackSide })));
  for (const [c, k, w, h, x, y, z] of panneaux) {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(...c).multiplyScalar(k), side: DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const g = new PMREMGenerator(renderer);
  const t = g.fromScene(s, 0.02).texture;
  g.dispose();
  return t;
}

export const refletNuit = (r) => scenette(r, [0.012, 0.018, 0.035], [[[0.35, 0.58, 1], 3.6, 1.6, 3.4, -6, 2.4, 3.2], [[0.35, 0.58, 1], 3.6, 1.6, 3.4, -5, 2.4, 5], [[0.3, 0.5, 1], 0.35, 8, 3, 3, 4, 6]]);
export const refletFeu = (r) => scenette(r, [0.1, 0.03, 0.012], [[[1, 0.5, 0.16], 3.2, 5, 5, 0, 5, 0.4], [[1, 0.38, 0.1], 0.9, 12, 5, 0, -5, 1], [[1, 0.6, 0.3], 2.4, 1.2, 6, 6, 1, 3], [[0.4, 0.6, 1], 1.2, 1.5, 4, -6, 2, 3]]);
export const refletStudio = (r) => scenette(r, [0.16, 0.07, 0.04], [[[1, 0.95, 0.88], 4, 3, 6, -6, 3, 4], [[1, 0.95, 0.88], 2, 1.5, 7, 7, 1, 2], [[1, 0.95, 0.88], 2.4, 7, 2, 0, 7, 0]]);
