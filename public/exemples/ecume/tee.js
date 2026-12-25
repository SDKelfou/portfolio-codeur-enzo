(() => {
  const COLORS = {
    ecume: { name: "Écume", c: [0.93, 0.91, 0.87], p: [0.12, 0.15, 0.22] },
    sable: { name: "Sable", c: [0.84, 0.75, 0.6], p: [0.12, 0.15, 0.22] },
    algue: { name: "Algue", c: [0.36, 0.42, 0.3], p: [0.94, 0.92, 0.88] },
    encre: { name: "Encre", c: [0.12, 0.15, 0.22], p: [0.94, 0.92, 0.88] },
  };
  const form = document.getElementById("acheter");
  const note = document.getElementById("note");
  const label = document.getElementById("color-name");
  const sw = Array.from(document.querySelectorAll("[data-color]"));
  let target = COLORS.ecume;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    note.hidden = false;
  });
  document.querySelectorAll("[data-pick-color]").forEach((a) =>
    a.addEventListener("click", () => {
      const b = sw.find((x) => x.dataset.color === a.dataset.pickColor);
      if (b) b.click();
    })
  );
  sw.forEach((b) =>
    b.addEventListener("click", () => {
      target = COLORS[b.dataset.color];
      label.textContent = target.name;
      sw.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      kick += Math.PI * 2;
    })
  );
  let kick = 0;

  const canvas = document.getElementById("tee");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true });
  // Sans carte graphique : des photos du t-shirt à la place de la 3D
  const secours = () => {
    document.querySelectorAll("img[data-snap]").forEach((i) => {
      i.src = `secours/${i.dataset.snap}.webp`;
      i.closest(".card").classList.add("shot");
    });
    const img = document.createElement("img");
    img.className = "secours";
    img.alt = "T-shirt Horizon";
    const montrer = () => (img.src = `secours/${(sw.find((b) => b.getAttribute("aria-pressed") === "true") || sw[0]).dataset.color}.webp`);
    sw.forEach((b) => b.addEventListener("click", montrer));
    montrer();
    canvas.replaceWith(img);
    document.querySelector(".hint").hidden = true;
  };
  if (!gl) return secours();
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  if (dbg && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)))) return secours();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
  const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;uniform mat3 uR;uniform vec3 uCol;uniform vec3 uInk;uniform float uPx;uniform sampler2D uT;uniform float uTime;uniform float uSwing;uniform float uLift;
out vec4 o;
const float TH=.016;
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
vec3 warp(vec3 p){
  float hem=smoothstep(.1,-1.1,p.y);
  float t=uTime;
  p.x+=hem*.045*sin(t*1.3+p.y*3.)+hem*.02*sin(t*2.1+p.z*6.);
  p.z+=hem*.05*sin(t*1.1+p.x*2.5+p.y*2.);
  float tw=.12*sin(t*.8)*hem-uSwing*hem*.55;
  p.xz/=1.+abs(uSwing)*.22*hem*hem;
  p.z+=uLift*hem*.18;
  p.y+=abs(uSwing)*.05*hem*hem;
  float c=cos(tw),s=sin(tw);p.xz=mat2(c,s,-s,c)*p.xz;
  return p;
}
float torso(vec3 p){
  float y=p.y;
  float w=.55+.1*smoothstep(-.75,.3,y);
  bool fr=p.z>0.;
  float dp=fr?.25+.075*smoothstep(-.7,.22,y)-.02*smoothstep(.3,.6,y):.27+.05*smoothstep(-.5,.35,y);
  float n=fr?3.2:2.3;
  float a=atan(p.z,p.x);
  float fold=.012*sin(a*6.+uTime*1.2+y*3.)*smoothstep(0.,-1.1,y)+.006*sin(a*11.-y*5.);
  vec2 e=abs(p.xz)/vec2(w,dp);
  float l=pow(pow(e.x,n)+pow(e.y,n),1./n);
  float d=(l-1.)*min(w,dp)*.85+fold;
  float plate=smoothstep(-.02,.14,y)*smoothstep(.46,.3,y)*smoothstep(.42,.24,abs(p.x));
  d-=fr?.022*plate:0.;
  float blade=smoothstep(-.1,.2,y)*smoothstep(.5,.3,y)*smoothstep(.45,.2,abs(p.x));
  d-=fr?0.:.018*blade;
  float top=.72-.22*smoothstep(.14,.8,abs(p.x));
  return smax(d,p.y-top,.13);
}
float sleeve(vec3 p,out float cut){
  vec3 q=vec3(abs(p.x),p.y,p.z);
  float sw=.05*sin(uTime*1.4+(p.x>0.?0.:2.));
  vec2 dir=normalize(vec2(.86,-.5+sw));
  vec3 A=vec3(.46,.43,0.);
  vec3 B=A+vec3(dir*.5,0.);
  vec3 ab=B-A;vec3 ap=q-A;
  float h=clamp(dot(ap,ab)/dot(ab,ab),0.,1.);
  float r=mix(.27,.215,h)+.025*exp(-pow((h-.55)/.25,2.));
  vec3 c=ap-ab*h;
  c.z/=.85;
  cut=dot(q-B,normalize(ab));
  return length(c)-r;
}
float solid(vec3 p,out float sc){
  return smin(torso(p),sleeve(p,sc),.1);
}
float neckCut(vec3 p){return length((p-vec3(0.,.74,.08))*vec3(1.,1.,.85))-.27;}
float map(vec3 p,out int part){
  p=warp(p);
  float sc;
  float sl=sleeve(p,sc);
  float d=smin(torso(p),sl,.1);
  float sh=abs(d)-TH;
  sh=max(sh,-(p.y+1.08));
  sh=max(sh,min(sc,.12-sl));
  float nk=neckCut(p);
  sh=max(sh,-nk);
  float rib=max(abs(nk)-.035,abs(d)-TH*1.9);
  part=0;
  if(rib<sh){sh=rib;part=1;}
  return sh;
}
float mapd(vec3 p){int k;return map(p,k);}
vec3 nrm(vec3 p){const vec2 k=vec2(1,-1);const float h=.0012;return normalize(k.xyy*mapd(p+k.xyy*h)+k.yyx*mapd(p+k.yyx*h)+k.yxy*mapd(p+k.yxy*h)+k.xxx*mapd(p+k.xxx*h));}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  vec3 ro=vec3(0.,0.,5.);vec3 rd=normalize(vec3(uv*.36,-1.));
  vec3 cen=vec3(0.,-.18,0.);
  vec3 oc=ro-cen;
  float bb=dot(oc,rd);float hh=bb*bb-dot(oc,oc)+1.75*1.75;
  vec2 fc=gl_FragCoord.xy/uRes;
  float edge=smoothstep(0.,.2,min(min(fc.x,1.-fc.x),min(fc.y,1.-fc.y)));
  float cone=smoothstep(.62+.55*(1.-uv.y)*.5,0.,abs(uv.x)*1.1)*smoothstep(-1.,1.2,uv.y);
  float beam=cone*.13*(.9+.1*sin(uTime*.6+uv.y*3.));
  vec2 su=uv-vec2(0.,-.78);
  float pool=exp(-pow(su.x/.6,2.)-pow(su.y/.08,2.))*.22;
  float shd=exp(-pow(su.x/.36,2.)-pow(su.y/.035,2.))*.55;
  float li=(beam+pool)*edge;
  vec4 bg=vec4(vec3(1.,.97,.92)*li,li);
  bg=vec4(bg.rgb*(1.-shd),bg.a+shd*(1.-bg.a));
  if(hh<0.){o=bg;return;}
  float t=max(0.,-bb-sqrt(hh));float tm=-bb+sqrt(hh);
  float pm=1e3;bool hit=false;vec3 q;
  for(int i=0;i<160;i++){
    q=uR*(ro+rd*t-cen)+vec3(0.,.0,0.);
    float d=mapd(q);
    if(d<.0005*t){hit=true;break;}
    pm=min(pm,d/t);
    t+=max(d*.6,.0015);
    if(t>tm)break;
  }
  if(!hit){float a=1.-smoothstep(0.,uPx,pm);o=vec4(uCol*.8*a,a)+bg*(1.-a);return;}
  int part;map(q,part);
  vec3 nl=nrm(q);
  vec3 w=warp(q);
  float sc;
  float inner=solid(w+nl*.03,sc);
  bool inside=inner<0.;
  vec3 n=normalize(transpose(uR)*nl);
  vec3 v=-rd;
  vec3 L=normalize(vec3(-.45,.6,.7));
  float dif=clamp((dot(n,L)+.5)/1.5,0.,1.);
  float back=max(dot(n,normalize(vec3(.7,.2,-.6))),0.);
  float sheen=pow(1.-max(dot(n,v),0.),2.5);
  float ao=clamp(.35+abs(solid(w,sc)+.0)*0.+ .65*smoothstep(-.02,.12,solid(w+nl*.1,sc)*(inside?-1.:1.)),0.,1.);
  vec3 alb=uCol;
  float knit=1.-.03*sin(w.x*420.)*sin(w.y*420.);
  if(part==1)alb*=.88+.06*sin(atan(w.z-.08,w.x)*120.);
  vec4 pr=vec4(0.);
  if(!inside&&part==0){
    vec2 fu=(w.xy-vec2(0.,.0))/.72+.5;
    vec2 bu=(vec2(-w.x,w.y)-vec2(0.,.0))/1.1+.5;
    if(w.z>0.&&fu.x>0.&&fu.x<1.&&fu.y>0.&&fu.y<1.)pr=texture(uT,vec2(fu.x*.5,fu.y));
    if(w.z<0.&&bu.x>0.&&bu.x<1.&&bu.y>0.&&bu.y<1.)pr=texture(uT,vec2(.5+bu.x*.5,bu.y));
  }
  alb=mix(alb,uInk,pr.r);
  alb=mix(alb,vec3(1.,.47,.24),pr.g);
  float scs;sleeve(w,scs);
  float ang=atan(w.z,w.x);
  float hemS=smoothstep(.004,0.,abs(w.y+1.08-.045))*step(.45,fract(ang*38.));
  float cufS=smoothstep(.004,0.,abs(scs+.045))*step(.45,fract((w.y+w.z)*70.))*step(.3,abs(w.x));
  float side=smoothstep(.006,0.,abs(abs(w.x)-(.54+.11*smoothstep(-.75,.32,w.y))+.003))*step(abs(w.z),.05)*step(w.y,.2);
  if(part==0&&!inside)alb*=1.-.28*max(hemS,cufS)-.12*side;
  vec3 col;
  if(inside){
    float tag=step(abs(w.x),.06)*step(abs(w.y-.56),.04)*step(w.z,0.);
    vec3 ia=mix(alb*.8,vec3(.95,.93,.9),tag);
    col=ia*(.18+.32*dif)*ao;
  }else{
    col=alb*knit*(.22+.85*dif)*ao+alb*back*.1+sheen*.16*mix(vec3(1.),alb,.5);
    float rimL=pow(1.-max(dot(n,v),0.),3.)*smoothstep(0.,.6,dot(n,normalize(vec3(.6,.5,-.5)))+.3);
    col+=vec3(.75,.85,1.)*rimL*.45;
  }
  o=vec4(col,1.);
}`;
  const sh = (t, s) => {
    const x = gl.createShader(t);
    gl.shaderSource(x, s);
    gl.compileShader(x);
    return x;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  const par = gl.getExtension("KHR_parallel_shader_compile");
  const ready = () =>
    new Promise((res) => {
      const tick = () => (!par || gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR) ? res() : setTimeout(tick, 40));
      tick();
    });

  const printTex = () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const x = c.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, 1024, 512);
    if ("fontStretch" in x) x.fontStretch = "expanded";
    x.textAlign = "center";
    x.fillStyle = "#0f0";
    x.beginPath();
    x.arc(256, 236, 92, Math.PI, 0);
    x.fill();
    x.strokeStyle = "#f00";
    x.lineWidth = 11;
    x.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      x.beginPath();
      for (let k = 0; k <= 48; k++) {
        const px = 140 + k * 4.83;
        const py = 268 + i * 26 + Math.sin(k * 0.45 + i) * 8;
        k ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
    }
    x.fillStyle = "#f00";
    x.font = '800 54px "Archivo", Arial, sans-serif';
    x.fillText("ÉCUME", 256, 400);
    x.fillStyle = "#0f0";
    x.beginPath();
    x.arc(768, 300, 120, Math.PI, 0);
    x.fill();
    x.strokeStyle = "#f00";
    x.lineWidth = 12;
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      for (let k = 0; k <= 60; k++) {
        const px = 600 + k * 5.6;
        const py = 326 + i * 30 + Math.sin(k * 0.42 + i * 1.3) * 9;
        k ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
    }
    x.fillStyle = "#f00";
    x.font = '900 92px "Archivo", Arial, sans-serif';
    x.fillText("HORIZON", 768, 150);
    x.font = '700 22px "Archivo", Arial, sans-serif';
    x.fillText("COLLECTION 01 · VALMONT-SUR-MER", 768, 196);
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  Promise.all([ready(), document.fonts ? document.fonts.load('900 40px "Archivo"').catch(() => {}) : null]).then(() => {
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return secours();
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["uRes", "uR", "uCol", "uInk", "uPx", "uT", "uTime", "uSwing", "uLift"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, printTex());
    gl.uniform1i(U.uT, 0);

    const coarse = matchMedia("(pointer: coarse)").matches;
    let scale = 1;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, coarse ? 2 : 1.6) * scale;
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uPx, (2 * 0.36) / canvas.height * 1.3);
    };
    new ResizeObserver(resize).observe(canvas);
    resize();

    let slow = 0, frames = 0, running = false;
    let spin = 0;
    let pitch = 0, pvel = 0, lastY = 0, sw = 0, swv = 0, lf = 0, lfv = 0, prevA = 0, prevP = 0;
    let yaw = 0, vel = 0, drag = false, lastX = 0, visible = true, time = 0, last = performance.now();
    let col = target.c.slice(), ink = target.p.slice();
    canvas.addEventListener("pointerdown", (e) => {
      drag = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      yaw += dx * 0.012;
      vel = dx * 0.6;
      const dy = e.clientY - lastY;
      lastY = e.clientY;
      pitch = Math.max(-0.45, Math.min(0.35, pitch - dy * 0.004));
      pvel = -dy * 0.25;
    });
    const end = () => (drag = false);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    new IntersectionObserver(([e]) => {
      const rr = canvas.getBoundingClientRect();
      visible = e.isIntersecting || (rr.bottom > 0 && rr.top < innerHeight);
      if (visible && !running) {
        running = true;
        requestAnimationFrame((n) => {
          last = n;
          frame(n);
        });
      }
    }).observe(canvas);

    const R = new Float32Array(9);
    const setRot = (ay, ax) => {
      const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
      R[0] = cy; R[1] = 0; R[2] = -sy;
      R[3] = sy * sx; R[4] = cx; R[5] = cy * sx;
      R[6] = sy * cx; R[7] = -sx; R[8] = cy * cx;
    };
    const snaps = Array.from(document.querySelectorAll("img[data-snap]"));
    snaps.forEach((img, i) => {
      const k = COLORS[img.dataset.snap];
      setRot(-0.45 + i * 0.3, -0.24);
      gl.uniformMatrix3fv(U.uR, false, R);
      gl.uniform3fv(U.uCol, k.c);
      gl.uniform3fv(U.uInk, k.p);
      gl.uniform1f(U.uTime, 0.6 + i);
      gl.uniform1f(U.uSwing, 0);
      gl.uniform1f(U.uLift, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      img.src = canvas.toDataURL("image/webp", 0.9);
      img.closest(".card").classList.add("shot");
    });
    function frame(now) {
      if (!visible) {
        running = false;
        return;
      }
      running = true;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      if (!drag) {
        vel *= Math.pow(0.05, dt);
        yaw += vel * 0.02;
        yaw += (Math.round(yaw / (Math.PI * 2)) * Math.PI * 2 - yaw) * Math.min(1, dt * 0.6);
        pvel *= Math.pow(0.05, dt);
        pitch += pvel * 0.01;
        pitch += (0 - pitch) * Math.min(1, dt * 1.4);
        pitch = Math.max(-0.45, Math.min(0.35, pitch));
      }
      spin += (kick - spin) * Math.min(1, dt * 3);
      for (let i = 0; i < 3; i++) {
        col[i] += (target.c[i] - col[i]) * Math.min(1, dt * 5);
        ink[i] += (target.p[i] - ink[i]) * Math.min(1, dt * 5);
      }
      const ay = yaw + spin + (reduced ? 0 : Math.sin(time * 0.45) * 0.55) + scrollY * 0.0015;
      const ax = -0.3 + pitch + Math.sin(time * 0.8) * 0.04;
      if (dt > 0) {
        const wv = Math.max(-8, Math.min(8, (ay - prevA) / dt));
        const pv = Math.max(-6, Math.min(6, (ax - prevP) / dt));
        swv += ((wv * 0.16 - sw) * 38 - swv * 7) * dt;
        sw += swv * dt;
        lfv += ((pv * 0.25 - lf) * 34 - lfv * 6.5) * dt;
        lf += lfv * dt;
        sw = Math.max(-1.1, Math.min(1.1, sw));
        lf = Math.max(-0.9, Math.min(0.9, lf));
      }
      prevA = ay;
      prevP = ax;
      gl.uniform1f(U.uSwing, reduced ? 0 : sw);
      gl.uniform1f(U.uLift, reduced ? 0 : lf);
      setRot(ay, ax);
      gl.uniformMatrix3fv(U.uR, false, R);
      gl.uniform3fv(U.uCol, col);
      gl.uniform3fv(U.uInk, ink);
      gl.uniform1f(U.uTime, reduced ? 0 : time);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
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
    }
    canvas.classList.add("on");
    prevA = yaw;
    prevP = -0.3;
    if (!running) {
      running = true;
      requestAnimationFrame((n) => {
        last = n;
        frame(n);
      });
    }
  });
})();
