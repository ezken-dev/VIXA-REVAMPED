import * as THREE from 'three';
import { CRUMB, FUR, MOMO, ORB, SPOT } from './shaders';
import type { World } from './world';

type P3 = [number, number, number];
/** eyes: 0 open, 1 smiling, 2 shut, 3 stars. mouth: 0 smile, 1 open, 2 round, 3 sad. Arms: a pose, or a place to point at. */
type Arm = keyof typeof ARM | THREE.Vector3;
interface Pose { face?: P3 | null; r?: Arm; l?: Arm; eyes?: number; mouth?: number; y?: number; lean?: number; roll?: number; shake?: number; kick?: number }
/** lit: sunshine that reaches here. occ: daylight. sit: feet forward. tall: the place on a phone, and how much bigger. act: what Momo does there, t seconds after sitting down */
interface Spot { at: P3; tall?: [P3, number]; lit: number; occ: number; lamp?: [P3, P3]; sit?: 1; ground?: 0; act: (t: number, m: Momo) => Pose }
interface Leg { from: THREE.Vector3; to: THREE.Vector3; t: number; d: number; h: number; s0: number; turn: number; end: () => void }
export type Mood = '' | 'email' | 'write' | 'sending' | 'sent' | 'error';

const SIZE = 0.54, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), ARM = { down: V(0.55, -0.8, 0.2), wave: V(0.62, 0.78, 0.15), cheer: V(0.42, 0.9, 0.15), eyes: V(-0.52, 0.42, 0.95), chin: V(-0.8, 0.1, 0.9), clap: V(-0.75, 0.1, 1), wheel: V(-0.15, 0.1, 1), high: V(0.95, 0.6, 0.25), out: V(1, 0.1, 0.1) };
const CHU = V(-7.2, 0.95, -27.75), wrap = (t: number, n: number) => t - Math.floor(t / n) * n, bounce = (t: number, f = 2.6) => Math.abs(Math.sin(t * f * Math.PI / 2)), between = (t: number, a: number, b: number) => t > a && t < b;

/** Every place has its own little scene. null means: look at the visitor. */
const SPOTS: Record<string, Spot> = {
  // on the edge of the pool, feet in the water
  0: { at: [3.42, 0.36, 0.4], tall: [[2.3, -0.3, -9.5], 1.9], lit: 0.75, occ: 0.95, sit: 1, act: (t, m) => { const c = wrap(t, 11); if (m.every(0.9)) m.w.drop(m.pos.x - 0.45 + Math.random() * 0.1, m.pos.z + Math.random() * 0.2, 0.16, 16000); return c < 5 ? { face: [-1, 0, 2.4], kick: 1, r: 'down', l: 'down', lean: 0.1 } : c < 7.6 ? { face: null, kick: 1, r: 'wave', eyes: 1, mouth: 1 } : { face: [-3, 0, -3], kick: 1, eyes: 1, roll: Math.sin(t * 2.4) * 0.07 }; } },
  // PROOF: dancing with ChuChu
  1: { at: [-6.12, 0.96, -28.75], lit: 0.8, occ: 0.95, act: (t, m) => { const c = wrap(t, 13), chu: P3 = [-5.7, 0, -26.4]; // half to ChuChu, half to you
      if (m.w.hotStop === 1) return { face: null, r: V(-8, 2.6, -31.4), eyes: 1, mouth: 1, y: bounce(t) * 0.05 };
    if (c < 2.2) { m.chu = 'greet'; return { face: chu, r: 'wave', l: 'down', eyes: 1, mouth: 1 }; } if (c < 3.5) { const k = clamp((c - 2.2) / 1.1), y = Math.sin(k * Math.PI) * 0.42; m.chu = 'five'; m.chuK = k; if (between(c, 2.68, 2.8)) m.once('five', () => { m.burst(m.pos.clone().lerp(CHU, 0.45).setY(2.0), 14); m.sound('five'); }); return { face: chu, r: 'high', l: 'high', eyes: 1, mouth: 1, y }; }
    m.done.delete('five'); m.chu = 'dance'; return { face: null, r: Math.sin(t * 4.2) > 0 ? 'cheer' : 'out', l: Math.sin(t * 4.2) > 0 ? 'out' : 'cheer', eyes: c > 9 ? 0 : 1, mouth: c > 9 ? 0 : 1, y: bounce(t) * 0.1, roll: Math.sin(t * 4.08) * 0.16 }; } },
  // Dead Frequency: points at the game, then would rather not look
  2: { at: [6.5, 0.36, -44.15], lit: 0, occ: 0.3, lamp: [[7.5, 1.3, -43.0], [1.5, 2.1, 2.3]], act: (t, m) => { const c = wrap(t, 10), tv = V(7.6, 2.0, -41.0); if (m.w.hotStop === 2 || c < 3.4) return { face: c < 1.2 ? [7.6, 0, -42.6] : null, r: tv, l: c < 1.2 ? 'down' : 'chin', mouth: 2, shake: 0.35 }; if (c < 6.4) return { face: null, r: 'eyes', l: 'eyes', mouth: 3, shake: 1, lean: 0.12 }; if (c < 7.8) return { face: [7.6, 0, -42.6], r: 'eyes', l: 'down', mouth: 2, shake: 0.4 }; return { face: null, r: 'down', l: 'down', mouth: 0, eyes: c < 8.4 ? 2 : 0 }; } },
  // No Rush: in the front seat, steering
  3: { at: [-7.32, 0.86, -59.4], tall: [[-7.32, 0.86, -56.75], 1], lit: 0.08, occ: 0.5, sit: 1, lamp: [[-9.3, 1.9, -58], [2.6, 1.5, 1.7]], act: (t, m) => { const c = wrap(t, 11), s = Math.sin(t * 1.5); if (m.w.hotStop === 3 || between(c, 6.5, 9)) return { face: null, l: V(-9.3, 2.2, -58), r: 'down', eyes: 1, mouth: 1, y: 0.34 }; return { face: [-9.6, 0, -58.4], r: 'wheel', l: 'wheel', roll: s * 0.22, eyes: 0, mouth: Math.abs(s) > 0.8 ? 1 : 0 }; } },
  // the films: up on the back of the sofa, and pointing at the one you look at
  4: { at: [5.35, 1.16, -68.9], lit: 0.45, occ: 0.8, sit: 1, act: (t, m) => { const i = ['film-hermann', 'film-dot', 'film-scroll'].indexOf(m.w.hot), c = wrap(t, 12); if (i >= 0) return { face: null, [i ? 'l' : 'r']: V(8.6, 3, -67.9 - i * 3.4), eyes: 1, mouth: 1, y: bounce(t) * 0.05 }; if (c < 5) return { face: [8.6, 0, -71.3], kick: 1, r: 'down', l: 'down' }; if (c < 7.5) return { face: null, r: 'clap', l: 'clap', eyes: 1, mouth: 1, y: bounce(t, 3.4) * 0.06, shake: 0 }; return { face: null, l: V(8.6, 3, -71.3), r: 'down', kick: 1, mouth: 0 }; } },
  // the gate: ready to jump
  5: { at: [3.55, 0.41, -82.6], tall: [[1.3, -0.3, -90], 1.9], lit: 1, occ: 1, act: (t, m) => { const c = wrap(t, 7); return c < 3 ? { face: null, l: V(0.2, 0.1, -80.5), r: 'down', mouth: 1, eyes: 0 } : c < 5 ? { face: [0, 0, -81], r: 'cheer', l: 'cheer', eyes: 1, mouth: 1, y: bounce(t, 3) * 0.13 } : { face: null, r: 'wave', eyes: 1, mouth: 0 }; } },
  deep: { at: [0, 0, 0], lit: 0.7, occ: 1, ground: 0, act: (t, m) => { const hot = m.hotPanel(), s = Math.sin(t * 2.2); return hot ? { face: null, r: hot, l: 'down', eyes: 1, mouth: 1 } : { face: null, r: s > 0 ? 'out' : 'cheer', l: s > 0 ? 'out' : 'cheer', kick: 1, mouth: 0, eyes: wrap(t, 9) < 3 ? 1 : 0 }; } },
  // the pier: company while you write
  pier: { at: [0.35, 0.44, -0.6], lit: 0.9, occ: 1, act: (t, m) => { const card: P3 | null = m.mood ? [2.4, 0, 4.4] : null; switch (m.mood) { case 'email': return { face: card, r: 'eyes', l: 'eyes', mouth: 0, roll: Math.sin(t * 2) * 0.05 }; case 'write': return { face: card, r: 'chin', l: 'down', mouth: 0 }; case 'sending': return { face: card, r: 'cheer', l: 'cheer', mouth: 2, y: bounce(t, 4) * 0.1 }; case 'sent': return { face: null, r: 'cheer', l: 'cheer', eyes: 3, mouth: 1, y: bounce(t, 3) * 0.3 }; case 'error': return { face: null, r: 'down', l: 'down', mouth: 3, lean: 0.12 }; } const c = wrap(t, 12); return c < 2.4 ? { face: null, r: 'wave', eyes: 1, mouth: 1 } : c < 7 ? { face: [-1.5, 0, -12], r: 'down', l: 'down', roll: Math.sin(t * 1.4) * 0.06 } : { face: null, r: 'down', l: 'down', eyes: c < 9 ? 1 : 0 }; } },
};
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), PIV = [V(), V(0.5, 0.5, 0.1), V(-0.5, 0.5, 0.1), V(0.03, 1.24, 0), V(-0.03, 1.24, 0), V(0.25, 0.1, 0.1), V(-0.25, 0.1, 0.1)];

/** Momo lives in the logo. Let out, Momo jumps into the world, goes where you go, and does something in every place. */
export class Momo {
  out = false; ready = false; mood: Mood = ''; pos = V(); done = new Set<string>(); chu: '' | 'greet' | 'five' | 'dance' = ''; chuK = 0; /** a word above Momo's head, and until when */ word = ''; private wordT = 0;
  sound: (n: 'pop' | 'land' | 'splash' | 'five' | 'giggle' | 'home') => void = () => {}; onOut: (v: boolean) => void = () => {};
  private g = new THREE.Group(); private parts = Array.from({ length: 7 }, () => new THREE.Matrix4()); private U: Record<string, THREE.IUniform>; private spot!: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private orb!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private crumbs!: THREE.Points; private crumb = Array.from({ length: 60 }, () => ({ p: V(), v: V(), l: 0 })); private crumbAt = 0;
  private legs: Leg[] = []; private wait = 0; private key = ''; private since = 0; private t = 0; private dt = 0; private yaw = 0; private turn = 0; private lean = 0; private roll = 0; private lift = 0; private size = 1; private big = 1; private bigNow = 1; private squash = 0; private squashV = 0; private armR = ARM.down.clone(); private armL = V(-0.55, -0.8, 0.2); private foot = 0; private leaf = 0; private leafV = 0; private blink = 3; private talk = 0; private trick = 0; private trickN = 0; private idle = 0; private vel = V(); private lastMouse = new THREE.Vector2(); private look = new THREE.Vector2(); private q = new THREE.Quaternion(); private a = V(); private clock = 0;

  constructor(public w: World) {
    this.U = { ...w.U, uPart: { value: this.parts }, uFace: { value: new THREE.Vector4(0, 0, 0, 0) }, uLook: { value: this.look }, uLamp: { value: V() }, uLampAt: { value: V() }, uLit: { value: 1 }, uOcc: { value: 1 }, uBlow: { value: V() } };
    this.g.visible = false; w.scene.add(this.g);
  }
  private mat(s: { v: string; f: string }, o: THREE.ShaderMaterialParameters = {}, u: Record<string, THREE.IUniform> = {}) { return new THREE.ShaderMaterial({ vertexShader: s.v, fragmentShader: s.f, uniforms: { ...this.U, ...u }, ...o }); }
  async load() {
    const { w } = this, d = await fetch('/world/momo.json').then((r) => r.json()), g = w.geo(d, await w.bin('/world/momo.mesh'), true), all = g.index!, body = new THREE.Mesh(g, this.mat(MOMO, { side: THREE.DoubleSide })); g.setDrawRange(0, d.skin); body.frustumCulled = false;
    const n = w.phone ? 9 : 15, f = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'lm', 'lit']) f.setAttribute(k, g.attributes[k]); f.setIndex(new THREE.BufferAttribute((all.array as Uint16Array).slice(d.skin), 1)); f.setAttribute('shell', new THREE.InstancedBufferAttribute(new Float32Array(n).map((_, i) => (i + 1) / n), 1)); f.instanceCount = n;
    const fur = new THREE.Mesh(f, this.mat(FUR, { alphaToCoverage: true })); fur.frustumCulled = false; fur.layers.set(2); this.g.add(body, fur);
    this.orb = new THREE.Mesh(new THREE.SphereGeometry(1.12, 40, 28), this.mat(ORB, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }, { uA: { value: 0 } })); this.orb.position.y = 0.82; this.orb.renderOrder = 12; this.orb.layers.set(2); this.g.add(this.orb);
    this.spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat(SPOT, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { uA: { value: 0 } })); this.spot.rotation.x = -Math.PI / 2; this.spot.renderOrder = 6; this.spot.layers.set(2); this.spot.visible = false; w.scene.add(this.spot);
    const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.BufferAttribute(new Float32Array(180), 3)); c.setAttribute('a', new THREE.BufferAttribute(new Float32Array(240), 4).setUsage(THREE.DynamicDrawUsage)); c.setAttribute('s', new THREE.BufferAttribute(new Float32Array(60).map(() => Math.random()), 1)); this.crumbs = new THREE.Points(c, this.mat(CRUMB, {}, { uPx: { value: 900 } })); this.crumbs.frustumCulled = false; this.crumbs.layers.set(2); this.crumbs.visible = false; w.scene.add(this.crumbs); this.ready = true;
  }
  /** stand in front of the camera while the curtain is still closed, so the graphics card knows Momo before the first jump */
  rehearse(on: boolean) { if (!this.ready || this.out) return; const c = this.w.cam; this.g.visible = this.spot.visible = this.crumbs.visible = on; if (on) { this.g.position.copy(c.position).addScaledVector(c.getWorldDirection(V()), 4); this.g.scale.setScalar(SIZE); this.spot.position.copy(this.g.position); } }

  // ---------- out of the logo and back ----------
  private where() { return this.w.place === 'villa' ? String(clamp(Math.round(this.w.p), 0, 5)) : this.w.place; }
  /** the logo's place in the world, close to the camera, and how big Momo is there */
  private logo(nx: number, ny: number) { const p = V(nx, ny, 0.5).unproject(this.w.cam).sub(this.w.cam.position).normalize().multiplyScalar(2.6).add(this.w.cam.position); return p; }
  pop(nx: number, ny: number) {
    if (!this.ready || this.out) return; this.out = true; this.onOut(true); this.idle = this.t; this.key = this.where(); this.g.visible = this.crumbs.visible = true; this.done.clear(); const p = this.logo(nx, ny); this.pos.copy(p); this.size = 0.12; this.sound('pop'); this.say('Hi!', 2.6); this.burst(p, 8, 0.25);
    this.vel.set(0, 0, 0); if (this.w.calm) { this.arrive(); return; } this.legs = this.key === 'deep' ? [] : [{ from: p.clone(), to: this.seat(), t: 0, d: 1.35, h: 1.1, s0: 0.12, turn: Math.PI * 2, end: () => this.arrive() }]; if (this.key === 'deep') this.since = this.t;
  }
  home(nx: number, ny: number) { if (!this.out || this.wait < 0) return; const p = this.logo(nx, ny), end = () => { this.out = false; this.g.visible = this.spot.visible = false; this.legs = []; this.wait = 0; this.word = ''; this.onOut(false); this.sound('home'); }; if (this.w.calm) return end(); this.wait = -1; this.legs = [{ from: this.pos.clone(), to: p, t: 0, d: 0.9, h: 0.5, s0: 1, turn: Math.PI * 2, end }]; this.sound('pop'); }
  /** a tap on Momo */
  poke() { this.idle = this.t; this.trick = this.t; this.trickN = (this.trickN + 1) % 3; this.sound('giggle'); this.say(['Hehe!', 'Wheee!', 'Again!'][this.trickN], 1.7); this.burst(this.pos.clone().add(V(0, 0.7, 0)), 9); }
  say(t: string, s: number) { this.word = t; this.wordT = this.t + s; this.talk = this.t + 0.5; }
  /** where the word goes on the page */
  tag() { if (!this.out || this.t > this.wordT) return null; const v = this.pos.clone().add(V(0, 1.78 * SIZE * this.size * this.bigNow + this.lift, 0)).project(this.w.cam); return v.z < 1 ? { x: (v.x + 1) / 2, y: (1 - v.y) / 2, t: this.word } : null; }
  hit(ray: THREE.Ray) { return this.out && this.g.visible && ray.distanceSqToPoint(this.a.copy(this.pos).add(V(0, 0.72 * SIZE * this.bigNow + this.lift, 0))) < (0.9 * SIZE * this.bigNow) ** 2; }

  // ---------- getting about ----------
  private seat() { const s = SPOTS[this.key], tall = this.w.cam.aspect < 0.8 ? s.tall : undefined; this.big = tall?.[1] ?? 1; return V(...(tall?.[0] ?? s.at)); }
  private arrive() { this.legs = []; this.wait = 0; this.pos.copy(this.seat()); this.size = 1; this.since = this.t; this.done.clear(); if (this.key === 'deep') return; this.squashV = -7; this.burst(this.pos, 8); this.sound('land'); }
  /** hop there, over stone and skipping across the water like a flat stone */
  private hopTo() {
    const a = this.pos.clone(), b = this.seat(); if (this.w.calm) return this.arrive(); const n = clamp(Math.ceil(a.distanceTo(b) / 3.1), 1, 6), floor = (x: number) => (Math.abs(x) < 3.3 ? 0.02 : 0.38); this.legs = []; let from = a;
    for (let i = 1; i <= n; i++) { const to = i === n ? b : a.clone().lerp(b, i / n); if (i < n) to.y = floor(to.x); const wet = i < n && to.y < 0.1; this.legs.push({ from, to, t: 0, d: i === n ? 0.5 : 0.36, h: i === n ? 0.75 : 0.95, s0: 1, turn: i === n && n > 1 ? Math.PI * 2 : 0, end: i === n ? () => this.arrive() : () => { this.squashV = -5; if (wet) { this.w.drop(to.x, to.z, 0.55, 9000); this.sound('splash'); } } }); from = to; }
  }
  /** you leave through the water: so does Momo */
  leave() { if (!this.out || this.w.calm || this.w.place === 'deep') return; const d = this.w.cam.getWorldDirection(V()), to = this.w.cam.position.clone().addScaledVector(d, 4.5).setY(-1.2); if (this.w.place === 'villa') to.x = clamp(to.x, -2, 2); this.wait = -1; this.legs = [{ from: this.pos.clone(), to, t: 0, d: 0.85, h: 1.5, s0: 1, turn: Math.PI * 2, end: () => { this.w.drop(to.x, to.z, 1, 5000); this.sound('splash'); this.g.visible = this.spot.visible = false; this.legs = []; } }]; }
  /** and turns up on the other side a moment after you */
  enter() {
    if (!this.out) return; this.key = this.where(); this.legs = []; this.wait = 0; this.vel.set(0, 0, 0); this.chu = ''; if (this.w.calm) { this.g.visible = true; return this.arrive(); }
    if (this.key === 'deep') { this.pos.copy(this.w.cam.position).add(V(1.5, 4.5, -6)); this.size = this.big = 1; this.g.visible = true; this.since = this.t; return; } const b = this.seat(), a = b.clone(); if (this.key === 'pier') a.set(-4.2, -0.9, b.z - 1.5); else a.set(clamp(b.x, -2.2, 2.2), -0.9, b.z + 0.8); this.g.visible = false; this.wait = 1.2;
    this.legs = [{ from: a, to: b, t: 0, d: 1, h: 1.7, s0: 1, turn: Math.PI * 2, end: () => this.arrive() }];
  }
  hotPanel() { const { w } = this, p = w.place === 'deep' && w.hot ? w.panels.find((q) => q.key === w.hot) : undefined; return p ? p.g.position : null; }
  every(s: number) { if (this.t < this.clock) return false; this.clock = this.t + s * (0.8 + Math.random() * 0.4); return true; }
  once(k: string, f: () => void) { if (!this.done.has(k)) { this.done.add(k); f(); } }
  burst(p: THREE.Vector3, n: number, k = 1) { if (this.w.calm) return; for (let i = 0; i < n; i++) { const c = this.crumb[(this.crumbAt = (this.crumbAt + 1) % 60)], a = Math.random() * 6.28; c.p.copy(p); c.v.set(Math.cos(a) * (0.6 + Math.random()) * k, (1.2 + Math.random() * 1.6) * k, Math.sin(a) * (0.6 + Math.random()) * k); c.l = 1 + Math.random() * 0.5; } }

  // ---------- every frame ----------
  frame(dt: number, t: number) {
    this.t = t; this.dt = dt; const { w, pos, parts, U } = this, { cam } = w, ease = (k: number) => 1 - Math.exp(-dt * k); if (w.mouse.distanceToSquared(this.lastMouse) > 1e-5 || Math.abs(w.speed) > 0.05) { this.lastMouse.copy(w.mouse); if (this.asleep()) this.squashV = 6; this.idle = t; }
    if (this.ready) { const A = this.crumbs.geometry.attributes.a as THREE.BufferAttribute; this.crumb.forEach((c, i) => { if (c.l > 0) { c.l -= dt; const wet = w.place === 'deep'; c.v.multiplyScalar(Math.exp(-dt * 2.2)); c.v.y -= dt * (wet ? 0.3 : 2.6); c.p.addScaledVector(c.v, dt); } A.setXYZW(i, c.p.x, c.p.y, c.p.z, Math.max(0, c.l)); }); A.needsUpdate = true; (this.crumbs.material as THREE.ShaderMaterial).uniforms.uPx.value = w.R.domElement.height * 1.25; }
    this.friend(t, dt); if (!this.out || !this.ready) return;
    const now = this.where(); if (now !== this.key && this.wait === 0 && w.place === (now === 'deep' || now === 'pier' ? now : 'villa')) { this.key = now; this.chu = ''; this.hopTo(); }
    const S = SPOTS[this.key], here = !this.legs.length; let P: Pose = { eyes: 1, mouth: 1, r: 'cheer', l: 'cheer' }, spin = 0, face: THREE.Vector3 | null = null;
    if (this.wait > 0) { this.wait = Math.max(0.0001, this.wait - dt); if (this.wait <= 0.0001) { this.wait = 0; this.g.visible = true; const a = this.legs[0]?.from; if (a) { w.drop(a.x, a.z, 1, 5000); this.sound('splash'); } } else return; }
    if (this.wait < 0 && !this.legs.length) return; // under water, on the way with you
    const leg = this.legs[0]; if (leg) { leg.t += dt; const k = clamp(leg.t / leg.d); pos.lerpVectors(leg.from, leg.to, k); pos.y += leg.h * 4 * k * (1 - k); this.size = leg.s0 < 1 ? 0.12 + 0.88 * k ** 1.4 : this.wait < 0 && leg.d === 0.9 ? 1 - 0.88 * k ** 1.6 : 1; spin = leg.turn * (k * k * (3 - 2 * k)); face = V().subVectors(leg.to, leg.from); this.squash += (0.1 * (1 - k * 1.4) - this.squash) * ease(14); if (k >= 1) { this.legs.shift(); leg.end(); } if (!this.g.visible) return; }
    else if (S.ground === 0) { // swimming beside you, or over to the picture you look at
      const hot = w.panels.find((p) => p.key === w.hot), to = V(); if (hot) { const [pw, ph] = hot.mesh.userData.size as number[]; to.set(-pw / 2 - 0.45, -ph / 2 - 0.1, 1.1).applyMatrix4(hot.g.matrixWorld); } else { const tall = cam.aspect < 0.9; to.set(tall ? 0.5 : 1.35, (tall ? -0.2 : -1.45) + Math.sin(t * 0.9) * 0.13, tall ? -6.5 : -6.2).applyMatrix4(cam.matrixWorld); }
      const d = to.sub(pos), l = d.length(); this.vel.addScaledVector(d, dt * 5).multiplyScalar(Math.exp(-dt * 3)); if (l > 9) this.vel.addScaledVector(d, dt * 6); pos.addScaledVector(this.vel, dt); this.size += (1 - this.size) * ease(4); P = S.act(t - this.since, this); P.roll = clamp(-this.a.copy(this.vel).applyQuaternion(this.q.copy(cam.quaternion).invert()).x * 0.18, -0.5, 0.5) + Math.sin(t * 1.3) * 0.06;
    } else P = S.act(t - this.since, this);
    if (here) { const a = t - this.trick; if (this.trick && a < 1.1) { const k = a / 1.1; spin = this.trickN === 1 ? k * k * (3 - 2 * k) * Math.PI * 2 : 0; P = { face: null, r: 'cheer', l: 'cheer', eyes: this.trickN === 2 ? 3 : 1, mouth: 1, y: Math.sin(k * Math.PI) * (this.trickN ? 0.5 : 0.12), shake: this.trickN ? 0 : 0.7 }; } else if (this.asleep()) P = { face: null, r: 'down', l: 'down', eyes: 2, mouth: 2, lean: 0.14 + Math.sin(t * 1.4) * 0.03 }; }
    // turning, leaning, bouncing
    if (!face) { const f = P.face; face = f ? V(f[0] - pos.x, 0, f[2] - pos.z) : V(cam.position.x - pos.x, 0, cam.position.z - pos.z); } const aim = Math.atan2(face.x, face.z); this.yaw += Math.atan2(Math.sin(aim - this.yaw), Math.cos(aim - this.yaw)) * ease(here ? 7 : 12); this.turn = spin; this.lean += ((P.lean ?? 0) - this.lean) * ease(6); this.roll += ((P.roll ?? 0) - this.roll) * ease(9); this.lift += ((P.y ?? 0) - this.lift) * ease(24);
    if (here) { this.squashV += (-this.squash * 190 - this.squashV * 12) * dt; this.squash += this.squashV * dt; } const sq = clamp(this.squash + (here ? Math.sin(t * 1.9) * 0.012 : 0), -0.35, 0.3), s = SIZE * this.size * (this.bigNow += (this.big - this.bigNow) * ease(4)), sh = (P.shake ?? 0) * 0.012; this.g.position.set(pos.x + Math.sin(t * 61) * sh, pos.y + this.lift, pos.z + Math.cos(t * 53) * sh); this.g.rotation.set(0, this.yaw + this.turn, 0); this.g.rotateX(this.lean); this.g.rotateZ(this.roll); this.g.scale.set(s * (1 - sq * 0.55), s * (1 + sq), s * (1 - sq * 0.55)); this.g.updateMatrixWorld(true);
    // arms, leaves, feet
    const arm = (n: number, want: Arm | undefined, cur: THREE.Vector3, side: number) => { const to = this.a; if (want instanceof THREE.Vector3) { this.g.worldToLocal(to.copy(want)).sub(PIV[n]).normalize(); } else { to.copy(ARM[want ?? 'down']); if (want === 'wave') to.x += Math.sin(t * 13) * 0.5; if (want === 'clap') to.x += Math.sin(t * 16) * 0.4; if (want === 'wheel') to.y += Math.sin(t * 1.5) * 0.5 * side; to.x *= side; to.normalize(); } cur.lerp(to, ease(13)).normalize(); this.q.setFromUnitVectors(UP, cur); parts[n].makeRotationFromQuaternion(this.q).setPosition(V().copy(PIV[n]).applyQuaternion(this.q).negate().add(PIV[n])); };
    arm(1, P.r, this.armR, 1); arm(2, P.l, this.armL, -1); this.leafV += (-(this.leaf - (P.mouth === 3 || this.asleep() ? 0.5 : 0)) * 70 - this.leafV * 6 - this.squashV * 1.2) * dt; this.leaf = clamp(this.leaf + this.leafV * dt, -0.7, 0.8); const about = (n: number, m: THREE.Matrix4) => { const p = PIV[n]; parts[n].makeTranslation(p.x, p.y, p.z).multiply(m).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); };
    const flap = this.leaf + Math.sin(t * 1.7) * 0.05; about(3, new THREE.Matrix4().makeRotationZ(-flap)); about(4, new THREE.Matrix4().makeRotationZ(flap)); this.foot += ((S.sit && here ? 1 : 0) - this.foot) * ease(8); [5, 6].forEach((n, i) => { const k = P.kick ? Math.sin(t * 3.4 + i * Math.PI) * 0.35 : 0; about(n, new THREE.Matrix4().makeRotationX(-this.foot * 0.9 - k).setPosition(0, this.foot * 0.02, this.foot * 0.26 + k * 0.12)); });
    // face: blinks, and looks where your hand is
    this.blink -= dt; if (this.blink < -0.16) this.blink = 1.6 + Math.random() * 3.4; const F = U.uFace.value as THREE.Vector4; F.set(P.eyes ?? 0, P.mouth ?? 0, this.blink < 0 ? Math.sin((-this.blink / 0.16) * Math.PI) : 0, t < this.talk ? 0.35 + 0.65 * Math.abs(Math.sin(t * 17)) : 0); const h = this.a.copy(pos).setY(pos.y + 0.4).project(cam), lx = P.face ? 0 : clamp((w.mouse.x - h.x) * 1.6, -1, 1), ly = P.face ? 0 : clamp((w.mouse.y - h.y) * 1.6, -1, 1); this.look.x += (lx - this.look.x) * ease(9); this.look.y += (ly - this.look.y) * ease(9);
    // light of the place
    const k = ease(5); U.uLit.value += (S.lit - U.uLit.value) * k; U.uOcc.value += (S.occ - U.uOcc.value) * k; const L = U.uLamp.value as THREE.Vector3; if (S.lamp) { (U.uLampAt.value as THREE.Vector3).set(...S.lamp[0]); const fl = this.key === '2' ? 0.8 + 0.3 * Math.sin(t * 23) * Math.sin(t * 7.1) : 1; L.lerp(this.a.set(...S.lamp[1]).multiplyScalar(fl), k); } else L.multiplyScalar(1 - k); (U.uBlow.value as THREE.Vector3).set(Math.sin(t * 1.3) * 0.12 - this.vel.x * 0.1, -this.squashV * 0.05, Math.cos(t * 1.1) * 0.1);
    const o = this.orb.material.uniforms.uA; o.value += ((this.key === 'deep' ? 1 : 0) - o.value) * ease(3); this.orb.visible = o.value > 0.01; const air = here ? this.lift : 1.2; this.spot.visible = S.ground !== 0 && here; if (this.spot.visible) { this.spot.position.set(pos.x, pos.y + 0.012, pos.z); this.spot.scale.setScalar(1.25 * SIZE * this.bigNow * (1 + air * 0.6) * 1.35); this.spot.material.uniforms.uA.value = 0.85 / (1 + air * 4); }
  }
  asleep() { return this.t - this.idle > 50 && !this.mood; }

  /** ChuChu nods along to the headphones, and dances when Momo is there */
  private friend(t: number, dt: number) {
    const c = this.w.chu; if (!c || this.w.place !== 'villa' || Math.abs(this.w.p - 1) > 0.98) return; const by = this.out && this.key === '1' && !this.legs.length, k = 1 - Math.exp(-dt * 8), T = c.userData as { y: number; yaw: number; roll: number; q: number }; let y = 0, yaw = 0, roll = Math.sin(t * 2.04) * 0.035, q = Math.sin(t * 4.08) * 0.012;
    if (by && this.chu === 'greet') { yaw = 0.62; y = bounce(t, 3) * 0.1; } else if (by && this.chu === 'five') { yaw = 0.62; y = Math.sin(this.chuK * Math.PI) * 0.3; roll = -0.12; } else if (by && this.chu === 'dance') { y = bounce(t) * 0.11; roll = Math.sin(t * 4.08) * 0.13; q = Math.cos(t * 8.16) * 0.035; }
    T.y += (y - T.y) * (1 - Math.exp(-dt * 20)); T.yaw += (yaw - T.yaw) * k; T.roll += (roll - T.roll) * k; T.q += (q - T.q) * k; c.matrix.makeTranslation(CHU.x, CHU.y + T.y, CHU.z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, T.yaw, T.roll))).multiply(new THREE.Matrix4().makeScale(1 - T.q * 0.5, 1 + T.q, 1 - T.q * 0.5)).multiply(new THREE.Matrix4().makeTranslation(-CHU.x, -CHU.y, -CHU.z)); c.matrixWorldNeedsUpdate = true;
  }
}
