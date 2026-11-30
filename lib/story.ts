'use client';

import type Lenis from 'lenis';

/**
 * Scroll geometry for the single sticky story.
 *
 * The original story (meadow → studio → warp → horizon → works → CRT zoom)
 * keeps its exact timing: its progress `s` (0 → 1) always spans
 * STORY_SCROLL_VH viewport heights, whatever is added after it.
 *
 * After the CRT locks full screen, the screen changes "channels":
 * Services → How a project runs → Pricing → FAQ → Contact.
 * Channel time is measured in viewport heights from the CRT lock point.
 */

/** Original 1150dvh track minus one viewport of sticky stage. */
export const STORY_SCROLL_VH = 10.5;

/** `s` at which the CRT screen is fully locked (stage6 progress 0.5). */
export const CRT_LOCK_S = 0.78 + 0.22 * 0.5;

export type ChannelId = 'services' | 'process' | 'pricing' | 'faq' | 'contact';

/** Length of each channel in viewport heights of scroll. */
export const CHANNELS: {id: ChannelId; label: string; len: number}[] = [
  {id: 'services', label: 'Services', len: 1.4},
  {id: 'process', label: 'How it runs', len: 1.8},
  {id: 'pricing', label: 'Pricing', len: 1.4},
  {id: 'faq', label: 'FAQ', len: 1.2},
  {id: 'contact', label: 'Contact', len: 1.0},
];

export const CHANNEL_STARTS: number[] = CHANNELS.reduce<number[]>(
  (acc, ch, i) => {
    acc.push(i === 0 ? 0 : acc[i - 1] + CHANNELS[i - 1].len);
    return acc;
  },
  []
);

export const CHANNELS_TOTAL_VH = CHANNELS.reduce((a, c) => a + c.len, 0);

/** Viewport heights of channel scroll that sit inside the original story. */
const LOCK_TO_STORY_END_VH = (1 - CRT_LOCK_S) * STORY_SCROLL_VH;

/** Extra scroll appended after the original story. */
export const EXTRA_SCROLL_VH = Math.max(
  0,
  CHANNELS_TOTAL_VH - LOCK_TO_STORY_END_VH
);

/** Total height of the sticky track, in dvh units (includes the 100dvh stage). */
export const TRACK_HEIGHT_DVH = Math.round(
  (STORY_SCROLL_VH + EXTRA_SCROLL_VH + 1) * 100
);

/** Channel time (vh from CRT lock) → document scrollY in px. */
export function channelTimeToY(t: number, vh: number): number {
  return (CRT_LOCK_S * STORY_SCROLL_VH + t) * vh;
}

/** Story progress s (0 → 1) → document scrollY in px. */
export function storyToY(s: number, vh: number): number {
  return s * STORY_SCROLL_VH * vh;
}

/** Scroll position where a channel is fully revealed and resting. */
export function channelRestY(id: ChannelId, vh: number): number {
  const i = CHANNELS.findIndex((c) => c.id === id);
  if (i < 0) return 0;
  const restOffset = i === 0 ? 0.95 : Math.min(CHANNELS[i].len - 0.35, 1.05);
  return channelTimeToY(CHANNEL_STARTS[i] + restOffset, vh);
}

// ─── Smooth scroll singleton (Lenis), driven from the story's rAF loop ───

let lenisInstance: Lenis | null = null;

export function setLenis(l: Lenis | null) {
  lenisInstance = l;
}

export function getLenis(): Lenis | null {
  return lenisInstance;
}

/**
 * One "vh" exactly as the track's CSS dvh unit resolved it, so scroll maths
 * and layout agree even while mobile browser bars show or hide.
 */
export function viewportH(): number {
  const el = document.getElementById('hero');
  if (el && el.offsetHeight > 0) {
    return el.offsetHeight / (TRACK_HEIGHT_DVH / 100);
  }
  return window.innerHeight;
}

export function smoothScrollToY(y: number, immediate = false) {
  const l = lenisInstance;
  if (l) {
    l.scrollTo(y, {
      immediate,
      duration: immediate ? 0 : 1.6,
      easing: (t: number) => 1 - Math.pow(1 - t, 4),
    });
  } else {
    window.scrollTo({top: y, behavior: immediate ? 'auto' : 'smooth'});
  }
}

export function scrollToStory(s: number) {
  smoothScrollToY(storyToY(s, viewportH()));
}

export function scrollToChannel(id: ChannelId) {
  smoothScrollToY(channelRestY(id, viewportH()));
}
