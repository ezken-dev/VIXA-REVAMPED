'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { KINDS, thumb, type Kind } from '@/lib/works';
import { ALL, type Entry } from '@/lib/inside';
import { Arrow, Btn, Roll, Title } from './bits';

export interface Rect { x: number; y: number; w: number; h: number }
const EASE = 'cubic-bezier(.16,1,.3,1)', calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One work, opened. The picture grows out of the place it was clicked. */
export function Case({ id, from, list, go, close, loud }: { id: string; from: Rect | null; list: Entry[]; go: (id: string) => void; close: () => void; loud: (v: boolean) => void }) {
  const box = useRef<HTMLDialogElement>(null), pic = useRef<HTMLDivElement>(null), i = Math.max(0, list.findIndex((w) => w.id === id)), w = list[i], next = list[(i + 1) % list.length], first = useRef(true);
  useEffect(() => { const d = box.current!; d.showModal(); return () => d.close(); }, []);
  useEffect(() => {
    const el = pic.current!, r = el.getBoundingClientRect(); box.current!.scrollTop = 0; if (calm()) return;
    if (first.current && from) el.animate([{ transform: `translate(${from.x + from.w / 2 - r.x - r.width / 2}px,${from.y + from.h / 2 - r.y - r.height / 2}px) scale(${from.w / r.width},${from.h / r.height})`, borderRadius: '2px' }, { transform: 'none' }], { duration: 1100, easing: EASE });
    else el.animate([{ clipPath: 'inset(100% 0 0 0)', transform: 'translateY(60px) scale(1.06)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], { duration: 1000, easing: EASE });
    first.current = false; if (!w.film) loud(false);
  }, [id, from]);
  const leave = () => { if (calm()) return close(); box.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }).onfinish = close; };
  const step = (d: number) => go(list[(i + d + list.length) % list.length].id);
  return (
    <dialog ref={box} className="case" aria-label={w.title} onCancel={(e) => { e.preventDefault(); leave(); }} onKeyDown={(e) => { if ((e.target as HTMLElement).tagName === 'VIDEO') return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}>
      <div className={`sheet ${w.w < w.h ? 'tall' : ''}`} onClick={(e) => e.target === e.currentTarget && leave()}>
        <div className="about" key={id}><p className="kind">{w.kind}</p><h2>{w.title}</h2><p className="what">{w.text}</p><p className="made">{w.made}</p>{w.link && <Btn href={w.link} blank>{w.link.includes('youtu') ? 'Watch it' : w.kind === 'Games and apps' && !w.link.includes('proof') ? 'Play it' : 'Visit it'}</Btn>}</div>
        <div ref={pic} className="pic" style={{ aspectRatio: `${w.w}/${w.h}`, '--r': w.w / w.h } as CSSProperties}>{w.film ? <video key={id} src={w.film} poster={w.src} controls autoPlay playsInline onPlay={() => loud(true)} onPause={() => loud(false)} /> : <img key={id} src={w.src} alt={`${w.title}, a picture of the work`} />}</div>
      </div>
      <button className="next" onClick={() => step(1)}><span>Next</span><b><Roll>{next.title}</Roll></b><Arrow /></button>
      <button className="x" data-mag onClick={leave}><Roll>Close</Roll></button>
    </dialog>
  );
}

/** Every work as a list, floating in the water. The one you point at hangs beside it. */
export function Index({ kind: k0, open, close }: { kind: Kind | ''; open: (id: string, r: Rect | null) => void; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), pic = useRef<HTMLDivElement>(null), [kind, setKind] = useState<Kind | ''>(k0), list = ALL.filter((w) => !kind || w.kind === kind), [over, setOver] = useState(list[0].id), w = list.find((q) => q.id === over) ?? list[0];
  useEffect(() => { const d = box.current!; d.showModal(); return () => d.close(); }, []);
  const leave = () => { if (calm()) return close(); box.current!.animate([{ clipPath: 'inset(0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: 520, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' }).onfinish = close; };
  const show = (id: string, el: Element | null) => { const r = el?.getBoundingClientRect(); open(id, r?.width ? { x: r.x, y: r.y, w: r.width, h: r.height } : null); };
  return (
    <dialog ref={box} className="index" aria-label="All works" onCancel={(e) => { e.preventDefault(); leave(); }}>
      <div className="fizz" aria-hidden="true">{Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, '--s': `${6 + ((i * 7) % 16)}px`, '--d': `${9 + ((i * 5) % 9)}s`, '--o': `${-i * 1.7}s` } as CSSProperties} />)}</div>
      <Title live={false} text="*Everything* / we’ve made" />
      <div className="picks" role="group" aria-label="Show only">{['' as const, ...KINDS].map((k) => <button className="liq" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}><span>{k || 'Everything'} <sup>{k ? ALL.filter((q) => q.kind === k).length : ALL.length}</sup></span></button>)}</div>
      <div className="shelf">
        <ul key={kind}>{list.map((q, i) => <li key={q.id} style={{ '--i': Math.min(i, 14) } as CSSProperties}><button className={`liq ${q.id === w.id ? 'at' : ''}`} onPointerEnter={(e) => e.pointerType === 'mouse' && setOver(q.id)} onFocus={() => setOver(q.id)} onClick={(e) => show(q.id, innerWidth > 1000 ? pic.current : e.currentTarget.querySelector('img'))}><img src={thumb(q.id)} alt="" loading="lazy" /><b>{q.title}</b><span>{q.kind}</span><Arrow /></button></li>)}</ul>
        <div className="stage" aria-hidden="true"><div className="sway" key={w.id}><div ref={pic} className="frame" style={{ aspectRatio: `${w.w}/${w.h}`, '--r': w.w / w.h } as CSSProperties} onClick={() => show(w.id, pic.current)}><img src={w.src} alt="" /></div><p>{w.text}</p></div></div>
      </div>
      <button className="x" data-mag onClick={leave}><Roll>Close</Roll></button>
    </dialog>
  );
}
