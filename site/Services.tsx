'use client';
import type { CSSProperties, PointerEvent, MouseEvent } from 'react';
import { FAQ, PLANS, PLAN_NOTE, SERVICES, STEPS } from '@/lib/content';
import { Btn, Title } from './bits';

/** One of our own works stands for each service: picture, and a moving one where there is one */
const SHOW = [{ src: '/work/ni-site.webp', r: 1200 / 724 }, { src: '/work/film-hermann.webp', film: '/loop/hermann.mp4', r: 9 / 16 }, { src: '/work/animated-music-teaser.webp', r: 16 / 9 }, { src: '/work/clientops-desk.webp', r: 1.5 }, { src: '/work/no-rush.webp', film: '/loop/no-rush.mp4', r: 16 / 9 }];
const v = (o: Record<string, string | number>) => o as CSSProperties;
const tilt = (e: PointerEvent<HTMLElement>) => { if (e.pointerType !== 'mouse') return; const el = e.currentTarget, r = el.getBoundingClientRect(); el.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`); el.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 10}deg`); }, rest = (e: PointerEvent<HTMLElement>) => { e.currentTarget.style.removeProperty('--rx'); e.currentTarget.style.removeProperty('--ry'); };

export default function Services({ dive, start }: { dive: (i: number) => void; start: (reason?: string) => (e?: MouseEvent) => void }) {
  return (
    <>
      <div className="tide" aria-hidden="true" />
      <div className="wide">
        <header className="head"><Title live={false} text="*What we* / make" /><p>Five things, all made in house. Scroll down, or dive into one.</p></header>
        <ul className="acts">{SERVICES.map((s, i) => <li key={s.name} data-p style={v({ '--side': i % 2 ? -1 : 1 })}>
          <div className="tell"><h3>{s.name}</h3><p>{s.line}</p><Btn onClick={() => dive(i)}>See our work</Btn></div>
          <button className="show" tabIndex={-1} aria-hidden="true" onPointerMove={tilt} onPointerLeave={rest} onClick={() => dive(i)} style={v({ '--r': SHOW[i].r })}><span className="frame">{SHOW[i].film ? <video src={SHOW[i].film} poster={SHOW[i].src} muted loop playsInline preload="none" /> : <img src={SHOW[i].src} alt="" loading="lazy" />}</span></button>
        </li>)}</ul>
        <div className="flow" data-p><Title live={false} text="*From first call* / to launch" /><ol>{STEPS.map((s, i) => <li key={s.title} style={v({ '--i': i })}><span className="orb"><i /><b>{s.when}</b></span><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol></div>
        <div data-in><Title live={false} text="*One price,* / agreed first" /></div>
        <div className="plans">{PLANS.map((p, i) => <article key={p.name} className="plan" data-in style={v({ '--i': i })}><div className="glass" onPointerMove={tilt} onPointerLeave={rest}><h3>{p.name}</h3><p>{p.who}</p><ul>{p.points.map((x) => <li key={x}>{x}</li>)}</ul><Btn href="#contact" onClick={start(p.reason)}>{p.price || 'Ask for a quote'}</Btn></div></article>)}</div>
        <p className="fine" data-in>{PLAN_NOTE}</p>
        <div className="faq" data-in>{FAQ.map((f) => <details key={f.q} name="faq"><summary>{f.q}<i /></summary><p>{f.a}</p></details>)}</div>
        <div className="last" data-in><Title live={false} text="*Got something* / in mind?" /><Btn href="#contact" onClick={start()}>Start a project</Btn></div>
      </div>
    </>
  );
}
