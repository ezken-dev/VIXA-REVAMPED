/**
 * The sound of the site. All six pieces of music share one record: they spin together, so they can melt into each other,
 * and the record can be slowed by hand, muffled and let go again when you travel between places.
 * Music made from CC0 recordings (VCSL). Nature and effects: Joseph SARDIN, BigSoundBank.com.
 */
type Place = 'villa' | 'deep' | 'pier';
const LEN = 43.2, PRE = 0.25, MUSIC = ['home', 'dead', 'rush', 'film', 'deep', 'pier'] as const, AIRS: Record<string, number> = { 'a-day': 24, 'a-pool': 24, 'a-hum': 24, 'a-night': 24, 'a-cicada': 20, 'a-sea': 24, 'a-under': 24, 'a-crackle': 7 };
/** what you hear at each stop of the villa: home, dead, rush, film, then the air */
const MIX: Record<string, number>[] = [
  { home: 1, 'a-day': 1, 'a-pool': 0.8 }, { home: 0.92, 'a-day': 0.8, 'a-pool': 0.6 }, { dead: 1, 'a-hum': 1, 'a-pool': 0.25 }, { rush: 1, 'a-night': 0.7, 'a-pool': 0.3 }, { film: 1, 'a-cicada': 0.9, 'a-day': 0.3 }, { home: 0.62, 'a-pool': 1, 'a-sea': 0.8, 'a-day': 0.4 }];
const PLACES: Record<Place, Record<string, number>> = { villa: {}, deep: { deep: 1, 'a-under': 1 }, pier: { pier: 1, 'a-sea': 1 } };

export class Sound {
  on = false; private c: AudioContext | null = null; private raw: Record<string, Promise<AudioBuffer>> = {}; private table: Record<string, [number, number]> = {}; private ch: Record<string, { g: GainNode; s: AudioBufferSourceNode; to: number }> = {}; private music!: GainNode; private fxG!: GainNode; private low!: BiquadFilterNode; private lowAir!: BiquadFilterNode; private main!: GainNode; private rate = 1; private place: Place = 'villa'; private stop = 0; private hush = false; private ducked = false; private busy = false; private began = 0; private last: Record<string, number> = {}; private phone = false;

  /** fetched and unpacked while the logo draws, so the first click answers at once */
  async load() { this.phone = innerWidth < 820; const [t] = await Promise.all([fetch('/sound/fx.json').then((r) => r.json()), this.get('home'), this.get('fx'), this.get('a-day'), this.get('a-crackle')]); this.table = t.fx; }
  private get(n: string) { return (this.raw[n] ??= fetch(`/sound/${n}.snd`).then((r) => { if (!r.ok) throw new Error(`${n} ${r.status}`); return r.arrayBuffer(); }).then((b) => new OfflineAudioContext(2, 1, n.startsWith('a-') ? 24000 : this.phone ? 32000 : 44100).decodeAudioData(b))); }

  /** must be called from a click */
  start() {
    if (!this.c) {
      const c = (this.c = new AudioContext({ latencyHint: 'interactive' })), G = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; }, limit = c.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 8; limit.connect(c.destination); this.main = G(0, limit);
      const F = (to: AudioNode) => { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; f.Q.value = 0.4; f.connect(to); return f; }; this.low = F(this.main); this.lowAir = F(this.main); this.music = G(1.35, this.low); this.fxG = G(0.9, this.main); this.began = c.currentTime + 0.05; this.rate = 0.05; this.add('home'); this.add('a-day'); this.add('a-crackle');
      (async () => { for (const n of ['a-pool', 'dead', 'deep', 'a-under', 'a-hum', 'rush', 'a-night', 'film', 'a-cicada', 'pier', 'a-sea']) await this.add(n).catch(() => {}); })();
    }
    this.on = true; this.c.resume(); this.main.gain.setTargetAtTime(1, this.c.currentTime, 0.12);
  }
  private pos = 0; private posAt = 0;
  /** where the needle is: the pieces must stay together however the record was slowed */
  private needle() { const t = this.c!.currentTime; this.pos += Math.max(0, t - this.posAt) * this.rate; this.posAt = t; return this.pos % LEN; }
  private async add(n: string) { if (this.ch[n]) return; const b = await this.get(n), c = this.c!; if (this.ch[n]) return; const air = n.startsWith('a-'), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + (air ? AIRS[n] : LEN); g.gain.value = 0; s.connect(g).connect(air ? (n === 'a-crackle' ? this.main : this.lowAir) : this.music); if (!air) { const early = c.currentTime - this.began < 1; s.playbackRate.value = early ? 0.06 : this.rate; if (early) s.playbackRate.setTargetAtTime(this.rate, c.currentTime, 0.75); } s.start(0, PRE + (air ? Math.random() * 6 : this.needle())); this.ch[n] = { g, s, to: 0 }; this.mix(0.6); }
  private mix(k = 0.5) {
    if (!this.c) return; const t = this.c.currentTime, w: Record<string, number> = { ...PLACES[this.place] }; if (this.place === 'villa') { const i = Math.min(4, Math.floor(this.stop)), f = Math.min(1, Math.max(0, (this.stop - i - 0.2) / 0.6)); [[MIX[i], Math.cos((f * Math.PI) / 2)], [MIX[i + 1], Math.sin((f * Math.PI) / 2)]].forEach(([m, g]) => { for (const n in m as Record<string, number>) w[n] = Math.min(1, (w[n] ?? 0) + (m as Record<string, number>)[n] * (g as number)); }); }
    w['a-crackle'] = this.busy ? 1 : 0; if (this.ducked) for (const n in w) w[n] = 0; for (const n in this.ch) { const q = this.ch[n], v = w[n] ?? 0; if (Math.abs(v - q.to) > 0.004) { q.to = v; q.g.gain.setTargetAtTime(v, t, k); } }
  }
  /** called while you walk. Pushing on quickly nudges the record, like a hand on its edge. */
  walk(place: Place, stop: number, speed: number) { if (!this.c || !this.on || this.busy) return; const moved = place !== this.place || Math.abs(stop - this.stop) > 0.01; this.place = place; this.stop = stop; if (moved) this.mix(0.25); this.turn(1 + speed * 0.035, 0.08); }
  private turn(r: number, k: number) { if (Math.abs(r - this.rate) < 0.002) return; this.needle(); this.rate = r; const t = this.c!.currentTime; MUSIC.forEach((n) => this.ch[n]?.s.playbackRate.setTargetAtTime(r, t, k)); }
  private open(f: number, k: number, air = f) { const t = this.c!.currentTime; this.low.frequency.setTargetAtTime(f, t, k); this.lowAir.frequency.setTargetAtTime(air, t, k); }
  /** the record is held, the sound sinks into the water; then the new one spins up out of it */
  sink(kind: 'dive' | 'rise' | 'wave') { if (!this.c || !this.on) return; this.busy = true; this.mix(0.2); this.fx('scratch', 0.35); this.turn(0.06, 0.42); this.open(220, 0.3, 300); setTimeout(() => this.fx(kind === 'rise' ? 'rise' : 'dive', kind === 'wave' ? 0.7 : 1), 330); if (kind !== 'dive') this.fx('whoosh2', 0.6); }
  surface(place: Place, stop: number) { if (!this.c) return; this.place = place; this.stop = stop; this.busy = false; if (!this.on) return; this.mix(0.5); this.turn(1, 0.7); this.open(this.hush ? 520 : 17000, 1.1); this.fx('bowl', place === 'deep' ? 0.55 : 0.32, place === 'deep' ? 0.75 : 1); }
  /** the record starts, from almost standing still */
  begin() { if (!this.c) return; this.fx('needle', 0.7); this.fx('open', 0.95); this.fx('whoosh', 0.7); this.mix(0.8); this.turn(1, 0.75); this.open(17000, 1.0); }
  /** a page lies on top of the world: hear it through the wall */
  muffle(v: boolean) { if (v === this.hush) return; this.hush = v; if (this.c && !this.busy) this.open(v ? 520 : 17000, 0.35); }
  /** a film with its own sound is playing */
  duck(v: boolean) { if (v === this.ducked) return; this.ducked = v; this.mix(0.4); }
  toggle() { if (this.on) { this.on = false; const c = this.c!; this.fx('scratch', 0.3); this.turn(0.05, 0.25); this.open(300, 0.25); this.main.gain.setTargetAtTime(0, c.currentTime + 0.45, 0.16); setTimeout(() => !this.on && c.suspend(), 1500); } else { const fresh = !this.c; this.start(); this.rate = Math.min(this.rate, 0.06); this.mix(0.4); if (fresh) this.begin(); else { this.fx('needle', 0.6); this.turn(1, 0.5); this.open(this.hush ? 520 : 17000, 0.6); } } return this.on; }
  sleep(v: boolean) { if (!this.c || !this.on) return; if (v) this.c.suspend(); else this.c.resume(); }
  close() { this.c?.close(); this.c = null; this.on = false; }

  /** one short sound. gap: seconds it must stay quiet before it can sound again */
  fx(n: string, gain = 1, rate = 1, pan = 0, gap = 0.05) { const c = this.c, q = this.table[n]; if (!c || !this.on || !q) return; const now = c.currentTime, key = n.replace(/\d$/, ''); if (now - (this.last[key] ?? -9) < gap) return; this.last[key] = now; this.get('fx').then((b) => { const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(g).connect(p).connect(this.fxG); s.start(0, q[0], q[1]); }); }
  private run = 3; private dir = 1;
  /** every touch plays the next note of a scale, so moving about the page makes a tune */
  note(pan = 0, gain = 0.3) { if (Math.random() < 0.3) this.dir *= -1; this.run += this.dir; if (this.run < 0 || this.run > 9) { this.dir *= -1; this.run += this.dir * 2; } this.fx(`h${this.run}`, gain, this.place === 'deep' ? 0.5 : 1, pan, 0.06); }
  private tongue: GainNode | null = null;
  /** Momo's voice: one little blip per letter, vowels round and the rest short. Under water it goes dull. */
  say(t: string) {
    const c = this.c; if (!c || !this.on) return; this.tongue?.gain.setTargetAtTime(0, c.currentTime, 0.02); const out = (this.tongue = c.createGain()), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = this.place === 'deep' ? 900 : 5200; out.gain.value = 0.5; out.connect(f).connect(this.fxG); let at = c.currentTime + 0.12, n = 0;
    for (const l of t.toLowerCase()) { if (!/[a-z]/.test(l)) { at += /[.!?,…]/.test(l) ? 0.13 : 0.03; continue; } if (++n > 90) break; const v = 'uoaei'.indexOf(l), long = v >= 0, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(), p = 560 * 2 ** ((((l.charCodeAt(0) * 7 + n * 3) % 8) - 3) / 12); o.type = 'sawtooth'; o.frequency.setValueAtTime(p * 0.94, at); o.frequency.linearRampToValueAtTime(p * (long ? 1.12 : 1), at + 0.07); b.type = 'bandpass'; b.Q.value = 1.6; b.frequency.value = long ? [700, 900, 1250, 1900, 2500][v] : 1500; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(long ? 0.5 : 0.2, at + 0.012); g.gain.linearRampToValueAtTime(0, at + (long ? 0.085 : 0.045)); o.connect(b).connect(g).connect(out); o.start(at); o.stop(at + 0.1); at += long ? 0.062 : 0.034; }
  }
  chime(i: number, pan = 0) { this.fx(`c${i % 4}`, 0.32, this.place === 'deep' ? 0.5 : 1, pan, 0.09); }
}
