import * as THREE from 'three';

/** Luz calculada no Blender: ceu + rebatida, sol separado e sombra movel de cada item. */
export interface Manifesto { escala: Record<string, number>; atlas: { cols: number; rows: number; tam: number; itens: string[] } }
const BASE = '/luz/';
export const uNoite = { value: 0 };
const cache = new Map<string, THREE.Texture>();
let gl: THREE.WebGLRenderer | null = null;
const naFila = new Set<Promise<unknown>>();
export const ligarGL = (r: THREE.WebGLRenderer) => { gl = r; };
export const carregando = () => Promise.all([...naFila]);

export function tex(url: string, o: { srgb?: boolean; rep?: number; canal?: number; cru?: boolean } = {}): THREE.Texture {
  const k = url + JSON.stringify(o); const c = cache.get(k); if (c) return c;
  const t = new THREE.Texture(); cache.set(k, t);
  t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / o.rep, 1 / o.rep); }
  t.channel = o.canal ?? 0; t.flipY = !o.cru; t.anisotropy = o.canal ? 1 : Math.min(8, gl?.capabilities.getMaxAnisotropy() ?? 4);
  if (o.canal) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  const p = new Promise<void>((ok) => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; ok(); acordar(); }; i.onerror = () => ok(); i.src = url; });
  naFila.add(p); p.then(() => naFila.delete(p)); return t;
}
const branco = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); branco.needsUpdate = true;
const preto = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); preto.needsUpdate = true;

/* render sob demanda: qualquer mudanca acorda a cena por um instante */
let ate = 0; let inval: () => void = () => {};
export const ligarLoop = (f: () => void) => { inval = f; };
export const acordar = (ms = 900) => { ate = Math.max(ate, performance.now() + ms); inval(); };
export const acordado = () => performance.now() < ate;

/* ------------------------------------------------ mapa de oclusao no piso */
const W = 9.4, D = 6.2;
export const rtOcc = new THREE.WebGLRenderTarget(1504, 992, { depthBuffer: false });
rtOcc.texture.minFilter = THREE.LinearFilter; rtOcc.texture.generateMipmaps = false;
const cenaOcc = new THREE.Scene(); cenaOcc.background = new THREE.Color(1, 1, 1);
const camOcc = new THREE.OrthographicCamera(-W / 2, W / 2, D / 2, -D / 2, 0.1, 10); camOcc.position.set(0, 5, 0); camOcc.up.set(0, 0, -1); camOcc.lookAt(0, 0, 0);
export class Sombra {
  mesh: THREE.Mesh; u;
  constructor(atlas: THREE.Texture, m: Manifesto, id: string) {
    const i = m.atlas.itens.indexOf(id);
    this.u = { a: { value: atlas }, g: { value: new THREE.Vector2(m.atlas.cols, m.atlas.rows) }, i: { value: i * 5 }, k: { value: 0 }, f: { value: 1 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D a; uniform vec2 g; uniform float i,k,f; varying vec2 v;
        float s(float n, vec2 q){ q=clamp(q,.006,.994); vec2 c=vec2(mod(n,g.x), floor(n/g.x)); vec2 t=(c+vec2(q.x,1.-q.y))/g; return texture2D(a, vec2(t.x,1.-t.y)).r; }
        void main(){ vec2 q=v-.5; float r=mod(k,4.);
          vec2 z = r<.5?q : r<1.5?vec2(q.y,-q.x) : r<2.5?-q : vec2(-q.y,q.x);
          float ao=s(i, z+.5), sol=s(i+1.+r, v); vec2 e=smoothstep(.5,.44,abs(q)); float b=e.x*e.y*f;
          gl_FragColor=vec4(mix(1.,ao,b), mix(1.,sol,b), 1., 1.); }`,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(m.atlas.tam, m.atlas.tam), mat); this.mesh.rotation.x = -Math.PI / 2; this.mesh.frustumCulled = false; this.mesh.visible = i >= 0; cenaOcc.add(this.mesh);
  }
  por(x: number, z: number, giro: number, forca: number) { this.mesh.position.set(x, 0, z); this.u.k.value = ((Math.round(giro) % 4) + 4) % 4; this.u.f.value = forca; this.mesh.visible = forca > 0.01 && this.u.i.value >= 0; }
  fim() { cenaOcc.remove(this.mesh); }
}
export function renderOcc(r: THREE.WebGLRenderer) { const a = r.getRenderTarget(), tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rtOcc); r.render(cenaOcc, camOcc); r.setRenderTarget(a); r.toneMapping = tm; }

/* ------------------------------------------------ material com a luz assada */
export interface Opc { dia: string; noite: string; sol?: string; livre?: string; occ?: 'piso' | 'parede'; vert?: 'maquete' | 'interior'; ganho?: number; uLivre?: { value: number }; brilho?: number }
export function iluminar(mat: THREE.MeshStandardMaterial, m: Manifesto, modo: string, o: Opc) {
  const L = (n?: string) => (n && m.escala[`${modo}_${n}`] ? tex(`${BASE}${modo}_${n}.webp`, { srgb: true, canal: 1, cru: true }) : null);
  const e = (n?: string) => (n ? m.escala[`${modo}_${n}`] ?? 0 : 0);
  if (!o.vert) { mat.lightMap = L(o.dia); mat.lightMapIntensity = 1; }
  const temN = !!e(o.noite), temS = !!e(o.sol);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uNoite, uLN: { value: L(o.noite) ?? preto }, uSol: { value: L(o.sol) ?? preto }, uLv: { value: L(o.livre) ?? preto }, uOcc: { value: o.occ ? rtOcc.texture : branco }, uLivre: o.uLivre ?? { value: 0 },
      uE: { value: new THREE.Vector4(e(o.dia), e(o.noite), e(o.sol), e(o.livre)) }, uG: { value: new THREE.Vector2(o.ganho ?? 1, o.brilho ?? 1) } });
    const lv = o.vert === 'maquete';
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${o.vert ? `attribute vec4 _dia, _noite${lv ? ', _livre' : ''}; varying vec3 vD, vN;uniform float uLivre;` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;${o.vert ? (lv ? 'vD=mix(_dia.rgb*4., _livre.rgb*4.*.62, uLivre); vN=mix(_noite.rgb*4., _livre.rgb*vec3(1.,.78,.56), uLivre);' : 'vD=_dia.rgb*4.; vN=_noite.rgb*4.;') : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${o.vert ? 'varying vec3 vD, vN;' : ''} uniform sampler2D uLN,uSol,uLv,uOcc; uniform vec4 uE; uniform vec2 uG; uniform float uNoite,uLivre;`)
      .replace('#include <lights_fragment_maps>', `
        vec3 lD = ${o.vert ? 'vD' : 'texture2D(lightMap, vLightMapUv).rgb * uE.x'};
        vec3 lN = ${o.vert ? 'vN' : temN ? 'texture2D(uLN, vLightMapUv).rgb * uE.y' : 'lD * vec3(.42,.34,.26)'};
        float sD = ${temS ? 'texture2D(uSol, vLightMapUv).r * uE.z' : '0.'};
        vec2 oc = vec2(1.);
        ${o.occ === 'piso' ? `oc = texture2D(uOcc, vec2(vW.x/${W.toFixed(1)}+.5, .5-vW.z/${D.toFixed(1)})).rg;` : ''}
        ${o.occ === 'parede' ? `oc = vec2(mix(texture2D(uOcc, vec2(vW.x/${W.toFixed(1)}+.5, .5-vW.z/${D.toFixed(1)})).r, 1., smoothstep(0.,.75,vW.y)));` : ''}
        vec3 irr = mix(lD * oc.x + vec3(1.,.91,.78) * sD * oc.y, lN * 2.1 * oc.x, uNoite) * uG.x;
        irradiance += irr * PI;
        float lz = clamp(dot(irr, vec3(.3,.59,.11)) * 1.15, 0.03, 1.) * uG.y;
        if (metalnessFactor > .8) lz = mix(.85, .4, uNoite);
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * lz;
          #ifdef USE_CLEARCOAT
            clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness ) * lz;
          #endif
        #endif`);
  };
  mat.customProgramCacheKey = () => `luz-${o.occ ?? '-'}-${temN}-${temS}-${o.vert ?? '-'}`;
  mat.needsUpdate = true;
}
