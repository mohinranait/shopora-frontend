"use client";

import type { IPlacedOrder } from "@/types";
import { createTrackingEventId, getBrowserTrackingContext } from "./cookies";

type FbqCommand = "init" | "track" | "trackSingle" | "trackCustom" | "trackSingleCustom";
type FbqFn = ((
  command: FbqCommand,
  pixelOrEvent: string,
  eventOrParams?: string | Record<string, unknown>,
  paramsOrOptions?: Record<string, unknown>,
  options?: { eventID?: string }
) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: (...args: unknown[]) => void;
  loaded?: boolean;
  version?: string;
};

type GtagFn = (
  command: "js" | "config" | "event" | "set",
  target: string | Date,
  params?: Record<string, unknown>
) => void;

declare global {
  interface Window {
    fbq?: FbqFn;
    _fbq?: FbqFn;
    gtag?: GtagFn;
    dataLayer?: unknown[];
  }
}

export interface IPlatformTrackingConfig {
  metaPixelId?: string | null;
  gaMeasurementId?: string | null;
  enableVendorPixels?: boolean;
}

export interface ITrackingSellerRef {
  id: string;
  storeName?: string | null;
  metaPixelId?: string | null;
  gaMeasurementId?: string | null;
}

export interface ITrackingProductItem {
  id: string;
  name: string;
  sku?: string | null;
  category?: string | null;
  variant?: string | null;
  price: number;
  quantity: number;
  seller?: ITrackingSellerRef | null;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

const initializedMetaPixels = new Set<string>();
const initializedGaMeasurements = new Set<string>();
let metaScriptRequested = false;
let gaScriptRequested = false;

let platformConfig: {
  metaPixelId: string | null;
  gaMeasurementId: string | null;
  enableVendorPixels: boolean;
} = {
  metaPixelId: null,
  gaMeasurementId: null,
  enableVendorPixels: true,
};

function sanitizeMetaPixelId(id?: string | null): string | null {
  if (!id) return null;
  const trimmed = id.trim();
  return /^\d{10,20}$/.test(trimmed) ? trimmed : null;
}

function sanitizeGaId(id?: string | null): string | null {
  if (!id) return null;
  const trimmed = id.trim().toUpperCase();
  return /^G-[A-Z0-9]{6,16}$/.test(trimmed) ? trimmed : null;
}

function ensureFbqStub(): FbqFn | null {
  if (typeof window === "undefined") return null;
  if (window.fbq) return window.fbq;

  const fbqStub: FbqFn = Object.assign(
    (...args: unknown[]) => {
      if (fbqStub.callMethod) {
        fbqStub.callMethod(...args);
      } else {
        fbqStub.queue.push(args);
      }
    },
    {
      queue: [] as unknown[][],
      loaded: true,
      version: "2.0",
    }
  );
  fbqStub.push = (...args: unknown[]) => fbqStub.queue.push(args);
  window.fbq = fbqStub;
  window._fbq = fbqStub;
  return fbqStub;
}

function injectScriptOnce(src: string, id: string): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  if (document.getElementById(id)) return;

  const append = () => {
    if (document.getElementById(id)) return;
    const script = document.createElement("script");
    script.id = id;
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  };

  // Defer third-party script execution until main-thread idle for max Lighthouse TBT/LCP
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === "function") {
    win.requestIdleCallback(append, { timeout: 1500 });
  } else {
    window.setTimeout(append, 120);
  }
}

/**
 * Lazily register one or more Meta Pixel IDs and inject fbevents.js once.
 * Uses queue stubbing so events queued before script download execute cleanly in order.
 */
export function ensureMetaPixels(rawIds: Array<string | null | undefined>): string[] {
  if (typeof window === "undefined") return [];
  const validIds = [...new Set(rawIds.map(sanitizeMetaPixelId).filter((v): v is string => Boolean(v)))];
  if (validIds.length === 0) return [];

  const fbq = ensureFbqStub();
  if (!fbq) return [];

  if (!metaScriptRequested) {
    metaScriptRequested = true;
    injectScriptOnce("https://connect.facebook.net/en_US/fbevents.js", "shopora-meta-pixel-js");
  }

  for (const pixelId of validIds) {
    if (!initializedMetaPixels.has(pixelId)) {
      initializedMetaPixels.add(pixelId);
      fbq("init", pixelId);
    }
  }
  return validIds;
}

function ensureGtagStub(): GtagFn | null {
  if (typeof window === "undefined") return null;
  if (!window.dataLayer) {
    window.dataLayer = [];
  }
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    } as GtagFn;
    window.gtag("js", new Date());
  }
  return window.gtag;
}

/**
 * Lazily register GA4 Measurement IDs with manual page_view routing (`send_page_view: false`).
 */
export function ensureGa4Measurements(rawIds: Array<string | null | undefined>): string[] {
  if (typeof window === "undefined") return [];
  const validIds = [...new Set(rawIds.map(sanitizeGaId).filter((v): v is string => Boolean(v)))];
  if (validIds.length === 0) return [];

  const gtag = ensureGtagStub();
  if (!gtag) return [];

  if (!gaScriptRequested) {
    gaScriptRequested = true;
    injectScriptOnce(
      `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(validIds[0])}`,
      "shopora-ga4-gtag-js"
    );
  }

  for (const measurementId of validIds) {
    if (!initializedGaMeasurements.has(measurementId)) {
      initializedGaMeasurements.add(measurementId);
      gtag("config", measurementId, { send_page_view: false });
    }
  }
  return validIds;
}

export function configurePlatformTracking(config: IPlatformTrackingConfig): void {
  const metaPixelId = sanitizeMetaPixelId(config.metaPixelId);
  const gaMeasurementId = sanitizeGaId(config.gaMeasurementId);
  platformConfig = {
    metaPixelId,
    gaMeasurementId,
    enableVendorPixels: config.enableVendorPixels !== false,
  };

  if (metaPixelId) ensureMetaPixels([metaPixelId]);
  if (gaMeasurementId) ensureGa4Measurements([gaMeasurementId]);
}

function fireMetaTrackSingle(
  pixelId: string,
  eventName: string,
  params: Record<string, unknown>,
  eventId: string
): void {
  const valid = ensureMetaPixels([pixelId]);
  if (valid.length === 0 || !window.fbq) return;
  window.fbq("trackSingle", valid[0], eventName, params, { eventID: eventId });
}

function fireGa4Scoped(
  measurementId: string,
  eventName: string,
  params: Record<string, unknown>
): void {
  const valid = ensureGa4Measurements([measurementId]);
  if (valid.length === 0 || !window.gtag) return;
  window.gtag("event", eventName, {
    ...params,
    send_to: valid[0],
  });
}

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function toGa4Items(items: ITrackingProductItem[]) {
  return items.map((it) => ({
    item_id: it.id,
    item_name: it.name,
    ...(it.category ? { item_category: it.category } : {}),
    ...(it.variant ? { item_variant: it.variant } : {}),
    price: roundMoney(it.price),
    quantity: Math.max(1, it.quantity),
  }));
}

function toMetaCustomData(
  items: ITrackingProductItem[],
  extras: { value?: number; searchString?: string; orderId?: string } = {}
): Record<string, unknown> {
  const totalQty = items.reduce((sum, it) => sum + Math.max(1, it.quantity), 0);
  const computedValue =
    typeof extras.value === "number"
      ? extras.value
      : items.reduce((sum, it) => sum + it.price * Math.max(1, it.quantity), 0);

  const data: Record<string, unknown> = {
    currency: "BDT",
    content_type: "product",
    value: roundMoney(computedValue),
  };
  if (extras.orderId) data.order_id = extras.orderId;
  if (extras.searchString) data.search_string = extras.searchString;

  if (items.length > 0) {
    data.content_ids = items.map((it) => it.id);
    data.contents = items.map((it) => ({
      id: it.id,
      quantity: Math.max(1, it.quantity),
      item_price: roundMoney(it.price),
    }));
    data.num_items = totalQty;
    if (items.length === 1) {
      data.content_name = items[0].name;
      if (items[0].category) data.content_category = items[0].category;
    }
  }
  return data;
}

function relayServerCapiEvent(payload: {
  eventName: "PageView" | "ViewContent" | "AddToCart" | "InitiateCheckout" | "Search";
  eventId: string;
  value?: number;
  searchString?: string;
  items?: ITrackingProductItem[];
  sellerIds?: string[];
}): void {
  if (typeof window === "undefined") return;
  const ctx = getBrowserTrackingContext(payload.eventId);

  const body = {
    eventName: payload.eventName,
    eventId: payload.eventId,
    sourceUrl: ctx.sourceUrl,
    fbp: ctx.fbp,
    fbc: ctx.fbc,
    currency: "BDT",
    value: typeof payload.value === "number" ? roundMoney(payload.value) : undefined,
    searchString: payload.searchString,
    items: payload.items?.map((it) => ({
      id: it.id,
      name: it.name,
      category: it.category || undefined,
      variant: it.variant || undefined,
      quantity: Math.max(1, it.quantity),
      price: roundMoney(it.price),
    })),
    sellerIds: payload.sellerIds?.length ? payload.sellerIds : undefined,
  };

  // Non-blocking background relay using keepalive so page transitions don't cancel the request
  void fetch(`${API_BASE_URL}/tracking/capi`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    keepalive: true,
    body: JSON.stringify(body),
  }).catch(() => undefined);
}

/**
 * Track public storefront route transitions cleanly for Platform Pixel + GA4.
 */
export function trackPageView(url?: string): void {
  const eventId = createTrackingEventId("pv");

  if (platformConfig.metaPixelId) {
    fireMetaTrackSingle(platformConfig.metaPixelId, "PageView", {}, eventId);
  }
  if (platformConfig.gaMeasurementId) {
    fireGa4Scoped(platformConfig.gaMeasurementId, "page_view", {
      page_location: url || (typeof window !== "undefined" ? window.location.href : undefined),
      page_path: typeof window !== "undefined" ? window.location.pathname : undefined,
      page_title: typeof document !== "undefined" ? document.title : undefined,
    });
  }
  if (platformConfig.metaPixelId) {
    relayServerCapiEvent({ eventName: "PageView", eventId });
  }
}

/**
 * Track product detail / landing page view (Platform + Scoped Vendor + Server CAPI).
 */
export function trackViewProduct(item: ITrackingProductItem): void {
  const eventId = createTrackingEventId("vc");
  const seller = platformConfig.enableVendorPixels ? item.seller : null;

  const metaParams = toMetaCustomData([item], { value: item.price });
  const gaParams = {
    currency: "BDT",
    value: roundMoney(item.price),
    items: toGa4Items([item]),
  };

  if (platformConfig.metaPixelId) {
    fireMetaTrackSingle(platformConfig.metaPixelId, "ViewContent", metaParams, eventId);
  }
  if (platformConfig.gaMeasurementId) {
    fireGa4Scoped(platformConfig.gaMeasurementId, "view_item", gaParams);
  }

  if (seller?.id) {
    if (seller.metaPixelId) {
      fireMetaTrackSingle(seller.metaPixelId, "ViewContent", metaParams, `${eventId}-${seller.id}`);
    }
    if (seller.gaMeasurementId) {
      fireGa4Scoped(seller.gaMeasurementId, "view_item", gaParams);
    }
  }

  relayServerCapiEvent({
    eventName: "ViewContent",
    eventId,
    value: item.price,
    items: [item],
    sellerIds: seller?.id ? [seller.id] : undefined,
  });
}

/**
 * Track a vendor storefront visit so the seller's pixel captures store traffic cleanly.
 */
export function trackViewStore(store: {
  id: string;
  storeName: string;
  metaPixelId?: string | null;
  gaMeasurementId?: string | null;
}): void {
  if (!platformConfig.enableVendorPixels) return;
  const eventId = createTrackingEventId("store");

  if (store.metaPixelId) {
    fireMetaTrackSingle(
      store.metaPixelId,
      "ViewContent",
      { content_type: "product_group", content_name: store.storeName },
      `${eventId}-${store.id}`
    );
  }
  if (store.gaMeasurementId) {
    fireGa4Scoped(store.gaMeasurementId, "page_view", {
      page_title: store.storeName,
      page_location: typeof window !== "undefined" ? window.location.href : undefined,
    });
  }
}

/**
 * Track catalog searches.
 */
export function trackSearch(searchString: string): void {
  const trimmed = searchString.trim();
  if (!trimmed) return;

  const eventId = createTrackingEventId("srch");
  if (platformConfig.metaPixelId) {
    fireMetaTrackSingle(
      platformConfig.metaPixelId,
      "Search",
      { search_string: trimmed },
      eventId
    );
  }
  if (platformConfig.gaMeasurementId) {
    fireGa4Scoped(platformConfig.gaMeasurementId, "search", {
      search_term: trimmed,
    });
  }

  relayServerCapiEvent({
    eventName: "Search",
    eventId,
    searchString: trimmed,
  });
}

/**
 * Track AddToCart (Platform + Scoped Vendor + Server CAPI).
 */
export function trackAddToCart(item: ITrackingProductItem): void {
  const eventId = createTrackingEventId("atc");
  const totalValue = item.price * Math.max(1, item.quantity);
  const seller = platformConfig.enableVendorPixels ? item.seller : null;

  const metaParams = toMetaCustomData([item], { value: totalValue });
  const gaParams = {
    currency: "BDT",
    value: roundMoney(totalValue),
    items: toGa4Items([item]),
  };

  if (platformConfig.metaPixelId) {
    fireMetaTrackSingle(platformConfig.metaPixelId, "AddToCart", metaParams, eventId);
  }
  if (platformConfig.gaMeasurementId) {
    fireGa4Scoped(platformConfig.gaMeasurementId, "add_to_cart", gaParams);
  }

  if (seller?.id) {
    if (seller.metaPixelId) {
      fireMetaTrackSingle(seller.metaPixelId, "AddToCart", metaParams, `${eventId}-${seller.id}`);
    }
    if (seller.gaMeasurementId) {
      fireGa4Scoped(seller.gaMeasurementId, "add_to_cart", gaParams);
    }
  }

  relayServerCapiEvent({
    eventName: "AddToCart",
    eventId,
    value: totalValue,
    items: [item],
    sellerIds: seller?.id ? [seller.id] : undefined,
  });
}

/**
 * Track InitiateCheckout across Platform + each Vendor scoped strictly to that vendor's items.
 */
export function trackInitiateCheckout(items: ITrackingProductItem[], couponCode?: string): void {
  if (items.length === 0) return;

  const eventId = createTrackingEventId("ic");
  const totalValue = items.reduce((sum, it) => sum + it.price * Math.max(1, it.quantity), 0);

  if (platformConfig.metaPixelId) {
    fireMetaTrackSingle(
      platformConfig.metaPixelId,
      "InitiateCheckout",
      toMetaCustomData(items, { value: totalValue }),
      eventId
    );
  }
  if (platformConfig.gaMeasurementId) {
    fireGa4Scoped(platformConfig.gaMeasurementId, "begin_checkout", {
      currency: "BDT",
      value: roundMoney(totalValue),
      ...(couponCode ? { coupon: couponCode } : {}),
      items: toGa4Items(items),
    });
  }

  const vendorGroups = new Map<string, { seller: ITrackingSellerRef; items: ITrackingProductItem[] }>();
  if (platformConfig.enableVendorPixels) {
    for (const item of items) {
      if (!item.seller?.id) continue;
      const existing = vendorGroups.get(item.seller.id);
      if (existing) {
        existing.items.push(item);
      } else {
        vendorGroups.set(item.seller.id, { seller: item.seller, items: [item] });
      }
    }

    for (const [sellerId, group] of vendorGroups.entries()) {
      const vendorSubtotal = group.items.reduce(
        (sum, it) => sum + it.price * Math.max(1, it.quantity),
        0
      );
      if (group.seller.metaPixelId) {
        fireMetaTrackSingle(
          group.seller.metaPixelId,
          "InitiateCheckout",
          toMetaCustomData(group.items, { value: vendorSubtotal }),
          `${eventId}-${sellerId}`
        );
      }
      if (group.seller.gaMeasurementId) {
        fireGa4Scoped(group.seller.gaMeasurementId, "begin_checkout", {
          currency: "BDT",
          value: roundMoney(vendorSubtotal),
          items: toGa4Items(group.items),
        });
      }
    }
  }

  relayServerCapiEvent({
    eventName: "InitiateCheckout",
    eventId,
    value: totalValue,
    items,
    sellerIds: [...vendorGroups.keys()],
  });
}

/**
 * Fire browser Purchase event ONCE per orderNumber for Platform + per-Seller SubOrder,
 * synchronized via `order.trackingEventId` with backend CAPI & GA4 MP for strict deduplication.
 */
export function trackOrderPurchase(order: IPlacedOrder): void {
  if (typeof window === "undefined" || !order?.orderNumber) return;

  const dedupeKey = `shopora_tracked_purchase_${order.orderNumber}`;
  try {
    if (window.sessionStorage.getItem(dedupeKey)) {
      return;
    }
    window.sessionStorage.setItem(dedupeKey, "1");
  } catch {
    // Proceed cleanly if sessionStorage is restricted
  }

  const baseEventId = order.trackingEventId || `purchase-${order.orderNumber}`;
  const subOrders = order.subOrders || [];

  const allItems: ITrackingProductItem[] = subOrders.flatMap((so) =>
    (so.items || []).map((it) => ({
      id: it.id,
      name: it.name,
      variant: it.variant,
      price: it.price,
      quantity: it.quantity,
    }))
  );

  // 1. Platform Purchase
  if (platformConfig.metaPixelId) {
    fireMetaTrackSingle(
      platformConfig.metaPixelId,
      "Purchase",
      toMetaCustomData(allItems, {
        value: order.totalAmount,
        orderId: order.orderNumber,
      }),
      baseEventId
    );
  }
  if (platformConfig.gaMeasurementId) {
    fireGa4Scoped(platformConfig.gaMeasurementId, "purchase", {
      transaction_id: order.orderNumber,
      currency: "BDT",
      value: roundMoney(order.totalAmount),
      shipping: roundMoney(order.shippingFee),
      items: toGa4Items(allItems),
    });
  }

  // 2. Scoped Multi-Vendor Purchases (each seller receives ONLY their SubOrder total & items)
  if (!platformConfig.enableVendorPixels) return;

  for (const so of subOrders) {
    if (so.isPlatformOwned || !so.sellerId) continue;
    const sellerItems: ITrackingProductItem[] = (so.items || []).map((it) => ({
      id: it.id,
      name: it.name,
      variant: it.variant,
      price: it.price,
      quantity: it.quantity,
    }));
    const sellerEventId = `${baseEventId}-${so.sellerId}`;

    if (so.metaPixelId) {
      fireMetaTrackSingle(
        so.metaPixelId,
        "Purchase",
        toMetaCustomData(sellerItems, {
          value: so.totalAmount,
          orderId: so.subOrderNumber,
        }),
        sellerEventId
      );
    }
    if (so.gaMeasurementId) {
      fireGa4Scoped(so.gaMeasurementId, "purchase", {
        transaction_id: so.subOrderNumber,
        currency: "BDT",
        value: roundMoney(so.totalAmount),
        shipping: roundMoney(so.shippingFee),
        items: toGa4Items(sellerItems),
      });
    }
  }
}
