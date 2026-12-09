/**
 * Minimal GA4 event wrapper for the existing Google tag.
 *
 * The site already loads `gtag.js` in `index.html` (G-6FB67RW0E7). This module
 * only forwards named events to that existing integration; it does not add a
 * provider, dependency or cookie. When the tag is blocked or absent the calls
 * are silent no-ops.
 *
 * Event parameters are limited to non-personal context such as the equipment
 * category, the showroom view and the destination route.
 */

type AnalyticsValue = string | number | boolean | undefined;
export type AnalyticsParams = Readonly<Record<string, AnalyticsValue>>;

type Gtag = (...args: unknown[]) => void;

function getGtag(): Gtag | undefined {
  if (typeof window === 'undefined') return undefined;
  const candidate = (window as Window & { gtag?: Gtag }).gtag;
  return typeof candidate === 'function' ? candidate : undefined;
}

export function trackEvent(name: string, params?: AnalyticsParams): void {
  const gtag = getGtag();
  if (!gtag) return;

  // `gtag` expects `event`, the event name, then the parameter object.
  gtag('event', name, params ?? {});
}
