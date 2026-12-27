import {
  Color, GLTFLoader, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, Scene, ShaderMaterial,
  Vector2, Vector3, WebGLRenderTarget,
} from "./lib/three.js";
import { BASE, BRUIT, FENETRE, GRAIN, SORTIE, TEINTES, VERTEX, calme, chargerTexture, petit, preparer, reglerFinesse, rendu, souffler } from "./verre.js";
import { brancherChaine, creerLampe } from "./lampe.js";
import { ECHELLES } from "./echelles.js";

export async function creerPiece({ canvas, vues, allumee, teinte, motif, surClic, surImage = () => {} }) {
  const scene = new Scene();
  scene.background = new Color(0, 0, 0);
  const camera = new PerspectiveCamera(26, 1, 0.02, 12);
  const taille = petit ? "-m" : "";
  const noms = ["mur", "plateau", "facade", "objets"];
  const attente = Promise.all([
    creerLampe(),
    new GLTFLoader().loadAsync(BASE + "img/piece.glb"),
    ...noms.flatMap((n) => ["off", "on"].map((e) => chargerTexture(`img/${n}-${e}${taille}.webp`))),
  ]);
  attente.catch(() => {});
  await souffler();
  const renderer = rendu(canvas);
  const [lampe, gltf, ...cartes] = await attente;
  const teintePiece = new Vector3(1, 1, 1);
  const communs = { uOn: lampe.commun.uOn, uLune: lampe.commun.uLune, uTeinte: { value: teintePiece } };

  const reflet = new WebGLRenderTarget(16, 16, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter });
  const miroir = new PerspectiveCamera();
  const matriceReflet = new Matrix4();
  let plateau = null;
  let facade = null;

  const cuire = (nom, miroitant) => {
    const i = noms.indexOf(nom);
    return new ShaderMaterial({
      uniforms: {
        ...communs,
        tNuit: { value: cartes[i * 2] },
        tFeu: { value: cartes[i * 2 + 1] },
        uE: { value: new Vector2(...ECHELLES[nom]) },
        ...(miroitant ? { tGrain: GRAIN, tReflet: { value: reflet.texture }, uReflet: { value: matriceReflet } } : {}),
      },
      vertexShader: miroitant
        ? `uniform mat4 uReflet;varying vec4 vR;varying vec3 vP,vN;varying vec2 vUv;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vR=uReflet*w;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*w;}`
        : VERTEX,
      fragmentShader: `
uniform sampler2D tNuit,tFeu${miroitant ? ",tReflet" : ""};uniform float uOn;uniform vec3 uTeinte;uniform vec2 uE;varying vec3 vP,vN;varying vec2 vUv;
${miroitant ? `varying vec4 vR;${BRUIT}` : ""}${FENETRE}
void main(){
vec3 a=pow(texture2D(tNuit,vUv).rgb,vec3(2.2))*uE.x;
vec3 b=pow(texture2D(tFeu,vUv).rgb,vec3(2.2))*uE.y;
vec3 c=a*uLune+b*1.5*uOn*uTeinte*mix(vec3(1.,.5,.25),vec3(1.),smoothstep(0.,.8,uOn));
${miroitant
    ? `vec3 v=normalize(cameraPosition-vP);float gr=fbm(vP*vec3(7.,1.,160.));
float f=.035+.75*pow(1.-clamp(v.y,0.,1.),4.);
vec2 q=vR.xy/vR.w+vec2((gr-.5)*.004,(gr-.5)*.012);
vec3 r=textureLod(tReflet,q,1.6).rgb*.55+textureLod(tReflet,q,3.6).rgb*.45;
c=c*(1.-f*.5)+r*f*(.55+.7*gr);`
    : ""}
gl_FragColor=vec4(c,1.);${SORTIE}}`,
    });
  };
  gltf.scene.updateMatrixWorld(true);
  const ajout = [];
  gltf.scene.traverse((o) => {
    if (o.isMesh) ajout.push(o);
  });
  for (const o of ajout) {
    const nom = noms.find((n) => o.name.startsWith(n) || o.parent?.name.startsWith(n));
    const m = new Mesh(o.geometry, nom ? cuire(nom, nom === "plateau") : lampe.laiton);
    m.applyMatrix4(o.matrixWorld);
    scene.add(m);
    if (nom === "plateau") plateau = m;
    if (nom === "facade") facade = m;
  }
  scene.add(lampe.groupe);
  lampe.groupe.rotation.y = 0;
  lampe.regler(allumee, true);
  lampe.teindre(teinte, true);
  lampe.graver(motif, true);
  teintePiece.set(...TEINTES[teinte].piece);
  const cibleTeinte = teintePiece.clone();

  const chaine = brancherChaine({ canvas, camera, lampe });
  const pos = new Vector3();
  const but = new Vector3();
  const pos2 = new Vector3();
  const but2 = new Vector3();
  const souris = new Vector2();
  const doux = new Vector2();
  let progres = 0;
  let suivi = 0;
  let elan = allumee ? 1 : 0;
  let largeur = 0;
  let hauteur = 0;
  let actif = true;
  let avant = 0;
  let fixe = 0;
  const vu = new Float64Array(12);
  const finesse = reglerFinesse(petit ? 1.75 : 2);

  const mesurer = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === largeur && h === hauteur) return;
    largeur = w;
    hauteur = h;
    const dpr = finesse.dpr;
    fixe = 0;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    reflet.setSize(Math.round((w * dpr) / 2), Math.round((h * dpr) / 2));
  };
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "touch") souris.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });

  const cadrer = (dt) => {
    suivi += (progres - suivi) * (calme ? 1 : 1 - Math.exp(-dt / 0.16));
    elan += ((lampe.allumee ? 1 : 0) - elan) * (calme ? 1 : 1 - Math.exp(-dt / 0.75));
    doux.lerp(souris, 1 - Math.exp(-dt / 0.35));
    const x = Math.max(0, Math.min(vues.length - 1, suivi));
    const i = Math.min(vues.length - 2, Math.floor(x));
    let t = x - i;
    t = t * t * t * (t * (6 * t - 15) + 10);
    const portrait = camera.aspect < 1 || innerWidth <= 860;
    const cle = portrait ? "m" : "d";
    pos.set(...vues[i][cle][0]).lerp(pos2.set(...vues[i + 1][cle][0]), t);
    but.set(...vues[i][cle][1]).lerp(but2.set(...vues[i + 1][cle][1]), t);
    const hero = Math.max(0, 1 - x);
    pos2.subVectors(pos, but).multiplyScalar(1 - 0.13 * elan * hero + 0.03 * (1 - elan) * hero);
    if (!portrait && camera.aspect < 1.5) pos2.multiplyScalar(1 + (1.5 - camera.aspect) * 0.5);
    pos.copy(but).add(pos2);
    if (!calme) {
      const d = pos2.length();
      pos.x += doux.x * 0.05 * d;
      pos.y += -doux.y * 0.022 * d;
    }
    pos.y = Math.max(0.03, pos.y);
    camera.position.copy(pos);
    camera.lookAt(but);
    camera.aspect = largeur / hauteur;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };

  const refleter = () => {
    miroir.fov = camera.fov;
    miroir.aspect = camera.aspect;
    miroir.near = camera.near;
    miroir.far = camera.far;
    miroir.updateProjectionMatrix();
    miroir.position.set(camera.position.x, -camera.position.y, camera.position.z);
    miroir.up.set(0, 1, 0);
    miroir.lookAt(but.x, -but.y, but.z);
    miroir.updateMatrixWorld();
    matriceReflet.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    matriceReflet.multiply(miroir.projectionMatrix).multiply(miroir.matrixWorldInverse);
    plateau.visible = false;
    facade.visible = false;
    renderer.setRenderTarget(reflet);
    renderer.render(scene, miroir);
    renderer.setRenderTarget(null);
    plateau.visible = true;
    facade.visible = true;
  };

  const change = () => {
    const { bout, pts } = lampe.chaine;
    const milieu = pts[12];
    const c = lampe.commun;
    const etat = [
      camera.position.x, camera.position.y, camera.position.z, but.x, but.y, but.z,
      c.uOn.value, c.uMotif.value + c.uSigma.value.x + c.uSigma.value.y, teintePiece.x + teintePiece.y * 2,
      bout.x + bout.y * 2 + bout.z * 3, milieu.x + milieu.y * 2 + milieu.z * 3, lampe.dome.rotation.z,
    ];
    let bouge = false;
    etat.forEach((e, i) => {
      if (Math.abs(e - vu[i]) < 0.00002) return;
      vu[i] = e;
      bouge = true;
    });
    fixe = bouge ? 0 : fixe + 1;
    return fixe < 6;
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
    mesurer();
    cadrer(dt);
    lampe.maj(dt, surClic);
    teintePiece.lerp(cibleTeinte, 1 - Math.exp(-dt / 0.24));
    if (!change()) return;
    refleter();
    renderer.render(scene, camera);
    surImage(chaine);
  };
  mesurer();
  camera.aspect = largeur / hauteur;
  await preparer(renderer, () => {
    scene.remove(plateau, facade);
    renderer.setRenderTarget(reflet);
    renderer.compile(scene, camera);
    renderer.setRenderTarget(null);
    scene.add(plateau, facade);
    renderer.compile(scene, camera);
  }, [...lampe.textures, ...cartes, GRAIN.value]);
  image(performance.now());

  return {
    lampe,
    progres: (p) => (progres = p),
    teindre(n) {
      lampe.teindre(n);
      cibleTeinte.set(...TEINTES[n].piece);
    },
    activer(oui) {
      if (oui && !actif) {
        actif = true;
        avant = 0;
        fixe = 0;
        programmer();
      } else if (!oui) actif = false;
    },
  };
}
