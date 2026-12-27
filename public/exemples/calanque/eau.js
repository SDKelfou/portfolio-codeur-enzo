function Eau(canvas, host) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
  const api = { depth: 0, time: 0, drop() {}, aspect: 1 };
  if (!gl) return api;
  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `precision highp float;
uniform vec2 uRes;uniform float uT;uniform vec4 uR[10];uniform float uAsp;uniform float uD;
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
  col*=.34+.72*uv.y;
  float c=caustic(f*1.15,uT*.55);
  col+=vec3(.85,1.,1.)*c*(.22+.85*uv.y);
  vec3 L=normalize(vec3(-.45,.55,.7));
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float s=max(dot(n,H),0.);
  col+=vec3(1.)*(pow(s,160.)*.9+pow(s,1400.)*1.6);
  col=mix(col,vec3(.8,.95,1.),min(.28,.05+(1.-n.z)*3.));
  float v=length(uv-vec2(.5,.55));
  col*=1.-.42*pow(v*1.25,2.2);
  col=mix(col,vec3(.0,.13,.26),uD);
  gl_FragColor=vec4(col,1.);
}`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return api;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ["uRes", "uT", "uR", "uAsp", "uD"].forEach((k) => (U[k] = gl.getUniformLocation(prog, k)));
  const rip = new Float32Array(40).fill(-99);
  let ri = 0, w = 1, h = 1, scale = matchMedia("(pointer: coarse)").matches ? 0.7 : 0.85;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5) * scale;
    w = Math.max(1, Math.round(canvas.clientWidth * d));
    h = Math.max(1, Math.round(canvas.clientHeight * d));
    api.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    canvas.width = w;
    canvas.height = h;
    gl.viewport(0, 0, w, h);
  };
  const draw = () => {
    gl.uniform2f(U.uRes, w, h);
    gl.uniform1f(U.uT, api.time);
    gl.uniform1f(U.uAsp, api.aspect);
    gl.uniform1f(U.uD, api.depth);
    gl.uniform4fv(U.uR, rip);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  api.drop = (x, y, amp) => {
    const r = canvas.getBoundingClientRect();
    rip.set([((x - r.left) / r.width) * api.aspect, 1 - (y - r.top) / r.height, api.time, amp], ri * 4);
    ri = (ri + 1) % 10;
  };
  size();
  new ResizeObserver(() => { size(); draw(); }).observe(canvas);
  if (reduced) { api.time = 4; draw(); return api; }
  let lx = 0, ly = 0, last = 0;
  host.addEventListener("pointermove", (e) => {
    if (api.time - last < 0.09 || Math.hypot(e.clientX - lx, e.clientY - ly) < 14) return;
    api.drop(e.clientX, e.clientY, 0.55);
    last = api.time;
    lx = e.clientX;
    ly = e.clientY;
  });
  let prev = performance.now(), slow = 0, n = 0, seen = true;
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(host);
  const loop = (t) => {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (t - prev) / 1000));
    prev = t;
    if (!seen || document.hidden) return;
    api.time += dt;
    draw();
    if (dt > 0.03) slow++;
    if (++n >= 60) { if (slow > 20 && scale > 0.45) { scale -= 0.1; size(); } slow = n = 0; }
  };
  requestAnimationFrame(loop);
  return api;
}
