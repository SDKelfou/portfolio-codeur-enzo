import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT, FONT = ARGS[0], ARGS[1]
WHAT = ARGS[2:] or ["capsule", "life", "title"]
random.seed(7)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


MATS = {}


def mat(name, color, rough=0.5, metal=0.0, emit=0.0, alpha=1.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*color, 1)
        b.inputs["Emission Strength"].default_value = emit
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    return m


def obj(name, me, m, smooth=True):
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if m:
        o.data.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def from_bm(name, bm, m, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    return obj(name, me, m, smooth)


def lathe(name, prof, m, seg=64, axis="Z", loc=(0, 0, 0), close=False):
    bm = bmesh.new()
    rings = []
    for r, z in prof:
        ring = []
        if r < 1e-5:
            ring = [bm.verts.new((0, 0, z))] * seg
        else:
            for i in range(seg):
                a = i / seg * 2 * math.pi
                ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(ring)
    n = len(rings)
    for k in range(n if close else n - 1):
        a, b = rings[k], rings[(k + 1) % n]
        for i in range(seg):
            j = (i + 1) % seg
            vs = []
            for v in (a[i], a[j], b[j], b[i]):
                if v not in vs:
                    vs.append(v)
            if len(vs) > 2:
                try:
                    bm.faces.new(vs)
                except ValueError:
                    pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = from_bm(name, bm, m)
    if axis == "Y":
        o.rotation_euler = (math.pi / 2, 0, 0)
    if axis == "X":
        o.rotation_euler = (0, math.pi / 2, 0)
    o.location = loc
    return o


def torus(name, R, r, m, loc=(0, 0, 0), rot=(0, 0, 0), seg=72, ms=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=ms, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def box(name, size, loc, m, bev=0.03, rot=(0, 0, 0), seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if bev:
        b = o.modifiers.new("b", "BEVEL")
        b.width = bev
        b.segments = seg
        b.harden_normals = True
    bpy.ops.object.shade_smooth()
    return o


def tube(name, pts, r, m, seg=10, taper=None, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    s = cu.splines.new("NURBS")
    s.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        s.points[i].co = (*p, 1)
        s.points[i].radius = taper[i] if taper else 1
    s.use_endpoint_u = True
    s.order_u = 3
    s.use_cyclic_u = cyclic
    s.resolution_u = 5
    cu.bevel_depth = r
    cu.bevel_resolution = max(1, seg // 4)
    cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(m)
    return o


def bolts(R, z, n, m, r=0.022, axis="Z", loc=(0, 0, 0)):
    bm = bmesh.new()
    for i in range(n):
        a = (i + 0.5) / n * 2 * math.pi
        p = Vector((R * math.cos(a), R * math.sin(a), z))
        if axis == "Y":
            p = Vector((p.x, -p.z, p.y))
        bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=r, matrix=Matrix.Translation(p + Vector(loc)))
    return from_bm("bolts", bm, m)


def finish(objs, name):
    dg = bpy.context.evaluated_depsgraph_get()
    groups = {}
    for o in objs:
        ev = o.evaluated_get(dg)
        me = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
        me.transform(o.matrix_world)
        mt = o.data.materials[0]
        groups.setdefault(mt.name, []).append((me, mt))
    out = []
    for k, lst in groups.items():
        os_ = []
        for me, mt in lst:
            n = bpy.data.objects.new("tmp", me)
            me.materials.clear()
            me.materials.append(mt)
            bpy.context.collection.objects.link(n)
            os_.append(n)
        bpy.ops.object.select_all(action="DESELECT")
        for n in os_:
            n.select_set(True)
        bpy.context.view_layer.objects.active = os_[0]
        if len(os_) > 1:
            bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active
        j.name = name + "_" + k
        out.append(j)
    for o in objs:
        bpy.data.objects.remove(o, do_unlink=True)
    return out


def export(path, sel=None):
    bpy.ops.object.select_all(action="DESELECT")
    for o in sel or bpy.context.collection.objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                              export_texcoords=False, export_normals=True, export_animations=False, export_vertex_color="ACTIVE" if "life" in path else "NONE")
    print("EXPORT", path, os.path.getsize(path))


def capsule():
    reset()
    MATS.clear()
    yel = mat("yellow", (1.0, 0.80, 0.0), 0.32)
    dark = mat("dark", (0.018, 0.021, 0.026), 0.42, 0.4)
    steel = mat("steel", (0.62, 0.64, 0.66), 0.26, 1.0)
    warm = mat("warm", (1.0, 0.62, 0.28), 0.5, 0, 4)
    lamp = mat("lamp", (0.85, 0.95, 1.0), 0.3, 0, 8)
    seat = mat("seat", (0.32, 0.10, 0.045), 0.62)
    inner = mat("inner", (0.42, 0.36, 0.30), 0.7)
    glass = mat("glass", (0.8, 0.92, 1.0), 0.03, 0, 0, 0.14)
    L = []
    R = 1.5
    a0 = math.radians(52)
    prof = []
    for i in range(41):
        a = a0 + (math.pi - a0) * i / 40
        prof.append((R * math.sin(a), R * math.cos(a)))
    th = 0.09
    inn = [((R - th) * math.sin(a0 + (math.pi - a0) * i / 24), (R - th) * math.cos(a0 + (math.pi - a0) * i / 24)) for i in range(25)]
    L.append(lathe("shell", [prof[0]] + prof, yel, 96, "Y"))
    L.append(lathe("liner", inn, inner, 64, "Y"))
    rr, rz = R * math.sin(a0), R * math.cos(a0)
    ring = [(rr - 0.13, rz - 0.05), (rr - 0.13, rz + 0.075), (rr - 0.10, rz + 0.105), (rr + 0.06, rz + 0.105), (rr + 0.095, rz + 0.07), (rr + 0.095, rz - 0.06), (rr + 0.06, rz - 0.1), (rr - 0.02, rz - 0.1)]
    L.append(lathe("bezel", ring, dark, 96, "Y", close=True))
    L.append(torus("bezelring", rr + 0.0, 0.028, steel, (0, -(rz + 0.105), 0), (math.pi / 2, 0, 0), 96, 10))
    L.append(bolts(rr + 0.055, rz + 0.105, 28, steel, 0.02, "Y"))
    dome = []
    for i in range(25):
        a = a0 * i / 24
        dome.append(((R - 0.035) * math.sin(a), (R - 0.035) * math.cos(a)))
    L.append(lathe("glass", dome, glass, 64, "Y"))
    for ang, w in ((82, 0.018), (118, 0.018), (150, 0.016)):
        a = math.radians(ang)
        L.append(torus("seam", (R + 0.002) * math.sin(a), w, dark, (0, -R * math.cos(a), 0), (math.pi / 2, 0, 0), 96, 8))
    a = math.radians(100)
    band = [((R + 0.012) * math.sin(math.radians(x)), (R + 0.012) * math.cos(math.radians(x))) for x in (94, 97, 100, 103, 106)]
    L.append(lathe("band", band, dark, 96, "Y"))
    for sx in (-1, 1):
        c = Vector((sx * R * 0.985, 0.12, 0.12))
        port = [(0.0, 0.03), (0.22, 0.03), (0.22, 0.07), (0.30, 0.07), (0.33, 0.04), (0.33, -0.08)]
        o = lathe("port", port[2:], steel, 40, "X", c)
        if sx < 0:
            o.rotation_euler = (0, -math.pi / 2, 0)
        L.append(o)
        o = lathe("portlight", [(0.0, 0.045), (0.215, 0.04), (0.23, 0.0)], warm, 32, "X", c)
        if sx < 0:
            o.rotation_euler = (0, -math.pi / 2, 0)
        L.append(o)
    L.append(lathe("collar", [(0.0, 1.44), (0.44, 1.44), (0.50, 1.40), (0.50, 1.54), (0.46, 1.60), (0.30, 1.62), (0.27, 1.66), (0.27, 1.80), (0.23, 1.85), (0.0, 1.85)], dark, 48))
    L.append(bolts(0.385, 1.615, 12, steel, 0.022))
    L.append(lathe("socket", [(0.0, 1.84), (0.15, 1.84), (0.17, 1.88), (0.17, 2.10), (0.12, 2.2), (0.075, 2.42), (0.06, 2.75), (0.05, 2.76), (0, 2.76)], steel, 32))
    for i in range(3):
        L.append(torus("grip", 0.172, 0.016, dark, (0, 0, 1.93 + i * 0.06), (0, 0, 0), 32, 8))
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        p = [(0.42 * math.cos(a), 0.42 * math.sin(a), 1.56), (0.36 * math.cos(a), 0.36 * math.sin(a), 1.95), (0.14 * math.cos(a), 0.14 * math.sin(a), 2.12)]
        L.append(tube("strut", p, 0.028, steel))
    for sx in (-1, 1):
        x = sx * 0.86
        L.append(tube("skid", [(x, -1.05, -1.42), (x, -0.98, -1.60), (x, -0.8, -1.66), (x, 0.0, -1.66), (x, 0.8, -1.66), (x, 0.98, -1.60), (x, 1.05, -1.42)], 0.062, dark, 12))
        for y in (-0.55, 0.55):
            L.append(tube("leg", [(x, y, -1.64), (x * 0.95, y, -1.35), (x * 0.86, y * 0.95, -1.02)], 0.045, steel))
        L.append(tube("tank", [(sx * 1.42, -0.62, -0.72), (sx * 1.42, -0.55, -0.72), (sx * 1.42, 0.75, -0.72), (sx * 1.42, 0.82, -0.72)], 0.21, yel, 28, [0.55, 1, 1, 0.55]))
        for y in (-0.3, 0.5):
            L.append(torus("strap", 0.213, 0.02, dark, (sx * 1.42, y, -0.72), (math.pi / 2, 0, 0), 32, 8))
            L.append(box("mount", (0.3, 0.09, 0.09), (sx * 1.2, y, -0.72), dark, 0.02))
        o = lathe("shroud", [(0.27, -0.13), (0.30, -0.12), (0.31, 0.0), (0.295, 0.13), (0.27, 0.14), (0.255, 0.0)], dark, 40, "Y", (sx * 1.12, 1.18, 0.42), close=True)
        L.append(o)
        L.append(lathe("hub", [(0, -0.12), (0.05, -0.08), (0.06, 0.05), (0, 0.12)], steel, 20, "Y", (sx * 1.12, 1.18, 0.42)))
        for k in range(5):
            aa = k / 5 * 2 * math.pi
            L.append(box("blade", (0.2, 0.012, 0.075), (sx * 1.12 + 0.145 * math.cos(aa), 1.18, 0.42 + 0.145 * math.sin(aa)), steel, 0.004, (0.5, -aa, 0), 1))
        L.append(tube("arm", [(sx * 1.12, 1.18, 0.14), (sx * 1.0, 1.05, 0.2), (sx * 0.86, 0.95, 0.3)], 0.045, steel))
    L.append(tube("bar", [(-1.12, -0.72, 1.12), (-0.7, -0.88, 1.36), (0, -0.95, 1.44), (0.7, -0.88, 1.36), (1.12, -0.72, 1.12)], 0.04, dark))
    for x, y, z in ((-0.98, -0.8, 1.22), (-0.42, -0.95, 1.43), (0.42, -0.95, 1.43), (0.98, -0.8, 1.22)):
        L.append(lathe("can", [(0.0, -0.16), (0.09, -0.15), (0.125, -0.06), (0.135, 0.1), (0.115, 0.1), (0.10, 0.05)], dark, 28, "Y", (x, y - 0.05, z)))
        L.append(lathe("lens", [(0.0, 0.085), (0.112, 0.07)], lamp, 28, "Y", (x, y - 0.05, z)))
    L.append(lathe("floor", [(0, -0.74), (1.17, -0.74), (1.17, -0.8)], inner, 48))
    L.append(torus("cove", 1.12, 0.025, warm, (0, 0, -0.70), (0, 0, 0), 64, 8))
    L.append(torus("cove2", 0.72, 0.022, warm, (0, 0.05, 1.12), (0, 0, 0), 48, 8))
    for sx in (-1, 1):
        x = sx * 0.42
        L.append(box("cushion", (0.58, 0.60, 0.20), (x, -0.02, -0.40), seat, 0.085, (0.08, 0, 0), 5))
        L.append(box("back", (0.58, 0.18, 0.82), (x, 0.36, 0.02), seat, 0.085, (-0.24, 0, 0), 5))
        L.append(box("head", (0.36, 0.13, 0.20), (x, 0.50, 0.50), seat, 0.06, (-0.24, 0, 0), 4))
        L.append(lathe("post", [(0.07, -0.74), (0.07, -0.5), (0.2, -0.48), (0, -0.48)], steel, 20, "Z", (x, 0.05, 0)))
        L.append(box("armrest", (0.07, 0.44, 0.05), (sx * 0.76, 0.02, -0.16), dark, 0.02))
    L.append(box("console", (0.9, 0.2, 0.05), (0, -0.78, -0.42), dark, 0.02, (0.5, 0, 0)))
    for i in range(7):
        L.append(box("key", (0.06, 0.05, 0.02), (-0.33 + i * 0.11, -0.80, -0.38), warm if i % 3 == 0 else steel, 0.005, (0.5, 0, 0), 1))
    L.append(lathe("belly", [(0.0, -1.62), (0.42, -1.60), (0.5, -1.54), (0.52, -1.38), (0.6, -1.33)], dark, 48))
    L.append(torus("bellylight", 0.30, 0.03, lamp, (0, 0, -1.615), (0, 0, 0), 48, 8))
    export(os.path.join(OUT, "capsule.glb"), finish(L, "cap"))


def loft(name, sections, m, seg=28):
    bm = bmesh.new()
    rings = []
    for (y, zc, w, h, flat) in sections:
        ring = []
        for i in range(seg):
            a = i / seg * 2 * math.pi
            c, s = math.cos(a), math.sin(a)
            hh = h * (flat if s < 0 else 1)
            ring.append(bm.verts.new((w * math.copysign(abs(c) ** 0.92, c), y, zc + hh * math.copysign(abs(s) ** 0.92, s))))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return from_bm(name, bm, m)


def fin(name, spine, chord, thick, m, up=(0, 0, 1), sweepdir=(0, 1, 0)):
    bm = bmesh.new()
    rings = []
    up, sd = Vector(up), Vector(sweepdir)
    seg = 14
    for k, (p, c, t) in enumerate(zip(spine, chord, thick)):
        ring = []
        for i in range(seg):
            a = i / seg * 2 * math.pi
            x = (1 - math.cos(a)) * 0.5
            yy = math.sin(a) * (1 - x * 0.75) * (0.6 + 0.4 * math.sqrt(max(x, 0)))
            ring.append(bm.verts.new(Vector(p) + sd * (x * c) + up * (yy * t)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(rings[-1])
    bm.faces.new(rings[0])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return from_bm(name, bm, m)


def paint(o, fn):
    me = o.data
    att = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
    for i, v in enumerate(me.vertices):
        c = fn(o.matrix_world @ v.co, me.vertex_normals[i].vector)
        att.data[i].color = (*c, 1)
    me.color_attributes.active_color = att


def join(L, name):
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    for o in L:
        o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]
    bpy.ops.object.convert(target="MESH")
    if len(L) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def smoothmod(o, lv=1):
    s = o.modifiers.new("s", "SUBSURF")
    s.levels = lv
    s.render_levels = lv
    return o


def whale(skin):
    S = [(-13.0, 0.15, 0.10, 0.08, 1), (-12.8, 0.12, 0.62, 0.34, 1), (-12.0, 0.10, 1.15, 0.62, 1.1), (-10.6, 0.08, 1.52, 0.95, 1.25), (-8.8, 0.06, 1.75, 1.32, 1.35),
         (-6.8, 0.05, 1.88, 1.62, 1.32), (-4.5, 0.05, 1.95, 1.80, 1.18), (-2.0, 0.05, 1.92, 1.82, 1.08), (0.5, 0.06, 1.75, 1.70, 1.0), (3.0, 0.10, 1.45, 1.48, 0.95),
         (5.5, 0.18, 1.08, 1.20, 0.92), (7.8, 0.26, 0.72, 0.92, 0.9), (9.6, 0.32, 0.42, 0.66, 0.9), (11.0, 0.36, 0.24, 0.42, 0.9), (12.0, 0.38, 0.16, 0.24, 0.9), (12.6, 0.38, 0.10, 0.1, 0.9)]
    body = smoothmod(loft("body", S, skin, 24), 1)
    L = [body]
    for sx in (-1, 1):
        sp = [(sx * 1.55, -7.4, -0.75), (sx * 2.3, -7.0, -1.15), (sx * 3.2, -6.2, -1.6), (sx * 4.1, -5.1, -1.95), (sx * 4.8, -4.0, -2.1), (sx * 5.1, -3.3, -2.1)]
        L.append(smoothmod(fin("flip", sp, [1.35, 1.5, 1.4, 1.1, 0.62, 0.12], [0.22, 0.2, 0.15, 0.1, 0.05, 0.02], skin)))
        fl = [(0, 11.2, 0.38), (sx * 0.7, 11.5, 0.38), (sx * 1.7, 12.1, 0.36), (sx * 2.7, 12.9, 0.36), (sx * 3.5, 13.8, 0.40), (sx * 3.8, 14.3, 0.42)]
        L.append(smoothmod(fin("fluke", fl, [1.5, 1.75, 1.6, 1.15, 0.55, 0.08], [0.17, 0.14, 0.1, 0.07, 0.04, 0.01], skin)))
    d = [(0, 5.3, 1.25), (0, 5.8, 1.6), (0, 6.35, 1.9), (0, 6.75, 2.0)]
    L.append(smoothmod(fin("dorsal", d, [1.6, 1.05, 0.6, 0.1], [0.12, 0.09, 0.05, 0.01], skin, (1, 0, 0))))
    o = join(L, "whale")

    def col(p, n):
        y = p.y
        belly = max(0, min(1, (-n.z + 0.15) * 1.4)) if abs(p.x) < 2.1 else max(0, -n.z) * 0.8
        groove = 0
        if y < -1.5 and p.z < 0.1 and abs(p.x) < 2.1:
            ang = math.atan2(p.z, abs(p.x))
            groove = (0.5 + 0.5 * math.cos(ang * 46)) * min(1, (-1.5 - y) / 3)
        sp = noise.fractal(p * 0.9, 0.7, 2.1, 5)
        spots = max(0, noise.noise(p * 3.1) - 0.32) * 1.4
        b = 0.13 + 0.05 * sp + spots * 0.25
        v = b * (1 - belly) + (0.58 - 0.33 * groove) * belly
        ex = Vector((abs(p.x) - 1.66, y + 9.3, p.z + 0.12)).length
        if ex < 0.17:
            v = 0.004
        return (v * 0.86, v * 0.97, v * 1.08)
    paint(o, col)
    return o


def manta(skin):
    bm = bmesh.new()
    nx, ny = 40, 18
    top, bot = [], []
    for i in range(nx + 1):
        u = i / nx * 2 - 1
        au = abs(u)
        lead = -1.0 + 1.05 * au ** 1.6
        trail = 0.75 - 0.75 * math.sin(min(1, au * 1.15) * math.pi / 2) ** 0.8 * 0.72 + 0.42 * au ** 4
        rt, rb = [], []
        for j in range(ny + 1):
            v = j / ny
            y = lead + (trail - lead) * v
            t = math.sin(math.pi * min(1, v ** 0.62)) if v < 1 else 0
            th = 0.30 * (1 - au) ** 1.5 * t + 0.018 * t
            z = -0.10 * au ** 2
            rt.append(bm.verts.new((u * 2.3, y, z + th)))
            rb.append(rt[-1] if j in (0, ny) or i in (0, nx) else bm.verts.new((u * 2.3, y, z - th * 0.55)))
        top.append(rt)
        bot.append(rb)
    for g, fl in ((top, False), (bot, True)):
        for i in range(nx):
            for j in range(ny):
                q = [g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]]
                q = list(dict.fromkeys(q))
                if len(q) > 2:
                    try:
                        bm.faces.new(q[::-1] if fl else q)
                    except ValueError:
                        pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    L = [from_bm("m", bm, skin)]
    L.append(tube("tail", [(0, 0.6, 0.05), (0, 1.2, 0.04), (0, 2.2, 0.0), (0, 3.2, -0.05)], 0.035, skin, 8, [1.4, 0.9, 0.5, 0.1]))
    for sx in (-1, 1):
        L.append(tube("horn", [(sx * 0.30, -0.8, 0), (sx * 0.36, -1.1, -0.03), (sx * 0.30, -1.35, -0.08), (sx * 0.24, -1.42, -0.1)], 0.07, skin, 10, [1.2, 1.1, 0.8, 0.3]))
    o = join(L, "manta")
    paint(o, lambda p, n: ((0.72, 0.78, 0.82) if n.z < -0.1 else ((0.4, 0.44, 0.47) if 0.25 < abs(p.x) < 0.75 and -0.7 < p.y < -0.35 - abs(p.x) * 0.2 else (0.035, 0.045, 0.06))))
    return o


def fish(skin):
    S = [(-0.5, 0, 0.012, 0.02, 1), (-0.44, 0, 0.045, 0.07, 1), (-0.3, 0, 0.075, 0.135, 1), (-0.1, 0, 0.082, 0.165, 1), (0.12, 0, 0.06, 0.13, 1), (0.3, 0, 0.03, 0.065, 1), (0.38, 0, 0.014, 0.036, 1)]
    L = [loft("f", S, skin, 8)]
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in [(0, 0.36, 0.03), (0, 0.58, 0.17), (0, 0.5, 0), (0, 0.58, -0.17), (0, 0.36, -0.03)]]
    bm.faces.new((v[0], v[1], v[2]))
    bm.faces.new((v[0], v[2], v[4]))
    bm.faces.new((v[2], v[3], v[4]))
    w = [bm.verts.new(p) for p in [(0, -0.12, 0.155), (0, 0.06, 0.25), (0, 0.2, 0.09)]]
    bm.faces.new(w)
    L.append(from_bm("t", bm, skin, False))
    o = join(L, "fish")
    paint(o, lambda p, n: (0.10, 0.16, 0.22) if p.z > 0.05 else ((0.85, 0.72, 0.18) if p.z > 0.02 else (0.72, 0.8, 0.86)))
    return o


def rock(name, seed, size, stretch, skin, sub=5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1)
    o = bpy.context.object
    o.name = name
    off = Vector((seed * 13.1, seed * 7.7, seed * 3.3))
    for v in o.data.vertices:
        p = v.co.copy()
        q = Vector((p.x * stretch[0], p.y * stretch[1], p.z * stretch[2]))
        n = noise.ridged_multi_fractal(q * 0.55 + off, 0.9, 2.1, 5, 1.0, 2.0) * 0.20
        c = noise.cell(q * 1.3 + off) * 0.10
        d = noise.fractal(q * 2.6 + off, 0.8, 2.0, 4) * 0.07
        v.co = q * size * (0.75 + n + c + d)
    o.data.materials.append(skin)
    bpy.ops.object.shade_smooth()
    paint(o, lambda p, n: ((lambda t: (0.10 + t, 0.115 + t, 0.12 + t))(0.05 * noise.fractal(p * 0.6, 0.8, 2, 4))))
    return o


def branch_coral(name, seed, skin, tips, base, depth=5, r0=0.11, flat=False):
    rnd = random.Random(seed)
    L = []

    def grow(p, d, r, k, ln):
        if k == 0:
            return
        pts, rad = [p], [1.0]
        q, dd = p.copy(), d.copy()
        for i in range(3):
            j = Vector((rnd.uniform(-1, 1), 0 if flat else rnd.uniform(-1, 1), rnd.uniform(-0.3, 0.8))) * 0.24
            dd = (dd + j).normalized()
            q = q + dd * ln / 3
            pts.append(q.copy())
            rad.append(1 - 0.1 * (i + 1) if k > 1 else 1 - 0.18 * (i + 1))
        L.append((pts, [r * k for k in rad]))
        for i in range(3 if k > 2 and not flat else 2):
            ax = Vector((rnd.uniform(-1, 1), 0 if flat else rnd.uniform(-1, 1), 0))
            nd = (dd + ax.normalized() * rnd.uniform(0.55, 0.95)).normalized()
            grow(q, nd, r * 0.72, k - 1, ln * rnd.uniform(0.72, 0.86))
    for i in range(3 if not flat else 1):
        a = rnd.uniform(0, 6.28)
        d = Vector((math.cos(a) * 0.5, 0 if flat else math.sin(a) * 0.5, 1)).normalized() if not flat else Vector((0, 0, 1))
        grow(Vector((0, 0, -0.1)), d, r0, depth, 0.62)
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    for pts, rad in L:
        s = cu.splines.new("NURBS")
        s.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            s.points[i].co = (*p, 1)
            s.points[i].radius = rad[i]
        s.use_endpoint_u = True
        s.order_u = 3
        s.resolution_u = 1
    cu.bevel_depth = 1
    cu.bevel_resolution = 0
    cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(skin)
    o = join([o], name)
    zs = max(v.co.z for v in o.data.vertices)

    def col(p, n):
        t = min(1, max(0, (p.length / zs - 0.35) / 0.65)) ** 1.8
        return tuple(b * (1 - t) + c * t for b, c in zip(base, tips))
    paint(o, col)
    return o


def tube_sponge(name, seed, skin, tips, base):
    rnd = random.Random(seed)
    L = []
    for i in range(9):
        a, r = rnd.uniform(0, 6.28), rnd.uniform(0.05, 0.55)
        h, w = rnd.uniform(0.7, 1.9) * (1.1 - r * 0.6), rnd.uniform(0.11, 0.19)
        o = lathe("s", [(w * 0.7, -0.1), (w * 0.8, h * 0.3), (w, h * 0.8), (w * 1.12, h), (w * 0.95, h + 0.03), (w * 0.7, h - 0.05), (w * 0.55, h * 0.6)], skin, 14)
        o.location = (r * math.cos(a), r * math.sin(a), 0)
        o.rotation_euler = (-math.sin(a) * r * 0.5, math.cos(a) * r * 0.5, 0)
        L.append(o)
    o = join(L, name)
    zs = max(v.co.z for v in o.data.vertices)
    paint(o, lambda p, n: tuple(b * (1 - t) + c * t for b, c in zip(base, tips)) if (t := max(0, min(1, p.z / zs)) ** 2.4) is not None else base)
    return o


def life():
    reset()
    skin = mat("skin", (1, 1, 1), 0.6)
    objs = [whale(skin), manta(skin), fish(skin)]
    objs.append(rock("rock1", 1, 5.2, (1, 0.9, 1.7), skin, 5))
    objs.append(rock("rock2", 2, 4.4, (1.3, 1.1, 0.75), skin, 5))
    objs.append(rock("rock3", 3, 1.5, (1.2, 1, 0.7), skin, 4))
    b = (0.035, 0.03, 0.05)
    objs.append(branch_coral("coral1", 3, skin, (1, 1, 1), b, 5))
    objs.append(branch_coral("coral2", 9, skin, (1, 1, 1), b, 7, 0.07, True))
    objs.append(tube_sponge("coral3", 5, skin, (1, 1, 1), b))
    for o in objs:
        print("TRI", o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
    export(os.path.join(OUT, "life.glb"), objs)


def title():
    reset()
    m = mat("title", (0.9, 0.9, 0.9), 0.4)
    f = bpy.data.fonts.load(FONT)
    x = 0
    outs = []
    for ch in "NADIR":
        cu = bpy.data.curves.new(ch, "FONT")
        cu.body = ch
        cu.font = f
        cu.size = 1.4
        cu.extrude = 0.11
        cu.bevel_depth = 0.012
        cu.bevel_resolution = 2
        cu.resolution_u = 8
        o = bpy.data.objects.new(ch, cu)
        bpy.context.collection.objects.link(o)
        cu.materials.append(m)
        bpy.context.view_layer.update()
        o.location.x = x - o.bound_box[0][0]
        w = o.bound_box[6][0] - o.bound_box[0][0]
        x += w + 0.09
        o.rotation_euler = (math.pi / 2, 0, 0)
        outs.append(o)
    for o in outs:
        o.location.x -= (x - 0.09) / 2
    bpy.context.view_layer.update()
    export(os.path.join(OUT, "title.glb"), finish(outs, "title"))


for w in WHAT:
    {"capsule": capsule, "life": life, "title": title}[w]()
