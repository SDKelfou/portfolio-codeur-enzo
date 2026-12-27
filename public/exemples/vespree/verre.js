import {
  AgXToneMapping, BufferAttribute, BufferGeometry, CubeReflectionMapping, CubeTexture, Data3DTexture, DataTexture, DataUtils, DoubleSide, HalfFloatType, LinearFilter,
  LinearMipmapLinearFilter, NoColorSpace, RedFormat, RepeatWrapping, RGBAFormat, ShaderChunk, ShaderMaterial, SRGBColorSpace, Texture,
  UnsignedByteType, Vector3, WebGLRenderer,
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

export const petit = Math.min(innerWidth, innerHeight) < 600;
export const souffler = () => new Promise((ok) => setTimeout(ok, 0));

async function chargerImage(chemin) {
  const r = await fetch(BASE + chemin);
  if (!r.ok) throw new Error(chemin);
  return createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

export async function chargerTexture(chemin, gris = false) {
  const t = new Texture(await chargerImage(chemin));
  t.colorSpace = NoColorSpace;
  t.flipY = false;
  if (gris) t.format = RedFormat;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = petit ? 4 : 8;
  t.needsUpdate = true;
  return t;
}

const REFLETS = { nuit: 2.7344, feu: 3.0957, studio: 3.5371 };

export async function chargerReflet(nom) {
  const i = await chargerImage(`img/reflet-${nom}.webp`);
  const c = document.createElement("canvas");
  c.width = i.width;
  c.height = i.height;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  const table = Uint16Array.from({ length: 256 }, (_, k) => DataUtils.toHalfFloat(REFLETS[nom] * (k / 255) ** 3));
  const un = DataUtils.toHalfFloat(1);
  const faces = (n, haut) =>
    Array.from({ length: 6 }, (_, f) => {
      const p = new Uint16Array(n * n * 4);
      if (haut !== undefined)
        for (let y = 0, o = 0; y < n; y++)
          for (let k = ((haut + y) * c.width + f * n) * 4, fin = k + n * 4; k < fin; k++) p[o++] = k % 4 === 3 ? un : table[d[k]];
      return new DataTexture(p, n, n, RGBAFormat, HalfFloatType);
    });
  const t = new CubeTexture(faces(256), CubeReflectionMapping);
  t.mipmaps = [faces(128), faces(64, 0), faces(32, 64), faces(16, 96), faces(8, 112), faces(4)].map((image) => ({ image }));
  t.format = RGBAFormat;
  t.type = HalfFloatType;
  t.colorSpace = NoColorSpace;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = false;
  t.isPMREMTexture = true;
  t.needsUpdate = true;
  return t;
}

const COTE = 32;
function creerGrain() {
  const fr = (x) => x - Math.floor(x);
  const d = new Uint8Array(COTE ** 3);
  let o = 0;
  for (let z = 0; z < COTE; z++)
    for (let y = 0; y < COTE; y++)
      for (let x = 0; x < COTE; x++) {
        let a = fr(x * 0.1031);
        let b = fr(y * 0.1031);
        let c = fr(z * 0.1031);
        const k = a * (c + 31.32) + b * (b + 31.32) + c * (a + 31.32);
        a += k;
        b += k;
        c += k;
        d[o++] = Math.round(fr((a + b) * c) * 255);
      }
  const t = new Data3DTexture(d, COTE, COTE, COTE);
  t.format = RedFormat;
  t.type = UnsignedByteType;
  t.minFilter = LinearFilter;
  t.magFilter = LinearFilter;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.wrapR = RepeatWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
export const GRAIN = { value: creerGrain() };

export async function preparer(renderer, compiler, textures) {
  compiler();
  for (const t of textures) {
    renderer.initTexture(t);
    await souffler();
  }
  const fin = performance.now() + 15000;
  while (renderer.info.programs.some((p) => !p.isReady()) && performance.now() < fin) await new Promise((ok) => setTimeout(ok, 16));
}

export function reglerFinesse(max) {
  let dpr = Math.min(devicePixelRatio || 1, max);
  let lent = 0;
  return {
    get dpr() {
      return dpr;
    },
    suivre(ecart) {
      if (ecart > 21 && ecart < 200) lent++;
      else lent = Math.max(0, lent - 0.5);
      if (lent < 30 || dpr <= 1) return false;
      dpr = Math.max(1, dpr - 0.35);
      lent = 0;
      return true;
    },
  };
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
uniform highp sampler3D tGrain;
float vn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return textureLod(tGrain,(i+f+.5)/32.,0.).r;}
float fbm(vec3 p){float s=.5*vn(p);p=p*2.03+7.1;s+=.275*vn(p);p=p*2.03+7.1;s+=.15125*vn(p);p=p*2.03+7.1;s+=.0831875*vn(p);p=p*2.03+7.1;s+=.045753*vn(p);return s*.98;}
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
      tGrain: GRAIN,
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
if(uChaud>.001){float veine=fbm(vO*vec3(16.,34.,16.)+uOn);
vec3 fusion=mix(vec3(.62,.045,.002),vec3(1.45,.44,.03),clamp(pow(ndv,1.8)*(.15+1.5*veine),0.,1.))*(.75+1.1*smoothstep(.0,.09,.33-vO.y));
c=mix(c,fusion,uChaud);}
gl_FragColor=vec4(c,1.);${SORTIE}}`,
  });
}
