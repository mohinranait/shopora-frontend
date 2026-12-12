"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Activity,
  Settings,
  Palmtree,
  Store,
  Upload,
  Save,
  Building2,
  Image as ImageIcon,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MediaLibraryModal } from "@/components/media/MediaLibraryModal";
import {
  useGetSellerDashboardStatsQuery,
  useUpdateSellerProfileMutation,
} from "@/redux";
import type { ISeller, SelectedMediaPayload } from "@/types";
import { getApiErrorMessage } from "@/services/api";
import { toast } from "sonner";

function SellerSettingsForm({
  profile,
  onSaved,
}: {
  profile?: ISeller;
  onSaved: () => void;
}) {
  const [updateProfile, { isLoading: isUpdating }] = useUpdateSellerProfileMutation();

  // Form states initialized cleanly from profile (component remounts via key on save)
  const [storeName, setStoreName] = useState(profile?.storeName || "");
  const [storeSlug, setStoreSlug] = useState(profile?.storeSlug || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [businessAddress, setBusinessAddress] = useState(profile?.businessAddress || "");
  const [bankAccountDetails, setBankAccountDetails] = useState(profile?.bankAccountDetails || "");
  const [storeLogo, setStoreLogo] = useState<string | null>(profile?.storeLogo || null);
  const [storeBanner, setStoreBanner] = useState<string | null>(profile?.storeBanner || null);

  // Marketing Pixels & Server-Side CAPI / GA4
  const [metaPixelId, setMetaPixelId] = useState(profile?.metaPixelId || "");
  const [metaCapiToken, setMetaCapiToken] = useState(profile?.metaCapiToken || "");
  const [metaTestEventCode, setMetaTestEventCode] = useState(profile?.metaTestEventCode || "");
  const [gaMeasurementId, setGaMeasurementId] = useState(profile?.gaMeasurementId || "");
  const [gaApiSecret, setGaApiSecret] = useState(profile?.gaApiSecret || "");

  // Vacation / Holiday Mode
  const [isHolidayMode, setIsHolidayMode] = useState(Boolean(profile?.isHolidayMode));
  const [holidayMessage, setHolidayMessage] = useState(profile?.holidayMessage || "");

  // Media Library Modal states
  const [mediaTarget, setMediaTarget] = useState<"logo" | "banner" | null>(null);

  const handleMediaSelect = (item: SelectedMediaPayload) => {
    if (!item) return;

    if (mediaTarget === "logo") {
      setStoreLogo(item.url);
    } else if (mediaTarget === "banner") {
      setStoreBanner(item.url);
    }
    setMediaTarget(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim()) {
      toast.error("Store name is required");
      return;
    }

    const trimmedPixelId = metaPixelId.trim();
    if (trimmedPixelId && !/^\d{10,20}$/.test(trimmedPixelId)) {
      toast.error("Meta Pixel ID must be 10 to 20 numeric digits");
      return;
    }

    const trimmedGaId = gaMeasurementId.trim();
    if (trimmedGaId && !/^G-[A-Z0-9]{6,16}$/i.test(trimmedGaId)) {
      toast.error("GA4 Measurement ID must follow the format G-XXXXXXXXXX");
      return;
    }

    try {
      await updateProfile({
        storeName: storeName.trim(),
        storeSlug: storeSlug.trim() || undefined,
        phone: phone.trim() || undefined,
        businessAddress: businessAddress.trim() || undefined,
        bankAccountDetails: bankAccountDetails.trim() || undefined,
        storeLogo,
        storeBanner,
        isHolidayMode,
        holidayMessage: isHolidayMode ? holidayMessage.trim() || null : null,
        metaPixelId: trimmedPixelId || null,
        metaCapiToken: metaCapiToken.trim() || null,
        metaTestEventCode: metaTestEventCode.trim() || null,
        gaMeasurementId: trimmedGaId ? trimmedGaId.toUpperCase() : null,
        gaApiSecret: gaApiSecret.trim() || null,
      }).unwrap();

      toast.success("Store settings updated successfully!");
      onSaved();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      {/* Title & Save */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight flex items-center gap-2.5">
            <Settings className="h-6 w-6 text-brand-500" />
            Store Settings & Autonomy
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Configure your storefront branding, vacation / holiday mode, contact info, and payout credentials.
          </p>
        </div>

        <Button
          type="submit"
          variant="brand"
          disabled={isUpdating}
          className="gap-1.5 text-xs font-bold h-9 px-6 shrink-0"
        >
          <Save className="h-4 w-4" />
          {isUpdating ? "Saving Changes..." : "Save Settings"}
        </Button>
      </div>

      {/* Vacation / Holiday Mode Card */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/20 border border-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 shrink-0">
              <Palmtree className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-foreground">Store Vacation / Holiday Mode</h3>
                {isHolidayMode ? (
                  <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-amber-300 text-[10px]">
                    Active
                  </Badge>
                ) : (
                  <Badge variant="outline" className="border-border text-muted-foreground text-[10px]">
                    Disabled
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1 max-w-xl">
                When activated, your catalog items will be temporarily hidden from storefront searches and new orders will be paused. Existing pending orders must still be fulfilled.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={isHolidayMode}
              onChange={(e) => setIsHolidayMode(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
          </label>
        </div>

        {isHolidayMode && (
          <div className="pt-3 border-t border-border space-y-2">
            <label className="block text-xs font-semibold text-amber-300">
              Vacation Announcement Notice for Customers
            </label>
            <input
              type="text"
              value={holidayMessage}
              onChange={(e) => setHolidayMessage(e.target.value)}
              placeholder="e.g. We are on holiday for Eid until May 5. All new orders will be dispatched immediately upon reopening."
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>
        )}
      </div>

      {/* Store Profile & Branding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Basic Store Info */}
        <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground border-b border-border pb-3">
            <Store className="h-4 w-4 text-brand-500" />
            <span>Store Profile & Identification</span>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Store Name *
              </label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Store URL Slug (shopora.com/vendors/slug)
              </label>
              <input
                type="text"
                value={storeSlug}
                onChange={(e) => setStoreSlug(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Store Contact Phone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Business / Warehouse Address
              </label>
              <textarea
                rows={2}
                value={businessAddress}
                onChange={(e) => setBusinessAddress(e.target.value)}
                placeholder="Warehouse pickup address for couriers"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>
        </div>

        {/* Branding & Media */}
        <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground border-b border-border pb-3">
            <ImageIcon className="h-4 w-4 text-brand-500" />
            <span>Store Logo & Banner</span>
          </div>

          <div className="space-y-4">
            {/* Logo Picker */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Store Logo
              </label>
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-background border border-border overflow-hidden relative flex items-center justify-center shrink-0">
                  {storeLogo ? (
                    <Image
                      src={storeLogo}
                      alt="Store Logo"
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <Store className="h-8 w-8 text-muted-foreground/70" />
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setMediaTarget("logo")}
                  className="text-xs border-border gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {storeLogo ? "Change Logo" : "Upload Logo"}
                </Button>
              </div>
            </div>

            {/* Banner Picker */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Store Banner
              </label>
              <div className="h-28 rounded-2xl bg-background border border-border overflow-hidden relative flex items-center justify-center">
                {storeBanner ? (
                  <Image
                    src={storeBanner}
                    alt="Store Banner"
                    fill
                    sizes="400px"
                    className="object-cover"
                  />
                ) : (
                  <div className="text-center text-muted-foreground/60 text-xs">
                    <ImageIcon className="h-6 w-6 mx-auto mb-1" />
                    No banner set
                  </div>
                )}
              </div>
              <div className="mt-2 flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setMediaTarget("banner")}
                  className="text-xs border-border gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {storeBanner ? "Change Banner" : "Upload Banner"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Marketing Pixels & Server-Side Tracking */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <Activity className="h-4 w-4 text-brand-500" />
            <span>Marketing Pixels & Server-Side Tracking (Meta + GA4)</span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
            <ShieldCheck className="h-3.5 w-3.5" />
            Tokens stored privately for CAPI / Measurement Protocol
          </span>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed">
          Connect your own Meta Pixel and Google Analytics 4 property to measure ad performance. Events fire strictly for your products, store views, and your vendor sub-order purchases (isolated via <code className="font-mono text-[11px]">trackSingle</code> and server-side deduplication).
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Meta (Facebook) Pixel ID
            </label>
            <input
              type="text"
              value={metaPixelId}
              onChange={(e) => setMetaPixelId(e.target.value)}
              placeholder="e.g. 123456789012345"
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono text-foreground focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              GA4 Measurement ID
            </label>
            <input
              type="text"
              value={gaMeasurementId}
              onChange={(e) => setGaMeasurementId(e.target.value)}
              placeholder="e.g. G-XXXXXXXXXX"
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono text-foreground focus:outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              Meta Conversions API (CAPI) Access Token
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={metaCapiToken}
              onChange={(e) => setMetaCapiToken(e.target.value)}
              placeholder="EAA..."
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono text-foreground focus:outline-none focus:border-brand-500"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Never exposed to browsers. Sends SHA-256 hashed Purchase & funnel events directly from our server.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-foreground mb-1">
              GA4 Measurement Protocol API Secret
            </label>
            <input
              type="password"
              autoComplete="new-password"
              value={gaApiSecret}
              onChange={(e) => setGaApiSecret(e.target.value)}
              placeholder="Server-side GA4 secret"
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono text-foreground focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-foreground mb-1">
              Meta Test Event Code (Optional for Events Manager Debugging)
            </label>
            <input
              type="text"
              value={metaTestEventCode}
              onChange={(e) => setMetaTestEventCode(e.target.value)}
              placeholder="TEST12345 (clear when live)"
              className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono text-foreground focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>
      </div>

      {/* Payout & Financial Account Details */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-foreground border-b border-border pb-3">
          <Building2 className="h-4 w-4 text-emerald-400" />
          <span>Default Payout Account Information</span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-foreground mb-1">
            Bank Account or Mobile Financial Service (bKash/Nagad) Details
          </label>
          <textarea
            rows={3}
            value={bankAccountDetails}
            onChange={(e) => setBankAccountDetails(e.target.value)}
            placeholder="e.g. Dutch-Bangla Bank Ltd, Account Name: John Doe, Account: 123.456.789, Branch: Gulshan OR bKash Personal: 017XXXXXXXX"
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground focus:outline-none focus:border-brand-500"
          />
          <p className="text-[11px] text-muted-foreground mt-1">
            These payout details will be pre-filled when you request wallet withdrawals.
          </p>
        </div>
      </div>

      {/* Media Library Picker Modal */}
      {mediaTarget && (
        <MediaLibraryModal
          isOpen={true}
          onClose={() => setMediaTarget(null)}
          onSelect={handleMediaSelect}
          title={mediaTarget === "logo" ? "Select Store Logo" : "Select Store Banner"}
        />
      )}
    </form>
  );
}

export default function SellerSettingsPage() {
  const { data: dashboard, isLoading, refetch } = useGetSellerDashboardStatsQuery();

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-card rounded-2xl border border-border" />
        <div className="h-96 bg-card rounded-2xl border border-border" />
      </div>
    );
  }

  const profile = dashboard?.profile;

  return (
    <SellerSettingsForm
      key={`${profile?.id || "empty"}-${profile?.updatedAt || ""}`}
      profile={profile}
      onSaved={() => void refetch()}
    />
  );
}
