"use client";

import React, { useEffect, useState, useRef } from "react";
import { ShoppingBag, Zap } from "lucide-react";
import { toast } from "sonner";
import { IProductItem, IProductVariantItem } from "@/types";
import { ProductGallery } from "./ProductGallery";
import { ProductInfo } from "./ProductInfo";
import { ProductDetailsTabs } from "./ProductDetailsTabs";
import { ProductBundleCard } from "./ProductBundleCard";
import { RelatedProducts } from "./RelatedProducts";
import { formatTaka } from "@/lib/money";
import { doesVariantMatchOption, resolveUseMediaUrl } from "@/lib/swatches";
import { trackViewProduct } from "@/lib/tracking";

interface ProductDetailsViewProps {
  product: IProductItem;
  relatedProducts: IProductItem[];
}

export function ProductDetailsView({
  product,
  relatedProducts,
}: ProductDetailsViewProps) {
  // Active variant state
  const [activeVariant, setActiveVariant] = useState<IProductVariantItem | null>(() => {
    if (product.variants && product.variants.length > 0) {
      // Pick default variant or first variant
      return product.variants.find((v) => v.isDefault) || product.variants[0];
    }
    return null;
  });

  // Active tab state in details tabs
  const [activeTab, setActiveTab] = useState<"description" | "specifications" | "reviews" | "qa">(
    "description"
  );

  const tabsRef = useRef<HTMLDivElement | null>(null);
  const trackedProductIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!product?.id || trackedProductIdRef.current === product.id) return;
    trackedProductIdRef.current = product.id;

    const initialPrice = activeVariant ? activeVariant.price : product.basePrice;
    trackViewProduct({
      id: product.id,
      name: product.name,
      sku: product.sku,
      category: product.category?.name || null,
      variant: activeVariant?.title || null,
      price: initialPrice,
      quantity: 1,
      seller: product.seller
        ? {
            id: product.seller.id,
            storeName: product.seller.storeName,
            metaPixelId: product.seller.metaPixelId ?? null,
            gaMeasurementId: product.seller.gaMeasurementId ?? null,
          }
        : null,
    });
  }, [product, activeVariant]);

  const handleJumpToReviews = () => {
    setActiveTab("reviews");
    if (tabsRef.current) {
      tabsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const currentPrice = activeVariant ? activeVariant.price : product.basePrice;
  const isOutOfStock = (activeVariant ? activeVariant.stock : product.stock) <= 0;

  // Resolve active variant image with automatic fallback to matching option swatch photo
  const activeVariantImage = (() => {
    const direct = resolveUseMediaUrl(activeVariant?.image);
    if (direct) return direct;
    if (!activeVariant || !product.selectedAttributes) return null;
    for (const attr of product.selectedAttributes) {
      const attrName = attr.name || "Option";
      for (const val of attr.values) {
        if (doesVariantMatchOption(activeVariant, attrName, val)) {
          const swatchUrl =
            resolveUseMediaUrl(val.swatchImage) || resolveUseMediaUrl(val.image);
          if (swatchUrl) return swatchUrl;
        }
      }
    }
    return null;
  })();

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 pb-24 sm:py-8 sm:pb-12 space-y-8 sm:space-y-10">
      {/* Top 2-Column Product Showcase (Gallery + Details) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Left Column: Gallery (5 cols on lg) */}
        <div className="lg:col-span-6 xl:col-span-5 max-w-lg lg:max-w-max lg:sticky top-24">
          <ProductGallery
            product={product}
            selectedVariantImage={activeVariantImage}
          />
        </div>

        {/* Right Column: Information, Variant Options, Purchase Actions (7 cols on lg) */}
        <div className="lg:col-span-6 xl:col-span-7 min-w-0">
          <ProductInfo
            product={product}
            activeVariant={activeVariant}
            onVariantChange={setActiveVariant}
            onJumpToReviews={handleJumpToReviews}
          />
        </div>
      </div>

      {/* Frequently Bought Together Bundle Card */}
      <ProductBundleCard productId={product.id} />

      {/* Middle Section: Tabbed Product Information (Description, Specifications, Reviews, Q&A) */}
      <ProductDetailsTabs
        product={product}
        tabRef={tabsRef}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Bottom Section: Related Products */}
      <RelatedProducts
        products={relatedProducts}
        categoryName={product.category?.name}
        categorySlug={product.category?.slug}
      />

      {/* Mobile Floating Sticky Checkout Bar */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-3 py-2.5 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-[11px] text-slate-500 font-medium block leading-none">Total Price</span>
          <div className="text-base font-extrabold text-brand-deep mt-0.5">
            {formatTaka(currentPrice)}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => {
              if (isOutOfStock) return;
              toast.success(`Added ${product.name} to cart!`);
            }}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white text-slate-800 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>

          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => {
              if (isOutOfStock) return;
              toast.success(`Proceeding to checkout`);
            }}
            className="flex items-center gap-1.5 rounded-md bg-brand-deep text-white px-4 py-2 text-xs font-semibold hover:bg-brand disabled:opacity-50"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
