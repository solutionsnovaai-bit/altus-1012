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
  const p = new Promise<void>((ok) => { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; ok(); acordar(); }; i.onerror = () => ok(); i.src = `${url}?v=${__V__}`; });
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

/* ------------------------------------------------ material proprio, leve: a luz ja vem pronta do Blender */
export interface Opc { dia?: string; noite?: string; sol?: string; vert?: 'maquete' | 'interior'; uLivre?: { value: number } }
const cinza = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); cinza.needsUpdate = true;
const VS = `
  varying vec2 vU; varying vec3 vN, vW;
  #ifdef VERT
    attribute vec4 _dia, _noite; varying vec3 vD, vE; uniform float uLivre;
    #ifdef LIVRE
      attribute vec4 _livre;
    #endif
  #else
    attribute vec2 uv1; varying vec2 vL;
  #endif
  void main(){
    vU = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
    #ifdef VERT
      vD = _dia.rgb * 4.; vE = _noite.rgb * 4.;
      #ifdef LIVRE
        vD = mix(vD, _livre.rgb * 2.48, uLivre); vE = mix(vE, _livre.rgb * vec3(1.,.78,.56), uLivre);
      #endif
    #else
      vL = uv1;
    #endif
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FS = `
  varying vec2 vU; varying vec3 vN, vW;
  uniform sampler2D uMap, uNor, uRou; uniform vec3 uCor; uniform float uRep, uNorS, uR, uM, uAlfa, uNoite, uBri, uTipo; uniform vec2 uGan; uniform float uFrio;
  #ifdef VERT
    varying vec3 vD, vE;
  #else
    varying vec2 vL; uniform sampler2D uLD, uLN, uSol, uOcc; uniform vec3 uE;
  #endif
  // estudio analitico: ceu, chao e uma janela grande; dispensa mapa de ambiente
  vec3 amb(vec3 r, float a){
    vec3 c = mix(vec3(.30,.28,.26), mix(vec3(.62,.66,.70), vec3(1.05,1.12,1.2), smoothstep(-.1,1.,r.y)), smoothstep(-.35-a*.5,.25+a*.5,r.y));
    vec2 q = abs(vec2(r.x - .32, r.y - .36)) - vec2(.34,.2); float e = .03 + a * .9;
    return c + vec3(1.,.93,.82) * 2.4 * (1.-a*.65) * smoothstep(e, -e, max(q.x,q.y)) * smoothstep(0.,.4,-r.z);
  }
  void main(){
    vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (!gl_FrontFacing) N = -N;
    vec2 u = vU * uRep; vec3 alb = texture2D(uMap, u).rgb * uCor;
    if (uNorS > .001) {
      vec3 n = texture2D(uNor, u).xyz * 2. - 1.; n.xy *= uNorS; vec3 dx = dFdx(vW), dy = dFdy(vW); vec2 ux = dFdx(vU), uy = dFdy(vU);
      vec3 b1 = cross(dy, N), b2 = cross(N, dx), T = b1 * ux.x + b2 * uy.x, B = b1 * ux.y + b2 * uy.y; float d = max(dot(T,T), dot(B,B)); if (d > 0.) { d = inversesqrt(d); N = normalize(T*d*n.x + B*d*n.y + N*n.z); }
    }
    float ro = clamp(uR * texture2D(uRou, u).g, .04, 1.);
    #ifdef VERT
      vec3 irr = mix(vD * uGan.x, vE * uGan.y, uNoite); irr *= .82 + .18 * clamp(dot(N, normalize(vN)) * 3. - 2., 0., 1.);
    #else
      vec3 lD = texture2D(uLD, vL).rgb * uE.x, lN = texture2D(uLN, vL).rgb * uE.y; float sD = texture2D(uSol, vL).r * uE.z; vec2 oc = vec2(1.);
      if (uTipo > .5) { oc = texture2D(uOcc, vec2(vW.x/9.4+.5, .5-vW.z/6.2)).rg; if (uTipo > 1.5) oc = vec2(mix(oc.r, 1., smoothstep(0.,.75,vW.y))); }
      vec3 irr = mix((lD * oc.x + vec3(1.,.91,.78) * sD * oc.y) * uGan.x, lN * uGan.y * oc.x, uNoite);
    #endif
    irr = mix(irr, vec3(dot(irr, vec3(.3,.59,.11))), uNoite * uFrio);
    if (uFrio > 0.) { float q = dot(irr, vec3(.3,.59,.11)); irr *= (1. + q * .10) / (1. + q * .55) * 1.22; }  // por dentro segura o estouro da varanda
    float nv = clamp(dot(N, V), 0., 1.), lz = clamp(dot(irr, vec3(.3,.59,.11)) * 1.15, .03, 1.); if (uM > .8) lz = mix(.85, .4, uNoite);
    vec3 f0 = mix(vec3(.04), alb, uM); vec3 F = f0 + (max(vec3(1.-ro), f0) - f0) * pow(1.-nv, 5.);
    vec3 cor = alb * (1.-uM) * irr + amb(reflect(-V, N), ro) * F * lz * uBri;
    float al = uAlfa;
    #ifdef CHAO
      al = 1. - smoothstep(5.2, 11.5, length(vW.xz * vec2(.82, 1.)));
    #endif
    gl_FragColor = vec4(cor, al);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const VIDRO = `varying vec3 vN, vW; uniform float uNoite; void main(){ vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float f=pow(1.-abs(dot(N,V)),4.); vec3 r=reflect(-V, dot(N,V)<0.?-N:N); float j=smoothstep(.0,.9,r.y)*.35;
  gl_FragColor=vec4(mix(vec3(.55,.66,.72),vec3(.10,.13,.18),uNoite)+j*(1.-uNoite), .13+f*.42); }`;

export class MatLuz extends THREE.ShaderMaterial {
  constructor(m: Manifesto, modo: string, o: Opc, tipo: 0 | 1 | 2, chao = false) {
    const e = (n?: string) => (n ? m.escala[`${modo}_${n}`] ?? 0 : 0); const L = (n?: string) => (e(n) ? tex(`${BASE}${modo}_${n}.webp`, { srgb: true, canal: 1, cru: true }) : preto);
    const def: Record<string, string> = {}; if (o.vert) def.VERT = ''; if (o.vert === 'maquete') def.LIVRE = ''; if (chao) def.CHAO = '';
    super({ defines: def, vertexShader: VS, fragmentShader: FS, transparent: chao, uniforms: {
      uMap: { value: branco }, uNor: { value: cinza }, uRou: { value: branco }, uCor: { value: new THREE.Color(1, 1, 1) }, uRep: { value: 1 }, uNorS: { value: 0 }, uR: { value: 0.6 }, uM: { value: 0 }, uAlfa: { value: 1 }, uBri: { value: 1 }, uTipo: { value: tipo }, uGan: { value: modo === 'interior' ? new THREE.Vector2(1.7, 1.05) : new THREE.Vector2(1, 2.1) }, uFrio: { value: modo === 'interior' ? 0.42 : 0 }, uNoite, uLivre: o.uLivre ?? { value: 0 },
      uLD: { value: o.vert ? preto : L(o.dia) }, uLN: { value: o.vert ? preto : L(o.noite) }, uSol: { value: o.vert ? preto : L(o.sol) }, uOcc: { value: rtOcc.texture }, uE: { value: new THREE.Vector3(e(o.dia), e(o.noite), e(o.sol)) } } });
  }
  veste(o: { map?: string; nor?: string; rou?: string; rep?: number; cor?: THREE.ColorRepresentation; r?: number; m?: number; ns?: number; bri?: number }) {
    const u = this.uniforms; if (o.map !== undefined) u.uMap.value = tex(o.map, { srgb: true, rep: 1 }); if (o.nor !== undefined) u.uNor.value = tex(o.nor, { rep: 1 }); if (o.rou !== undefined) u.uRou.value = o.rou ? tex(o.rou, { rep: 1 }) : branco;
    if (o.rep) u.uRep.value = 1 / o.rep; if (o.cor !== undefined) u.uCor.value.set(o.cor); if (o.r !== undefined) u.uR.value = o.r; if (o.m !== undefined) u.uM.value = o.m; if (o.ns !== undefined) u.uNorS.value = o.ns; if (o.bri !== undefined) u.uBri.value = o.bri;
  }
}
export const matVidro = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uNoite }, fragmentShader: VIDRO, vertexShader: 'varying vec3 vN, vW; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }' });

/** vista da janela: ceu, nevoa e uma linha de predios bem suave */
export const matCeu = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uNoite }, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 v; uniform float uNoite; float h(float n){ return fract(sin(n*91.7)*4371.3); }
    float predios(float a, float n, float alt, float s){ float c=floor(a*n), f=fract(a*n); return step(.04,f)*step(f,.96)*(alt*(.35+.65*h(c+s))); }
    void main(){ vec3 d=normalize(v); float a=atan(d.x,-d.z)/6.2832+.5, y=d.y;
      vec3 dia=mix(vec3(.90,.94,.97), vec3(.42,.63,.86), smoothstep(-.02,.75,y)), noi=mix(vec3(.16,.17,.24), vec3(.012,.022,.05), smoothstep(-.05,.5,y)); vec3 c=mix(dia,noi,uNoite);
      for(int i=0;i<3;i++){ float k=float(i), n=74.-k*17.; float t=predios(a,n,.075+k*.022,k*37.)-.035-k*.03; float m=1.-smoothstep(t-.0015,t+.0015,y);
        vec3 b=mix(mix(vec3(.80,.85,.89),vec3(.63,.68,.72),k*.5), mix(vec3(.10,.11,.16),vec3(.035,.045,.07),k*.5), uNoite);
        vec2 q=vec2(a*n*7., y*230.); float l=step(.72,h(floor(q.x)*3.1+floor(q.y)*17.3+k))*step(.25,fract(q.x))*step(fract(q.x),.75)*step(.3,fract(q.y))*step(fract(q.y),.8); b+=uNoite*l*vec3(.75,.55,.30)*.8 - (1.-uNoite)*l*.035; c=mix(c,b,m); }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
