'use client';

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {isLite} from '@/lib/perf';
import {track} from '@/lib/track';
import {
  ArrowUpRight,
  ChevronDown,
  Clapperboard,
  Cpu,
  Mail,
  MessageCircle,
  MonitorSmartphone,
  Search,
  Server,
} from 'lucide-react';
import {
  CHANNELS,
  CHANNEL_STARTS,
  scrollToChannel,
  smoothScrollToY,
  type ChannelId,
} from '@/lib/story';
import {
  CONTACT_EMAIL,
  FAQ_ITEMS,
  PRICING_NOTE,
  PRICING_PLANS,
  PROCESS_STEPS,
  SERVICES,
  WHATSAPP_NUMBER,
  emailHref,
  whatsappHref,
  type ServiceItem,
} from '@/lib/site-content';

interface CrtChannelsProps {
  /** Stage 6 normalised progress (0 → 1): CRT zoom, static, screen lock at 0.5 */
  stage6ProgressRef: React.MutableRefObject<number>;
  /** Channel time in viewport heights from the CRT lock point (can be negative) */
  channelTimeRef: React.MutableRefObject<number>;
}

const LEFT_BAR_HEIGHTS = [430, 360, 288, 216, 156];
const RIGHT_BAR_HEIGHTS = [156, 216, 288, 360, 430];
const LAST = CHANNELS.length - 1;
/** Viewport heights of scroll for a channel change (fade + CRT squash). */
const SWITCH = 0.16;
/** Viewport heights of scroll over which a channel's content builds in. */
const REVEAL = 0.6;

function clamp01(v: number) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function smoothstep(t: number) {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}
function easeOutCubic(t: number) {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

/** Writes a style only when its value changes, to keep per-frame work tiny. */
const styleCache = new WeakMap<HTMLElement, Record<string, string>>();
function setStyle(el: HTMLElement | null, prop: string, val: string) {
  if (!el) return;
  let c = styleCache.get(el);
  if (!c) {
    c = {};
    styleCache.set(el, c);
  }
  if (c[prop] === val) return;
  c[prop] = val;
  el.style.setProperty(prop, val);
}

const SERVICE_ICONS: Record<ServiceItem['icon'], React.ElementType> = {
  web: MonitorSmartphone,
  video: Clapperboard,
  ai: Cpu,
  server: Server,
};

const CHROMA_TEXT =
  '-1px 0 rgba(255,0,80,0.22), 1px 0 rgba(0,210,255,0.28), 0 4px 28px rgba(0,0,0,0.65)';

function Eyebrow({children}: {children: React.ReactNode}) {
  return (
    <div
      data-r="0"
      className="inline-flex items-center justify-center h-9 px-4 bg-[#00d2ff]/10 border border-[#00d2ff]/40 rounded-full font-mono text-[11px] sm:text-xs tracking-[0.2em] uppercase text-[#7ce8ff] shadow-[0_0_20px_rgba(0,210,255,0.2)]"
    >
      {children}
    </div>
  );
}

function Headline({
  lead,
  accent,
  className = '',
}: {
  lead: string;
  accent: string;
  className?: string;
}) {
  return (
    <h2
      data-r="1"
      style={{textShadow: CHROMA_TEXT}}
      className={`mt-4 font-sans font-extrabold tracking-[-0.03em] text-white text-[clamp(1.75rem,3.6vw,3.4rem)] leading-[1.08] ${className}`}
    >
      {lead}{' '}
      <span className="font-serif italic font-normal text-[#7ce8ff]">
        {accent}
      </span>
    </h2>
  );
}

export default function CrtChannels({
  stage6ProgressRef,
  channelTimeRef,
}: CrtChannelsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const staticFlashRef = useRef<HTMLDivElement | null>(null);
  const grainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rollBarRef = useRef<HTMLDivElement | null>(null);
  const lightBarsWrapRef = useRef<HTMLDivElement | null>(null);
  const radialGlowRef = useRef<HTMLDivElement | null>(null);
  const osdRef = useRef<HTMLDivElement | null>(null);
  const osdChRef = useRef<HTMLSpanElement | null>(null);
  const osdLabelRef = useRef<HTMLSpanElement | null>(null);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const revealItemsRef = useRef<HTMLElement[][]>([]);

  // Process scene refs
  const lineHRef = useRef<HTMLDivElement | null>(null);
  const lineVRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const nodeRefsM = useRef<(HTMLDivElement | null)[]>([]);
  const stepRefsM = useRef<(HTMLDivElement | null)[]>([]);

  const progressRef = useRef<HTMLDivElement | null>(null);
  const nextLabelRef = useRef<HTMLSpanElement | null>(null);
  const segFillRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [openId, setOpenId] = useState<string | null>('faq-1');
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const filteredFaq = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_ITEMS;
    return FAQ_ITEMS.filter(
      (i) =>
        i.question.toLowerCase().includes(q) ||
        i.answer.toLowerCase().includes(q)
    );
  }, [query]);

  // Collect the reveal targets of each channel (ordered by data-r)
  useEffect(() => {
    revealItemsRef.current = panelRefs.current.map((panel) => {
      if (!panel) return [];
      const els = Array.from(panel.querySelectorAll<HTMLElement>('[data-r]'));
      return els.sort(
        (a, b) => Number(a.dataset.r || 0) - Number(b.dataset.r || 0)
      );
    });
  }, [filteredFaq.length]);

  // One rAF loop: CRT power-on, channel switching, scroll-scrubbed reveals
  useEffect(() => {
    let rafId = 0;
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const canvas = grainCanvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    if (canvas) {
      canvas.width = 160;
      canvas.height = 160;
    }
    const imgData = ctx ? ctx.createImageData(160, 160) : null;
    const buf32 = imgData ? new Uint32Array(imgData.data.buffer) : null;

    let lastActive = -1;
    let grainTick = 0;

    const loop = () => {
      rafId = requestAnimationFrame(loop);
      const p6 = stage6ProgressRef.current;
      const t = channelTimeRef.current;
      const root = containerRef.current;
      if (!root) return;

      // CRT power-on (same timing as the original FAQ screen)
      if (p6 < 0.41) {
        setStyle(root, 'opacity', '0');
        setStyle(root, 'visibility', 'hidden');
        setStyle(root, 'pointer-events', 'none');
        return;
      }
      const screenAlpha = clamp01((p6 - 0.43) / 0.06);
      setStyle(root, 'visibility', 'visible');
      setStyle(root, 'opacity', screenAlpha.toFixed(3));
      const interactive = p6 >= 0.48;
      setStyle(root, 'pointer-events', interactive ? 'auto' : 'none');

      // Light bars and glow power on with the screen
      const powerOn = reduced ? 1 : easeOutCubic(clamp01((p6 - 0.47) / 0.05));
      setStyle(lightBarsWrapRef.current, 'opacity', powerOn.toFixed(3));
      setStyle(
        lightBarsWrapRef.current,
        'transform',
        `scaleY(${(0.6 + 0.4 * powerOn).toFixed(3)})`
      );
      setStyle(radialGlowRef.current, 'opacity', powerOn.toFixed(3));

      // Static: entry burst + a burst at every channel change
      const entrySpike =
        p6 >= 0.41 && p6 <= 0.51 ? Math.sin(((p6 - 0.41) / 0.1) * Math.PI) : 0;
      let switchSpike = 0;
      for (let i = 1; i < CHANNELS.length; i++) {
        const d = Math.abs(t - CHANNEL_STARTS[i]);
        if (d < SWITCH) {
          const k = Math.cos((d / SWITCH) * (Math.PI / 2));
          switchSpike = Math.max(switchSpike, k * k);
        }
      }
      const spike = reduced ? 0 : Math.max(entrySpike, switchSpike * 0.85);
      setStyle(staticFlashRef.current, 'opacity', (spike * 0.6).toFixed(3));
      if (canvas) {
        setStyle(canvas, 'opacity', (0.035 + spike * 0.2).toFixed(3));
      }

      // Active channel
      let active = 0;
      for (let i = 0; i < CHANNELS.length; i++) {
        if (t >= CHANNEL_STARTS[i]) active = i;
      }

      for (let i = 0; i < CHANNELS.length; i++) {
        const panel = panelRefs.current[i];
        if (!panel) continue;
        const start = CHANNEL_STARTS[i];
        const end = i === LAST ? Infinity : start + CHANNELS[i].len;

        // Panel visibility: cut on the static burst, CRT squash in and out
        let op: number;
        let sy = 1;
        let sx = 1;
        if (i === 0) {
          const outT = clamp01((t - (end - SWITCH)) / SWITCH);
          op = 1 - outT;
          const inE = easeOutCubic(clamp01((t + 0.06) / 0.2));
          sy = 0.04 + 0.96 * inE;
          sx = 1 + 0.05 * (1 - inE);
          sy *= 1 - 0.96 * outT * outT;
        } else {
          const inT = clamp01((t - start) / SWITCH);
          const outT = i === LAST ? 0 : clamp01((t - (end - SWITCH)) / SWITCH);
          op = Math.min(inT, 1 - outT);
          const inE = easeOutCubic(clamp01((t - start) / 0.22));
          sy = (0.04 + 0.96 * inE) * (1 - 0.96 * outT * outT);
          sx = 1 + 0.05 * (1 - inE);
        }
        if (reduced) {
          sy = 1;
          sx = 1;
          op = i === active ? 1 : 0;
        }

        setStyle(panel, 'opacity', op.toFixed(3));
        setStyle(panel, 'visibility', op < 0.01 ? 'hidden' : 'visible');
        setStyle(
          panel,
          'transform',
          sy > 0.999 && sx < 1.0001
            ? 'none'
            : `scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
        );
        setStyle(
          panel,
          'pointer-events',
          interactive && op > 0.9 ? 'auto' : 'none'
        );
        if (op < 0.01) continue;

        // Scroll-scrubbed reveal of the channel's items, in reading order
        const r =
          i === 0
            ? clamp01((t + 0.05) / REVEAL)
            : clamp01((t - start - 0.04) / REVEAL);
        const items = revealItemsRef.current[i] || [];
        const n = items.length;
        const stepDelay = n > 1 ? Math.min(0.09, 0.6 / (n - 1)) : 0;
        for (let j = 0; j < n; j++) {
          const q = reduced
            ? 1
            : smoothstep((r - j * stepDelay) / 0.4);
          const el = items[j];
          setStyle(el, 'opacity', q.toFixed(3));
          setStyle(
            el,
            'transform',
            q > 0.999 ? 'none' : `translate3d(0, ${((1 - q) * 26).toFixed(1)}px, 0)`
          );
        }

        // How a project runs: the signal line travels step to step
        if (CHANNELS[i].id === 'process') {
          const lineP = reduced ? 1 : smoothstep((r - 0.15) / 0.75);
          setStyle(lineHRef.current, 'transform', `scaleX(${lineP.toFixed(4)})`);
          setStyle(lineVRef.current, 'transform', `scaleY(${lineP.toFixed(4)})`);
          const steps = PROCESS_STEPS.length;
          for (let k = 0; k < steps; k++) {
            const at = steps > 1 ? k / (steps - 1) : 0;
            const on = String(lineP >= at - 0.001);
            const q = reduced ? 1 : smoothstep((lineP - at + 0.18) / 0.22);
            const cardOp = (0.18 + 0.82 * q).toFixed(3);
            const cardTf =
              q > 0.999 ? 'none' : `translate3d(0, ${((1 - q) * 18).toFixed(1)}px, 0)`;
            for (const node of [nodeRefs.current[k], nodeRefsM.current[k]]) {
              if (node && node.dataset.on !== on) node.dataset.on = on;
            }
            for (const card of [stepRefs.current[k], stepRefsM.current[k]]) {
              setStyle(card, 'opacity', cardOp);
              setStyle(card, 'transform', cardTf);
            }
          }
        }
      }

      // On-screen display: channel number, like an old TV
      if (active !== lastActive) {
        lastActive = active;
        if (osdChRef.current) {
          osdChRef.current.textContent = `CH ${String(active + 1).padStart(2, '0')}`;
        }
        if (osdLabelRef.current) {
          osdLabelRef.current.textContent = CHANNELS[active].label;
        }
        if (nextLabelRef.current) {
          nextLabelRef.current.textContent =
            active < LAST
              ? `${active + 1}/${CHANNELS.length} · Next: ${CHANNELS[active + 1].label} ↓`
              : `${CHANNELS.length}/${CHANNELS.length} · End of the tour`;
        }
        const dial = dialRef.current;
        if (dial) {
          dial.querySelectorAll<HTMLElement>('[data-ch]').forEach((b) => {
            const on = Number(b.dataset.ch) === active;
            b.dataset.active = String(on);
            if (on) b.setAttribute('aria-current', 'true');
            else b.removeAttribute('aria-current');
          });
        }
      }
      const sinceStart = t - CHANNEL_STARTS[active];
      const osdOp =
        active === 0 && t < 0
          ? 0
          : 0.45 + 0.55 * (1 - smoothstep((sinceStart - 0.5) / 0.3));
      setStyle(osdRef.current, 'opacity', (osdOp * screenAlpha).toFixed(3));
      setStyle(dialRef.current, 'opacity', (screenAlpha * powerOn).toFixed(3));

      // Progress strip: where you are and what comes next
      setStyle(progressRef.current, 'opacity', (screenAlpha * powerOn).toFixed(3));
      for (let i = 0; i < CHANNELS.length; i++) {
        const fill =
          i < active
            ? 1
            : i > active
            ? 0
            : clamp01((t - CHANNEL_STARTS[i]) / Math.max(0.01, CHANNELS[i].len - 0.3));
        setStyle(segFillRefs.current[i], 'transform', `scaleX(${fill.toFixed(3)})`);
      }

      // Phosphor roll bar and static snow (snow refreshed every other frame)
      if (!reduced && rollBarRef.current) {
        const cycle = ((performance.now() % 6000) / 6000) * 120 - 15;
        setStyle(
          rollBarRef.current,
          'transform',
          `translate3d(0, ${cycle.toFixed(2)}%, 0)`
        );
      }
      // Static snow, refreshed every 2nd frame. Phones skip it entirely: a full-screen blended layer for a 3.5%
      // grain is not worth the GPU time there.
      grainTick = (grainTick + 1) % 2;
      const lite = isLite();
      if (canvas) setStyle(canvas, 'display', lite ? 'none' : 'block');
      if (!lite && !reduced && grainTick === 0 && ctx && imgData && buf32) {
        for (let i = 0; i < buf32.length; i++) {
          const v = (Math.random() * 255) | 0;
          buf32[i] =
            (255 << 24) | (v << 16) | (((v * 0.96) | 0) << 8) | ((v * 0.78) | 0);
        }
        ctx.putImageData(imgData, 0, 0);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [stage6ProgressRef, channelTimeRef]);

  const panelClass =
    'absolute inset-0 flex flex-col items-center justify-center px-4 sm:px-10 pt-20 pb-16 sm:pt-24 sm:pb-20 origin-center will-change-transform';

  const setPanelRef = (i: number) => (el: HTMLDivElement | null) => {
    panelRefs.current[i] = el;
  };

  return (
    <div
      ref={containerRef}
      style={{opacity: 0, visibility: 'hidden', pointerEvents: 'none'}}
      className="z-30 absolute inset-0 bg-[#04060a] flex items-center justify-center select-none"
    >
      {/* Curved CRT monitor bezel */}
      <div
        style={{
          boxShadow:
            'inset 0 0 90px rgba(0,0,0,0.95), inset 0 0 25px rgba(0,210,255,0.18), 0 0 0 12px #05070c',
        }}
        className="relative w-[calc(100%-16px)] h-[calc(100%-16px)] md:w-[calc(100%-32px)] md:h-[calc(100%-32px)] m-2 md:m-4 rounded-[36px] md:rounded-[48px] overflow-hidden border border-white/10 bg-[#06080d]"
      >
        {/* Top phosphor spill */}
        <div
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 68% 100% at 50% 0%, rgba(0, 210, 255, 0.18) 0%, transparent 100%)',
          }}
          className="absolute inset-x-0 top-0 h-40 pointer-events-none z-[1]"
        />
        {/* Central radial glow */}
        <div
          ref={radialGlowRef}
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 50% 50% at 50% 50%, #0c2636 0%, #06080d 100%)',
          }}
          className="absolute left-1/2 -translate-x-1/2 top-[8%] w-[min(740px,90vw)] h-[85%] pointer-events-none z-[1] rounded-full blur-2xl"
        />
        {/* Stepped light bars */}
        <div
          ref={lightBarsWrapRef}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[58%] z-[2] flex items-start justify-between pointer-events-none origin-top overflow-hidden px-2 sm:px-6"
        >
          {[LEFT_BAR_HEIGHTS, RIGHT_BAR_HEIGHTS].map((set, side) => (
            <div key={side} className="flex items-start gap-[0.5vw]">
              {set.map((h, i) => (
                <div
                  key={i}
                  style={{
                    width: 'min(5vw, 88px)',
                    height: `${(h / 655) * 100}%`,
                    minHeight: `${h * 0.5}px`,
                    background:
                      'linear-gradient(180deg, rgba(0, 210, 255, 0.16) 0%, rgba(16, 185, 129, 0.06) 62%, transparent 100%)',
                    borderLeft: '1px solid rgba(0, 210, 255, 0.07)',
                    borderRight: '1px solid rgba(0, 210, 255, 0.07)',
                  }}
                />
              ))}
            </div>
          ))}
        </div>

        {/* On-screen channel display */}
        <div
          ref={osdRef}
          aria-hidden="true"
          style={{opacity: 0}}
          className="hidden sm:block absolute z-20 bottom-7 left-9 font-mono text-[#7ce8ff] tracking-[0.18em] uppercase pointer-events-none"
        >
          <span
            ref={osdChRef}
            style={{textShadow: '0 0 12px rgba(0,210,255,0.6)'}}
            className="text-lg sm:text-2xl"
          >
            CH 01
          </span>
          <span
            ref={osdLabelRef}
            className="ml-3 text-[10px] sm:text-xs text-[#7ce8ff]/80"
          >
            {CHANNELS[0].label}
          </span>
        </div>

        {/* Progress strip: tap a segment to jump to that channel */}
        <div
          ref={progressRef}
          style={{opacity: 0}}
          className="absolute z-20 bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1"
        >
          <span
            ref={nextLabelRef}
            aria-live="polite"
            className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-white/60 whitespace-nowrap"
          >
            {`1/${CHANNELS.length} · Next: ${CHANNELS[1].label} ↓`}
          </span>
          <div className="flex items-center gap-1.5">
            {CHANNELS.map((ch, i) => (
              <button
                key={ch.id}
                type="button"
                aria-label={`Go to ${ch.label}`}
                onClick={() => scrollToChannel(ch.id as ChannelId)}
                className="py-2 cursor-pointer"
              >
                <span className="relative block h-1.5 w-8 sm:w-12 rounded-full bg-white/15 overflow-hidden">
                  <span
                    ref={(el) => {
                      segFillRefs.current[i] = el;
                    }}
                    style={{transform: 'scaleX(0)'}}
                    className="absolute inset-0 bg-[#00d2ff] origin-left rounded-full"
                  />
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Channel dial: jump between channels */}
        <div
          ref={dialRef}
          style={{opacity: 0}}
          className="hidden sm:flex absolute z-20 right-6 md:right-9 top-1/2 -translate-y-1/2 flex-col items-end gap-3"
        >
          <span className="sr-only">Channels</span>
          {CHANNELS.map((ch, i) => (
            <button
              key={ch.id}
              type="button"
              data-ch={i}
              data-active={i === 0 ? 'true' : 'false'}
              onClick={() => scrollToChannel(ch.id as ChannelId)}
              className="group flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] uppercase text-white/40 hover:text-white/80 data-[active=true]:text-[#7ce8ff] transition-colors duration-200 cursor-pointer"
            >
              <span className="opacity-0 group-hover:opacity-100 group-data-[active=true]:opacity-100 transition-opacity duration-200">
                {ch.label}
              </span>
              <span>{String(i + 1).padStart(2, '0')}</span>
            </button>
          ))}
        </div>

        {/* ── Channel panels ───────────────────────────────────────────── */}
        <div className="absolute inset-0 z-10">
          {/* CH 01 — Services */}
          <section
            ref={setPanelRef(0)}
            aria-labelledby="ch-services"
            style={{opacity: 0, visibility: 'hidden'}}
            className={panelClass}
          >
            <div className="w-full max-w-[1180px] flex flex-col items-center text-center">
              <Eyebrow>06 // Services</Eyebrow>
              <span id="ch-services" className="sr-only">
                Services
              </span>
              <Headline lead="Four channels," accent="one team." />
              <p
                data-r="2"
                className="mt-3 max-w-[52ch] font-sans text-sm sm:text-base text-white/70 leading-relaxed"
              >
                Pick one, or run them together. Every service has a fixed scope.
              </p>
              <div className="mt-6 sm:mt-10 w-full grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-left">
                {SERVICES.map((svc, i) => {
                  const Icon = SERVICE_ICONS[svc.icon];
                  return (
                    <article
                      key={svc.ch}
                      data-r={3 + i}
                      className="rounded-2xl bg-[#0d131d]/90 border border-white/10 hover:border-[#00d2ff]/45 transition-colors duration-200 p-4 sm:p-6 flex flex-col gap-2 sm:gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.18em] text-[#7ce8ff]">
                          {svc.ch}
                        </span>
                        <Icon
                          aria-hidden="true"
                          className="w-4 h-4 sm:w-5 sm:h-5 text-[#7ce8ff]/80 stroke-[1.5]"
                        />
                      </div>
                      <h3 className="font-sans font-semibold text-white text-base sm:text-xl leading-snug">
                        {svc.title}
                      </h3>
                      <p className="font-sans text-xs sm:text-sm text-white/65 leading-relaxed line-clamp-4 sm:line-clamp-none">
                        {svc.line}
                      </p>
                      <ul className="hidden md:flex flex-col gap-1.5 mt-1 pt-3 border-t border-white/10 font-sans text-[13px] text-white/80">
                        {svc.points.map((p) => (
                          <li key={p}>{p}</li>
                        ))}
                      </ul>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* CH 02 — How a project runs */}
          <section
            ref={setPanelRef(1)}
            aria-labelledby="ch-process"
            style={{opacity: 0, visibility: 'hidden'}}
            className={panelClass}
          >
            <div className="w-full max-w-[1180px] flex flex-col items-center text-center">
              <Eyebrow>07 // How a project runs</Eyebrow>
              <span id="ch-process" className="sr-only">
                How a project runs
              </span>
              <Headline lead="From first call" accent="to launch." />
              <p
                data-r="2"
                className="mt-3 max-w-[52ch] font-sans text-sm sm:text-base text-white/70 leading-relaxed"
              >
                Live in 7 to 45 days, depending on the package.
              </p>

              {/* Desktop: horizontal signal line */}
              <div className="hidden md:block relative w-full mt-14">
                <div className="absolute left-[12.5%] right-[12.5%] top-[11px] h-px bg-white/12" />
                <div
                  ref={lineHRef}
                  style={{transform: 'scaleX(0)'}}
                  className="absolute left-[12.5%] right-[12.5%] top-[11px] h-px bg-[#00d2ff] origin-left shadow-[0_0_10px_#00d2ff]"
                />
                <div className="grid grid-cols-4 gap-6">
                  {PROCESS_STEPS.map((step, k) => (
                    <div key={step.n} className="flex flex-col items-center text-center">
                      <div
                        ref={(el) => {
                          nodeRefs.current[k] = el;
                        }}
                        data-on="false"
                        className="relative z-10 w-[23px] h-[23px] rounded-full border border-white/25 bg-[#06080d] data-[on=true]:border-[#00d2ff] data-[on=true]:bg-[#00d2ff] data-[on=true]:shadow-[0_0_16px_rgba(0,210,255,0.7)] transition-[background-color,border-color,box-shadow] duration-200"
                      />
                      <div
                        ref={(el) => {
                          stepRefs.current[k] = el;
                        }}
                        style={{opacity: 0.18}}
                        className="mt-6 flex flex-col items-center gap-2 max-w-[24ch]"
                      >
                        <span className="font-mono text-[11px] tracking-[0.18em] uppercase text-[#7ce8ff]">
                          {step.n} · {step.when}
                        </span>
                        <h3 className="font-sans font-semibold text-white text-xl">
                          {step.title}
                        </h3>
                        <p className="font-sans text-sm text-white/65 leading-relaxed">
                          {step.body}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Phone: vertical signal line */}
              <div className="md:hidden relative w-full mt-7 text-left">
                <div className="absolute left-[11px] top-2 bottom-2 w-px bg-white/12" />
                <div
                  ref={lineVRef}
                  style={{transform: 'scaleY(0)'}}
                  className="absolute left-[11px] top-2 bottom-2 w-px bg-[#00d2ff] origin-top shadow-[0_0_10px_#00d2ff]"
                />
                <ol className="flex flex-col gap-5">
                  {PROCESS_STEPS.map((step, k) => (
                    <li key={step.n} className="relative pl-10">
                      <div
                        ref={(el) => {
                          nodeRefsM.current[k] = el;
                        }}
                        data-on="false"
                        className="absolute left-0 top-0.5 w-[23px] h-[23px] rounded-full border border-white/25 bg-[#06080d] data-[on=true]:border-[#00d2ff] data-[on=true]:bg-[#00d2ff] data-[on=true]:shadow-[0_0_16px_rgba(0,210,255,0.7)] transition-[background-color,border-color,box-shadow] duration-200"
                      />
                      <div
                        ref={(el) => {
                          stepRefsM.current[k] = el;
                        }}
                        style={{opacity: 0.18}}
                      >
                        <span className="font-mono text-[10px] tracking-[0.18em] uppercase text-[#7ce8ff]">
                          {step.n} · {step.when}
                        </span>
                        <h3 className="mt-0.5 font-sans font-semibold text-white text-base">
                          {step.title}
                        </h3>
                        <p className="font-sans text-[13px] text-white/65 leading-snug">
                          {step.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          {/* CH 03 — Pricing */}
          <section
            ref={setPanelRef(2)}
            aria-labelledby="ch-pricing"
            style={{opacity: 0, visibility: 'hidden'}}
            className={panelClass}
          >
            <div className="w-full max-w-[1080px] flex flex-col items-center text-center">
              <Eyebrow>08 // Pricing</Eyebrow>
              <span id="ch-pricing" className="sr-only">
                Pricing
              </span>
              <Headline lead="Simple packages" accent="to start with." />
              <div className="mt-6 sm:mt-10 w-full grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 text-left">
                {PRICING_PLANS.map((plan, i) => (
                  <article
                    key={plan.name}
                    data-r={2 + i}
                    className={`rounded-2xl p-4 sm:p-6 flex flex-col gap-2 sm:gap-3 border ${
                      plan.featured
                        ? 'bg-[#0b1824]/95 border-[#00d2ff]/55 shadow-[0_0_30px_rgba(0,210,255,0.12)]'
                        : 'bg-[#0d131d]/90 border-white/10'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3 md:flex-col md:items-start md:gap-1">
                      <h3 className="font-sans font-semibold text-white text-lg sm:text-xl">
                        {plan.name}
                      </h3>
                      <div className="font-sans font-semibold text-white text-lg sm:text-[1.9rem] tracking-[-0.02em] tabular-nums">
                        {plan.price || (
                          <span className="text-base sm:text-lg font-medium text-[#7ce8ff]">
                            Ask for a quote
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="font-sans text-xs sm:text-sm text-white/60">
                      {plan.forWho}
                    </p>
                    <ul className="flex flex-wrap md:flex-col gap-x-3 gap-y-1 md:gap-1.5 md:mt-1 md:pt-3 md:border-t border-white/10 font-sans text-xs sm:text-[13.5px] text-white/80">
                      {plan.points.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => scrollToChannel('contact')}
                      className={`hidden md:inline-flex mt-auto items-center justify-center gap-2 rounded-full py-3 text-[13px] font-semibold cursor-pointer transition-colors duration-150 ${
                        plan.featured
                          ? 'bg-white text-[#15241b] hover:bg-[#f2f7f5]'
                          : 'bg-white/[0.06] text-white border border-white/15 hover:border-[#00d2ff]/50'
                      }`}
                    >
                      Start with {plan.name}
                      <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.25]" />
                    </button>
                  </article>
                ))}
              </div>
              <p
                data-r="6"
                className="mt-4 sm:mt-6 font-sans text-xs sm:text-sm text-white/55 max-w-[60ch]"
              >
                {PRICING_NOTE}
              </p>
            </div>
          </section>

          {/* CH 04 — FAQ (moved down from the first CRT screen) */}
          <section
            ref={setPanelRef(3)}
            aria-labelledby="ch-faq"
            style={{opacity: 0, visibility: 'hidden'}}
            className={panelClass}
          >
            <div className="w-full max-w-[880px] h-full flex flex-col items-center text-center min-h-0">
              <Eyebrow>FAQ</Eyebrow>
              <h2
                id="ch-faq"
                data-r="1"
                style={{textShadow: CHROMA_TEXT}}
                className="mt-4 font-sans font-extrabold tracking-[-0.03em] text-white text-[clamp(1.6rem,3.2vw,3rem)] leading-[1.08] max-w-[26ch]"
              >
                Compare any website quote{' '}
                <span className="font-serif italic font-normal text-[#7ce8ff]">
                  with ours.
                </span>
              </h2>
              <div
                data-r="2"
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  border: searchFocused
                    ? '1px solid #00d2ff'
                    : '1px solid rgba(255,255,255,0.16)',
                }}
                className="mt-5 sm:mt-7 w-full max-w-[640px] h-12 sm:h-14 rounded-full px-5 sm:px-6 flex items-center gap-3 transition-colors duration-200 shrink-0"
              >
                <Search className="w-5 h-5 text-[#7ce8ff]/80 shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  placeholder="Search for your queries"
                  aria-label="Search the FAQ"
                  className="w-full bg-transparent text-white placeholder:text-white/45 font-sans font-light text-[15px] focus:outline-none"
                />
              </div>
              <div
                data-r="3"
                data-lenis-prevent
                className="mt-4 sm:mt-6 w-full flex flex-col gap-2.5 sm:gap-3 overflow-y-auto overscroll-contain min-h-0 text-left pb-2"
              >
                {filteredFaq.length === 0 ? (
                  <div className="w-full py-8 px-6 text-center font-sans text-white/70 rounded-xl bg-[#10141e]/80 border border-white/10">
                    No questions match your search.
                  </div>
                ) : (
                  filteredFaq.map((item) => {
                    const isOpen = openId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`w-full rounded-xl bg-[#10141e]/85 border transition-colors duration-200 ${
                          isOpen
                            ? 'border-[#00d2ff]/60'
                            : 'border-white/10 hover:border-[#00d2ff]/45'
                        }`}
                      >
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setOpenId((prev) => (prev === item.id ? null : item.id))
                          }
                          className="w-full min-h-[52px] sm:min-h-[64px] px-4 sm:px-6 flex items-center justify-between gap-4 text-left cursor-pointer"
                        >
                          <span className="font-sans font-medium text-white text-[15px] sm:text-lg leading-snug">
                            {item.question}
                          </span>
                          <span
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border transition-transform duration-300 ${
                              isOpen
                                ? 'rotate-180 bg-[#00d2ff] text-slate-950 border-[#00d2ff]'
                                : 'bg-white/[0.03] text-white/80 border-white/[0.18]'
                            }`}
                          >
                            <ChevronDown className="w-4 h-4 stroke-[2.2]" />
                          </span>
                        </button>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateRows: isOpen ? '1fr' : '0fr',
                            transition:
                              'grid-template-rows 0.32s cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        >
                          <div className="overflow-hidden">
                            <p className="px-4 sm:px-6 pb-4 sm:pb-5 font-sans text-sm sm:text-base text-white/80">
                              {item.answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* CH 05 — Contact */}
          <section
            ref={setPanelRef(4)}
            aria-labelledby="ch-contact"
            style={{opacity: 0, visibility: 'hidden'}}
            className={panelClass}
          >
            <div className="w-full max-w-[880px] flex flex-col items-center text-center">
              <Eyebrow>09 // Contact</Eyebrow>
              <h2
                id="ch-contact"
                data-r="1"
                style={{textShadow: CHROMA_TEXT}}
                className="mt-4 font-sans font-extrabold tracking-[-0.03em] text-white text-[clamp(2rem,4.4vw,4.2rem)] leading-[1.05]"
              >
                Let&apos;s build{' '}
                <span className="font-serif italic font-normal text-[#7ce8ff]">
                  yours.
                </span>
              </h2>
              <p
                data-r="2"
                className="mt-4 max-w-[46ch] font-sans text-sm sm:text-lg text-white/70 leading-relaxed"
              >
                Tell us what you need: a website, a video, an AI assistant or a
                system for your shop. Send us a message and we&apos;ll get back to you with a fixed price.
              </p>
              <div
                data-r="3"
                className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto"
              >
                {/* Shown once WHATSAPP_NUMBER is set in lib/site-content.ts */}
                {WHATSAPP_NUMBER && (
                  <a
                    href={whatsappHref()}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      track('contact_click', {method: 'whatsapp', location: 'contact'})
                    }
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-full bg-white hover:bg-[#f2f7f5] active:scale-[0.98] text-[#15241b] text-sm sm:text-[15px] font-semibold transition-transform duration-150"
                  >
                    <MessageCircle className="w-4 h-4 stroke-[2.25]" aria-hidden="true" />
                    Chat on WhatsApp
                  </a>
                )}
                <a
                  href={emailHref()}
                  onClick={() =>
                    track('contact_click', {method: 'email', location: 'contact'})
                  }
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-full bg-white/[0.06] border border-white/20 hover:border-[#00d2ff]/60 text-white text-sm sm:text-[15px] font-medium transition-colors duration-150"
                >
                  <Mail className="w-4 h-4 stroke-[2]" aria-hidden="true" />
                  {CONTACT_EMAIL}
                </a>
              </div>
              <div
                data-r="4"
                className="mt-12 sm:mt-16 w-full flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-white/40"
              >
                <span>© {new Date().getFullYear()} Vixa</span>
                <button
                  type="button"
                  onClick={() => smoothScrollToY(0)}
                  className="hover:text-white/80 transition-colors cursor-pointer"
                >
                  Back to the meadow ↑
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Static snow */}
        <canvas
          ref={grainCanvasRef}
          aria-hidden="true"
          style={{opacity: 0.035}}
          className="z-30 absolute inset-0 w-full h-full pointer-events-none mix-blend-screen"
        />
        {/* Scanlines */}
        <div
          aria-hidden="true"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent 0px, transparent 2px, rgba(0, 0, 0, 0.28) 3px)',
          }}
          className="z-30 absolute inset-0 pointer-events-none"
        />
        {/* Phosphor roll bar */}
        <div
          ref={rollBarRef}
          aria-hidden="true"
          style={{transform: 'translate3d(0, -15%, 0)'}}
          className="z-30 absolute inset-0 pointer-events-none will-change-transform"
        >
          <div className="h-28 bg-gradient-to-b from-transparent via-[#00d2ff]/[0.045] to-transparent" />
        </div>
        {/* Glass sheen */}
        <div
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(125deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.015) 28%, transparent 52%, rgba(0,210,255,0.03) 100%)',
          }}
          className="z-30 absolute inset-0 pointer-events-none"
        />
        {/* Static burst flash */}
        <div
          ref={staticFlashRef}
          aria-hidden="true"
          style={{opacity: 0}}
          className="z-40 absolute inset-0 bg-[radial-gradient(circle_at_center,#e0f9ff_0%,#00d2ff_45%,#05070e_100%)] mix-blend-screen pointer-events-none"
        />
      </div>
    </div>
  );
}
