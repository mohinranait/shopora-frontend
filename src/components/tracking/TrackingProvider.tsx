"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useGetWebsiteSettingsQuery } from "@/redux";
import { configurePlatformTracking, trackPageView } from "@/lib/tracking";

function TrackingRouteWatcher({
  settingsReady,
  metaPixelId,
  gaMeasurementId,
  enableVendorPixels,
}: {
  settingsReady: boolean;
  metaPixelId?: string;
  gaMeasurementId?: string;
  enableVendorPixels?: boolean;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTrackedUrlRef = useRef<string>("");

  const isDashboardRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/seller");

  useEffect(() => {
    if (!settingsReady || isDashboardRoute) return;

    configurePlatformTracking({
      metaPixelId,
      gaMeasurementId,
      enableVendorPixels,
    });

    const query = searchParams.toString();
    const fullPath = query ? `${pathname}?${query}` : pathname;
    if (lastTrackedUrlRef.current === fullPath) return;

    lastTrackedUrlRef.current = fullPath;
    trackPageView(typeof window !== "undefined" ? window.location.href : fullPath);
  }, [
    settingsReady,
    isDashboardRoute,
    metaPixelId,
    gaMeasurementId,
    enableVendorPixels,
    pathname,
    searchParams,
  ]);

  return null;
}

/**
 * Global storefront tracking provider: fetches public Pixel/GA4 IDs cleanly,
 * keeps dashboards unpolluted, and fires SPA PageView events once per route transition.
 */
export function TrackingProvider() {
  const { data: settings, isSuccess } = useGetWebsiteSettingsQuery();

  return (
    <Suspense fallback={null}>
      <TrackingRouteWatcher
        settingsReady={isSuccess}
        metaPixelId={settings?.facebook_pixel_id}
        gaMeasurementId={settings?.google_analytics_id}
        enableVendorPixels={settings?.enable_vendor_pixels}
      />
    </Suspense>
  );
}
