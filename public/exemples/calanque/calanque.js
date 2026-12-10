(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.getElementById("water");
  const hero = document.querySelector(".hero");
  const gl = canvas && canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });

  if (gl) {
    const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
    const FS = `precision highp float;
uniform vec2 uRes;uniform float uT;uniform vec4 uR[10];uniform float uAsp;
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float height(vec2 q){
  float t=uT;
  float h=sin(q.x*7.+t*1.3)*.25+sin(q.y*9.-t*1.1)*.2+sin((q.x+q.y)*12.+t*1.7)*.12+sin((q.x*1.3-q.y)*17.-t*2.1)*.06;
  h*=.018;
  for(int i=0;i<10;i++){
    vec4 r=uR[i];
    float a=t-r.z;
    if(a<0.||a>5.)continue;
    float d=length(q-r.xy);
    float front=a*.32;
    float m=1.-smoothstep(front-.1,front,d);
    h+=r.w*.028*sin(d*52.-a*15.)*exp(-a*1.)*exp(-d*3.2)*m;
  }
  return h;
}
float caustic(vec2 uv,float t){
  vec2 p=mod(uv*6.2831853,6.2831853)-250.;
  vec2 i=p;float c=1.;float inten=.005;
  for(int n=0;n<5;n++){
    float tt=t*(1.-(3.5/float(n+1)));
    i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
    c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));
  }
  c/=5.;c=1.17-pow(c,1.4);
  return pow(abs(c),8.);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 q=vec2(uv.x*uAsp,uv.y);
  float e=.0025;
  float dx=(height(q+vec2(e,0.))-height(q-vec2(e,0.)))/(2.*e);
  float dy=(height(q+vec2(0.,e))-height(q-vec2(0.,e)))/(2.*e);
  vec3 n=normalize(vec3(-dx,-dy,1.));
  vec2 f=q+n.xy*.042;
  vec2 g=f/.055;
  vec2 id=floor(g);vec2 fr=fract(g);
  float tile=smoothstep(0.,.07,fr.x)*smoothstep(1.,.93,fr.x)*smoothstep(0.,.07,fr.y)*smoothstep(1.,.93,fr.y);
  vec3 tc=mix(vec3(.09,.58,.69),vec3(.13,.67,.78),hsh(id));
  vec3 col=mix(vec3(.62,.88,.9),tc,tile);
  float lx=uAsp*.74;
  float lane=step(abs(f.x-lx),.022)*step(.1,f.y)*step(f.y,.86);
  lane=max(lane,step(abs(f.y-.86),.022)*step(abs(f.x-lx),.1));
  col=mix(col,vec3(.03,.17,.32),lane*.92*smoothstep(.8,1.2,uAsp));
  col*=.55+.5*uv.y;
  float c=caustic(f*1.15,uT*.55);
  col+=vec3(.85,1.,1.)*c*(.6+.45*uv.y);
  vec3 L=normalize(vec3(-.45,.55,.7));
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float s=max(dot(n,H),0.);
  col+=vec3(1.)*(pow(s,160.)*.9+pow(s,1400.)*1.6);
  col=mix(col,vec3(.8,.95,1.),min(.28,.05+(1.-n.z)*3.));
  float v=length(uv-vec2(.5,.55));
  col*=1.-.42*pow(v*1.25,2.2);
  gl_FragColor=vec4(col,1.);
}`;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      hero.classList.add("no-gl");
    } else {
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const U = {};
      ["uRes", "uT", "uR", "uAsp"].forEach((k) => (U[k] = gl.getUniformLocation(prog, k)));
      const rip = new Float32Array(40).fill(-99);
      let ri = 0;
      let time = 0;
      let w = 0, h = 0, asp = 1;
      const coarse = matchMedia("(pointer: coarse)").matches;
      let scale = coarse ? 0.7 : 0.85;
      const size = () => {
        const r = canvas.getBoundingClientRect();
        const dpr = Math.min(devicePixelRatio || 1, 1.5) * scale;
        w = Math.max(1, Math.round(r.width * dpr));
        h = Math.max(1, Math.round(r.height * dpr));
        asp = r.width / Math.max(1, r.height);
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      };
      const drop = (x, y, amp) => {
        rip[ri * 4] = x;
        rip[ri * 4 + 1] = y;
        rip[ri * 4 + 2] = time;
        rip[ri * 4 + 3] = amp;
        ri = (ri + 1) % 10;
      };
      const draw = () => {
        gl.uniform2f(U.uRes, w, h);
        gl.uniform1f(U.uT, time);
        gl.uniform1f(U.uAsp, asp);
        gl.uniform4fv(U.uR, rip);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      size();
      addEventListener("resize", () => { size(); if (reduced) draw(); });
      let lastDrop = 0, lx = -1, ly = -1, idle = 0;
      const toQ = (e) => {
        const r = canvas.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * asp, 1 - (e.clientY - r.top) / r.height];
      };
      hero.addEventListener("pointermove", (e) => {
        if (reduced) return;
        const d = Math.hypot(e.clientX - lx, e.clientY - ly);
        if (time - lastDrop > 0.09 && d > 14) {
          const [x, y] = toQ(e);
          drop(x, y, 0.55);
          lastDrop = time;
          lx = e.clientX;
          ly = e.clientY;
          idle = 0;
          hero.classList.add("touched");
        }
      });
      hero.addEventListener("pointerdown", (e) => {
        if (reduced || e.target.closest("a,button")) return;
        const [x, y] = toQ(e);
        drop(x, y, 0.9);
        idle = 0;
        hero.classList.add("touched");
      });
      if (reduced) {
        time = 4;
        draw();
      } else {
        let vis = true, raf = 0, prev = performance.now(), slow = 0, frames = 0, nextRain = 1;
        new IntersectionObserver(([en]) => {
          vis = en.isIntersecting;
          if (vis && !raf) { prev = performance.now(); raf = requestAnimationFrame(loop); }
        }).observe(hero);
        function loop(now) {
          const dt = Math.min(0.05, (now - prev) / 1000);
          prev = now;
          time += dt;
          idle += dt;
          if (time > nextRain && idle > 2) {
            drop(Math.random() * asp, 0.15 + Math.random() * 0.75, 0.5);
            nextRain = time + 1.6 + Math.random() * 1.6;
          }
          draw();
          if (dt > 0.03) slow++;
          if (++frames >= 60) {
            if (slow > 20 && scale > 0.5) { scale -= 0.1; size(); }
            slow = 0;
            frames = 0;
          }
          raf = vis ? requestAnimationFrame(loop) : 0;
        }
        raf = requestAnimationFrame(loop);
      }
      requestAnimationFrame(() => hero.classList.add("on"));
    }
  } else if (hero) {
    hero.classList.add("no-gl");
  }

  const form = document.getElementById("sim");
  if (!form) return;
  const len = document.getElementById("len");
  const wid = document.getElementById("wid");
  const lenO = document.getElementById("len-o");
  const widO = document.getElementById("wid-o");
  const pool = document.getElementById("pool");
  const plage = document.getElementById("plage");
  const dim = document.getElementById("dim");
  const price = document.getElementById("price");
  const meta = document.getElementById("meta");
  const RATE = { rect: 1100, couloir: 1250, libre: 1450 };
  const eur = (n) => n.toLocaleString("fr-FR") + " €";
  let shown = [0, 0];
  let anim = 0;
  const rr = (x, y, w2, h2, r) => `M${x + r} ${y}H${x + w2 - r}Q${x + w2} ${y} ${x + w2} ${y + r}V${y + h2 - r}Q${x + w2} ${y + h2} ${x + w2 - r} ${y + h2}H${x + r}Q${x} ${y + h2} ${x} ${y + h2 - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  const kidney = (x, y, w2, h2) => {
    const k = (a, b) => `${(x + a * w2).toFixed(1)} ${(y + b * h2).toFixed(1)}`;
    return `M${k(0.12, 0.1)}C${k(0.35, -0.05)} ${k(0.55, 0.28)} ${k(0.75, 0.08)}C${k(0.95, -0.08)} ${k(1.06, 0.55)} ${k(0.9, 0.85)}C${k(0.76, 1.08)} ${k(0.3, 1.05)} ${k(0.1, 0.9)}C${k(-0.06, 0.76)} ${k(-0.06, 0.22)} ${k(0.12, 0.1)}Z`;
  };
  const update = () => {
    const shape = form.shape.value;
    if (shape === "couloir") {
      if (Number(len.value) < 10) len.value = 10;
      if (Number(wid.value) > 3) wid.value = 2.5;
    }
    const L = Number(len.value);
    const W = Number(wid.value);
    lenO.textContent = `${L} m`;
    widO.textContent = `${String(W).replace(".", ",")} m`;
    const s = 19;
    const pw = L * s, ph = W * s;
    const x = 170 - pw / 2, y = 98 - ph / 2;
    pool.setAttribute("d", shape === "libre" ? kidney(x, y, pw, ph) : rr(x, y, pw, ph, shape === "couloir" ? 4 : 8));
    const opts = Array.from(form.querySelectorAll(".opts input:checked"));
    const hasPlage = opts.some((o) => o.dataset.p === "5200");
    plage.setAttribute("d", hasPlage ? pool.getAttribute("d") : "");
    dim.textContent = `${L} m × ${String(W).replace(".", ",")} m`;
    const area = L * W;
    const base = 9000 + area * RATE[shape];
    const extra = opts.reduce((a, o) => a + Number(o.dataset.p), 0);
    const lo = Math.round((base * 0.92 + extra) / 500) * 500;
    const hi = Math.round((base * 1.12 + extra) / 500) * 500;
    meta.textContent = `≈ ${Math.round(area * 1.45)} m³ d'eau · ${6 + Math.round(area / 12)} semaines de chantier`;
    const from = shown.slice();
    const t0 = performance.now();
    cancelAnimationFrame(anim);
    const step = (t) => {
      const k = reduced ? 1 : Math.min(1, (t - t0) / 450);
      const e = 1 - Math.pow(1 - k, 3);
      shown = [from[0] + (lo - from[0]) * e, from[1] + (hi - from[1]) * e];
      price.textContent = `${eur(Math.round(shown[0] / 100) * 100)} – ${eur(Math.round(shown[1] / 100) * 100)}`;
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  };
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  update();
  document.getElementById("ask").addEventListener("click", (e) => {
    document.getElementById("note").hidden = false;
    e.currentTarget.textContent = "Demande prête ✓";
  });

  const top = document.querySelector(".top");
  const onS = () => top.classList.toggle("solid", scrollY > innerHeight * 0.6);
  addEventListener("scroll", onS, { passive: true });
  onS();
})();
