"""
Altus 45 m2 (final 12) - modela a arquitetura e assa a luz no Cycles.

Coordenadas da planta oficial: x para a direita, y para baixo, em metros,
origem no canto externo superior esquerdo. No Blender: (x - CX, CY - y, z).

uso: python3 tools/build_apto.py <maquete|interior> <saida> [samples] [res]
"""
import bpy, bmesh, sys, math, os
from mathutils import Vector
from shapely.geometry import box as sbox, Point, Polygon
from shapely.ops import unary_union

MODE = sys.argv[1]
OUT = sys.argv[2]
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 64
RES = int(sys.argv[4]) if len(sys.argv) > 4 else 2048
PREVIEW = '--preview' in sys.argv
os.makedirs(OUT, exist_ok=True)

CX, CY = 4.47, 2.90
FULL = 2.60
H = 1.45 if MODE == 'maquete' else FULL
SILL, WTOP, DOOR = 1.05, 2.15, 2.12

# a noite reaproveita o .blend do dia, para as UVs baterem exatamente com o .glb exportado
if ('--only=noite' in sys.argv or '--carregar' in sys.argv) and os.path.exists(os.path.join(OUT, MODE + '.blend')):
    bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT, MODE + '.blend'))
    scene = bpy.context.scene
    P = lambda x, y, z=0.0: Vector((x - CX, CY - y, z))
    ob = bpy.data.objects
    A, B, G, chao = ob['arquitetura'], ob['detalhes'], ob['vidros'], ob.get('chao')
    F = [o for o in ob if o.name.startswith('m_')]
    src = open(os.path.abspath(__file__)).read()
    ini, exp, fim = (src.rindex(t) for t in ('# ------------------------------------------------------------------ luz\n', '# ------------------------------------------------------------------ luz dos', '# ------------------------------------------------------------------ bake'))
    import time
    def hide(objs, h):
        for o in objs: o.hide_render = h
    exec(src[ini:exp] + src[fim:]); sys.exit()

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ------------------------------------------------------------------ planta
WALLS = [
    (0.00, 3.05, 0.12, 5.80), (0.00, 3.04, 2.27, 3.18), (2.15, 0.00, 2.27, 3.18),
    (2.15, 0.00, 4.84, 0.13), (4.70, 0.00, 4.82, 3.15), (2.15, 3.05, 3.87, 3.15),
    (4.60, 3.05, 4.82, 3.15), (3.68, 3.05, 3.78, 3.28), (3.68, 3.98, 3.78, 4.17),
    (3.03, 4.08, 5.52, 4.17), (3.03, 4.08, 3.13, 5.80), (5.39, 4.08, 5.52, 5.80),
    (0.00, 5.66, 8.94, 5.80), (8.82, 0.00, 8.94, 5.80), (8.12, 0.00, 8.94, 0.12),
    (4.70, 1.58, 8.94, 1.67), (7.19, 1.58, 7.28, 3.38), (8.58, 0.88, 8.94, 1.67),
]
OPEN = [  # x0,y0,x1,y1,z0,z1
    ('w_casal', 0.73, 2.9, 2.08, 3.3, SILL, WTOP), ('w_filho', 2.75, -0.1, 4.07, 0.2, SILL, WTOP),
    ('d_varanda', 5.26, 1.5, 6.83, 1.75, 0, 2.18), ('d_cozinha', 7.36, 1.5, 8.12, 1.75, 0, DOOR),
    ('d_banho', 4.18, 4.0, 4.90, 4.25, 0, DOOR), ('d_entrada', 7.90, 5.6, 8.73, 5.9, 0, DOOR),
]
LINTELS = [(3.87, 3.05, 4.60, 3.15), (3.68, 3.28, 3.78, 3.98)]  # vergas dos quartos
ROOMS = {
    'casal': [(0.12, 3.18, 3.03, 5.66), (3.03, 3.15, 3.73, 4.08)],
    'filho': [(2.27, 0.13, 4.70, 3.10)],
    'sala': [(4.82, 1.67, 7.19, 4.36), (3.73, 3.10, 5.6, 4.08), (5.52, 3.9, 8.82, 5.66), (7.0, 4.36, 8.82, 5.66)],
    'cozinha': [(7.19, 1.67, 8.82, 4.36)],
    'banho': [(3.13, 4.17, 5.39, 5.66)],
    'varanda': [(4.82, 0.05, 8.82, 1.58)],
}
RP = {k: unary_union([sbox(*r) for r in v]) for k, v in ROOMS.items()}
RP['sala'] = RP['sala'].difference(RP['cozinha'])

def P(x, y, z=0.0):
    return Vector((x - CX, CY - y, z))

# ------------------------------------------------------------------ materiais
MATS = {}
def mat(name, col, rough=0.6, metal=0.0, alpha=None):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    MATS[name] = m
    return m

W = (0.80, 0.79, 0.77)
for r in ('casal', 'filho', 'sala'):
    mat('parede_' + r, W, .9)
for r in ('cozinha', 'banho', 'varanda'):
    mat('azulejo_' + r, (.83, .83, .82), .3)
mat('parede_ext', W, .9); mat('corte', (.075, .075, .08), .8); mat('teto', (.86, .86, .85), .95)
for r in ('casal', 'filho', 'sala'):
    mat('piso_' + r, (.42, .34, .26) if MODE == 'x' else (.36, .33, .30), .7)
for r in ('cozinha', 'banho', 'varanda'):
    mat('piso_' + r, (.72, .72, .70), .4)
mat('soleira', (.45, .44, .42), .4); mat('laje', (.5, .5, .49), .9)
mat('aluminio', (.035, .037, .042), .4, .6); mat('porta', (.84, .84, .83), .45)
mat('cromado', (.75, .76, .78), .18, 1.0); mat('louca', (.88, .88, .87), .12)
mat('plastico', (.86, .86, .85), .4); mat('granito', (.30, .30, .30), .3)
mat('chao', (.085, .10, .125), .9)
g = mat('vidro', (.9, .95, .95), .02)

# ------------------------------------------------------------------ helpers
def new_obj(name, verts, faces, mats):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    for m in ([mats] if isinstance(mats, str) else mats):
        me.materials.append(MATS[m])
    return o

def box(name, x0, y0, z0, x1, y1, z1, m, bevel=0.0, seg=2):
    z1 = min(z1, H)
    if z1 <= z0:
        return None
    a, b = P(x0, y1, z0), P(x1, y0, z1)
    v = [(a.x, a.y, a.z), (b.x, a.y, a.z), (b.x, b.y, a.z), (a.x, b.y, a.z),
         (a.x, a.y, b.z), (b.x, a.y, b.z), (b.x, b.y, b.z), (a.x, b.y, b.z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = new_obj(name, v, f, m)
    if bevel:
        apply_bevel(o, bevel, seg)
    return o

def apply_mods(o):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    old = o.data
    o.data = me
    bpy.data.meshes.remove(old)

def apply_bevel(o, w, seg=2):
    md = o.modifiers.new('b', 'BEVEL')
    md.width, md.segments, md.limit_method = w, seg, 'ANGLE'
    md.harden_normals = False
    apply_mods(o)
    for p in o.data.polygons:
        p.use_smooth = True
    try:
        o.data.set_sharp_from_angle(angle=math.radians(40))
    except Exception:
        pass

def cyl(name, x, y, z0, z1, r, m, axis='z', n=24, bevel=0.0):
    """cilindro; para axis x/y, z0..z1 percorre o eixo e (x,y) vira (outro eixo, altura)"""
    vs, fs = [], []
    for k, t in enumerate((z0, z1)):
        for i in range(n):
            a = 2 * math.pi * i / n
            c, s = r * math.cos(a), r * math.sin(a)
            if axis == 'z':
                p = P(x + c, y + s, t)
            elif axis == 'x':
                p = P(t, x + c, y + s)
            else:
                p = P(x + c, t, y + s)
            vs.append(tuple(p))
    fs = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    fs += [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    if max(v[2] for v in vs) > H + 1e-4:
        return None
    o = new_obj(name, vs, fs, m)
    fixn(o)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    if bevel:
        apply_bevel(o, bevel)
    return o

def fixn(o):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()

def loft(name, rings, m, n=40, cap0=True, cap1=True, subsurf=0):
    """rings: (cx, cy, z, rx, ry, expoente)"""
    vs, fs = [], []
    for (cx, cy, z, rx, ry, e) in rings:
        for i in range(n):
            a = 2 * math.pi * i / n
            c, s = math.cos(a), math.sin(a)
            sx = math.copysign(abs(c) ** (2 / e), c) * rx
            sy = math.copysign(abs(s) ** (2 / e), s) * ry
            vs.append(tuple(P(cx + sx, cy + sy, z)))
    for k in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n
            fs.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    if cap0:
        fs.append(tuple(range(n)))
    if cap1:
        fs.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    o = new_obj(name, vs, fs, m)
    fixn(o)
    for p in o.data.polygons:
        p.use_smooth = True
    o.data.set_sharp_from_angle(angle=math.radians(50))
    return o

# ------------------------------------------------------------------ paredes
wall_poly = unary_union([sbox(*w) for w in WALLS])
if MODE == 'interior':
    wall_solid = unary_union([wall_poly] + [sbox(*l) for l in LINTELS])
else:
    wall_solid = wall_poly

def extrude(name, poly, z0, z1, m='parede_ext'):
    polys = list(poly.geoms) if poly.geom_type == 'MultiPolygon' else [poly]
    bm = bmesh.new()
    for pg in polys:
        loops = [list(pg.exterior.coords)[:-1]] + [list(h.coords)[:-1] for h in pg.interiors]
        edges = []
        for lp in loops:
            v = [bm.verts.new(P(x, y, z0)) for x, y in lp]
            for i in range(len(v)):
                edges.append(bm.edges.new((v[i], v[(i + 1) % len(v)])))
        bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    r = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces))
    up = [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=up)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); scene.collection.objects.link(o)
    me.materials.append(MATS[m])
    return o

walls = extrude('paredes', wall_solid, 0, H)
cuts = [(n, a, b, c, d, z0 if z0 > 0 else -0.1, z1) for n, a, b, c, d, z0, z1 in OPEN]
if MODE == 'interior':
    cuts += [('l1', 3.87, 3.0, 4.60, 3.2, -0.1, DOOR), ('l2', 3.6, 3.28, 3.85, 3.98, -0.1, DOOR)]
for n, x0, y0, x1, y1, z0, z1 in cuts:
    if z1 >= H:
        z1 = H + 0.2
    a, b = P(x0, y1, z0), P(x1, y0, z1)
    hold = H; H = 99
    c = box('cut', x0, y0, z0, x1, y1, z1, 'parede_ext'); H = hold
    md = walls.modifiers.new('c', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c; md.solver = 'EXACT'
    apply_mods(walls)
    bpy.data.objects.remove(c)
bm = bmesh.new(); bm.from_mesh(walls.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=bm.verts, edges=bm.edges)
# corta as faces nas divisas de comodo para cada lado receber sua tinta
for x in (7.19,):
    pass
for y in (4.36,):
    bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), plane_co=P(0, y), plane_no=(0, 1, 0))
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
bm.to_mesh(walls.data); bm.free()

names = ['parede_ext', 'corte', 'parede_casal', 'parede_filho', 'parede_sala', 'azulejo_cozinha', 'azulejo_banho', 'azulejo_varanda']
walls.data.materials.clear()
for n in names:
    walls.data.materials.append(MATS[n])
def room_at(x, y):
    q = Point(x, y)
    for k, pg in RP.items():
        if pg.contains(q):
            return k
for p in walls.data.polygons:
    c, n = p.center, p.normal
    if n.z > .5 and c.z > H - 1e-3:
        p.material_index = names.index('corte'); continue
    q = c + n * 0.05
    r = room_at(q.x + CX, CY - q.y)
    if r is None or abs(n.z) > .5:
        p.material_index = 0 if r is None else p.material_index
        if r is None:
            continue
    key = ('azulejo_' if r in ('cozinha', 'banho') else 'parede_') + r
    if r == 'varanda':
        key = 'azulejo_varanda' if (n.x < -.5 or q.x + CX > 8.1) else 'parede_ext'
    p.material_index = names.index(key)

# ------------------------------------------------------------------ pisos
floors = []
for r, pg in RP.items():
    pg2 = pg.buffer(0.02, join_style=2).difference(unary_union([RP[o] for o in RP if o != r]))
    o = extrude('piso_' + r, pg2, -0.05, 0.0 if r in ('casal', 'filho', 'sala') else -0.004, 'piso_' + r)
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z < .5], context='FACES')
    bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=bm.verts, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.to_mesh(o.data); bm.free()
    floors.append(o)
sol = [box('sol', *s, 'soleira') for s in [
    (5.26, 1.58, -.03, 6.83, 1.67, .004), (7.36, 1.58, -.03, 8.12, 1.67, .004),
    (4.18, 4.08, -.03, 4.90, 4.17, .004), (7.90, 5.66, -.03, 8.73, 5.80, .004),
    (3.87, 3.05, -.03, 4.60, 3.15, .002), (3.68, 3.28, -.03, 3.78, 3.98, .002)]]
slab = extrude('laje', unary_union([sbox(0, 3.04, 8.94, 5.80), sbox(2.15, 0, 8.94, 3.2)]), -.14, -.012, 'laje')

arch = [walls] + floors + sol + [slab]
if MODE == 'interior':
    teto = extrude('teto', unary_union([sbox(0, 3.04, 8.94, 5.80), sbox(2.15, 0, 8.94, 3.2)]), H, H + .12, 'teto')
    arch.append(teto)

# ------------------------------------------------------------------ esquadrias e portas
det, glass = [], []
def D(o):
    if o: det.append(o)
def V(o):
    if o: glass.append(o)

def frame(x0, x1, yc, z0, z1, leaves=2, d=.075, t=.042, rail=True):
    z1c = min(z1, H)
    B = .003
    D(box('fr', x0, yc - d / 2, z0, x0 + t, yc + d / 2, z1, 'aluminio', B))
    D(box('fr', x1 - t, yc - d / 2, z0, x1, yc + d / 2, z1, 'aluminio', B))
    D(box('fr', x0 + t, yc - d / 2, z0, x1 - t, yc + d / 2, z0 + t, 'aluminio', B))
    if z1 <= H:
        D(box('fr', x0 + t, yc - d / 2, z1 - t, x1 - t, yc + d / 2, z1, 'aluminio', B))
    elif MODE == 'maquete':
        D(box('fr', x0 + t, yc - d / 2, H - .03, x1 - t, yc + d / 2, H, 'aluminio', B))
    a, b = x0 + t, x1 - t
    w = (b - a) / leaves
    s = .045
    zt = min(z1 - t, H - (.03 if z1 > H else 0))
    for i in range(leaves):
        y = yc + (-.016 if i % 2 else .016)
        l0, l1 = a + w * i - (.02 if i else 0), a + w * (i + 1) + (.02 if i < leaves - 1 else 0)
        for q in ((l0, l0 + s), (l1 - s, l1)):
            D(box('fl', q[0], y - .013, z0 + t, q[1], y + .013, zt, 'aluminio', .002))
        D(box('fl', l0 + s, y - .013, z0 + t, l1 - s, y + .013, z0 + t + .05, 'aluminio', .002))
        D(box('fl', l0 + s, y - .013, zt - .045, l1 - s, y + .013, zt, 'aluminio', .002))
        V(box('gl', l0 + s - .005, y - .003, z0 + t + .045, l1 - s + .005, y + .003, zt - .04, 'vidro'))

frame(.73, 2.08, 3.11, SILL, WTOP)
frame(2.75, 4.07, .065, SILL, WTOP)
frame(5.26, 6.83, 1.625, 0, 2.18)
# peitoris
D(box('pe', .70, 3.02, SILL - .02, 2.11, 3.20, SILL + .004, 'soleira', .003))
D(box('pe', 2.72, -.02, SILL - .02, 4.10, .15, SILL + .004, 'soleira', .003))

# guarda-corpo da varanda
D(box('gc', 4.82, .0, 0, 8.12, .11, .12, 'parede_ext'))
D(box('gc', 4.82, .03, 1.10, 8.12, .085, 1.14, 'aluminio', .004))
D(box('gc', 4.82, .04, .16, 8.12, .075, .19, 'aluminio', .003))
npost = 4
for i in range(npost + 1):
    x = 4.82 + (8.12 - 4.82) * i / npost
    xa = min(max(x - .02, 4.82), 8.08)
    D(box('gc', xa, .035, .12, xa + .04, .08, 1.10, 'aluminio', .003))
    if i < npost:
        x2 = 4.82 + (8.12 - 4.82) * (i + 1) / npost
        V(box('gv', x + .02, .052, .19, x2 - .02, .060, 1.10, 'vidro'))

def leaf(hx, hy, dx, dy, w, h=2.10, m='porta', t=.036, glassy=False):
    """folha aberta: dobradica em (hx,hy), direcao (dx,dy) unitaria nos eixos"""
    x1, y1 = hx + dx * w, hy + dy * w
    px, py = (0, t / 2) if dx else (t / 2, 0)
    x0a, x1a = sorted((hx, x1)); y0a, y1a = sorted((hy, y1))
    if glassy:
        s = .06
        for (a, b) in ((0, s), (w - s, w)):
            xa, xb = sorted((hx + dx * a, hx + dx * b)); ya, yb = sorted((hy + dy * a, hy + dy * b))
            D(box('lf', xa - px, ya - py, .01, xb + px, yb + py, h, 'aluminio', .003))
        for (za, zb) in ((.01, .12), (1.0, 1.05), (h - .06, h)):
            xa, xb = sorted((hx + dx * s, hx + dx * (w - s))); ya, yb = sorted((hy + dy * s, hy + dy * (w - s)))
            D(box('lf', xa - px, ya - py, za, xb + px, yb + py, zb, 'aluminio', .003))
        xa, xb = sorted((hx + dx * s, hx + dx * (w - s))); ya, yb = sorted((hy + dy * s, hy + dy * (w - s)))
        V(box('lg', xa - px * .15, ya - py * .15, .12, xb + px * .15, yb + py * .15, h - .06, 'vidro'))
    else:
        D(box('lf', x0a - px, y0a - py, .008, x1a + px, y1a + py, h, m, .003))
    # macaneta
    kx, ky = hx + dx * (w - .07), hy + dy * (w - .07)
    for sgn in (-1, 1):
        ox, oy = (0, sgn * (t / 2 + .03)) if dx else (sgn * (t / 2 + .03), 0)
        ax, bx = sorted((kx, kx - dx * .11)); ay, by = sorted((ky, ky - dy * .11))
        D(box('mc', ax + ox - (.008 if not dx else 0), ay + oy - (.008 if dx else 0), 1.03,
              bx + ox + (.008 if not dx else 0), by + oy + (.008 if dx else 0), 1.048, 'cromado', .004))
        D(cyl('mr', (kx if dx else ky), 1.039, *sorted(((ky if dx else kx) + sgn * t / 2, (ky if dx else kx) + sgn * (t / 2 + .008))), .024, 'cromado', axis='y' if dx else 'x'))

def jamb(x0, y0, x1, y1, along, h=2.12):
    """batente + guarnicao branca nos dois lados do vao"""
    t, g, e = .03, .055, .012
    if along == 'x':
        D(box('jb', x0, y0, 0, x0 + t, y1, h, 'porta', .002)); D(box('jb', x1 - t, y0, 0, x1, y1, h, 'porta', .002))
        D(box('jb', x0, y0, h - t, x1, y1, h, 'porta', .002)) if h <= H else None
        for ya, yb in ((y0 - e, y0), (y1, y1 + e)):
            D(box('jg', x0 - g, ya, 0, x0 + .01, yb, h + g, 'porta', .003)); D(box('jg', x1 - .01, ya, 0, x1 + g, yb, h + g, 'porta', .003))
            if h <= H: D(box('jg', x0, ya, h - .01, x1, yb, h + g, 'porta', .003))
    else:
        D(box('jb', x0, y0, 0, x1, y0 + t, h, 'porta', .002)); D(box('jb', x0, y1 - t, 0, x1, y1, h, 'porta', .002))
        D(box('jb', x0, y0, h - t, x1, y1, h, 'porta', .002)) if h <= H else None
        for xa, xb in ((x0 - e, x0), (x1, x1 + e)):
            D(box('jg', xa, y0 - g, 0, xb, y0 + .01, h + g, 'porta', .003)); D(box('jg', xa, y1 - .01, 0, xb, y1 + g, h + g, 'porta', .003))
            if h <= H: D(box('jg', xa, y0, h - .01, xb, y1, h + g, 'porta', .003))

jamb(3.87, 3.05, 4.60, 3.15, 'x'); leaf(4.565, 3.03, 0, -1, .68)
jamb(3.68, 3.28, 3.78, 3.98, 'y'); leaf(3.66, 3.315, -1, 0, .66)
jamb(4.18, 4.08, 4.90, 4.17, 'x'); leaf(4.215, 4.19, 0, 1, .66)
jamb(7.90, 5.66, 8.73, 5.80, 'x'); leaf(8.695, 5.64, 0, -1, .78)
leaf(7.40, 1.69, 0, 1, .70, glassy=True)
for xa in (7.36, 8.08):
    D(box('jk', xa, 1.585, 0, xa + .04, 1.665, 2.12, 'aluminio', .003))
if MODE == 'interior':
    D(box('jk', 7.40, 1.585, 2.08, 8.08, 1.665, 2.12, 'aluminio', .003))

# ------------------------------------------------------------------ o que a construtora entrega
# vaso
D(loft('vaso', [(4.55, 5.24, 0, .115, .20, 2.6), (4.55, 5.24, .10, .11, .19, 2.6), (4.55, 5.22, .22, .13, .21, 2.4),
                (4.55, 5.20, .33, .175, .245, 2.3), (4.55, 5.20, .385, .185, .25, 2.3), (4.55, 5.20, .40, .183, .248, 2.3)], 'louca'))
D(loft('tampa', [(4.55, 5.205, .402, .186, .25, 2.3), (4.55, 5.205, .418, .19, .253, 2.3), (4.55, 5.205, .432, .182, .245, 2.3)], 'louca'))
D(box('caixa', 4.36, 5.46, .36, 4.74, 5.645, .77, 'louca', .03, 4))
D(box('caixat', 4.35, 5.45, .77, 4.75, 5.65, .80, 'louca', .012, 3))
D(cyl('desc', 4.55, 5.55, .80, .808, .022, 'cromado'))
# lavatorio com coluna
D(loft('cuba', [(5.13, 5.47, .70, .10, .10, 2.4), (5.13, 5.45, .76, .20, .17, 2.6), (5.13, 5.45, .82, .235, .20, 3.0), (5.13, 5.45, .85, .24, .205, 3.2),
                (5.13, 5.45, .855, .235, .20, 3.2), (5.13, 5.43, .853, .195, .145, 2.6), (5.13, 5.43, .80, .17, .12, 2.4), (5.13, 5.43, .755, .08, .06, 2.2)], 'louca', cap1=True))
D(loft('col', [(5.13, 5.53, 0, .09, .09, 2.6), (5.13, 5.53, .08, .075, .08, 2.6), (5.13, 5.53, .70, .08, .08, 2.6)], 'louca'))
def tap(x, y, z, dx, dy, r=.011, reach=.12):
    D(cyl('tp', x, y, z, z + .11, r, 'cromado'))
    a, b = sorted((0, reach))
    if dx: D(cyl('tp', y, z + .105, *sorted((x, x + dx * reach)), r * .85, 'cromado', axis='x'))
    else: D(cyl('tp', x, z + .105, *sorted((y, y + dy * reach)), r * .85, 'cromado', axis='y'))
    D(cyl('tp', x, y, z + .11, z + .135, r * 1.6, 'cromado'))
tap(5.13, 5.60, .855, 0, -1)
def valve(x, y, z, nx, ny):
    if nx: D(cyl('vl', y, z, *sorted((x, x + nx * .035)), .028, 'cromado', axis='x')); D(cyl('vl', y, z, *sorted((x + nx * .035, x + nx * .06)), .018, 'cromado', axis='x'))
    else: D(cyl('vl', x, z, *sorted((y, y + ny * .035)), .028, 'cromado', axis='y')); D(cyl('vl', x, z, *sorted((y + ny * .035, y + ny * .06)), .018, 'cromado', axis='y'))
valve(3.45, 5.66, 1.10, 0, -1); valve(3.75, 5.66, 1.10, 0, -1)
if MODE == 'interior':
    D(cyl('ch', 3.60, 2.05, 5.30, 5.66, .010, 'cromado', axis='y')); D(cyl('ch', 3.60, 5.30, 1.97, 2.05, .055, 'plastico'))
D(cyl('ralo', 3.60, 4.95, -.004, .002, .055, 'cromado')); D(cyl('ralo', 4.6, 4.6, -.004, .002, .045, 'cromado'))
D(box('mureta', 4.02, 4.17, 0, 4.08, 5.66, .05, 'soleira', .004))
# tanque da area de servico
D(loft('tanque', [(8.36, 1.23, .52, .15, .20, 5), (8.36, 1.23, .60, .20, .26, 6), (8.36, 1.23, .86, .215, .275, 7), (8.36, 1.23, .885, .22, .28, 7),
                  (8.36, 1.23, .887, .205, .265, 7), (8.36, 1.23, .87, .175, .235, 6), (8.36, 1.23, .66, .155, .21, 5)], 'louca'))
D(loft('tqc', [(8.42, 1.23, 0, .09, .11, 4), (8.42, 1.23, .56, .10, .12, 4)], 'louca'))
D(cyl('tqt', 1.23, 1.06, 8.43, 8.58, .011, 'cromado', axis='x')); D(cyl('tqt', 8.44, 1.23, .99, 1.06, .010, 'cromado'))
valve(8.58, 1.05, 1.22, -1, 0)
D(cyl('ralo', 7.7, .9, -.004, .002, .05, 'cromado'))
# espera da pia e registros da cozinha
D(cyl('pia', 2.25, 1.12, 8.70, 8.82, .012, 'cromado', axis='x')); valve(8.82, 2.55, 1.12, -1, 0)
D(cyl('esg', 2.25, .45, 8.79, 8.82, .025, 'plastico', axis='x')); D(cyl('gas', 3.15, .6, 8.77, 8.82, .012, 'cromado', axis='x'))
# tomadas, interruptores e quadro
def plate(x, y, z, nx, ny, w=.075, h=.12):
    e = .009
    if nx: D(box('tm', min(x, x + nx * e), y - w / 2, z - h / 2, max(x, x + nx * e), y + w / 2, z + h / 2, 'plastico', .003)); D(box('tm', min(x, x + nx * (e + .002)), y - w * .28, z - h * .22, max(x, x + nx * (e + .002)), y + w * .28, z + h * .22, 'plastico', .002))
    else: D(box('tm', x - w / 2, min(y, y + ny * e), z - h / 2, x + w / 2, max(y, y + ny * e), z + h / 2, 'plastico', .003)); D(box('tm', x - w * .28, min(y, y + ny * (e + .002)), z - h * .22, x + w * .28, max(y, y + ny * (e + .002)), z + h * .22, 'plastico', .002))
for a in [(4.82, 2.35, .35, 1, 0), (4.82, 2.60, .35, 1, 0), (4.82, 2.47, 1.25, 1, 0), (7.19, 2.2, .35, -1, 0), (7.19, 3.2, 1.10, -1, 0),
          (8.82, 1.95, 1.12, -1, 0), (8.82, 3.75, 1.12, -1, 0), (8.82, 3.95, .35, -1, 0), (5.52, 4.9, .35, 1, 0), (7.75, 5.66, 1.10, 0, -1),
          (1.0, 5.66, .75, 0, -1), (2.75, 5.66, .75, 0, -1), (3.03, 4.35, 1.10, -1, 0), (.95, 3.18, .35, 0, 1),
          (2.27, .6, .75, 1, 0), (4.70, .6, .75, -1, 0), (3.6, 3.05, 1.10, 0, -1), (4.70, 2.2, 1.10, -1, 0), (5.39, 4.6, 1.10, -1, 0), (5.3, 1.58, .35, 0, -1)]:
    plate(*a)

# chao externo
chao = None
if MODE == 'maquete':
    s = 13
    chao = new_obj('chao', [(-s, -s, -.14), (s, -s, -.14), (s, s, -.14), (-s, s, -.14)], [(0, 1, 2, 3)], 'chao')

# ------------------------------------------------------------------ UVs: uv0 em metros, uv1 lightmap
def world_uv(o):
    me = o.data
    lay = me.uv_layers.get('UVMap') or me.uv_layers.new(name='UVMap')
    for p in me.polygons:
        n = p.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co
            lay.data[li].uv = ((v.x, v.y) if ax == 2 else (v.y, v.z) if ax == 0 else (v.x, v.z))

def join(objs, name):
    objs = [o for o in objs if o]
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = name; objs[0].data.name = name
    return objs[0]

def lm_uv_multi(objs, margin):
    """um atlas so para varios objetos"""
    for q in bpy.context.selected_objects: q.select_set(False)
    for o in objs:
        world_uv(o); l = o.data.uv_layers.new(name='LM'); o.data.uv_layers.active = l; o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=margin, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', margin_method='FRACTION', margin=margin, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')

def lm_uv(o, margin):
    world_uv(o)
    me = o.data
    l = me.uv_layers.new(name='LM'); me.uv_layers.active = l
    for q in bpy.context.selected_objects: q.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=margin, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', margin_method='FRACTION', margin=margin, shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')

A = join(arch, 'arquitetura'); lm_uv(A, .0025)
B = join(det, 'detalhes'); lm_uv(B, .0012)
G = join(glass, 'vidros'); world_uv(G)
if chao: lm_uv(chao, 0)

import importlib.util
sp = importlib.util.spec_from_file_location('moveis', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'moveis.py'))
mv = importlib.util.module_from_spec(sp); sp.loader.exec_module(mv)
items = mv.build(globals())
F = [v[0] for v in items.values()]
def adensar(o, lim=.13):
    bm = bmesh.new(); bm.from_mesh(o.data)
    for _ in range(6):
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        lg = [e for e in bm.edges if e.calc_length() > lim]
        if not lg: break
        bmesh.ops.subdivide_edges(bm, edges=lg, cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
for o in F:
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if 'tapete' in o.name or n > 16000:
        md = o.modifiers.new('d', 'DECIMATE'); md.ratio = .12 if 'tapete' in o.name else 16000 / n; apply_mods(o)
    if 'tapete' not in o.name: adensar(o); world_uv(o)
lm_uv_multi([o for o in F if 'tapete' in o.name], .004)
print('MOVEIS', len(F), 'tris', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in F), flush=True)

# ------------------------------------------------------------------ luz
wd = bpy.data.worlds.new('w'); scene.world = wd; wd.use_nodes = True
bg = wd.node_tree.nodes['Background']
def set_light(mood):
    for o in [o for o in scene.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o)
    def sun(col, st, ang, az, el):
        l = bpy.data.lights.new('sol', 'SUN'); l.color = col; l.energy = st; l.angle = math.radians(ang)
        o = bpy.data.objects.new('sol', l); scene.collection.objects.link(o)
        d = Vector((math.cos(el) * math.sin(az), math.cos(el) * math.cos(az), math.sin(el)))
        o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    def area(x, y, z, w, h, col, e):
        l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = h; l.color = col; l.energy = e
        o = bpy.data.objects.new('l', l); scene.collection.objects.link(o); o.location = P(x, y, z)
    r = math.radians
    if mood == 'dia':
        bg.inputs[0].default_value = (.80, .90, 1.0, 1); bg.inputs[1].default_value = .62 if MODE == 'maquete' else 2.6
        sun((1, .91, .78), 4.4 if MODE == 'maquete' else 9, 1.6, r(38), r(50))
        if MODE == 'interior':
            for x, y, w, h in ((1.6, 4.5, .4, .4), (3.5, 1.6, .4, .4), (6, 3.6, .5, .5), (7.2, 5, .4, .4), (8, 3, .4, .4), (4.3, 4.9, .3, .3)):
                area(x, y, 2.58, w, h, (1, .95, .88), 9)
    else:
        bg.inputs[0].default_value = (.16, .24, .45, 1); bg.inputs[1].default_value = .22
        for x, y, e in ((1.6, 4.4, 26), (3.5, 1.6, 22), (6.0, 2.7, 24), (6.8, 4.9, 22), (8.0, 2.9, 20), (4.35, 4.9, 16), (6.6, .8, 14), (4.4, 3.6, 9)):
            l = bpy.data.lights.new('l', 'SPOT' if MODE == 'maquete' else 'AREA')
            l.color = (1, .74, .47); l.energy = e * (2.2 if MODE == 'maquete' else .8)
            if MODE == 'maquete': l.spot_size = r(125); l.spot_blend = 1; l.shadow_soft_size = .12
            else: l.size = .35
            o = bpy.data.objects.new('l', l); scene.collection.objects.link(o); o.location = P(x, y, 2.45 if MODE == 'maquete' else 2.57)

scene.render.engine = 'CYCLES'
cy = scene.cycles
cy.device = 'CPU'; cy.samples = SAMPLES; cy.max_bounces = 8; cy.diffuse_bounces = 6
cy.use_adaptive_sampling = False; cy.sample_clamp_indirect = 6
cy.caustics_reflective = cy.caustics_refractive = False
G.visible_shadow = False; G.visible_diffuse = False  # o vidro deixa o sol passar

# ------------------------------------------------------------------ luz dos moveis nos vertices
import time, numpy as np
T0 = time.time()
def hide(objs, h):
    for o in objs: o.hide_render = h
def luz_vertices(objs, nome, spp):
    cy.samples = spp; scene.render.bake.target = 'VERTEX_COLORS'
    scene.render.bake.use_pass_direct = True; scene.render.bake.use_pass_indirect = True; scene.render.bake.use_pass_color = False
    for o in objs:
        me = o.data; at = me.color_attributes.new(nome, 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = at
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type='DIFFUSE', target='VERTEX_COLORS')
    for o in objs:   # media entre cantos que olham para o mesmo lado e suaviza o ruido na malha
        me = o.data; n = len(me.loops); c = np.empty(n * 4, np.float32); me.color_attributes[nome].data.foreach_get('color', c); c = c.reshape(n, 4)[:, :3]
        vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(n, 3)
        ch = np.concatenate([vi[:, None], np.round(no * 2.5).astype(np.int32)], 1); _, g = np.unique(ch, axis=0, return_inverse=True); g = g.ravel(); m = g.max() + 1
        ct = np.bincount(g, minlength=m)[:, None]; v = np.stack([np.bincount(g, c[:, k], m) for k in range(3)], 1) / ct
        tri = np.arange(n).reshape(-1, 3) if n == 3 * len(me.polygons) else None
        if tri is not None:
            e = np.concatenate([g[tri[:, [0, 1]]], g[tri[:, [1, 2]]], g[tri[:, [2, 0]]]]); e = np.concatenate([e, e[:, ::-1]])
            for _ in range(2):
                q = np.bincount(e[:, 0], minlength=m)[:, None]; nb = np.stack([np.bincount(e[:, 0], v[e[:, 1], k], m) for k in range(3)], 1) / np.maximum(q, 1); v = np.where(q > 0, v * .55 + nb * .45, v)
        out = np.ones((n, 4), np.float32); out[:, :3] = np.clip(v[g] / 4, 0, 1); me.color_attributes[nome].data.foreach_set('color', out.ravel())
    print('VERT', nome, round(time.time() - T0), flush=True)
if not PREVIEW and '--decals' not in sys.argv:
    FM = [o for o in F if 'tapete' not in o.name]
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, MODE + '.blend'))
    set_light('dia'); luz_vertices(FM, '_DIA', 160 if MODE == 'maquete' else 110)
    set_light('noite'); luz_vertices(FM, '_NOITE', 90)
    if MODE == 'maquete':
        set_light('dia'); hide([A, B, G], True); pos = [o.location.copy() for o in FM]
        for i, o in enumerate(FM): o.location = o.location + Vector(((i % 6) * 14 - 35, (i // 6) * 14 - 28, 0))
        luz_vertices(FM, '_LIVRE', 128)
        for o, q in zip(FM, pos): o.location = q
        hide([A, B, G], False)
    for o in FM:
        while o.data.uv_layers.get('LM'): o.data.uv_layers.remove(o.data.uv_layers['LM'])

# ------------------------------------------------------------------ exporta geometria
bpy.ops.object.select_all(action='DESELECT')
# cada movel exporta com a origem no centro dele, no chao, para poder arrastar e girar
for k, (o, cx, cy_) in items.items():
    c = P(cx, cy_)
    from mathutils import Matrix
    o.data.transform(Matrix.Translation(-c)); o.location = c
    o.data.uv_layers.active_index = 0
bpy.context.view_layer.update()
for o in [A, B, G, chao] + F:
    if o: o.select_set(True)
for o in (A, B, chao):
    if o: o.data.uv_layers.active_index = 0
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, MODE + '.glb'), use_selection=True, export_format='GLB',
                          export_apply=True, export_yup=True, export_materials='EXPORT', export_image_format='NONE', export_tangents=False,
                          export_attributes=True, export_vertex_color='NONE')
print('GLB', round(time.time() - T0), flush=True)
if '--so-moveis' in sys.argv: sys.exit()

if PREVIEW:
    set_light('dia')
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); scene.collection.objects.link(co); scene.camera = co
    c.lens = 55; co.location = (7.6, -9.4, 13.2)
    co.rotation_euler = (Vector((-.2, .1, 0)) - co.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.resolution_x, scene.render.resolution_y = 1100, 700
    cy.use_denoising = True; cy.samples = 40
    if '--vazio' in sys.argv:
        for o in F: o.hide_render = True
    scene.view_settings.view_transform = 'AgX'
    scene.render.filepath = os.path.join(OUT, 'preview.png'); bpy.ops.render.render(write_still=True)
    sys.exit()

# ------------------------------------------------------------------ bake (irradiancia sem cor)
scene.render.bake.use_pass_direct = True; scene.render.bake.use_pass_indirect = True; scene.render.bake.use_pass_color = False
scene.render.bake.margin = 10
def bake(objs, res, name):
    img = bpy.data.images.new('lm_' + name, res, res, float_buffer=True, alpha=False)
    img.colorspace_settings.name = 'Non-Color'
    for o in objs:
        for m in o.data.materials:
            nt = m.node_tree; t = nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage'); t.name = 'BK'
            t.image = img; nt.nodes.active = t; t.select = True
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True); o.data.uv_layers.active = o.data.uv_layers['LM']
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.bake(type='DIFFUSE', use_clear=True)
    img.filepath_raw = os.path.join(OUT, f'{MODE}_{name}.exr'); img.file_format = 'OPEN_EXR'; img.save()
    print('BAKED', name, round(time.time() - T0), flush=True)
T0 = time.time(); scene.render.bake.target = 'IMAGE_TEXTURES'; cy.samples = SAMPLES
RUGS = [o for o in F if 'tapete' in o.name]
FM = [o for o in F if o not in RUGS]
def only_sun(on):
    bg.inputs[1].default_value = 0 if on else BGV
    scene.render.bake.use_pass_indirect = not on

if '--decals' in sys.argv:
    # sombra de cada movel no chao: ceu (oclusao) + sol nos 4 giros
    import numpy as np, json
    set_light('dia'); BGV = bg.inputs[1].default_value
    hide([A, B, G] + ([chao] if chao else []) + F, True)
    N, SZ = 192, 4.0; e = SZ / 2
    pl = new_obj('decal', [(-e, -e, .0), (e, -e, 0), (e, e, 0), (-e, e, 0)], [(0, 1, 2, 3)], 'chao')
    l = pl.data.uv_layers.new(name='LM')
    for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): l.data[i].uv = uv
    sun = [o for o in scene.objects if o.type == 'LIGHT' and o.data.type == 'SUN'][0]
    cy.samples = 64; scene.render.bake.margin = 0
    im = bpy.data.images.new('dc', N, N, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
    nt = MATS['chao'].node_tree; t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.nodes.active = t
    def shot():
        bpy.ops.object.select_all(action='DESELECT'); pl.select_set(True); bpy.context.view_layer.objects.active = pl
        bpy.ops.object.bake(type='DIFFUSE'); px = np.empty(N * N * 4, np.float32); im.pixels.foreach_get(px); return px.reshape(N, N, 4)[::-1, :, 1].copy()
    scene.render.bake.use_pass_indirect = False
    out = {}
    sun.hide_render = True; s0 = shot().mean(); sun.hide_render = False; bg.inputs[1].default_value = 0; u0 = shot().mean()
    for o in FM:
        o.hide_render = False; lo = o.location.copy(); o.location = (0, 0, 0); arr = []
        sun.hide_render = True; bg.inputs[1].default_value = BGV; arr.append(shot() / s0)
        sun.hide_render = False; bg.inputs[1].default_value = 0
        for k in range(4):
            o.rotation_euler = (0, 0, k * math.pi / 2); arr.append(shot() / u0)
        o.rotation_euler = (0, 0, 0); o.location = lo; o.hide_render = True; out[o.name] = np.stack(arr)
        print('DECAL', o.name, round(time.time() - T0), flush=True)
    np.savez(os.path.join(OUT, 'decals.npz'), **out)
    json.dump({'size': SZ, 'n': N}, open(os.path.join(OUT, 'decals.json'), 'w'))
    sys.exit()

jobs = [a[7:].split(',') for a in sys.argv if a.startswith('--only=')]
jobs = jobs[0] if jobs else ['dia', 'noite']
for mood in jobs:
    set_light(mood); BGV = bg.inputs[1].default_value
    hide(F, True); bake([A], RES, 'arq_' + mood); bake([B], RES // 2, 'det_' + mood)
    if chao: bake([chao], 512, 'chao_' + mood)
    hide(RUGS, False); bake(RUGS, RES // 4, 'tapetes_' + mood)
    if mood == 'dia':
        n = cy.samples; cy.samples = 14; only_sun(True)
        hide(F, True); bake([A], RES, 'arq_sol'); hide(RUGS, False); bake(RUGS, RES // 4, 'tapetes_sol')
        only_sun(False); cy.samples = n
