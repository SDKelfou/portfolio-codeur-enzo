import * as THREE from "three";
import { COMMON, SOFT } from "./glsl.js";
import { U, rng, clamp, ss } from "./util.js";

const SIZE = 2400;
const K = 768;

export function makeTerrain(bin, texN, texM, shared, q) {
  const data = new Uint16Array(bin);
  const at = (x, z) => {
    const u = clamp((x / SIZE + 0.5) * K - 0.5, 0, K - 1.001);
    const v = clamp((z / SIZE + 0.5) * K - 0.5, 0, K - 1.001);
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
    const h = (a, b) => data[b * K + a];
    const r = (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g;
    return (r / 65535) * 800 - 100;
  };
  const n = q.grid;
  const warp = (t) => Math.sign(t) * (Math.abs(t) * 0.42 + Math.abs(t) ** 2.6 * 0.58);
  const pos = new Float32Array((n + 1) * (n + 1) * 3);
  let p = 0;
  for (let j = 0; j <= n; j++) {
    const z = warp((j / n) * 2 - 1) * SIZE * 0.499 ;
    for (let i = 0; i <= n; i++) {
      const x = warp((i / n) * 2 - 1) * SIZE * 0.499;
      pos[p++] = x;
      pos[p++] = at(x, z);
      pos[p++] = z;
    }
  }
  const idx = new Uint32Array(n * n * 6);
  p = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      if (pos[a * 3 + 1] < -12 && pos[b * 3 + 1] < -12 && pos[c * 3 + 1] < -12 && pos[d * 3 + 1] < -12) continue;
      idx[p++] = a; idx[p++] = c; idx[p++] = b; idx[p++] = b; idx[p++] = c; idx[p++] = d;
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx.slice(0, p), 1));
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...shared, uN: U(texN), uM: U(texM), uOver: shared.uOver },
    vertexShader: `out vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    ${COMMON}
    in vec3 vW;out vec4 o;
    uniform sampler2D uN,uM;uniform float uOver;
    vec4 tri(vec3 p,vec3 n,float s){
      vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
      return texture(uNoise,vec3(p.zy*s,.2))*w.x+texture(uNoise,vec3(p.xz*s,.5))*w.y+texture(uNoise,vec3(p.xy*s,.8))*w.z;
    }
    void main(){
      vec2 uv=vW.xz/${SIZE}.+.5;
      vec3 a=texture(uN,uv).rgb;vec3 m=texture(uM,uv).rgb;
      vec3 n;n.xz=a.rg*2.-1.;n.y=sqrt(max(1.-dot(n.xz,n.xz),.02));
      float dist=distance(vW,cameraPosition);
      float near=exp(-dist*.004);
      float e=.9;
      float t1=tri(vW,n,.021).g,t2=tri(vW,n,.075).r,t3=tri(vW,n,.0043).r;
      vec3 bn=vec3(tri(vW+vec3(e,0.,0.),n,.075).r-t2,0.,tri(vW+vec3(0.,0.,e),n,.075).r-t2);
      float by=tri(vW+vec3(0.,e,0.),n,.075).r-t2;
      n=normalize(n-vec3(bn.x,by,bn.z)*(1.5+2.2*near));
      float slope=1.-n.y;
      float strata=texture(uNoise,vec3(vW.x*.0016,vW.y*.021+t3*.35,vW.z*.0016)).r;
      vec3 rock=mix(vec3(.075,.072,.078),vec3(.235,.212,.20),sat(strata*.9+t1*.5-.35));
      rock*=.34+1.35*t2*t2+.35*t1;float cr=smoothstep(.34,.22,tri(vW,n,.034).g);rock*=1.-.6*cr;
      rock=mix(rock,vec3(.15,.10,.07),smoothstep(.55,.8,t3)*.45);
      vec3 grass=mix(vec3(.045,.075,.028),vec3(.115,.12,.042),t1);
      float g=smoothstep(.80,.42,slope+t2*.3-.1)*smoothstep(190.,95.,vW.y+t3*70.);
      rock=mix(rock,grass,g);
      float hs=mix(150.,215.,t3);
      float sn=smoothstep(.62,.40,slope+(t1-.5)*.34-m.g*.22)*smoothstep(hs,hs+70.,vW.y);
      sn=max(sn,smoothstep(.50,.36,slope+(t2-.5)*.3)*smoothstep(110.,190.,vW.y)*.75);
      vec3 alb=mix(rock,vec3(.84,.88,.95),sn);
      float wet=smoothstep(5.,.4,vW.y+t1*2.);
      alb*=mix(1.,.32,wet);
      float ndl=dot(n,uSun);
      vec3 vd=normalize(cameraPosition-vW);
      vec3 over=alb*(vec3(5.8,2.55,1.25)*sat(ndl*.93+.07*sn)*a.b+mix(vec3(.12,.18,.46),vec3(.28,.36,.78),n.y*.5+.5)*m.r*1.15);
      over+=sn*a.b*vec3(1.6,1.,.65)*pow(sat(dot(reflect(-uSun,n),vd)),12.)*.5;
      vec2 cp=vW.xz-uSun.xz*(210.-vW.y)*-.9;
      float gap=smoothstep(.50,.72,texture(uNoise,vec3(cp*.0019+uT*.0016,.35)).r);
      vec3 und=alb*(mix(vec3(.24,.34,.46),vec3(.70,.96,1.22),n.y*.5+.5)*m.r*m.r*1.7+vec3(3.6,2.3,1.35)*gap*sat(ndl*.7+.3)*mix(.35,1.,a.b));
      und+=wet*pow(1.-sat(dot(n,vd)),4.)*skyUnder(reflect(-vd,n))*.35;
      o=vec4(mix(und,over,smoothstep(205.,260.,mix(vW.y,cameraPosition.y,.35))),1.);
    }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, at };
}

export function makeSky(shared) {
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { ...shared, uFlip: U(0) },
    vertexShader: `out vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `
    ${COMMON}
    in vec3 vD;out vec4 o;uniform float uOver;
    void main(){
      vec3 d=normalize(vD);
      vec3 c;
      if(uOver>.5){
        c=skyOver(d);
        float s=dot(d,uSun);
        c+=vec3(34.,23.,13.)*smoothstep(.99975,.99990,s);
        float h=max(d.y,.03);
        vec2 q=d.xz/h;
        float ci=texture(uNoise,vec3(q*vec2(.035,.11)+vec2(uT*.0006,0.),.15)).r*.6+texture(uNoise,vec3(q*vec2(.09,.31),.65)).g*.4;
        ci=smoothstep(.46,.86,ci)*smoothstep(.05,.22,d.y)*(1.-smoothstep(.6,.95,d.y));
        c=mix(c,vec3(1.25,.55,.42)*(.7+.9*pow(max(s,0.),4.)),ci*.55);
      } else {
        c=skyUnder(d);
        float h=max(d.y,.015);
        vec2 q=d.xz/(h+.12);
        float n=texture(uNoise,vec3(q*.085+uT*.0011,.4)).r*.62+texture(uNoise,vec3(q*.27+uT*.002,.8)).g*.38;
        float s=pow(max(dot(normalize(vec3(d.x,d.y+.12,d.z)),uSun),0.),5.);
        c*=mix(1.,.62+.85*n,smoothstep(.02,.2,d.y));
        c+=vec3(2.4,1.5,.85)*smoothstep(.52,.80,n+s*.17)*s*smoothstep(.02,.16,d.y);
      }
      o=vec4(c,1.);
    }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  m.frustumCulled = false;
  m.renderOrder = -10;
  return m;
}

export function makeWater(shared, refl) {
  const n = 260;
  const geo = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const f = (t) => Math.sign(t) * (Math.abs(t) * 22 + Math.abs(t) ** 5 * 2300);
    p.setX(i, f(p.getX(i)));
    p.setZ(i, f(p.getZ(i)));
  }
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    uniforms: { ...shared, uRefl: U(refl.texture), uTM: U(refl.matrix), uHasR: U(refl.on ? 1 : 0), uCapY: U(100), uFoam: U(0) },
    vertexShader: `${COMMON}
    uniform mat4 uTM;out vec3 vW;out vec4 vR;uniform float uFoam;
    void main(){
      vec3 w=(modelMatrix*vec4(position,1.)).xyz;
      float r=length(w.xz);
      vR=uTM*vec4(w,1.);
      w.y+=wave(w.xz).x*smoothstep(260.,40.,distance(w.xz,cameraPosition.xz));
      w.y+=uFoam*.32*sin(r*1.7-uT*5.)*exp(-r*.22);
      vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,
    fragmentShader: `${COMMON}
    in vec3 vW;in vec4 vR;out vec4 o;
    uniform sampler2D uRefl;uniform float uHasR,uFoam;
    vec3 nrm(vec2 p,float d){
      vec2 g=wave(p).yz*smoothstep(500.,30.,d);
      float e=.11;
      vec3 q1=vec3(p*.055+uT*.012,uT*.022),q2=vec3(p.yx*.17-uT*.02,uT*.03);
      float a=texture(uNoise,q1).r,b=texture(uNoise,q2).r;
      vec2 k=vec2(texture(uNoise,q1+vec3(e*.12,0.,0.)).r-a,texture(uNoise,q1+vec3(0.,e*.12,0.)).r-a)*1.6;
      k+=vec2(texture(uNoise,q2+vec3(0.,e*.12,0.)).r-b,texture(uNoise,q2+vec3(e*.12,0.,0.)).r-b)*.9;
      return normalize(vec3(-g.x-k.x*exp(-d*.0035),1.,-g.y-k.y*exp(-d*.0035)));
    }
    void main(){
      vec3 v=cameraPosition-vW;float d=length(v);v/=d;
      vec3 n=nrm(vW.xz,d);
      float r=length(vW.xz);
      vec2 rd=vW.xz/max(r,.01);
      n.xz-=rd*uFoam*.42*cos(r*1.7-uT*5.)*exp(-r*.2);n=normalize(n);
      if(gl_FrontFacing){
        float f=.02+.98*pow(1.-sat(dot(n,v)),5.);
        vec3 rr=reflect(-v,n);rr.y=abs(rr.y);
        vec3 sk=skyUnder(rr);
        if(uHasR>.5){
          vec2 uv=vR.xy/vR.w+n.xz*vec2(.11,.16)*(.35+20./(d+20.));
          sk=texture(uRefl,uv).rgb;
        }
        vec3 deep=mix(vec3(.004,.030,.038),vec3(.010,.085,.092),sat(wave(vW.xz).x*2.+.4));
        vec3 c=mix(deep,sk,f);
        float sp=pow(sat(dot(reflect(-uSun,n),v)),260.);
        c+=vec3(9.,5.6,3.2)*sp*smoothstep(.35,.6,texture(uNoise,vec3(vW.xz*.0021,.35)).r);
        float fm=texture(uNoise,vec3(vW.xz*.16,uT*.05)).g*texture(uNoise,vec3(vW.xz*.41+.3,uT*.08)).r;
        float ring=exp(-pow((r-2.2)*.7,2.))+.5*exp(-pow((r-4.8)*.6,2.));
        c+=vec3(.75,.85,.88)*smoothstep(.16,.42,fm*(.3+ring*1.4))*uFoam*exp(-r*.16)*1.3;
        o=vec4(c,1.);
      } else {
        n=-n;
        float ct=sat(dot(n,v));
        float st=1.333*sqrt(max(1.-ct*ct,0.));
        vec3 tir=waterCol(-14.)*(.75+.5*texture(uNoise,vec3(vW.xz*.05,uT*.03)).r);
        float win=smoothstep(1.06,.90,st);
        vec3 td=normalize(refract(-v,n,1.333)+vec3(0.,.02,0.));
        vec3 sky=skyUnder(vec3(td.x,abs(td.y),td.z))*1.7+vec3(5.,3.6,2.4)*pow(sat(dot(normalize(vec3(td.x,abs(td.y),td.z)),uSun)),26.);
        vec3 c=mix(tir,sky*vec3(.62,.95,.98),win);
        c+=vec3(.5,.9,.9)*caustic(vW.xz*.6)*.35;
        c+=vec3(.9,1.1,1.1)*uFoam*exp(-r*.4)*texture(uNoise,vec3(vW.xz*.3,uT*.1)).g;
        o=vec4(c,1.);
      }
    }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
}

export function makeTrees(at, shared, count) {
  const g = [];
  const r = rng(3);
  const seg = 7;
  const col = [];
  for (let l = 0; l < 4; l++) {
    const y0 = 0.12 + l * 0.2, y1 = y0 + 0.36 - l * 0.03, rad = 0.27 * (1 - l * 0.21);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * 6.2832 + l, a1 = ((i + 1) / seg) * 6.2832 + l;
      const k0 = 0.8 + 0.35 * r(), am = (a0 + a1) / 2;
      g.push(0, y1, 0, Math.cos(a1) * rad * 0.72, y0 + 0.05, Math.sin(a1) * rad * 0.72, Math.cos(am) * rad * k0, y0 - 0.03, Math.sin(am) * rad * k0);
      g.push(0, y1, 0, Math.cos(am) * rad * k0, y0 - 0.03, Math.sin(am) * rad * k0, Math.cos(a0) * rad * 0.72, y0 + 0.05, Math.sin(a0) * rad * 0.72);
      col.push(1, 0.35, 0.6, 1, 0.6, 0.35);
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(g, 3));
  geo.setAttribute("shade", new THREE.Float32BufferAttribute(col, 1));
  const inst = new Float32Array(count * 4);
  const tint = new Float32Array(count);
  let k = 0, guard = 0;
  while (k < count && guard++ < count * 60) {
    const x = (r() * 2 - 1) * 330, z = -720 + r() * 900;
    const y = at(x, z);
    if (y < 5 || y > 135 + r() * 60) continue;
    const s = Math.hypot(at(x + 3, z) - at(x - 3, z), at(x, z + 3) - at(x, z - 3)) / 6;
    if (s > 2.1 + r() * 1.1) continue;
    const dens = Math.sin(x * 0.031 + 1) * Math.sin(z * 0.027) + Math.sin(x * 0.011 - z * 0.017);
    if (dens < -0.9 + r() * 1.1) continue;
    inst.set([x, y - 0.6, z, 6 + r() * 8.5], k * 4);
    tint[k++] = r();
  }
  geo.setAttribute("inst", new THREE.InstancedBufferAttribute(inst, 4));
  geo.setAttribute("tint", new THREE.InstancedBufferAttribute(tint, 1));
  geo.instanceCount = k;
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    uniforms: shared,
    vertexShader: `${COMMON}
    in vec4 inst;in float shade;in float tint;out vec3 vC;
    void main(){
      float a=tint*40.;mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
      vec3 p=position;p.xz=r*p.xz*(.8+.5*fract(tint*7.));
      p.x+=sin(uT*1.1+inst.x*.1)*.012*p.y;
      vec3 w=inst.xyz+p*inst.w;
      vec2 cp=w.xz+uSun.xz*(210.-w.y)*.9;
      float gap=smoothstep(.50,.72,texture(uNoise,vec3(cp*.0019+uT*.0016,.35)).r);
      vec3 al=mix(vec3(.018,.045,.026),vec3(.050,.078,.030),tint);
      vC=al*shade*(vec3(.75,.9,1.)+vec3(3.4,2.3,1.2)*gap);
      gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,
    fragmentShader: `precision highp float;in vec3 vC;out vec4 o;void main(){o=vec4(vC,1.);}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  return m;
}

export function makeFalls(at, shared, soft) {
  const group = new THREE.Group();
  const defs = [[-1, -95, 13], [1, -205, 10], [-1, -330, 17]];
  const mat = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { ...shared, ...soft },
    vertexShader: `out vec2 vUv;out float vD;out float vY;void main(){vUv=uv;vec4 p=viewMatrix*vec4(position,1.);vD=-p.z;vY=position.y;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `${COMMON}${SOFT}
    in vec2 vUv;in float vD;in float vY;out vec4 o;
    void main(){
      clipDepth();
      float x=vUv.x*2.-1.;
      float a=texture(uNoise,vec3(vUv.x*.9,vUv.y*.012-uT*.0,.3)).r;
      float s=texture(uNoise,vec3(vUv.x*1.7,vUv.y*.022+uT*.21,.3)).g*.6+texture(uNoise,vec3(vUv.x*3.1,vUv.y*.055+uT*.38,.7)).r*.5;
      float m=smoothstep(1.,.35,abs(x)+(a-.5)*.9);
      float al=m*smoothstep(.22,.62,s)*.95;
      al*=exp(-vD*.0012)*smoothstep(215.,165.,vY);
      o=vec4(vec3(.86,.93,.98)*(.65+.55*s),al);
    }`,
  });
  const mist = [];
  for (const [side, z, w] of defs) {
    let x = side * 40;
    while (Math.abs(x) < 420 && at(x, z) < 185) x += side * 2;
    const pts = [];
    let px = x, pz = z;
    for (let i = 0; i < 260; i++) {
      const y = at(px, pz);
      pts.push(new THREE.Vector3(px, y + 1.6, pz));
      if (y < 0) break;
      const gx = at(px + 3, pz) - at(px - 3, pz), gz = at(px, pz + 3) - at(px, pz - 3);
      const l = Math.hypot(gx, gz) || 1;
      px -= ((gx / l) * 0.6 + side * 0.55) * 1.6;
      pz -= (gz / l) * 0.6;
    }
    const v = [], uv = [], ix = [];
    let len = 0;
    pts.forEach((p, i) => {
      if (i) len += p.distanceTo(pts[i - 1]);
      const ww = w * (0.35 + 0.65 * Math.min(1, i / 50)) * 0.5;
      for (let k = 0; k <= 4; k++) {
        const o = (k / 4) * 2 - 1;
        const zz = p.z + o * ww;
        v.push(p.x - side * 0.6, Math.max(p.y, at(p.x, zz) + 1.4), zz);
        uv.push(k / 4, len);
      }
      if (i)
        for (let k = 0; k < 4; k++) {
          const a = (i - 1) * 5 + k, b = i * 5 + k;
          ix.push(a, b, a + 1, a + 1, b, b + 1);
        }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    group.add(m);
    const e = pts[pts.length - 1];
    for (let i = 0; i < 7; i++) mist.push([e.x - side * (4 + i * 3), 2 + (i % 3) * 5, e.z + (i - 3) * 5, 16 + (i % 4) * 7]);
  }
  for (let i = 0; i < 26; i++) {
    const z = 60 - i * 26;
    mist.push([Math.sin(i * 2.3) * 70, 5 + (i % 4) * 5, z, 40 + (i % 5) * 16]);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("inst", new THREE.InstancedBufferAttribute(new Float32Array(mist.flat()), 4));
  g.instanceCount = mist.length;
  const mm = new THREE.Mesh(g, new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { ...shared, ...soft, uNF: soft.uNF },
    vertexShader: `in vec4 inst;out vec2 vP;out float vZ;out vec3 vI;void main(){vP=position.xy;vI=inst.xyz;vec4 p=viewMatrix*vec4(inst.xyz,1.);p.xy+=position.xy*vec2(1.6,.62)*inst.w;vZ=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `${COMMON}${SOFT}
    uniform vec2 uNF;in vec2 vP;in float vZ;in vec3 vI;out vec4 o;
    void main(){
      float z=texture(uDepth,gl_FragCoord.xy/uRes).r*2.-1.;
      float sz=2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));
      float s=smoothstep(0.,14.,sz-vZ)*smoothstep(12.,60.,vZ);
      float n=texture(uNoise,vec3(vP*.22+vI.xz*.013+vec2(uT*.006,0.),uT*.008)).r;
      float a=smoothstep(1.,.1,length(vP))*smoothstep(.36,.8,n)*s*.34;
      o=vec4(vec3(.70,.79,.86),a);
    }`,
  }));
  mm.frustumCulled = false;
  group.add(mm);
  return group;
}

export function makeCable(shared) {
  const mk = (a, b, w, sag = 0, n = 1) => {
    const pos = [], other = [], side = [], ix = [];
    const P = (t) => new THREE.Vector3().lerpVectors(a, b, t).add(new THREE.Vector3(0, -sag * 4 * t * (1 - t), 0));
    for (let i = 0; i <= n; i++) {
      const p = P(i / n), q = P(i / n + 0.01);
      for (const s of [-1, 1]) {
        pos.push(p.x, p.y, p.z);
        other.push(q.x - p.x, q.y - p.y, q.z - p.z);
        side.push(s);
      }
      if (i) {
        const k = i * 2;
        ix.push(k - 2, k - 1, k, k, k - 1, k + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("dirw", new THREE.Float32BufferAttribute(other, 3));
    g.setAttribute("side", new THREE.Float32BufferAttribute(side, 1));
    g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      side: THREE.DoubleSide,
      uniforms: { ...shared, uW: U(w), uPx: shared.uPx },
      vertexShader: `uniform float uW,uPx;in vec3 dirw;in float side;out float vS;out float vY;out float vK;
      void main(){vec4 p=viewMatrix*modelMatrix*vec4(position,1.);vec3 d=normalize(mat3(viewMatrix)*dirw);
      vec3 n=normalize(cross(d,normalize(p.xyz)));float px=-p.z*uPx*1.1;float w=max(uW,px);vK=min(1.,uW/w+.45);p.xyz+=n*side*w;vS=side;vY=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `${COMMON}in float vS;in float vY;in float vK;out vec4 o;uniform float uLight;
      void main(){float tw=.75+.25*sin(vY*42.+vS*2.4);float s=sqrt(max(1.-vS*vS*.9,0.));o=vec4(vec3(.055,.06,.07)*tw+vec3(.75,.62,.5)*pow(s,6.)*.35*uLight*tw,1.);}`,
    }));
    m.frustumCulled = false;
    return m;
  };
  return mk;
}
