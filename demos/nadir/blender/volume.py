import sys, os
import numpy as np

OUT = sys.argv[-1]
N = 64
r = np.random.default_rng(4)
g = (np.arange(N) + 0.5) / N
Z, Y, X = np.meshgrid(g, g, g, indexing="ij")


def worley(f, seed):
    rr = np.random.default_rng(seed)
    pts = rr.random((f, f, f, 3))
    P = np.stack([X, Y, Z], -1) * f
    c = np.floor(P).astype(int)
    best = np.full(X.shape, 9.0)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            for d in (-1, 0, 1):
                n = c + np.array([a, b, d])
                m = n % f
                q = n + pts[m[..., 0], m[..., 1], m[..., 2]]
                best = np.minimum(best, ((P - q) ** 2).sum(-1))
    return 1 - np.clip(np.sqrt(best), 0, 1)


def perlin(f, seed):
    rr = np.random.default_rng(seed)
    G = rr.normal(size=(f, f, f, 3))
    G /= np.linalg.norm(G, axis=-1, keepdims=True)
    P = np.stack([X, Y, Z], -1) * f
    c = np.floor(P).astype(int)
    fr = P - c
    u = fr ** 3 * (fr * (fr * 6 - 15) + 10)
    s = 0
    for a in (0, 1):
        for b in (0, 1):
            for d in (0, 1):
                o = np.array([a, b, d])
                m = (c + o) % f
                w = np.prod(np.where(o == 1, u, 1 - u), -1)
                s = s + w * (G[m[..., 0], m[..., 1], m[..., 2]] * (fr - o)).sum(-1)
    return s


w = worley(4, 1) * 0.6 + worley(8, 2) * 0.27 + worley(16, 3) * 0.13
p = sum(perlin(4 * 2 ** i, 10 + i) * 0.5 ** i for i in range(4)) * 0.5 + 0.5
v = np.clip((p - 0.2) / 0.6, 0, 1) * 0.45 + w * 0.55
v = (v - v.min()) / (v.max() - v.min())
fine = worley(8, 21) * 0.5 + worley(16, 22) * 0.3 + worley(24, 23) * 0.2
fine = (fine - fine.min()) / (fine.max() - fine.min())
a = np.stack([v, fine], -1)
(a * 255).astype(np.uint8).tofile(os.path.join(OUT, "noise.bin"))
