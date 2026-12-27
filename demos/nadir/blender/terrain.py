import sys, os
import numpy as np

OUT = sys.argv[-1]
N = 1024
SIZE = 2400.0
rng = np.random.default_rng(11)


def fade(t):
    return t * t * t * (t * (t * 6 - 15) + 10)


def noise(x, y, seed):
    r = np.random.default_rng(seed)
    ang = r.random((256, 256)) * 2 * np.pi
    gx, gy = np.cos(ang), np.sin(ang)
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    xf, yf = x - xi, y - yi

    def g(a, b, dx, dy):
        i, j = a & 255, b & 255
        return gx[i, j] * dx + gy[i, j] * dy

    u, v = fade(xf), fade(yf)
    n0 = g(xi, yi, xf, yf) * (1 - u) + g(xi + 1, yi, xf - 1, yf) * u
    n1 = g(xi, yi + 1, xf, yf - 1) * (1 - u) + g(xi + 1, yi + 1, xf - 1, yf - 1) * u
    return (n0 * (1 - v) + n1 * v) * 1.5


def fbm(x, y, seed, octv=6):
    s, a = 0, 0.5
    for i in range(octv):
        s = s + a * noise(x, y, seed + i)
        x, y, a = x * 2.03 + 7.1, y * 2.03 + 3.7, a * 0.5
    return s


def ridged(x, y, seed, octv=6):
    s, a, w = 0, 0.5, 1.0
    for i in range(octv):
        n = 1 - np.abs(noise(x, y, seed + i))
        n = n * n * w
        w = np.clip(n * 1.8, 0, 1)
        s = s + a * n
        x, y, a = x * 2.07 + 4.3, y * 2.07 + 9.2, a * 0.5
    return s


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grid(n):
    c = (np.arange(n) + 0.5) / n * SIZE - SIZE / 2
    return np.meshgrid(c, c)


X, Z = grid(N)
wx = X + 60 * fbm(X / 300, Z / 300, 5, 4)
wz = Z + 60 * fbm(X / 300 + 9, Z / 300 + 5, 8, 4)
center = 120 * np.sin(Z / 420.0) * smooth(60, 500, np.abs(Z)) + 70 * np.sin(Z / 170.0 + 1) * smooth(120, 600, np.abs(Z))
d = np.abs(wx - center)
wall = smooth(62, 175, d + 26 * fbm(X / 90, Z / 90, 40, 5))
rid = ridged(wx / 430, wz / 430, 60, 7)
big = smooth(120, 420, d)
H = -90 + wall * 265 + big * (rid * 330 - 40)


def peak(px, pz, h, r, seed):
    dx, dz = wx - px, wz - pz
    dist = np.sqrt(dx * dx + dz * dz)
    a = np.arctan2(dz, dx)
    spur = 1 + 0.28 * np.cos(a * 3 + seed) + 0.16 * np.cos(a * 5 + seed * 2.1)
    t = np.clip(1 - dist / (r * spur), 0, 1)
    return h * (0.65 * t + 0.35 * t ** 2.6)


for px, pz, h, r in [(-350, -90, 330, 330), (380, 20, 300, 320), (-300, -560, 360, 360), (330, -640, 390, 380),
                     (-620, -330, 300, 340), (700, -330, 320, 360), (-420, 480, 260, 320), (440, 520, 280, 330),
                     (60, -1050, 380, 330), (-520, -960, 330, 340), (640, -1000, 340, 330)]:
    H = np.maximum(H, -90 + wall * (225 + peak(px, pz, h, r, px)))
H += 9 * fbm(X / 40, Z / 40, 90, 5) * wall
BASE = H.copy()
np.set_printoptions(precision=1)

cell = SIZE / N


def erode(H, batches=30, count=12000, steps=52):
    H = H / cell
    n = H.shape[0]
    size = n * n
    flow = np.zeros(size)
    for b in range(batches):
        p = rng.random((2, count)) * (n - 3) + 1
        v = np.zeros((2, count))
        spd = np.ones(count)
        water = np.ones(count)
        sed = np.zeros(count)
        F = H.ravel().copy()
        B = F.copy()
        for s in range(steps):
            ix, iy = p[0].astype(int), p[1].astype(int)
            fx, fy = p[0] - ix, p[1] - iy
            k = iy * n + ix
            h00, h10, h01, h11 = F[k], F[k + 1], F[k + n], F[k + n + 1]
            gx = (h10 - h00) * (1 - fy) + (h11 - h01) * fy
            gy = (h01 - h00) * (1 - fx) + (h11 - h10) * fx
            h0 = h00 * (1 - fx) * (1 - fy) + h10 * fx * (1 - fy) + h01 * (1 - fx) * fy + h11 * fx * fy
            v = v * 0.12 - np.stack([gx, gy]) * 0.88
            v /= np.maximum(np.hypot(v[0], v[1]), 1e-6)
            q = np.clip(p + v, 1, n - 3)
            jx, jy = q[0].astype(int), q[1].astype(int)
            ex, ey = q[0] - jx, q[1] - jy
            m = jy * n + jx
            h1 = F[m] * (1 - ex) * (1 - ey) + F[m + 1] * ex * (1 - ey) + F[m + n] * (1 - ex) * ey + F[m + n + 1] * ex * ey
            dh = h1 - h0
            cap = np.maximum(-dh, 0.01) * spd * water * 5
            dep = np.where(dh > 0, np.minimum(dh, sed), np.where(sed > cap, (sed - cap) * 0.25, 0))
            ero = np.where((dh <= 0) & (sed <= cap), np.minimum((cap - sed) * 0.22, -dh * 0.45), 0)
            ch = dep - ero
            sed = sed - ch
            for off, w in ((0, (1 - fx) * (1 - fy)), (1, fx * (1 - fy)), (n, (1 - fx) * fy), (n + 1, fx * fy)):
                np.add.at(F, k + off, ch * w)
                F[k + off] = np.clip(F[k + off], B[k + off] - 0.7, B[k + off] + 0.35)
            np.add.at(flow, k, water)
            spd = np.sqrt(np.maximum(spd * spd - dh * 2, 0.05)).clip(0, 4)
            water *= 0.975
            p = q
        H = F.reshape(n, n)
        for _ in range(2):
            dx = np.zeros_like(H)
            for ax in (0, 1):
                g = np.diff(H, axis=ax)
                ex = np.sign(g) * np.maximum(np.abs(g) - 2.6, 0) * 0.2
                if ax == 0:
                    dx[:-1] += ex
                    dx[1:] -= ex
                else:
                    dx[:, :-1] += ex
                    dx[:, 1:] -= ex
            H = H + dx
    return H * cell, flow.reshape(n, n)


CACHE = os.path.join(OUT, "eroded.npz")
if os.path.exists(CACHE):
    c = np.load(CACHE)
    H, flow = c["H"], c["flow"]
else:
    H, flow = erode(H)
    np.savez(CACHE, H=H, flow=flow)

gz0, gx0 = np.gradient(BASE, SIZE / N)
steep = smooth(0.7, 1.7, np.hypot(gx0, gz0))
H = BASE + (H - BASE) * (1 - 0.62 * steep)
bed = H / 23 + 1.6 * fbm(X / 210, Z / 210, 300, 4) + X * 0.0016
H += steep * smooth(6, 40, H) * (2.6 * np.sin(bed * 2 * np.pi) + 1.5 * np.sin(bed * 5.3 * np.pi + 1)) * (0.45 + 0.9 * np.abs(fbm(X / 70, Z / 70, 320, 3)))
H += steep * smooth(6, 40, H) * (ridged(X / 85, Z / 85 + H / 130, 340, 5) - 0.5) * 17


def up2(a):
    n = a.shape[0]
    c = (np.arange(n * 2) + 0.5) / 2 - 0.5
    i = np.clip(np.floor(c).astype(int), 0, n - 1)
    f = c - np.floor(c)
    j = np.clip(i + 1, 0, n - 1)
    f = f * f * (3 - 2 * f) * 0.5 + f * 0.5
    a = a[i] * (1 - f)[:, None] + a[j] * f[:, None]
    return a[:, i] * (1 - f)[None] + a[:, j] * f[None]


M = 2048
Hu = up2(H)
XX, ZZ = grid(M)
gz, gx = np.gradient(Hu, SIZE / M)
slope = np.hypot(gx, gz)
Hu += (ridged(XX / 26, ZZ / 26, 200, 4) - 0.5) * 7 * smooth(0.5, 1.5, slope) + fbm(XX / 12, ZZ / 12, 220, 4) * 1.2
gz, gx = np.gradient(Hu, SIZE / M)
inv = 1 / np.sqrt(gx * gx + gz * gz + 1)
nx, nz = -gx * inv, -gz * inv

SUN = np.array([0.56, 0.27, -0.78])
SUN /= np.linalg.norm(SUN)


def sample(a, x, y):
    n = a.shape[0]
    x = np.clip(x, 0, n - 1.001)
    y = np.clip(y, 0, n - 1.001)
    i, j = x.astype(int), y.astype(int)
    f, g = x - i, y - j
    return (a[j, i] * (1 - f) + a[j, np.minimum(i + 1, n - 1)] * f) * (1 - g) + (a[np.minimum(j + 1, n - 1), i] * (1 - f) + a[np.minimum(j + 1, n - 1), np.minimum(i + 1, n - 1)] * f) * g


Hh = (Hu[::2, ::2] + Hu[1::2, ::2] + Hu[::2, 1::2] + Hu[1::2, 1::2]) / 4
JX, JY = np.meshgrid(np.arange(N, dtype=float), np.arange(N, dtype=float))
hl = np.hypot(SUN[0], SUN[2])
sx, sy, st = SUN[0] / hl, SUN[2] / hl, SUN[1] / hl
vis = np.ones_like(Hh)
t = 1.5
while t < 330:
    h = sample(Hh, JX + sx * t, JY + sy * t)
    clear = (Hh + st * t * cell - h) / (t * cell)
    vis = np.minimum(vis, smooth(-0.02, 0.03, clear))
    t *= 1.09
ao = np.zeros_like(Hh)
for k in range(12):
    a = k / 12 * 2 * np.pi
    hor = np.zeros_like(Hh)
    t = 1.2
    while t < 90:
        h = sample(Hh, JX + np.cos(a) * t, JY + np.sin(a) * t)
        hor = np.maximum(hor, (h - Hh) / (t * cell))
        t *= 1.5
    ao += 1 - hor / np.sqrt(1 + hor * hor)
ao /= 12
fl = np.clip(np.log1p(flow) / np.log1p(np.percentile(flow, 99.5)), 0, 1)

import struct, zlib


def png(path, arr):
    h, w, c = arr.shape
    raw = b"".join(b"\0" + arr[y].tobytes() for y in range(h))

    def chunk(t, d):
        return struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    open(path, "wb").write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 3)) + chunk(b"IEND", b""))


q = lambda a: (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)
png(os.path.join(OUT, "terrain-n.png"), np.dstack([q(nx * 0.5 + 0.5), q(nz * 0.5 + 0.5), q(up2(vis))]))
png(os.path.join(OUT, "terrain-m.png"), np.dstack([q(ao), q(fl), q(vis)]))
K = 768
c = (np.arange(K) + 0.5) / K * N - 0.5
CX, CY = np.meshgrid(c, c)
hk = sample(Hh, np.maximum(CX, 0), np.maximum(CY, 0))
lo, hi = -100.0, 700.0
((hk - lo) / (hi - lo) * 65535).clip(0, 65535).astype("<u2").tofile(os.path.join(OUT, "terrain.bin"))
shade = np.clip(nx * SUN[0] + inv * SUN[1] + nz * SUN[2], 0, 1) * up2(vis) * 0.8 + 0.2 * up2(ao)
prev = np.dstack([q(shade)] * 3)
prev[Hu < 0] = (30, 60, 110)
png(os.path.join(OUT, "preview.png"), prev)
print("H", Hh.min(), Hh.max(), "at0", Hh[N // 2, N // 2])
