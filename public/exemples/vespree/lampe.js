import {
  CatmullRomCurve3, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PointLight, RepeatWrapping,
  ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
} from "./lib/three.js";
import { PROFIL } from "./profil.js";
import { TEINTES, VERTEX, SORTIE, calme, chargerReflet, chargerTexture, petit, tour, verre } from "./verre.js";

const COURSE = 0.036;
const HAUT = new Vector3(0, 1, 0);

export class Chainette {
  constructor(laiton) {
    this.n = 24;
    this.pas = 0.0062;
    this.longueur = this.pas * (this.n - 1);
    this.ancre = new Vector3(0.092, 0.262, 0.066);
    this.pts = Array.from({ length: this.n }, (_, i) => this.ancre.clone().add(new Vector3(0, -i * this.pas, 0)));
    this.av = this.pts.map((p) => p.clone());
    this.bout = this.pts[this.n - 1];
    this.groupe = new Group();
    this.perles = new InstancedMesh(new SphereGeometry(0.0021, 12, 8), laiton, (this.n - 1) * 2);
    this.perles.frustumCulled = false;
    this.goutte = new Mesh(tour([[0, 0], [0.0035, 0.0004], [0.0066, 0.0025], [0.0086, 0.007], [0.0083, 0.012], [0.006, 0.0175], [0.0032, 0.0225], [0.0018, 0.027], [0, 0.028]], 32), laiton);
    this.groupe.add(this.perles, this.goutte);
    this.cible = null;
    this.tension = 0;
    this.arme = true;
    this.auto = 0;
    this.reste = 0;
    this.m = new Matrix4();
    this.v = new Vector3();
  }
  tirer() {
    this.auto = 0.42;
  }
  pousser(x, z) {
    for (let i = 1; i < this.n; i++) {
      this.av[i].x -= (x * i) / this.n;
      this.av[i].z -= (z * i) / this.n;
    }
  }
  avancer(dt, surClic) {
    const g = -2.6 * dt * dt;
    for (let i = 1; i < this.n; i++) {
      const p = this.pts[i];
      const a = this.av[i];
      const x = p.x + (p.x - a.x) * 0.987;
      const y = p.y + (p.y - a.y) * 0.987 + g;
      const z = p.z + (p.z - a.z) * 0.987;
      a.copy(p);
      p.set(x, y, z);
    }
    let but = this.cible;
    if (this.auto > 0) {
      this.auto -= dt;
      const k = Math.sin(Math.min(1, 1 - this.auto / 0.42) * Math.PI);
      but = this.ancre.clone().add(new Vector3(0.004 * k, -this.longueur - 0.034 * k, 0.006 * k));
    }
    let allonge = 0;
    if (but) {
      const d = but.distanceTo(this.ancre);
      const max = this.longueur + COURSE;
      if (d > max) but.sub(this.ancre).multiplyScalar(max / d).add(this.ancre);
      allonge = Math.max(0, but.distanceTo(this.ancre) - this.longueur);
    }
    const pas = this.pas * (1 + allonge / this.longueur);
    for (let k = 0; k < 28; k++) {
      if (but) this.bout.copy(but);
      for (let i = 0; i < this.n - 1; i++) {
        const a = this.pts[i];
        const b = this.pts[i + 1];
        this.v.subVectors(b, a);
        const l = this.v.length() || 1e-6;
        const e = (l - pas) / l;
        if (i > 0) a.addScaledVector(this.v, e * 0.5);
        b.addScaledVector(this.v, -e * (i === 0 ? 1 : 0.5));
      }
    }
    this.tension = allonge / COURSE;
    if (this.tension > 0.6 && this.arme) {
      this.arme = false;
      surClic();
    }
    if (this.tension < 0.2) this.arme = true;
  }
  maj(dt, surClic) {
    this.reste += Math.min(dt, 0.05);
    while (this.reste > 1 / 120) {
      this.avancer(1 / 120, surClic);
      this.reste -= 1 / 120;
    }
    let o = 0;
    for (let i = 0; i < this.n - 1; i++)
      for (let k = 0; k < 2; k++) {
        this.v.lerpVectors(this.pts[i], this.pts[i + 1], k / 2);
        this.m.makeTranslation(this.v.x, this.v.y, this.v.z);
        this.perles.setMatrixAt(o++, this.m);
      }
    this.perles.instanceMatrix.needsUpdate = true;
    this.v.subVectors(this.pts[this.n - 3], this.bout).normalize();
    this.goutte.quaternion.setFromUnitVectors(HAUT, this.v);
    this.goutte.position.copy(this.bout).addScaledVector(this.v, -0.027);
  }
}

export async function creerLampe({ studio = false, fond = [0.3, 0.08, 0.02] } = {}) {
  const taille = petit ? "-m" : "";
  const [mDome, mPied, envNuit, envFeu] = await Promise.all([
    chargerTexture(`img/gravure-dome${taille}.webp`, true),
    chargerTexture(`img/gravure-pied${taille}.webp`, true),
    chargerReflet(studio ? "studio" : "nuit"),
    chargerReflet("feu"),
  ]);
  mPied.wrapS = RepeatWrapping;
  const commun = {
    uOn: { value: 0 },
    uSigma: { value: new Vector3(...TEINTES.ambre.sigma) },
    uMotif: { value: 1 },
    uPoudre: { value: 1 },
    uLune: { value: studio ? 0 : 1 },
    uStudio: { value: studio ? 1 : 0 },
    uFond: { value: new Vector3(...fond) },
  };
  const laiton = new MeshStandardMaterial({ color: new Color(0.82, 0.5, 0.17), metalness: 1, roughness: 0.24, envMap: envNuit, side: DoubleSide });
  const vDome = verre(commun, mDome, [0, PROFIL.bulb[1], 0], 0.055, 3.3);
  const vPied = verre(commun, mPied, [0, 0.1, 0], 0.05, 1.15);
  const groupe = new Group();
  const partie = (...o) => {
    const p = new Group();
    p.add(...o);
    groupe.add(p);
    return p;
  };
  const dome = partie(new Mesh(tour(PROFIL.outer, 144, true), vDome), new Mesh(tour(PROFIL.inner, 144, true), vDome));
  const pied = partie(new Mesh(tour(PROFIL.foot, 144), vPied));
  const socle = partie(new Mesh(tour(PROFIL.base, 96), laiton));
  const bras = [];
  for (let i = 0; i < 3; i++) {
    const t = (i * 2 * Math.PI) / 3 + 0.6;
    const c = new CatmullRomCurve3(PROFIL.arm.map(([r, y]) => new Vector3(r * Math.cos(t), y, r * Math.sin(t))));
    bras.push(new Mesh(new TubeGeometry(c, 40, 0.0026, 12), laiton));
  }
  const [rayon, hauteur, fil] = PROFIL.ring;
  const anneau = new Mesh(new TorusGeometry(rayon, fil, 12, 128), laiton);
  anneau.rotation.x = Math.PI / 2;
  anneau.position.y = hauteur;
  const monture = partie(new Mesh(tour(PROFIL.collar, 72), laiton), anneau, ...bras);
  const mAmpoule = new ShaderMaterial({
    uniforms: commun,
    vertexShader: VERTEX,
    fragmentShader: `uniform float uOn;varying vec3 vN,vP,vO;varying vec2 vUv;
void main(){float k=dot(normalize(vN),normalize(cameraPosition-vP));
vec3 c=mix(vec3(.16,.12,.09)*(.3+.7*k),vec3(1.,.55,.2)*22.*uOn*(.35+.65*k),smoothstep(0.,.05,uOn));gl_FragColor=vec4(c,1.);${SORTIE}}`,
  });
  const bulbe = new Mesh(new SphereGeometry(PROFIL.bulb[2], 32, 24), mAmpoule);
  bulbe.position.y = PROFIL.bulb[1];
  const ampoule = partie(bulbe);
  const lumiere = new PointLight(new Color(1, 0.6, 0.27), 0, 3, 2);
  lumiere.position.y = PROFIL.bulb[1];
  ampoule.add(lumiere);
  const chaine = new Chainette(laiton);
  groupe.add(chaine.groupe);

  let penche = 0;
  let vitesse = 0;
  const L = {
    textures: [mDome, mPied, envNuit, envFeu],
    groupe, dome, pied, socle, monture, ampoule, chaine, commun, laiton, vDome, vPied,
    allumee: false, on: 0, puissance: 1, teinte: "ambre", motif: 1, sigma: new Vector3(...TEINTES.ambre.sigma), age: 9,
    regler(etat, vite = false) {
      L.allumee = etat;
      L.age = 0;
      if (vite) {
        L.on = etat ? L.puissance : 0;
        L.age = 9;
      }
    },
    teindre(nom, vite = false) {
      L.teinte = nom;
      L.sigma.set(...TEINTES[nom].sigma);
      if (vite) commun.uSigma.value.copy(L.sigma);
    },
    graver(oui, vite = false) {
      L.motif = oui ? 1 : 0;
      if (vite) commun.uMotif.value = L.motif;
    },
    maj(dt, surClic = () => {}) {
      L.age += dt;
      const but = L.allumee ? L.puissance : 0;
      L.on += (but - L.on) * (1 - Math.exp(-dt / (L.allumee ? 0.24 : 0.1)));
      let k = L.on;
      if (L.allumee && L.age < 0.45 && !calme) k *= 0.88 + 0.12 * Math.sin(L.age * 40);
      commun.uOn.value = k;
      if (!studio) commun.uLune.value = 1 - 0.68 * Math.min(1, k);
      const lent = 1 - Math.exp(-dt / 0.24);
      commun.uSigma.value.lerp(L.sigma, lent);
      commun.uMotif.value += (L.motif - commun.uMotif.value) * lent;
      laiton.envMap = k > 0.35 ? envFeu : envNuit;
      laiton.envMapIntensity = k > 0.35 ? 0.35 + 0.65 * k : 1;
      lumiere.intensity = k * 0.16;
      const pas = Math.min(dt, 0.033);
      vitesse += (-penche * 260 - vitesse * 9 + chaine.tension * 2.9) * pas;
      penche += vitesse * pas;
      if (!calme) {
        dome.rotation.z = -penche * 0.8;
        dome.rotation.x = penche * 0.55;
      }
      chaine.maj(dt, surClic);
      return k;
    },
  };
  return L;
}

export function brancherChaine({ canvas, camera, lampe, surPrise = () => {} }) {
  const v = new Vector3();
  const plan = new Vector3();
  let depart = null;
  let bouge = 0;
  let dernier = null;
  const ecran = (p) => {
    const r = canvas.getBoundingClientRect();
    v.copy(p).applyMatrix4(lampe.chaine.groupe.matrixWorld).project(camera);
    return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
  };
  const distance = (x, y) => {
    const c = lampe.chaine;
    let d = 1e9;
    for (let i = 5; i < c.n; i += 2) {
      const [a, b] = ecran(c.pts[i]);
      d = Math.min(d, Math.hypot(x - a, y - b));
    }
    const [a, b] = ecran(c.goutte.position);
    return Math.min(d, Math.hypot(x - a, y - b) - 8);
  };
  const proche = (x, y, doigt) => distance(x, y) < (doigt ? 42 : 24);
  const monde = (x, y) => {
    const r = canvas.getBoundingClientRect();
    plan.copy(lampe.chaine.bout).applyMatrix4(lampe.chaine.groupe.matrixWorld).project(camera);
    const w = new Vector3(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2, plan.z).unproject(camera);
    return lampe.chaine.groupe.worldToLocal(w);
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (!proche(e.clientX, e.clientY, e.pointerType === "touch")) return;
    bouge = 0;
    depart = { souris: monde(e.clientX, e.clientY), bout: lampe.chaine.bout.clone(), x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    e.preventDefault();
    e.stopImmediatePropagation();
    surPrise();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (depart) {
      canvas.style.cursor = "grabbing";
      bouge = Math.max(bouge, Math.hypot(e.clientX - depart.x, e.clientY - depart.y));
      lampe.chaine.cible = monde(e.clientX, e.clientY).sub(depart.souris).add(depart.bout);
      e.stopImmediatePropagation();
      return;
    }
    if (e.pointerType !== "touch") {
      const d = distance(e.clientX, e.clientY);
      if (dernier && d < 16 && !calme) lampe.chaine.pousser(Math.max(-1, Math.min(1, (e.clientX - dernier) / 30)) * 0.0011, 0);
      dernier = e.clientX;
      canvas.style.cursor = d < 24 ? "grab" : "";
    }
  });
  const lacher = () => {
    if (!depart) return;
    depart = null;
    lampe.chaine.cible = null;
    canvas.style.cursor = "";
    if (bouge < 5) lampe.chaine.tirer();
  };
  canvas.addEventListener("pointerup", lacher);
  canvas.addEventListener("pointercancel", lacher);
  canvas.addEventListener("touchstart", (e) => {
    const t = e.touches[0];
    if (proche(t.clientX, t.clientY, true)) e.preventDefault();
  }, { passive: false });
  return { ecran };
}
