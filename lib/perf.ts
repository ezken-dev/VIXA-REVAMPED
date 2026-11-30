/**
 * Device performance tier.
 *
 * Every visitor gets the same story, scenes and timing. On phones, tablets
 * and low-power computers ("lite") the most expensive effects are swapped for
 * look-alikes the GPU can draw at full frame rate:
 *  - text blurs during transitions → opacity only
 *  - SVG "liquid glass" refraction → plain frosted blur
 *  - large backdrop blurs → smaller radius
 *  - canvas / WebGL resolution matched to the screen, not 2× or 3×
 *  - only the frames near the scroll position are kept decoded in memory
 *
 * The tier is first set by an inline script in <head> (see PERF_BOOT_SCRIPT)
 * so CSS can use it before the first paint. If a "full" device still drops
 * frames while scrolling, `downgradePerf()` switches it to "lite" on the fly.
 *
 * Testing: add ?perf=lite or ?perf=full to the URL to force a tier.
 */

export type PerfTier = 'full' | 'lite';

export const PERF_EVENT = 'vixa:perf';

/**
 * Runs before React. Kept dependency-free and tiny.
 * data-perf  = "full" | "lite"
 * data-glass = "svg" when the browser can draw SVG backdrop filters
 *              (Chromium) and the device is full tier; otherwise the glass
 *              falls back to a frosted blur so it looks the same everywhere.
 */
export const PERF_BOOT_SCRIPT = `(function(){try{
var d=document.documentElement,n=navigator,w=window;
var m=function(x){return w.matchMedia?w.matchMedia(x):{matches:false}};
var q=(location.search.match(/[?&]perf=(full|lite)/)||[])[1];
var c=n.connection||{};
var touch=m('(pointer: coarse)').matches&&!m('(any-pointer: fine)').matches;
var lowCpu=(n.hardwareConcurrency||8)<=4;
var lowMem=(n.deviceMemory||8)<=4;
var lite=q?q==='lite':(touch||lowCpu||lowMem||!!c.saveData);
d.setAttribute('data-perf',lite?'lite':'full');
var chromium=!!(n.userAgentData&&n.userAgentData.brands&&n.userAgentData.brands.some(function(b){return /Chromium/.test(b.brand)}));
if(chromium&&!lite)d.setAttribute('data-glass','svg');
}catch(e){}})();`;

let cached: PerfTier | null = null;

export function getPerfTier(): PerfTier {
  if (cached) return cached;
  if (typeof document === 'undefined') return 'full';
  cached =
    document.documentElement.getAttribute('data-perf') === 'lite'
      ? 'lite'
      : 'full';
  return cached;
}

export function isLite(): boolean {
  return getPerfTier() === 'lite';
}

/** Switch a struggling "full" device to "lite" for the rest of the visit. */
export function downgradePerf() {
  if (typeof document === 'undefined' || getPerfTier() === 'lite') return;
  cached = 'lite';
  const d = document.documentElement;
  d.setAttribute('data-perf', 'lite');
  d.removeAttribute('data-glass');
  window.dispatchEvent(new Event(PERF_EVENT));
}

/** Subscribe to tier changes. Returns an unsubscribe function. */
export function onPerfChange(cb: () => void): () => void {
  window.addEventListener(PERF_EVENT, cb);
  return () => window.removeEventListener(PERF_EVENT, cb);
}

/**
 * Canvas pixel ratio: never more than the screen needs, never more than the
 * source image has. Drawing a 1280px frame into a 2880px canvas adds no
 * detail, only GPU fill work.
 */
export function canvasDpr(cssWidth: number, sourceWidth: number): number {
  const screenDpr = Math.min(window.devicePixelRatio || 1, isLite() ? 1.5 : 2);
  const sourceDpr = sourceWidth > 0 ? sourceWidth / Math.max(1, cssWidth) : 1;
  return Math.max(1, Math.min(screenDpr, Math.max(1, sourceDpr * 1.1)));
}

/** Pixel ratio for the WebGL work ribbon. */
export function webglDpr(): number {
  return Math.min(window.devicePixelRatio || 1, isLite() ? 1.5 : 2);
}

/**
 * Watches frame times while the page is scrolling and downgrades the tier
 * when a "full" device keeps missing frames. Call `sample(rawDtMs, moving)`
 * once per animation frame.
 */
export function createFrameWatchdog() {
  let slow = 0;
  let total = 0;
  return {
    sample(rawDtMs: number, moving: boolean) {
      if (!moving || getPerfTier() === 'lite') return;
      // Ignore huge gaps (tab switch, GC pause, first frame)
      if (rawDtMs > 250) return;
      total++;
      if (rawDtMs > 26) slow++; // below ~38fps
      if (total >= 90) {
        if (slow / total > 0.35) downgradePerf();
        slow = 0;
        total = 0;
      }
    },
  };
}
