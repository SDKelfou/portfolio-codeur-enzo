async function Tissu(canvas, opts) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const buf = await fetch(opts.mesh).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)));
  const [nV, nT, nL, nR, nRT] = new Uint32Array(buf, 0, 5);
  let at = 20;
  const take = (T, n) => { const a = new T(buf.slice(at, at + n * T.BYTES_PER_ELEMENT)); at += n * T.BYTES_PER_ELEMENT; return a; };
  const loopLen = take(Uint32Array, nL), loopAll = take(Uint16Array, loopLen.reduce((a, b) => a + b, 0));
  const rest = Float32Array.from(take(Int16Array, nV * 3), (v) => v / 20000), uv = Float32Array.from(take(Int16Array, nV * 2), (v) => v / 20000);
  const tri = take(Uint16Array, nT * 3), ribP = Float32Array.from(take(Int16Array, nR * 3), (v) => v / 20000), ribT = take(Uint16Array, nRT * 3);
  const front = take(Uint8Array, nV), seam = take(Uint8Array, nV), ao = take(Uint8Array, nV), inner = take(Uint8Array, nV), ribAO = take(Uint8Array, nR);

  const near = Array.from({ length: nV }, () => new Map());
  for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) {
    const a = tri[t * 3 + k], b = tri[t * 3 + ((k + 1) % 3)], c = tri[t * 3 + ((k + 2) % 3)];
    const lo = Math.min(a, b), hi = Math.max(a, b);
    near[lo].has(hi) ? near[lo].get(hi).push(c) : near[lo].set(hi, [c]);
  }
  const link = [];
  near.forEach((m, a) => m.forEach((o, b) => { link.push([a, b, 0.5]); if (o.length === 2) link.push([o[0], o[1], 0.16]); }));
  for (let i = link.length - 1; i > 0; i--) { const j = (i * 7919 + 13) % (i + 1); [link[i], link[j]] = [link[j], link[i]]; }
  const nE = link.length, ea = new Uint16Array(nE), eb = new Uint16Array(nE), el0 = new Float32Array(nE), ek = new Float32Array(nE);
  link.forEach(([a, b, k], i) => { ea[i] = a; eb[i] = b; ek[i] = k; el0[i] = Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]); });

  const hold = new Float32Array(nV), free = new Float32Array(nV);
  for (let i = 0; i < nV; i++) {
    const x = Math.abs(rest[i * 3]), z = rest[i * 3 + 2];
    const top = Math.max(0, Math.min(1, (z - 0.12 - Math.max(0, x - 0.2) * 0.1) / 0.24)) * Math.max(0, Math.min(1, (0.4 - x) / 0.16));
    const s = top * top * (3 - 2 * top);
    hold[i] = 0.018 + s * 0.6;
    free[i] = 1 - s;
  }

  const rings = [];
  let from = 0;
  loopLen.forEach((n) => {
    const l = loopAll.subarray(from, from + n);
    from += n;
    let z = 0, x = 0;
    l.forEach((i) => { z += rest[i * 3 + 2] / n; x += rest[i * 3] / n; });
    if (z > 0.3 && Math.abs(x) < 0.06) return;
    rings.push(l);
  });
  const nLip = rings.reduce((a, l) => a + l.length, 0), lip = new Uint16Array(nLip), into = new Uint16Array(nLip);
  const total = nV + nLip * 2 + nR, idx = [];
  let q = 0;
  const onEdge = new Set(rings.flatMap((l) => [...l]));
  const around = Array.from({ length: nV }, () => []);
  near.forEach((m, a) => m.forEach((_, b) => { around[a].push(b); around[b].push(a); }));
  rings.forEach((l) => {
    const s = q, n = l.length;
    l.forEach((i) => {
      lip[q] = i;
      let g = i;
      for (let h = 0; h < 2; h++) g = around[g].filter((k) => !onEdge.has(k)).sort((a, b) => Math.hypot(rest[b * 3] - rest[i * 3], rest[b * 3 + 1] - rest[i * 3 + 1], rest[b * 3 + 2] - rest[i * 3 + 2]) - Math.hypot(rest[a * 3] - rest[i * 3], rest[a * 3 + 1] - rest[i * 3 + 1], rest[a * 3 + 2] - rest[i * 3 + 2]))[0] ?? g;
      into[q++] = g;
    });
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, a = l[k], b = l[m], c = nV + s + k, d = nV + s + m, e = c + nLip, f = d + nLip;
      idx.push(a, b, d, a, d, c, c, d, f, c, f, e);
    }
  });
  const base = nV + nLip * 2;
  const index = new Uint16Array(nT * 3 + idx.length + nRT * 3);
  index.set(tri);
  index.set(idx, nT * 3);
  ribT.forEach((v, i) => (index[nT * 3 + idx.length + i] = v + base));

  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), info = new Float32Array(total * 4), look = new Float32Array(total * 3);
  for (let i = 0; i < total; i++) {
    const s = i < nV ? i : i < base ? (i < nV + nLip ? lip[i - nV] : into[i - nV - nLip]) : -1;
    if (s >= 0) {
      const rim = i >= nV;
      info.set([uv[s * 2], uv[s * 2 + 1], rim ? 0 : front[s] ? 1 : -1, seam[s] && !rim ? 1 : 0], i * 4);
      look.set([(rim ? inner[s] * (i < nV + nLip ? 1.2 : 0.8) : ao[s]) / 255, inner[s] / 255, Math.atan2(rest[s * 3 + 1], rest[s * 3])], i * 3);
    } else {
      const r = i - base;
      info.set([ribP[r * 3] + 0.5, ribP[r * 3 + 2] + 0.5, 0, 0], i * 4);
      look.set([ribAO[r] / 255, ribAO[r] / 255, 0], i * 3);
    }
  }
  const ribN = new Float32Array(nR * 3);
  const normals = (p, t, n, out) => {
    out.fill(0, 0, n * 3);
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      out[a] += x; out[a + 1] += y; out[a + 2] += z; out[b] += x; out[b + 1] += y; out[b + 2] += z; out[c] += x; out[c + 1] += y; out[c + 2] += z;
    }
    for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; out[i] /= l; out[i + 1] /= l; out[i + 2] /= l; }
  };
  normals(ribP, ribT, nR, ribN);

  const x = Float32Array.from(rest), old = Float32Array.from(rest);
  const VIEW = 1.62, MID = -0.07, FAR = 8;
  let angle = 0, spin = 0, drag = null, grab = null, time = 0, turned = 0;
  const api = { scroll: 0, get angle() { return angle; }, color: null, shake: 0 };
  const calm = opts.reduce;

  const step = (want) => {
    const c = Math.cos(want), s = Math.sin(want), wind = calm ? 0 : 0.00006;
    time += 1 / 60;
    for (let i = 0; i < nV; i++) {
      const j = i * 3, rx = rest[j], ry = rest[j + 1], tx = rx * c - ry * s, ty = rx * s + ry * c, tz = rest[j + 2], k = calm ? 1 : hold[i], f = free[i];
      const vx = (x[j] - old[j]) * 0.965, vy = (x[j + 1] - old[j + 1]) * 0.965, vz = (x[j + 2] - old[j + 2]) * 0.955;
      old[j] = x[j]; old[j + 1] = x[j + 1]; old[j + 2] = x[j + 2];
      const w = Math.sin(time * 1.7 + rx * 5 + tz * 4) * wind * f;
      x[j] += vx + (tx - x[j]) * k + w;
      x[j + 1] += vy + (ty - x[j + 1]) * k + w * 1.6;
      x[j + 2] += vz + (tz - x[j + 2]) * k;
    }
    if (grab) for (const [i, w, ox, oy, oz] of grab.set) {
      const j = i * 3;
      x[j] += (ox + grab.x - x[j]) * w; x[j + 1] += (oy - x[j + 1]) * w * 0.4; x[j + 2] += (oz + grab.z - x[j + 2]) * w;
    }
    if (!calm) for (let n = 0; n < 4; n++) for (let e = 0; e < nE; e++) {
      const a = ea[e] * 3, b = eb[e] * 3, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, m = ((l - el0[e]) / l) * ek[e];
      const wa = free[ea[e]] + 0.02, wb = free[eb[e]] + 0.02, sum = wa + wb, ma = (m * wa) / sum, mb = (m * wb) / sum;
      x[a] += dx * ma; x[a + 1] += dy * ma; x[a + 2] += dz * ma; x[b] -= dx * mb; x[b + 1] -= dy * mb; x[b + 2] -= dz * mb;
    }
    for (let i = 0; i < nV; i++) {
      const j = i * 3, lx = x[j] * c + x[j + 1] * s, ly = -x[j] * s + x[j + 1] * c;
      if (x[j + 2] > 0.25) continue;
      const d = (lx * lx) / 0.0729 + (ly * ly) / 0.0256;
      if (d < 1 && d > 1e-4) { const m = 1 / Math.sqrt(d) - 1, qx = lx * m, qy = ly * m; x[j] += qx * c - qy * s; x[j + 1] += qx * s + qy * c; }
    }
  };
  const build = (want) => {
    pos.set(x);
    normals(pos, tri, nV, nor);
    for (let i = 0; i < nLip; i++) {
      const a = lip[i] * 3, b = into[i] * 3, o = (nV + i) * 3, p = o + nLip * 3;
      for (let k = 0; k < 3; k++) {
        pos[o + k] = pos[a + k] - nor[a + k] * 0.008;
        pos[p + k] = pos[b + k] - nor[b + k] * 0.011;
        nor[p + k] = -nor[b + k];
        nor[o + k] = pos[a + k] - pos[b + k];
      }
      const l = Math.hypot(nor[o], nor[o + 1], nor[o + 2]) || 1;
      nor[o] /= l; nor[o + 1] /= l; nor[o + 2] /= l;
    }
    const c = Math.cos(want), s = Math.sin(want);
    for (let i = 0; i < nR; i++) {
      const o = (base + i) * 3, r = i * 3;
      pos[o] = ribP[r] * c - ribP[r + 1] * s; pos[o + 1] = ribP[r] * s + ribP[r + 1] * c; pos[o + 2] = ribP[r + 2];
      nor[o] = ribN[r] * c - ribN[r + 1] * s; nor[o + 1] = ribN[r] * s + ribN[r + 1] * c; nor[o + 2] = ribN[r + 2];
    }
  };

  const VS = `#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 i;layout(location=3) in vec3 l;
uniform mat4 uV,uL;out vec3 vP,vN,vK;out vec4 vI,vS;
void main(){vP=p;vN=n;vI=i;vK=l;vS=uL*vec4(p+n*.006,1.);gl_Position=uV*vec4(p,1.);}`;
  const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vP,vN,vK;in vec4 vI,vS;out vec4 o;
uniform vec3 uC,uD;uniform float uM;uniform sampler2D uA,uB;uniform sampler2DShadow uS;uniform vec3 uE;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec4 dec(sampler2D t,vec2 q){vec2 g=(q-vec2(.3418,.3848))/vec2(.3174,.3418);if(g.x<0.||g.y<0.||g.x>1.||g.y>1.)return vec4(0.);return texture(t,vec2(g.x,1.-g.y));}
void main(){
  bool f=gl_FrontFacing;vec3 N=normalize(vN);if(!f&&abs(vI.z)>.5)N=-N;bool ins=!f&&abs(vI.z)>.5;
  vec2 w=vec2(vI.z>0.?vI.x:-vI.x,vI.y)*vec2(150.,150.);
  float fw=max(length(dFdx(w)),length(dFdy(w))),kn=smoothstep(.9,.25,fw);
  float rib=(sin(w.x*6.283)*.5+.5)*(.6+.4*sin(w.y*6.283+sin(w.x*3.1416)*2.));
  float wk=ns(vI.xy*9.)+.5*ns(vI.xy*21.);
  vec3 dp=vec3(dFdx(wk),dFdy(wk),0.);N=normalize(N+(cross(dFdy(vP),N)*dp.x+cross(N,dFdx(vP))*dp.y)/max(1e-8,abs(dot(cross(dFdx(vP),dFdy(vP)),N)))*.0035);
  vec3 V=normalize(uE-vP),K=normalize(vec3(-.62,-.62,.48)),R=normalize(vec3(.85,-.3,.35)),T=normalize(vec3(.1,.8,.6));
  float occ=ins?vK.y:vK.x;occ=mix(occ,1.,.12);
  float sh=0.;vec3 sc=vS.xyz*.5+.5;for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++)sh+=texture(uS,vec3(sc.xy+vec2(a,b)*.0016,sc.z-.004));sh/=25.;
  float kd=max(0.,(dot(N,K)+.18)/1.18)*mix(.12,1.,sh),rd=max(0.,(dot(N,R)+.3)/1.3),bd=max(0.,dot(N,T));
  vec3 L=vec3(1.,.985,.96)*kd*.72+vec3(.9,.95,1.)*rd*.16*occ+vec3(1.)*bd*.16*occ+mix(vec3(.62,.70,.80),vec3(.95,.97,1.),N.z*.5+.5)*.36*occ;
  vec3 c=mix(uC,uD,uM);
  if(!ins&&abs(vI.z)>.5){vec2 q=vI.z>0.?vI.xy*.8+vec2(.1,.02):vec2(1.-vI.x,vI.y);vec4 a=dec(uA,q),b=dec(uB,q);vec4 d=mix(a,b,uM);if(d.a>.001)c=mix(c,pow(d.rgb/d.a,vec3(2.2)),d.a*.97);}
  c*=1.-.10*(1.-rib)*kn;if(abs(vI.z)>.5){float e=vI.y+.06,m=dot(vec2(abs(vI.x-.5)-.475,vI.y-.6),vec2(.785,-.62))+.034;if(abs(vI.x-.5)<.38)m=1.;float b=max(fwidth(vI.y),.0008);float st=max(1.-smoothstep(b,b*2.2,abs(e-.028)),1.-smoothstep(b,b*2.2,abs(e-.036)));st=max(st,1.-smoothstep(b,b*2.2,abs(m)));c*=1.-.2*st;}
  if(ins)c*=.86;
  float fr=pow(1.-max(0.,dot(N,V)),3.);
  vec3 r=c*L+mix(c,vec3(1.),.35)*fr*.10*occ;
  r=mix(r,r/(1.+max(vec3(0.),r-.82)),1.);
  o=vec4(pow(clamp(r,0.,1.),vec3(1./2.2)),1.);
}`;
  const VD = "#version 300 es\nlayout(location=0) in vec3 p;uniform mat4 uL;void main(){gl_Position=uL*vec4(p,1.);}", FD = "#version 300 es\nprecision lowp float;void main(){}";
  const prog = (v, f) => {
    const P = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(P, h); });
    gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error("tissu");
    return P;
  };
  const main = prog(VS, FS), deep = prog(VD, FD), U = (n) => gl.getUniformLocation(main, n);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const attr = (loc, n, data, use) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); return b; };
  const bP = attr(0, 3, pos, gl.DYNAMIC_DRAW), bN = attr(1, 3, nor, gl.DYNAMIC_DRAW);
  attr(2, 4, info, gl.STATIC_DRAW);
  attr(3, 3, look, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);

  const SZ = 1024, shade = gl.createTexture(), fbo = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, shade);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0);
  gl.drawBuffers([gl.NONE]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const lightMat = (() => {
    const d = [-0.62, -0.62, 0.48], l = Math.hypot(...d), z = d.map((v) => v / l), r = [-z[1], z[0], 0], rl = Math.hypot(...r), a = r.map((v) => v / rl), b = [z[1] * a[2] - z[2] * a[1], z[2] * a[0] - z[0] * a[2], z[0] * a[1] - z[1] * a[0]], k = 1 / 0.8;
    return new Float32Array([a[0] * k, b[0] * k, -z[0] * 0.6, 0, a[1] * k, b[1] * k, -z[1] * 0.6, 0, a[2] * k, b[2] * k, -z[2] * 0.6, 0, 0, 0, 0, 1]);
  })();
  let W = 1, H = 1, viewW = VIEW;
  const viewMat = () => {
    const f = FAR / (VIEW / 2), fx = f * (H / W), n = FAR - 1.5, m = FAR + 1.5, A = (m + n) / (m - n), B = (-2 * m * n) / (m - n);
    return new Float32Array([fx, 0, 0, 0, 0, 0, A, 1, 0, f, 0, 0, 0, -f * MID, A * FAR + B, FAR]);
  };
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, innerWidth < 800 ? 1.75 : 2);
    W = canvas.width = Math.max(1, Math.round(canvas.clientWidth * d));
    H = canvas.height = Math.max(1, Math.round(canvas.clientHeight * d));
    viewW = (VIEW * W) / H;
  };
  size();
  new ResizeObserver(size).observe(canvas);

  const print = await Promise.all(opts.colors.map(async (c) => {
    const i = new Image();
    i.src = c.print;
    await i.decode();
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }));
  const lin = opts.colors.map((c) => [1, 3, 5].map((k) => Math.pow(parseInt(c.hex.slice(k, k + 2), 16) / 255, 2.2)));
  let cA = 0, cB = 0, mix = 1;
  api.color = (i) => { if (i === cB) return; cA = mix > 0.5 ? cB : cA; cB = i; mix = 0; };

  const toWorld = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width - 0.5) * viewW, MID + (0.5 - (e.clientY - r.top) / r.height) * VIEW]; };
  canvas.style.touchAction = "pan-y";
  canvas.addEventListener("pointerdown", (e) => {
    const [px, pz] = toWorld(e);
    let best = -1, y = 9;
    for (let i = 0; i < nV; i++) if (Math.hypot(x[i * 3] - px, x[i * 3 + 2] - pz) < 0.035 && x[i * 3 + 1] < y) { y = x[i * 3 + 1]; best = i; }
    drag = e.clientX;
    spin = 0;
    canvas.setPointerCapture(e.pointerId);
    if (best < 0 || calm) return;
    const set = [];
    for (let i = 0; i < nV; i++) { const d = Math.hypot(x[i * 3] - x[best * 3], x[i * 3 + 1] - x[best * 3 + 1], x[i * 3 + 2] - x[best * 3 + 2]); if (d < 0.07 && free[i] > 0.15) set.push([i, 0.55 * (1 - d / 0.07) * free[i], x[i * 3], x[i * 3 + 1], x[i * 3 + 2]]); }
    grab = { px, pz, x: 0, z: 0, set };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (drag === null) return;
    const turn = ((e.clientX - drag) / canvas.clientWidth) * 3.4;
    drag = e.clientX;
    spin = turn;
    turned += turn;
    if (!grab) return;
    const [px, pz] = toWorld(e), dx = px - grab.px, dz = pz - grab.pz, l = Math.hypot(dx, dz) || 1, m = (0.2 * Math.tanh(l / 0.26)) / l;
    grab.x = dx * m;
    grab.z = dz * m;
  });
  ["pointerup", "pointercancel"].forEach((t) => canvas.addEventListener(t, () => { drag = null; grab = null; }));

  let last = performance.now(), late = 0, seen = true, cur = api.scroll, passes = 1, heavy = 0;
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(canvas);
  const paint = () => {
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferSubData(gl.ARRAY_BUFFER, 0, nor);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(deep);
    gl.uniformMatrix4fv(gl.getUniformLocation(deep, "uL"), false, lightMat);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(main);
    gl.uniformMatrix4fv(U("uV"), false, viewMat()); gl.uniformMatrix4fv(U("uL"), false, lightMat);
    gl.uniform3fv(U("uC"), lin[cA]); gl.uniform3fv(U("uD"), lin[cB]); gl.uniform1f(U("uM"), mix); gl.uniform3f(U("uE"), 0, -FAR, MID);
    [print[cA], print[cB], shade].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U(["uA", "uB", "uS"][i]), i); });
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
  };
  const frame = (now) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!seen || document.hidden) return;
    late = Math.min(late + dt, 0.034);
    mix = Math.min(1, mix + dt * 2.2);
    while (late >= 1 / 60 - 1e-4) {
      late -= 1 / 60;
      if (drag === null) { turned += spin; spin *= 0.955; }
      cur = api.scroll;
      const want = turned + cur, gap = Math.max(-0.16, Math.min(0.16, want - angle));
      angle += Math.abs(want - angle) > 2 ? want - angle : gap;
      step(angle);
    }
    build(angle);
    paint();
  };
  angle = opts.start || 0;
  api.scroll = angle;
  for (let i = 0; i < nV; i++) { const j = i * 3, c = Math.cos(angle), s = Math.sin(angle); old[j] = x[j] = rest[j] * c - rest[j + 1] * s; old[j + 1] = x[j + 1] = rest[j] * s + rest[j + 1] * c; }
  requestAnimationFrame(frame);
  return api;
}
