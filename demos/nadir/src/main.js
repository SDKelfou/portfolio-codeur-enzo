import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import Lenis from "lenis";
import { U, clamp, ss, lerp } from "./util.js";
import { createPost } from "./post.js";
import { makeTerrain, makeSky, makeWater, makeTrees, makeFalls, makeCable } from "./above.js";
import { makeReef, makeFish, makeManta, makeWhale, makeGarden, makeJellies, makeParticles, makeBubbles, glassMat } from "./below.js";
import { COMMON } from "./glsl.js";
import { initUi } from "./ui.js";

const canvas = document.getElementById("gl");
const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
const Q = coarse
  ? { samples: 2, atm: 0.34, steps: 46, grid: 230, trees: 3200, reflect: false, dpr: 1.5, kelp: 70, fish: 260, corals: 420, jelly: 26, snow: 1800, bubbles: 160 }
  : { samples: 4, atm: 0.5, steps: 84, grid: 430, trees: 11000, reflect: true, dpr: 1.75, kelp: 170, fish: 760, corals: 1000, jelly: 54, snow: 5200, bubbles: 360 };

const KEYS = [
  [0.0, 344, 12, 1, 13, 0.42, 0.06, 40],
  [0.45, 334, 6, 2, 13, 0.4, 0.06, 41],
  [1.0, 296, -4, 5, 13, 0.3, 0.06, 43],
  [1.6, 232, -16, 9, 12.5, 0.32, 0.02, 46],
  [2.0, 198, -22, 13, 13.5, 0.3, 0.08, 52],
  [2.5, 128, -12, 10, 15, 0.32, 0.08, 55],
  [3.0, 46, 8, 7, 15, 0.3, 0.1, 54],
  [3.35, 9, 14, 4, 13, 0.24, 0.1, 50],
  [3.58, 0.7, 16, 1.6, 11.4, 0.2, 0.05, 48],
  [3.8, -1.7, 16, 0.2, 11, 0.21, 0.03, 48],
  [4.0, -8, 14, -7, 11.5, 0.26, 0.02, 50],
  [4.5, -25, 0, -4, 12.5, 0.32, 0.0, 53],
  [5.0, -46, -14, 1, 14, 0.3, 0.05, 53],
  [5.55, -78, -6, 3, 21, 0.18, 0.2, 54],
  [6.0, -102, 8, 2, 15, 0.22, 0.1, 50],
  [6.5, -146, 16, 1, 11, 0.3, 0.0, 46],
  [7.0, -186, 6, 0, 13, 0.3, 0.04, 50],
  [7.5, -224, -10, 3, 17, 0.32, 0.08, 53],
  [8.0, -254, -12, 9, 24, 0.24, 0.24, 54],
  [8.3, -274, -4, 10, 34, 0.26, 0.26, 48],
  [8.55, -289.95, 5, 8, 38, 0.28, 0.28, 44],
  [8.95, -289.95, 9, 7, 37, 0.28, 0.28, 44],
  [9.3, -289.95, -4, 8, 13, 0.34, 0.02, 40, -14.9, -8.75, 0.6],
  [9.8, -289.95, 20, 6, 11.5, 0.34, 0.02, 40, -14.9, -8.75, -0.4],
  [10.25, -289.95, 4, 8, 24, 0.42, 0.0, 42, 0, -9.0, 0],
  [10.75, -289.95, 20, 5, 20, 0.42, 0.0, 42, 0, -9.4, 0],
  [11.2, -289.95, 16, 7, 40, 0.3, 0.28, 44],
  [12, -289.95, 6, 6, 40, 0.3, 0.28, 44],
];

function spline(keys, c) {
  const n = keys.length;
  const d = [], m = [];
  keys = keys.map((k) => [...k, 0, 0, 0].slice(0, 11));
  for (let i = 0; i < n - 1; i++) d[i] = (keys[i + 1][c] - keys[i][c]) / (keys[i + 1][0] - keys[i][0]);
  m[0] = 0;
  m[n - 1] = 0;
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const a = keys[i][0] - keys[i - 1][0], b = keys[i + 1][0] - keys[i][0];
      m[i] = (3 * (a + b)) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i]);
    }
  }
  return (u) => {
    if (u <= keys[0][0]) return keys[0][c];
    if (u >= keys[n - 1][0]) return keys[n - 1][c];
    let i = 0;
    while (u > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], t = (u - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * keys[i][c] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * keys[i + 1][c] + (t3 - t2) * h * m[i + 1];
  };
}
const track = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((c) => spline(KEYS, c));

async function main() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;
  renderer.info.autoReset = false;

  const ui = initUi({ reduced });
  let done = 0;
  const total = 8;
  const tick = (v) => {
    ui.progress(++done / total);
    return v;
  };
  const A = "assets/";
  const bin = (f) => fetch(A + f).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(f)))).then(tick);
  const tex = (f) => new THREE.TextureLoader().loadAsync(A + f).then(tick);
  const glb = (f) => new GLTFLoader().loadAsync(A + f).then(tick);
  const [hBin, nBin, tN, tM, gCap, gLife, gSta, gTitle, tA, tB] = await Promise.all([
    bin("terrain.bin"), bin("noise.bin"), tex("terrain-n.webp"), tex("terrain-m.webp"), glb("capsule.glb"), glb("life.glb"), glb("station.glb"), glb("title.glb"), tex(Q.reflect ? "hotel-a.webp" : "hotel-a-m.webp"), tex("hotel-b.webp"),
  ]);
  for (const t of [tN, tM, tA, tB]) {
    t.flipY = false;
    t.anisotropy = 8;
    t.colorSpace = THREE.NoColorSpace;
    t.needsUpdate = true;
  }
  const noise = new THREE.Data3DTexture(new Uint8Array(nBin), 64, 64, 64);
  noise.format = THREE.RGFormat;
  noise.type = THREE.UnsignedByteType;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.magFilter = THREE.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.generateMipmaps = true;
  noise.unpackAlignment = 1;
  noise.needsUpdate = true;

  const sun = new THREE.Vector3(0.56, 0.27, -0.78).normalize();
  const shared = {
    uT: U(0), uSun: U(sun), uNoise: U(noise), uOver: U(1), uPx: U(0.001), uLight: U(1), uCaustic: U(0), uBio: U(0), uPulse: U(0),
    uLP: U(new THREE.Vector3()), uLD: U(new THREE.Vector3(0, 0, 1)), uLamp: U(0), uGlassTint: U(new THREE.Color(1, 1, 1)), uSunK: U(1),
  };
  const post = createPost(renderer, shared, Q);
  const soft = { uDepth: post.s.uDepth, uRes: { value: post.res }, uNF: U(new THREE.Vector2(0.3, 5000)) };

  const scene = new THREE.Scene();
  const clear = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.3, 5000);
  scene.matrixWorldAutoUpdate = true;

  const above = new THREE.Group(), reef = new THREE.Group(), abyss = new THREE.Group();
  const aboveC = new THREE.Group(), abyssC = new THREE.Group();
  scene.add(above, reef, abyss);
  clear.add(aboveC, abyssC);

  const { mesh: terrain, at } = makeTerrain(hBin, tN, tM, shared, Q);
  const sky = makeSky(shared);
  above.add(sky, terrain, makeTrees(at, shared, Q.trees));
  aboveC.add(makeFalls(at, shared, soft));

  const refl = { on: Q.reflect, texture: null, matrix: new THREE.Matrix4() };
  const rtRefl = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 });
  refl.texture = rtRefl.texture;
  const water = makeWater(shared, refl);
  scene.add(water);

  const cable = makeCable(shared);
  const top = 462;
  const vCable = cable(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), 0.04);
  scene.add(vCable);
  const wl = new THREE.Vector3(-350, Math.max(at(-350, -90) + 6, 430), -90), wr = new THREE.Vector3(380, Math.max(at(380, 20) + 6, 430), 20);
  above.add(cable(wl, new THREE.Vector3(0, top, 0), 0.09, 6, 24), cable(new THREE.Vector3(0, top, 0), wr, 0.09, 6, 24));

  const env = (fs, k = 1) => {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, side: THREE.BackSide, uniforms: shared,
      vertexShader: `out vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `${COMMON}in vec3 vD;out vec4 o;void main(){vec3 d=normalize(vD);vec3 c;${fs}o=vec4(c*${k.toFixed(2)},1.);}`,
    })));
    const p = new THREE.PMREMGenerator(renderer);
    const t = p.fromScene(s, 0.01).texture;
    p.dispose();
    return t;
  };
  const envOver = env(`c=d.y>0.?skyOver(d):mix(skyOver(vec3(d.x,.02,d.z)),vec3(.62,.60,.74),sat(-d.y*3.));c+=vec3(14.,9.,5.)*pow(sat(dot(d,uSun)),160.);`);
  const envUnder = env(`c=d.y>0.?skyUnder(d):mix(vec3(.20,.27,.33),vec3(.03,.07,.08),sat(-d.y*3.));c+=vec3(4.,2.6,1.5)*pow(sat(dot(d,uSun)),60.);`);
  const envSea = env(`c=mix(vec3(.01,.08,.13),vec3(.10,.55,.68),smoothstep(-.6,.9,d.y));c+=vec3(1.6,2.2,2.2)*smoothstep(.86,.98,d.y);`);

  const dir = new THREE.DirectionalLight(0xffffff, 3);
  dir.position.copy(sun).multiplyScalar(100);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x223344, 1);
  const cabin = new THREE.PointLight(0xffa860, 0, 9, 1.6);
  const spot = new THREE.SpotLight(0xd6ecff, 0, 95, 0.46, 0.75, 1.1);
  const homeA = new THREE.PointLight(0xffa55c, 0, 60, 1.5);
  const homeB = new THREE.PointLight(0x35c8ff, 0, 80, 1.4);
  homeA.position.set(0, -293, 9);
  homeB.position.set(0, -284, -20);
  scene.add(dir, hemi, homeA, homeB);

  const glasses = [];
  const adopt = (g, map) => {
    const out = new THREE.Group();
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material.name;
      o.geometry.applyMatrix4(o.matrixWorld);
      if (map.glass && (n === "glass" || n === "sglass")) {
        glasses.push([o.geometry, map.glass]);
        return;
      }
      const m = o.material;
      if (m.emissiveIntensity && m.emissive.getHex()) m.color.multiplyScalar(0.2);
      const k = new THREE.Mesh(o.geometry, m);
      map.each?.(k, n);
      out.add(k);
    });
    return out;
  };

  const capsule = new THREE.Group();
  const capMats = {};
  const capBody = adopt(gCap, {
    glass: "cap",
    each: (k, n) => {
      capMats[n] = k.material;
      if (n === "yellow") {
        k.material = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(1, 0.6, 0.0), emissive: new THREE.Color(1, 0.5, 0.0), roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.12 });
        capMats.yellow = k.material;
      }
    },
  });
  capsule.add(capBody);
  cabin.position.set(0, 0.35, 0.5);
  capsule.add(cabin);
  spot.position.set(0, 1.2, 1.2);
  spot.target.position.set(-9, -5.5, 6);
  capsule.add(spot, spot.target);
  scene.add(capsule);
  const capGlass = new THREE.Mesh(glasses.find((g) => g[1] === "cap")[0], glassMat(shared, soft, 1));
  clear.add(capGlass);

  const life = {};
  gLife.scene.updateMatrixWorld(true);
  gLife.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.applyMatrix4(o.matrixWorld);
    life[o.name] = o.geometry;
  });
  const fish = makeFish(life, shared, Q);
  const manta = makeManta(life, shared);
  const manta2 = makeManta(life, shared);
  const whale = makeWhale(life, shared);
  const calf = makeWhale(life, shared);
  calf.scale.setScalar(0.62);
  whale.scale.setScalar(1.55);
  reef.add(makeReef(life, shared, Q), fish, manta, manta2);
  scene.add(whale, calf);

  const garden = makeGarden(life, shared, Q);
  const station = adopt(gSta, {
    glass: "sta",
    each: (k, n) => {
      if (n === "window") k.material.emissiveIntensity = 3.2;
    },
  });
  const HOME = new THREE.Vector3(0, -300, 0);
  const baked = (map) => {
    const m = new THREE.MeshBasicMaterial(map ? { map } : { vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `outgoingLight*=outgoingLight*vec3(6.2,4.0,3.75);\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => (map ? "cuit" : "feuille");
    return m;
  };
  station.children.forEach((k) => {
    const n = k.material.name;
    if (n === "hotela" || n === "hotelb") k.material = baked(n === "hotela" ? tA : tB);
    if (n === "leaf") k.material = baked(null);
  });
  station.scale.setScalar(1.25);
  station.position.copy(HOME);
  abyss.add(garden, station);
  const staGlass = new THREE.Mesh(glasses.find((g) => g[1] === "sta")[0], glassMat(shared, soft, 0.6));
  staGlass.geometry.computeVertexNormals();
  staGlass.scale.copy(station.scale);
  staGlass.position.copy(HOME);
  abyssC.add(staGlass);
  const signMat = new THREE.MeshStandardMaterial({ color: 0x2a1c08, emissive: 0xffc46a, emissiveIntensity: 1.5, roughness: 0.5 });
  const sign = adopt(gTitle, { each: (k) => (k.material = signMat) });
  sign.scale.setScalar(0.92);
  sign.position.set(14.1, -300.8, 1.9);
  sign.rotation.y = -0.26;
  abyss.add(sign);
  const jellies = makeJellies(shared, soft, Q);
  abyssC.add(jellies);
  const dust = makeParticles(shared, soft, Q.snow);
  const bubbles = makeBubbles(shared, soft, Q.bubbles);
  clear.add(dust, bubbles);
  dust.renderOrder = 5;

  let W = 1, H = 1, scale = 1, aspect = 1;
  const resize = () => {
    W = innerWidth;
    H = canvas.clientHeight || innerHeight;
    aspect = W / H;
    const d = Math.min(devicePixelRatio || 1, Q.dpr) * scale;
    renderer.setPixelRatio(1);
    renderer.setSize(Math.round(W * d), Math.round(H * d), false);
    post.setSize(Math.round(W * d), Math.round(H * d));
    if (Q.reflect) rtRefl.setSize(Math.round(W * d * 0.5), Math.round(H * d * 0.5));
    ui.measure();
  };
  addEventListener("resize", resize);
  resize();

  const mirror = new THREE.PerspectiveCamera();
  const plane = new THREE.Plane(), clip = new THREE.Vector4(), qv = new THREE.Vector4();
  const drawReflection = () => {
    mirror.position.set(camera.position.x, -camera.position.y, camera.position.z);
    const d = camera.getWorldDirection(new THREE.Vector3());
    mirror.up.set(0, -1, 0);
    mirror.lookAt(mirror.position.x + d.x, mirror.position.y - d.y, mirror.position.z + d.z);
    mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrix.elements[9] *= -1;
    mirror.projectionMatrix.elements[8] *= -1;
    refl.matrix.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
    plane.set(new THREE.Vector3(0, 1, 0), 0.05).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const p = mirror.projectionMatrix;
    qv.x = (Math.sign(clip.x) + p.elements[8]) / p.elements[0];
    qv.y = (Math.sign(clip.y) + p.elements[9]) / p.elements[5];
    qv.z = -1;
    qv.w = (1 + p.elements[10]) / p.elements[14];
    clip.multiplyScalar(2 / clip.dot(qv));
    p.elements[2] = clip.x;
    p.elements[6] = clip.y;
    p.elements[10] = clip.z + 1;
    p.elements[14] = clip.w;
    mirror.projectionMatrixInverse.copy(p).invert();
    water.visible = false;
    renderer.setRenderTarget(rtRefl);
    renderer.clear();
    renderer.render(scene, mirror);
    water.visible = true;
  };

  const lenis = reduced ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: true });
  ui.bind(lenis);

  const ptr = { x: 0, y: 0, sx: 0, sy: 0, heat: 0, px: 0, py: 0 };
  addEventListener("pointermove", (e) => {
    ptr.x = (e.clientX / innerWidth) * 2 - 1;
    ptr.y = 1 - (e.clientY / innerHeight) * 2;
  }, { passive: true });

  const v = new THREE.Vector3(), f = new THREE.Vector3(), rt = new THREE.Vector3();
  const waterC = new THREE.Color();
  let u = ui.u(), swing = 0, swingV = 0, lastY = track[0](u), t = 0, last = performance.now(), avg = 16, settle = 0;
  let regime = "";

  const frame = (now) => {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const raw = now - last;
    last = now;
    const dt = Math.min(raw, 50) / 1000;
    lenis?.raf(now);
    t += dt * (reduced ? 0.35 : 1);
    shared.uT.value = t;
    u = ui.u();
    const y = track[0](u);
    const port = clamp((1.15 - aspect) / 0.65);
    const az = THREE.MathUtils.degToRad(track[1](u)), el = THREE.MathUtils.degToRad(track[2](u));
    const landed = ss(8.3, 8.55, u);
    const visit = ss(8.98, 9.25, u) * (1 - ss(10.8, 11.1, u));
    const r = track[3](u) * lerp(1, lerp(1.32, lerp(1.55, 1.3, visit), landed), port);
    ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 2.5);
    ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 2.5);
    const pk = reduced ? 0 : 1;
    const a2 = az + ptr.sx * 0.07 * pk + Math.sin(t * 0.17) * 0.018 * pk, e2 = el - ptr.sy * 0.035 * pk;

    const vel = (y - lastY) / Math.max(dt, 0.004);
    lastY = y;
    swingV += (-swing * 7 - swingV * 1.7 + clamp(vel * 0.012, -0.5, 0.5)) * dt;
    swing += swingV * dt;
    const free = 1 - landed;
    const bob = y < -2 ? 1 : 0.35;
    capsule.position.set(0, y, 0);
    capsule.rotation.set((swing * 0.35 + Math.sin(t * 0.7) * 0.012 * bob) * free, Math.sin(t * 0.21) * 0.16 * free + az * 0.45, (swing * 0.5 + Math.sin(t * 0.53 + 1) * 0.016 * bob) * free);
    capsule.updateMatrixWorld(true);
    capGlass.matrixAutoUpdate = false;
    capGlass.matrix.copy(capsule.matrixWorld);
    capGlass.matrixWorldNeedsUpdate = true;
    v.set(0, 2.7, 0).applyMatrix4(capsule.matrixWorld);
    vCable.position.copy(v);
    vCable.scale.set(1, y > -3 ? top - v.y : 420, 1);

    camera.fov = track[6](u) * lerp(1, 1.12, port);
    camera.aspect = aspect;
    const tx = track[7](u), ty = y + 0.25 + track[8](u), tz = track[9](u);
    camera.position.set(tx + Math.sin(a2) * Math.cos(e2) * r, ty + Math.sin(e2) * r, tz + Math.cos(a2) * Math.cos(e2) * r);
    camera.lookAt(tx, ty, tz);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const sx = lerp(track[4](u), 0, port), sy = lerp(track[5](u), lerp(0.36, 0.42, landed) + visit * 0.12 + ss(11, 11.4, u) * 0.24, port);
    camera.projectionMatrix.elements[8] = -sx;
    camera.projectionMatrix.elements[9] = -sy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const cy = camera.position.y;
    shared.uPx.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / post.res.y;

    const over = cy > 236;
    const white = ss(268, 239, cy) * ss(196, 228, cy);
    const sea = cy < 0.6;
    shared.uOver.value = over ? 1 : 0;
    post.s.uOver.value = over ? 1 : 0;
    post.s.uWhite.value = white;
    post.s.uMode.value = over ? 0 : sea ? 1 : 2;
    above.visible = cy > -4;
    aboveC.visible = cy < 226 && cy > 0.2;
    water.visible = cy < 236 && cy > -62;
    reef.visible = cy < 5 && y > -112;
    abyss.visible = cy < -168;
    abyssC.visible = cy < -140;
    const deep = clamp(-y / 170);
    const next = over ? "over" : sea ? "sea" : "under";
    if (next !== regime) {
      regime = next;
      scene.environment = next === "over" ? envOver : next === "under" ? envUnder : envSea;
    }
    const lit = Math.exp(Math.min(y, 0) * 0.021);
    if (over) {
      dir.color.setRGB(1, 0.62, 0.36);
      dir.intensity = 7;
      dir.position.copy(sun).multiplyScalar(100);
      hemi.color.setRGB(0.55, 0.66, 1);
      hemi.groundColor.setRGB(0.55, 0.5, 0.85);
      hemi.intensity = 0.9;
      scene.environmentIntensity = 0.85;
    } else if (!sea) {
      dir.color.setRGB(1, 0.76, 0.52);
      dir.intensity = 2.2 * (1 - white * 0.7);
      hemi.color.setRGB(0.72, 0.84, 1);
      hemi.groundColor.setRGB(0.12, 0.18, 0.2);
      hemi.intensity = 1.1 + white * 2.4;
      scene.environmentIntensity = 0.95;
    } else {
      waterC.setRGB(lerp(0.86, 0.10, deep), lerp(0.97, 0.45, deep), 1);
      dir.color.copy(waterC);
      dir.position.set(25, 100, -20);
      dir.intensity = 3.2 * lit;
      hemi.color.copy(waterC);
      hemi.groundColor.setRGB(0.01, 0.07, 0.12);
      hemi.intensity = 1.5 * lit + 0.02;
      scene.environmentIntensity = 0.75 * lit + 0.012;
    }
    shared.uCaustic.value = sea ? 2.1 * ss(-70, -8, y) + 0.0 : 0;
    shared.uLight.value = over ? 1 : lit * 0.6 + 0.05;
    const lamp = ss(-97, -112, y) * (1 - ss(6.42, 6.5, u)) + ss(7.86, 8.1, u) * 0.4;
    const bio = ss(6.46, 6.95, u);
    shared.uBio.value = bio;
    shared.uPulse.value = (t * 11) % 95;
    shared.uLamp.value = lamp;
    shared.uSunK.value = over ? 1 : sea ? 0 : 0.35;
    shared.uGlassTint.value.setRGB(over ? 0.8 : sea ? 0.12 * lit + 0.004 : 0.4, over ? 0.78 : sea ? 0.7 * lit + 0.02 : 0.5, over ? 0.95 : sea ? 0.85 * lit + 0.04 : 0.6);
    spot.intensity = lamp * 420;
    cabin.intensity = lerp(3, 7, deep);
    capMats.lamp.emissiveIntensity = 0.35 + lamp * 4.5;
    capMats.warm.emissiveIntensity = lerp(2.2, 3.4, deep);
    f.set(-9, -6.7, 4.8).normalize().transformDirection(capsule.matrixWorld);
    v.set(0, 1.35, 1).applyMatrix4(capsule.matrixWorld);
    shared.uLP.value.copy(v);
    shared.uLD.value.copy(f);
    post.s.uLampP.value.copy(v);
    post.s.uLampD.value.copy(f);
    post.s.uBeam.value = lamp * 0.75;
    post.s.uShaft.value = sea ? ss(-105, -45, y) * 1.0 : 0;
    const near = ss(-228, -286, y);
    post.s.uGlow.value = near;
    homeA.intensity = near * 380;
    homeB.intensity = near * 260;
    capMats.yellow.emissiveIntensity = sea ? 0.075 + 0.06 * lit : over ? 0.05 : 0.04;

    const wu = clamp((u - 4.92) / 1.12);
    whale.visible = calf.visible = u > 4.85 && u < 6.15;
    if (whale.visible) {
      const k = wu + Math.sin(t * 0.08) * 0.012;
      const dirw = lerp(1.38, 1.72, k);
      whale.position.set(lerp(-84, 84, k), lerp(-70, -95, k) + Math.sin(t * 0.3) * 0.8, -15 + 4 * Math.cos(k * 5));
      whale.rotation.set(0.2 - 0.12 * k, dirw, 0.16 * Math.sin(k * 3.1) + 0.05, "YXZ");
      calf.position.copy(whale.position).add(v.set(-16 + 3 * Math.sin(t * 0.13), 9.5 + Math.sin(t * 0.21) * 1.2, -7));
      calf.rotation.set(whale.rotation.x + 0.05, dirw + 0.05, 0.1, "YXZ");
    }
    if (reef.visible) {
      fish.userData.tick(t);
      const mt = t * 0.09 + u * 1.5;
      for (const [m, o, R, yy, s] of [[manta, 0, 17, -33, 1.7], [manta2, 2.4, 22, -45, 1.25]]) {
        const q = mt + o;
        m.position.set(Math.sin(q) * R, yy + Math.sin(q * 1.7) * 4, -11 + Math.cos(q) * R * 0.5);
        m.rotation.set(0.1 * Math.cos(q * 1.7), Math.atan2(Math.cos(q) * R, -Math.sin(q) * R * 0.5), -0.38, "YXZ");
        m.scale.setScalar(s);
      }
    }
    const du = dust.userData.u;
    du.uKind.value = sea ? 1 : 0;
    du.uAlpha.value = sea ? 1 : over ? 0.55 : 0;
    dust.visible = sea || over;
    const mv = Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py) / Math.max(dt, 0.004);
    ptr.px = ptr.x;
    ptr.py = ptr.y;
    ptr.heat = clamp(ptr.heat + mv * 0.02 - dt * 0.7);
    du.uPtr.value.set(ptr.x, ptr.y, 0);
    du.uHeat.value = ptr.heat;
    du.uBioP.value = bio;
    du.uAsp.value = aspect;
    bubbles.userData.u.uP.value.set(0, y, 0);
    bubbles.userData.u.uAmt.value = Math.max(ss(1, -1.5, y) * ss(-26, -9, y), 0.06 * ss(1, -1.5, y));
    bubbles.visible = y < 1 && cy > -300;
    water.material.uniforms.uFoam.value = ss(2.7, 0.6, y) * ss(-9, -2, y) * 0.8;
    sign.visible = !(port > 0.5 && u > 8.98);
    post.final.uShade.value = 0.86 * (1 - ss(1.9, 2.4, u)) + 0.35 * ss(1.9, 2.4, u) * (1 - ss(3.4, 3.7, u)) + 0.8 * port * ss(8.98, 9.3, u) + 0.72 * (1 - port) * ss(10, 10.3, u) * (1 - ss(10.9, 11.1, u));
    post.final.uExp.value = over ? 0.86 : sea ? lerp(1.12, 1.22, deep) : 1.05;
    post.final.uAmt.value = over ? 0.22 : sea ? lerp(0.16, 0.3, deep) : 0.14;

    renderer.info.reset();
    scene.updateMatrixWorld();
    if (Q.reflect && cy > 0.2 && cy < 226) drawReflection();
    post.render(scene, clear, camera);
    ui.frame(u, y);

    if (settle < 90) settle++;
    else if (raw < 120) {
      avg += (raw - avg) * 0.03;
      if (avg > 23 && scale > 0.5) {
        scale = Math.max(0.5, scale * 0.84);
        avg = 16;
        settle = 0;
        resize();
      }
    }
  };

  [reef, abyss, abyssC, aboveC, whale].forEach((o) => (o.visible = true));
  camera.position.set(0, -200, 40);
  camera.lookAt(0, -200, 0);
  scene.environment = envSea;
  await renderer.compileAsync(scene, camera);
  await renderer.compileAsync(clear, camera);
  requestAnimationFrame((n) => {
    last = n;
    frame(n);
    root.classList.add("ready");
    ui.ready();
  });
}

main().catch((e) => {
  console.error(e);
  root.classList.add("ready", "flat");
  document.querySelectorAll(".say").forEach((s) => s.classList.add("on"));
});
