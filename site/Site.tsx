'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { EMAIL, WHATSAPP_SHOWN, waHref } from '@/lib/content';
import { ALL, INSIDE, type Entry, type Inside } from '@/lib/inside';
import { Sound } from '@/lib/sound';
import { track } from '@/lib/track';
import { KINDS, type Kind } from '@/lib/works';
import type { Mood } from '@/world/momo';
import type { Place, World } from '@/world/world';
import { Arrow, Boot, Btn, Rise, Roll, Title, Wordmark } from './bits';
import Form from './Form';
import Services from './Services';
import { Case, Index, type Rect } from './Works';

type View = { place: Place; inside?: Inside; page?: 'services' };
const PATHS: Record<string, View> = { '': { place: 'villa' }, projects: { place: 'deep' }, services: { place: 'villa', page: 'services' }, contact: { place: 'pier' }, start: { place: 'pier' }, work: { place: 'deep' } };
const read = (h: string): View => { const [a, b] = h.replace('#', '').split('/'); return a === 'projects' && b && b in INSIDE ? { place: 'deep', inside: b as Inside } : PATHS[a] ?? PATHS['']; };
const write = (v: View) => (v.page ? '#services' : v.place === 'pier' ? '#contact' : v.place === 'deep' ? `#projects${v.inside ? `/${v.inside}` : ''}` : '');
const STOPS = ['The pool', 'PROOF', 'Dead Frequency', 'No Rush', 'Films', 'The project world'], GOES: (Inside | '' | null)[] = [null, 'proof', 'dead-frequency', 'no-rush', 'films', ''];
const OF: Kind[] = ['Websites', 'Films', 'Films', 'AI', 'Games and apps'];

/** Paints a headline exactly where the browser laid it out, so the lens can bend it. */
const painter = (el: HTMLElement) => (c: CanvasRenderingContext2D) => el.querySelectorAll<HTMLElement>('em,b').forEach((s) => { const r = s.getBoundingClientRect(), f = getComputedStyle(s); c.font = `${f.fontStyle} ${f.fontWeight} ${f.fontSize} ${f.fontFamily}`; (c as unknown as { letterSpacing: string }).letterSpacing = f.letterSpacing; c.textBaseline = 'alphabetic'; const m = c.measureText('x'); c.fillText(s.textContent!, r.left, r.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent); });

export default function Site() {
  const canvas = useRef<HTMLCanvasElement>(null), cur = useRef<HTMLDivElement>(null), hey = useRef<HTMLDivElement>(null), nest = useRef<HTMLButtonElement>(null), calmer = useRef<ReturnType<typeof setTimeout>>(undefined), load = useRef<HTMLDivElement>(null), world = useRef<World | null>(null), snd = useRef<Sound | null>(null), root = useRef<HTMLDivElement>(null), enter = useRef<(x: number, y: number, sound: boolean) => void>(() => {});
  const [state, setState] = useState<'load' | 'wait' | 'in' | 'flat'>('load'), [view, setView] = useState<View>({ place: 'villa' }), [stop, setStop] = useState(0), [kind, setKind] = useState<Kind | ''>(''), [open, setOpen] = useState<{ id: string; from: Rect | null; list: Entry[] } | null>(null), [index, setIndex] = useState(false), [menu, setMenu] = useState(false), [reason, setReason] = useState(''), [heard, setHeard] = useState(false), [moving, setMoving] = useState(false), [near, setNear] = useState<Entry | null>(null), [free, setFree] = useState(false);
  const now = useRef({ view, stop, kind, moving, blocked: false, state }); now.current = { view, stop, kind, moving, state, blocked: !!open || index || menu || !!view.page };
  const items = useMemo(() => (view.inside ? INSIDE[view.inside].items : ALL.filter((w) => !kind || w.kind === kind)), [view.inside, kind]), itemsNow = useRef(items); itemsNow.current = items;
  const hang = (list: Entry[]) => world.current?.hang(list.map((w) => ({ key: w.id, src: w.src, w: w.w, h: w.h })));

  /** the one way to get anywhere: through the water, with the record slowing down on the way */
  const go = useCallback(async (v: View, o: { kind?: Kind | ''; push?: boolean; stop?: number } = {}) => {
    const n = now.current, W = world.current, s = snd.current; if (n.moving) return; if (v.page) v = { ...n.view, page: v.page }; setMenu(false); setIndex(false); setOpen(null); if (o.push !== false && write(v) !== location.hash) history.pushState(null, '', write(v) || location.pathname);
    if (n.state !== 'in' || !W) { setView(v); if (n.state === 'flat') document.getElementById(v.page ?? { villa: 'home', deep: 'projects', pier: 'contact' }[v.place])?.scrollIntoView(); return; }
    const same = v.place === n.view.place; if (v.place === 'deep') setKind(o.kind ?? ''); if (o.stop !== undefined) W.goal = o.stop;
    if (same && v.inside === n.view.inside) { setView(v); s?.fx(v.page ? 'whoosh' : 'whoosh2', 0.5); return; }
    track('travel', { to: write(v) || 'home' }); setMoving(true); now.current.moving = true; root.current!.dataset.go = '1'; W.hot = ''; s?.sink(v.place === 'deep' ? 'dive' : n.view.place === 'deep' ? 'rise' : 'wave');
    try { await W.travel(v.place, () => { if (v.place === 'deep') { const list = v.inside ? INSIDE[v.inside].items : ALL.filter((w) => !o.kind || w.kind === o.kind); W.spin = W.spinGoal = 0; W.hang(list.map((w) => ({ key: w.id, src: w.src, w: w.w, h: w.h }))); } setView(v); s?.surface(v.place, W.p); setTimeout(() => { setMoving(false); now.current.moving = false; }, 900); }); }
    catch (e) { console.warn('That place did not load:', e); W.tide = W.plunge = 0; W.momo.enter(); s?.surface(n.view.place, W.p); setView(n.view); setMoving(false); now.current.moving = false; }
    delete root.current?.dataset.go;
  }, []);
  /** Momo jumps out of the logo, or back into it */
  const momo = () => { const W = world.current, b = nest.current; if (!W || !b || now.current.state !== 'in' || now.current.moving || now.current.blocked) return false; const r = b.getBoundingClientRect(), x = ((r.x + r.width / 2) / innerWidth) * 2 - 1, y = 1 - ((r.y + r.height / 2) / innerHeight) * 2; if (W.momo.out) W.momo.home(x, y); else if (W.momo.ready) { track('momo_out', { at: write(now.current.view) || String(now.current.stop) }); W.momo.pop(x, y); } else return false; return true; };
  const feel = (m: Mood, stay = 0) => { const q = world.current?.momo; if (!q) return; clearTimeout(calmer.current); q.mood = m; if (m === 'sent') q.say('Thank you!', 4); if (stay) calmer.current = setTimeout(() => (q.mood = ''), stay); };
  const link = (h: string) => ({ href: h || '/', onClick: (e: React.MouseEvent) => { e.preventDefault(); go(read(h)); } });
  const start = (where: string, r?: string) => (e?: React.MouseEvent) => { e?.preventDefault(); track('start_project', { location: where }); if (r) setReason(r); go({ place: 'pier' }); };
  const walk = (i: number) => { if (world.current) { world.current.goal = i; snd.current?.fx('whoosh', 0.35); } else document.querySelector(`[data-stop="${i}"]`)?.scrollIntoView({ behavior: 'smooth' }); };
  const show = (w: Entry, from: Rect | null) => { setOpen({ id: w.id, from, list: itemsNow.current }); snd.current?.fx('needle', 0.35); snd.current?.note(0, 0.4); track('open_work', { id: w.id }); };
  const pickKind = (k: Kind | '') => { setKind(k); if (world.current) { world.current.spinGoal = world.current.spin = 0; } hang(ALL.filter((w) => !k || w.kind === k)); snd.current?.fx('whoosh', 0.35); };

  useEffect(() => { snd.current?.muffle(!!open || index || menu || !!view.page); if (!open) snd.current?.duck(false); if (world.current) world.current.soft = menu || index ? 1 : 0; }, [open, index, menu, view]);
  // the headline belongs to wherever you stand
  useEffect(() => {
    const W = world.current; if (state !== 'in' || !W) return; const el = root.current!.querySelector('.say.on .live') as HTMLElement | null; const t = setTimeout(() => W.setWord(el && !moving ? painter(el) : null, '#fffaf3'), 30), t2 = view.place === 'deep' && !view.inside && !moving ? setTimeout(() => W.setWord(null), 4600) : undefined; return () => { clearTimeout(t); clearTimeout(t2); };
  }, [state, view, stop, moving]);

  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, html = document.documentElement, s = (snd.current = new Sound()); let W: World | null = null, dead = false, raf = 0;
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('on')), { threshold: 0.12 }); document.querySelectorAll('[data-in]').forEach((e) => seen.observe(e));
    const flat = (e?: unknown) => { if (e) console.warn('Showing the simple version:', e); html.classList.add('flat'); setState('flat'); };
    // ---------- the door ----------
    let mx = -99, my = -99, x = -99, y = -99, mag: HTMLElement | null = null, wheelAt = 0, snap = true, drag: { x: number; y: number; g: number; s: number; far: number; v: number } | null = null; const ring = cur.current!;
    import('@/world/world').then(async ({ World }) => {
      if (dead) return; try { W = new World(canvas.current!, calm); } catch (e) { return flat(e); } canvas.current!.addEventListener('webglcontextlost', () => flat('lost'));
      if (location.hostname === 'localhost') Object.assign(window, { W, S: s });
      W.momo.onOut = setFree; W.momo.sound = (n) => { const v = (Math.random() - 0.5) * 0.4; if (n === 'pop') { s.fx('whoosh', 0.45, 1.5, -0.6); s.chime(2, -0.5); } else if (n === 'land') { s.note(v, 0.45); s.fx('drop0', 0.2, 0.6); } else if (n === 'splash') s.fx('drop1', 0.6, 0.8 + Math.random() * 0.3, v); else if (n === 'five') { s.chime(1); s.chime(3); s.note(0.2, 0.5); } else if (n === 'giggle') s.say('hehe'); else s.chime(0, -0.6); }; html.classList.add('dark');
      let k = 0, shown = 0; const draw = setInterval(() => { shown += (k - shown) * 0.12; const e = load.current; if (e) { e.style.setProperty('--k', k.toFixed(3)); e.querySelector('.pct')!.textContent = `${Math.round(shown * 100)}%`; } }, 40), first = read(location.hash), at0 = first.place;
      const quiet = s.load().catch((e) => console.warn('No sound:', e));
      try { await Promise.all([W.load(at0, (v) => (k = Math.max(k, v * 0.92))), quiet, document.fonts.ready, new Promise((r) => setTimeout(r, calm ? 0 : 1500))]); } catch (e) { clearInterval(draw); return flat(e); } if (dead) return;
      W.enter(at0); if (at0 === 'deep') W.hang((first.inside ? INSIDE[first.inside].items : ALL).map((w) => ({ key: w.id, src: w.src, w: w.w, h: w.h }))); setView(first); world.current = W; const h1 = root.current?.querySelector<HTMLElement>('.say .live'); if (h1) W.setWord(painter(h1), '#fffaf3'); await W.settle(); if (dead) return;
      k = 1; (load.current?.querySelector('.boat .mo') as HTMLElement | null)?.setAttribute('data-mood', 'wave'); await new Promise((r) => setTimeout(r, calm ? 60 : 1150)); clearInterval(draw); if (dead) return; setState('wait');
      W.onNear = (d) => { if (now.current.view.place === 'deep') { if (d < 1) s.fx(`drop${Math.random() < 0.5 ? 0 : 1}`, 0.12, 1.5 + Math.random() * 0.9, Math.random() - 0.5, 0.35); return; } if (d < 1.5 && Math.random() < 0.5) s.fx(`wing${Math.floor(Math.random() * 3)}`, 0.3 * (1.7 - d), 0.9 + Math.random() * 0.3, Math.random() - 0.5, 1.6); };
      enter.current = (cx, cy, sound) => {
        if (!W || now.current.state !== 'wait') return; if (sound) { s.start(); s.begin(); setHeard(true); } track('enter', { sound: String(sound) }); W.from.set(cx / innerWidth, 1 - cy / innerHeight); setState('in'); s.walk(at0, 0, 0);
        // the browser draws the menu for the first time now: open once that is done, while the logo still fades
        new Promise((r) => setTimeout(r, calm ? 0 : 340)).then(() => W!.tween(calm ? 0.01 : 2.9, (q) => { W!.hole = q < 0.5 ? 4 * q * q * q : 1 - (-2 * q + 2) ** 3 / 2; })).then(() => { W!.hole = 1; (async () => { for (const p of ['deep', 'pier', 'villa'] as Place[]) { await new Promise((r) => setTimeout(r, 900)); if (!dead) await W!.load(p).catch(() => {}); } })(); });
      };
    }).catch(flat);

    // ---------- the services page: soft wheel, and everything on it tied to the scroll ----------
    const page = document.getElementById('services')!, tied = [...page.querySelectorAll<HTMLElement>('[data-p]')]; let py = 0, pto = 0, pt = 0;
    const roll = (e: WheelEvent) => { if (calm || e.ctrlKey || Math.abs(e.deltaY) < 40) return; e.preventDefault(); pto = Math.max(0, Math.min(page.scrollHeight - innerHeight, pto + e.deltaY * (e.deltaMode ? 24 : 1))); }; page.addEventListener('wheel', roll, { passive: false });
    const leaf = () => {
      const t = performance.now(), dt = Math.min(0.05, (t - pt) / 1000); pt = t; if (Math.abs(page.scrollTop - py) > 2) py = pto = page.scrollTop; else if (Math.abs(pto - py) > 0.3) { py += (pto - py) * (1 - Math.exp(-dt * 7.5)); page.scrollTop = py; } const vh = innerHeight; page.style.setProperty('--top', `${page.scrollTop}px`); page.style.setProperty('--deep', Math.min(1, page.scrollTop / vh).toFixed(3));
      if (W) { W.drift = page.scrollTop / Math.max(1, page.scrollHeight - vh); W.soft = Math.min(1, 0.12 + page.scrollTop / vh); }
      for (const el of tied) { const r = el.getBoundingClientRect(), p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height))); el.style.setProperty('--p', p.toFixed(4)); const f = el.querySelector('video'); if (f) { if (p > 0.12 && p < 0.88) { if (f.paused) f.play().catch(() => {}); } else if (!f.paused) f.pause(); } }
    };

    // ---------- every frame ----------
    const tick = () => {
      raf = requestAnimationFrame(tick); const n = now.current; x += (mx - x) * 0.18; y += (my - y) * 0.18; ring.style.transform = `translate(${x}px,${y}px)`; if (mag) { const r = mag.getBoundingClientRect(), o = mag.style; o.setProperty('--mx', `${(mx - r.left - r.width / 2) * 0.22}px`); o.setProperty('--my', `${(my - r.top - r.height / 2) * 0.3}px`); }
      if (n.state === 'in' && n.view.page) leaf(); else if (W) W.drift = 0;
      const w = n.state === 'in' && !n.blocked ? W?.momo.tag() : null, h = hey.current!; h.classList.toggle('on', !!w); if (w) { if (h.textContent !== w.t) h.textContent = w.t; h.style.transform = `translate(${(w.x * innerWidth).toFixed(1)}px,${(w.y * innerHeight).toFixed(1)}px)`; }
      if (!W || n.state !== 'in' || n.moving) return; const t = performance.now();
      if (n.view.place === 'villa') { if (snap && !drag && t - wheelAt > 170) W.goal = Math.round(W.goal); const i = Math.round(W.p); if (i !== n.stop && Math.abs(W.p - i) < 0.42) { setStop(i); s.note((i % 2 ? -1 : 1) * 0.4, 0.35); } s.walk('villa', W.p, W.speed); }
      else if (n.view.place === 'deep') { const N = itemsNow.current.length; if (!drag && t - wheelAt > 260) W.spinGoal += (Math.round(W.spinGoal) - W.spinGoal) * 0.08; const j = ((Math.round(W.spin) % N) + N) % N, e = itemsNow.current.find((q) => q.id === W!.hot) ?? itemsNow.current[j] ?? null; if (e?.id !== last) { last = e?.id ?? ''; setNear(e); } s.walk('deep', 0, W.speed); }
      else s.walk('pier', 0, 0);
    }; let last = ''; raf = requestAnimationFrame(tick);

    // ---------- hands ----------
    const at = (e: PointerEvent): [number, number] => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2], ui = (e: Event) => !!(e.target as Element).closest?.('a,button,input,textarea,label,dialog,.page,.menu,.card'), free = () => W && now.current.state === 'in' && !now.current.moving && !now.current.blocked;
    const push = (d: number) => { if (!W) return; if (now.current.view.place === 'villa') { const b = Math.round(W.p); W.goal = Math.max(0, Math.min(5, Math.max(b - 1, Math.min(b + 1, W.goal + d)))); } else if (now.current.view.place === 'deep') W.spinGoal = room(W.spinGoal + d * 3.2); }, room = (v: number) => (itemsNow.current.length * 0.42 >= Math.PI * 2 ? v : Math.max(0, Math.min(itemsNow.current.length - 1, v)));
    const wheel = (e: WheelEvent) => { if (!free() || (e.target as Element).closest?.('.pier')) return; const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, px = d * (e.deltaMode ? 24 : 1); wheelAt = performance.now(); push(Math.max(-0.3, Math.min(0.3, px * 0.0021))); if (now.current.view.place === 'villa') { const b = Math.round(W!.p), off = W!.goal - b; if (Math.abs(off) > 0.22) W!.goal = b + Math.sign(off); } };
    let bar = ''; const label = (t: string) => { ring.dataset.t = t; ring.firstElementChild!.textContent = t; };
    const move = (e: PointerEvent) => {
      const el = e.target as Element, [nx, ny] = at(e); if (e.pointerType === 'mouse') { if (mx < -50) { x = e.clientX; y = e.clientY; } mx = e.clientX; my = e.clientY; ring.classList.add('live'); const m = el.closest?.<HTMLElement>('[data-mag]') ?? null; if (m !== mag) { mag?.style.removeProperty('--mx'); mag?.style.removeProperty('--my'); mag = m; } ring.classList.toggle('big', !!el.closest?.('a,button,label')); }
      if (!W) return; W.mouse.set(nx, ny);
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); if (now.current.view.place === 'deep') W.spinGoal = room(drag.s - (dx / innerWidth) * (innerWidth < 820 ? 2.2 : 5)); else if (now.current.view.place === 'villa' && drag.far > 12) { const d = Math.abs(dy) > Math.abs(dx) ? -dy / innerHeight : -dx / innerWidth; W.goal = Math.max(0, Math.min(5, drag.g + Math.max(-1, Math.min(1, d * 1.9)))); } }
      if (e.pointerType !== 'mouse') { if (free() && !ui(e)) W.stir(nx, ny); return; }
      if (!free() || ui(e)) { W.hot = ''; W.hotStop = 0; label(now.current.state === 'wait' && !ui(e) ? 'Enter' : ''); html.classList.remove('hand'); return; } const h = W.pick(nx, ny), key = h.momo ? 'momo' : h.item ?? h.film ?? (h.stop ? String(h.stop) : ''); W.hot = h.item ?? h.film ?? ''; W.hotStop = h.film ? 0 : h.stop ?? 0; html.classList.toggle('hand', !!key); if (key !== bar) { bar = key; if (key) s.chime(key.length + (h.stop ?? 0), nx * 0.7); const w = h.item ? itemsNow.current.find((q) => q.id === h.item) : null; label(!key ? '' : h.momo ? 'Pet' : w ? (w.film ? 'Play' : 'Open') : h.film ? 'Play' : 'Go inside'); } if (!key && W.stir(nx, ny)) s.fx(`drop${Math.random() < 0.5 ? 0 : 1}`, 0.16, 0.8 + Math.random() * 0.7, nx * 0.8, 0.28);
    };
    const over = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const el = (e.target as Element).closest?.('a,button,summary,.picks label'); if (el && !el.contains(e.relatedTarget as Node)) s.note((e.clientX / innerWidth) * 1.4 - 0.7, 0.2); };
    const press = (e: PointerEvent) => { if (!free() || ui(e) || !W || e.button) return; drag = { x: e.clientX, y: e.clientY, g: Math.round(W.p), s: W.spinGoal, far: 0, v: 0 }; html.classList.add('held'); };
    const lift = (e: PointerEvent) => {
      const d = drag; drag = null; html.classList.remove('held'); if (!d || !W || !free()) return; if (now.current.view.place === 'villa' && d.far > 12) { const o = W.goal - d.g; W.goal = d.g + (Math.abs(o) > 0.12 ? Math.sign(o) : 0); W.goal = Math.max(0, Math.min(5, W.goal)); } if (d.far > 9 || ui(e)) return; const [nx, ny] = at(e), h = W.pick(nx, ny);
      if (h.momo) W.momo.poke(); else if (h.item) { const w = itemsNow.current.find((q) => q.id === h.item)!; const r = W.rect(h.item); W.hot = ''; label(''); show(w, r); } else if (h.film) { const w = ALL.find((q) => q.id === h.film)!; setOpen({ id: w.id, from: null, list: INSIDE.films.items }); s.fx('needle', 0.35); } else if (h.stop) go({ place: 'deep', inside: GOES[h.stop] as Inside }); else if (now.current.view.place === 'deep') { W.startle(); s.fx('drop1', 0.5, 0.7, nx * 0.8); } else if (W.stir(nx, ny, true)) s.fx(`drop${e.clientX % 2 | 0}`, 0.6, 0.6 + Math.random() * 0.4, nx * 0.8);
    };
    const key = (e: KeyboardEvent) => { if ((e.target as Element).closest?.('input,textarea,dialog,.page')) return; if (e.key === 'Escape') { if (now.current.view.page) go({ ...now.current.view, page: undefined }); else if (now.current.view.place !== 'villa' && !now.current.blocked) go({ place: 'villa' }); setMenu(false); return; } if (!free()) return; const d = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key) ? 1 : ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key) ? -1 : 0; if (!d || !W) return; if (now.current.view.place === 'villa') W.goal = Math.max(0, Math.min(5, Math.round(W.goal) + d)); else if (now.current.view.place === 'deep') W.spinGoal = room(Math.round(W.spinGoal) + d); };
    const vis = () => { s.sleep(document.hidden); if (document.hidden) W?.stop(); else W?.start(); }, pop = () => go(read(location.hash), { push: false }), size = () => setTimeout(() => W?.redraw(), 60);
    addEventListener('wheel', wheel, { passive: true }); addEventListener('pointermove', move, { passive: true }); addEventListener('pointerover', over, { passive: true }); addEventListener('pointerdown', press, { passive: true }); addEventListener('pointerup', lift); addEventListener('pointercancel', lift); addEventListener('keydown', key); addEventListener('popstate', pop); addEventListener('resize', size); document.addEventListener('visibilitychange', vis);
    return () => { dead = true; cancelAnimationFrame(raf); W?.destroy(); world.current = null; s.close(); seen.disconnect(); removeEventListener('wheel', wheel); removeEventListener('pointermove', move); removeEventListener('pointerover', over); removeEventListener('pointerdown', press); removeEventListener('pointerup', lift); removeEventListener('pointercancel', lift); removeEventListener('keydown', key); removeEventListener('popstate', pop); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); };
  }, [go]);

  const inn = state === 'in' && !moving, home = view.place === 'villa' && !view.page, say = (i: number) => `say ${inn && home && stop === i ? 'on' : ''}`, off = (v: boolean) => state !== 'flat' && !v, into = (i: Inside, t: string) => <Btn href={`#projects/${i}`} onClick={(e) => { e.preventDefault(); go({ place: 'deep', inside: i }); }}>{t}</Btn>, deep = view.place === 'deep', box = view.inside ? INSIDE[view.inside] : null;
  return (
    <div ref={root} className={`site ${state === 'load' ? 'boot' : state}`} data-place={view.place} data-page={view.page}>
      <a className="skip" {...link('#contact')}>Skip to the contact form</a>
      <canvas ref={canvas} aria-hidden="true" />
      <div ref={load} className="load" onClick={(e) => enter.current(e.clientX, e.clientY, true)}>
        <Boot /><Wordmark momo /><div className="door"><button className="enter" data-mag onClick={(e) => { e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); enter.current(r.x + r.width / 2, r.y + r.height / 2, true); }} disabled={state !== 'wait'}><span>Enter</span></button><button className="hush" onClick={(e) => { e.stopPropagation(); enter.current(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, false); }} disabled={state !== 'wait'}><Roll>Enter without sound</Roll></button></div>
      </div>
      <header className="nav"><div className={`mark ${free ? 'out' : ''}`}><a {...link('')} aria-label="Vixa, home" data-mag onClick={(e) => { e.preventDefault(); if (free || !momo()) go(PATHS[''], { stop: 0 }); }}><Wordmark momo /></a><button ref={nest} className="nest" data-say={free ? 'Come back' : 'Let me out'} aria-label={free ? 'Call Momo back into the logo' : 'Let Momo out of the logo'} onClick={() => { if (!momo()) go(PATHS[''], { stop: 0 }); }} /></div>
        <nav aria-label="Main"><a className="liq" {...link('#projects')} aria-current={(deep && !view.page) || undefined}><Roll>Projects</Roll></a><a className="liq" {...link('#services')} aria-current={!!view.page || undefined}><Roll>Services</Roll></a><a className="liq" {...link('#contact')} aria-current={(view.place === 'pier' && !view.page) || undefined}><Roll>Contact</Roll></a></nav>
        <button className="disc" data-mag aria-pressed={heard} aria-label={heard ? 'Turn the sound off' : 'Turn the sound on'} onClick={() => setHeard(snd.current?.toggle() ?? false)}><svg viewBox="0 0 48 48" aria-hidden="true"><g><circle cx="24" cy="24" r="21" /><path d="M24 8.5a15.500 15.500 0 0 1 15.500 15.500M24 39.500a15.500 15.500 0 0 1-15.500-15.500M24 13.500a10.500 10.500 0 0 1 10.500 10.500M24 34.500a10.500 10.500 0 0 1-10.500-10.500" /><circle cx="24" cy="24" r="5.500" className="hub" /></g></svg></button>
        <button className="burger" data-mag aria-expanded={menu} aria-label={menu ? 'Close the menu' : 'Open the menu'} onClick={() => setMenu(!menu)}><i /><i /></button></header>
      <div className={`menu ${menu ? 'on' : ''}`} inert={!menu} onKeyDown={(e) => e.key === 'Escape' && setMenu(false)}>{[['', 'Home'], ['#projects', 'Projects'], ['#services', 'Services'], ['#contact', 'Contact']].map(([h, t], i) => <a key={h} style={{ '--i': i } as CSSProperties} {...link(h)}><span>{t}</span></a>)}<p><a href={`mailto:${EMAIL}`}>{EMAIL}</a><a href={waHref}>WhatsApp {WHATSAPP_SHOWN}</a></p></div>

      <main>
        <section id="home" inert={off(inn && home)}>
          <div className={`${say(0)} mid`} data-stop="0"><Title as="h1" text="*Worth a* / second look" /><Rise>We make websites, films, AI, games and sound.</Rise><div className="row"><Btn {...link('#projects')}>Enter our project world</Btn><Btn kind="line" href="#contact" onClick={start('hero')}>Start a project</Btn></div></div>
          <div className={say(1)} data-stop="1"><Title text="*Meet* / PROOF" /><Rise>Our lecture app. It listens in class, writes the notes, and ChuChu helps you study.</Rise><div className="row">{into('proof', 'Go inside')}</div></div>
          <div className={say(2)} data-stop="2"><Title text="*Dead* / Frequency" /><Rise>A horror shooter that runs in your browser. Somebody left these on.</Rise><div className="row">{into('dead-frequency', 'Go inside')}</div></div>
          <div className={say(3)} data-stop="3"><Title text="*No* / Rush" /><Rise>A night drive through a Tokyo made of code. Take a seat.</Rise><div className="row">{into('no-rush', 'Go inside')}</div></div>
          <div className={say(4)} data-stop="4"><Title text="*Films people* / finish" /><Rise>Reels, launch films and animation, written, drawn and scored here.</Rise><div className="row">{into('films', 'See the films')}</div></div>
          <div className={`${say(5)} mid`} data-stop="5"><Title text="*There’s more* / below" /><Rise>{`${ALL.length} works are hanging under the water. Hold your breath.`}</Rise><div className="row"><Btn {...link('#projects')}>Dive in</Btn></div></div>
          <ol className={`way ${inn && home ? 'on' : ''}`}>{STOPS.map((t, i) => <li key={t}><button aria-current={stop === i || undefined} onClick={() => walk(i)}><span>{t}</span><i /></button></li>)}</ol>
          <button className={`cue ${inn && home && stop < 5 ? 'on' : ''}`} onClick={() => walk(Math.min(5, stop + 1))}><span>{stop ? `Next, ${STOPS[stop + 1] ?? ''}` : 'Scroll to walk'}</span><Arrow /></button>
        </section>

        <section id="projects" inert={off(inn && deep)} className={inn && deep ? 'on' : ''}>
          <div className={`say brief ${inn && deep && !view.page ? 'on' : ''}`}>{box ? <><Title text={box.title} /><Rise>{box.text}</Rise></> : <Title text="*Our* / project world" />}</div>
          <button className="up liq" onClick={() => go({ place: 'villa' })}><Arrow /><Roll>Back to the surface</Roll></button>
          {near && <button className="tag" key={near.id} onClick={() => show(near, world.current?.rect(near.id) ?? null)}><b>{near.title}</b><span>{near.kind}</span></button>}
          <div className="dock">{box ? <Btn {...link('#projects')}>See all projects</Btn> : <><div className="picks" role="group" aria-label="Show only">{(['', ...KINDS] as const).map((k) => <button className="liq" key={k} aria-pressed={kind === k} onClick={() => pickKind(k)}><span>{k || 'Everything'}</span></button>)}</div><Btn onClick={() => setIndex(true)}>See the list</Btn></>}</div>
          <ul className="plain">{ALL.map((w) => <li key={w.id}><h3>{w.title}</h3><p>{w.text}</p>{(w.link || w.film) && <a href={w.link ?? w.film}>Open {w.title}</a>}</li>)}</ul>
        </section>

        <section id="services" className={`page ${state === 'in' && view.page ? 'on' : ''}`} inert={off(state === 'in' && !!view.page)}>
          <Services dive={(i) => (i === 1 ? go({ place: 'deep', inside: 'films' }) : go({ place: 'deep' }, { kind: OF[i] }))} start={(r) => start('services', r)} />
        </section>
        <button className="x shut" data-mag tabIndex={view.page ? 0 : -1} onClick={() => go({ ...view, page: undefined })}><Roll>Close</Roll></button>

        <section id="contact" className={`pier ${inn && view.place === 'pier' ? 'on' : ''}`} inert={off(inn && view.place === 'pier')}>
          <div className={`say brief ${inn && view.place === 'pier' ? 'on' : ''}`}><Title live={false} text="*Sit down,* / tell us" /><Rise>Say what you want to make. We’ll come back with a fixed price.</Rise><p className="direct"><a href={`mailto:${EMAIL}`} onClick={() => track('contact_click', { method: 'email', location: 'start' })}><Roll>{EMAIL}</Roll></a><a href={waHref} target="_blank" rel="noreferrer" onClick={() => track('contact_click', { method: 'whatsapp', location: 'pier' })}><Roll>{`WhatsApp ${WHATSAPP_SHOWN}`}</Roll></a></p></div>
          <div className="card" onFocus={(e) => { const n = (e.target as unknown as HTMLInputElement).name; feel(n === 'email' ? 'email' : n === 'name' || n === 'message' ? 'write' : ''); }} onBlur={() => { const q = world.current?.momo; if (q && (q.mood === 'email' || q.mood === 'write')) feel(''); }}><Form reason={reason} setReason={(r) => { setReason(r); if (world.current?.momo.out) world.current.momo.poke(); }} tell={(s) => { feel(s, s === 'sending' ? 0 : 7000); if (s === 'sent') snd.current?.fx('done', 0.9); }} /></div>
          <p className="foot">Founded by <a href="https://ezken.netlify.app" target="_blank" rel="noreferrer">Rifat Ashhab Bin Sharif</a>. Nature recordings by <a href="https://bigsoundbank.com" target="_blank" rel="noreferrer">Joseph Sardin</a>.</p>
        </section>
      </main>
      {index && <Index kind={kind} close={() => setIndex(false)} open={(id, from) => { setOpen({ id, from, list: ALL }); snd.current?.fx('needle', 0.35); }} />}
      {open && <Case {...open} go={(id) => { setOpen({ ...open, id, from: null }); snd.current?.note(0, 0.4); }} close={() => setOpen(null)} loud={(v) => snd.current?.duck(v)} />}
      <div ref={hey} className="hey" aria-hidden="true" />
      <div ref={cur} className="cur" aria-hidden="true"><span /></div>
    </div>
  );
}
