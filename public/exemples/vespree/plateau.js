import {
  BackSide, CylinderGeometry, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry, Vector3,
} from "./lib/three.js";
import { PROFIL } from "./profil.js";
import { GRAIN, SORTIE, VERTEX, calme, ecrireTour, petit, preparer, reglerFinesse, rendu, souffler, tour } from "./verre.js";
import { brancherChaine, creerLampe } from "./lampe.js";

const FONDS = { ambre: [0.42, 0.095, 0.012], griotte: [0.27, 0.022, 0.016], mousse: [0.1, 0.115, 0.018] };
const N = 72;
const lisse = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function echantillonner(p) {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = s[s.length - 1];
  let k = 0;
  return Array.from({ length: N + 1 }, (_, i) => {
    const d = (i / N) * L;
    while (k < s.length - 2 && s[k + 1] < d) k++;
    const t = (d - s[k]) / (s[k + 1] - s[k] || 1);
    return [p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t];
  });
}
const boule = (rayon, haut, y, poire = 0) =>
  Array.from({ length: N + 1 }, (_, i) => {
    const t = (i / N) * Math.PI;
    const c = -Math.cos(t);
    return [Math.max(0, rayon * Math.sin(t) * (1 - poire * c)), y + haut * c];
  });

export async function creerPlateau({ canvas, etat, decalage = () => [0, 0], distance = 1.35, vue = 0.17, tourner = true, forge = false, surClic, surImage = () => {} }) {
  const attente = creerLampe({ studio: true, fond: FONDS[etat.teinte] });
  attente.catch(() => {});
  await souffler();
  const renderer = rendu(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(24, 1, 0.02, 40);
  const lampe = await attente;
  scene.add(lampe.groupe);
  lampe.teindre(etat.teinte, true);
  lampe.graver(etat.motif, true);
  lampe.puissance = etat.puissance ?? 1;
  lampe.regler(etat.allumee, true);
  const fond = lampe.commun.uFond.value;
  const cibleFond = new Vector3(...FONDS[etat.teinte]);
  const uniforms = { uOn: lampe.commun.uOn, uFond: lampe.commun.uFond, uPose: { value: 1 }, uNoir: { value: 0 } };
  const base = `uniform float uOn,uPose,uNoir;uniform vec3 uFond;varying vec3 vP,vN,vO;varying vec2 vUv;
vec3 mur(){return uFond*(.30+.17*uOn)*(1.-uNoir*.86);}`;
  const ciel = new Mesh(new SphereGeometry(18, 24, 12), new ShaderMaterial({ side: BackSide, uniforms, vertexShader: VERTEX, fragmentShader: `${base}void main(){gl_FragColor=vec4(mur(),1.);${SORTIE}}` }));
  const sol = new Mesh(
    new PlaneGeometry(9, 9),
    new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader: `${base}
void main(){float r=length(vP.xz);vec3 c=mur();
float ombre=1.-uPose*(.72*exp(-max(0.,r-.088)/.022)+.34*exp(-max(0.,r-.05)/.13));
float h=.338;float e=pow(h/sqrt(h*h+r*r),3.);float cone=1.-smoothstep(.40,.74,r);
c=c*mix(ombre,1.,uOn*.55)+uFond*uOn*uPose*vec3(1.7,2.3,1.7)*e*cone*(.35+.65*smoothstep(.085,.13,r));
gl_FragColor=vec4(c,1.);${SORTIE}}`,
    }),
  );
  sol.rotation.x = -Math.PI / 2;
  sol.position.y = -0.001;
  scene.add(ciel, sol);

  let verreChaud = null;
  let canne = null;
  let formes = null;
  if (forge) {
    formes = [
      boule(0.044, 0.056, 0.31, 0.18),
      boule(0.056, 0.05, 0.31, 0),
      boule(0.098, 0.092, 0.31, 0.12),
      boule(0.15, 0.076, 0.325, 0.16),
      echantillonner(PROFIL.outer),
    ];
    verreChaud = new Mesh(tour(formes[0], 112, true), lampe.vDome);
    verreChaud.frustumCulled = false;
    canne = new Mesh(new CylinderGeometry(0.0075, 0.0095, 1.3, 24), lampe.laiton);
    scene.add(verreChaud, canne);
  }

  const chaine = brancherChaine({ canvas, camera, lampe });
  const point = new Vector3();
  chaine.plat = (x, y) => {
    const r = canvas.getBoundingClientRect();
    point.set(x, y, 0).project(camera);
    return [r.left + ((point.x + 1) / 2) * r.width, r.top + ((1 - point.y) / 2) * r.height];
  };
  const mobile = { angle: -0.35, vitesse: 0, incline: 0, but: 0 };
  let glisse = null;
  if (tourner) {
    canvas.addEventListener("pointerdown", (e) => {
      glisse = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!glisse) return;
      const dx = e.clientX - glisse.x;
      mobile.vitesse = dx * 0.0075 * 60;
      mobile.angle += dx * 0.0075;
      mobile.but = Math.max(-0.1, Math.min(0.42, mobile.but + (e.clientY - glisse.y) * 0.003));
      lampe.chaine.pousser(-dx * 0.00004, 0);
      glisse = { x: e.clientX, y: e.clientY };
    });
    const fin = () => (glisse = null);
    canvas.addEventListener("pointerup", fin);
    canvas.addEventListener("pointercancel", fin);
  }

  let eclate = 0;
  let cibleEclate = 0;
  let progres = 0;
  let suivi = 0;
  let largeur = 0;
  let hauteur = 0;
  let avant = 0;
  let actif = true;
  const finesse = reglerFinesse(petit ? 1.75 : 2);
  let elan = etat.allumee ? 1 : 0;
  const forme = Array.from({ length: N + 1 }, () => [0, 0]);

  const forger = (dt) => {
    suivi += (progres - suivi) * (calme ? 1 : 1 - Math.exp(-dt / 0.18));
    const x = Math.max(0, Math.min(4, suivi));
    const f = x < 1 ? x : x < 2 ? 1 + (x - 1) * 2 : 3 + lisse(2, 2.7, x);
    const i = Math.min(3, Math.floor(f));
    const t = lisse(0, 1, f - i);
    const temps = performance.now() / 1000;
    const mou = calme ? 0 : (1 - lisse(1.6, 2.4, x)) * 0.0022;
    for (let k = 0; k <= N; k++) {
      const a = formes[i][k];
      const b = formes[i + 1][k];
      const bord = Math.sin((k / N) * Math.PI);
      forme[k][0] = a[0] + (b[0] - a[0]) * t + mou * bord * Math.sin(temps * 2.1 + k * 0.09);
      forme[k][1] = a[1] + (b[1] - a[1]) * t;
    }
    ecrireTour(verreChaud.geometry, forme, 112, true);
    verreChaud.rotation.y = calme ? 0 : temps * 0.8 * (1 - lisse(2.2, 3, x));
    const chaud = 1 - lisse(1.5, 2.55, x) - 0.28 * lisse(0.4, 1.2, x) * (1 - lisse(1.5, 2.55, x));
    lampe.vDome.uniforms.uChaud.value = Math.max(0, chaud);
    lampe.commun.uPoudre.value = 0.1 + 0.9 * lisse(0.3, 1, x) + 1.6 * lisse(0.3, 0.9, x) * (1 - lisse(1.1, 1.8, x));
    lampe.commun.uMotif.value = lisse(2.55, 3.1, x);
    lampe.motif = lampe.commun.uMotif.value;
    uniforms.uNoir.value = 1 - lisse(1.6, 2.8, x);
    const pose = lisse(3.15, 3.85, x);
    uniforms.uPose.value = pose;
    canne.position.y = forme[N][1] + 0.645 + lisse(2.1, 2.7, x) * 1.2;
    canne.rotation.y = verreChaud.rotation.y;
    canne.visible = x < 2.75;
    const assemble = x > 3.12;
    verreChaud.visible = !assemble;
    lampe.dome.visible = assemble;
    for (const p of [lampe.pied, lampe.socle, lampe.monture, lampe.ampoule, lampe.chaine.groupe]) {
      p.visible = assemble;
      p.position.y = -(1 - pose) * 0.55;
    }
    const allume = x > 3.86;
    if (allume !== lampe.allumee) surClic(allume);
    return x;
  };

  let prevue = 0;
  const programmer = () => {
    cancelAnimationFrame(prevue);
    prevue = requestAnimationFrame((t) => image(t));
  };
  const image = (t) => {
    if (!actif) return;
    programmer();
    const dt = Math.min(0.05, (t - avant) / 1000 || 0.016);
    if (avant && finesse.suivre(t - avant)) largeur = 0;
    avant = t;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w !== largeur || h !== hauteur) {
      largeur = w;
      hauteur = h;
      renderer.setPixelRatio(finesse.dpr);
      renderer.setSize(w, h, false);
    }
    const x = forge ? forger(dt) : 0;
    if (!glisse) {
      mobile.vitesse *= Math.exp(-dt / 0.5);
      mobile.angle += mobile.vitesse * dt + (tourner && !calme && !lampe.chaine.cible ? 0.09 * dt : 0);
    }
    mobile.incline += (mobile.but - mobile.incline) * (1 - Math.exp(-dt / 0.15));
    eclate += (cibleEclate - eclate) * (calme ? 1 : 1 - Math.exp(-dt / 0.32));
    elan += ((lampe.allumee ? 1 : 0) - elan) * (calme ? 1 : 1 - Math.exp(-dt / 0.7));
    if (!forge) {
      lampe.groupe.rotation.y = mobile.angle;
      lampe.dome.position.y = 0.2 * eclate;
      lampe.ampoule.position.y = 0.105 * eclate;
      lampe.monture.position.y = 0.06 * eclate;
      lampe.chaine.groupe.position.y = 0.06 * eclate;
      lampe.pied.position.y = 0.022 * eclate;
    }
    fond.lerp(cibleFond, 1 - Math.exp(-dt / 0.28));
    camera.aspect = largeur / hauteur;
    const [dx, dy] = decalage(camera.aspect);
    const serre = camera.aspect < 0.8 ? 0.8 / camera.aspect : 1;
    const recul = distance * serre * (1 + (camera.aspect < 0.8 ? 0.55 : 0.32) * eclate) * (1 - 0.07 * elan) * (forge ? 1 - 0.45 * (1 - lisse(1, 2.1, x)) - 0.12 * (1 - lisse(2.7, 3.6, x)) : 1);
    const y = forge ? 0.31 + (vue - 0.31) * lisse(2.7, 3.7, x) : vue + 0.09 * eclate;
    const a = 0.16 + mobile.incline;
    camera.position.set(0, y + Math.sin(a) * recul, Math.cos(a) * recul);
    camera.lookAt(0, y, 0);
    camera.setViewOffset(largeur, hauteur, -dx * largeur, -dy * hauteur, largeur, hauteur);
    camera.updateMatrixWorld();
    lampe.maj(dt, () => surClic(!lampe.allumee));
    renderer.render(scene, camera);
    surImage({ lampe, eclate, chaine, x });
  };
  await preparer(renderer, () => renderer.compile(scene, camera), [...lampe.textures, GRAIN.value]);
  programmer();

  return {
    lampe,
    ecran: chaine.ecran,
    progres: (p) => (progres = p),
    eclater: (oui) => (cibleEclate = oui ? 1 : 0),
    teindre(n) {
      lampe.teindre(n);
      cibleFond.set(...FONDS[n]);
    },
    activer(oui) {
      if (oui && !actif) {
        actif = true;
        avant = 0;
        programmer();
      } else if (!oui) actif = false;
    },
  };
}
