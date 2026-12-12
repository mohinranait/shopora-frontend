"use client";

import { useEffect, useRef } from "react";
import { trackViewStore } from "@/lib/tracking";

interface StoreViewTrackerProps {
  storeId: string;
  storeName: string;
  metaPixelId?: string | null;
  gaMeasurementId?: string | null;
}

export function StoreViewTracker({
  storeId,
  storeName,
  metaPixelId,
  gaMeasurementId,
}: StoreViewTrackerProps) {
  const firedForRef = useRef<string | null>(null);

  useEffect(() => {
    if (!storeId || firedForRef.current === storeId) return;
    if (!metaPixelId && !gaMeasurementId) return;
    firedForRef.current = storeId;
    trackViewStore({
      id: storeId,
      storeName,
      metaPixelId,
      gaMeasurementId,
    });
  }, [storeId, storeName, metaPixelId, gaMeasurementId]);

  return null;
}
