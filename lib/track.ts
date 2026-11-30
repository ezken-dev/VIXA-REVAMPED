/**
 * Lead tracking, vendor-neutral.
 *
 * Sends each event to whichever analytics tool is on the page:
 *  - Google Analytics 4 / Tag Manager (window.gtag, window.dataLayer)
 *  - Plausible (window.plausible)
 *  - Meta Pixel (window.fbq) as a "Contact" event for lead clicks
 *
 * To turn on Google Analytics, set NEXT_PUBLIC_GA_ID (e.g. G-XXXXXXX) in your
 * hosting environment; the script is added in app/layout.tsx.
 *
 * Events:
 *  - contact_click   {method: 'whatsapp' | 'email', location}
 *  - start_project   {location}
 *  - view_pricing    {location}
 *  - story_progress  {percent: 25 | 50 | 75 | 100}
 */

type Params = Record<string, string | number | boolean>;

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  plausible?: (event: string, opts?: {props?: Params}) => void;
  fbq?: (...args: unknown[]) => void;
};

export function track(event: string, params: Params = {}) {
  if (typeof window === 'undefined') return;
  const w = window as AnalyticsWindow;
  try {
    if (typeof w.gtag === 'function') {
      w.gtag('event', event, params);
    } else if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push({event, ...params});
    }
    if (typeof w.plausible === 'function') {
      w.plausible(event, {props: params});
    }
    if (typeof w.fbq === 'function' && event === 'contact_click') {
      w.fbq('track', 'Contact', params);
    }
  } catch {
    // Analytics must never break the page
  }
}
