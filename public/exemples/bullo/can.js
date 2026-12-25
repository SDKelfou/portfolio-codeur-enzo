(() => {
  const FLAVORS = {
    peche: { bg: "#ff6a3d", bg2: "#e84f24", ink: "#fff4ea", dark: "#3a1408", n1: "PÊCHE", n2: "ROMARIN", dot: "#ff9a6e", acc: "#ff6a3d", glow: [1, 0.55, 0.35] },
    yuzu: { bg: "#f6c800", bg2: "#e3b000", ink: "#2b2804", dark: "#2b2804", n1: "YUZU", n2: "GINGEMBRE", dot: "#ffe25a", acc: "#e0ac00", glow: [1, 0.86, 0.3] },
    cerise: { bg: "#c8173f", bg2: "#a50f31", ink: "#ffe9ee", dark: "#3d0614", n1: "CERISE", n2: "HIBISCUS", dot: "#e23a62", acc: "#d81f4a", glow: [1, 0.4, 0.55] },
  };
  const body = document.body;
  const picks = Array.from(document.querySelectorAll("[data-pick]"));
  const buyBtn = document.getElementById("buy");
  const buyNote = document.getElementById("buy-note");
  if (buyBtn && buyNote) buyBtn.addEventListener("click", () => (buyNote.hidden = false));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = matchMedia("(pointer: coarse)").matches;

  const view = { x: innerWidth * 0.7, y: innerHeight * 0.5, s: 1, on: false };
  let onFlavor = () => {};
  let burst = () => {};
  const setFlavor = (name) => {
    if (!FLAVORS[name] || body.dataset.flavor === name) return;
    body.dataset.flavor = name;
    picks.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pick === name)));
    onFlavor(name);
    burst(name);
  };
  picks.forEach((b) => b.addEventListener("click", () => setFlavor(b.dataset.pick)));
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => e.isIntersecting && setFlavor(e.target.dataset.flavor)),
    { rootMargin: "-45% 0px -45% 0px" }
  );
  document.querySelectorAll(".flavor[data-flavor]").forEach((el) => io.observe(el));

  const fizz = document.getElementById("fizz");
  if (fizz && !reduced) {
    const fx = fizz.getContext("2d");
    let fw = 0, fh = 0, fd = 1;
    const fsize = () => {
      fd = Math.min(devicePixelRatio || 1, 2);
      fw = innerWidth;
      fh = innerHeight;
      fizz.width = Math.round(fw * fd);
      fizz.height = Math.round(fh * fd);
    };
    fsize();
    addEventListener("resize", fsize);
    let acc = FLAVORS[body.dataset.flavor || "peche"].acc;
    const N = coarse ? 46 : 90;
    const parts = [];
    const pops = [];
    const spawn = (near, b) => {
      const r = 1.5 + Math.pow(Math.random(), 2.2) * 9;
      const p = b || {};
      if (near && view.on) {
        p.x = view.x + (Math.random() - 0.5) * 300 * view.s;
        p.y = view.y + (Math.random() * 0.9 - 0.1) * 300 * view.s;
      } else {
        p.x = Math.random() * fw;
        p.y = fh + 20 + Math.random() * fh * 0.3;
      }
      p.r = r;
      p.v = 28 + r * 9 + Math.random() * 30;
      p.vx = 0;
      p.ph = Math.random() * 6.28;
      p.w = 0.6 + Math.random() * 1.6;
      p.a = 0;
      return p;
    };
    for (let i = 0; i < N; i++) {
      const p = spawn(i % 3 !== 0);
      p.y = Math.random() * fh;
      parts.push(p);
    }
    burst = (name) => {
      acc = FLAVORS[name].acc;
      for (let i = 0; i < (coarse ? 18 : 36); i++) {
        const p = spawn(true);
        p.x = view.x + (Math.random() - 0.5) * 120 * view.s;
        p.y = view.y + (Math.random() - 0.2) * 200 * view.s;
        p.v = 120 + Math.random() * 240;
        p.vx = (Math.random() - 0.5) * 160;
        p.burst = true;
        parts.push(p);
      }
    };
    let mx = -999, my = -999;
    addEventListener("pointermove", (e) => {
      mx = e.clientX;
      my = e.clientY;
    }, { passive: true });
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) return requestAnimationFrame(step);
      fx.setTransform(fd, 0, 0, fd, 0, 0);
      fx.clearRect(0, 0, fw, fh);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.ph += dt * p.w * 2.4;
        p.y -= p.v * dt;
        p.x += p.vx * dt + Math.sin(p.ph) * p.r * 0.9 * dt * 6;
        p.vx *= Math.pow(0.2, dt);
        if (p.burst) p.v = Math.max(40 + p.r * 9, p.v * Math.pow(0.35, dt));
        p.a = Math.min(1, p.a + dt * 2.5);
        const dx = p.x - mx, dy = p.y - my;
        const hitMouse = dx * dx + dy * dy < (p.r + 14) * (p.r + 14);
        if (p.y < -20 || hitMouse) {
          if (hitMouse) pops.push({ x: p.x, y: p.y, r: p.r, t: 0 });
          if (p.burst || parts.length > N) parts.splice(i, 1);
          else spawn(Math.random() < 0.65, p);
          continue;
        }
        const fade = p.a * Math.min(1, p.y / (fh * 0.25));
        fx.globalAlpha = 0.5 * fade;
        fx.beginPath();
        fx.arc(p.x, p.y, p.r, 0, 6.2832);
        fx.fillStyle = "rgba(255,255,255,.07)";
        fx.fill();
        fx.lineWidth = Math.max(1, p.r * 0.16);
        fx.strokeStyle = acc;
        fx.stroke();
        fx.globalAlpha = 0.9 * fade;
        fx.beginPath();
        fx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, Math.max(0.6, p.r * 0.28), 0, 6.2832);
        fx.fillStyle = "#fff";
        fx.fill();
      }
      for (let i = pops.length - 1; i >= 0; i--) {
        const q = pops[i];
        q.t += dt * 3.5;
        if (q.t >= 1) {
          pops.splice(i, 1);
          continue;
        }
        fx.globalAlpha = 0.6 * (1 - q.t);
        fx.lineWidth = 1.2;
        fx.strokeStyle = acc;
        for (let k = 0; k < 6; k++) {
          const a = k * 1.047 + 0.3;
          const r0 = q.r + q.t * 10, r1 = q.r + q.t * 18;
          fx.beginPath();
          fx.moveTo(q.x + Math.cos(a) * r0, q.y + Math.sin(a) * r0);
          fx.lineTo(q.x + Math.cos(a) * r1, q.y + Math.sin(a) * r1);
          fx.stroke();
        }
      }
      fx.globalAlpha = 1;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const canvas = document.getElementById("can");
  const gl = canvas && canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  // Sans carte graphique : une image de la canette, qui suit les sections
  const secours = () => {
    const img = document.createElement("img");
    img.className = "secours";
    img.alt = "";
    const montrer = (n) => (img.src = `secours/${n}.webp`);
    onFlavor = montrer;
    montrer(body.dataset.flavor || "peche");
    const L = [...document.querySelectorAll("[data-can]")];
    const placer = () => {
      let e = L[0], d = Infinity;
      for (const x of L) {
        const r = x.getBoundingClientRect();
        const k = Math.abs(r.top + Math.min(r.height, innerHeight) / 2 - innerHeight / 2);
        if (k < d) (d = k), (e = x);
      }
      const [x, y, s] = (innerWidth < 760 && e.dataset.canM ? e.dataset.canM : e.dataset.can).split(",").map(Number);
      img.style.transform = `translate(${(x * innerWidth) / 2}px, ${(-y * innerHeight) / 2}px) scale(${s})`;
    };
    placer();
    canvas.after(img);
    addEventListener("scroll", placer, { passive: true });
    addEventListener("resize", placer);
  };
  if (!gl) return secours();
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const rname = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : "";
  if (/swiftshader|llvmpipe|software/i.test(rname)) return secours();

  const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform vec3 uC;uniform float uS;uniform mat3 uR;uniform float uPx;uniform float uPix;uniform float uTime;
uniform sampler2D uA;uniform sampler2D uB;uniform float uMix;uniform vec3 uGlow;uniform float uPulse;
out vec4 o;
const float R=.6,H=1.12,Y0=-.93,Y1=.79,TAU=6.2831853;
float rr(float y){
  float t=smoothstep(H-.36,H-.08,y);
  float b=smoothstep(-H+.2,-H+.015,y);
  return R-.1*t-.13*b*b;
}
float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float map(vec3 p){
  float r=rr(p.y)-.02;
  vec2 d=vec2(length(p.xz)-r,abs(p.y)-H+.02);
  float b=(min(max(d.x,d.y),0.)+length(max(d,0.)))*.88-.02;
  vec2 cd=vec2(length(p.xz)-.445,-(p.y-(H-.055)));
  b=max(b,-(min(max(cd.x,cd.y),0.)+length(max(cd,0.))));
  float rim=length(vec2(length(p.xz)-.472,p.y-(H-.028)))-.028;
  vec3 tp=p-vec3(.13,H-.05,0.);
  float tab=sdBox(tp,vec3(.14,.005,.058),.005);
  tab=max(tab,-(length(tp.xz-vec2(.06,0.))-.03));
  return min(min(b,rim),tab);
}
vec3 nrm(vec3 p){const vec2 k=vec2(1,-1);const float h=.0012;return normalize(k.xyy*map(p+k.xyy*h)+k.yyx*map(p+k.yyx*h)+k.yxy*map(p+k.yxy*h)+k.xxx*map(p+k.xxx*h));}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 env(vec3 r){
  float key=exp(-pow((r.x+.5)*2.6,2.))*smoothstep(-.6,.2,r.y)*smoothstep(1.05,.5,r.y);
  float rim=exp(-pow((r.x-.78)*5.,2.))*smoothstep(-.4,.4,r.y);
  float top=smoothstep(.55,1.,r.y);
  float base=.06+.2*smoothstep(-.6,.6,r.y);
  return vec3(base)+vec3(1.,.98,.95)*key*.95+vec3(.9,.95,1.)*rim*.55+vec3(top)*.35;
}
vec3 drops(vec2 s,float sz,float dens){
  vec2 g=s/sz;vec2 id=floor(g);vec2 f=fract(g);
  float h=h21(id);
  if(h<dens)return vec3(0.);
  float h2=h21(id+17.3);float h3=h21(id+3.1);
  vec2 c=vec2(.25+.5*h2,.25+.5*h3);
  float rad=(.12+.22*h*h);
  vec2 dv=(f-c)/rad;dv.y*=.85+.3*h2;
  float l=dot(dv,dv);
  if(l>1.)return vec3(0.);
  return vec3(dv,1.-l);
}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  vec3 ro=vec3(0.,0.,5.);
  vec3 rd=normalize(vec3(uv*.42,-1.));
  vec2 sc=uC.xy/(5.*.42);
  vec2 dv=uv-sc;
  float dl=length(dv*vec2(1.,.8))/(uS*.62);
  float ang0=atan(dv.y,dv.x);
  float rays=.5+.5*sin(ang0*9.+uTime*.25)*sin(ang0*5.-uTime*.18);
  float glow=exp(-dl*dl*1.3)*.2+exp(-dl*2.4)*.07*rays*(1.+uPulse*2.);
  glow*=1.+uPulse*.8;
  glow=clamp(glow,0.,.5);
  vec4 bg=vec4(uGlow*glow,glow);
  vec3 oc=ro-uC;float rad=1.3*uS;
  float bb=dot(oc,rd);float hh=bb*bb-dot(oc,oc)+rad*rad;
  if(hh<0.){o=bg;return;}
  float t=max(0.,-bb-sqrt(hh));float tm=-bb+sqrt(hh);
  float pm=1e3;bool hit=false;vec3 q;
  for(int i=0;i<96;i++){
    q=uR*((ro+rd*t-uC)/uS);
    float d=map(q)*uS;
    if(d<.0004*t){hit=true;break;}
    pm=min(pm,d/t);
    t+=d*.9;
    if(t>tm)break;
  }
  if(!hit){float a=1.-smoothstep(0.,uPx,pm);o=vec4(uGlow*.5*a,a)+bg*(1.-a);return;}
  vec3 nl=nrm(q);
  vec3 v=-rd;
  vec3 L=normalize(vec3(-.55,.55,.65));
  float rq=length(q.xz);
  bool side=abs(nl.y)<.5&&q.y>Y0&&q.y<Y1&&rq>R-.06;
  float ang=atan(q.z,q.x);
  vec3 T=normalize(vec3(-q.z,0.,q.x));
  vec3 col;
  vec3 nO=nl;
  float wet=0.;
  if(side){
    vec2 s=vec2(ang*R,q.y);
    s.y+=.012*sin(s.x*7.);
    vec3 d1=drops(s+vec2(0.,uTime*.004),.075,.38);
    vec3 d2=drops(s*1.0+vec2(3.7,1.3),.03,.45);
    vec3 dd=d1.z>0.?d1:d2*.7;
    if(dd.z>0.){wet=dd.z>0.?1.:0.;nO=normalize(nl+(T*dd.x-vec3(0.,1.,0.)*dd.y)*1.6*sqrt(1.-dd.z+.001)*(1.-dd.z*.4));}
  }
  vec3 n=normalize(transpose(uR)*nO);
  vec3 ng=normalize(transpose(uR)*nl);
  vec3 rf=reflect(rd,n);
  float ndv=max(dot(ng,v),0.);
  float fre=pow(1.-max(dot(n,v),0.),4.);
  float wrap=clamp((dot(n,L)+.35)/1.35,0.,1.);
  vec3 hv=normalize(L+v);
  if(side){
    float u=.5-ang/TAU;
    vec2 tuv=vec2(u,(q.y-Y0)/(Y1-Y0));
    float pxObj=t*uPix/uS;
    float lod=log2(max(1.,pxObj*272./max(ndv,.12)));
    vec3 c=mix(textureLod(uA,tuv,lod).rgb,textureLod(uB,tuv,lod).rgb,uMix);
    c=pow(c,vec3(2.2));
    vec3 lit=c*(.18+.95*wrap);
    float satin=pow(max(dot(n,hv),0.),36.)*.35;
    vec3 refl=env(rf)*(.05+.55*fre);
    col=lit+refl*.6+satin;
    if(wet>0.){
      col*=.9;
      col+=pow(max(dot(n,hv),0.),220.)*1.6+env(rf)*.28;
    }
  }else{
    float br=.5+.5*sin(ang*260.+q.y*9.);
    vec3 al=vec3(.62,.64,.68);
    vec3 e=env(rf);
    col=al*(.08+.3*wrap)+al*e*.95+pow(max(dot(n,hv),0.),70.)*.6;
    col*=.94+.06*br;
    if(q.y>H-.1&&rq<.45)col*=.82;
  }
  float rimL=pow(1.-ndv,2.5)*smoothstep(-.2,.6,dot(ng,normalize(vec3(.8,.3,-.4))));
  col+=uGlow*rimL*.9;
  col=col/(1.+col*.35);
  col=pow(col,vec3(1./2.2));
  o=vec4(col,1.);
}`;
  const sh = (t, src) => {
    const s = gl.createShader(t);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  const fs = sh(gl.FRAGMENT_SHADER, FS);
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  const par = gl.getExtension("KHR_parallel_shader_compile");

  const TW = 1024, TH = 448;
  const texFor = (f, key) => {
    const c = document.createElement("canvas");
    c.width = TW;
    c.height = TH;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, TH);
    g.addColorStop(0, f.bg);
    g.addColorStop(1, f.bg2);
    x.fillStyle = g;
    x.fillRect(0, 0, TW, TH);
    x.fillStyle = f.dot;
    x.globalAlpha = 0.55;
    [[690, 120, 150], [860, 330, 110], [560, 380, 70], [980, 70, 60], [420, 40, 36]].forEach(([cx, cy, r]) => {
      x.beginPath();
      x.arc(cx, cy, r, 0, 6.2832);
      x.fill();
    });
    x.globalAlpha = 1;
    x.fillStyle = f.dark;
    x.fillRect(0, 0, TW, 14);
    x.fillRect(0, TH - 14, TW, 14);
    if ("fontStretch" in x) x.fontStretch = "condensed";
    x.save();
    x.translate(150, TH / 2);
    x.rotate(-Math.PI / 2);
    x.font = '900 200px "Archivo", Arial, sans-serif';
    const w = x.measureText("BULLO").width;
    const k = 380 / w;
    x.font = `900 ${Math.round(200 * k)}px "Archivo", Arial, sans-serif`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = f.ink;
    x.fillText("BULLO", 0, 6);
    x.restore();
    x.fillStyle = f.ink;
    x.textAlign = "left";
    x.textBaseline = "alphabetic";
    if ("fontStretch" in x) x.fontStretch = "normal";
    x.font = '800 76px "Archivo", Arial, sans-serif';
    x.fillText(f.n1, 268, 170);
    x.font = '600 40px "Archivo", Arial, sans-serif';
    x.fillText("& " + f.n2, 270, 218);
    x.fillRect(270, 246, 150, 4);
    x.font = '700 22px "Archivo", Arial, sans-serif';
    x.fillText("SODA PÉTILLANT", 270, 290);
    x.fillText("AUX VRAIS FRUITS", 270, 318);
    x.lineWidth = 4;
    x.strokeStyle = f.ink;
    x.beginPath();
    x.arc(318, 376, 34, 0, 6.2832);
    x.stroke();
    x.textAlign = "center";
    x.font = '800 22px "Archivo", Arial, sans-serif';
    x.fillText("33cl", 318, 384);
    x.textAlign = "left";
    x.fillStyle = f.dark;
    x.globalAlpha = 0.85;
    x.font = '700 18px "Archivo", Arial, sans-serif';
    x.fillText("BRASSÉ À VALMONT · DRÔME", 610, 300);
    x.font = '500 15px "Archivo", Arial, sans-serif';
    ["Eau gazéifiée, jus de " + f.n1.toLowerCase() + " 12 %,", "sucre de canne, infusion de " + f.n2.toLowerCase() + ",", "acidifiant : jus de citron.", "4,2 g de sucre pour 100 ml."].forEach((l, i) => x.fillText(l, 610, 326 + i * 20));
    x.globalAlpha = 1;
    x.fillStyle = "#fff";
    x.fillRect(880, 300, 100, 100);
    x.fillStyle = "#111";
    for (let i = 0, px = 888; px < 972; i++) {
      const w2 = 1 + ((i * 7) % 4);
      x.fillRect(px, 308, w2, 70);
      px += w2 + 2 + ((i * 3) % 3);
    }
    x.font = '500 10px Arial, sans-serif';
    x.fillText("3 760 000 000 00", 888, 392);
    document.querySelectorAll(`.cans [data-f="${key}"] .mini, .cans li[data-f="${key}"] .mini`).forEach((m) => (m.style.backgroundImage = `url(${c.toDataURL("image/webp", 0.85)})`));
    const tx = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tx;
  };

  const ready = () =>
    new Promise((res) => {
      const tick = () => (!par || gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR) ? res() : setTimeout(tick, 40));
      tick();
    });

  Promise.all([ready(), document.fonts ? Promise.all([document.fonts.load('900 100px "Archivo"'), document.fonts.ready]).catch(() => {}) : null]).then(() => {
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      return secours();
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["uRes", "uC", "uS", "uR", "uPx", "uPix", "uTime", "uA", "uB", "uMix", "uGlow", "uPulse"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
    const tex = {};
    Object.keys(FLAVORS).forEach((k) => (tex[k] = texFor(FLAVORS[k], k)));
    gl.uniform1i(U.uA, 0);
    gl.uniform1i(U.uB, 1);

    let cur = body.dataset.flavor || "peche";
    let next = cur;
    let mix = 0;
    let spinGoal = 0;
    const glowNow = FLAVORS[cur].glow.slice();
    let pulse = 0;
    const bindTex = () => {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex[cur]);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tex[next]);
    };
    bindTex();
    onFlavor = (name) => {
      if (mix > 0.5) cur = next;
      next = name;
      mix = 0;
      bindTex();
      spinGoal += Math.PI * 2;
      pulse = 1;
    };

    let scale = 1;
    let W = 1, Hh = 1;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, coarse ? 2 : 1.5) * scale;
      W = Math.round(innerWidth * dpr);
      Hh = Math.round(innerHeight * dpr);
      canvas.width = W;
      canvas.height = Hh;
      gl.viewport(0, 0, W, Hh);
      gl.uniform2f(U.uRes, W, Hh);
      gl.uniform1f(U.uPx, (2 * 0.42) / Hh * 1.4);
      gl.uniform1f(U.uPix, (2 * 0.42) / Hh);
    };
    resize();
    addEventListener("resize", resize);

    const secs = Array.from(document.querySelectorAll("[data-can]"));
    const mobile = () => innerWidth < 800;
    const vals = (el) => (mobile() && el.dataset.canM ? el.dataset.canM : el.dataset.can).split(",").map(Number);
    const target = () => {
      const vh = innerHeight;
      let a = null, b = null, ca = 0, cb = 0;
      for (const el of secs) {
        const r = el.getBoundingClientRect();
        const c = r.top + Math.min(r.height, vh) / 2 - vh / 2;
        if (c <= 0) {
          a = el;
          ca = c;
        } else if (!b) {
          b = el;
          cb = c;
        }
      }
      if (!a) return vals(b);
      if (!b) return vals(a);
      const k = Math.min(1, Math.max(0, -ca / (cb - ca)));
      const e = k * k * (3 - 2 * k);
      const va = vals(a), vb = vals(b);
      return va.map((v, i) => v + (vb[i] - v) * e);
    };

    let px = 0, py = 0, tx = 0, ty = 0;
    addEventListener("pointermove", (e) => {
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });

    let pos = target();
    let spin = 0, spinShow = 0, last = performance.now(), time = 0, slow = 0, frames = 0, intro = reduced ? 1 : 0, lastY = scrollY, sv = 0;
    const R = new Float32Array(9);
    const rot = (ax, ay, az) => {
      const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
      const m = [
        cy * cz, cy * sz, -sy,
        sx * sy * cz - cx * sz, sx * sy * sz + cx * cz, sx * cy,
        cx * sy * cz + sx * sz, cx * sy * sz - sx * cz, cx * cy,
      ];
      R[0] = m[0]; R[1] = m[3]; R[2] = m[6];
      R[3] = m[1]; R[4] = m[4]; R[5] = m[7];
      R[6] = m[2]; R[7] = m[5]; R[8] = m[8];
    };
    const ease = (k) => 1 - Math.pow(1 - k, 4);

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) {
        requestAnimationFrame(frame);
        return;
      }
      time += dt;
      intro = Math.min(1, intro + dt / 1.6);
      const tg = target();
      pos = pos.map((v, i) => v + (tg[i] - v) * Math.min(1, dt * 3));
      px += (tx - px) * Math.min(1, dt * 3);
      py += (ty - py) * Math.min(1, dt * 3);
      const dy = scrollY - lastY;
      lastY = scrollY;
      sv += (dy * 0.004 - sv) * Math.min(1, dt * 6);
      spin += sv;
      spin += (Math.round(spin / (Math.PI * 2)) * Math.PI * 2 - spin) * Math.min(1, dt * 0.9);
      spinShow += (spinGoal - spinShow) * Math.min(1, dt * 2.6);
      pulse *= Math.pow(0.03, dt);
      if (mix < 1) {
        mix = Math.min(1, mix + dt * 1.4);
        if (mix >= 1) {
          cur = next;
          mix = 0;
          bindTex();
        }
      }
      const ie = ease(intro);
      const aspect = innerWidth / innerHeight;
      const ext = 0.42 * 5;
      const cx = pos[0] * aspect * ext;
      const cy = pos[1] * ext + Math.sin(time * 1.1) * 0.035 - (1 - ie) * 1.2;
      const sc = pos[2] * (0.7 + 0.3 * ie) * (1 + Math.sin(pulse * Math.PI) * 0.05);
      rot(-0.12 + py * 0.1 - sv * 2, -0.3 + (reduced ? 0 : Math.sin(time * 0.38) * 0.7) + spin + spinShow + px * 0.35 + (1 - ie) * 3, 0.16 + Math.sin(time * 0.7) * 0.04 - px * 0.05);
      gl.uniformMatrix3fv(U.uR, false, R);
      gl.uniform3f(U.uC, cx, cy, 0);
      gl.uniform1f(U.uS, sc);
      gl.uniform1f(U.uMix, mix);
      gl.uniform1f(U.uTime, time);
      const gt = FLAVORS[next].glow;
      for (let i = 0; i < 3; i++) glowNow[i] += (gt[i] - glowNow[i]) * Math.min(1, dt * 2.5);
      gl.uniform3fv(U.uGlow, glowNow);
      gl.uniform1f(U.uPulse, Math.sin(Math.min(1, pulse) * Math.PI) * pulse);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      view.x = innerWidth / 2 + (cx / ext) * (innerHeight / 2);
      view.y = innerHeight / 2 - (cy / ext) * (innerHeight / 2);
      view.s = sc * (innerHeight / 900);
      view.on = true;
      if (dt > 0.026) slow++;
      if (++frames >= 45) {
        if (slow > 18 && scale > 0.6) {
          scale -= 0.12;
          resize();
        }
        slow = 0;
        frames = 0;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame((n) => {
      last = n;
      canvas.classList.add("on");
      frame(n);
    });
  });
})();
