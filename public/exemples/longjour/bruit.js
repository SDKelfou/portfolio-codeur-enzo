/* Les textures de bruit des nuages. Calculées dans un fil à part, pour que la page ne se fige jamais. */
(() => {
  const alea = (g) => () => ((g = (g * 16807) % 2147483647) / 2147483647);
  const bruit2 = (n) => {
    const r = alea(1234), D = new Uint8Array(n * n * 4);
    const G = [0, 1, 2, 3, 4, 5, 6].map(() => Float32Array.from({ length: 256 * 256 }, r));
    const val = (g, x, y, P) => {
      const X = Math.floor(x), Y = Math.floor(y); let f = x - X, h = y - Y;
      f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h);
      const i = (a, b) => G[g][((b % P) + P) % P * 256 + ((a % P) + P) % P];
      return (i(X, Y) * (1 - f) + i(X + 1, Y) * f) * (1 - h) + (i(X, Y + 1) * (1 - f) + i(X + 1, Y + 1) * f) * h;
    };
    const pts = Float32Array.from({ length: 2 * 40 * 40 }, r);
    const cel = (x, y, P) => {
      const X = Math.floor(x), Y = Math.floor(y); let m = 9;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const k = (((Y + j + P) % P) * 40 + ((X + i + P) % P)) * 2, a = X + i + pts[k] - x, b = Y + j + pts[k + 1] - y;
        m = Math.min(m, a * a + b * b);
      }
      return Math.sqrt(m);
    };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n, k = (y * n + x) * 4;
      let a = 0, c = 0, p = 0.5;
      for (let o = 0; o < 6; o++) { const P = 4 << o; a += p * val(o, u * P, v * P, P); c += p * val(6 - o, v * P + 0.5, u * P + 0.5, P); p /= 2; }
      const w = cel(u * 14, v * 14, 14), w2 = cel(u * 34, v * 34, 34);
      const t = Math.max(0, 1 - w * 1.15) * 0.68 + Math.max(0, 1 - w2 * 1.15) * 0.32;
      D[k] = Math.max(0, Math.min(255, (a - 0.5) * 1.7 * 255 + 127)); D[k + 1] = Math.min(255, t * 1.25 * 255);
      D[k + 2] = r() * 255; D[k + 3] = Math.max(0, Math.min(255, (c - 0.5) * 1.7 * 255 + 127));
    }
    return D;
  };
  const bruit3 = (n) => {
    const r = alea(99), D = new Uint8Array(n * n * n);
    const C = [4, 8, 16].map((P) => ({ P, p: Float32Array.from({ length: P * P * P * 3 }, r) }));
    const w = ({ P, p }, x, y, z) => {
      const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9;
      for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        const q = (((Z + k + P) % P) * P * P + ((Y + j + P) % P) * P + ((X + i + P) % P)) * 3;
        const a = X + i + p[q] - x, b = Y + j + p[q + 1] - y, c = Z + k + p[q + 2] - z, d = a * a + b * b + c * c;
        if (d < m) m = d;
      }
      return Math.max(0, 1 - Math.sqrt(m));
    };
    let q = 0;
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n, s = z / n;
      D[q++] = Math.min(255, (w(C[0], u * 4, v * 4, s * 4) * 0.60 + w(C[1], u * 8, v * 8, s * 8) * 0.28 + w(C[2], u * 16, v * 16, s * 16) * 0.12) * 1.35 * 255);
    }
    return D;
  };
  const fait = (n, m) => ({ plat: bruit2(n), volume: bruit3(m) });
  if (typeof window === "undefined") {
    self.onmessage = ({ data: [n, m] }) => {
      const r = fait(n, m);
      self.postMessage(r, [r.plat.buffer, r.volume.buffer]);
    };
    return;
  }
  let pret = null;
  window.LJBruit = (n, m) => (pret ??= new Promise((ok) => {
    const seul = () => ok(fait(n, m));
    try {
      const w = new Worker("bruit.js");
      w.onmessage = (e) => { ok(e.data); w.terminate(); };
      w.onerror = seul;
      w.postMessage([n, m]);
    } catch { seul(); }
  }));
})();
