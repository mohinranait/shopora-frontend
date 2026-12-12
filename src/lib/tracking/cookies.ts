"use client";

/**
 * Browser cookie & client-identifier readers for Meta CAPI and GA4 Measurement Protocol.
 */

export interface IBrowserTrackingContext {
  eventId: string;
  fbp?: string;
  fbc?: string;
  gaClientId?: string;
  sourceUrl?: string;
}

export function getCookieValue(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

export function getFbp(): string | undefined {
  return getCookieValue("_fbp") || undefined;
}

export function getFbc(): string | undefined {
  const cookieFbc = getCookieValue("_fbc");
  if (cookieFbc) return cookieFbc;

  if (typeof window !== "undefined") {
    try {
      const url = new URL(window.location.href);
      const fbclid = url.searchParams.get("fbclid");
      if (fbclid) {
        return `fb.1.${Date.now()}.${fbclid}`;
      }
    } catch {
      // Ignore malformed URLs
    }
  }
  return undefined;
}

/**
 * Extract GA4 client_id from the standard `_ga` cookie (`GA1.1.<cid1>.<cid2>` -> `<cid1>.<cid2>`).
 */
export function getGaClientId(): string | undefined {
  const raw = getCookieValue("_ga");
  if (!raw) return undefined;
  const parts = raw.split(".");
  if (parts.length >= 4) {
    return `${parts[2]}.${parts[3]}`;
  }
  return undefined;
}

export function createTrackingEventId(prefix = "evt"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getBrowserTrackingContext(eventId?: string): IBrowserTrackingContext {
  return {
    eventId: eventId || createTrackingEventId(),
    fbp: getFbp(),
    fbc: getFbc(),
    gaClientId: getGaClientId(),
    sourceUrl: typeof window !== "undefined" ? window.location.href : undefined,
  };
}
