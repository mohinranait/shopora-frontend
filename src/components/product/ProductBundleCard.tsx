"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Plus, ShoppingBag, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGetProductBundleQuery, useAppDispatch, addToCart, openCartDrawer } from "@/redux";
import { toast } from "sonner";
import { formatTaka } from "@/lib/money";
import { trackAddToCart } from "@/lib/tracking";

interface ProductBundleCardProps {
  productId: string;
}

export function ProductBundleCard({ productId }: ProductBundleCardProps) {
  const dispatch = useAppDispatch();
  const { data: bundleData, isLoading } = useGetProductBundleQuery(productId);

  const [selectedCompanionIds, setSelectedCompanionIds] = useState<Record<string, boolean>>({});

  if (isLoading || !bundleData || !bundleData.companionProducts || bundleData.companionProducts.length === 0) {
    return null;
  }

  const { mainProduct, companionProducts, bundleDiscountPercent } = bundleData;

  // By default all companion products are selected unless explicitly toggled off
  const isCompanionSelected = (id: string) => {
    return selectedCompanionIds[id] !== false;
  };

  const toggleCompanion = (id: string) => {
    setSelectedCompanionIds((prev) => ({
      ...prev,
      [id]: !isCompanionSelected(id),
    }));
  };

  const activeCompanions = companionProducts.filter((p) => isCompanionSelected(p.id));
  const rawSubtotal =
    mainProduct.basePrice +
    activeCompanions.reduce((acc, p) => acc + p.basePrice, 0);

  // If at least one companion is selected, apply bundle discount
  const hasBundleDiscount = activeCompanions.length > 0;
  const discountRate = hasBundleDiscount ? bundleDiscountPercent / 100 : 0;
  const bundleSavings = Math.round(rawSubtotal * discountRate);
  const finalPrice = rawSubtotal - bundleSavings;

  const handleAddBundleToCart = () => {
    const getThumbUrl = (img: typeof mainProduct.mainImage) =>
      (typeof img === "string" ? img : img?.media?.url) || "";

    // 1. Add Main Product
    dispatch(
      addToCart({
        productId: mainProduct.id,
        name: mainProduct.name,
        quantity: 1,
        unitPrice: mainProduct.basePrice,
        product: {
          id: mainProduct.id,
          name: mainProduct.name,
          slug: mainProduct.slug,
          mainImage: getThumbUrl(mainProduct.mainImage),
          basePrice: mainProduct.basePrice,
          stock: mainProduct.stock,
        },
      })
    );
    trackAddToCart({
      id: mainProduct.id,
      name: mainProduct.name,
      price: mainProduct.basePrice,
      quantity: 1,
    });

    // 2. Add Selected Companion Products
    activeCompanions.forEach((companion) => {
      dispatch(
        addToCart({
          productId: companion.id,
          name: companion.name,
          quantity: 1,
          unitPrice: companion.basePrice,
          product: {
            id: companion.id,
            name: companion.name,
            slug: companion.slug,
            mainImage: getThumbUrl(companion.mainImage),
            basePrice: companion.basePrice,
            stock: companion.stock,
          },
        })
      );
      trackAddToCart({
        id: companion.id,
        name: companion.name,
        price: companion.basePrice,
        quantity: 1,
      });
    });

    toast.success(
      `Bundle added to cart! Saved ৳${bundleSavings.toLocaleString()} with ${bundleDiscountPercent}% bundle discount.`
    );
    dispatch(openCartDrawer());
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Frequently Bought Together
            </h3>
            <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
              Save {bundleDiscountPercent}% Off
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Buy these complementary products together and enjoy an instant {bundleDiscountPercent}% bundle discount.
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
        {/* Products Visual Chain */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          {/* Main Product Thumbnail */}
          <div className="flex flex-col items-center">
            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-md bg-white border border-slate-300 p-2 relative overflow-hidden flex items-center justify-center">
              {(typeof mainProduct.mainImage === "string" ? mainProduct.mainImage : mainProduct.mainImage?.media?.url) ? (
                <Image
                  src={typeof mainProduct.mainImage === "string" ? mainProduct.mainImage : mainProduct.mainImage?.media?.url || ""}
                  alt={mainProduct.name}
                  fill
                  sizes="96px"
                  className="object-contain p-1"
                />
              ) : (
                <div className="text-[10px] text-slate-400">Main</div>
              )}
              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-[9px] text-white font-semibold">
                Main
              </span>
            </div>
            <span className="text-[11px] font-bold text-slate-800 mt-1.5 max-w-22.5 truncate text-center">
              {formatTaka(mainProduct.basePrice)}
            </span>
          </div>

          {/* Plus Separators and Companions */}
          {companionProducts.map((companion) => {
            const isSelected = isCompanionSelected(companion.id);

            return (
              <React.Fragment key={companion.id}>
                <div className="h-6 w-6 rounded-full border border-slate-200 bg-white text-slate-500 flex items-center justify-center font-semibold text-sm shrink-0">
                  <Plus className="h-3.5 w-3.5" />
                </div>

                <div
                  onClick={() => toggleCompanion(companion.id)}
                  className={`flex flex-col items-center cursor-pointer transition-opacity ${
                    isSelected ? "opacity-100" : "opacity-45"
                  }`}
                >
                  <div
                    className={`h-20 w-20 sm:h-24 sm:w-24 rounded-md bg-white border p-2 relative overflow-hidden flex items-center justify-center transition-colors ${
                      isSelected ? "border-brand-deep" : "border-slate-200"
                    }`}
                  >
                    {Boolean(typeof companion.mainImage === "string" ? companion.mainImage : companion.mainImage?.media?.url) && (
                      <Image
                        src={typeof companion.mainImage === "string" ? companion.mainImage : companion.mainImage?.media?.url || ""}
                        alt={companion.name}
                        fill
                        sizes="96px"
                        className="object-contain p-1"
                      />
                    )}
                    <div
                      className={`absolute top-1 right-1 h-5 w-5 rounded flex items-center justify-center text-[10px] ${
                        isSelected ? "bg-brand-deep text-white" : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {isSelected ? <Check className="h-3 w-3 stroke-3" /> : null}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 mt-1.5 max-w-22.5 truncate text-center">
                    {formatTaka(companion.basePrice)}
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* Pricing Box & Bundle Button */}
        <div className="w-full lg:w-auto p-4 rounded-md bg-white border border-slate-200 flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-start justify-between gap-4 min-w-60">
          <div>
            <div className="text-xs text-slate-500 font-medium">Bundle Price:</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold text-brand-deep">
                {formatTaka(finalPrice)}
              </span>
              {hasBundleDiscount && bundleSavings > 0 && (
                <span className="text-xs text-slate-400 line-through">
                  {formatTaka(rawSubtotal)}
                </span>
              )}
            </div>

            {hasBundleDiscount && bundleSavings > 0 && (
              <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                Save {formatTaka(bundleSavings)} ({bundleDiscountPercent}% off)
              </div>
            )}
          </div>

          <Button
            type="button"
            onClick={handleAddBundleToCart}
            variant="brand"
            size="sm"
            className="w-full sm:w-auto lg:w-full gap-2 rounded-md text-xs font-semibold py-2.5 h-10"
          >
            <ShoppingBag className="h-4 w-4" />
            Add Bundle to Cart
          </Button>
        </div>
      </div>
    </div>
  );
}
