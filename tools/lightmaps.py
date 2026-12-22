"""Limpa o ruido (OIDN RTLightmap) e grava os lightmaps em webp + manifesto.
uso: LD_LIBRARY_PATH=<tbb> python3 tools/lightmaps.py <pasta_maquete> <pasta_interior>"""
import sys, os, json, glob, numpy as np, OpenEXR, oidn
from PIL import Image
OUT = 'public/luz'; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(1)
dev = oidn.NewDevice(); oidn.CommitDevice(dev)
def limpar(a, vz=None):
    # preenche o vazio entre as ilhas antes do denoise, senao o preto vaza para os cantos
    from scipy.ndimage import distance_transform_edt as edt
    if vz is None: vz = a.max(2) <= 1e-5
    if vz.any() and not vz.all(): k = edt(vz, return_distances=False, return_indices=True); a = a[k[0], k[1]]
    a = np.ascontiguousarray(a, np.float32); r = np.zeros_like(a)
    f = oidn.NewFilter(dev, 'RTLightmap'); oidn.SetSharedFilterImage(f, 'color', a, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0]); oidn.SetSharedFilterImage(f, 'output', r, oidn.FORMAT_FLOAT3, a.shape[1], a.shape[0])
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); oidn.ReleaseFilter(f); return r
def ler(p):
    ch = OpenEXR.File(p).channels(); k = 'RGB' if 'RGB' in ch else 'RGBA' if 'RGBA' in ch else None
    if k: return np.asarray(ch[k].pixels)[..., :3].astype(np.float32)
    n = {q.split('.')[-1]: q for q in ch}; return np.dstack([ch[n[c]].pixels for c in 'RGB']).astype(np.float32)
srgb = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - .055)
esc = {}
def gravar(n, a, q):
    v = a[a > 1e-4]; e = float(np.percentile(v, 99.7)) if v.size else 1.0; esc[n] = round(e, 4)
    s = srgb(np.clip(a / e, 0, 1)) * 255 + rng.uniform(-.5, .5, a.shape[:2])[..., None]
    Image.fromarray(np.clip(s + .5, 0, 255).astype(np.uint8)).save(f'{OUT}/{n}.webp', quality=q, method=6); print(n, a.shape, round(e, 2), os.path.getsize(f'{OUT}/{n}.webp') // 1024, 'KB', flush=True)
SOLC = np.array([1, .91, .78], np.float32)
for pasta, modo in zip(sys.argv[1:], ('maquete', 'interior')):
    arq = {os.path.basename(p)[len(modo) + 1:-4]: p for p in glob.glob(f'{pasta}/{modo}_*.exr')}
    B = {k: ler(p) for k, p in arq.items()}
    # no mapa do sol o preto e sombra de verdade: a mascara vem do mapa do dia
    B = {k: a for k, a in B.items() if not k.startswith('det')}
    I = {k: limpar(a, B[k[:-4] + '_dia'].max(2) <= 1e-5 if k.endswith('_sol') else None) for k, a in B.items()}
    if modo == 'interior':   # some com os risquinhos escuros onde parede e teto se encontram
        from scipy.ndimage import grey_closing
        for k in I:
            if k in ('arq_dia', 'arq_noite'):
                f = np.dstack([grey_closing(I[k][..., c], size=(9, 9)) for c in range(3)]); m = (f.mean(2) > I[k].mean(2) * 1.18)[..., None]; I[k] = np.where(m, f, I[k])
    for b in ('arq', 'tapetes'):
        if b + '_sol' in I and b + '_dia' in I:
            s = (I[b + '_sol'] / SOLC).mean(2, keepdims=True); I[b + '_dia'] = np.maximum(I[b + '_dia'] - s * SOLC, 0); I[b + '_sol'] = np.repeat(s, 3, 2)
    for k, a in sorted(I.items()): gravar(f'{modo}_{k}', a, 84 if k.endswith('_sol') else 88)
dz = f'{sys.argv[1]}/decals.npz'; at = None
if os.path.exists(dz):
    from scipy.ndimage import gaussian_filter as gf
    d = np.load(dz); ks = list(d.keys()); n = d[ks[0]].shape[1]; tot = len(ks) * 5; C = 12; R = -(-tot // C); A = np.ones((R * n, C * n), np.float32)
    for i, k in enumerate(ks):
        for t in range(5):
            j = i * 5 + t; im = gf(np.clip(d[k][t], 0, 1.0), .9 if t else 2.2); im = np.clip((im - .02) / .95, 0, 1); A[(j // C) * n:(j // C + 1) * n, (j % C) * n:(j % C + 1) * n] = im
    Image.fromarray((A * 255 + .5).astype(np.uint8)).save(f'{OUT}/sombras.webp', quality=88, method=6)
    at = dict(cols=C, rows=R, tam=json.load(open(f'{sys.argv[1]}/decals.json'))['size'], itens=[k[2:] for k in ks])
json.dump(dict(escala=esc, atlas=at), open(f'{OUT}/luz.json', 'w'))
