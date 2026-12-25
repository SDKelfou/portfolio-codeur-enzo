const ST = [
  { f: 94.6, n: "Grésil Matin", k: "matin", bpm: 84, vol: 1.5, desc: "Lo-fi du matin" },
  { f: 97.2, n: "Grésil Nuit", k: "nuit", bpm: 64, vol: 1.8, desc: "Ambient de nuit" },
  { f: 101.8, n: "Grésil Club", k: "club", bpm: 122, vol: 1, desc: "House du samedi" }
];
const $ = (id) => document.getElementById(id);
const dial = $("dial"), needle = $("needle"), freqEl = $("freq"), stEl = $("station"), scale = $("scale"), play = $("play"), soundEl = $("sound");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
for (let f = 88; f <= 108.001; f += 0.5) {
  const i = document.createElement("i"); const p = (f - 88) / 20 * 100; i.style.left = p + "%";
  if (Math.abs(f % 2) < 0.01) { i.className = "m"; const b = document.createElement("b"); b.style.left = p + "%"; b.textContent = Math.round(f); if (Math.round(f) % 4) b.className = "o"; scale.appendChild(b); }
  scale.appendChild(i);
}
ST.forEach((s) => { const e = document.createElement("em"); e.style.left = (s.f - 88) / 20 * 100 + "%"; e.textContent = s.n.replace("Grésil ", ""); scale.appendChild(e); });

const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
let ctx, master, comp, analyser, data, noiseBuf, noiseGain, whine, whineGain, rev, dly, started = false, playing = false, timer, unlock;
const bus = {}, clock = {};
const prox = (f, s) => Math.max(0, 1 - Math.abs(f - s) / 0.8);

function makeNoise() { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function makeImpulse(sec, decay) {
  const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
  return b;
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function out(node, b, wet = 0, echo = 0) {
  node.connect(b.dry);
  if (wet) { const s = ctx.createGain(); s.gain.value = wet; node.connect(s).connect(b.rev); }
  if (echo) { const s = ctx.createGain(); s.gain.value = echo; node.connect(s).connect(b.dly); }
}

function kick(b, t, v = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  env(g, t, 0.002, v, 0.32); o.connect(g); out(g, b); o.start(t); o.stop(t + 0.4);
}
function hat(b, t, v = 0.2, open = false) {
  const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; hp.type = "highpass"; hp.frequency.value = 7500;
  env(g, t, 0.001, v, open ? 0.22 : 0.04); s.connect(hp).connect(g); out(g, b, 0.1);
  s.start(t, Math.random() * 1.5); s.stop(t + 0.3);
}
function snare(b, t, v = 0.4, clap = false) {
  const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; bp.type = "bandpass"; bp.frequency.value = clap ? 1400 : 2200; bp.Q.value = clap ? 1.2 : 0.7;
  env(g, t, 0.001, v, clap ? 0.16 : 0.2); s.connect(bp).connect(g); out(g, b, 0.35);
  s.start(t, Math.random() * 1.5); s.stop(t + 0.3);
  if (!clap) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08); env(og, t, 0.001, v * 0.5, 0.1); o.connect(og); out(og, b); o.start(t); o.stop(t + 0.15); }
}
function keys(b, t, notes, dur, v = 0.07, wet = 0.4) {
  notes.forEach((m, i) => {
    const c = ctx.createOscillator(), mo = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(), st = t + i * 0.012;
    c.frequency.value = N(m); mo.frequency.value = N(m) * 2; mg.gain.setValueAtTime(N(m) * 1.4, st); mg.gain.exponentialRampToValueAtTime(N(m) * 0.05, st + 0.6);
    mo.connect(mg).connect(c.frequency); env(g, st, 0.006, v, dur); c.connect(g); out(g, b, wet, 0.18);
    c.start(st); mo.start(st); c.stop(st + dur + 0.1); mo.stop(st + dur + 0.1);
  });
}
function pad(b, t, notes, dur, v = 0.035) {
  const lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = "lowpass"; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1600, t + dur * 0.5); lp.frequency.linearRampToValueAtTime(600, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
  lp.connect(g); out(g, b, 0.8);
  notes.forEach((m) => [-8, 8].forEach((dt) => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = N(m); o.detune.value = dt; o.connect(lp); o.start(t); o.stop(t + dur + 0.7); }));
}
function bass(b, t, m, dur, v = 0.28, cut = 400) {
  const o = ctx.createOscillator(), s = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = "sine"; s.type = "sawtooth"; o.frequency.value = N(m); s.frequency.value = N(m);
  lp.type = "lowpass"; lp.frequency.setValueAtTime(cut * 2, t); lp.frequency.exponentialRampToValueAtTime(cut * 0.5, t + dur);
  const sg = ctx.createGain(); sg.gain.value = 0.35; s.connect(sg).connect(lp); o.connect(lp);
  env(g, t, 0.005, v, dur); lp.connect(g); out(g, b); o.start(t); s.start(t); o.stop(t + dur + 0.05); s.stop(t + dur + 0.05);
}
function pluck(b, t, m, v = 0.09) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = N(m);
  env(g, t, 0.003, v, 0.9); o.connect(g); out(g, b, 0.6, 0.5); o.start(t); o.stop(t + 1);
}
function crackle(b, t) {
  const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; hp.type = "highpass"; hp.frequency.value = 2500; env(g, t, 0.0005, 0.05 + Math.random() * 0.08, 0.008);
  s.connect(hp).connect(g).connect(b.dry); s.start(t, Math.random() * 1.8); s.stop(t + 0.02);
}

const MATIN = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
const NUIT = [[57, 60, 64, 67, 71], [53, 57, 60, 64], [48, 52, 55, 59, 62], [55, 59, 62, 64]];
const CLUB = [[57, 60, 64, 67], [57, 60, 64, 67], [53, 57, 60, 64], [55, 58, 62, 65]];
const ARP = [0, 7, 12, 16, 19, 16, 12, 7];

function stepMatin(b, t, s, sp) {
  const bar = Math.floor(s / 16) % 4, i = s % 16, sw = i % 2 ? sp * 0.18 : 0;
  if (i === 0 || i === 7 || i === 10) kick(b, t, i ? 0.7 : 0.9);
  if (i === 4 || i === 12) snare(b, t, 0.32);
  if (i % 2 === 0) hat(b, t + sw, i % 4 ? 0.06 : 0.1); else if (Math.random() < 0.35) hat(b, t + sw, 0.04);
  if (i === 0) keys(b, t, MATIN[bar], sp * 9, 0.06);
  if (i === 10) keys(b, t + sw, MATIN[bar].slice(1), sp * 5, 0.045);
  if (i === 0) bass(b, t, MATIN[bar][0] - 12, sp * 6);
  if (i === 8) bass(b, t, MATIN[bar][0] - 12 + (bar % 2 ? 7 : 0), sp * 4, 0.2);
  if (Math.random() < 0.5) crackle(b, t + Math.random() * sp);
}
function stepNuit(b, t, s, sp) {
  const bar = Math.floor(s / 32) % 4, i = s % 32;
  if (i === 0) { pad(b, t, NUIT[bar], sp * 32); bass(b, t, NUIT[bar][0] - 24, sp * 30, 0.16, 180); }
  if (i % 4 === 0 && Math.random() < 0.8) pluck(b, t, NUIT[bar][0] + ARP[(i / 4) % 8]);
  if (i % 16 === 12 && Math.random() < 0.5) pluck(b, t, NUIT[bar][2] + 24, 0.04);
}
function stepClub(b, t, s, sp) {
  const bar = Math.floor(s / 16) % 4, i = s % 16;
  if (i % 4 === 0) kick(b, t, 1);
  if (i % 4 === 2) hat(b, t, 0.16, true);
  if (i % 2 === 1) hat(b, t, 0.05);
  if (i === 4 || i === 12) snare(b, t, 0.36, true);
  if ([2, 6, 10, 14, 15].includes(i)) bass(b, t, CLUB[bar][0] - 24 + (i === 15 ? 12 : 0), sp * 1.6, 0.3, 300 + (s % 64) * 12);
  if (i === 3 || i === 11) keys(b, t, CLUB[bar], sp * 1.4, 0.05, 0.25);
}
const STEP = { matin: stepMatin, nuit: stepNuit, club: stepClub };

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "playback" });
  noiseBuf = makeNoise();
  master = ctx.createGain(); master.gain.value = 0;
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
  analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.75; data = new Uint8Array(analyser.frequencyBinCount);
  master.connect(comp).connect(analyser).connect(ctx.destination);
  ST.forEach((s) => {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(master);
    const dry = ctx.createGain(), tone = ctx.createBiquadFilter(); tone.type = "lowpass"; tone.frequency.value = s.k === "matin" ? 3400 : 15000;
    dry.connect(tone).connect(g);
    const conv = ctx.createConvolver(); conv.buffer = makeImpulse(s.k === "nuit" ? 4.5 : 2.2, s.k === "nuit" ? 2.2 : 3.5);
    const revIn = ctx.createGain(); revIn.connect(conv).connect(tone);
    const delay = ctx.createDelay(2), fb = ctx.createGain(), dlp = ctx.createBiquadFilter();
    delay.delayTime.value = (60 / s.bpm) * 0.75; fb.gain.value = s.k === "nuit" ? 0.55 : 0.35; dlp.type = "lowpass"; dlp.frequency.value = 2500;
    const dlyIn = ctx.createGain(); dlyIn.connect(delay); delay.connect(dlp).connect(fb).connect(delay); dlp.connect(revIn); dlp.connect(tone);
    bus[s.k] = { g, dry, rev: revIn, dly: dlyIn, tone };
    clock[s.k] = { next: ctx.currentTime + 0.1, step: 0, sp: 60 / s.bpm / 4 };
  });
  const ns = ctx.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 0.5;
  noiseGain = ctx.createGain(); noiseGain.gain.value = 0; ns.connect(bp).connect(noiseGain).connect(master); ns.start();
  whine = ctx.createOscillator(); whine.type = "sine"; whine.frequency.value = 1200;
  whineGain = ctx.createGain(); whineGain.gain.value = 0; whine.connect(whineGain).connect(master); whine.start();
  started = true;
}
function tick() {
  const ahead = ctx.currentTime + 0.15;
  ST.forEach((s) => {
    const c = clock[s.k];
    if (c.next < ctx.currentTime - 0.2) c.next = ctx.currentTime + 0.02;
    while (c.next < ahead) {
      if (bus[s.k].level > 0.002) STEP[s.k](bus[s.k], c.next, c.step, c.sp);
      c.next += c.sp; c.step++;
    }
  });
}
function chime() {
  if (!started || !playing) return;
  const t = ctx.currentTime + 0.02;
  [76, 81, 88].forEach((m, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = N(m); env(g, t + i * 0.09, 0.004, 0.06, 0.5); o.connect(g).connect(master); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.6); });
}
function unlockIOS() {
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
  if (!unlock) { unlock = new Audio("silence.wav"); unlock.loop = true; unlock.setAttribute("playsinline", ""); unlock.volume = 0.01; }
  unlock.play().catch(() => {});
}

let locked = "";
function mix() {
  const f = +dial.value;
  freqEl.textContent = f.toFixed(1);
  needle.style.left = (f - 88) / 20 * 100 + "%";
  let best = 0, cur = null, nearest = ST[0];
  ST.forEach((s) => {
    const p = prox(f, s.f); if (p > best) { best = p; cur = s; }
    if (Math.abs(f - s.f) < Math.abs(f - nearest.f)) nearest = s;
    if (started) {
      const lvl = Math.pow(p, 1.6); bus[s.k].level = lvl;
      bus[s.k].g.gain.setTargetAtTime(lvl * s.vol, ctx.currentTime, 0.06);
      bus[s.k].tone.frequency.setTargetAtTime((s.k === "matin" ? 3400 : 15000) * (0.15 + 0.85 * p * p), ctx.currentTime, 0.06);
    }
  });
  if (started) {
    noiseGain.gain.setTargetAtTime(0.09 * Math.pow(1 - best, 1.3), ctx.currentTime, 0.05);
    const off = Math.abs(f - nearest.f);
    whine.frequency.setTargetAtTime(300 + off * 2600, ctx.currentTime, 0.04);
    whineGain.gain.setTargetAtTime(best > 0.05 && best < 0.85 ? 0.025 * (1 - best) : 0, ctx.currentTime, 0.05);
  }
  stEl.textContent = best > 0.85 ? cur.n + ", " + cur.desc.toLowerCase() : best > 0 ? "…" + cur.n.replace("Grésil ", "").toLowerCase() + "…" : "Entre deux stations";
  document.body.classList.toggle("static", playing && best < 0.5);
  document.querySelectorAll(".presets [data-f]").forEach((btn) => btn.setAttribute("aria-pressed", cur && best > 0.85 && +btn.dataset.f === cur.f));
  dial.setAttribute("aria-valuetext", f.toFixed(1) + " MHz, " + (best > 0.85 ? cur.n : "entre deux stations"));
  const now = best > 0.85 ? cur.k : "";
  if (now && now !== locked) { chime(); meta(cur); }
  locked = now;
}
function meta(s) {
  if (!("mediaSession" in navigator) || !s) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: s.n + " · " + s.f.toFixed(1), artist: s.desc, album: "Grésil, radio de Valmont" });
}
let anim;
function glide(to) {
  cancelAnimationFrame(anim);
  const from = +dial.value, t0 = performance.now(), d = reduce ? 1 : 700;
  const run = (t) => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); dial.value = (from + (to - from) * e).toFixed(1); mix(); if (k < 1) anim = requestAnimationFrame(run); };
  anim = requestAnimationFrame(run);
}
dial.addEventListener("input", () => { cancelAnimationFrame(anim); mix(); });
document.querySelectorAll(".presets button").forEach((btn) => btn.addEventListener("click", () => {
  if (btn.dataset.f) return glide(+btn.dataset.f);
  const f = +dial.value, dir = +btn.dataset.seek;
  const list = dir > 0 ? ST.filter((s) => s.f > f + 0.05) : ST.filter((s) => s.f < f - 0.05).reverse();
  glide((list[0] || (dir > 0 ? ST[0] : ST[ST.length - 1])).f);
}));

async function toggle(force) {
  if (!started) { unlockIOS(); build(); timer = setInterval(tick, 25); }
  else if (!playing) unlockIOS();
  if (ctx.state !== "running") { try { await ctx.resume(); } catch (e) {} }
  playing = typeof force === "boolean" ? force : !playing;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(playing ? 0.9 : 0, ctx.currentTime, 0.12);
  if (!playing && unlock) unlock.pause();
  play.setAttribute("aria-pressed", playing);
  play.querySelector(".lbl").textContent = playing ? "Couper" : "Écouter";
  document.body.classList.toggle("joue", playing);
  $("mini").setAttribute("aria-pressed", playing);
  document.querySelector("[data-mini]").textContent = playing ? "Couper Grésil" : "Écouter Grésil";
  relancer();
  if (playing && ctx.state !== "running") soundEl.textContent = "Le navigateur bloque le son : touchez encore une fois Écouter.";
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  locked = ""; mix();
}
play.addEventListener("click", () => toggle());
if ("mediaSession" in navigator) {
  try {
    navigator.mediaSession.setActionHandler("play", () => toggle(true));
    navigator.mediaSession.setActionHandler("pause", () => toggle(false));
    navigator.mediaSession.setActionHandler("nexttrack", () => document.querySelector('[data-seek="1"]').click());
    navigator.mediaSession.setActionHandler("previoustrack", () => document.querySelector('[data-seek="-1"]').click());
  } catch (e) {}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && playing && ctx && ctx.state !== "running") ctx.resume(); });
mix();

const cv = $("eq"), g = cv.getContext("2d");
let vu = true, image = 0;
function draw(t) {
  image = 0;
  const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const live = playing && started;
  if (live) analyser.getByteFrequencyData(data);
  const n = Math.round(w / 9), f = (+dial.value - 88) / 20;
  g.fillStyle = "#17120a";
  for (let i = 0; i < n; i++) {
    const x = i / n, pres = Math.exp(-Math.pow((x - f) * 5, 2));
    let v;
    if (live) { const k = Math.floor(Math.pow(Math.abs(x - f), 0.8) * data.length * 0.75) + 1; v = 0.05 + Math.pow((data[k] || 0) / 255, 1.4) * (0.35 + 0.75 * pres); }
    else v = 0.03 + pres * 0.3 * (0.55 + 0.45 * Math.sin(i * 0.9 + (reduce ? 0 : t / 420)) * Math.sin(i * 0.37 + (reduce ? 0 : t / 900)));
    const l = Math.max(3, v * h);
    g.beginPath(); g.roundRect(i * 9, h - l, 5, l, 2.5); g.fill();
  }
  if (vu && !(reduce && !live)) image = requestAnimationFrame(draw);
}
const relancer = () => { if (!image) image = requestAnimationFrame(draw); };
new IntersectionObserver(([e]) => { vu = e.isIntersecting; if (vu) relancer(); bulle(); }).observe(cv);
let auForm = false;
function bulle() { $("mini").classList.toggle("la", !vu && !auForm); }
new IntersectionObserver(([e]) => { auForm = e.isIntersecting; bulle(); }, { rootMargin: "0px 0px -80px" }).observe($("form"));
relancer();
dial.addEventListener("input", relancer);
$("mini").addEventListener("click", () => toggle());

const shows = [...document.querySelectorAll("#shows li")];
function hour() {
  const h = +new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }).format(new Date()).replace(/\D/g, "");
  let cur = shows[shows.length - 1];
  shows.forEach((li) => { const s = +li.dataset.h; if (s !== 0 && h >= s) cur = li; });
  if (h < 6) cur = shows[shows.length - 1];
  shows.forEach((li) => li.classList.toggle("now", li === cur));
  $("onair").textContent = cur.querySelector("h3").textContent + ", en direct";
}
hour(); setInterval(hour, 30000);

const CIEL = [[255, 201, 0], [255, 186, 24], [255, 160, 48], [255, 133, 71], [243, 100, 112], [96, 40, 140], [22, 14, 48]];
let attente = 0;
function ciel() {
  attente = 0;
  const y = innerHeight * 0.55;
  let p = 0;
  shows.forEach((li, i) => { const r = li.getBoundingClientRect(); const c = r.top + r.height / 2; if (c < y) p = i + Math.min(1, (y - c) / r.height); });
  p = Math.min(CIEL.length - 1, p);
  const i = Math.floor(p), k = p - i, a = CIEL[i], b = CIEL[Math.min(CIEL.length - 1, i + 1)];
  const c = a.map((v, j) => Math.round(v + (b[j] - v) * k));
  document.body.style.setProperty("--ciel", `rgb(${c})`);
  document.body.classList.toggle("nuit", p > 4.42);
}
addEventListener("scroll", () => { if (!attente) attente = requestAnimationFrame(ciel); }, { passive: true });
addEventListener("resize", ciel);
ciel();
document.querySelectorAll("#capter [data-f]").forEach((b) => b.addEventListener("click", () => { if (!playing) toggle(true); }));
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!Base.verifier(e.target)) return;
  $("note").textContent = `Merci ${$("prenom").value.trim()}. Ceci est une démonstration : le message n'est pas envoyé.`;
  e.target.reset();
});
