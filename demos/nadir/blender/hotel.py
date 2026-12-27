import bpy, bmesh, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix, noise

OUT = sys.argv[sys.argv.index("--") + 1]
SPP = int((sys.argv[sys.argv.index("--") + 2:] or ["256"])[0])
random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
col = scene.collection
HERO, REST, GLOW, GLASS, LEAF = [], [], [], [], []


def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Specular IOR Level"].default_value = 0.0
    build(t, b)
    return m


def flat(c):
    return lambda t, b: setattr(b.inputs["Base Color"], "default_value", (*c, 1))


def node(t, kind, **k):
    n = t.nodes.new(kind)
    for a, v in k.items():
        if a in n.inputs:
            n.inputs[a].default_value = v
        else:
            setattr(n, a, v)
    return n


def mix(t, f, a, b, mode="MIX"):
    n = t.nodes.new("ShaderNodeMix")
    n.data_type = "RGBA"
    n.blend_type = mode
    for i, v in ((0, f), (6, a), (7, b)):
        if hasattr(v, "is_output"):
            t.links.new(v, n.inputs[i])
        else:
            n.inputs[i].default_value = v if i == 0 else (*v, 1)
    return n.outputs[2]


def ramp(t, src, a, b):
    n = t.nodes.new("ShaderNodeMapRange")
    n.inputs[1].default_value, n.inputs[2].default_value = a, b
    t.links.new(src, n.inputs[0])
    return n.outputs[0]


def noisy(t, vec, scale, detail=6):
    n = node(t, "ShaderNodeTexNoise", Scale=scale, Detail=detail)
    t.links.new(vec, n.inputs["Vector"])
    return n.outputs[0]


def concrete(t, b):
    g = t.nodes.new("ShaderNodeNewGeometry").outputs["Position"]
    s = t.nodes.new("ShaderNodeSeparateXYZ")
    t.links.new(g, s.inputs[0])
    add = node(t, "ShaderNodeMath", operation="ADD")
    t.links.new(s.outputs[0], add.inputs[0])
    t.links.new(s.outputs[1], add.inputs[1])
    c = t.nodes.new("ShaderNodeCombineXYZ")
    t.links.new(add.outputs[0], c.inputs[0])
    t.links.new(s.outputs[2], c.inputs[1])
    br = node(t, "ShaderNodeTexBrick", offset=0.37)
    for k, v in (("Scale", 1), ("Mortar Size", 0.006), ("Mortar Smooth", 0.6), ("Brick Width", 2.6), ("Row Height", 0.2)):
        br.inputs[k].default_value = v
    br.inputs["Color1"].default_value = (0.46, 0.445, 0.42, 1)
    br.inputs["Color2"].default_value = (0.37, 0.36, 0.345, 1)
    br.inputs["Mortar"].default_value = (0.17, 0.165, 0.16, 1)
    t.links.new(c.outputs[0], br.inputs["Vector"])
    x = mix(t, ramp(t, noisy(t, g, 0.7), 0.35, 0.7), br.outputs[0], (0.29, 0.285, 0.28))
    x = mix(t, ramp(t, noisy(t, g, 9), 0.62, 0.72), x, (0.2, 0.2, 0.2))
    low = ramp(t, s.outputs[2], -4.5, -6.2)
    n = noisy(t, g, 1.6)
    m = node(t, "ShaderNodeMath", operation="MULTIPLY")
    t.links.new(low, m.inputs[0])
    t.links.new(ramp(t, n, 0.38, 0.6), m.inputs[1])
    x = mix(t, m.outputs[0], x, (0.06, 0.13, 0.11))
    t.links.new(x, b.inputs["Base Color"])
    bp = node(t, "ShaderNodeBump", Strength=0.35, Distance=0.03)
    t.links.new(noisy(t, g, 14), bp.inputs["Height"])
    t.links.new(bp.outputs[0], b.inputs["Normal"])


def planks(a, c, w, l, swap=False):
    def f(t, b):
        g = t.nodes.new("ShaderNodeNewGeometry").outputs["Position"]
        mp = t.nodes.new("ShaderNodeMapping")
        if swap:
            mp.inputs["Rotation"].default_value = (0, 0, math.pi / 2)
        t.links.new(g, mp.inputs[0])
        br = node(t, "ShaderNodeTexBrick", offset=0.43)
        for k, v in (("Scale", 1), ("Mortar Size", 0.004), ("Brick Width", l), ("Row Height", w)):
            br.inputs[k].default_value = v
        br.inputs["Color1"].default_value = (*a, 1)
        br.inputs["Color2"].default_value = (*c, 1)
        br.inputs["Mortar"].default_value = (a[0] * 0.25, a[1] * 0.25, a[2] * 0.25, 1)
        t.links.new(mp.outputs[0], br.inputs["Vector"])
        st = t.nodes.new("ShaderNodeMapping")
        st.inputs["Scale"].default_value = (3, 40, 40)
        t.links.new(mp.outputs[0], st.inputs[0])
        t.links.new(mix(t, ramp(t, noisy(t, st.outputs[0], 1.2), 0.3, 1.1), br.outputs[0], (a[0] * 0.45, a[1] * 0.42, a[2] * 0.4)), b.inputs["Base Color"])
    return f


def fabric(c):
    def f(t, b):
        g = t.nodes.new("ShaderNodeNewGeometry").outputs["Position"]
        t.links.new(mix(t, ramp(t, noisy(t, g, 30), 0.3, 0.75), c, tuple(v * 0.72 for v in c)), b.inputs["Base Color"])
    return f


BETON = material("beton", concrete)
OAK = material("oak", planks((0.42, 0.25, 0.13), (0.33, 0.19, 0.095), 0.16, 1.9, True))
STONE = material("stone", planks((0.36, 0.34, 0.31), (0.30, 0.285, 0.265), 0.9, 1.4))
WALNUT = material("walnut", fabric((0.20, 0.10, 0.05)))
BRONZE = material("bronze", flat((0.09, 0.06, 0.035)))
LINEN = material("linen", fabric((0.72, 0.68, 0.62)))
SHEET = material("sheet", fabric((0.80, 0.78, 0.75)))
RUST = material("rust", fabric((0.62, 0.17, 0.05)))
RUG = material("rug", fabric((0.15, 0.24, 0.27)))
SOIL = material("soil", fabric((0.05, 0.035, 0.025)))
BARK = material("bark", fabric((0.17, 0.11, 0.07)))
YELLOW = material("yellow", flat((0.95, 0.62, 0.02)))
GLASSM = material("sglass", flat((1, 1, 1)))


def lamp_mat(t, b):
    b.inputs["Base Color"].default_value = (1, 0.62, 0.3, 1)
    b.inputs["Emission Color"].default_value = (1, 0.62, 0.3, 1)
    b.inputs["Emission Strength"].default_value = 9


GLOWM = material("window", lamp_mat)


def leaf_mat(t, b):
    g = t.nodes.new("ShaderNodeNewGeometry").outputs["Position"]
    t.links.new(mix(t, ramp(t, noisy(t, g, 5), 0.3, 0.7), (0.07, 0.17, 0.045), (0.20, 0.30, 0.07)), b.inputs["Base Color"])


LEAFM = material("leaf", leaf_mat)

FRAME = Matrix()


def put(o, m, where):
    if o.type != "MESH":
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
        w = o.matrix_world.copy()
        bpy.data.objects.remove(o, do_unlink=True)
        me.transform(w)
        o = bpy.data.objects.new("m", me)
        col.objects.link(o)
    o.data.materials.clear()
    o.data.materials.append(m)
    o.data.transform(FRAME)
    where.append(o)
    return o


def solid(bm, m, where):
    me = bpy.data.meshes.new("m")
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new("m", me)
    col.objects.link(o)
    return put(o, m, where)


def mesh(verts, faces, m, where):
    me = bpy.data.meshes.new("m")
    me.from_pydata(verts, [], faces)
    o = bpy.data.objects.new("m", me)
    col.objects.link(o)
    return put(o, m, where)


def box(size, loc, m, where, bev=0.02, rz=0, rx=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((*size, 1)))
    if bev:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(size) * 0.48), segments=1 if bev < 0.04 else 3, profile=0.5, affect="EDGES")
    bm.transform(Matrix.Translation(loc) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(rx, 4, "X"))
    return solid(bm, m, where)


def cyl(r, z0, z1, loc, m, where, seg=40, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=z1 - z0, matrix=Matrix.Translation((loc[0], loc[1], (z0 + z1) / 2)))
    return solid(bm, m, where)


def ball(r, loc, m, where):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r, matrix=Matrix.Translation(loc))
    return solid(bm, m, where)


def tube(pts, r, m, where, taper=None, sides=6, closed=False):
    pts = [Vector(p) for p in pts]
    n, v, f = len(pts), [], []
    u = None
    for i, p in enumerate(pts):
        a = pts[(i - 1) % n] if closed or i else p
        b = pts[(i + 1) % n] if closed or i < n - 1 else p
        d = (b - a).normalized()
        u = d.orthogonal().normalized() if u is None else (u - d * u.dot(d)).normalized()
        w = d.cross(u)
        k = r * (taper[i] if taper else 1)
        v += [tuple(p + (u * math.cos(t) + w * math.sin(t)) * k) for t in [j / sides * 2 * math.pi for j in range(sides)]]
    for i in range(n if closed else n - 1):
        for j in range(sides):
            a, b = i * sides, (i + 1) % n * sides
            f.append((a + j, a + (j + 1) % sides, b + (j + 1) % sides, b + j))
    return mesh(v, f, m, where)


def ring(R, r, loc, m, where, seg=56):
    return tube([(loc[0] + R * math.cos(i / seg * 2 * math.pi), loc[1] + R * math.sin(i / seg * 2 * math.pi), loc[2]) for i in range(seg)], r, m, where, None, 6, True)


def arch(cx, z, w, s, n=36):
    h = w / 2
    return [(cx - h, z), (cx - h, z + s)] + [(cx - h * math.cos(i / n * math.pi), z + s + h * math.sin(i / n * math.pi)) for i in range(1, n)] + [(cx + h, z + s), (cx + h, z)]


def extrude(loops, y0, y1, m, where, bev=0.03):
    cu = bpy.data.curves.new("e", "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    for lp in loops:
        s = cu.splines.new("POLY")
        s.points.add(len(lp) - 1)
        for i, p in enumerate(lp):
            s.points[i].co = (p[0], p[1], 0, 1)
        s.use_cyclic_u = True
    cu.extrude = (y1 - y0) / 2 - bev
    cu.bevel_depth = bev
    cu.bevel_resolution = 1
    cu.offset = -bev
    o = bpy.data.objects.new("e", cu)
    col.objects.link(o)
    o.rotation_euler = (math.pi / 2, 0, 0)
    o.location.y = (y0 + y1) / 2
    bpy.context.view_layer.update()
    return put(o, m, where)


def glazing(cx, z, w, s, y, cols, where, t=0.05):
    p = arch(cx, z, w, s)
    mesh([(a, y, b) for a, b in p], [list(range(len(p)))], GLASSM, GLASS)
    h = w / 2
    for i in range(1, cols):
        x = -h + w * i / cols
        top = s + math.sqrt(max(0, h * h - x * x))
        box((t, 0.09, top), (cx + x, y, z + top / 2), BRONZE, where, 0)
    box((w, 0.09, t), (cx, y, z + s), BRONZE, where, 0)
    box((w, 0.12, 0.08), (cx, y, z + 0.04), BRONZE, where, 0)
    q = [(a, y, b) for a, b in arch(cx, z, w - 0.05, s)]
    tube(q, 0.045, BRONZE, where)


def light(loc, power, size, color=(1, 0.68, 0.40), rot=(0, 0, 0)):
    d = bpy.data.lights.new("l", "AREA")
    d.energy, d.size, d.color = power, size, color
    d.shape = "DISK"
    o = bpy.data.objects.new("l", d)
    col.objects.link(o)
    o.matrix_world = FRAME @ Matrix.Translation(loc) @ Matrix.Rotation(rot[0], 4, "X")


def grid(nx, ny, f, m, where):
    v = [f(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    q = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    return mesh(v, q, m, where)


def drape(cx, y0, y1, z, w, drop, amp, m, where, seed=0, n=44):
    full = w + 2 * drop

    def f(a, b):
        s = (a - 0.5) * full
        side = max(0, abs(s) - w / 2)
        x = math.copysign(min(abs(s), w / 2 + 0.05 * min(1, side * 8)), s)
        y = y0 + (y1 - y0) * b
        zz = z - max(0, side - 0.03)
        k = noise.noise(Vector((s * 1.4 + seed, y * 2.1, 3))) + 0.6 * noise.noise(Vector((s * 3.1, y * 4.2 + seed, 7)))
        if side > 0:
            x += math.copysign((0.05 + 0.06 * math.sin(y * 13 + seed)) * min(1, side * 4), s)
            return (cx + x, y, zz)
        return (cx + x, y, zz + amp * k + amp)
    return grid(n, n, f, m, where)


def pillow(loc, w, h, d, m, where, tilt):
    nu, nv = 18, 12
    v, q = [], []
    sp = lambda x, e: math.copysign(abs(x) ** e, x)
    for j in range(nv + 1):
        p = -math.pi / 2 + math.pi * j / nv
        for i in range(nu):
            t = 2 * math.pi * i / nu
            x, y = w / 2 * sp(math.cos(t), 0.45) * sp(math.cos(p), 0.5), h / 2 * sp(math.sin(t), 0.45) * sp(math.cos(p), 0.5)
            z = d / 2 * math.sin(p) * (1 - 0.5 * (abs(2 * x / w) ** 3 + abs(2 * y / h) ** 3) / 2)
            q0 = Matrix.Rotation(tilt, 3, "X") @ Vector((x, y, z))
            v.append(tuple(q0 + Vector(loc)))
    for j in range(nv):
        for i in range(nu):
            q.append((j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i))
    return mesh(v, q, m, where)


def curtain(x, y0, y1, z0, z1, m, where, flip):
    n = int((y1 - y0) * 26)
    return grid(n, 6, lambda a, b: (x + 0.07 * math.sin(a * n * 0.75) * (0.75 + 0.25 * b), y0 + (y1 - y0) * (1 - a if flip else a), z0 + (z1 - z0) * b), m, where)


def chair(x, y, z, rz, m, where, k=1.0):
    r = Matrix.Rotation(rz, 3, "Z")
    at = lambda a, b, c: tuple(Vector((x, y, z + c * k)) + r @ Vector((a * k, b * k, 0)))
    box((0.62 * k, 0.6 * k, 0.16 * k), at(0, 0, 0.42), m, where, 0.06, rz)
    box((0.62 * k, 0.13 * k, 0.5 * k), at(0, 0.29, 0.7), m, where, 0.06, rz, 0.0)
    for sx in (-1, 1):
        box((0.1 * k, 0.6 * k, 0.26 * k), at(sx * 0.33, 0.02, 0.56), m, where, 0.045, rz)
        for sy in (-1, 1):
            box((0.035 * k, 0.035 * k, 0.36 * k), at(sx * 0.26, sy * 0.24, 0.18), BRONZE, where, 0, rz)


def suite(cx, y, z, where, hero, tone=RUST):
    box((4.0, 5.0, 0.06), (cx, y + 2.7, z + 0.03), OAK, where, 0)
    for i in range(27 if hero else 13):
        k = 26 if hero else 12
        x = -1.92 + 3.84 * i / k
        top = 1.25 + math.sqrt(max(0, 2.0 ** 2 - x * x))
        box((3.84 / k * 0.62, 0.07, min(top, 2.35)), (cx + x, y + 5.12, z + min(top, 2.35) / 2), WALNUT, where, 0)
    box((3.8, 0.03, 0.03), (cx, y + 5.06, z + 2.4), GLOWM, GLOW, 0)
    by = y + 2.75
    box((2.5, 2.7, 0.2), (cx, by + 0.75, z + 0.2), WALNUT, where, 0.03)
    box((2.1, 2.25, 0.3), (cx, by + 0.85, z + 0.43), SHEET, where, 0.1)
    drape(cx, by - 0.32, by + 1.25, z + 0.59, 2.12, 0.26, 0.028, SHEET, where, cx, 44 if hero else 14)
    drape(cx, by - 0.26, by + 0.42, z + 0.625, 2.16, 0.33, 0.022, tone, where, cx + 5, 36 if hero else 12)
    box((2.7, 0.16, 0.95), (cx, by + 2.12, z + 0.72), LINEN, where, 0.07)
    for s in (-1, 1):
        pillow((cx + s * 0.52, by + 1.78, z + 0.82), 0.86, 0.56, 0.3, SHEET, where, 0.95)
        pillow((cx + s * 0.42, by + 1.5, z + 0.76), 0.6, 0.42, 0.24, tone if s > 0 else LINEN, where, 0.8)
        cyl(0.2, z + 0.06, z + 0.5, (cx + s * 1.55, by + 1.85), WALNUT, where, 24)
        cyl(0.03, z + 0.5, z + 0.72, (cx + s * 1.55, by + 1.85), BRONZE, where, 10)
        cyl(0.17, z + 0.72, z + 0.98, (cx + s * 1.55, by + 1.85), GLOWM, GLOW, 24, 0.11)
        curtain(cx + s * 1.86, y + 0.2, y + 1.25, z + 0.05, z + 1.85, LINEN, where, s > 0)
    box((2.9, 1.7, 0.03), (cx, y + 1.65, z + 0.075), RUG, where, 0)
    chair(cx - 1.05, y + 1.45, z + 0.07, 2.5, tone, where)
    cyl(0.24, z + 0.5, z + 0.53, (cx - 0.25, y + 1.35), WALNUT, where, 28)
    cyl(0.025, z + 0.08, z + 0.5, (cx - 0.25, y + 1.35), BRONZE, where, 8)
    light((cx, y + 2.6, z + 2.95), 58, 1.6)
    light((cx, y + 4.7, z + 2.2), 22, 1.0)


leafv, leaff = [], []


def leaf(p, d, up, l, w, bend=0.15, n=2):
    d = d.normalized()
    s = d.cross(up)
    s = s.normalized() if s.length > 1e-4 else Vector((1, 0, 0))
    u = s.cross(d)
    b = len(leafv)
    for i in range(n + 1):
        t = i / n
        c = p + d * l * t - Vector((0, 0, 1)) * bend * l * t * t * 1.6
        h = w * math.sin(math.pi * min(1, 0.12 + t * 0.86)) ** 0.8 / 2
        leafv.extend([tuple(FRAME @ (c - s * h + u * h * 0.35)), tuple(FRAME @ (c + s * h + u * h * 0.35))])
    for i in range(n):
        k = b + i * 2
        leaff.append((k, k + 1, k + 3, k + 2))


def rv():
    return Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized()


def branch(p, d, l, r, depth, where, kids, dens):
    pts, q, v = [p.copy()], p.copy(), d.normalized()
    for i in range(4):
        v = (v + rv() * 0.17 + Vector((-0.25 * max(0, abs(q.x) - 2.6) * math.copysign(1, q.x), 0, 0.05))).normalized()
        if abs(q.x + v.x * l / 4) > 4.2:
            v.x = 0
        q = q + v * l / 4
        pts.append(q.copy())
    tube(pts, r, BARK, where, [1, 0.92, 0.84, 0.76, 0.66], 8 if depth > 2 else 5 if depth > 1 else 3)
    if depth <= 1:
        for i in range(dens):
            t = random.random()
            c = pts[1].lerp(pts[-1], t) + rv() * random.uniform(0.02, 0.32)
            if abs(c.x) > 4.1 or c.y > 7.5 or c.y < -2.1:
                continue
            leaf(c, (v * 0.5 + rv()).normalized(), Vector((0, 0, 1)) + rv() * 0.4, random.uniform(0.16, 0.27), random.uniform(0.07, 0.11))
    if depth > 0:
        o = random.random() * 6.28
        for i in range(kids):
            a = o + i / kids * 6.283
            s = v.orthogonal().normalized()
            e = (Matrix.Rotation(a, 3, v) @ s)
            branch(pts[-1] if i else pts[3], (v + e * random.uniform(0.6, 0.95)).normalized(), l * random.uniform(0.62, 0.78), r * 0.62, depth - 1, where, kids, dens)


def fern(x, y, z, n, l):
    for i in range(n):
        a = i * 2.4 + random.random() * 0.5
        e = random.uniform(0.5, 1.3)
        leaf(Vector((x, y, z)), Vector((math.cos(a), math.sin(a), e)), Vector((0, 0, 1)), l * random.uniform(0.7, 1.15), l * random.uniform(0.16, 0.3), 0.42, 6)


def hall():
    z, w, s = -4.6, 9.0, 5.75
    extrude([arch(0, z - 0.4, w + 1.0, s + 0.4, 64), arch(0, z, w, s, 64)], -3.4, 8.4, BETON, HERO, 0.04)
    extrude([arch(0, z, w + 0.4, s, 64)], 7.9, 8.4, BETON, HERO)
    glazing(0, z, w, s, -2.5, 6, HERO, 0.07)
    box((w, 0.1, 0.07), (0, -2.5, z + 2.9), BRONZE, HERO, 0)
    box((w, 10.6, 0.08), (0, 2.8, z + 0.04), STONE, HERO, 0)
    for r, x, y, h in ((2.0, 0.5, 3.4, 0.55), (1.15, -3.0, 5.4, 0.5), (1.15, 3.2, 6.0, 0.5)):
        cyl(r, z, z + h, (x, y), BETON, HERO, 56)
        cyl(r - 0.14, z + h, z + h + 0.02, (x, y), SOIL, HERO, 40)
        ring(r + 0.02, 0.03, (x, y, z + 0.13), GLOWM, GLOW)
        for i in range(int(r * 9)):
            a, d = random.random() * 6.283, r * math.sqrt(random.random()) * 0.82
            fern(x + d * math.cos(a), y + d * math.sin(a), z + h, 10, random.uniform(0.5, 0.95))
    branch(Vector((0.5, 3.4, z + 0.5)), Vector((0.06, 0, 1)), 3.3, 0.17, 4, HERO, 3, 26)
    branch(Vector((-3.0, 5.4, z + 0.45)), Vector((0.1, 0, 1)), 2.2, 0.1, 3, HERO, 3, 34)
    branch(Vector((3.2, 6.0, z + 0.45)), Vector((-0.1, 0, 1)), 2.5, 0.1, 3, HERO, 3, 34)
    for x, y, a in ((-2.9, -0.9, 0.3), (-1.7, 1.6, 1.1), (2.9, -0.7, 0.7), (3.3, 2.2, 0.2)):
        cyl(0.48, z + 0.76, z + 0.8, (x, y), WALNUT, HERO, 36)
        cyl(0.035, z + 0.1, z + 0.76, (x, y), BRONZE, HERO, 10)
        cyl(0.26, z + 0.08, z + 0.11, (x, y), BRONZE, HERO, 24)
        cyl(0.05, z + 0.8, z + 0.93, (x + 0.1, y), GLOWM, GLOW, 12)
        for k in range(2):
            t = a + k * math.pi
            chair(x + 0.82 * math.cos(t), y + 0.82 * math.sin(t), z + 0.08, t - math.pi / 2, (RUST, LINEN)[k], HERO, 0.9)
    for x, y, d in ((-2.9, -0.9, 3.0), (-1.7, 1.6, 4.0), (2.9, -0.7, 3.2), (3.3, 2.2, 4.1), (-3.6, 3.4, 4.6), (0.2, -1.2, 5.6)):
        top = z + s + math.sqrt(max(0, 4.5 ** 2 - x * x))
        cyl(0.012, z + d + 0.15, top, (x, y), BRONZE, HERO, 6)
        ball(0.2, (x, y, z + d), GLOWM, GLOW)
    for sx in (-1, 1):
        box((0.05, 9.6, 0.05), (sx * 4.44, 2.9, z + s), GLOWM, GLOW, 0)
        for i in range(12):
            fern(sx * 4.35, -1.2 + i * 0.78, z + s + 0.08, 7, 0.75)
    light((0, 1.2, z + s + 3.6), 520, 4.5)
    light((0, 6.6, z + s + 1), 190, 3)
    light((0, -1.8, z + 5.4), 90, 2.5)
    cyl(1.95, 5.2, 6.42, (0, 0), BETON, HERO, 64)
    cyl(1.74, 6.42, 6.56, (0, 0), YELLOW, HERO, 64)
    cyl(1.66, 6.56, 6.6, (0, 0), BETON, HERO, 64)
    ring(1.72, 0.045, (0, 0, 6.42), GLOWM, GLOW)
    for i in range(6):
        box((5.6 + i * 0.5, 0.42, 0.2), (0, -3.6 - i * 0.4, z - 0.1 - i * 0.2), BETON, HERO, 0.015)
    box((11.6, 3.2, 3), (0, -4.3, z - 2.72), BETON, REST, 0.04)
    box((10.6, 12, 3), (0, 2.6, z - 1.7), BETON, REST, 0.04)


def wing(side, uppers, hero):
    global FRAME
    FRAME = Matrix.Translation((side * 5.3, 0.4, 0)) @ Matrix.Rotation(-side * math.radians(15), 4, "Z")
    z, up = -4.75, -0.75
    xs = [side * 2.55, side * 7.25]
    lo, hi = sorted((side * 0.05, side * 9.75))
    extrude([[(lo, z - 2.6), (lo, up), (hi, up), (hi, z - 2.6)]] + [arch(x, z, 4.0, 1.2) for x in xs], 0, 6.4, BETON, REST, 0.04)
    box((hi - lo, 0.3, 4.1), ((lo + hi) / 2, 5.9, z + 2), BETON, REST, 0)
    box((hi - lo + 0.3, 7.0, 0.16), ((lo + hi) / 2, 3.1, up + 0.02), BETON, REST, 0.03)
    box((hi - lo + 0.8, 1.6, 2.4), ((lo + hi) / 2, -0.6, z - 1.35), BETON, REST, 0.04)
    for i, x in enumerate(xs):
        glazing(x, z, 4.0, 1.2, 0.55, 3, REST)
        suite(x, 0.55, z, REST, False, (LINEN, RUST)[i])
    for i, x in enumerate(xs):
        if i not in uppers:
            continue
        w = HERO if i == hero else REST
        zz = up + 0.1
        extrude([arch(x, zz - 0.05, 4.66, 1.3, 48), arch(x, zz, 4.0, 1.25, 48)], 0.9, 7.4, BETON, w, 0.035)
        extrude([arch(x, zz, 4.2, 1.25, 48)], 6.9, 7.4, BETON, w)
        glazing(x, zz, 4.0, 1.25, 1.75, 3, w)
        suite(x, 1.75, zz, w, i == hero)
        box((4.0, 0.9, 0.05), (x, 1.32, zz + 0.05), OAK, w, 0)
    for i in range(5):
        x = lo + (hi - lo) * (i + 0.5) / 5
        cyl(0.05, up + 0.1, up + 0.42, (x, 0.12), BRONZE, REST, 10)
        cyl(0.07, up + 0.42, up + 0.5, (x, 0.12), GLOWM, GLOW, 12)
        light((x, 0.12, up + 0.95), 9, 0.25)
        light((x, -0.35, up - 0.1), 16, 0.3)
    FRAME = Matrix()


hall()
wing(-1, (0, 1), 1)
wing(1, (0,), None)
me = bpy.data.meshes.new("leaf")
me.from_pydata(leafv, [], leaff)
lo = bpy.data.objects.new("leaf", me)
col.objects.link(lo)
me.materials.append(LEAFM)
print('BUILT', len(HERO), len(REST), len(leafv))

world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.22, 0.42, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.2
light((-16, -16, 24), 3400, 12, (0.42, 0.74, 1.0))
bpy.context.view_layer.update()
for o in bpy.data.objects:
    if o.type == "LIGHT" and o.data.energy == 3400:
        o.rotation_mode = "QUATERNION"
        o.location = (-16, -16, 24)
        o.rotation_quaternion = (Vector((0, 0, -1)) - Vector((-16, -16, 24))).to_track_quat("-Z", "Y")


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    return o


hero, rest, glow, glass = join(HERO, "hero"), join(REST, "rest"), join(GLOW, "window"), join(GLASS, "sglass")
glass.hide_render = True
scene.render.engine = "CYCLES"
pr = bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type = "OPTIX"
pr.get_devices()
for d in pr.devices:
    d.use = d.type == "OPTIX"
scene.cycles.device = "GPU"
scene.cycles.samples = SPP
scene.cycles.use_denoising = True
scene.cycles.sample_clamp_indirect = 6
scene.cycles.max_bounces = 7
bk = scene.render.bake
bk.margin = 6
bk.use_pass_glossy = False

if SPP < 100:
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    col.objects.link(cam)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 1100, 620
    scene.view_settings.view_transform = "AgX"
    for k, (p, t, l) in enumerate([((4, -32, 5), (0, 0, 0), 45), ((-13.5, -11, 2.4), (-12.2, 1.5, 0.7), 40), ((5, -18, 2.5), (0, 0, 0.4), 40)]):
        cam.location = p
        cam.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
        cam.data.lens = l
        scene.render.filepath = os.path.join(OUT, f"hotel-{k}.png")
        bpy.ops.render.render(write_still=True)
    sys.exit()


def bake(o, size, name):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    while o.data.uv_layers:
        o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name="uv")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=1.6 / size, area_weight=0.0, margin_method="ADD")
    bpy.ops.object.mode_set(mode="OBJECT")
    img = bpy.data.images.new(name, size, size, float_buffer=True, alpha=False)
    for m in {s.material for s in o.material_slots}:
        n = m.node_tree.nodes.new("ShaderNodeTexImage")
        n.image = img
        m.node_tree.nodes.active = n
    bpy.ops.object.bake(type="COMBINED")
    a = np.empty(size * size * 4, np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(size, size, 4)[::-1, :, :3]
    np.save(os.path.join(OUT, name + ".npy"), a.astype(np.float16))
    print("BAKED", name, a.mean(), a.max())


bake(hero, 4096, "hotel-a")
bake(rest, 2048, "hotel-b")
ca = lo.data.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
lo.data.color_attributes.active_color = ca
bpy.ops.object.select_all(action="DESELECT")
lo.select_set(True)
bpy.context.view_layer.objects.active = lo
bk.target = "VERTEX_COLORS"
bpy.ops.object.bake(type="COMBINED")
c = np.empty(len(ca.data) * 4, np.float32)
ca.data.foreach_get("color", c)
c = c.reshape(-1, 4)
c[:, :3] = np.sqrt(np.clip(c[:, :3], 0, 4) / 4)
c[:, 3] = 1
ca.data.foreach_set("color", c.ravel())
bpy.ops.object.select_all(action="DESELECT")
for o, m in ((hero, "hotela"), (rest, "hotelb")):
    mm = material(m, flat((1, 1, 1)))
    o.data.materials.clear()
    o.data.materials.append(mm)
for o in (hero, rest, glow, glass, lo):
    o.select_set(True)
p = os.path.join(OUT, "station.glb")
bpy.ops.export_scene.gltf(filepath=p, export_format="GLB", use_selection=True, export_yup=True, export_texcoords=True, export_normals=False, export_animations=False, export_vertex_color="ACTIVE")
print("EXPORT", os.path.getsize(p), [len(o.data.vertices) for o in (hero, rest, glow, glass, lo)])
