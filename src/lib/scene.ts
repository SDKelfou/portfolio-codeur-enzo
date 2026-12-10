type V3 = [number, number, number];

interface Block {
  ap: V3;
  as: V3;
  ar: V3;
  spin: V3;
  bp: V3;
  bs: V3;
  phase: number;
}

const BLOCKS: Block[] = [
  { ap: [-1.45, 1.05, -0.6], as: [0.36, 0.2, 0.3], ar: [0.4, 0.7, 0.2], spin: [0.21, 0.34, 0.12], bp: [0, 1.27, 0], bs: [1.62, 0.085, 0.05], phase: 0.1 },
  { ap: [1.55, 1.3, 0.3], as: [0.17, 0.17, 0.17], ar: [0.9, 0.3, 0.5], spin: [0.5, 0.2, 0.36], bp: [-1.4, 1.27, 0.1], bs: [0.11, 0.11, 0.09], phase: 1.7 },
  { ap: [-0.55, 0.15, 0.45], as: [0.5, 0.34, 0.28], ar: [-0.3, 0.5, 0.25], spin: [0.13, 0.24, 0.08], bp: [-0.56, 0.58, 0.06], bs: [1.02, 0.36, 0.06], phase: 2.4 },
  { ap: [1.05, 0.25, -0.7], as: [0.46, 0.46, 0.34], ar: [0.6, -0.4, 0.1], spin: [0.17, 0.11, 0.2], bp: [0.98, 0.44, 0.1], bs: [0.6, 0.55, 0.06], phase: 3.1 },
  { ap: [0.25, -0.5, 1.0], as: [0.3, 0.3, 0.3], ar: [0.5, 0.6, 0.3], spin: [0.32, 0.41, 0.18], bp: [-0.97, -0.06, 0.18], bs: [0.42, 0.12, 0.08], phase: 4.2 },
  { ap: [-1.6, -0.75, 0.2], as: [0.32, 0.26, 0.36], ar: [-0.2, 0.9, 0.6], spin: [0.18, 0.27, 0.31], bp: [-1.08, -0.76, 0.04], bs: [0.48, 0.32, 0.05], phase: 5.0 },
  { ap: [-0.35, -1.35, -0.5], as: [0.4, 0.22, 0.32], ar: [0.8, 0.2, -0.4], spin: [0.26, 0.15, 0.22], bp: [0, -0.76, 0.04], bs: [0.48, 0.32, 0.05], phase: 0.8 },
  { ap: [1.5, -0.95, 0.35], as: [0.28, 0.38, 0.3], ar: [0.1, -0.7, 0.9], spin: [0.14, 0.33, 0.27], bp: [1.08, -0.76, 0.04], bs: [0.48, 0.32, 0.05], phase: 2.0 },
  { ap: [0.55, 1.45, -1.0], as: [0.42, 0.14, 0.26], ar: [0.3, 0.2, -0.8], spin: [0.29, 0.19, 0.11], bp: [0, -1.31, 0], bs: [1.62, 0.07, 0.05], phase: 3.7 },
];

const N = BLOCKS.length;
const ACCENT = 4;

const VERT = `#version 300 es
in vec2 a;
void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform vec3 uPos[${N}];
uniform vec3 uSize[${N}];
uniform mat3 uRot[${N}];
uniform mat3 uGroup;
uniform float uDist;
uniform float uFov;
uniform float uShift;
uniform vec3 uBase;
uniform vec3 uAccent;
uniform vec3 uEdge;
uniform float uEdgeAmt;
uniform float uDark;
out vec4 o;
int gMask;
float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float rad(vec3 s){return min(.045,min(s.x,min(s.y,s.z))*.45);}
float map(vec3 p,out int id){
  float d=1e5;id=0;
  for(int i=0;i<${N};i++){
    if((gMask&(1<<i))==0)continue;
    vec3 lp=uRot[i]*(p-uPos[i]);
    float di=sdBox(lp,uSize[i],rad(uSize[i]));
    if(di<d){d=di;id=i;}
  }
  return d;
}
float md(vec3 p){int k;return map(p,k);}
vec3 nrm(vec3 p){const vec2 k=vec2(1,-1);const float h=.0012;return normalize(k.xyy*md(p+k.xyy*h)+k.yyx*md(p+k.yyx*h)+k.yxy*md(p+k.yxy*h)+k.xxx*md(p+k.xxx*h));}
float occl(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<=5;i++){float h=.05*float(i);a+=(h-md(p+n*h))*s;s*=.62;}return clamp(1.-1.9*a,0.,1.);}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  uv.x-=uShift;
  vec3 ro=vec3(0.,0.,uDist);
  vec3 rd=normalize(vec3(uv*uFov,-1.));
  mat3 gi=transpose(uGroup);
  vec3 go=gi*ro;
  vec3 gd=gi*rd;
  gMask=0;
  for(int i=0;i<${N};i++){
    vec3 oc=go-uPos[i];
    float r=length(uSize[i])+.03;
    float b=dot(oc,gd);
    float h=b*b-dot(oc,oc)+r*r;
    if(h>0.&&-b+sqrt(h)>0.)gMask|=(1<<i);
  }
  if(gMask==0){o=vec4(0.);return;}
  float t=0.;
  int id=0;
  bool hit=false;
  float tmax=uDist+5.;
  for(int s=0;s<96;s++){
    float d=map(go+gd*t,id);
    if(d<.0006*t){hit=true;break;}
    t+=d;
    if(t>tmax)break;
  }
  if(!hit){o=vec4(0.);return;}
  vec3 p=go+gd*t;
  map(p,id);
  vec3 ng=nrm(p);
  vec3 n=uGroup*ng;
  vec3 v=-rd;
  vec3 L=normalize(vec3(-.55,.75,.65));
  float dif=clamp(dot(n,L),0.,1.);
  float amb=.55+.45*n.y;
  float fre=pow(1.-clamp(dot(n,v),0.,1.),4.);
  float spe=pow(clamp(dot(reflect(-L,n),v),0.,1.),48.);
  float oc=occl(p,ng);
  bool acc=id==${ACCENT};
  vec3 base=acc?uAccent:uBase;
  vec3 c=base*(mix(.42,.3,uDark)*amb+mix(.72,.9,uDark)*dif)*oc;
  c+=spe*mix(.18,.45,uDark)*(acc?vec3(1.):mix(vec3(1.),base,.3));
  c+=fre*mix(.12,.22,uDark)*mix(vec3(1.),base,.5);
  vec3 lp=uRot[id]*(p-uPos[id]);
  vec3 q=uSize[id]-abs(lp);
  float m1=min(q.x,min(q.y,q.z));
  float m3=max(q.x,max(q.y,q.z));
  float m2=q.x+q.y+q.z-m1-m3;
  float edge=1.-smoothstep(.006,.022,m2);
  c=mix(c,acc?uEdge*.25+uAccent*.75:uEdge,edge*uEdgeAmt);
  o=vec4(c,1.);
}`;

function clamp01(x: number) {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

function ease(x: number) {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function rotT(rx: number, ry: number, rz: number, out: Float32Array, o: number) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  const m00 = cy * cz, m01 = sx * sy * cz - cx * sz, m02 = cx * sy * cz + sx * sz;
  const m10 = cy * sz, m11 = sx * sy * sz + cx * cz, m12 = cx * sy * sz - sx * cz;
  const m20 = -sy, m21 = sx * cy, m22 = cx * cy;
  out[o] = m00; out[o + 1] = m01; out[o + 2] = m02;
  out[o + 3] = m10; out[o + 4] = m11; out[o + 5] = m12;
  out[o + 6] = m20; out[o + 7] = m21; out[o + 8] = m22;
}

function rot(rx: number, ry: number, out: Float32Array) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  out[0] = cy; out[1] = 0; out[2] = -sy;
  out[3] = sx * sy; out[4] = cx; out[5] = sx * cy;
  out[6] = cx * sy; out[7] = -sx; out[8] = cx * cy;
}

function hexToRgb(v: string): V3 {
  const s = v.trim().replace("#", "");
  const h = s.length === 3 ? s.split("").map((c) => c + c).join("") : s;
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return [0.5, 0.5, 0.5];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export interface Scene {
  setProgress(p: number): void;
  setPointer(x: number, y: number): void;
  refreshColors(): void;
  destroy(): void;
}

export function mountScene(canvas: HTMLCanvasElement, opts: { reduced: boolean }): Scene | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = (name: string) => gl.getUniformLocation(prog, name);
  const U = {
    res: u("uRes"),
    pos: u("uPos"),
    size: u("uSize"),
    rot: u("uRot"),
    group: u("uGroup"),
    dist: u("uDist"),
    fov: u("uFov"),
    shift: u("uShift"),
    base: u("uBase"),
    accent: u("uAccent"),
    edge: u("uEdge"),
    edgeAmt: u("uEdgeAmt"),
    dark: u("uDark"),
  };

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  let scale = coarse ? 0.6 : 0.8;
  const fovT = Math.tan((32 * Math.PI) / 360);
  const pos = new Float32Array(N * 3);
  const size = new Float32Array(N * 3);
  const rots = new Float32Array(N * 9);
  const group = new Float32Array(9);

  let target = 0;
  let prog01 = opts.reduced ? 1 : 0;
  let px = 0, py = 0, tx = 0, ty = 0;
  let w = 0, h = 0, aspect = 1, side = false;
  let visible = true;
  let raf = 0;
  let last = performance.now();
  let time = 0;
  let slow = 0;
  let frames = 0;

  const refreshColors = () => {
    const cs = getComputedStyle(document.documentElement);
    const dark = document.documentElement.dataset.theme === "dark";
    gl.uniform3fv(U.base, hexToRgb(cs.getPropertyValue("--scene-base") || (dark ? "#1c1c20" : "#f6f5f0")));
    gl.uniform3fv(U.accent, hexToRgb(cs.getPropertyValue("--acid") || "#fff010"));
    gl.uniform3fv(U.edge, hexToRgb(cs.getPropertyValue("--scene-edge") || (dark ? "#8d8d96" : "#0e0e10")));
    gl.uniform1f(U.dark, dark ? 1 : 0);
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = Math.max(1, Math.round(r.width * dpr * scale));
    h = Math.max(1, Math.round(r.height * dpr * scale));
    aspect = r.width / Math.max(1, r.height);
    side = r.left > window.innerWidth * 0.2;
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(U.res, w, h);
  };

  const draw = () => {
    const p = prog01;
    const idle = 1 - p * 0.85;
    for (let i = 0; i < N; i++) {
      const b = BLOCKS[i];
      const e = ease(clamp01((p - i * 0.035) / 0.68));
      const fl = Math.sin(time * 0.9 + b.phase) * 0.07 * idle;
      const fl2 = Math.cos(time * 0.7 + b.phase * 1.3) * 0.05 * idle;
      pos[i * 3] = b.ap[0] + (b.bp[0] - b.ap[0]) * e + fl2;
      pos[i * 3 + 1] = b.ap[1] + (b.bp[1] - b.ap[1]) * e + fl;
      pos[i * 3 + 2] = b.ap[2] + (b.bp[2] - b.ap[2]) * e;
      size[i * 3] = b.as[0] + (b.bs[0] - b.as[0]) * e;
      size[i * 3 + 1] = b.as[1] + (b.bs[1] - b.as[1]) * e;
      size[i * 3 + 2] = b.as[2] + (b.bs[2] - b.as[2]) * e;
      const k = 1 - e;
      rotT(
        (b.ar[0] + time * b.spin[0]) * k,
        (b.ar[1] + time * b.spin[1]) * k,
        (b.ar[2] + time * b.spin[2]) * k,
        rots,
        i * 9
      );
    }
    const settle = ease(clamp01((p - 0.1) / 0.8));
    const gx = (-0.12 - Math.sin(time * 0.21) * 0.05 * (1 - settle)) * (1 - settle) + -0.26 * settle + py * 0.16;
    const gy = Math.sin(time * 0.17) * 0.35 * (1 - settle) + 0.42 * settle + px * 0.22;
    rot(gx, gy, group);
    const fit = aspect < 1 ? 1.95 / aspect : 2.05 / Math.min(aspect, 1.25);
    const dist = Math.max(6.4, fit / fovT + 0.4) + (side ? settle * 1.3 : 0);
    gl.uniform3fv(U.pos, pos);
    gl.uniform3fv(U.size, size);
    gl.uniformMatrix3fv(U.rot, false, rots);
    gl.uniformMatrix3fv(U.group, false, group);
    gl.uniform1f(U.dist, dist);
    gl.uniform1f(U.fov, fovT);
    gl.uniform1f(U.shift, side ? settle * 0.34 * Math.min(aspect, 1.2) : 0);
    gl.uniform1f(U.edgeAmt, 0.18 + 0.5 * settle);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const loop = (now: number) => {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    prog01 += (target - prog01) * Math.min(1, dt * 6);
    px += (tx - px) * Math.min(1, dt * 3);
    py += (ty - py) * Math.min(1, dt * 3);
    draw();
    if (dt > 0.028) slow++;
    frames++;
    if (frames >= 40) {
      if (slow > 14 && scale > 0.42) {
        scale = Math.max(0.42, scale - 0.12);
        resize();
      }
      slow = 0;
      frames = 0;
    }
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (opts.reduced) {
      draw();
      return;
    }
    if (!raf && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) start();
  });
  io.observe(canvas);

  const ro = new ResizeObserver(() => {
    resize();
    if (opts.reduced) draw();
  });
  ro.observe(canvas);

  const onVis = () => start();
  document.addEventListener("visibilitychange", onVis);

  refreshColors();
  resize();
  start();
  requestAnimationFrame(() => canvas.classList.add("is-on"));

  return {
    setProgress(p) {
      target = clamp01(p);
      if (opts.reduced) {
        prog01 = 1;
        draw();
      }
    },
    setPointer(x, y) {
      tx = x;
      ty = y;
    },
    refreshColors() {
      refreshColors();
      if (opts.reduced) draw();
    },
    destroy() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
