import { THREE, bruit, hasard, deformer, peindre, GARNITURES } from "./pizza.js";
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.5, ...o });
const doux = (p) => new THREE.CatmullRomCurve3(p.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal").getPoints(120).map((v) => [Math.max(0, v.x), v.y]);
const tour = (pts, mat, seg = 72) => new THREE.Mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), seg), mat);
const assiette = (r = 1, c = "#f6f8ff") => {
  const g = new THREE.Group();
  g.add(tour([[0, 0.03], [r * 0.62, 0.03], [r * 0.7, 0.05], [r * 0.98, 0.13], [r, 0.145], [r, 0.12], [r * 0.7, 0.01], [0, 0]], std({ color: c, roughness: 0.18, side: THREE.DoubleSide })));
  g.add(new THREE.Mesh(new THREE.TorusGeometry(r * 0.945, 0.012, 8, 90).rotateX(Math.PI / 2).translate(0, 0.128, 0), std({ color: "#1b44d8", roughness: 0.25 })));
  return g;
};
const semer = (g, id, liste, y) => {
  const h = hasard(id.length * 9 + liste.length);
  liste.forEach(([x, z, e = 1, dy = 0]) => {
    const s = new THREE.Group();
    const o = GARNITURES[id].f(h);
    s.add(o); s.position.set(x, y + dy, z); s.rotation.y = h() * 6; s.scale.setScalar(e); g.add(s);
  });
};
const cercle = (n, r, e = 1, dy = 0, d = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.283 + d) * r, Math.sin((i / n) * 6.283 + d) * r, e, dy]);
const boule = (r, force, freq, mat, gr = 1) => new THREE.Mesh(deformer(new THREE.SphereGeometry(r, 80, 60), (v) => v.multiplyScalar(1 + force * (bruit((v.x / r) * freq + gr, (v.y / r) * freq, (v.z / r) * freq) - 0.5))), mat);

export const PLATS = {
  burrata: () => {
    const g = assiette();
    const b = boule(0.36, 0.07, 1.8, std({ color: "#fffaf1", roughness: 0.22 }));
    b.scale.y = 0.72; b.position.y = 0.27; g.add(b);
    const n = boule(0.09, 0.4, 3, std({ color: "#fffaf1", roughness: 0.25 }), 5); n.position.y = 0.53; g.add(n);
    semer(g, "tomate", cercle(9, 0.52, 1.35), 0.05);
    semer(g, "basilic", [[0.1, 0.06, 1.1, 0.5], [-0.12, 0.05, 0.9, 0.5], [0.5, 0.25, 1, 0.15], [-0.45, -0.3, 1, 0.15], [-0.2, 0.55, 0.9, 0.13]], 0.05);
    const huile = new THREE.Mesh(new THREE.CircleGeometry(0.66, 60).rotateX(-Math.PI / 2).translate(0, 0.036, 0), new THREE.MeshPhysicalMaterial({ color: "#b9b01c", roughness: 0.05, transparent: true, opacity: 0.5 })); g.add(huile);
    return g;
  },
  focaccia: () => {
    const g = new THREE.Group();
    const trous = Array.from({ length: 22 }, (_, i) => { const h = hasard(i * 7 + 3); return [(h() - 0.5) * 1.6, (h() - 0.5) * 1.05, 0.07 + h() * 0.05]; });
    const t = peindre(1024, (c, n) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const k = 0.6 * bruit(x / 14, y / 14) + 0.4 * bruit(x / 4, y / 4, 2); c.fillStyle = `rgb(${232 - k * 85},${170 - k * 95},${88 - k * 62})`; c.fillRect(x * 8, y * 8, 9, 9); } });
    const m = new THREE.Mesh(deformer(new THREE.BoxGeometry(1.9, 0.26, 1.3, 90, 8, 64), (v) => {
      const ex = Math.abs(v.x) / 0.95, ez = Math.abs(v.z) / 0.65, b = Math.max(0, 1 - ex ** 7) * Math.max(0, 1 - ez ** 7);
      v.x *= 1 - 0.06 * ez ** 6; v.z *= 1 - 0.09 * ex ** 6;
      if (v.y > 0) { v.y *= 0.45 + 0.75 * b ** 0.4 + 0.25 * bruit(v.x * 4, v.z * 4); trous.forEach(([x, z, r]) => { const d = Math.hypot(v.x - x, v.z - z); v.y -= 0.1 * Math.exp(-((d / r) ** 2)) * b; }); }
      v.y += 0.13;
    }), std({ map: t, roughness: 0.42 }));
    g.add(m);
    semer(g, "tomate", trous.filter((_, i) => i % 3 === 0).map(([x, z]) => [x, z, 0.95]), 0.17);
    semer(g, "olive", trous.filter((_, i) => i % 3 === 1).map(([x, z]) => [x, z, 1.1]), 0.2);
    const h = hasard(4), vert = std({ color: "#3b5d2a", roughness: 0.6 }), ai = new THREE.CapsuleGeometry(0.006, 0.06, 3, 6).rotateZ(1.57);
    for (let i = 0; i < 90; i++) { const a = new THREE.Mesh(ai, vert); a.position.set((h() - 0.5) * 1.6, 0.285, (h() - 0.5) * 1.0); a.rotation.y = h() * 6; g.add(a); }
    const sel = std({ color: "#fff", roughness: 0.2 }), cu = new THREE.BoxGeometry(0.017, 0.013, 0.017);
    for (let i = 0; i < 80; i++) { const a = new THREE.Mesh(cu, sel); a.position.set((h() - 0.5) * 1.6, 0.29, (h() - 0.5) * 1.05); a.rotation.set(h() * 3, h() * 3, 0); g.add(a); }
    return g;
  },
  arancini: () => {
    const g = assiette();
    const sauce = new THREE.Mesh(deformer(new THREE.CircleGeometry(0.6, 80, 0).rotateX(-Math.PI / 2), (v) => { const a = Math.atan2(v.z, v.x); const k = 0.85 + 0.35 * bruit(Math.cos(a) * 2 + 2, Math.sin(a) * 2); v.x *= k; v.z *= k; v.y = 0.04; }), std({ color: "#c4240c", roughness: 0.2 })); g.add(sauce);
    const t = peindre(256, (c, n) => { const h = hasard(8); c.fillStyle = "#c07a26"; c.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { c.fillStyle = ["#e0a04a", "#8d4f14", "#d08a34", "#f0bd6c"][(h() * 4) | 0]; c.fillRect(h() * n, h() * n, 2 + h() * 4, 2 + h() * 4); } });
    [[-0.27, 0.13], [0.29, 0.16], [0.01, -0.3]].forEach(([x, z], i) => {
      const b = new THREE.Mesh(deformer(new THREE.SphereGeometry(0.27, 130, 90), (v) => { const k = 1 + 0.075 * (bruit(v.x * 34 + i, v.y * 34, v.z * 34) - 0.5) * 2; v.multiplyScalar(k); v.y *= 1.08; }), std({ map: t, roughness: 0.75 }));
      b.position.set(x, 0.3, z); b.rotation.y = i; g.add(b);
    });
    semer(g, "parmesan", [[0, 0.02, 1, 0.42], [0.35, -0.3, 1], [-0.45, -0.2, 0.9], [0.1, 0.5, 0.9]], 0.05);
    semer(g, "basilic", [[0.03, 0.05, 1.1, 0.46], [0.5, 0.35, 0.9]], 0.06);
    return g;
  },
  tiramisu: () => {
    const g = assiette();
    const couche = (y, e, c, r, f = 0.02) => { const m = new THREE.Mesh(deformer(new THREE.BoxGeometry(0.92, e, 0.66, 50, 6, 40), (v) => { const k = bruit(v.x * 7 + y * 40, v.y * 9, v.z * 7) - 0.5; v.x += Math.sign(v.x) * k * f; v.z += Math.sign(v.z) * k * f; }), std({ color: c, roughness: r })); m.position.y = y; g.add(m); };
    couche(0.11, 0.13, "#8a5a2e", 0.85, 0.03); couche(0.23, 0.13, "#fff3dc", 0.35, 0.06); couche(0.35, 0.12, "#7c4e26", 0.85, 0.03); couche(0.48, 0.15, "#fff3dc", 0.35, 0.06);
    const cacao = new THREE.Mesh(deformer(new THREE.PlaneGeometry(0.95, 0.69, 110, 80).rotateX(-Math.PI / 2), (v) => { v.y = 0.558 + 0.016 * bruit(v.x * 60, v.z * 60) + 0.012 * bruit(v.x * 6, v.z * 6); }), std({ color: "#4a2410", roughness: 1 })); g.add(cacao);
    const h = hasard(3), gr = new THREE.SphereGeometry(0.008, 6, 5), mt = std({ color: "#4a2410", roughness: 1 });
    for (let i = 0; i < 260; i++) { const a = h() * 6.283, r = 0.5 + h() * 0.18; const m = new THREE.Mesh(gr, mt); m.position.set(Math.cos(a) * r, 0.036, Math.sin(a) * r * 0.9); g.add(m); }
    return g;
  },
  pannacotta: () => {
    const g = assiette();
    g.add(tour([[0.4, 0.03], [0.405, 0.06], [0.33, 0.42], [0.31, 0.47], [0.27, 0.5], [0, 0.5]], std({ color: "#fff3e0", roughness: 0.2, side: THREE.DoubleSide })));
    const rouge = new THREE.MeshPhysicalMaterial({ color: "#b30b22", roughness: 0.07, clearcoat: 1 });
    g.add(new THREE.Mesh(deformer(new THREE.SphereGeometry(0.31, 90, 40, 0, 6.2832, 0, 1.57), (v) => { const a = Math.atan2(v.z, v.x), r = Math.hypot(v.x, v.z); v.y = 0.515 - 0.02 * (r / 0.31) ** 3; if (r > 0.27) { const c = Math.max(0, bruit(Math.cos(a) * 3.1 + 4, Math.sin(a) * 3.1) - 0.35) * 0.5 * ((r - 0.27) / 0.04); v.y -= c + 0.01; const k = 1.04 + c * 0.3; v.x *= k; v.z *= k; } }), rouge));
    g.add(new THREE.Mesh(deformer(new THREE.CircleGeometry(0.58, 90).rotateX(-Math.PI / 2), (v) => { const a = Math.atan2(v.z, v.x), k = 0.8 + 0.4 * bruit(Math.cos(a) * 2 + 6, Math.sin(a) * 2); v.x *= k; v.z *= k; v.y = 0.038; }), rouge));
    const grain = new THREE.SphereGeometry(0.028, 12, 10), fr = std({ color: "#d9173a", roughness: 0.25 });
    [[0.02, 0], [-0.13, 0.08], [0.13, 0.1], [0.45, 0.24, 1], [-0.42, 0.3, 1]].forEach(([x, z, bas]) => { for (let i = 0; i < 34; i++) { const y = 1 - (i / 33) * 1.7, r = Math.sqrt(1 - Math.min(1, y * y)), a = i * 2.4; const m = new THREE.Mesh(grain, fr); m.position.set(x + Math.cos(a) * r * 0.066, (bas ? 0.1 : 0.58) + y * 0.07, z + Math.sin(a) * r * 0.066); g.add(m); } });
    semer(g, "basilic", [[0.03, -0.08, 0.7, 0.6]], 0);
    return g;
  },
  glace: () => {
    const g = new THREE.Group();
    g.add(tour([[0, 0.02], [0.24, 0.02], [0.26, 0.05], [0.09, 0.1], [0.08, 0.2], [0.42, 0.4], [0.5, 0.62], [0.48, 0.62], [0.4, 0.42], [0, 0.26]], std({ color: "#f6f8ff", roughness: 0.18, side: THREE.DoubleSide })));
    [["#f7ecd2", -0.19, 0.12, 1], ["#a7bd5c", 0.21, 0.1, 5], ["#d22b46", 0, -0.2, 9]].forEach(([c, x, z, s]) => {
      const b = new THREE.Mesh(deformer(new THREE.SphereGeometry(0.265, 110, 80), (v) => { const k = 1 + 0.05 * (bruit(v.x * 26 + s, v.y * 60, v.z * 26) - 0.5) + 0.12 * (bruit(v.x * 6 + s, v.y * 6, v.z * 6) - 0.5); v.multiplyScalar(k); if (v.y < -0.08) { const e = 1 + (-0.08 - v.y) * 0.9; v.x *= e; v.z *= e; } }), std({ color: c, roughness: 0.42 })); b.position.set(x, 0.7, z); g.add(b);
    });
    return g;
  },
  spritz: () => {
    const g = new THREE.Group();
    const pr = [[0, 0.02], [0.3, 0.02], [0.31, 0.035], [0.05, 0.07], [0.028, 0.12], [0.028, 0.62], [0.1, 0.7], [0.3, 0.86], [0.38, 1.1], [0.36, 1.4], [0.31, 1.58], [0.295, 1.58], [0.345, 1.38], [0.362, 1.1], [0.285, 0.88], [0.08, 0.73], [0, 0.71]];
    g.add(tour(doux(pr), new THREE.MeshPhysicalMaterial({ color: "#eaf1ff", roughness: 0.03, transparent: true, opacity: 0.3, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })));
    g.add(tour([[0, 0.722], ...doux([[0.08, 0.735], [0.283, 0.885], [0.355, 1.1], [0.345, 1.36]]), [0, 1.36]], new THREE.MeshPhysicalMaterial({ color: "#ff5a0a", roughness: 0.05, transparent: true, opacity: 0.86, emissive: "#ff4a00", emissiveIntensity: 0.28 })));
    [[-0.12, 1.32, 0.08, 0.4], [0.13, 1.35, -0.06, 0.9], [0.02, 1.37, 0.17, 1.6]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.19, 0.19, 4, 4, 4), new THREE.MeshPhysicalMaterial({ color: "#ffd9b8", roughness: 0.08, transparent: true, opacity: 0.62 })); m.position.set(x, y, z); m.rotation.set(r, r * 2, 0.3); g.add(m); });
    const t = peindre(256, (c, n) => { c.fillStyle = "#ff8a00"; c.fillRect(0, 0, n, n); c.fillStyle = "#fff0cc"; c.beginPath(); c.arc(n / 2, n / 2, n * 0.45, 0, 7); c.fill(); for (let i = 0; i < 10; i++) { c.save(); c.translate(n / 2, n / 2); c.rotate(i * 0.6283); c.fillStyle = "#ff9d1c"; c.beginPath(); c.moveTo(n * 0.04, 0); c.lineTo(n * 0.38, -n * 0.1); c.quadraticCurveTo(n * 0.44, 0, n * 0.38, n * 0.1); c.fill(); c.restore(); } });
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 50), [std({ color: "#ff8a00" }), std({ map: t, roughness: 0.3 }), std({ map: t, roughness: 0.3 })]); o.position.set(0.24, 1.52, 0.1); o.rotation.set(1.35, 0.25, 0.5); g.add(o);
    return g;
  },
  limonade: () => {
    const g = new THREE.Group();
    const pr = [[0, 0.02], [0.24, 0.02], [0.27, 0.05], [0.27, 0.95], [0.24, 1.1], [0.11, 1.34], [0.095, 1.62], [0.12, 1.64], [0.12, 1.7], [0.08, 1.7]];
    g.add(tour(pr, new THREE.MeshPhysicalMaterial({ color: "#eaf6c8", roughness: 0.05, transparent: true, opacity: 0.42, clearcoat: 1, side: THREE.DoubleSide })));
    g.add(tour([[0, 0.05], [0.25, 0.06], [0.25, 0.95], [0.22, 1.09], [0.1, 1.32], [0, 1.32]], new THREE.MeshPhysicalMaterial({ color: "#fff3a0", roughness: 0.1, transparent: true, opacity: 0.78, emissive: "#ffe768", emissiveIntensity: 0.15 })));
    const t = peindre(1024, (c, n) => { c.fillStyle = "#1b44d8"; c.fillRect(0, 0, n, n); c.fillStyle = "#fff"; for (let k = 0; k < 3; k++) { c.save(); c.translate(n * ((k + 0.5) / 3), n * 0.5); c.scale(0.21, 0.8); c.font = "italic 900 250px Shrikhand, Georgia"; c.textAlign = "center"; c.fillText("Limone", 0, 60); c.restore(); } c.fillStyle = "#ffd21f"; c.fillRect(0, 0, n, 60); c.fillRect(0, n - 60, n, 60); });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.274, 0.274, 0.5, 72, 1, true).rotateY(-1.047).translate(0, 0.52, 0), std({ map: t, roughness: 0.5 })));
    g.add(tour([[0, 1.77], [0.1, 1.77], [0.125, 1.74], [0.135, 1.66], [0, 1.66]], std({ color: "#ffd21f", roughness: 0.3, metalness: 0.3 })));
    return g;
  },
  cafe: () => {
    const g = new THREE.Group();
    const bl = std({ color: "#f6f8ff", roughness: 0.15, side: THREE.DoubleSide });
    g.add(tour([[0, 0.03], [0.36, 0.03], [0.62, 0.1], [0.62, 0.075], [0.36, 0], [0, 0]], bl));
    g.add(tour([[0, 0.05], [0.18, 0.05], [0.24, 0.1], [0.34, 0.34], [0.37, 0.52], [0.345, 0.52], [0.31, 0.34], [0.2, 0.12], [0, 0.1]], bl));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.032, 14, 40).translate(0.42, 0.32, 0), bl));
    const t = peindre(256, (c, n) => { const r = c.createRadialGradient(n / 2, n / 2, 10, n / 2, n / 2, n / 2); r.addColorStop(0, "#c98a45"); r.addColorStop(0.7, "#b06f2c"); r.addColorStop(0.92, "#5d2f10"); r.addColorStop(1, "#2a1206"); c.fillStyle = r; c.fillRect(0, 0, n, n); c.strokeStyle = "rgba(240,196,130,.5)"; for (let i = 0; i < 12; i++) { c.lineWidth = 2 + (i % 3) * 3; c.beginPath(); c.arc(n / 2 + i * 3, n / 2 - i * 2, 14 + i * 8, i, i + 2.4); c.stroke(); } });
    g.add(new THREE.Mesh(new THREE.CircleGeometry(0.335, 60).rotateX(-Math.PI / 2).translate(0, 0.45, 0), std({ map: t, roughness: 0.25 })));
    return g;
  },
};
