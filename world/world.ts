import * as THREE from 'three';
import { Momo } from './momo';
import { BUBBLE, BLUR, COPY, DUST, FISH, FLOW, FLY, FULL, GRASS, LEAF, LENS, PROP, RAYS, SCREEN, SHAFT, SKY, STONE, WATER, WAVE } from './shaders';

export type Place = 'villa' | 'deep' | 'pier';
export interface Item { key: string; src: string; w: number; h: number }
export interface Hit { stop?: number; item?: string; film?: string; momo?: true }
interface Mesh { n: number; i: number; lo: number[]; hi: number[]; tl: number[]; th: number[] }
interface Info extends Mesh { groups: { name: string; start: number; count: number; tex?: string; color?: number[]; rough: number }[]; screens: { k: 'tv' | 'linen' | 'app'; clip: string; cell?: number[]; w?: number; h?: number; m: number[] }[]; sun: number[]; mats: Record<string, [string, number, number, number, number]>; leaves: { n: number; lo: number[]; hi: number[] }; grass: { n: number; lo: number[]; hi: number[] } }
interface Set { root: THREE.Group; screens: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[]; sun: THREE.Vector3; hits: THREE.Mesh[] }

const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const L = (h: string, k = 1) => new THREE.Color(h).multiplyScalar(k), V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Light and air of each place. Sun colours match the ones the walls were baked with. */
const AIR = {
  villa: { chunks: 5, sunC: L('#ffd3a0', 6.5), fog: L('#f6d6bd', 1.05), up: L('#c4d2ea', 0.95), lo: L('#d9a27c', 0.5), deep: L('#1f6f74', 0.42), sky: 'day', skyR: 0.023, skyK: 1.5, mist: 0.0034, under: 0, wind: 1, exp: 0.98, rays: 0.55, wet: L('#2c8f96'), grass: ['#4d5a22', '#a9a24a', '#e0b860'] },
  deep: { chunks: 1, sunC: L('#dff6ff', 4.2), fog: L('#23919f', 0.5), up: L('#8fdbe2', 0.85), lo: L('#3f7f7a', 0.4), deep: L('#0d4650'), sky: '', skyR: 0, skyK: 0.4, mist: 0.03, under: 1, wind: 0.75, exp: 1.3, rays: 0.5, wet: L('#2c8f96'), grass: ['#1c4a35', '#5f9a4e', '#e58a3c'] },
  pier: { chunks: 1, sunC: L('#ffb072', 7.5), fog: L('#ff9f78', 0.9), up: L('#b9a3cf', 0.7), lo: L('#c9785c', 0.45), deep: L('#3a4668', 0.5), sky: 'dusk', skyR: 0.666, skyK: 1.3, mist: 0.004, under: 0, wind: 0.8, exp: 0.95, rays: 0.7, wet: L('#d97a56', 0.7), grass: ['#4d5a22', '#a9a24a', '#e0b860'] },
};
/** Where you stand at each stop: position, what you look at */
export const STOPS: [number[], number[]][] = [[[0, 1.9, 7], [0.6, 2.6, -20]], [[0.4, 1.75, -23.6], [-8, 2.0, -30.4]], [[0.2, 1.8, -43.1], [9, 2.1, -43.2]], [[0.1, 1.8, -57.6], [-10, 2.0, -57.7]], [[-2.4, 1.9, -67.8], [9, 2.7, -71.4]], [[0, 2, -74], [0, 3.7, -92]]];
const HITS: [number, number[], number[]][] = [[1, [-7.6, 2.2, -29.6], [3.6, 3.4, 5]], [2, [9.2, 1.8, -43.2], [3.4, 3.2, 8]], [3, [-9.7, 1.9, -58], [1.6, 3.2, 5]]];
const RING = 13.4, EYE = 21.6;

/** the next frame, or soon if the tab is hidden */
const rest = () => new Promise<void>((r) => { const t = setTimeout(r, 90); requestAnimationFrame(() => { clearTimeout(t); r(); }); });

export class World {
  R: THREE.WebGLRenderer; cam = new THREE.PerspectiveCamera(42, 1, 0.08, 500); place: Place = 'villa'; mouse = new THREE.Vector2(); hot = ''; hotStop = 0; ready = new globalThis.Set<Place>(); phone: boolean; speed = 0; soft = 0; onNear: (d: number) => void = () => {};
  /** villa: stop number. deep: turns round the tree, in items. */
  goal = 0; p = 0; spin = 0; spinGoal = 0; items: Item[] = [];
  hole = 0; from = new THREE.Vector2(0.5, 0.5); tide = 0; side = 1; /** how far down the services page you are: the world turns slowly behind it */ drift = 0; private drift_ = 0; plunge = 0; arrive = 0; inkNext = '#17161a';
  private sets = {} as Record<Place, Set>; private loading: Partial<Record<Place, Promise<void>>> = {}; scene = new THREE.Scene(); private ink = new THREE.Color('#17161a');
  /** Momo, and ChuChu cut loose from the furniture */ momo: Momo; chu: THREE.Mesh | null = null;
  U = { uSun: { value: V(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uAmbUp: { value: new THREE.Color() }, uAmbLo: { value: new THREE.Color() }, uDeepC: { value: new THREE.Color() }, uEye: { value: V(0, 0, 0) }, uTime: { value: 0 }, uMist: { value: 0 }, uClip: { value: 0 }, uUnder: { value: 0 }, uSky: { value: null as THREE.Texture | null }, uSkyR: { value: 0 }, uSkyK: { value: 1 }, uWind: { value: 1 }, uTouch: { value: V(0, -99, 0) }, tMoss: { value: null as THREE.Texture | null } };
  private skies: Record<string, THREE.Texture> = {}; private rt: Record<'main' | 'mirror' | 'below' | 'b1' | 'b2' | 'w1' | 'w2' | 's1' | 's2' | 'r1' | 'f1' | 'f2' | 'h1' | 'h2', THREE.WebGLRenderTarget>; private quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private lens: THREE.ShaderMaterial; private blur: THREE.ShaderMaterial; private flow: THREE.ShaderMaterial; private rays: THREE.ShaderMaterial; private copy: THREE.ShaderMaterial; private wave: THREE.ShaderMaterial; private fv = new THREE.Vector2(); private fm = new THREE.Vector2(); private water: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private word = document.createElement('canvas'); private wordT: THREE.CanvasTexture; private draw: ((c: CanvasRenderingContext2D) => void) | null = null; private next: ((c: CanvasRenderingContext2D) => void) | null | undefined; private show = 0;
  private time = 0; private last = 0; private raf = 0; private scale = 1; private slow = 0; private sized = ''; private ray = new THREE.Raycaster(); private m = new THREE.Vector2(); private soft_ = 0; private taps: THREE.Vector4[] = []; private origin = new THREE.Vector2(); private acc = 0; private lastTap = new THREE.Vector2(); private eye2 = new THREE.PerspectiveCamera(); private tweens: { t: number; d: number; f: (k: number) => void; done: () => void }[] = [];
  private vids: Record<string, { v: HTMLVideoElement; t: THREE.VideoTexture; stop: number }> = {}; private stoneT: Record<string, Promise<THREE.Texture>> = {}; panels: { key: string; g: THREE.Group; mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; heat: number; a: number; y: number; on: number }[] = []; private fly!: THREE.Mesh<THREE.InstancedBufferGeometry>; private flies: { p: THREE.Vector3; v: THREE.Vector3; r: number }[] = []; private shots: THREE.Texture[] = []; private shotAt = 0; private blank: THREE.DataTexture; private frameG = new THREE.BoxGeometry(1, 1, 1);

  constructor(public canvas: HTMLCanvasElement, public calm: boolean) {
    this.phone = innerWidth < 820; this.R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); this.R.info.autoReset = false; const t = (w = 4, h = 4, o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, ...o });
    this.rt = { main: t(4, 4, { samples: 4 }), mirror: t(), below: t(), b1: t(), b2: t(), w1: t(), w2: t(), s1: t(), s2: t(), r1: t(), f1: t(160, 90), f2: t(160, 90), h1: t(512, 512, { depthBuffer: false }), h2: t(512, 512, { depthBuffer: false }) };
    this.wordT = new THREE.CanvasTexture(this.word); this.wordT.generateMipmaps = false; this.wordT.minFilter = THREE.LinearFilter; this.blank = new THREE.DataTexture(new Uint8Array([40, 60, 66, 255]), 1, 1); this.blank.needsUpdate = true; this.U.uSky.value = this.U.tMoss.value = this.blank;
    const full = (f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: FULL, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), v2 = () => ({ value: new THREE.Vector2() });
    this.lens = full(LENS, { tIn: { value: this.rt.main.texture }, tBloom: { value: this.rt.b1.texture }, tWide: { value: this.rt.w1.texture }, tSoft: { value: this.rt.s1.texture }, tRays: { value: this.rt.r1.texture }, tFlow: { value: null }, tWord: { value: this.wordT }, uSpeed: { value: 0 }, uTime: this.U.uTime, uShow: { value: 0 }, uSoft: { value: 0 }, uAsp: { value: 1 }, uWordA: { value: 1 }, uTide: { value: 0 }, uSide: { value: 1 }, uHole: { value: 0 }, uRayK: { value: 0 }, uExp: { value: 1 }, uGrain: { value: 0.035 }, uInk: { value: this.ink }, uWet: { value: new THREE.Color() }, uFrom: { value: this.from } });
    this.blur = full(BLUR, { tIn: { value: null }, uD: v2(), uCut: { value: 0 } }); this.flow = full(FLOW, { tOld: { value: null }, uM: { value: this.fm }, uV: { value: this.fv }, uAsp: { value: 1 }, uK: { value: 0.93 } }); this.rays = full(RAYS, { tIn: { value: this.rt.b1.texture }, uAt: v2(), uLen: { value: 0.8 } }); this.copy = full(COPY, { tIn: { value: null } });
    this.taps = [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1)); this.wave = full(WAVE, { tOld: { value: null }, uSlide: v2(), uTap: { value: this.taps }, uDamp: { value: 0.988 } }); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.lens); this.quad.frustumCulled = false;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), new THREE.ShaderMaterial({ vertexShader: SKY.v, fragmentShader: SKY.f, uniforms: this.U, side: THREE.BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = 5; this.scene.add(sky);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShaderMaterial({ vertexShader: WATER.v, fragmentShader: WATER.f, uniforms: { ...this.U, tMirror: { value: this.rt.mirror.texture }, tBelow: { value: this.rt.below.texture }, tWave: { value: null }, uRes: v2(), uWaveO: { value: this.origin }, uWaveS: { value: 24 }, uChop: { value: 1 } } })); this.water.rotation.x = -Math.PI / 2; this.water.frustumCulled = false; this.water.layers.set(2); this.scene.add(this.water);
    this.makeFlies(); this.makeDust(); this.momo = new Momo(this); this.cam.layers.enableAll(); this.R.setClearColor(0x000000, 1); Object.values(this.rt).forEach((r) => this.R.initRenderTarget(r));
  }

  // ---------- loading ----------
  async bin(u: string) { const r = await fetch(u); if (!r.ok) throw new Error(`${u} ${r.status}`); return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
  /** unpacked away from the page, then handed to the graphics card a few at a time, so nothing on screen has to wait */
  private async tex(u: string, wrap: boolean | 'x' = false) {
    const r = await fetch(u); if (!r.ok) throw new Error(`${u} ${r.status}`); const b = await r.blob(), n = (this.lane = (this.lane + 1) % this.lanes.length);
    const job = this.lanes[n].then(async () => { const i = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(i); t.flipY = false; t.anisotropy = Math.min(this.phone ? 4 : 8, this.R.capabilities.getMaxAnisotropy()); if (wrap) t.wrapS = THREE.RepeatWrapping; if (wrap === true) t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; this.R.initTexture(t); i.close(); await rest(); return t; });
    this.lanes[n] = job.catch(() => {}); return job;
  }
  private lane = 0; private lanes: Promise<unknown>[] = [0, 1, 2].map(() => Promise.resolve());
  private stone(f: string) { return (this.stoneT[f] ??= this.tex(`/world/${this.phone ? 's/' : ''}${f}.webp`, true)); }
  geo(d: Mesh, b: ArrayBuffer, extra = false) {
    const g = new THREE.BufferGeometry(), q = new Uint16Array(b, 0, d.n * 3), P = new Float32Array(d.n * 3), T = new Float32Array(d.n * 2); for (let i = 0; i < P.length; i++) P[i] = d.lo[i % 3] + (q[i] / 65535) * (d.hi[i % 3] - d.lo[i % 3]);
    let o = Math.ceil((d.n * 6) / 4) * 4; const t = new Uint16Array(b, o, d.n * 2); for (let i = 0; i < T.length; i++) T[i] = d.tl[i % 2] + (t[i] / 65535) * (d.th[i % 2] - d.tl[i % 2]); o += d.n * 4;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('lm', new THREE.BufferAttribute(T, 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o, d.n * 4), 4, true)); o += d.n * 4; if (extra) { g.setAttribute('lit', new THREE.BufferAttribute(new Uint8Array(b, o, d.n * 4), 4, true)); o += d.n * 4; }
    g.setIndex(new THREE.BufferAttribute(d.n > 65535 ? new Uint32Array(b, o, d.i) : new Uint16Array(b, o, d.i), 1)); return g;
  }
  private mat(s: { v: string; f: string }, u: Record<string, unknown>, o: THREE.ShaderMaterialParameters = {}) { return new THREE.ShaderMaterial({ vertexShader: s.v, fragmentShader: s.f, uniforms: { ...this.U, ...Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])) }, ...o }); }
  load(name: Place, step: (k: number) => void = () => {}) { return (this.loading[name] ??= this.fetchPlace(name, step).catch((e) => { delete this.loading[name]; throw e; })); }
  private async fetchPlace(name: Place, step: (k: number) => void) {
    const air = AIR[name], root = new THREE.Group(), set: Set = { root, screens: [], sun: V(0, 1, 0), hits: [] }; let done = 0, all = air.chunks + 5; const tick = () => step(++done / all), s = this.phone ? 's/' : '';
    const json = <T,>(u: string) => fetch(`/world/${u}.json`).then((r) => r.json() as Promise<T>), d = await json<Info>(name); set.sun.fromArray(d.sun); all += d.groups.filter((g) => g.tex).length;
    const chunk = async (i: number) => {
      const id = `${name}-${i}`, [c, b, tA, tS] = await Promise.all([json<Mesh & { groups: [string, number, number][] }>(id), this.bin(`/world/${id}.mesh`), this.tex(`/world/${s}${id}-a.webp`), this.tex(`/world/${s}${id}-s.webp`)]), g = this.geo(c, b);
      const mats = await Promise.all(c.groups.map(async ([m, start, count], j) => { g.addGroup(start, count, j); const [f, size, r, gg, bb] = d.mats[m], [tC, tN] = await Promise.all([this.stone(f + '_c'), this.stone(f + '_n')]); return this.mat(STONE, { tC, tN, tA, tS, uTint: new THREE.Color().setRGB(r, gg, bb), uSize: size, uGloss: { pave: 0.8, lime: 0.6, deck: 0.5, block: 0.25, metal: 1.2 }[m] ?? 0, uSwap: m === 'post' ? 1 : 0, uMoss: name !== 'deep' ? 0 : m === 'sand' ? 0.7 : 1.4 }, { side: m === 'terra' ? THREE.DoubleSide : THREE.FrontSide }); }));
      const mesh = new THREE.Mesh(g, mats); mesh.layers.set(1); mesh.matrixAutoUpdate = false; root.add(mesh); tick();
    };
    const props = async () => {
      const g = this.geo(d, await this.bin(`/world/${name}-props.mesh`), true); tick(); const mats = await Promise.all(d.groups.map(async (k, j) => { g.addGroup(k.start, k.count, j); const map = k.tex ? await this.tex(`/world/${s}tex-${k.tex}.webp`, true) : this.blank; if (k.tex) tick(); const n = k.name; return this.mat(PROP, { map, uHas: k.tex ? 1 : 0, uCol: new THREE.Color().setRGB(...((k.color ?? [1, 1, 1]) as [number, number, number])), uRough: /ceramic|chu|ink|wht/.test(n) ? 0.35 : /brass|alu/.test(n) ? 0.32 : /pillow|sofa|Tele/.test(n) ? 0.5 : /leaves|fern/.test(n) ? 0.55 : k.rough, uMetal: /brass|alu/.test(n) ? 0.85 : 0, uLeaf: /leaves|fern/.test(n) ? 1 : 0, uGlow: /glass/.test(n) ? 1 : 0, uMoss: name !== 'deep' || /leaves|fern/.test(n) ? 0 : /tree/.test(n) ? 1.25 : 1.1 }, { side: THREE.DoubleSide }); }));
      const mesh = new THREE.Mesh(g, mats); mesh.matrixAutoUpdate = false; root.add(mesh);
      if (name === 'villa') { const h = new THREE.BufferGeometry(), his = (j?: number) => /^(chu|ink|wht|cheek)$/.test(d.groups[j ?? 0].name); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.groups = g.groups.filter((q) => his(q.materialIndex)); g.groups = g.groups.filter((q) => !his(q.materialIndex)); this.chu = new THREE.Mesh(h, mats); this.chu.matrixAutoUpdate = false; this.chu.frustumCulled = false; this.chu.userData = { y: 0, yaw: 0, roll: 0, q: 0 }; root.add(this.chu); }
    };
    const small = async (what: 'leaves' | 'grass', per: number, geo: THREE.InstancedBufferGeometry, mat: THREE.ShaderMaterial, share: number) => {
      const i = d[what]; if (!i.n) return tick(); const b = await this.bin(`/world/${name}-${what}.mesh`), n = Math.floor(i.n * share), q = new Uint16Array(b, 0, n * 3), P = new Float32Array(n * 3), o = Math.ceil((i.n * 6) / 4) * 4, B = new Uint8Array(b, o); for (let j = 0; j < P.length; j++) P[j] = i.lo[j % 3] + (q[j] / 65535) * (i.hi[j % 3] - i.lo[j % 3]);
      const k = per > 2 ? 4 : 2, X = new Uint8Array(n * k), Y = new Uint8Array(n * 2); for (let j = 0; j < n; j++) { for (let c = 0; c < k; c++) X[j * k + c] = B[j * per + c]; Y[j * 2] = B[j * per + 4]; } geo.setAttribute('at', new THREE.InstancedBufferAttribute(P, 3)); geo.setAttribute('bits', new THREE.InstancedBufferAttribute(X, k, true)); if (per > 2) geo.setAttribute('more', new THREE.InstancedBufferAttribute(Y, 2, true)); geo.instanceCount = n;
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.layers.set(what === 'grass' ? 2 : 3); root.add(mesh); tick();
    };
    const lg = new THREE.InstancedBufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, -1.1, 0, 0.52, -0.15, 0.16, 0, 1.2, -0.12, -0.52, -0.15, 0.16, 0, 0, -0.02], 3)); lg.setIndex([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]);
    const gg = new THREE.InstancedBufferGeometry(), gp: number[] = [], gi: number[] = [], blades = this.phone ? 4 : 7; for (let k = 0; k < blades; k++) { const o = gp.length / 3; for (const [x, y] of [[-1, 0], [1, 0], [-0.9, 0.4], [0.9, 0.4], [-0.6, 0.75], [0.6, 0.75], [0, 1]]) gp.push(x, y, k); gi.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4, o + 3, o + 5, o + 4, o + 4, o + 5, o + 6); } gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setIndex(gi);
    await Promise.all([...Array(air.chunks).keys()].map(chunk).concat(props(), small('leaves', 6, lg, this.mat(LEAF, {}, { side: THREE.DoubleSide }), this.phone ? 0.5 : 1).then(() => {}), small('grass', 2, gg, this.mat(GRASS, { uRoot: L(air.grass[0]), uTip: L(air.grass[1]), uTip2: L(air.grass[2]) }, { side: THREE.DoubleSide }), this.phone ? 0.55 : 1).then(() => {}), air.sky ? this.tex(`/world/${s}sky-${air.sky}.webp`, 'x').then((t) => { this.skies[air.sky] = t; tick(); }) : Promise.resolve()));
    if (name === 'deep') { this.U.tMoss.value = await this.stone('moss'); await this.makeFish(root); }
    // screens
    const C = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1), Ci = C.clone().invert(); const linen = d.screens.some((q) => q.k === 'linen') ? await this.stone('beige_wall_001_c') : this.blank; if (name === 'villa') this.shots = await Promise.all(['home', 'lecture', 'library', 'quiz'].map((q) => this.tex(`/world/shot-${q}.webp`)));
    d.screens.forEach((q) => { const w = q.w ?? 0.409, h = q.h ?? 0.307, kind = { tv: 0, linen: 1, app: 2 }[q.k], M = new THREE.Matrix4().set(...(q.m as Parameters<THREE.Matrix4['set']>)); const cell = q.cell ?? [0, 0, 1, 1], mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, kind === 2 ? 1 : 16, kind === 2 ? 1 : 24), this.mat(SCREEN, { map: this.blank, map2: this.blank, tW: linen, uKind: kind, uHot: 0, uDim: 0, uOn: 0, uMix: 0, uPix: q.clip === 'dead-frequency' && set.screens.length % 4 === 1 ? 1 : 0, uCell: new THREE.Vector4(...(cell as [number, number, number, number])), uCrop: new THREE.Vector2(1, 1), uSize: new THREE.Vector2(w, h), uAt: new THREE.Vector2(0.5, 0.5) }, { side: THREE.DoubleSide })); mesh.matrixAutoUpdate = false; mesh.matrix.copy(C).multiply(M).multiply(Ci); if (q.k === 'tv') mesh.matrix.multiply(new THREE.Matrix4().makeTranslation(-0.0575, 0.2585, 0.2465)); mesh.userData = { k: q.k, clip: q.clip, aspect: q.k === 'tv' ? (w * cell[3]) / (h * cell[2]) || 1 : w / h, wall: cell[2] < 1 }; root.add(mesh); set.screens.push(mesh); if (q.k === 'linen') { mesh.userData.film = `film-${q.clip}`; set.hits.push(mesh); } });
    if (name === 'villa') { HITS.forEach(([stop, c, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...(z as [number, number, number]))); b.position.fromArray(c); b.visible = false; b.userData.stop = stop; root.add(b); set.hits.push(b); }); this.clips(set); }
    this.makeShafts(name, root); root.visible = false; this.scene.add(root); root.updateMatrixWorld(true); this.sets[name] = set;
    if (!this.momo.ready) await this.momo.load().catch((e) => console.warn('Momo stays in the logo:', e));
    // the programs are built in the background, then each part is drawn once, one per frame
    const { R, rt } = this; root.visible = true; R.setRenderTarget(rt.main); const built = [R.compileAsync(this.scene, this.cam)]; root.visible = false;
    if (!this.ready.size) for (const m of [this.flow, this.wave, this.blur, this.rays, this.copy, this.lens]) { this.quad.material = m; R.setRenderTarget(m === this.lens ? null : rt.b1); built.push(R.compileAsync(this.quad, this.flat)); } R.setRenderTarget(null); await Promise.all(built);
    for (const part of root.children) {
      const seen = root.children.map((c) => c.visible), was = Object.values(this.sets).map((v) => v.root.visible), cull: THREE.Object3D[] = []; Object.values(this.sets).forEach((v) => (v.root.visible = v === set)); root.children.forEach((c) => (c.visible &&= c === part)); part.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; cull.push(o); } });
      R.setRenderTarget(rt.b2); R.render(this.scene, this.cam); R.setRenderTarget(null); cull.forEach((o) => (o.frustumCulled = true)); root.children.forEach((c, i) => (c.visible = seen[i])); Object.values(this.sets).forEach((v, i) => (v.root.visible = was[i])); await rest();
    }
    this.ready.add(name); step(1);
  }
  private clips(set: Set) { const stop: Record<string, number> = { 'dead-frequency': 2, 'no-rush': 3, hermann: 4, dot: 4, scroll: 4 }; for (const clip in stop) { const v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'none'; v.src = `/loop/${clip}.mp4`; const t = new THREE.VideoTexture(v); t.colorSpace = THREE.NoColorSpace; this.vids[clip] = { v, t, stop: stop[clip] }; v.addEventListener('loadeddata', () => set.screens.filter((s) => s.userData.clip === clip).forEach((s) => { const u = s.material.uniforms, a = v.videoWidth / v.videoHeight, b = s.userData.wall ? (0.409 * 4) / (0.307 * 3) : s.userData.k === 'tv' ? 0.409 / 0.307 : s.userData.aspect; (u.uCrop.value as THREE.Vector2).set(a > b ? b / a : 1, a > b ? 1 : a / b); u.map.value = t; s.userData.live = 1; })); } }
  private makeShafts(name: Place, root: THREE.Group) { const spec = name === 'deep' ? Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = 5 + rnd(i) * 17; return [Math.cos(a) * r, 8, Math.sin(a) * r, 7 + rnd(i + 5) * 5, 22, 0.05]; }) : name === 'villa' ? [[0, 5, -86, 10, 12, 0.02]] : []; spec.forEach(([x, y, z, w, h, k], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.mat(SHAFT, { uSeed: i * 1.37 + 0.4, uK: k }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.z = name === 'deep' ? 0.18 : 0.42; m.userData.turn = true; m.layers.set(2); m.renderOrder = 9; root.add(m); }); }
  private makeDust() { const n = this.phone ? 260 : 700, g = new THREE.BufferGeometry(), a = new Float32Array(n * 4).map((_, i) => rnd(i)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(a, 4)); const p = new THREE.Points(g, this.mat(DUST, { uPx: 900 }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); p.frustumCulled = false; p.layers.set(2); p.renderOrder = 10; this.scene.add(p); }
  private makeFlies() { const n = this.phone ? 26 : 54, g = new THREE.InstancedBufferGeometry(), e = 0.0001; g.setAttribute('position', new THREE.Float32BufferAttribute([e, -1, 0, 1, -1, 0, 1, 1, 0, e, 1, 0, -e, -1, 0, -1, -1, 0, -1, 1, 0, -e, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.instanceCount = n; for (let i = 0; i < n; i++) this.flies.push({ p: V(rnd(i) * 10 - 5, 2, -5), v: V(0, 0, 0), r: rnd(i + 9) }); this.fly = new THREE.Mesh(g, this.mat(FLY, {}, { side: THREE.DoubleSide })); this.fly.frustumCulled = false; this.scene.add(this.fly); }

  // ---------- life in the water ----------
  private schools: { mesh: THREE.Mesh<THREE.InstancedBufferGeometry>; fish: { p: THREE.Vector3; d: THREE.Vector3; v: THREE.Vector3; ph: number; r: number; size: number; job: number; i: number; of: number }[] }[] = []; private fresh = true; private base = 0; private since = 0; private scare = 0; private bub!: THREE.Points; private bubs = new Float32Array(96 * 4).fill(2); private bubAt = 0; private bubNext = 0; private handWas = V(0, 0, 0); private stirred = 0;
  private async makeFish(root: THREE.Group) {
    const shapes = (await fetch('/world/fish.json').then((r) => r.json())) as { top: number[]; bot: number[]; ft: number[]; fb: number[]; wide: number }[], half = this.phone ? 0.5 : 1;
    // job 0 keeps you company, 1 travels in a school, 2 potters about on its own
    const crowd = [[[30, 0, 0.34], [12, 2, 0.36]], [[4, 0, 0.42], [8, 2, 0.5]], [[26, 1, 0.33], [22, 3, 0.3]]];
    await Promise.all(shapes.map(async (s, k) => {
      const map = await this.tex(`/world/${this.phone ? 's/' : ''}fish-${k}.webp`), P: number[] = [], T: number[] = [], F: number[] = [], I: number[] = [], add = (x: number, y: number, z: number, f: number, u = x, v = y) => { P.push(x, y, z); T.push(u, v * 2 + 0.5); F.push(f); return F.length - 1; }, R = 27, Q = 14;
      const wide = (i: number) => ((s.top[i] - s.bot[i]) / 2) * s.wide * (1 - (i / 32) * 0.45);
      for (let i = 0; i < R; i++) for (let j = 0; j <= Q; j++) { const a = (j / Q) * Math.PI * 2, h = ((s.top[i] - s.bot[i]) / 2) * 0.975; add(i / 32, (s.top[i] + s.bot[i]) / 2 + Math.cos(a) * h, Math.sin(a) * wide(i), 0); if (i && j) { const o = F.length - 1; I.push(o, o - 1, o - Q - 1, o - 1, o - Q - 2, o - Q - 1); } }
      for (let i = 1; i < 33; i++) { const o = add(i / 32, s.fb[i], 0, 1); add(i / 32, s.ft[i], 0, 1); if (i > 1) I.push(o, o + 1, o - 2, o + 1, o - 1, o - 2); }
      for (const z of [-1, 1]) { const w = wide(8), y = (s.top[8] + s.bot[8]) / 2 - 0.03, o = add(0.24, y - 0.055, z * w, 2, 0, -0.25); add(0.24, y + 0.055, z * w, 2, 0, -0.125); add(0.38, y - 0.085, z * (w + 0.05), 2, 0.19, -0.25); add(0.38, y + 0.035, z * (w + 0.05), 2, 0.19, -0.125); I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setAttribute('fin', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; F.forEach((f, i) => { if (f) N.setXYZ(i, 0, 0.35, 0.94); });
      const fish = crowd[k].flatMap(([n, job, size]) => Array.from({ length: Math.round(n * half) }, (_, i) => ({ p: V(0, 3, 0), d: V(1, 0, 0), v: V(0, 0, 0), ph: rnd(i) * 9, r: rnd(i * 3 + k * 50 + job), size: size * (0.8 + rnd(i + 7) * 0.45), job, i, of: Math.round(n * half) }))); g.instanceCount = fish.length;
      for (const q of ['a', 'b']) g.setAttribute(q, new THREE.InstancedBufferAttribute(new Float32Array(fish.length * 4), 4).setUsage(THREE.DynamicDrawUsage)); const mesh = new THREE.Mesh(g, this.mat(FISH, { map }, { side: THREE.DoubleSide, alphaToCoverage: true })); mesh.frustumCulled = false; root.add(mesh); this.schools.push({ mesh, fish });
    }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(96 * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(this.bubs, 4).setUsage(THREE.DynamicDrawUsage)); this.bub = new THREE.Points(g, this.mat(BUBBLE, { uPx: 900 }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.bub.frustumCulled = false; this.bub.renderOrder = 11; root.add(this.bub);
  }
  /** a tap under water: the fish dart off and bubbles burst */
  startle() { this.scare = 1; this.bubNext -= 16; }
  private swim(dt: number, t: number, hot?: { mesh: THREE.Mesh }) {
    const to = this.tv, hand = this.hand, fast = Math.min(6, hand.distanceTo(this.handWas) / Math.max(dt, 0.004)); this.handWas.copy(hand); this.stirred += (fast - this.stirred) * (1 - Math.exp(-dt * 6)); this.scare *= Math.exp(-dt * 1.6);
    const orbit = (a: number, r: number, y: number) => to.set(Math.sin(a) * r, y, Math.cos(a) * r), here = Math.atan2(this.cam.position.x, this.cam.position.z);
    if (this.fresh) { this.base = here; this.since = t; }
    for (const { mesh, fish } of this.schools) {
      const A = mesh.geometry.attributes.a as THREE.InstancedBufferAttribute, B = mesh.geometry.attributes.b as THREE.InstancedBufferAttribute;
      fish.forEach((f, n) => {
        const { i, r } = f; let pull = 1.7, top = 1.5;
        if (f.job === 0 && hot) { const [w, h] = hot.mesh.userData.size as number[], W = w + 0.55, H = h + 0.55, L = (((i / f.of) * 2 * (W + H) + t * 0.42) % (2 * (W + H))), z = 0.3 + r * 0.25; if (L < W) to.set(L - W / 2, H / 2, z); else if (L < W + H) to.set(W / 2, H / 2 - (L - W), z); else if (L < 2 * W + H) to.set(W / 2 - (L - W - H), -H / 2, z); else to.set(-W / 2, (L - 2 * W - H) - H / 2, z); to.x += Math.sin(t + i) * 0.08; to.y += Math.cos(t * 1.3 + i * 2) * 0.08; to.applyMatrix4(hot.mesh.matrixWorld); pull = 3.2; top = 2.6; }
        else if (f.job === 0) { const a = -t * (0.42 + r * 0.22) + i * 2.4, o = 0.55 + r * 1.25 + this.scare * 2.4; to.set(Math.cos(a) * o, Math.sin(a * 0.7 + i) * 0.55 * o, Math.sin(a) * o * 0.8).add(hand); pull = 2.6; top = 2.4 + this.scare * 4; }
        else if (f.job === 2) { const a = here + Math.sin(t * 0.05 * (0.6 + r) + i * 2.4) * 1.1; orbit(a, 8.5 + r * 7, 1.2 + rnd(i + 4) * 4 + Math.sin(t * 0.3 + i) * 0.5); }
        else { const g = f.job === 1 ? 1 : -1, a = g * (t - this.since) * 0.085 - g * 0.75 + this.base + (rnd(i + 2) - 0.5) * 0.3; orbit(a, (g > 0 ? 9.4 : 16.6) + (rnd(i + 5) - 0.5) * 1.9, (g > 0 ? 6.7 : 4.4) + (rnd(i + 8) - 0.5) * 1.7 + Math.sin(t * 0.4 + a * 5) * 0.5); top = 2; }
        const d = to.sub(f.p); if (this.fresh) { f.p.add(d); f.v.set(0, 0, 0); d.set(0, 0, 0); } const l = Math.max(0.001, d.length()); f.v.addScaledVector(d, (Math.min(l, 1.6) / l) * pull * dt * 1.5).multiplyScalar(Math.exp(-dt * 1.25)); f.v.y *= Math.exp(-dt * 0.8); const s = f.v.length(); if (s > top) f.v.multiplyScalar(top / s); f.p.addScaledVector(f.v, dt); f.p.y = Math.max(0.5, f.p.y);
        if (s > 0.02) { d.copy(f.v).multiplyScalar(1 / s); d.y *= 0.65; f.d.lerp(d, 1 - Math.exp(-dt * 4.5)).normalize(); } f.ph += dt * (4.5 + Math.min(s, 3) * 7); A.setXYZW(n, f.p.x, f.p.y, f.p.z, f.size); B.setXYZW(n, f.d.x, f.d.y, f.d.z, f.ph);
      }); A.needsUpdate = B.needsUpdate = true;
    }
    this.fresh = false; const b = this.bubs; this.bubNext -= dt * (0.8 + Math.min(this.stirred, 4) * 9); while (this.bubNext < 0) { this.bubNext++; const k = this.bubAt * 4; this.bubAt = (this.bubAt + 1) % 96; b[k] = hand.x + (Math.random() - 0.5) * 0.3; b[k + 1] = hand.y + (Math.random() - 0.5) * 0.3; b[k + 2] = hand.z + (Math.random() - 0.5) * 0.3; b[k + 3] = 0; }
    for (let k = 0; k < 96; k++) { const o = k * 4; if (b[o + 3] > 1) continue; b[o + 3] += dt * (0.3 + rnd(k) * 0.2); b[o + 1] += dt * (0.55 + rnd(k + 3) * 0.7); b[o] += Math.sin(t * 5 + k) * dt * 0.16; b[o + 2] += Math.cos(t * 4.3 + k * 2) * dt * 0.16; } this.bub.geometry.attributes.a.needsUpdate = true; ((this.bub.material as THREE.ShaderMaterial).uniforms.uPx.value as number) = this.R.domElement.height * 1.2;
  }

  // ---------- the ring of works ----------
  /** hang pictures round the flame tree; the ones already there glide to new places */
  hang(items: Item[]) {
    const root = this.sets.deep.root, keep = new globalThis.Set(items.map((i) => i.key)); this.items = items; this.spin = this.spinGoal = this.spin % 1;
    this.panels = this.panels.filter((p) => { if (keep.has(p.key)) return true; root.remove(p.g); p.mesh.geometry.dispose(); return false; });
    items.forEach((it) => {
      if (this.panels.some((p) => p.key === it.key)) return; const a = clamp(it.w / it.h, 0.5, 2), area = 5.4, h = Math.sqrt(area / a), w = h * a, g = new THREE.Group(), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 18, 14), this.mat(SCREEN, { map: this.blank, map2: this.blank, tW: this.blank, uKind: 3, uHot: 0, uDim: 0, uOn: 0, uMix: 0, uPix: 0, uCell: new THREE.Vector4(0, 0, 1, 1), uCrop: new THREE.Vector2(a / (it.w / it.h) < 1 ? a / (it.w / it.h) : 1, 1), uSize: new THREE.Vector2(w, h), uAt: new THREE.Vector2(0.5, 0.5) }));
      const fg = this.frameG.clone(); fg.setAttribute('lm', fg.attributes.uv); fg.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(24 * 4).fill(0.9), 4)); const frame = new THREE.Mesh(fg, this.mat(PROP, { map: this.blank, uHas: 0, uCol: L('#c98a4e'), uRough: 0.3, uMetal: 0.8, uLeaf: 0, uGlow: 0, uMoss: 0.95 })); frame.scale.set(w + 0.13, h + 0.13, 0.09); frame.position.z = -0.052; mesh.userData.key = it.key; mesh.userData.size = [w, h]; g.add(mesh, frame); root.add(g); this.panels.push({ key: it.key, g, mesh, heat: 0, a: 99, y: 3, on: 0 });
      this.tex(it.src).then((t) => { mesh.material.uniforms.map.value = t; mesh.userData.live = 1; }).catch(() => {});
    });
    this.panels.sort((a, b) => items.findIndex((i) => i.key === a.key) - items.findIndex((i) => i.key === b.key));
  }
  /** radians between neighbours */
  private gap() { return Math.min(0.42, (Math.PI * 2) / Math.max(1, this.items.length)); }
  private ringed() { return this.items.length * 0.42 >= Math.PI * 2; }

  // ---------- words ----------
  setWord(f: ((c: CanvasRenderingContext2D) => void) | null, ink = '#17161a') { this.next = f; this.inkNext = ink; }
  redraw() { if (this.draw && this.next === undefined) this.paint(); }
  private paint() { const s = Math.min(devicePixelRatio, 1.6), w = Math.round(this.canvas.clientWidth * s), h = Math.round(this.canvas.clientHeight * s), c = this.word.getContext('2d', { willReadFrequently: true })!; if (this.word.width !== w || this.word.height !== h) { this.word.width = w; this.word.height = h; this.wordT.dispose(); } c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.setTransform(s, 0, 0, s, 0, 0); c.fillStyle = '#fff'; this.draw?.(c); this.wordT.needsUpdate = true; }

  // ---------- pointer ----------
  pick(nx: number, ny: number): Hit {
    const set = this.sets[this.place]; if (!set) return {}; this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.cam); this.ray.layers.enableAll(); if (this.momo.hit(this.ray.ray)) return { momo: true };
    if (this.place === 'deep') { const h = this.ray.intersectObjects(this.panels.map((p) => p.mesh), false)[0]; if (!h) return {}; if (h.uv) ((h.object as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material.uniforms.uAt.value as THREE.Vector2).copy(h.uv); return { item: h.object.userData.key }; }
    if (this.place !== 'villa') return {}; const near = Math.round(this.p), h = this.ray.intersectObjects(set.hits.filter((o) => (o.userData.film ? near === 4 : o.userData.stop === near)), false)[0]; return h ? { stop: h.object.userData.stop ?? 4, film: h.object.userData.film } : {};
  }
  /** the picture's place on the page */
  rect(key: string) { const p = this.panels.find((q) => q.key === key); if (!p) return null; const [w, h] = p.mesh.userData.size, W = this.canvas.clientWidth, H = this.canvas.clientHeight, X: number[] = [], Y: number[] = []; p.g.updateMatrixWorld(true); for (const a of [-w / 2, w / 2]) for (const b of [-h / 2, h / 2]) { const v = V(a, b, 0).applyMatrix4(p.mesh.matrixWorld).project(this.cam); X.push(((v.x + 1) / 2) * W); Y.push(((1 - v.y) / 2) * H); } const x = Math.min(...X), y = Math.min(...Y); return { x, y, w: Math.max(...X) - x, h: Math.max(...Y) - y }; }
  /** a finger in the water. Returns true when it really touched some. */
  stir(nx: number, ny: number, tap = false) { if (this.place === 'deep') return false; this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.cam); const { origin: o, direction: d } = this.ray.ray; if (d.y > -0.01) return false; const t = -o.y / d.y, x = o.x + d.x * t, z = o.z + d.z * t; if (this.place === 'villa' && Math.abs(x) > 3.3) return false; if (t > 26 || (!tap && Math.hypot(x - this.lastTap.x, z - this.lastTap.y) < 0.16)) return false; this.lastTap.set(x, z); this.drop(x, z, tap ? 0.7 : 0.11, tap ? 9000 : 22000); return true; }
  drop(x: number, z: number, k: number, sharp = 14000) { const u = this.taps.find((q) => !q.z); u?.set((x - this.origin.x) / 24 + 0.5, (z - this.origin.y) / 24 + 0.5, k, sharp); }

  // ---------- journeys ----------
  tween(d: number, f: (k: number) => void) { return new Promise<void>((done) => { if (this.calm) { f(1); return done(); } this.tweens.push({ t: 0, d, f, done }); }); }
  /** let the water swallow the view, change the world, let it go again */
  async travel(to: Place, mid: () => void) {
    const up = this.place === 'deep', dive = to === 'deep'; this.side = up ? -1 : 1; this.momo.leave(); const go = this.tween(1.5, (k) => { this.plunge = k * k * (up ? -1 : 1); this.tide = smooth(clamp((k - 0.28) / 0.72)); }); await Promise.all([go, this.load(to)]); this.enter(to); mid();
    this.side = dive ? -1 : 1; this.arrive = 1; this.plunge = 0; await this.tween(2.5, (k) => { this.tide = 1 - smooth(k * 1.25); this.arrive = (1 - k) ** 3; });
  }
  enter(to: Place) {
    this.place = to; this.fresh = true; this.fly.visible = to !== 'deep'; const a = AIR[to], U = this.U; Object.entries(this.sets).forEach(([k, v]) => (v.root.visible = k === to)); U.uSun.value.copy(this.sets[to].sun); U.uSunC.value.copy(a.sunC); U.uFog.value.copy(a.fog); U.uAmbUp.value.copy(a.up); U.uAmbLo.value.copy(a.lo); U.uDeepC.value.copy(a.deep); U.uMist.value = a.mist; U.uUnder.value = a.under; U.uSky.value = a.sky ? this.skies[a.sky] : this.blank; U.uSkyR.value = a.skyR; U.uSkyK.value = a.skyK; U.uWind.value = this.calm ? 0 : a.wind; this.lens.uniforms.uExp.value = a.exp; (this.lens.uniforms.uWet.value as THREE.Color).copy(a.wet); this.water.visible = to !== 'deep'; this.water.material.uniforms.uChop.value = to === 'pier' ? 1.5 : 1; this.look(0.01, true); this.origin.set(this.cam.position.x, this.cam.position.z); [this.rt.h1, this.rt.h2].forEach((t) => { this.R.setRenderTarget(t); this.R.setClearColor(0, 1); this.R.clear(); }); this.R.setRenderTarget(null); this.flies.forEach((f, i) => f.p.copy(this.cam.position).add(this.cam.getWorldDirection(V(0, 0, 0)).multiplyScalar(5 + rnd(i) * 9)).add(V((rnd(i + 1) - 0.5) * 12, rnd(i + 2) * 3 - 1, (rnd(i + 3) - 0.5) * 12))); this.momo.enter();
  }

  // ---------- running ----------
  start() { cancelAnimationFrame(this.raf); this.last = performance.now(); const loop = (n: number) => { this.raf = requestAnimationFrame(loop); const ms = n - this.last; if (this.phone && ms < 14) return; this.guard(ms); this.last = n; this.frame(Math.min(0.05, ms / 1000)); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); Object.values(this.vids).forEach((q) => q.v.pause()); }
  destroy() { this.stop(); Object.values(this.rt).forEach((t) => t.dispose()); this.R.dispose(); }
  /** a slow graphics card gets fewer pixels, not fewer frames */
  private guard(ms: number) { this.slow = ms > 23 && ms < 200 ? this.slow + 1 : Math.max(0, this.slow - 0.4); if (this.slow > 40 && this.scale > 0.45) { this.scale *= 0.82; this.slow = 0; this.resize(); } }
  resize() { const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, d = Math.min(devicePixelRatio, this.phone ? 1.6 : 1.5) * this.scale; this.sized = `${w}x${h}`; this.R.setPixelRatio(d); this.R.setSize(w, h, false); const W = Math.max(16, Math.round(w * d)), H = Math.max(16, Math.round(h * d)), { rt } = this; rt.main.setSize(W, H); rt.mirror.setSize(W >> 1, H >> 1); rt.below.setSize(W >> 1, H >> 1); [rt.b1, rt.b2, rt.s1, rt.s2, rt.r1].forEach((t) => t.setSize(W >> 2, H >> 2)); [rt.w1, rt.w2].forEach((t) => t.setSize(W >> 4, H >> 4)); (this.water.material.uniforms.uRes.value as THREE.Vector2).set(W, H); this.cam.aspect = w / h; this.lens.uniforms.uAsp.value = this.flow.uniforms.uAsp.value = w / h; if (this.draw) this.paint(); }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.R.setRenderTarget(to); this.R.render(this.quad, this.flat); }

  private look(dt: number, now = false) {
    const { cam } = this, t = this.time, ease = (k: number) => (now || this.calm ? 1 : 1 - Math.exp(-dt * k)), tall = cam.aspect < 0.9, T = Math.PI / 180; let pos = V(0, 2, 0), yaw = 0, pitch = 0, fov = 42; const was = this.place === 'deep' ? this.spin : this.p;
    const aim = (a: number[], b: number[]) => { const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return [Math.atan2(d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]; };
    if (this.place === 'villa') {
      this.p += (this.goal - this.p) * ease(2.9); const p = clamp(this.p, 0, STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(p)), f = p - i, [a, la] = STOPS[i], [b, lb] = STOPS[i + 1], [ya, pa] = aim(a, la), [yb, pb] = aim(b, lb), k = smooth(f); pos.set(mix(a[0], b[0], k), mix(a[1], b[1], k) + Math.sin(k * Math.PI) * 0.35, mix(a[2], b[2], mix(f, k, 0.5))); yaw = mix(ya, yb, smooth((f - 0.08) / 0.84)); pitch = mix(pa, pb, k) - Math.sin(k * Math.PI) * 0.04;
      if (tall) { const s = Math.round(p); if (s > 0 && s < 5) pos.addScaledVector(V(Math.sin(yaw), 0, -Math.cos(yaw)), -1.6 * Math.max(0, 1 - Math.abs(p - s) * 2)); }
    } else if (this.place === 'deep') {
      this.spin += (this.spinGoal - this.spin) * ease(3.4); const a = this.spin * this.gap(), few = !this.ringed(), R = tall ? EYE + 1.2 : EYE - (few ? 0.8 : 0); pos.set(Math.sin(a) * R, 2.5, Math.cos(a) * R); yaw = -a; pitch = few ? 0.0 : 0.075; fov = 44;
    } else { pos.set(0.2, 2.1, 5.2); [yaw, pitch] = aim([0.2, 2.1, 5.2], tall ? [-1.2, 2.2, -10] : [1.6, 1.9, -10]); fov = 44; }
    this.speed = mix(this.speed, clamp((((this.place === 'deep' ? this.spin : this.p) - was) / Math.max(dt, 0.004)) * 0.9, -1, 1), now ? 1 : 1 - Math.exp(-dt * 7)); this.m.lerp(this.mouse, 1 - Math.exp(-dt * 2.6));
    this.drift_ += (this.drift - this.drift_) * ease(2.2); yaw += this.drift_ * 0.85; const q = this.plunge, r = this.arrive; pos.y += this.place === 'deep' ? r * 5.5 - q * 5 : -q * (pos.y - 0.12) + r * -1.2; pitch += this.place === 'deep' ? r * 0.55 - q * 0.6 : -q * 0.5 + r * 0.1; const fwd = q * 1.6 - r * 1.8; pos.x += Math.sin(yaw) * fwd; pos.z -= Math.cos(yaw) * fwd;
    if (this.hole < 1) { const k = (1 - this.hole) ** 2; pos.z += k * 6; pos.y += k * 1.2; }
    cam.rotation.order = 'YXZ'; cam.rotation.set(pitch + this.m.y * 0.028, -yaw - this.m.x * 0.05, Math.sin(t * 0.21) * 0.003 - this.m.x * 0.005 - this.speed * 0.018); const sway = this.m.x * 0.26 + Math.sin(t * 0.33) * 0.03; cam.position.set(pos.x + Math.cos(yaw) * sway, pos.y + this.m.y * 0.1 + Math.sin(t * 0.47) * 0.03, pos.z + Math.sin(yaw) * sway);
    cam.fov = tall ? 66 : cam.aspect < 1.35 ? 54 : fov; const stand = this.place === 'villa' ? clamp(this.p) * clamp(5 - this.p) : 0; const A = cam.aspect * 1000; if (tall) cam.setViewOffset(A, 1000, 0, 110, A, 1000); else if (stand > 0.001) cam.setViewOffset(A, 1000, -0.15 * A * stand, 0, A, 1000); else cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.U.uEye.value.copy(cam.position);
  }

  frame(dt: number) {
    const { U, cam, rt, R, scene } = this; R.info.reset(); if (`${this.canvas.clientWidth}x${this.canvas.clientHeight}` !== this.sized) this.resize(); this.time += dt * (this.calm ? 0.15 : 1); const t = this.time, ease = (k: number) => 1 - Math.exp(-dt * k); U.uTime.value = t;
    for (const w of [...this.tweens]) { w.t += dt; w.f(clamp(w.t / w.d)); if (w.t >= w.d) { this.tweens.splice(this.tweens.indexOf(w), 1); w.done(); } }
    const mx = (this.mouse.x + 1) / 2, my = (this.mouse.y + 1) / 2; this.fv.set(clamp((mx - this.fm.x) * 9, -1, 1), clamp((my - this.fm.y) * 9, -1, 1)); this.fm.lerp(new THREE.Vector2(mx, my), ease(14)); this.flow.uniforms.tOld.value = rt.f1.texture; this.flow.uniforms.uK.value = Math.exp(-dt * 2.6); this.pass(this.flow, rt.f2); [rt.f1, rt.f2] = [rt.f2, rt.f1];
    const lit = !!this.sets[this.place] && (this.hole > 0 || this.warm);
    if (lit) {
      this.look(dt); this.live(dt, t); const wet = this.place !== 'deep';
      if (wet) {
        this.ripple(dt); const v = this.eye2; this.water.material.uniforms.tWave.value = rt.h1.texture;
        v.layers.disableAll(); v.layers.enable(0); v.layers.enable(1); if (!this.phone) v.layers.enable(3); v.matrixAutoUpdate = v.matrixWorldAutoUpdate = false; v.matrixWorld.makeScale(1, -1, 1).multiply(cam.matrixWorld).scale(this.flip); v.matrixWorldInverse.copy(v.matrixWorld).invert(); v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrix.elements[8] *= -1; v.projectionMatrixInverse.copy(v.projectionMatrix).invert(); U.uClip.value = 1; R.setRenderTarget(rt.mirror); R.render(scene, v); U.uClip.value = 0;
        if (this.place === 'villa') { cam.layers.set(1); R.setClearColor(U.uDeepC.value, 1); R.setRenderTarget(rt.below); R.render(scene, cam); cam.layers.enableAll(); } else { R.setClearColor(U.uDeepC.value, 1); R.setRenderTarget(rt.below); R.clear(); }
      }
      R.setRenderTarget(rt.main); R.render(scene, cam);
      const B = this.blur.uniforms, D = B.uD.value as THREE.Vector2, twice = (from: THREE.Texture, x: THREE.WebGLRenderTarget, z: THREE.WebGLRenderTarget, r: number, cut: number) => { B.tIn.value = from; B.uCut.value = cut; D.set(r / x.width, 0); this.pass(this.blur, z); B.tIn.value = z.texture; B.uCut.value = 0; D.set(0, r / x.height); this.pass(this.blur, x); };
      twice(rt.main.texture, rt.s1, rt.s2, 0.9 + this.soft_ * 1.5, 0); if (this.soft_ > 0.05 || this.tide > 0.02) twice(rt.s1.texture, rt.s1, rt.s2, 2.4, 0); twice(rt.main.texture, rt.b1, rt.b2, 1.1, this.place === 'deep' ? 0.9 : 1.5); twice(rt.b1.texture, rt.w1, rt.w2, 1.3, 0);
      // god rays run from wherever the sun stands on the screen
      const s = U.uSun.value.clone().multiplyScalar(50).add(cam.position).project(cam), ahead = U.uSun.value.dot(cam.getWorldDirection(V(0, 0, 0))), deep = this.place === 'deep', at = this.rays.uniforms.uAt.value as THREE.Vector2; if (deep) at.set(0.5 - this.m.x * 0.1, 1.35); else at.set((s.x + 1) / 2, (s.y + 1) / 2); const k = deep ? 1 : clamp(ahead * 1.6 - 0.2); if (k > 0.01) this.pass(this.rays, rt.r1); this.lens.uniforms.uRayK.value = k * AIR[this.place].rays;
    }
    if (this.next !== undefined) { this.show -= dt * 2.6; if (this.show <= 0 || !this.draw) { this.show = 0; this.draw = this.next; this.next = undefined; this.ink.set(this.inkNext); this.paint(); } } else if (this.draw && this.hole > 0.4 && this.tide < 0.5) this.show = Math.min(1, this.show + dt * (this.calm ? 9 : 0.62)); this.soft_ += (this.soft - this.soft_) * ease(4);
    const u = this.lens.uniforms; u.tFlow.value = rt.f1.texture; u.uSpeed.value = this.speed; u.uShow.value = 1 - (1 - this.show) ** 1.6; u.uSoft.value = this.soft_; u.uTide.value = this.tide; u.uSide.value = this.side; u.uHole.value = this.hole; this.pass(this.lens, null);
  }
  private warm = false;
  /** behind the loading screen: draw the real picture until it runs evenly, so nothing is left to do when the door shows */
  async settle() { this.warm = true; this.momo.rehearse(true); this.start(); let even = 0, l = performance.now(); for (let n = 0; n < 90 && even < 10; n++) { await rest(); const t = performance.now(); even = t - l < 34 ? even + 1 : 0; l = t; } this.warm = false; this.momo.rehearse(false); }
  private ripple(dt: number) { this.acc = Math.min(this.acc + dt, 0.05); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; const e = 24 / 512, c = this.cam, d = c.getWorldDirection(V(0, 0, 0)), nx = Math.round((c.position.x + d.x * 7) / e) * e, nz = Math.round((c.position.z + d.z * 7) / e) * e, sl = this.wave.uniforms.uSlide.value as THREE.Vector2; sl.set((nx - this.origin.x) / 24, (nz - this.origin.y) / 24); this.taps.forEach((q) => { q.x -= sl.x; q.y -= sl.y; }); this.origin.set(nx, nz); if (Math.random() < 0.05) this.drop(nx + (Math.random() - 0.5) * 9, nz + (Math.random() - 0.5) * 12, 0.05, 30000); this.wave.uniforms.tOld.value = this.rt.h1.texture; this.pass(this.wave, this.rt.h2); [this.rt.h1, this.rt.h2] = [this.rt.h2, this.rt.h1]; this.taps.forEach((q) => (q.z = 0)); } }
  private hand = V(0, 0, 0); private tv = V(0, 0, 0); private quads = 0; private flip = V(-1, 1, 1);
  private live(dt: number, t: number) {
    const { cam, U } = this, set = this.sets[this.place], ease = (k: number) => 1 - Math.exp(-dt * k), deep = this.place === 'deep'; set.root.children.forEach((o) => { if (o.userData.turn) o.rotation.y = Math.atan2(cam.position.x - o.position.x, cam.position.z - o.position.z); });
    // where the mouse is in the world: a few steps ahead of you
    const far = deep ? 5.4 : 6; this.tv.set(this.mouse.x, this.mouse.y, 0.5).unproject(cam).sub(cam.position).normalize(); let reach = far; if (this.tv.y < -0.02) reach = Math.min(far + 3, (cam.position.y - (deep ? 0 : 0.6)) / -this.tv.y); this.hand.lerp(this.tv.multiplyScalar(reach).add(cam.position), ease(9)); U.uTouch.value.copy(this.hand);
    // butterflies: some keep to the mouse, the rest wander
    let near = 9; const dir = cam.getWorldDirection(V(0, 0, 0)); if (deep) { this.swim(dt, t, this.panels.find((p) => p.key === this.hot)); near = this.stirred > 1.2 ? 0.6 : 9; } else {
    const A = this.fly.geometry.attributes.a as THREE.InstancedBufferAttribute, B = this.fly.geometry.attributes.b as THREE.InstancedBufferAttribute, size = 0.8, busy = 0.34;
    this.flies.forEach((f, i) => { const r = f.r, a = t * (0.5 + r) + i * 2.4, to = this.tv; let pull = 2.2; if (i / this.flies.length < busy) { const o = 0.35 + rnd(i + 20) * 1.5; to.set(Math.cos(a) * o, Math.sin(a * 1.3) * o * 0.6 + 0.2, Math.sin(a) * o).add(this.hand); pull = 3.4; } else { to.copy(cam.position).addScaledVector(dir, 5 + rnd(i) * 9); to.x += Math.sin(a * 0.5) * 4 + (rnd(i + 3) - 0.5) * 9; to.y += Math.sin(a * 0.8) * 0.9 + 0.3; to.z += Math.cos(a * 0.43) * 4 + (rnd(i + 5) - 0.5) * 9; }
      const d = to.sub(f.p), l = Math.max(0.001, d.length()); f.v.addScaledVector(d, (Math.min(l, 2.2) / l) * pull * dt * 2).addScaledVector(V(Math.sin(t * 5 + i), Math.sin(t * 7 + i * 3) * 1.6, Math.cos(t * 6 + i * 2)), dt * 1.5); f.v.multiplyScalar(Math.exp(-dt * 2.4)); f.p.addScaledVector(f.v, dt * 1.6); f.p.y = Math.max(0.35, f.p.y); if (f.p.distanceToSquared(cam.position) > 700) f.p.copy(cam.position).addScaledVector(dir, 12); near = Math.min(near, f.p.distanceTo(cam.position));
      A.setXYZW(i, f.p.x, f.p.y, f.p.z, (0.06 + r * 0.055) * size); B.setXYZW(i, f.v.x, f.v.y * 0.5 + 0.12, f.v.z, r); }); A.needsUpdate = B.needsUpdate = true; }
    this.quads += dt; if (this.quads > 0.4) { this.quads = 0; this.onNear(near); }
    if (this.place === 'villa') {
      for (const c in this.vids) { const q = this.vids[c], on = Math.abs(this.p - q.stop) < 1.05 && this.hole > 0.3; if (on && q.v.paused) q.v.play().catch(() => {}); else if (!on && !q.v.paused) q.v.pause(); }
      const k = (t / 4.2) % this.shots.length, i = Math.floor(k); this.shotAt = clamp((k - i - 0.72) / 0.28); set.screens.forEach((s) => { const u = s.material.uniforms, d = s.userData; if (d.k === 'app') { u.map.value = this.shots[i]; u.map2.value = this.shots[(i + 1) % this.shots.length]; u.uMix.value = this.shotAt; u.uOn.value = 1; } else u.uOn.value += ((d.live ? 1 : 0) - u.uOn.value) * ease(3); const hotS = d.film ? this.hot === d.film : false; u.uHot.value += ((hotS ? 1 : 0) - u.uHot.value) * ease(6); });
    }
    if (deep) {
      const g = this.gap(), ring = this.ringed(), N = this.items.length, two = ring, any = !!this.hot;
      this.panels.forEach((p, i) => { let k = i; if (ring) k += Math.round((this.spin - i) / N) * N; const a = k * g, y = two ? (i % 2 ? 5.25 : 2.5) : 2.95; if (p.a === 99) { p.a = a; p.y = y - 2; } p.a += (a - p.a) * ease(3); if (Math.abs(a - p.a) > 3) p.a = a; p.y += (y - p.y) * ease(2.4); p.heat += ((this.hot === p.key ? 1 : 0) - p.heat) * ease(6); const r = RING + p.heat * 0.9 + (two && i % 2 ? -0.7 : 0), b = Math.sin(t * 0.6 + i * 1.7) * 0.09; p.g.position.set(Math.sin(p.a) * r, p.y + b, Math.cos(p.a) * r); p.g.rotation.set(-p.heat * this.m.y * 0.12 + (two && i % 2 ? 0.1 : -0.03), p.a + Math.sin(t * 0.4 + i) * 0.03 + p.heat * this.m.x * 0.1, Math.sin(t * 0.5 + i * 2.2) * 0.012); const u = p.mesh.material.uniforms; u.uHot.value = p.heat; u.uDim.value += ((any && this.hot !== p.key ? 1 : 0) - u.uDim.value) * ease(4); p.on += ((p.mesh.userData.live ? 1 : 0) - p.on) * ease(2.6); u.uOn.value = p.on; p.g.visible = Math.cos(p.a - this.spin * g) > 0.1; });
    }
    this.momo.frame(dt, t);
  }
}
