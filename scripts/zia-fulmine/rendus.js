import { THREE, Pizza, plateau } from "./pizza.js";
import { PLATS } from "./plats.js";
const c = document.createElement("canvas");
let p;
window.rendre = (o) => {
  p ??= plateau(c, { fov: 24, garder: true, dpr: 1, ombre: 0.3 });
  c.width = c.height = o.px;
  p.taille(o.px, o.px);
  p.cle.shadow.mapSize.set(2048, 2048);
  let g;
  if (o.plat) {
    g = PLATS[o.plat]();
    g.traverse((m) => m.isMesh && (m.castShadow = m.receiveShadow = true));
    const haut = o.haut || 0;
    p.cam.position.set(0, haut ? 1.9 : 3.7, haut ? 4.4 : 4.1);
    if (haut) p.cam.position.multiplyScalar(1.2);
    p.cam.lookAt(0, haut || 0.12, 0);
    if (haut) p.cle.position.set(-1.3, 5, 1.2);
  } else {
    g = new Pizza(p.rendu, { graine: o.graine, taille: 2048 });
    g.reglage({ uCreme: o.creme ? 1 : 0, ...(o.u || {}) });
    Object.entries(o.g).forEach(([id, d]) => g.mettre(id, d));
    g.poser();
    g.rotation.y = o.tour || 0;
    if (o.coupe) g.couper(o.coupe);
    const a = o.angle ?? 0.95;
    p.cam.position.set(0, Math.sin(a) * 5.75, Math.cos(a) * 5.75);
    p.cam.lookAt(0, 0.02, 0);
  }
  p.scene.add(g);
  p.dessiner();
  p.dessiner();
  const u = c.toDataURL("image/png");
  p.scene.remove(g);
  return u;
};
