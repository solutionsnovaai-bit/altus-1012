"""Moveis do apto, modelados no Blender. Coordenadas da planta (x direita, y para baixo, metros)."""
import bpy, bmesh, math, random
from mathutils import Vector, noise


def build(g):
    """g = globals() do build_apto. Devolve {id: (objeto, cx, cy)}"""
    P, box, cyl, loft, mat, MATS, new_obj, fixn, join, apply_mods, H, scene = (
        g[k] for k in ('P', 'box', 'cyl', 'loft', 'mat', 'MATS', 'new_obj', 'fixn', 'join', 'apply_mods', 'H', 'scene'))
    CX, CY = g['CX'], g['CY']
    maq = g['MODE'] == 'maquete'
    rnd = random.Random(12)
    mat('madeira', (.62, .47, .31), .5); mat('madeira_escura', (.27, .15, .08), .45)
    mat('sofa', (.62, .57, .49), .95); mat('tecido_claro', (.80, .77, .71), .95); mat('tecido_cor', (.36, .42, .36), .95)
    mat('manta', (.55, .42, .30), .95); mat('tapete', (.66, .61, .53), 1); mat('tapete_b', (.50, .47, .42), 1)
    mat('marcenaria', (.33, .39, .34), .45); mat('pedra', (.78, .77, .74), .2); mat('preto', (.012, .012, .014), .3)
    mat('metal_preto', (.02, .02, .022), .4, .5); mat('inox', (.55, .56, .58), .28, 1.0); mat('folha', (.07, .17, .05), .5); mat('cuba', (.2, .2, .21), .35, 1.0)
    mat('vaso_c', (.72, .68, .62), .7); mat('terra', (.05, .035, .025), 1); mat('abajur', (.92, .85, .72), .9)
    mat('branco', (.86, .86, .85), .35); mat('quadro', (.70, .55, .42), .8); mat('livro', (.45, .22, .16), .8); mat('espelho', (.9, .92, .93), .03, 1.0)
    items = {}

    # ------------------------------------------------------------ formas
    def soft(x0, y0, z0, x1, y1, z1, m, r=.04, puff=.0, wrk=.0, cuts=14, seed=0, rot=None):
        """bloco macio: cantos redondos, abaulado (puff) e com leve amassado (wrk)"""
        a, b = P(x0, y1, z0), P(x1, y0, z1)
        c = (a + b) / 2; h = (b - a) / 2
        r = min(r, h.x * .98, h.y * .98, h.z * .98)
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2)
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
        inner = Vector((h.x - r, h.y - r, h.z - r))
        for v in bm.verts:
            u = v.co.copy()
            # concentra malha perto das bordas
            for k in range(3): u[k] = math.copysign(1 - (1 - abs(u[k])) ** 1.35, u[k])
            p = Vector((u.x * h.x, u.y * h.y, u.z * h.z))
            q = Vector([max(-inner[k], min(inner[k], p[k])) for k in range(3)])
            d = p - q
            if d.length > 1e-6: p = q + d.normalized() * r
            if puff:
                fx, fy, fz = (1 - abs(u.x) ** 2.4), (1 - abs(u.y) ** 2.4), (1 - abs(u.z) ** 2.4)
                p.z += math.copysign(puff * fx * fy, u.z) if abs(u.z) > .5 else 0
                p.x += math.copysign(puff * .55 * fz * fy, u.x) if abs(u.x) > .8 else 0
                p.y += math.copysign(puff * .55 * fz * fx, u.y) if abs(u.y) > .8 else 0
            if wrk:
                s = Vector((p.x * 5 + seed * 7.1, p.y * 5, p.z * 5)); n = noise.noise(s) + .5 * noise.noise(s * 2.3)
                p += (d.normalized() if d.length > 1e-6 else Vector((0, 0, 1))) * n * wrk
            v.co = p
        if rot:
            from mathutils import Euler
            R = Euler(rot).to_matrix()
            for v in bm.verts: v.co = R @ v.co
        for v in bm.verts: v.co += c
        for f in bm.faces: f.smooth = True
        me = bpy.data.meshes.new('soft'); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new('soft', me); scene.collection.objects.link(o); me.materials.append(MATS[m])
        return o

    def pillow(cx, cy, z, w, d, t, m, rz=0, tilt=0, axis='x', seed=0):
        n = 22; bm = bmesh.new(); grid = {}
        for side in (1, -1):
            for i in range(n + 1):
                for j in range(n + 1):
                    u, v = i / n * 2 - 1, j / n * 2 - 1
                    e = ((1 - abs(u) ** 3) * (1 - abs(v) ** 3)) ** .55
                    pinch = 1 - .06 * (1 - abs(v) ** 2) * abs(u) ** 4
                    pz = side * t / 2 * e * (1 + .10 * noise.noise(Vector((u * 2.2 + seed * 3, v * 2.2, side))))
                    x = u * w / 2 * (1 - .05 * (1 - v * v)) ; y = v * d / 2 * (1 - .05 * (1 - u * u))
                    if (i in (0, n) or j in (0, n)) and side == -1: grid[(side, i, j)] = grid[(1, i, j)]; continue
                    grid[(side, i, j)] = bm.verts.new((x, y, pz))
        for side in (1, -1):
            for i in range(n):
                for j in range(n):
                    q = [grid[(side, i, j)], grid[(side, i + 1, j)], grid[(side, i + 1, j + 1)], grid[(side, i, j + 1)]]
                    f = bm.faces.new(q if side == 1 else q[::-1]); f.smooth = True
        from mathutils import Euler
        R = Euler((tilt if axis == 'x' else 0, tilt if axis == 'y' else 0, rz)).to_matrix()
        c = P(cx, cy, z)
        for v in bm.verts: v.co = R @ v.co + c
        me = bpy.data.meshes.new('pil'); bm.to_mesh(me); bm.free()
        o = bpy.data.objects.new('pil', me); scene.collection.objects.link(o); me.materials.append(MATS[m]); return o

    def drape(x0, y0, x1, y1, z, m, colliders, nx=64, ny=64, frames=34, thick=.012, seed=0, stiff=8, floor=True):
        """tecido solto com simulacao de pano em cima dos colisores"""
        vs, fs = [], []
        for j in range(ny + 1):
            for i in range(nx + 1):
                p = P(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, z)
                p.z += .012 * noise.noise(Vector((p.x * 4 + seed * 5, p.y * 4, seed)))
                vs.append(tuple(p))
        for j in range(ny):
            for i in range(nx):
                a = j * (nx + 1) + i; fs.append((a, a + nx + 1, a + nx + 2, a + 1))
        o = new_obj('pano', vs, fs, m)
        col = []
        for c in colliders:
            c.modifiers.new('col', 'COLLISION'); c.collision.thickness_outer = .006; c.collision.cloth_friction = 14; col.append(c)
        fl = None
        if floor:
            q = [tuple(P(x, y, .004)) for x, y in ((x0 - 1, y1 + 1), (x1 + 1, y1 + 1), (x1 + 1, y0 - 1), (x0 - 1, y0 - 1))]
            fl = new_obj('fl', q, [(0, 1, 2, 3)], m); fl.modifiers.new('col', 'COLLISION')
        cl = o.modifiers.new('cloth', 'CLOTH'); s = cl.settings
        s.quality = 7; s.mass = .35; s.tension_stiffness = 18; s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = stiff * .12; s.air_damping = 2
        cl.collision_settings.distance_min = .006; cl.collision_settings.collision_quality = 3; cl.collision_settings.use_self_collision = False
        scene.gravity = (0, 0, -9.81); scene.use_gravity = True
        cl.point_cache.frame_start = 1; cl.point_cache.frame_end = frames; scene.frame_start = 1; scene.frame_end = frames
        for f in range(1, frames + 1): scene.frame_set(f)
        apply_mods(o)
        scene.frame_set(1)
        for c in col: c.modifiers.remove(c.modifiers['col'])
        if fl: bpy.data.objects.remove(fl)
        o.data.materials.clear(); o.data.materials.append(MATS[m])
        so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = thick; so.offset = 1
        sb = o.modifiers.new('u', 'SUBSURF'); sb.levels = 1
        apply_mods(o)
        for p in o.data.polygons: p.use_smooth = True
        return o

    def leg(x, y, z0, z1, r0, r1, m, dx=0, dy=0):
        n = 14; vs = []
        for (z, r, ox, oy) in ((z0, r0, dx, dy), (z1, r1, 0, 0)):
            for i in range(n):
                a = 2 * math.pi * i / n; vs.append(tuple(P(x + ox + r * math.cos(a), y + oy + r * math.sin(a), z)))
        o = new_obj('leg', vs, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))], m)
        fixn(o)
        for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
        return o

    def rug(x0, y0, x1, y1, m, round_=False):
        n = 90; bm = bmesh.new(); gd = {}
        for i in range(n + 1):
            for j in range(n + 1):
                u, v = i / n, j / n
                x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * v
                if round_:
                    a, b = u * 2 - 1, v * 2 - 1; x = (x0 + x1) / 2 + a * math.sqrt(1 - b * b / 2) * (x1 - x0) / 2; y = (y0 + y1) / 2 + b * math.sqrt(1 - a * a / 2) * (y1 - y0) / 2
                e = min(u, v, 1 - u, 1 - v)
                gd[i, j] = bm.verts.new(P(x, y, .003 if e == 0 else .014 + .0022 * noise.noise(Vector((x * 34, y * 34, 0)))))
        for i in range(n):
            for j in range(n):
                f = bm.faces.new((gd[i, j], gd[i, j + 1], gd[i + 1, j + 1], gd[i + 1, j])); f.smooth = True
        me = bpy.data.meshes.new('rug'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('rug', me); scene.collection.objects.link(o); me.materials.append(MATS[m]); return o

    def plant(x, y, h, r, pot=.15, n=20, seed=1, broad=True):
        R = random.Random(seed); out = []
        ph = min(.30, h * .3)
        out.append(loft('pot', [(x, y, 0, pot * .72, pot * .72, 2), (x, y, .02, pot * .78, pot * .78, 2), (x, y, ph, pot, pot, 2), (x, y, ph + .004, pot * .93, pot * .93, 2), (x, y, ph - .03, pot * .9, pot * .9, 2)], 'vaso_c', cap1=True))
        out.append(cyl('ter', x, y, ph - .032, ph - .025, pot * .89, 'terra'))
        vs, fs = [], []
        for k in range(n):
            a = k * 2.39996 + R.uniform(-.2, .2); t = (k + .5) / n
            hh = ph + (h - ph) * (.45 + .55 * (1 - t)) * R.uniform(.9, 1.05); rr = r * (.35 + .65 * t) * R.uniform(.85, 1.1)
            L = (.30 if broad else .42) * h * R.uniform(.7, 1.05); wd = L * (.34 if broad else .10)
            base = Vector((math.cos(a) * pot * .25, math.sin(a) * pot * .25, ph - .03)); tip0 = Vector((math.cos(a) * rr * .55, math.sin(a) * rr * .55, hh))
            # haste
            i0 = len(vs); ns = 7
            for s in range(ns):
                q = s / (ns - 1); c = base.lerp(tip0, q); c.z = base.z + (tip0.z - base.z) * (1 - (1 - q) ** 1.7)
                for w in range(4):
                    b = w * math.pi / 2; vs.append(tuple(P(x, y) + c + Vector((math.cos(b), math.sin(b), 0)) * .0045))
            for s in range(ns - 1):
                for w in range(4): fs.append((i0 + s * 4 + w, i0 + s * 4 + (w + 1) % 4, i0 + (s + 1) * 4 + (w + 1) % 4, i0 + (s + 1) * 4 + w))
            # folha arqueada
            i0 = len(vs); nl, nw = 10, 4; dr = Vector((math.cos(a), math.sin(a), 0)); sd = Vector((-dr.y, dr.x, 0))
            droop = R.uniform(.5, 1.0)
            for s in range(nl + 1):
                q = s / nl; w = wd * (math.sin(math.pi * min(1, q * .96 + .04)) ** .75) * (1 - .25 * q)
                c = tip0 + dr * (L * q * .92) + Vector((0, 0, L * (.42 * q - droop * q * q)))
                for u in range(nw + 1):
                    e = u / nw * 2 - 1; vs.append(tuple(P(x, y) + c + sd * (e * w) + Vector((0, 0, abs(e) * w * .28))))
            for s in range(nl):
                for u in range(nw): b = i0 + s * (nw + 1) + u; fs.append((b, b + 1, b + nw + 2, b + nw + 1))
        o = new_obj('folhas', vs, fs, 'folha')
        for p in o.data.polygons: p.use_smooth = True
        out.append(o); return out

    def lamp(x, y, z):
        return [loft('lb', [(x, y, z, .055, .055, 2), (x, y, z + .02, .07, .07, 2), (x, y, z + .10, .075, .075, 2), (x, y, z + .17, .03, .03, 2), (x, y, z + .20, .012, .012, 2)], 'vaso_c'),
                loft('lc', [(x, y, z + .18, .12, .12, 2), (x, y, z + .36, .085, .085, 2), (x, y, z + .358, .082, .082, 2), (x, y, z + .18, .117, .117, 2)], 'abajur', cap0=False, cap1=False)]

    def chair(x, y, d):
        """cadeira de jantar; d = lado do encosto em x (-1 ou 1)"""
        o = []
        for sx in (-1, 1):
            for sy in (-1, 1): o.append(leg(x + sx * .17, y + sy * .17, 0, .44, .011, .017, 'madeira', sx * .035, sy * .035))
        o.append(soft(x - .22, y - .22, .435, x + .22, y + .22, .485, 'tecido_claro', r=.024, puff=.010, cuts=10))
        n, vs, fs = 16, [], []
        for lay in (0, 1):
            for k, z in enumerate((.62, .68, .74, .80)):
                for i in range(n + 1):
                    a = (i / n - .5) * 2.2; rr = .235 + lay * .022
                    vs.append(tuple(P(x + d * (rr * math.cos(a) - .02 + (z - .6) * .12), y + rr * 1.02 * math.sin(a), z)))
        L = 4 * (n + 1)
        for lay in (0, 1):
            for k in range(3):
                for i in range(n): b = lay * L + k * (n + 1) + i; fs.append((b, b + 1, b + n + 2, b + n + 1))
        for i in range(n):
            for k in (0, 3): b = k * (n + 1) + i; fs.append((b, b + 1, L + b + 1, L + b))
        for k in range(3):
            for i in (0, n): b = k * (n + 1) + i; fs.append((b, b + n + 1, L + b + n + 1, L + b))
        q = new_obj('enc', vs, fs, 'madeira'); fixn(q)
        for p in q.data.polygons: p.use_smooth = True
        q.data.set_sharp_from_angle(angle=math.radians(50)); md = q.modifiers.new('b', 'BEVEL'); md.width = .007; md.segments = 2; md.limit_method = 'ANGLE'; apply_mods(q)
        o.append(q)
        for sy in (-1, 1): o.append(leg(x + d * .17, y + sy * .17, .44, .66, .015, .012, 'madeira', 0, 0))
        return o

    def bed(x0, x1, yh, L, m_col, seed, single=False):
        """cama com cabeceira na parede y=yh (yh maior = sul; menor = norte)"""
        s = 1 if L < 0 else -1          # sentido do pe da cama
        L = abs(L); f = lambda a, b: tuple(sorted((yh - s * a, yh - s * b))) if s == 1 else tuple(sorted((yh + a, yh + b)))
        o = []
        ya, yb = f(.0, .09); o.append(soft(x0 - .04, ya, .05, x1 + .04, yb, 1.08, 'tecido_claro', r=.035, puff=.008, cuts=12))
        ya, yb = f(.09, L); o.append(soft(x0, ya, .10, x1, yb, .32, 'tecido_claro', r=.03, cuts=8))
        for xx in (x0 + .1, x1 - .1):
            for yy in (.2, L - .12): o.append(leg(xx, yh - s * yy if s == 1 else yh + yy, 0, .11, .018, .022, 'madeira'))
        ya, yb = f(.10, L - .02); mt = soft(x0 + .015, ya, .32, x1 - .015, yb, .55, 'branco', r=.06, puff=.010, cuts=16); o.append(mt)
        ov = .20 if not single else .17
        ya, yb = f(.62, L + .20)
        o.append(drape(x0 - ov, ya, x1 + ov, yb, .60, 'tecido_claro', [mt, o[1]], nx=78, ny=70, frames=40, thick=.022, seed=seed))
        d = o[-1]
        ya, yb = f(.60, .84); o.append(soft(x0 - .012, ya, .565, x1 + .012, yb, .605, 'branco', r=.018, puff=.006, wrk=.006, cuts=22, seed=seed))
        ya, yb = f(L * .64, L * .90); o.append(drape(x0 - ov - .05, ya, x1 + ov + .05, yb, .66, m_col, [d], nx=80, ny=26, frames=30, thick=.012, seed=seed + 3))
        w = x1 - x0; py = lambda t: yh - t if s == 1 else yh + t
        tl = .95 * (1 if s == 1 else -1)
        if single:
            o.append(pillow((x0 + x1) / 2, py(.34), .66, .62, .42, .17, 'branco', tilt=tl * .35, seed=seed)); o.append(pillow((x0 + x1) / 2 + .03, py(.46), .72, .40, .38, .15, m_col, tilt=tl * .62, seed=seed + 1))
        else:
            for k, sx in enumerate((-1, 1)):
                cx = (x0 + x1) / 2 + sx * w * .245
                o.append(pillow(cx, py(.24), .72, .62, .44, .18, 'branco', rz=sx * .03, tilt=tl * .95, seed=seed + k)); o.append(pillow(cx + sx * .01, py(.40), .70, .56, .40, .16, 'tecido_claro', rz=-sx * .05, tilt=tl * .75, seed=seed + 4 + k))
            o.append(pillow((x0 + x1) / 2, py(.54), .70, .44, .30, .14, m_col, tilt=tl * .7, seed=seed + 9))
        return o

    def put(k, objs, cx, cy):
        items[k] = (join([o for o in objs if o], 'm_' + k), cx, cy)

    def handle_lines(x0, y0, x1, y1, n, z0, z1, m, face, axis):
        """frentes de porta com friso entre elas"""
        o = []
        for i in range(n):
            if axis == 'y':
                a, b = y0 + (y1 - y0) * i / n + .002, y0 + (y1 - y0) * (i + 1) / n - .002; o.append(box('fp', x0, a, z0, x1, b, z1, m, .0025))
            else:
                a, b = x0 + (x1 - x0) * i / n + .002, x0 + (x1 - x0) * (i + 1) / n - .002; o.append(box('fp', a, y0, z0, b, y1, z1, m, .0025))
        return o

    # ------------------------------------------------------------ quarto do casal
    put('cama_casal', bed(1.16, 2.56, 5.655, -1.98, 'tecido_cor', 1), 1.86, 4.66)
    top = 2.45
    w = [box('ga', .125, 3.22, .0, .66, 5.64, .07, 'madeira'), box('ga', .125, 3.20, .07, .665, 3.222, top, 'madeira', .002), box('ga', .125, 5.625, .07, .665, 5.647, top, 'madeira', .002)]
    w += handle_lines(.64, 3.225, .665, 5.622, 3, .075, top - .03, 'madeira', 1, 'y')
    zt = min(top, H); w.append(box('ga', .125, 3.222, zt - .02, .64, 5.625, zt, 'madeira'))
    for yy in (4.0, 4.80): w.append(box('px', .665, yy - .008, .75, .682, yy + .008, 1.35, 'metal_preto', .003))
    put('guarda_roupa', w, .395, 4.42)
    for k, xx in (('criado_e', .93), ('criado_d', 2.80)):
        if k == 'criado_e': continue
        q = [box('cr', xx - .2, 5.26, .16, xx + .2, 5.64, .50, 'madeira', .006), box('cr', xx - .19, 5.245, .335, xx + .19, 5.262, .49, 'madeira', .003), box('cr', xx - .19, 5.245, .17, xx + .19, 5.262, .325, 'madeira', .003)]
        q += [leg(xx + a, 5.45 + b, 0, .16, .011, .016, 'madeira') for a in (-.16, .16) for b in (-.14, .14)] + lamp(xx, 5.46, .50)
        put(k, q, xx, 5.45)
    put('tapete_casal', [rug(.95, 3.45, 2.85, 5.0, 'tapete')], 1.9, 4.225)

    # ------------------------------------------------------------ quarto do filho
    put('cama_filho', bed(2.32, 3.20, .16, 1.92, 'manta', 21, single=True), 2.76, 1.12)
    e = [box('es', 3.62, .18, .725, 4.68, .70, .75, 'madeira', .005), box('es', 4.30, .20, .50, 4.66, .68, .725, 'branco', .005), box('es', 4.31, .69, .515, 4.65, .705, .71, 'branco', .003)]
    e += [leg(x, y, 0, .725, .012, .018, 'madeira', 0, 0) for x in (3.67, 4.62) for y in (.24, .65)]
    e += [box('nb', 3.85, .30, .752, 4.17, .52, .766, 'inox', .004), box('nb', 3.85, .285, .766, 4.17, .295, .97, 'preto', .003)] + lamp(4.50, .36, .75)
    e += [box('lv', 3.68, .26, .751 + i * .028, 3.80 - i * .006, .44, .777 + i * .028, m, .002) for i, m in enumerate(('livro', 'tecido_cor', 'branco'))]
    put('escrivaninha', e, 4.15, .44)
    c = [soft(3.80, .84, .43, 4.24, 1.26, .50, 'tecido_cor', r=.03, puff=.01, cuts=10), soft(3.82, 1.22, .56, 4.22, 1.28, .92, 'tecido_cor', r=.028, puff=.01, cuts=10), cyl('ce', 4.02, 1.05, .10, .43, .022, 'metal_preto')]
    c += [box('ce', 4.0, .80, .05, 4.04, 1.30, .08, 'metal_preto', .008), box('ce', 3.77, 1.03, .05, 4.27, 1.07, .08, 'metal_preto', .008), box('ce', 4.0, 1.22, .42, 4.04, 1.30, .70, 'metal_preto', .008)]
    c += [cyl('cr', y, .026, x - .015, x + .015, .026, 'preto', axis='x') for x, y in ((4.02, .81), (4.02, 1.29), (3.79, 1.05), (4.25, 1.05))]
    put('cadeira_filho', c, 4.02, 1.05)
    a = [box('ar', 2.30, 2.55, 0, 3.72, 3.04, .07, 'branco'), box('ar', 2.28, 2.56, .07, 2.30, 3.04, 2.3, 'branco', .002), box('ar', 3.72, 2.56, .07, 3.74, 3.04, 2.3, 'branco', .002)]
    a += handle_lines(2.30, 2.545, 3.72, 2.565, 3, .075, 2.27, 'branco', 1, 'x'); zt = min(2.3, H); a.append(box('ar', 2.30, 2.565, zt - .02, 3.72, 3.04, zt, 'branco'))
    a += [box('px', x - .006, 2.53, .85, x + .006, 2.545, 1.15, 'metal_preto', .002) for x in (2.72, 3.20, 3.30)]
    put('armario_filho', a, 3.01, 2.80)
    put('tapete_filho', [rug(3.32, 1.35, 4.42, 2.35, 'tapete_b', True)], 3.87, 1.85)

    # ------------------------------------------------------------ sala
    s = [soft(6.30, 1.72, .10, 7.14, 3.36, .30, 'sofa', r=.03, cuts=8)]
    s += [soft(6.96, 1.72, .28, 7.17, 3.36, .78, 'sofa', r=.06, puff=.01, cuts=14), soft(6.30, 1.70, .10, 7.15, 1.86, .60, 'sofa', r=.05, puff=.008, cuts=14), soft(6.30, 3.22, .10, 7.15, 3.38, .60, 'sofa', r=.05, puff=.008, cuts=14)]
    for i in range(2):
        a, b = 1.865 + .678 * i, 1.865 + .678 * (i + 1) - .004
        s.append(soft(6.27, a, .295, 6.98, b, .455, 'sofa', r=.045, puff=.014, wrk=.004, cuts=18, seed=i))
        s.append(soft(6.80, a + .01, .44, 6.99, b - .01, .84, 'sofa', r=.07, puff=.018, wrk=.006, cuts=18, seed=i + 5, rot=(0, .16, 0)))
    s += [pillow(6.74, 2.06, .64, .42, .42, .16, 'tecido_cor', rz=.1, tilt=1.1, axis='y', seed=3), pillow(6.72, 3.0, .64, .42, .42, .16, 'manta', rz=-.12, tilt=1.1, axis='y', seed=4)]
    s += [leg(x, y, 0, .11, .014, .02, 'madeira') for x in (6.38, 7.06) for y in (1.80, 3.28)]
    put('sofa', s, 6.72, 2.54)
    put('tapete_sala', [rug(5.28, 1.80, 6.62, 3.50, 'tapete')], 5.95, 2.65)
    m = [loft('mc', [(5.82, 2.62, .345, .345, .345, 2), (5.82, 2.62, .350, .355, .355, 2), (5.82, 2.62, .372, .355, .355, 2), (5.82, 2.62, .377, .345, .345, 2)], 'madeira', n=64)]
    m += [leg(5.82 + .22 * math.cos(t), 2.62 + .22 * math.sin(t), 0, .345, .013, .02, 'madeira', .05 * math.cos(t), .05 * math.sin(t)) for t in (.5, 2.6, 4.7)]
    m += [box('lv', 5.72, 2.56, .378, 5.92, 2.70, .40, 'tecido_cor', .003), box('lv', 5.735, 2.57, .40, 5.905, 2.69, .418, 'branco', .003), loft('vs', [(5.66, 2.48, .378, .03, .03, 2), (5.66, 2.48, .42, .05, .05, 2), (5.66, 2.48, .48, .035, .035, 2), (5.66, 2.48, .53, .018, .018, 2), (5.66, 2.48, .55, .022, .022, 2)], 'vaso_c')]
    put('mesa_centro', m, 5.82, 2.62)
    r = [box('rk', 4.825, 1.72, .26, 5.18, 3.04, .56, 'madeira', .005)] + handle_lines(5.18, 1.735, 5.196, 3.025, 3, .275, .545, 'madeira', 1, 'y')
    zt = min(2.35, H); k = 0; yy = 1.70
    r.append(box('rp', 4.822, 1.69, .60, 4.828, 3.05, zt, 'preto'))
    while yy < 3.04:
        r.append(box('rp', 4.828, yy, .60, 4.85, yy + .028, zt, 'madeira', .002)); yy += .042
    tz = .78; r += [box('tv', 4.855, 1.80, tz, 4.885, 2.94, tz + .64, 'preto', .004), loft('vs', [(5.0, 1.86, .56, .05, .05, 2), (5.0, 1.86, .62, .07, .07, 2), (5.0, 1.86, .70, .045, .045, 2), (5.0, 1.86, .73, .05, .05, 2)], 'vaso_c')]
    r += [box('lv', 4.92, 2.72, .562 + i * .026, 5.10, 2.96 - i * .02, .586 + i * .026, q, .002) for i, q in enumerate(('livro', 'branco', 'tecido_cor'))]
    put('rack_tv', r, 5.01, 2.38)
    put('planta_sala', plant(5.08, 3.27, 1.15, .42, pot=.14, n=18, seed=5), 5.08, 3.27)

    # ------------------------------------------------------------ jantar
    t = [box('mj', 6.28, 4.42, .715, 7.06, 5.62, .75, 'madeira', .008, 3)] + [leg(x, y, 0, .715, .018, .028, 'madeira', 0, 0) for x in (6.35, 6.99) for y in (4.50, 5.54)]
    t += [loft('fr', [(6.67, 5.02, .751, .07, .07, 2), (6.67, 5.02, .775, .13, .13, 2), (6.67, 5.02, .80, .15, .15, 2), (6.67, 5.02, .797, .14, .14, 2), (6.67, 5.02, .765, .06, .06, 2)], 'vaso_c')]
    for x, y in ((6.43, 4.72), (6.91, 4.72), (6.43, 5.32), (6.91, 5.32)):
        t.append(loft('pr', [(x, y, .751, .07, .07, 2), (x, y, .757, .115, .115, 2), (x, y, .762, .12, .12, 2), (x, y, .759, .11, .11, 2)], 'branco'))
    put('mesa_jantar', t, 6.67, 5.02)
    for i, (x, y, d) in enumerate(((6.06, 4.74, -1), (6.06, 5.30, -1), (7.28, 4.74, 1), (7.28, 5.30, 1))): put(f'cadeira_{i + 1}', chair(x, y, d), x, y)

    # ------------------------------------------------------------ cozinha (fixa, sob medida)
    x0, x1 = 8.27, 8.815
    k = [box('ck', x0 + .05, 1.68, 0, x1, 3.50, .09, 'preto'), box('ck', x0 + .02, 1.68, .09, x1, 2.98, .86, 'marcenaria'), box('ck', x0 - .012, 1.675, .86, x1, 2.99, .90, 'pedra', .004)]
    k += handle_lines(x0, 1.685, x0 + .02, 2.975, 3, .095, .835, 'marcenaria', 1, 'y') + [box('ck', x1 - .02, 1.675, .90, x1, 2.99, 1.0, 'pedra', .003)]
    k += [box('cu', 8.36, 2.02, .885, 8.70, 2.48, .9015, 'inox', .006), box('cu', 8.385, 2.045, .8, 8.675, 2.455, .9025, 'cuba', .01)]
    k += [cyl('to', 8.755, 2.25, .90, 1.16, .012, 'inox'), cyl('to', 2.25, 1.16, 8.58, 8.762, .011, 'inox', axis='x'), cyl('to', 8.585, 2.25, 1.10, 1.165, .011, 'inox')]
    k += [box('fg', x0, 3.0, .09, x1, 3.50, .885, 'inox', .006), box('fg', x0 - .012, 3.03, .22, x0, 3.47, .70, 'preto', .004), cyl('fg', x0 - .035, .75, 3.05, 3.45, .010, 'inox', axis='y'), box('fg', x0 + .01, 3.01, .885, x1 - .02, 3.49, .895, 'preto', .004)]
    for x, y in ((8.41, 3.14), (8.41, 3.36), (8.66, 3.14), (8.66, 3.36)):
        k += [cyl('bq', x, y, .895, .908, .036, 'metal_preto'), box('bq', x - .075, y - .005, .908, x + .075, y + .005, .918, 'metal_preto', .002), box('bq', x - .005, y - .075, .908, x + .005, y + .075, .918, 'metal_preto', .002)]
    k += [cyl('bt', y, .80, x0 - .025, x0, .016, 'inox', axis='x') for y in (3.10, 3.18, 3.26, 3.34, 3.42)]
    k += [loft('td', [(8.55, 2.78, .90, .10, .07, 5), (8.55, 2.78, .915, .10, .07, 5)], 'madeira'), loft('pt', [(8.70, 1.80, .90, .045, .045, 2), (8.70, 1.80, 1.0, .05, .05, 2), (8.70, 1.80, 1.04, .03, .03, 2)], 'vaso_c')]
    if not maq:
        k += [box('ca', 8.47, 1.68, 1.50, x1, 3.50, 2.22, 'marcenaria')] + handle_lines(8.45, 1.685, 8.47, 3.495, 4, 1.505, 2.215, 'marcenaria', 1, 'y')
    put('cozinha', k, 8.54, 2.6)
    f = [box('gl', 8.20, 3.62, .03, 8.80, 4.26, 1.72, 'inox', .018, 4), box('gl', 8.165, 3.625, .05, 8.20, 4.255, 1.12, 'inox', .012, 3), box('gl', 8.165, 3.625, 1.135, 8.20, 4.255, 1.715, 'inox', .012, 3)]
    f += [cyl('pg', 8.13, 4.18, .72, 1.08, .010, 'inox'), cyl('pg', 8.13, 4.18, 1.18, 1.42, .010, 'inox')]
    put('geladeira', f if not maq else [q for q in f if q] , 8.49, 3.94)

    # ------------------------------------------------------------ banho
    b = [box('gb', 4.02, 4.17, 1.86, 4.05, 5.66, 1.90, 'metal_preto', .003), box('gb', 4.02, 4.17, .05, 4.05, 5.66, .08, 'metal_preto', .003), box('gb', 4.02, 4.86, .08, 4.05, 4.885, 1.86, 'metal_preto', .003), box('gb', 4.05, 4.80, .95, 4.075, 4.82, 1.15, 'metal_preto', .004)]
    if not maq: b.append(cyl('es', 5.13, 1.55, 5.635, 5.655, .33, 'espelho', axis='y', n=64))
    b += [box('tl', 5.355, 4.55, 1.0, 5.385, 4.95, 1.02, 'metal_preto', .003), soft(5.335, 4.62, .62, 5.385, 4.88, 1.03, 'tecido_cor', r=.02, puff=.004, wrk=.004, cuts=12)]
    put('box_banho', b, 4.03, 4.9)

    # ------------------------------------------------------------ varanda
    v = [box('ml', 8.20, .17, .02, 8.80, .78, .85, 'branco', .02, 4), cyl('ml', .475, .45, 8.185, 8.20, .20, 'inox', axis='x', n=48), cyl('ml', .475, .45, 8.178, 8.188, .165, 'preto', axis='x', n=48), box('ml', 8.193, .21, .72, 8.201, .74, .80, 'preto', .002)]
    put('lavadora', v, 8.5, .475)
    c = [soft(5.10, .42, .30, 5.70, 1.02, .42, 'tecido_claro', r=.045, puff=.016, wrk=.003, cuts=16), soft(5.02, .40, .38, 5.18, 1.04, .86, 'tecido_claro', r=.06, puff=.018, wrk=.004, cuts=16, rot=(0, -.2, 0))]
    c += [box('po', 5.06, y, .52, 5.74, y + .045, .548, 'madeira', .008) for y in (.35, 1.045)] + [leg(x, y, 0, .53, .013, .018, 'madeira', dx, 0) for x, dx in ((5.12, -.05), (5.68, .04)) for y in (.373, 1.068)] + [box('po', 5.08, .37, .26, 5.70, 1.07, .30, 'madeira', .006)]
    c.append(pillow(5.27, .72, .57, .38, .36, .14, 'tecido_cor', tilt=-1.05, axis='y', seed=8))
    put('poltrona', c, 5.4, .72)
    q = [loft('ma', [(6.12, .62, .42, .205, .205, 2), (6.12, .62, .43, .21, .21, 2), (6.12, .62, .445, .21, .21, 2), (6.12, .62, .45, .205, .205, 2)], 'madeira', n=48), cyl('ma', 6.12, .62, .012, .42, .016, 'metal_preto'), loft('ma', [(6.12, .62, 0, .14, .14, 2), (6.12, .62, .012, .135, .135, 2)], 'metal_preto'),
         loft('xc', [(6.17, .60, .451, .02, .02, 2), (6.17, .60, .50, .034, .034, 2), (6.17, .60, .498, .031, .031, 2), (6.17, .60, .46, .02, .02, 2)], 'branco')]
    put('mesa_varanda', q, 6.12, .62)
    put('planta_varanda', plant(6.95, .42, 1.05, .40, pot=.15, n=22, seed=11, broad=False), 6.95, .42)
    put('planta_varanda2', plant(7.45, .36, .62, .26, pot=.12, n=16, seed=17), 7.45, .36)
    return items
