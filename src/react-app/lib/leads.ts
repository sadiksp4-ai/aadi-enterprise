import { CATALOGUE_GATE_CONFIG } from "./catalogue-config";

const UTM_STORAGE_KEY = "aadi_catalogue_utm_v1";
const LEAD_SUBMIT_TIMEOUT_MS = 10_000;

let hasWarnedMailtoFallback = false;

export type LeadUtms = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
};

export type LeadPayload = {
  name: string;
  property: string;
  phone: string;
  email: string;
  propertyType: string;
  interests: string[];
  notes: string;
  catalogueSlug: string;
  catalogueTitle: string;
  source: string;
  pageUrl: string;
  userAgent: string;
  submittedAt: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
};

export type SubmitLeadResult =
  | { mode: "endpoint" }
  | { mode: "mailto"; mailtoUrl: string }
  | { mode: "local" };

function readUtmsFromSearch(search: string): LeadUtms {
  const params = new URLSearchParams(search);
  const result: LeadUtms = {};
  const source = params.get("utm_source")?.trim();
  const medium = params.get("utm_medium")?.trim();
  const campaign = params.get("utm_campaign")?.trim();
  if (source) result.utm_source = source;
  if (medium) result.utm_medium = medium;
  if (campaign) result.utm_campaign = campaign;
  return result;
}

function parseStoredUtms(raw: string | null): LeadUtms | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Record<string, unknown>;
    const result: LeadUtms = {};
    for (const key of ["utm_source", "utm_medium", "utm_campaign"] as const) {
      const entry = value[key];
      if (typeof entry === "string" && entry.trim()) result[key] = entry.trim();
    }
    return Object.keys(result).length > 0 ? result : null;
  } catch {
    return null;
  }
}

/** Capture first-touch campaign UTMs for this browser session. */
export function captureUtms(): LeadUtms {
  if (typeof window === "undefined") return {};
  try {
    const stored = parseStoredUtms(window.sessionStorage.getItem(UTM_STORAGE_KEY));
    if (stored) return stored;
    const current = readUtmsFromSearch(window.location.search);
    if (Object.keys(current).length > 0) {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(current));
    }
    return current;
  } catch {
    return readUtmsFromSearch(window.location.search);
  }
}

export function getStoredUtms(): LeadUtms {
  return captureUtms();
}

function buildMailtoUrl(payload: LeadPayload): string {
  const title = payload.catalogueTitle || "General enquiry";
  const subject = `Catalogue access request — ${title}`;
  const lines = [
    `Name: ${payload.name}`,
    `Property / organisation: ${payload.property}`,
    `Phone: ${payload.phone}`,
    `Email: ${payload.email}`,
    `Property type: ${payload.propertyType || "—"}`,
    `Interests: ${payload.interests.length ? payload.interests.join(", ") : "—"}`,
    `Catalogue: ${payload.catalogueTitle || "General enquiry"}`,
    `Source: ${payload.source}`,
    `Page: ${payload.pageUrl}`,
    payload.utm_source ? `UTM source: ${payload.utm_source}` : null,
    payload.utm_medium ? `UTM medium: ${payload.utm_medium}` : null,
    payload.utm_campaign ? `UTM campaign: ${payload.utm_campaign}` : null,
    payload.notes ? `Notes:\n${payload.notes}` : null,
  ].filter(Boolean);
  return `mailto:${CATALOGUE_GATE_CONFIG.contactEmail}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(lines.join("\n"))}`;
}

/**
 * Submit a catalogue lead.
 *
 * - With `VITE_LEADS_ENDPOINT`, POSTs JSON and rejects on non-2xx.
 * - Without it, opens a pre-filled mailto (when the fallback is enabled).
 */
export async function submitLead(payload: LeadPayload): Promise<SubmitLeadResult> {
  const endpoint = (import.meta.env.VITE_LEADS_ENDPOINT ?? "").trim();

  if (endpoint) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), LEAD_SUBMIT_TIMEOUT_MS);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        headers: {
          // Apps Script rejects JSON preflights, so send the JSON string as
          // text/plain (a CORS-safelisted content type).
          "Content-Type": "text/plain;charset=utf-8",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!response.ok) {
        throw new Error("lead_submit_failed");
      }
      return { mode: "endpoint" };
    } catch {
      // Non-2xx, network failure, CORS failure and timeout all surface the
      // same friendly retry message in the gate.
      throw new Error("lead_submit_failed");
    } finally {
      clearTimeout(timeoutId);
    }
  }

  if (CATALOGUE_GATE_CONFIG.sendToMailtoFallback) {
    if (import.meta.env.DEV && !hasWarnedMailtoFallback) {
      hasWarnedMailtoFallback = true;
      console.warn(
        "[leads] VITE_LEADS_ENDPOINT is not set — leads are falling back to mailto. Set VITE_LEADS_ENDPOINT in .env.local to POST leads to your Google Sheet.",
      );
    }
    const mailtoUrl = buildMailtoUrl(payload);
    if (typeof document !== "undefined") {
      const link = document.createElement("a");
      link.href = mailtoUrl;
      link.rel = "noopener";
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    return { mode: "mailto", mailtoUrl };
  }

  return { mode: "local" };
}
