import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const TAU = Math.PI * 2;
const PARTS = 8;
export const hasard = (g) => () => {
  g = (g + 0x6d2b79f5) | 0;
  let t = Math.imul(g ^ (g >>> 15), 1 | g);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const mix = (a, b, t) => a + (b - a) * t;
const lisse = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const h3 = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export const bruit = (x, y, z = 0) => {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  const u = lisse(0, 1, x - X), v = lisse(0, 1, y - Y), w = lisse(0, 1, z - Z);
  const c = (i, j, k) => h3(X + i, Y + j, Z + k);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v), mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
};

const BORD = 0.83;
export const hauteur = (r, a) => {
  const x = Math.cos(a), y = Math.sin(a);
  const gonfle = 0.6 + 0.6 * bruit(x * 2.3 + 7, y * 2.3 + 3) + 0.35 * bruit(x * 7 + 1, y * 7, r * 5);
  const t = (r - BORD + 0.07) / (1.115 - BORD);
  const bord = t > 0 ? Math.max(0, 1 - Math.abs(2 * t - 1) ** 2.3) ** 0.8 * 0.108 * gonfle : 0;
  return 0.045 + 0.014 * bruit(x * r * 6 + 4, y * r * 6 + 9) + bord;
};

const BRUIT_GLSL = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float cell(vec2 p){vec2 i=floor(p),f=fract(p);float d=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=vec2(h2(i+g),h2(i+g+17.));d=min(d,length(g+o-f));}return d;}
`;
const donnees = (rendu, graine, taille) => {
  const cible = new THREE.WebGLRenderTarget(taille, taille, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const mat = new THREE.ShaderMaterial({
    uniforms: { g: { value: graine } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform float g;${BRUIT_GLSL}
      void main(){vec2 p=(v*2.-1.)*1.1;vec2 q=p+g;
      float tache=1.-smoothstep(.12,.62,cell(q*3.1+.35*vec2(fbm(q*4.),fbm(q*4.+9.))));
      float fromage=clamp(tache*.75+fbm(q*3.2+5.)*.55-.12,0.,1.);
      float brule=(1.-smoothstep(.05,.42,cell(q*7.5+.5*fbm(q*6.))))*smoothstep(.42,.62,fbm(q*2.7+3.));
      gl_FragColor=vec4(fbm(q*5.),fromage,brule,fbm(q*26.));}`,
  });
  const scene = new THREE.Scene();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  scene.add(m);
  const avant = rendu.getRenderTarget();
  const ton = rendu.toneMapping;
  rendu.toneMapping = THREE.NoToneMapping;
  rendu.setRenderTarget(cible);
  rendu.render(scene, new THREE.Camera());
  rendu.setRenderTarget(avant);
  rendu.toneMapping = ton;
  m.geometry.dispose();
  mat.dispose();
  cible.texture.anisotropy = 4;
  return cible;
};

const matierePate = (carte, u) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { carte: { value: carte } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 plan;attribute float mie;varying vec2 vPlan;varying float vMie;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlan=plan;vMie=mie;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec2 vPlan;varying float vMie;uniform sampler2D carte;uniform float uSauce,uFromage,uCuisson,uCreme,uFendu;
        float gHaut,gRug;`
      )
      .replace(
        "#include <map_fragment>",
        `if(vMie>.01&&uFendu<.5)discard;vec4 d=texture2D(carte,vPlan/2.2+.5);float r=length(vPlan);
        float bordN=(d.r-.5)*.09;
        float sauce=smoothstep(.02,-.02,r+bordN-uSauce*.815)*step(.001,uSauce)*(1.-vMie);
        float fond=smoothstep(.02,-.05,r+bordN*1.6-.77);
        float seuil=mix(1.02,.40,uFromage)-uCuisson*.05*uFromage;
        float larg=mix(.05,.13,uCuisson);
        float from=smoothstep(seuil,seuil+larg,d.g+(d.a-.5)*.09)*fond*(1.-vMie);
        vec3 cru=vec3(.93,.83,.66);
        vec3 cuit=mix(vec3(.80,.47,.17),vec3(.52,.21,.05),smoothstep(.32,.68,d.r));
        vec3 pate=mix(cru*(.94+.12*d.a),cuit*(.9+.25*d.a),uCuisson*mix(.5,1.,smoothstep(.70,.9,r)));
        pate=mix(pate,vec3(.05,.022,.012),d.b*uCuisson*.9*smoothstep(.76,.92,r)*(1.-vMie));
        pate=mix(pate,vec3(.95,.84,.64),vMie*.85);
        vec3 tomate=mix(vec3(.42,.018,.004),vec3(.70,.075,.012),d.r*.9+d.a*.35-.1);tomate=mix(tomate,tomate*.72,uCuisson*.6);
        vec3 creme=mix(vec3(.93,.87,.74),vec3(.97,.93,.84),d.r);
        vec3 nappe=mix(tomate,creme,uCreme);
        vec3 lait=mix(vec3(.985,.965,.91),vec3(.93,.74,.42),uCuisson*(.25+.5*(1.-smoothstep(seuil,seuil+.3,d.g))));
        lait=mix(lait,vec3(.66,.27,.05),smoothstep(.52-uCreme*.06,.80-uCreme*.08,d.a*.55+d.r*.45+d.b*.3)*uCuisson*.75);lait=mix(vec3(.88,.42,.14),lait,smoothstep(0.,.55,from)*(1.-uCreme)+uCreme);
        vec3 c=mix(pate,nappe,sauce);c=mix(c,lait,from);
        gHaut=d.a*.010+sauce*.006*(1.+d.a)+from*.028+from*d.r*.012;
        gRug=mix(.86,.34,sauce);gRug=mix(gRug,mix(.5,.27,uCuisson),from);
        diffuseColor.rgb=c;`
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=gRug;")
      .replace(
        "#include <normal_fragment_maps>",
        `vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 R1=cross(sy,normal),R2=cross(normal,sx);float dt=dot(sx,R1)*faceDirection;
        vec3 gr=sign(dt)*(dFdx(gHaut)*R1+dFdy(gHaut)*R2);normal=normalize(abs(dt)*normal-gr*1.3);`
      );
  };
  return m;
};

const geoPart = (k) => {
  const NR = 54, NA = 18, pos = [], plan = [], mie = [], idx = [];
  const a0 = (k / PARTS) * TAU, da = TAU / PARTS;
  const pt = (r, a, y, m) => {
    pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
    plan.push(Math.cos(a) * r, Math.sin(a) * r);
    mie.push(m);
    return pos.length / 3 - 1;
  };
  const rayon = (a) => 1 + 0.022 * (bruit(Math.cos(a) * 3 + 5, Math.sin(a) * 3) - 0.5) * 2;
  const grille = (f) => {
    const base = pos.length / 3;
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) f(i / NR, a0 + (j / NA) * da);
    for (let i = 0; i < NR; i++)
      for (let j = 0; j < NA; j++) {
        const p = base + i * (NA + 1) + j;
        idx.push(p, p + 1, p + NA + 1, p + 1, p + NA + 2, p + NA + 1);
      }
  };
  grille((t, a) => {
    const r = t ** 0.8;
    pt(r * rayon(a) * 1.04, a, hauteur(r * 1.04, a), 0);
  });
  grille((t, a) => {
    const r = t;
    pt(r * rayon(a) * 1.04, a, r > 0.9 ? 0.045 * ((r - 0.9) / 0.1) ** 2 : 0, 0);
  });
  [a0, a0 + da].forEach((a) => {
    const b = pos.length / 3;
    for (let i = 0; i <= 40; i++) {
      const r = i / 40;
      pt(r * rayon(a) * 1.04, a, hauteur(r * 1.04, a) - 0.002, 1);
      pt(r * rayon(a) * 1.04, a, r > 0.9 ? 0.045 * ((r - 0.9) / 0.1) ** 2 : 0, 1);
    }
    for (let i = 0; i < 40; i++) idx.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("plan", new THREE.Float32BufferAttribute(plan, 2));
  g.setAttribute("mie", new THREE.Float32BufferAttribute(mie, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const lisserJoints = (geos) => {
  const m = new Map();
  const cle = (p, i) => `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
  geos.forEach((g) => {
    const p = g.attributes.position, n = g.attributes.normal, e = g.attributes.mie;
    for (let i = 0; i < p.count; i++) {
      if (e.getX(i)) continue;
      const k = cle(p, i);
      const v = m.get(k) || [0, 0, 0];
      v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i);
      m.set(k, v);
    }
  });
  geos.forEach((g) => {
    const p = g.attributes.position, n = g.attributes.normal, e = g.attributes.mie;
    for (let i = 0; i < p.count; i++) {
      if (e.getX(i)) continue;
      const v = m.get(cle(p, i));
      const l = Math.hypot(...v) || 1;
      n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l);
    }
  });
};
let partsGeo;
const parts = () => {
  if (!partsGeo) {
    partsGeo = Array.from({ length: PARTS }, (_, k) => geoPart(k));
    lisserJoints(partsGeo);
  }
  return partsGeo;
};

export const peindre = (n, f) => {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  f(c.getContext("2d"), n);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
export const deformer = (g, f) => {
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    f(v, i);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.5, ...o });
const poserUV = (g, e) => {
  const p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / (2 * e) + 0.5, p.getZ(i) / (2 * e) + 0.5);
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
};
const disque = (r, ep, coupe = 0, seg = 40) => {
  const pr = [[0, ep], [r * 0.5, ep + coupe * 0.12], [r * 0.85, ep + coupe * 0.55], [r * 0.97, ep + coupe], [r, ep * 0.8 + coupe * 0.9], [r * 0.97, coupe * 0.7], [r * 0.6, 0], [0, 0]];
  return poserUV(new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), seg), r);
};
const blob = (r, plat, force, freq, graine, det = 24) =>
  deformer(new THREE.SphereGeometry(r, det * 1.4, det), (v) => {
    const k = 1 + force * (bruit((v.x / r) * freq + graine, (v.y / r) * freq, (v.z / r) * freq) - 0.5) * 2;
    v.multiplyScalar(k);
    v.y *= plat;
    if (v.y < 0) v.y *= 0.3;
  });
const feuille = (L, l, lobes, bombe) => {
  const g = new THREE.PlaneGeometry(1, 1, 14, 26).rotateX(-Math.PI / 2);
  return deformer(g, (v) => {
    const t = v.z + 0.5, s = v.x * 2;
    let w = Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.015) ** 0.75) ** 0.85;
    if (lobes) w = t < 0.3 ? 0.1 : (0.34 + 0.66 * Math.abs(Math.sin((t - 0.3) * Math.PI * 3.3 + 0.35))) * (0.45 + 0.75 * t) * Math.min(1, (1.02 - t) * 7);
    v.x = s * w * l;
    v.z = (t - 0.5) * L;
    v.y = bombe * (Math.sin(t * Math.PI) * 0.9 - Math.abs(s) ** 1.5 * 0.35) + Math.abs(s) * 0.015 + 0.006 * Math.sin(t * 22 + Math.abs(s) * 5) * Math.abs(s);
  });
};
const fuseau = (pts, ray, coul, o = {}) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 28, ray, 8), std({ color: coul, ...o }));
const taches = (fond, liste) => (c, n) => {
  const h = hasard(liste.length * 31 + n);
  c.fillStyle = fond;
  c.fillRect(0, 0, n, n);
  liste.forEach(([col, nb, a, b]) => {
    c.fillStyle = col;
    for (let i = 0; i < nb; i++) {
      c.beginPath();
      c.ellipse(h() * n, h() * n, mix(a, b, h()) * n, mix(a, b, h()) * n * 0.7, h() * 6, 0, 7);
      c.fill();
    }
  });
};

const memo = {};
const M = (k, f) => (memo[k] ??= f());
export const GARNITURES = {
  spianata: { n: 11, r: 0.155, f: (h) => {
    const t = M("spi", () => peindre(256, taches("#a3170f", [["#c9402c", 90, 0.01, 0.04], ["#f0b9a0", 55, 0.006, 0.022], ["#6d0b08", 60, 0.005, 0.02]])));
    return new THREE.Mesh(M("spiG" + ((h() * 3) | 0), () => deformer(disque(0.155, 0.014, 0.03 + h() * 0.02), (v) => (v.y += 0.012 * Math.sin(Math.atan2(v.z, v.x) * 3 + h.length) * Math.hypot(v.x, v.z) * 6))), M("spiM", () => std({ map: t, roughness: 0.32 })));
  } },
  basilic: { n: 7, r: 0.16, f: (h) => new THREE.Mesh(M("basG" + ((h() * 3) | 0), () => feuille(0.3 + h() * 0.06, 0.095 + h() * 0.02, false, 0.05 + h() * 0.03)), M("basM", () => std({ color: "#2c7a1a", roughness: 0.34, side: THREE.DoubleSide }))) },
  olive: { n: 15, r: 0.065, f: () => new THREE.Mesh(M("oliG", () => new THREE.TorusGeometry(0.043, 0.021, 12, 26).rotateX(Math.PI / 2).translate(0, 0.02, 0)), M("oliM", () => std({ color: "#1d1720", roughness: 0.16 }))) },
  champignon: { n: 13, r: 0.12, f: () => {
    const g = new THREE.Group();
    const s = M("chaS", () => {
      const s = new THREE.Shape();
      s.moveTo(-0.028, -0.085); s.quadraticCurveTo(-0.02, -0.02, -0.036, 0.0); s.bezierCurveTo(-0.13, -0.035, -0.135, 0.09, 0, 0.1); s.bezierCurveTo(0.135, 0.09, 0.13, -0.035, 0.036, 0.0); s.quadraticCurveTo(0.02, -0.02, 0.028, -0.085); s.quadraticCurveTo(0, -0.1, -0.028, -0.085);
      return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2);
    });
    g.add(new THREE.Mesh(s, M("chaM", () => [std({ color: "#e9d6b4", roughness: 0.55 }), std({ color: "#7b5130", roughness: 0.6 })])));
    const lame = new THREE.Mesh(M("chaL", () => new THREE.TorusGeometry(0.052, 0.006, 5, 18, Math.PI * 0.86).rotateX(-Math.PI / 2).translate(0, 0.02, -0.012)), M("chaLM", () => std({ color: "#8d6340" })));
    g.add(lame);
    return g;
  } },
  tomate: { n: 9, r: 0.1, f: (h) => {
    const t = M("tomT", () => peindre(256, (c, n) => {
      c.fillStyle = "#cf2312"; c.fillRect(0, 0, n, n);
      c.fillStyle = "#ee5a35"; c.beginPath(); c.arc(n / 2, n / 2, n * 0.4, 0, 7); c.fill();
      for (let i = 0; i < 3; i++) {
        c.save(); c.translate(n / 2, n / 2); c.rotate((i * TAU) / 3);
        c.fillStyle = "#c22a10"; c.beginPath(); c.ellipse(n * 0.21, 0, n * 0.14, n * 0.16, 0, 0, 7); c.fill();
        c.fillStyle = "#f3cf77";
        for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(n * (0.13 + 0.05 * (k % 3) + 0.02), n * (k < 3 ? -0.06 : 0.06), n * 0.022, n * 0.013, k, 0, 7); c.fill(); }
        c.restore();
      }
    }));
    const g = new THREE.Group();
    g.add(new THREE.Mesh(M("tomA", () => new THREE.SphereGeometry(0.09, 26, 12, 0, TAU, Math.PI / 2, Math.PI / 2).scale(1, 0.75, 1).translate(0, 0.062, 0)), M("tomM", () => std({ color: "#c41a0c", roughness: 0.2 }))));
    g.add(new THREE.Mesh(M("tomB", () => poserUV(new THREE.CircleGeometry(0.0895, 30).rotateX(-Math.PI / 2), 0.0895).translate(0, 0.0625, 0)), M("tomN", () => std({ map: t, roughness: 0.18 }))));
    g.rotation.set((h() - 0.5) * 0.4, 0, (h() - 0.5) * 0.4);
    return g;
  } },
  burrata: { n: 5, r: 0.2, f: (h) => new THREE.Mesh(M("burG" + ((h() * 3) | 0), () => blob(0.15, 0.62, 0.16, 2.2, h() * 20)), M("burM", () => std({ color: "#fffaf0", roughness: 0.24 }))) },
  jambon: { n: 7, r: 0.21, f: (h) => {
    const k = (h() * 3) | 0;
    const t = M("jamT", () => peindre(256, (c, n) => {
      const g = c.createLinearGradient(0, 0, n, 0);
      g.addColorStop(0, "#f7ddd0"); g.addColorStop(0.16, "#c8483f"); g.addColorStop(0.6, "#b7332f"); g.addColorStop(1, "#d9706a");
      c.fillStyle = g; c.fillRect(0, 0, n, n);
      c.strokeStyle = "rgba(248,214,200,.55)";
      for (let i = 0; i < 9; i++) { c.lineWidth = 1 + (i % 3) * 2; c.beginPath(); c.moveTo(n * (0.2 + i * 0.09), 0); c.bezierCurveTo(n * (0.3 + i * 0.07), n * 0.3, n * (0.12 + i * 0.1), n * 0.7, n * (0.22 + i * 0.085), n); c.stroke(); }
    }));
    return new THREE.Mesh(M("jamG" + k, () => deformer(new THREE.PlaneGeometry(0.2, 0.46, 24, 44).rotateX(-Math.PI / 2), (v) => {
      const b = 0.045 * Math.sin(v.x * 34 + k * 2 + v.z * 5) + 0.03 * Math.sin(v.z * 17 + k);
      v.x *= (0.8 + 0.4 * bruit(v.z * 9 + k, 1)) * Math.max(0.05, 1 - Math.abs(v.z / 0.235) ** 5); v.y = 0.06 + b; v.x += 0.035 * Math.sin(v.z * 9 + k);
    })), M("jamM", () => std({ map: t, roughness: 0.4, side: THREE.DoubleSide })));
  } },
  roquette: { n: 15, r: 0.17, f: (h) => {
    const m = new THREE.Mesh(M("roqG" + ((h() * 3) | 0), () => feuille(0.36, 0.062, true, 0.1 + h() * 0.06)), M("roqM", () => std({ color: "#2f6e18", roughness: 0.45, side: THREE.DoubleSide })));
    m.rotation.z = (h() - 0.5) * 0.9;
    return m;
  } },
  oignon: { n: 11, r: 0.13, f: (h) => {
    const g = new THREE.Group();
    [0.1, 0.075].forEach((r, i) => {
      const m = new THREE.Mesh(M("oiG" + i, () => new THREE.TorusGeometry(r, 0.0105, 8, 30, 3.6).rotateX(Math.PI / 2).scale(1, 1.6, 1).translate(0, 0.02, 0)), M("oiM" + i, () => std({ color: i ? "#d9a7c8" : "#8c2a63", roughness: 0.25 })));
      m.rotation.y = i * 0.5; g.add(m);
    });
    g.rotation.x = (h() - 0.5) * 0.3;
    return g;
  } },
  poivron: { n: 12, r: 0.13, f: (h) => {
    const k = h() > 0.5 ? 1 : 0;
    return fuseauM("poi" + k, [[-0.12, 0.02, 0.03], [-0.05, 0.045, -0.025], [0.04, 0.04, -0.03], [0.12, 0.02, 0.04]], 0.019, k ? "#f2a900" : "#cf1d10", 0.2);
  } },
  courgette: { n: 12, r: 0.115, f: (h) => {
    const t = M("couT", () => peindre(256, (c, n) => {
      c.fillStyle = "#24551d"; c.fillRect(0, 0, n, n);
      const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n * 0.47);
      g.addColorStop(0, "#d9dc96"); g.addColorStop(0.7, "#e6e6ae"); g.addColorStop(0.95, "#9db860"); g.addColorStop(1, "#2f6a24");
      c.fillStyle = g; c.beginPath(); c.arc(n / 2, n / 2, n * 0.47, 0, 7); c.fill();
      c.fillStyle = "rgba(150,140,60,.6)";
      for (let i = 0; i < 14; i++) { c.beginPath(); c.ellipse(n / 2 + Math.cos(i * 0.45) * n * 0.2, n / 2 + Math.sin(i * 0.45) * n * 0.2, 6, 3, i * 0.45, 0, 7); c.fill(); }
      c.strokeStyle = "rgba(80,40,10,.5)"; c.lineWidth = 9;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(n * 0.1, n * (0.2 + i * 0.2)); c.lineTo(n * 0.9, n * (0.2 + i * 0.2)); c.stroke(); }
    }));
    const m = new THREE.Mesh(M("couG", () => disque(0.112, 0.018, 0.008)), M("couM", () => std({ map: t, roughness: 0.4 })));
    m.rotation.x = (h() - 0.5) * 0.25;
    return m;
  } },
  gorgonzola: { n: 11, r: 0.1, f: (h) => {
    const t = M("gorT", () => peindre(128, taches("#f3ecd6", [["#5d7d8c", 14, 0.02, 0.06], ["#8fa58f", 16, 0.01, 0.05]])));
    return new THREE.Mesh(M("gorG" + ((h() * 3) | 0), () => blob(0.075, 0.6, 0.35, 3, h() * 30, 16)), M("gorM", () => std({ map: t, roughness: 0.4 })));
  } },
  noix: { n: 11, r: 0.08, f: (h) => new THREE.Mesh(M("noiG" + ((h() * 2) | 0), () => blob(0.066, 0.7, 0.34, 2.6, h() * 30, 22)), M("noiM", () => std({ color: "#a06a35", roughness: 0.6 }))) },
  oeuf: { n: 1, r: 0.36, centre: true, f: () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(M("oeuB", () => deformer(new THREE.SphereGeometry(0.34, 48, 24), (v) => {
      const a = Math.atan2(v.z, v.x), k = 0.85 + 0.4 * bruit(Math.cos(a) * 1.6 + 3, Math.sin(a) * 1.6);
      v.x *= k; v.z *= k; v.y = v.y > 0 ? v.y * 0.13 : 0;
    })), M("oeuBM", () => std({ color: "#fffdf6", roughness: 0.22 }))));
    g.add(new THREE.Mesh(M("oeuJ", () => new THREE.SphereGeometry(0.125, 32, 20, 0, TAU, 0, Math.PI / 2).scale(1, 0.72, 1).translate(0.02, 0.03, 0.01)), M("oeuJM", () => std({ color: "#ff9d0a", roughness: 0.1 }))));
    return g;
  } },
  parmesan: { n: 13, r: 0.12, f: (h) => {
    const m = new THREE.Mesh(M("parG" + ((h() * 3) | 0), () => { const k = h() * 9; return deformer(new THREE.BoxGeometry(0.19, 0.007, 0.1, 14, 1, 8), (v) => { v.z *= 0.6 + 0.7 * bruit(v.x * 14 + k, 2); v.y += 0.05 * (v.x * 9) ** 2 * 0.35 + 0.02; }); }), M("parM", () => std({ color: "#f4dd9d", roughness: 0.45 })));
    m.rotation.z = (h() - 0.5) * 0.7;
    return m;
  } },
  nduja: { n: 13, r: 0.085, f: (h) => new THREE.Mesh(M("nduG" + ((h() * 3) | 0), () => blob(0.075, 0.5, 0.3, 2.4, h() * 30, 22)), M("nduM", () => std({ map: peindre(128, taches("#c8260a", [["#ff6a2a", 30, 0.02, 0.06], ["#6e0f05", 30, 0.01, 0.04]])), roughness: 0.22 }))) },
  piment: { n: 7, r: 0.13, f: () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(M("pimG", () => deformer(new THREE.CylinderGeometry(0.03, 0.004, 0.24, 14, 14).rotateZ(Math.PI / 2), (v) => { v.y += 0.03; v.z += 1.5 * v.x * v.x; })), M("pimM", () => std({ color: "#d3120a", roughness: 0.12 }))));
    g.add(new THREE.Mesh(M("pimQ", () => new THREE.CylinderGeometry(0.008, 0.016, 0.06, 8).rotateZ(-1.2).translate(-0.135, 0.032, 0.025)), M("pimV", () => std({ color: "#3c7a22" }))));
    return g;
  } },
  truffe: { n: 11, r: 0.115, f: () => {
    const t = M("truT", () => peindre(256, (c, n) => {
      c.fillStyle = "#1e1712"; c.fillRect(0, 0, n, n); c.fillStyle = "#4b3829"; c.beginPath(); c.arc(n / 2, n / 2, n * 0.45, 0, 7); c.fill();
      c.strokeStyle = "#cdb592"; const h = hasard(5);
      for (let i = 0; i < 26; i++) { c.lineWidth = 1 + h() * 4; let x = h() * n, y = h() * n; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) c.quadraticCurveTo(x + (h() - 0.5) * 80, y + (h() - 0.5) * 80, (x += (h() - 0.5) * 70), (y += (h() - 0.5) * 70)); c.stroke(); }
      c.strokeStyle = "#17100c"; c.lineWidth = n * 0.05; c.beginPath(); c.arc(n / 2, n / 2, n * 0.47, 0, 7); c.stroke();
    }));
    return new THREE.Mesh(M("truG", () => disque(0.11, 0.008, 0.012)), M("truM", () => std({ map: t, roughness: 0.55 })));
  } },
  miel: { n: 1, r: 0, centre: true, f: () => {
    const p = [];
    for (let i = 0; i < 46; i++) { const a = i * 0.83, r = 0.16 + 0.52 * Math.abs(Math.sin(i * 0.21 + 0.4)); const x = Math.cos(a) * r * 0.9 + 0.1 * Math.sin(i * 0.31), z = Math.sin(a) * r * 0.9; p.push(new THREE.Vector3(x, hauteur(Math.hypot(x, z), a) + 0.055, z)); }
    return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 500, 0.0095, 7), new THREE.MeshPhysicalMaterial({ color: "#e07c00", roughness: 0.05, transparent: true, opacity: 0.8, clearcoat: 1 }));
  } },
};
const fuseauM = (k, pts, ray, coul, rug) => {
  const m = M(k, () => fuseau(pts, ray, coul, { roughness: rug }));
  return new THREE.Mesh(m.geometry, m.material);
};

export class Pizza extends THREE.Group {
  constructor(rendu, { graine = 3, taille = 1024 } = {}) {
    super();
    this.graine = graine;
    this.u = { uSauce: { value: 1 }, uFromage: { value: 1 }, uCuisson: { value: 1 }, uCreme: { value: 0 }, uFendu: { value: 0 } };
    this.cible = donnees(rendu, graine * 1.7, taille);
    this.mat = matierePate(this.cible.texture, this.u);
    this.parts = parts().map((g) => {
      const p = new THREE.Group();
      const m = new THREE.Mesh(g, this.mat);
      m.castShadow = m.receiveShadow = true;
      p.add(m);
      this.add(p);
      return p;
    });
    this.items = [];
    this.pris = [];
  }
  place(r, h) {
    let mieux = null, md = -9;
    for (let i = 0; i < 60; i++) {
      const R = Math.sqrt(h()) * 0.7, a = h() * TAU, x = Math.cos(a) * R, z = Math.sin(a) * R;
      let d = 9;
      for (const p of this.pris) d = Math.min(d, Math.hypot(p.x - x, p.z - z) - (p.r + r) * 0.8);
      if (d > md) { md = d; mieux = { x, z }; }
      if (d > 0.03) break;
    }
    return mieux;
  }
  mettre(id, dose = 1, delai = 0) {
    const G = GARNITURES[id];
    const h = hasard(this.graine * 97 + id.length * 13 + id.charCodeAt(0) * 7 + id.charCodeAt(2));
    const deja = this.items.filter((o) => o.id === id && !o.part).length;
    const vise = G.centre ? Math.min(1, Math.ceil(dose)) : Math.round(G.n * dose);
    for (let i = 0; i < deja * 3; i++) h();
    for (let i = deja; i < vise; i++) {
      const objet = G.f(h);
      const pos = G.centre ? { x: 0, z: 0 } : this.place(G.r, h);
      const socle = new THREE.Group();
      const rr = Math.hypot(pos.x, pos.z), an = Math.atan2(pos.z, pos.x);
      const pile = this.pris.filter((p) => Math.hypot(p.x - pos.x, p.z - pos.z) < (p.r + G.r) * 0.6).length;
      const y = hauteur(rr, an) + (id === "miel" ? -0.045 : 0.004 + Math.min(3, pile) * 0.022);
      socle.position.set(pos.x, y, pos.z);
      if (!G.centre) objet.rotation.y += h() * TAU;
      objet.scale.multiplyScalar(G.centre ? 1 : 0.9 + h() * 0.22);
      objet.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      socle.add(objet);
      const k = ((Math.floor((an < 0 ? an + TAU : an) / (TAU / PARTS)) % PARTS) + PARTS) % PARTS;
      this.parts[G.centre ? 0 : k].add(socle);
      this.pris.push({ x: pos.x, z: pos.z, r: G.r, id });
      this.items.push({ id, socle, y, t: -(delai + (i - deja) * 0.045), tour: (h() - 0.5) * 5 });
    }
    while (this.items.filter((o) => o.id === id && !o.part).length > vise) {
      const o = this.items.findLast((o) => o.id === id && !o.part);
      o.part = 1;
      const q = this.pris.findLastIndex((p) => p.id === id);
      this.pris.splice(q, 1);
    }
    return this;
  }
  pose(o, k) {
    if (k <= 0) { o.socle.visible = false; return; }
    o.socle.visible = true;
    const c = k < 0.62 ? 1 - (k / 0.62) ** 2 : 0;
    const reb = k > 0.62 ? Math.sin(((k - 0.62) / 0.38) * Math.PI) * 0.05 * (1 - (k - 0.62) / 0.38) : 0;
    o.socle.position.y = o.y + c * 1.5 + reb;
    o.socle.rotation.set(c * o.tour, c * o.tour, 0);
    const e = k > 0.62 ? 1 - 0.25 * Math.sin(((k - 0.62) / 0.38) * Math.PI) * (1 - (k - 0.62) / 0.38) : 1;
    o.socle.scale.set(2 - e, e, 2 - e);
  }
  tomber(t) {
    this.items.forEach((o, i) => this.pose(o, Math.min(1, Math.max(0, (t * 1.6 - (i / this.items.length) * 0.6) / 1))));
  }
  avancer(dt) {
    let vif = false;
    for (const o of this.items) {
      if (o.part) {
        o.part -= dt * 4;
        o.socle.scale.setScalar(Math.max(0.001, o.part));
        if (o.part <= 0) o.socle.removeFromParent();
        vif = true;
      } else if (o.t < 1) {
        o.t = Math.min(1, o.t + dt * 1.9);
        this.pose(o, o.t);
        vif = true;
      }
    }
    this.items = this.items.filter((o) => !(o.part <= 0));
    return vif;
  }
  poser() {
    this.items.forEach((o) => { o.t = 1; this.pose(o, 1); });
    return this;
  }
  couper(t) {
    this.u.uFendu.value = t > 0.002 ? 1 : 0;
    this.parts.forEach((p, k) => {
      const a = ((k + 0.5) / PARTS) * TAU;
      const f = k === 1 ? 2.6 : 1;
      p.position.set(Math.cos(a) * 0.075 * t * f, k === 1 ? 0.1 * t : 0, Math.sin(a) * 0.075 * t * f);
    });
  }
  reglage(o) {
    for (const k in o) this.u[k].value = o[k];
    return this;
  }
  dispose() {
    this.cible.dispose();
    this.mat.dispose();
  }
}

export const plateau = (canvas, { fov = 28, ombre = 0.32, dpr = 2, garder = false } = {}) => {
  const rendu = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: garder, powerPreference: "high-performance" });
  rendu.setPixelRatio(Math.min(devicePixelRatio, dpr));
  rendu.toneMapping = THREE.NeutralToneMapping;
  rendu.toneMappingExposure = 0.92;
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(rendu);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.5;
  const cle = new THREE.DirectionalLight("#fff1dc", 3.1);
  cle.position.set(-2.4, 3.6, -1.6);
  cle.castShadow = true;
  cle.shadow.mapSize.set(1024, 1024);
  Object.assign(cle.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 0.5, far: 9 });
  cle.shadow.radius = 5;
  cle.shadow.bias = -0.0006;
  cle.shadow.normalBias = 0.012;
  const braise = new THREE.PointLight("#ff6a1a", 0, 6, 1.4);
  braise.position.set(0.4, 0.8, -1.9);
  scene.add(cle, cle.target, braise);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: ombre, color: "#04103f" }));
  sol.receiveShadow = true;
  scene.add(sol);
  const cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 40);
  const taille = (w, h) => {
    rendu.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  };
  return { rendu, scene, cam, cle, braise, sol, taille, dessiner: () => rendu.render(scene, cam) };
};
export { THREE };
