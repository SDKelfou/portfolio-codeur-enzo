import * as THREE from "three";
import { COMMON, SOFT } from "./glsl.js";
import { U, rng, patch, lerp } from "./util.js";

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);

function instanced(geo, mat, list) {
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach(([p, e, s], i) => {
    M.compose(P.set(...p), Q.setFromEuler(E.set(...e)), Array.isArray(s) ? S.set(...s) : S.setScalar(s));
    m.setMatrixAt(i, M);
  });
  m.frustumCulled = false;
  return m;
}

export function rockMat(shared) {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }), shared, {
    head: "uniform float uBio;uniform float uPulse;",
    frag: `
      float r1=texture(uNoise,vW*.055).r,r2=texture(uNoise,vW*.21).g,r3=texture(uNoise,vW*.71).r;
      outgoingLight*=.45+.75*r2+.45*r3;
      float al=smoothstep(.45,.7,r1+wn.y*.18)*smoothstep(-90.,-20.,vW.y);
      outgoingLight*=mix(vec3(1.),vec3(1.05,1.2,.62),al);
      if(uBio>.001){
        float d=length(vW.xz);
        float v=smoothstep(.60,.72,r2*.55+r3*.45)*smoothstep(.42,.62,r1);
        float wv=.35+1.5*exp(-pow((d-uPulse)*.11,2.));
        outgoingLight+=mix(vec3(.0,.55,.62),vec3(.25,.12,.85),smoothstep(.4,.7,texture(uNoise,vW*.02).g))*v*wv*uBio*.55;
      }`,
  });
}

export function makeReef(life, shared, q) {
  const g = new THREE.Group();
  const r = rng(21);
  const mat = rockMat(shared);
  const a = [], b = [];
  const wall = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const t = r();
    const ang = side * lerp(0.42, 1.75, Math.pow(t, 0.8));
    const d = lerp(21, 44, r()) + (1 - t) * 14;
    const y = lerp(-64, -19, r());
    const x = Math.sin(ang) * d, z = -Math.cos(ang) * d;
    const s = lerp(0.8, 1.75, r());
    wall.push([x, y, z, s]);
    (i % 3 ? a : b).push([[x, y, z], [r() * 0.5 - 0.25, r() * 6.28, r() * 0.5 - 0.25], [s, s * lerp(0.9, 1.4, r()), s]]);
  }
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1, an = side * lerp(0.5, 1.6, (i >> 1) / 5), d = 40 + r() * 8;
    a.push([[Math.sin(an) * d, -112, -Math.cos(an) * d], [0, r() * 6, 0], [2.3, 10.5, 2.3]]);
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 19 + r() * 8;
    a.push([[x, -138 - r() * 14, -78 - r() * 16], [0, r() * 6, 0], [2.4, 9.5, 2.4]]);
  }
  g.add(instanced(life.rock1, mat, a), instanced(life.rock2, mat, b));

  const seg = 30;
  const pos = [], uv = [], ix = [];
  const quad = (v, t) => {
    const o = pos.length / 3;
    v.forEach((p) => pos.push(...p));
    t.forEach((p) => uv.push(...p));
    for (let i = 0; i < v.length / 2 - 1; i++) ix.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 2, o + i * 2 + 2, o + i * 2 + 1, o + i * 2 + 3);
  };
  const sv = [], st = [];
  for (let i = 0; i <= seg; i++) {
    sv.push([-0.045, i / seg, 0], [0.045, i / seg, 0]);
    st.push([0, i / seg], [0, i / seg]);
  }
  quad(sv, st);
  for (let i = 0; i < 40; i++) {
    const h = 0.06 + (i / 40) * 0.94, an = i * 2.4, L = 1.25 * (1 - 0.35 * h) * (0.75 + 0.5 * r()), w = 0.2;
    const c = Math.cos(an), s = Math.sin(an);
    const v = [], t = [];
    for (let k = 0; k <= 4; k++) {
      const f = k / 4, ww = w * Math.sin(Math.PI * Math.min(1, f * 0.93 + 0.05)), dr = f * L;
      const up = (0.55 * f - 0.75 * f * f) * 0.05;
      v.push([c * dr - s * ww, h + up, s * dr + c * ww], [c * dr + s * ww, h + up - 0.004, s * dr - c * ww]);
      t.push([f, h], [f, h]);
    }
    quad(v, t);
  }
  const kg = new THREE.BufferGeometry();
  kg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  kg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  kg.setIndex(ix);
  kg.computeVertexNormals();
  const km = patch(new THREE.MeshStandardMaterial({ color: 0x4d5a16, roughness: 0.55, side: THREE.DoubleSide }), shared, {
    vert: `
      float ky=position.y;
      vec3 kb=instanceMatrix[3].xyz;
      float kh=length(instanceMatrix[1].xyz);
      vec2 kd=vec2(sin(uT*.55+kb.x*.12+ky*2.6),cos(uT*.43+kb.z*.12+ky*2.1))*ky*ky*min(kh*.13,4.5);
      kd+=vec2(sin(uT*1.1+vId*9.+ky*8.),cos(uT*.9+vId*7.+ky*7.))*.28*ky;
      transformed.xz*=smoothstep(0.,.42,ky)*step(40.,kh)+step(kh,40.);
      transformed.xz+=kd;
      transformed.y-=dot(kd,kd)*.012/kh;
      transformed.y+=sin(uT*1.3+position.x*3.+vId*20.)*.012*length(position.xz);`,
    frag: `
      float back=pow(sat(dot(normalize(vW-cameraPosition),normalize(uSun+vec3(0.,.8,0.)))*.5+.5),2.);
      outgoingLight+=vec3(.42,.46,.06)*back*uCaustic*.55*exp(vW.y*.024)*(.5+vL.y);`,
  });
  const kl = [];
  const n = q.kelp;
  for (let i = 0; i < n; i++) {
    const w = wall[Math.floor(r() * wall.length)];
    const y = w[1] + w[3] * 4;
    const h = Math.min(lerp(13, 30, r()), -1.5 - y);
    if (h < 7) continue;
    kl.push([[w[0] + (r() - 0.5) * 7, y, w[2] + (r() - 0.5) * 7], [0, r() * 6.28, 0], [1.25, h, 1.25]]);
  }
  for (let i = 0; i < n * 0.4; i++) {
    const an = (r() < 0.5 ? -1 : 1) * lerp(0.55, 1.5, r()), d = lerp(13, 24, r());
    const h = lerp(52, 66, r());
    kl.push([[Math.sin(an) * d, -3 - h - r() * 8, -Math.cos(an) * d], [0, r() * 6.28, 0], [1.5, h, 1.5]]);
  }
  g.add(instanced(kg, km, kl));

  const cl = [[], [], []];
  for (let i = 0; i < 210; i++) {
    const w = wall[Math.floor(r() * wall.length)];
    const an = Math.atan2(-w[0], -w[2]) + (r() - 0.5) * 2.2;
    const f = lerp(2.8, 4.2, r()) * w[3];
    cl[i % 3].push([[w[0] + Math.sin(an) * f, w[1] + (r() - 0.25) * 6 * w[3], w[2] + Math.cos(an) * f], [(r() - 0.5) * 0.7 + 0.35 * Math.cos(an), r() * 6.28, (r() - 0.5) * 0.7], lerp(0.7, 1.6, r())]);
  }
  const cols = [0xd8593a, 0xc9356b, 0xe0a52c];
  ["coral1", "coral2", "coral3"].forEach((k, i) => {
    const m = patch(new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.75 }), shared, {
      frag: `outgoingLight*=mix(vec3(1.),vec3(.45,.8,1.5),step(.62,vId));outgoingLight*=.6+vL.y*.5;`,
    });
    g.add(instanced(life[k], m, cl[i]));
  });
  return g;
}

export function makeFish(life, shared, q) {
  const N = q.fish;
  const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.45, side: THREE.DoubleSide }), shared, {
    vert: `transformed.x+=sin(uT*(9.+vId*3.)+position.z*7.+float(gl_InstanceID)*1.7)*.055*smoothstep(.3,-.5,position.z);`,
  });
  const mesh = new THREE.InstancedMesh(life.fish, mat, N);
  mesh.frustumCulled = false;
  const r = rng(8);
  const f = Array.from({ length: N }, () => ({ a: r() * 6.283, r: r(), y: r() * 2 - 1, s: lerp(0.7, 1.25, r()), v: lerp(0.85, 1.15, r()), k: r() * 6.28 }));
  const schools = [
    { c: [-9, -24, -17], R: 6.5, h: 4.5, v: 0.34 },
    { c: [13, -37, -22], R: 8, h: 6, v: -0.27 },
    { c: [-4, -50, -30], R: 11, h: 5, v: 0.2 },
  ];
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  const pt = (o, s, t, out) => {
    const a = o.a + t * s.v * o.v;
    const br = 1 + 0.22 * Math.sin(t * 0.31 + a * 2) + 0.12 * Math.sin(a * 5 + t * 0.6);
    const R = s.R * (0.42 + 0.72 * Math.sqrt(o.r)) * br;
    return out.set(
      s.c[0] + Math.cos(a) * R * 1.35 + 3 * Math.sin(t * 0.11),
      s.c[1] + o.y * s.h * (0.5 + 0.5 * Math.sin(a + t * 0.2)) + Math.sin(a * 2 + t * 0.35) * 1.6 + 0.2 * Math.sin(t * 2 + o.k),
      s.c[2] + Math.sin(a) * R * 0.85,
    );
  };
  mesh.userData.tick = (t) => {
    for (let i = 0; i < N; i++) {
      const o = f[i], s = schools[i % 5 < 2 ? 0 : i % 5 < 4 ? 1 : 2];
      pt(o, s, t, A);
      pt(o, s, t + 0.06, B);
      M.lookAt(B, A, UP);
      M.scale(S.setScalar(o.s));
      M.setPosition(A);
      mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}

export function makeManta(life, shared) {
  const m = new THREE.Mesh(life.manta, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }), shared, {
    vert: `float mw=abs(position.x)/2.3;transformed.y+=sin(uT*1.55-mw*1.9-position.z*.35)*mw*mw*1.05;transformed.x*=1.-.10*mw*abs(sin(uT*1.55-mw*1.9));transformed.y+=sin(uT*1.55+position.z*1.2)*.05*smoothstep(-.4,-3.,position.z);`,
  }));
  m.frustumCulled = false;
  return m;
}

export function makeWhale(life, shared) {
  const m = new THREE.Mesh(life.whale, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }), shared, {
    vert: `
      float wz=position.z;
      float wk=smoothstep(4.,-14.,wz);
      transformed.y+=sin(uT*.95+wz*.17)*wk*wk*2.1+sin(uT*.95+1.2)*.16;
      transformed.x+=sin(uT*.3+wz*.1)*.25*wk;
      float wf=smoothstep(1.9,5.,abs(position.x))*step(-1.,wz);
      transformed.y+=sin(uT*.6+.8)*wf*1.25;`,
    frag: `
      float w1=texture(uNoise,vL*vec3(.11,.11,.05)).g,w2=texture(uNoise,vL*.42).r;
      outgoingLight*=.62+.5*w1+.4*w2;
      outgoingLight+=diffuseColor.rgb*vec3(.10,.42,.62)*pow(sat(wn.y*.6+.4),2.)*3.2;`,
  }));
  m.frustumCulled = false;
  return m;
}

export function makeGarden(life, shared, q) {
  const g = new THREE.Group();
  const r = rng(77);
  const n = 140;
  const geo = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const hgt = (x, z) => {
    const d = Math.hypot(x, z);
    const e = Math.hypot(Math.max(0, Math.abs(x) - 20), Math.max(0, z - 13, -14 - z)), k = Math.min(1, e / 12);
    return -307 + k * k * (3 - 2 * k) * (0.5 + 1.5 * Math.sin(x * 0.11 + 1) * Math.cos(z * 0.13) + 0.8 * Math.sin(x * 0.31 + z * 0.22)) + 0.12 * Math.sin(x * 0.7 + z * 0.4) + Math.pow(Math.max(0, d - 26) / 40, 1.6) * 7;
  };
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const f = (t) => Math.sign(t) * (Math.abs(t) * 30 + Math.abs(t) ** 3 * 110);
    const x = f(p.getX(i)), z = f(p.getZ(i));
    p.setXYZ(i, x, hgt(x, z), z);
    col.set([0.12, 0.13, 0.145], i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mat = rockMat(shared);
  const floor = new THREE.Mesh(geo, mat);
  floor.frustumCulled = false;
  g.add(floor);
  const a = [], b = [], c = [];
  const cam = (x, z) => z > 8 && Math.abs(x) < z * 0.75 + 4;
  for (let i = 0; i < 60; i++) {
    const an = r() * 6.283, d = lerp(27, 82, Math.sqrt(r()));
    const x = Math.cos(an) * d, z = Math.sin(an) * d;
    if (cam(x, z)) continue;
    const s = lerp(0.6, 1.9, r());
    (i % 2 ? a : b).push([[x, hgt(x, z) + s, z], [r() * 0.4, r() * 6, r() * 0.4], [s, s * lerp(1, 2.6, r()), s]]);
  }
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, an = side * lerp(0.5, 1.7, r()), d = lerp(24, 42, r());
    a.push([[Math.sin(an) * d, lerp(-300, -205, r()), -Math.cos(an) * d], [r() * 0.5, r() * 6, r() * 0.5], [1.4, 1.9, 1.4]]);
  }
  for (let i = 0; i < 150; i++) {
    const an = r() * 6.283, d = lerp(16, 62, Math.sqrt(r()));
    const x = Math.cos(an) * d, z = Math.sin(an) * d;
    if (Math.abs(x) < 21 && z > -14 && z < 9.5) continue;
    c.push([[x, hgt(x, z), z], [r() * 6, r() * 6, r() * 6], lerp(0.4, 1.3, r())]);
  }
  g.add(instanced(life.rock1, mat, a), instanced(life.rock2, mat, b), instanced(life.rock3, mat, c));
  const cl = [[], [], []];
  for (let i = 0; i < q.corals; i++) {
    const an = r() * 6.283, d = lerp(9.5, 56, Math.pow(r(), 0.8));
    const x = Math.cos(an) * d, z = Math.sin(an) * d;
    if (Math.abs(x) < 21 && z > -14 && z < 9.5) continue;
    const patchy = Math.sin(x * 0.21 + 2) * Math.cos(z * 0.19) + 0.55;
    if (patchy < r() * 0.9) continue;
    cl[Math.floor(r() * 3)].push([[x, hgt(x, z) - 0.05, z], [(r() - 0.5) * 0.35, r() * 6.28, (r() - 0.5) * 0.35], lerp(0.55, 1.9, r() * r())]);
  }
  a.forEach((w) => {
    for (let i = 0; i < 5; i++) {
      const an = Math.atan2(-w[0][0], -w[0][2]) + (r() - 0.5) * 2, f = 3.6 * w[2][0];
      cl[i % 3].push([[w[0][0] + Math.sin(an) * f, w[0][1] + (r() - 0.5) * 9, w[0][2] + Math.cos(an) * f], [Math.cos(an) * 0.7, r() * 6, 0], lerp(0.7, 1.6, r())]);
    }
  });
  ["coral1", "coral2", "coral3"].forEach((k, i) => {
    const m = patch(new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.7 }), shared, {
      head: "uniform float uBio;uniform float uPulse;",
      caustics: 0,
      frag: `
        float h=fract(vId*3.7+${(i * 0.31).toFixed(2)});
        vec3 gc=h<.42?vec3(.02,.75,.95):h<.66?vec3(.95,.12,.62):h<.86?vec3(1.,.72,.04):vec3(.35,.22,1.);
        float tip=pow(sat(length(vL)/${["2.1", "2.4", "1.9"][i]}),2.3);
        float d=length(vW.xz);
        float wv=.55+1.6*exp(-pow((d-uPulse)*.13,2.))+.25*sin(uT*1.1+vId*40.);
        outgoingLight+=gc*(tip*2.1+.035)*wv*uBio;`,
    });
    g.add(instanced(life[k], m, cl[i]));
  });
  return g;
}

export function makeJellies(shared, soft, q) {
  const r = rng(5);
  const N = q.jelly;
  const inst = [], prop = [];
  const push = (x, y, z, s, h) => {
    inst.push(x, y, z, s);
    prop.push(r() * 6.28, h, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7);
  };
  push(-8.5, -214, -9, 3.3, 0.0);
  push(10, -236, -12, 2.6, 0.5);
  push(-11, -252, -16, 2.9, 0.8);
  push(7.5, -193, -13, 1.9, 0.2);
  push(5.5, -221, 3, 1.5, 0.45);
  push(-7, -240, 2, 1.7, 0.7);
  for (let i = 0; i < 26; i++) {
    const an = r() * 6.283, d = lerp(17, 44, r());
    push(Math.cos(an) * d, lerp(-292, -266, r()), Math.sin(an) * d * 0.8 - 8, lerp(0.7, 2.1, r() * r()), r());
  }
  for (let i = 0; i < N; i++) {
    const an = lerp(-1.9, 1.9, r()), d = lerp(11, 46, Math.sqrt(r()));
    push(Math.sin(an) * d, lerp(-281, -172, Math.pow(r(), 0.8)), -Math.cos(an) * d, lerp(0.5, 1.7, r() * r()), r());
  }
  const mk = (geo, fs, vs) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute("position", geo.attributes.position);
    g.setAttribute("uv", geo.attributes.uv);
    g.setIndex(geo.index);
    g.setAttribute("inst", new THREE.InstancedBufferAttribute(new Float32Array(inst), 4));
    g.setAttribute("prop", new THREE.InstancedBufferAttribute(new Float32Array(prop), 4));
    g.instanceCount = inst.length / 4;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...shared, ...soft },
      vertexShader: `${COMMON}
      in vec4 inst;in vec4 prop;out vec2 vUv;out vec3 vN;out vec3 vV;out float vH;out float vD;out float vP;
      mat3 tilt(){float a=prop.z+.12*sin(uT*.3+prop.x),b=prop.w;float c=cos(a),s=sin(a),d=cos(b),e=sin(b);return mat3(c,s,0.,-s,c,0.,0.,0.,1.)*mat3(1.,0.,0.,0.,d,e,0.,-e,d);}
      vec3 base(){float ph=uT*(1.5-.18*inst.w)+prop.x;return inst.xyz+vec3(sin(uT*.13+prop.x)*1.2,sin(uT*.21+prop.x)*1.4+.22*inst.w*sin(ph-1.),cos(uT*.11+prop.x)*1.2);}
      void main(){
        float ph=uT*(1.5-.18*inst.w)+prop.x;
        float pu=pow(.5+.5*sin(ph),1.6);
        vUv=uv;vH=prop.y;vP=pu;
        ${vs}
        mat3 R=tilt();
        vec3 w=base()+R*p*inst.w;
        vN=R*nn;vV=normalize(cameraPosition-w);vD=distance(cameraPosition,w);
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
      fragmentShader: `${COMMON}${SOFT}
      in vec2 vUv;in vec3 vN;in vec3 vV;in float vH;in float vD;in float vP;out vec4 o;
      vec3 hue(){return vH<.38?vec3(.10,.72,1.):vH<.62?vec3(.95,.22,.72):vH<.84?vec3(.45,.35,1.):vec3(1.,.72,.12);}
      void main(){clipDepth();float fg=exp(-vD*.021);${fs}}`,
    }));
    m.frustumCulled = false;
    return m;
  };
  const bell = new THREE.PlaneGeometry(1, 1, 48, 22);
  const bellMesh = mk(bell,
    `float f=pow(1.-abs(dot(normalize(vN),vV)),2.2);
     float t=vUv.y;
     float rib=pow(.5+.5*cos(vUv.x*6.2832*16.),14.)*smoothstep(.08,.5,t);
     float in_=smoothstep(.55,.0,t)*.55;
     float rim=smoothstep(.93,1.,t);
     vec3 h=hue();
     vec3 c=h*(f*.85+rib*.38+rim*1.5+.045)+mix(h,vec3(1.),.5)*in_*.5*(.6+.6*vP);
     o=vec4(c*fg*1.15,(f*.35+.10)*fg);`,
    `float a=uv.x*6.28318,t=uv.y;
     float th=t*1.72;
     float rad=sin(min(th,1.5708))*(1.-.20*pu*smoothstep(.35,1.,t));
     rad*=1.-.10*smoothstep(1.5,1.72,th);
     float y=cos(th)*(.72+.16*pu)-.03*sin(a*16.)*smoothstep(.9,1.,t);
     vec3 p=vec3(cos(a)*rad,y,sin(a)*rad);
     vec3 nn=normalize(vec3(cos(a)*sin(th),cos(th)*1.2,sin(a)*sin(th)));`);
  const strips = [];
  const T = 16;
  const pos = [], uv = [], ix = [];
  for (let k = 0; k < T; k++)
    for (let i = 0; i <= 22; i++) {
      const o = pos.length / 3;
      pos.push(k, i / 22, -1, k, i / 22, 1);
      uv.push(k / T, i / 22, k / T, i / 22);
      if (i) ix.push(o - 2, o - 1, o, o, o - 1, o + 1);
    }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  tg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  tg.setIndex(ix);
  const tent = mk(tg,
    `float t=vUv.y;float be=pow(.5+.5*sin(t*70.+uT*2.),6.);
     vec3 c=hue()*(.32+.9*be)*(1.-t)*(1.-t*.4);
     o=vec4(c*fg*.9,.10*(1.-t)*fg);`,
    `float k=position.x,t=position.y,sd=position.z;
     float inner=step(11.5,k);
     float a=k*(inner>.5?1.57:.5712)+.2;
     float R0=mix(.86,.22,inner)*(1.-.16*pu*(1.-inner));
     float L=mix(2.3+1.3*fract(k*.37),1.7,inner);
     float ww=mix(.013,.085*(1.-t*.7),inner);
     float s1=sin(uT*1.1+prop.x-t*5.+k)*.22*t,s2=cos(uT*.9+prop.x-t*4.+k*2.)*.22*t;
     vec3 p=vec3(cos(a)*R0*(1.-.25*t)+s1,-.12-t*L*(1.+.12*pu),sin(a)*R0*(1.-.25*t)+s2);
     p.xz+=vec2(-sin(a),cos(a))*sd*ww*(1.+inner*.6*sin(t*30.+uT*2.));
     vec3 nn=vec3(cos(a),0.,sin(a));`);
  const g = new THREE.Group();
  tent.renderOrder = 1;
  bellMesh.renderOrder = 2;
  g.add(tent, bellMesh);
  return g;
}

export function makeParticles(shared, soft, count) {
  const r = rng(13);
  const pos = new Float32Array(count * 3), rnd = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) {
    pos[i] = r();
    rnd[i] = r();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("rnd", new THREE.BufferAttribute(rnd, 3));
  const u = { uKind: U(0), uAlpha: U(0), uPtr: U(new THREE.Vector3()), uHeat: U(0), uBioP: U(0), uAsp: U(1), uPR: U(1) };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...shared, ...soft, ...u },
    vertexShader: `${COMMON}
    in vec3 rnd;uniform float uKind,uAlpha,uHeat,uBioP,uAsp;uniform vec3 uPtr;uniform vec2 uRes;uniform vec3 uLP,uLD;uniform float uLamp;
    out vec4 vC;
    void main(){
      float B=uKind<.5?46.:38.;
      vec3 dr=uKind<.5?vec3(uT*1.6,-uT*1.1,uT*.6):vec3(uT*.12,-uT*.18,uT*.07);
      vec3 w=position*B+dr*(.5+rnd.x)+vec3(sin(uT*.4+rnd.y*20.),cos(uT*.33+rnd.z*20.),sin(uT*.29+rnd.x*20.))*.5;
      w=mod(w-cameraPosition+B*.5,B)-B*.5+cameraPosition;
      vec4 v=viewMatrix*vec4(w,1.);float d=-v.z;
      gl_Position=projectionMatrix*v;
      float fade=smoothstep(B*.5,B*.25,length(v.xyz))*smoothstep(.8,3.,d);
      vec3 c=vec3(.75,.85,.95)*(uKind<.5?.8:.16);
      float sz=uKind<.5?.030:.022;
      if(uKind>.5){
        if(w.y>-.4) fade=0.;
        c*=mix(vec3(1.),vec3(.4,1.1,1.3),.5)*exp(max(w.y,-140.)*.016)*2.2+.10;
        vec3 l=w-uLP;float ld=length(l);
        c+=vec3(.6,.85,1.)*uLamp*smoothstep(.86,.97,dot(l/ld,uLD))*exp(-ld*.09)*1.5;
        vec2 nd=gl_Position.xy/gl_Position.w-uPtr.xy;nd.x*=uAsp;
        float touch=exp(-dot(nd,nd)*22.)*uHeat;
        float tw=pow(.5+.5*sin(uT*(.6+rnd.x*1.4)+rnd.y*40.),8.);
        float sel=step(.45,rnd.z);
        vec3 bc=rnd.y<.6?vec3(.05,.75,1.):rnd.y<.85?vec3(.15,1.,.75):vec3(.75,.3,1.);
        c+=bc*uBioP*(sel*tw*.9+touch*3.2);
        sz*=1.+uBioP*(sel*tw*.6+touch*1.3);
      }
      vC=vec4(c*fade*uAlpha,0.);
      gl_PointSize=clamp(sz*(.5+rnd.x)*projectionMatrix[1][1]*uRes.y*.5/d*2.,1.4,uRes.y*.02);
    }`,
    fragmentShader: `${COMMON}${SOFT}in vec4 vC;out vec4 o;void main(){clipDepth();float r=length(gl_PointCoord-.5)*2.;o=vC*smoothstep(1.,.25,r);}`,
  }));
  m.frustumCulled = false;
  m.userData.u = u;
  return m;
}

export function makeBubbles(shared, soft, count) {
  const r = rng(31);
  const d = new Float32Array(count * 4);
  for (let i = 0; i < count * 4; i++) d[i] = r();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("a", new THREE.BufferAttribute(d, 4));
  const u = { uP: U(new THREE.Vector3()), uAmt: U(0) };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { ...shared, ...soft, ...u },
    vertexShader: `${COMMON}in vec4 a;uniform vec3 uP;uniform float uAmt;uniform vec2 uRes;out float vA;
    void main(){
      float l=fract(a.x+uT*(.10+.10*a.y));
      float an=a.z*6.283+l*3.;float R=(.5+1.7*a.w)*(.6+l*1.6);
      vec3 w=uP+vec3(cos(an)*R+sin(uT*3.+a.y*30.)*.12,-1.8+l*15.,sin(an)*R);
      vec4 v=viewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;
      vA=smoothstep(0.,.06,l)*smoothstep(1.,.6,l)*step(w.y,-.05)*step(a.y,uAmt)*smoothstep(1.5,4.,-v.z);
      gl_PointSize=max(1.5,(.035+.15*a.w*a.w*a.w)*projectionMatrix[1][1]*uRes.y*.5/-v.z*1.5);
    }`,
    fragmentShader: `${COMMON}${SOFT}in float vA;out vec4 o;void main(){clipDepth();vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;
      float rim=smoothstep(.55,.95,r)*smoothstep(1.,.93,r);float hi=smoothstep(.32,.05,length(p-vec2(-.35,-.4)));
      o=vec4(vec3(.72,.95,1.)*(.7+hi),(rim*.75+hi*.9+.07)*vA);}`,
  }));
  m.frustumCulled = false;
  m.userData.u = u;
  return m;
}

export function glassMat(shared, soft, k = 1) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...shared, ...soft, uK: U(k), uTint: shared.uGlassTint },
    vertexShader: `out vec3 vN;out vec3 vV;out vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `${COMMON}${SOFT}in vec3 vN;in vec3 vV;in vec3 vW;out vec4 o;uniform float uK;uniform vec3 uTint;uniform float uSunK;
    void main(){clipDepth();vec3 n=normalize(vN);if(dot(n,vV)<0.)discard;float f=.04+.96*pow(1.-sat(dot(n,vV)),4.);
      vec3 r=reflect(-vV,n);
      vec3 e=uTint*(.35+.9*smoothstep(-.1,.9,r.y)+.5*smoothstep(.02,-.05,abs(r.y-.12)-.05));
      vec3 c=e*f+vec3(6.,4.2,2.8)*pow(sat(dot(r,uSun)),220.)*uSunK+e*.10*smoothstep(.30,.34,r.y)*smoothstep(.62,.5,r.y);
      o=vec4(c*uK,f*.45*uK);}`,
  });
}
