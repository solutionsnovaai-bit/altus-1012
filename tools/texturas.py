"""Transforma as texturas do Gemini em mapas PBR sem repeticao visivel. uso: texturas.py <sheet.jpg>"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter as gf
rng = np.random.default_rng(12)
sh = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(np.float32) / 255
cel = lambda i: sh[(i // 3) * 1024:(i // 3) * 1024 + 1024, (i % 3) * 1024:(i % 3) * 1024 + 1024].copy()
OUT = 'public/tex'; os.makedirs(OUT, exist_ok=True)
def save(n, a, q=86):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
    lim = 1024 if n.endswith('_n') else 512 if n.endswith('_r') else 2048
    if im.width > lim: im = im.resize((lim, lim), Image.LANCZOS)
    im.save(f'{OUT}/{n}.webp', quality=q, method=6)
def normal(h, s):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n * .5 + .5
lum = lambda a: a @ np.array([.3, .59, .11], np.float32)

def planks(i, name):
    a = cel(i); P = 128; rows = []
    for r in range(8):
        s = a[r * P + 2:(r + 1) * P - 1]; s = np.asarray(Image.fromarray((s * 255).astype(np.uint8)).resize((1024, P), Image.LANCZOS)).astype(np.float32) / 255
        c = np.abs(np.diff(lum(s).mean(0))); L = lum(s).mean(0); dark = L - gf(L, 12); j = int(np.argmin(dark[40:-40])) + 40
        rows.append((s[:, :j - 3], s[:, j + 3:]))
    S = 2048; col = np.zeros((S, S, 3), np.float32); gr = np.zeros((S, S), np.float32)
    # reguas longas: emenda peca longa de linhas diferentes
    longs = [max(r, key=lambda p: p.shape[1]) for r in rows]
    order = np.concatenate([rng.permutation(8), rng.permutation(8)])
    for k, o in enumerate(order):
        row = np.zeros((P, S, 3), np.float32); x = 0; off = int(rng.integers(0, S)); seq = [o] + list(rng.permutation([q for q in range(8) if q != o])); g = np.zeros((P, S), np.float32)
        widths = [860, 1188] if rng.random() < .5 else [1100, 948]
        for w, q in zip(widths, seq):
            p = longs[q]
            if rng.random() < .5: p = p[:, ::-1]
            if rng.random() < .5: p = p[::-1]
            p = np.asarray(Image.fromarray((p.copy() * 255).astype(np.uint8)).resize((w, P), Image.LANCZOS)).astype(np.float32) / 255
            row[:, x:x + w] = p * (1 + rng.normal(0, .03)) * (1 + rng.normal(0, .0025, 3)); g[:, x:x + 2] = 1; g[:, x + w - 1:x + w] = 1; x += w
        g[:1] = 1; g[-1:] = 1
        col[k * P:(k + 1) * P] = np.roll(row, off, 1); gr[k * P:(k + 1) * P] = np.roll(g, off, 1)
    m = col.mean((0, 1)); gs = gf(gr, .7, mode='wrap')[..., None]
    col = col * (1 - .34 * np.clip(gs * 1.4, 0, 1))
    l = lum(col); hp = l - gf(l, 5, mode='wrap')
    save(name, col); save(name + '_n', normal(hp * 1.2 - gf(gr, .9, mode='wrap') * .35, 2.2), 84)
    save(name + '_r', np.clip(.47 - hp * 1.4 + gf(gr, 1) * .3, .2, .9), 80); print(name, m)
planks(0, 'carvalho'); planks(1, 'nogueira'); planks(2, 'cinza')

def seamless(a, b=160):
    S = a.shape[0]
    for ax in (0, 1):
        a = np.moveaxis(a, ax, 0); w = np.linspace(0, 1, b)[:, None, None]; w = w * w * (3 - 2 * w)
        h = a[:S - b].copy(); h[:b] = a[:b] * w + a[S - b:] * (1 - w); a = np.moveaxis(h, 0, ax)
        S2 = a.shape[ax]
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255
c = seamless(cel(3)); l = lum(c); c = c * (1 + (gf(l, 3) - l.mean())[..., None] * .5) * .93
save('contrapiso', c); l = lum(c); save('contrapiso_n', normal(l - gf(l, 14), 5)); save('contrapiso_r', np.clip(.82 - (l - l.mean()) * .6, .5, 1))
q = c * np.array([.86, .85, .84]) ; save('queimado', q)
t = seamless(cel(4)); save('linho', t); l = lum(t); save('linho_n', normal(l - gf(l, 6), 5))

def tiles(name, nx, ny, base, grout, S=1024, gp=3, var=.012, marble=0):
    img = np.ones((S, S, 3), np.float32) * np.array(base, np.float32); g = np.zeros((S, S), np.float32); tx, ty = S // nx, S // ny
    if marble:
        n = sum(gf(rng.normal(size=(S, S)), s, mode='wrap') * s for s in (6, 14, 34, 70)); n /= n.std()
        v = np.exp(-(np.abs(n) / .07) ** 1.0) * gf(rng.random((S, S)), 40, mode='wrap') * 2; img *= (1 - marble * v)[..., None]; img *= (1 + .012 * n)[..., None]
    for i in range(nx):
        for j in range(ny): img[j * ty:(j + 1) * ty, i * tx:(i + 1) * tx] *= 1 + rng.normal(0, var)
    for i in range(nx): g[:, i * tx:i * tx + gp] = 1
    for j in range(ny): g[j * ty:j * ty + gp] = 1
    gs = gf(g, .6, mode='wrap')[..., None]; img = img * (1 - gs) + np.array(grout, np.float32) * gs
    save(name, img, 90); save(name + '_n', normal(-gf(g, 1.6, mode='wrap') + gf(rng.normal(size=(S, S)), 24, mode='wrap') * .5, 2.4), 90); save(name + '_r', np.clip(.16 + gf(g, .8) * .7, 0, 1))
tiles('azulejo', 2, 4, (.93, .93, .92), (.74, .74, .73)); tiles('ceramica', 2, 2, (.90, .895, .885), (.70, .69, .68))
tiles('porcelanato', 1, 1, (.90, .885, .86), (.74, .72, .69), gp=3)
# reboco/pintura: normal de rolo bem sutil
n = gf(rng.normal(size=(512, 512)), 1.4, mode='wrap'); n2 = gf(rng.normal(size=(512, 512)), 5, mode='wrap'); save('pintura_n', normal(n / n.std() * .05 + n2 / n2.std() * .06, 1.2), 90)

# madeira de movel: uma regua so, espelhada, sem emendas
for i, n in ((0, 'madeira'), (1, 'madeira_escura')):
    a = cel(i); r = a[128 * 3 + 6:128 * 4 - 6, 270:1000]; r = np.concatenate([r, r[::-1]], 0); r = np.concatenate([r, r[:, ::-1]], 1)
    save(n, np.asarray(Image.fromarray((r * 255).astype(np.uint8)).resize((1024, 512), Image.LANCZOS)) / 255.)
