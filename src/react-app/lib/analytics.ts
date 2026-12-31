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
 *
 * ---------------------------------------------------------------------------
 * GA4 KEY EVENTS (mark these exact event names as Key Events in GA4 Admin →
 * Events / Key Events; the site sends them via `gtag('event', name, params)`):
 *
 *   whatsapp_click          params: label, page, product_or_catalogue
 *   phone_click             params: label, page
 *   email_click             params: label, page
 *   contact_form_submit     params: form, page
 *   catalogue_open          params: catalogue, catalogue_slug, label, source
 *   catalogue_enquiry_click params: catalogue, catalogue_slug, page_number,
 *                           display_page, label, source
 *   catalogue_gate_open     params: catalogue, source
 *   catalogue_gate_submit   params: catalogue, source
 *
 * Existing exploratory events (not part of the conversion set): equipment_selected,
 * equipment_explorer_opened, exploded_view_activated, catalogue_link_clicked,
 * whatsapp_enquiry_clicked.
 * ---------------------------------------------------------------------------
 */

type AnalyticsValue = string | number | boolean | undefined;
export type AnalyticsParams = Readonly<Record<string, AnalyticsValue>>;

type Gtag = (...args: unknown[]) => void;

/** Canonical conversion event names — keep in sync with the GA4 admin panel. */
export const ANALYTICS_EVENTS = {
  whatsappClick: "whatsapp_click",
  phoneClick: "phone_click",
  emailClick: "email_click",
  contactFormSubmit: "contact_form_submit",
  catalogueOpen: "catalogue_open",
  catalogueEnquiryClick: "catalogue_enquiry_click",
  catalogueGateOpen: "catalogue_gate_open",
  catalogueGateSubmit: "catalogue_gate_submit",
} as const;

export type AnalyticsEventName =
  (typeof ANALYTICS_EVENTS)[keyof typeof ANALYTICS_EVENTS];

function getGtag(): Gtag | undefined {
  if (typeof window === "undefined") return undefined;
  const candidate = (window as Window & { gtag?: Gtag }).gtag;
  return typeof candidate === "function" ? candidate : undefined;
}

/** Current pathname without a trailing slash, for route-level context. */
export function currentPage(): string {
  if (typeof window === "undefined") return "/";
  const path = window.location.pathname || "/";
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

/**
 * Safely forward one event to the existing gtag.js tag. No-ops when the tag
 * is blocked, absent or running outside the browser (SSR/build).
 */
export function trackEvent(name: string, params?: AnalyticsParams): void {
  const gtag = getGtag();
  if (!gtag) return;

  // `gtag` expects `event`, the event name, then the parameter object.
  gtag("event", name, params ?? {});
}

export interface ContactClickParams {
  label: string;
  page?: string;
  productOrCatalogue?: string;
}

export function trackWhatsAppClick({
  label,
  page,
  productOrCatalogue,
}: ContactClickParams): void {
  trackEvent(ANALYTICS_EVENTS.whatsappClick, {
    label,
    page: page ?? currentPage(),
    product_or_catalogue: productOrCatalogue ?? "general",
  });
}

export function trackPhoneClick(label: string, page?: string): void {
  trackEvent(ANALYTICS_EVENTS.phoneClick, {
    label,
    page: page ?? currentPage(),
  });
}

export function trackEmailClick(label: string, page?: string): void {
  trackEvent(ANALYTICS_EVENTS.emailClick, {
    label,
    page: page ?? currentPage(),
  });
}

export function trackContactFormSubmit(form: string, page?: string): void {
  trackEvent(ANALYTICS_EVENTS.contactFormSubmit, {
    form,
    page: page ?? currentPage(),
  });
}

export function trackCatalogueOpen(params: {
  catalogue: string;
  catalogueSlug: string;
  label: string;
  source: string;
}): void {
  trackEvent(ANALYTICS_EVENTS.catalogueOpen, {
    catalogue: params.catalogue,
    catalogue_slug: params.catalogueSlug,
    label: params.label,
    source: params.source,
    page: currentPage(),
  });
}

export function trackCatalogueEnquiryClick(params: {
  catalogue: string;
  catalogueSlug: string;
  pageNumber: number;
  displayPage: string;
  label: string;
  source: string;
}): void {
  trackEvent(ANALYTICS_EVENTS.catalogueEnquiryClick, {
    catalogue: params.catalogue,
    catalogue_slug: params.catalogueSlug,
    page_number: params.pageNumber,
    display_page: params.displayPage,
    label: params.label,
    source: params.source,
    page: currentPage(),
  });
}

export function trackCatalogueGateOpen(params: {
  catalogue: string;
  source: string;
}): void {
  trackEvent(ANALYTICS_EVENTS.catalogueGateOpen, {
    catalogue: params.catalogue,
    source: params.source,
  });
}

export function trackCatalogueGateSubmit(params: {
  catalogue: string;
  source: string;
}): void {
  trackEvent(ANALYTICS_EVENTS.catalogueGateSubmit, {
    catalogue: params.catalogue,
    source: params.source,
  });
}
