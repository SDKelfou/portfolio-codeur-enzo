const ST = [{ f: 94.6, n: "Grésil Matin", k: "matin" }, { f: 97.2, n: "Grésil Nuit", k: "nuit" }, { f: 101.8, n: "Grésil Club", k: "club" }];
const dial = document.getElementById("dial"), needle = document.getElementById("needle"), freqEl = document.getElementById("freq"), stEl = document.getElementById("station"), scale = document.getElementById("scale"), play = document.getElementById("play");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
for (let f = 88; f <= 108.001; f += 0.5) {
  const i = document.createElement("i"); const p = (f - 88) / 20 * 100; i.style.left = p + "%";
  if (Math.abs(f % 2) < 0.01) { i.className = "m"; const b = document.createElement("b"); b.style.left = p + "%"; b.textContent = Math.round(f); if (Math.round(f) % 4) b.className = "o"; scale.appendChild(b); }
  scale.appendChild(i);
}
ST.forEach((s) => { const e = document.createElement("em"); e.style.left = (s.f - 88) / 20 * 100 + "%"; e.textContent = s.n.replace("Grésil ", ""); scale.appendChild(e); });

let ctx, master, analyser, data, gains = {}, noiseGain, started = false, playing = false, clubTimer;
const prox = (f, s) => Math.max(0, 1 - Math.abs(f - s) / 0.7);
function noiseBuf() { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function start() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = 0;
  analyser = ctx.createAnalyser(); analyser.fftSize = 128; data = new Uint8Array(analyser.frequencyBinCount);
  master.connect(analyser); analyser.connect(ctx.destination);
  const nb = noiseBuf();
  const ns = ctx.createBufferSource(); ns.buffer = nb; ns.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3000; bp.Q.value = 0.6;
  noiseGain = ctx.createGain(); noiseGain.gain.value = 0; ns.connect(bp).connect(noiseGain).connect(master); ns.start();
  const m = ctx.createGain(); m.gain.value = 0; m.connect(master); gains.matin = m;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.connect(m);
  [220, 277.18, 329.63, 440].forEach((fr, i) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = fr; o.detune.value = (i - 1.5) * 7; const g = ctx.createGain(); g.gain.value = 0.05; o.connect(g).connect(lp); o.start(); });
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15; const lg = ctx.createGain(); lg.gain.value = 500; lfo.connect(lg).connect(lp.frequency); lfo.start();
  const nG = ctx.createGain(); nG.gain.value = 0; nG.connect(master); gains.nuit = nG;
  [55, 82.4, 110].forEach((fr) => { const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = fr; const g = ctx.createGain(); g.gain.value = 0.18; o.connect(g).connect(nG); o.start(); });
  const wave = ctx.createBufferSource(); wave.buffer = nb; wave.loop = true; const wl = ctx.createBiquadFilter(); wl.type = "lowpass"; wl.frequency.value = 400; const wg = ctx.createGain(); wg.gain.value = 0.12; wave.connect(wl).connect(wg).connect(nG); wave.start();
  const wl2 = ctx.createOscillator(); wl2.frequency.value = 0.08; const wl2g = ctx.createGain(); wl2g.gain.value = 0.1; wl2.connect(wl2g).connect(wg.gain); wl2.start();
  const c = ctx.createGain(); c.gain.value = 0; c.connect(master); gains.club = c;
  let next = ctx.currentTime + 0.05, step = 0;
  const sched = () => {
    while (next < ctx.currentTime + 0.2) {
      if (step % 4 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, next); o.frequency.exponentialRampToValueAtTime(42, next + 0.18); g.gain.setValueAtTime(0.9, next); g.gain.exponentialRampToValueAtTime(0.001, next + 0.3); o.connect(g).connect(c); o.start(next); o.stop(next + 0.32); }
      if (step % 2 === 1) { const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; hp.type = "highpass"; hp.frequency.value = 7000; g.gain.setValueAtTime(0.25, next); g.gain.exponentialRampToValueAtTime(0.001, next + 0.05); s.connect(hp).connect(g).connect(c); s.start(next, Math.random()); s.stop(next + 0.06); }
      if (step % 8 === 2 || step % 8 === 6) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = "square"; o.frequency.value = step % 16 < 8 ? 55 : 65.4; f.type = "lowpass"; f.frequency.value = 500; g.gain.setValueAtTime(0.18, next); g.gain.exponentialRampToValueAtTime(0.001, next + 0.25); o.connect(f).connect(g).connect(c); o.start(next); o.stop(next + 0.26); }
      next += 0.125; step++;
    }
  };
  clubTimer = setInterval(sched, 50);
  started = true;
}
function mix() {
  const f = +dial.value;
  freqEl.textContent = f.toFixed(1);
  needle.style.left = (f - 88) / 20 * 100 + "%";
  let best = 0, name = "";
  ST.forEach((s) => { const p = prox(f, s.f); if (p > best) { best = p; name = s.n; } if (started) gains[s.k].gain.setTargetAtTime(p * p, ctx.currentTime, 0.05); });
  stEl.textContent = best > 0.5 ? name : best > 0 ? "…" + name.replace("Grésil ", "").toLowerCase() + "…" : "Grésil";
  if (started) noiseGain.gain.setTargetAtTime(0.35 * (1 - best), ctx.currentTime, 0.05);
  document.body.classList.toggle("static", playing && best < 0.4);
  dial.setAttribute("aria-valuetext", f.toFixed(1) + " MHz, " + (best > 0.5 ? name : "entre deux stations"));
}
dial.addEventListener("input", mix);
play.addEventListener("click", async () => {
  if (!started) start();
  if (ctx.state === "suspended") await ctx.resume();
  playing = !playing;
  master.gain.setTargetAtTime(playing ? 0.28 : 0, ctx.currentTime, 0.08);
  play.setAttribute("aria-pressed", playing);
  play.querySelector(".lbl").textContent = playing ? "Couper" : "Écouter";
  mix();
});
mix();

const cv = document.getElementById("eq"), g = cv.getContext("2d");
let t0 = 0;
function draw(t) {
  const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const N = w < 500 ? 18 : 32, gap = 4, bw = (w - gap * (N + 1)) / N, seg = 9, sgap = 3;
  if (playing) analyser.getByteFrequencyData(data);
  for (let i = 0; i < N; i++) {
    let v;
    if (playing) { const k = Math.floor(Math.pow(i / N, 1.4) * (data.length - 6)) + 1; v = data[k] / 255; }
    else v = reduce ? 0.12 : 0.08 + 0.06 * (Math.sin(t / 700 + i * 0.5) + 1);
    const n = Math.max(1, Math.round(v * (h / (seg + sgap))));
    const x = gap + i * (bw + gap);
    for (let s = 0; s < n; s++) { const y = h - (s + 1) * (seg + sgap); g.fillStyle = s > (h / (seg + sgap)) * 0.82 ? "#ff3b2f" : "#fff010"; g.globalAlpha = playing ? 1 : 0.55; g.fillRect(x, y, bw, seg); }
  }
  g.globalAlpha = 1;
  if (playing || !reduce) requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

const shows = [...document.querySelectorAll("#shows li")];
function clock() {
  const d = new Date(), h = d.getHours();
  document.getElementById("clock").textContent = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  let cur = shows[shows.length - 1];
  shows.forEach((li) => { const s = +li.dataset.h; if (s !== 0 && h >= s) cur = li; });
  if (h < 6) cur = shows[shows.length - 1];
  shows.forEach((li) => li.classList.toggle("now", li === cur));
  document.getElementById("onair").textContent = "À l'antenne · " + cur.querySelector("b").textContent;
}
clock(); setInterval(clock, 30000);
document.getElementById("form").addEventListener("submit", (e) => { e.preventDefault(); document.getElementById("note").textContent = "Site d'exemple : le message n'a pas été envoyé."; });
