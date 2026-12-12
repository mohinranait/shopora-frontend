"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Star,
  Check,
  ShoppingBag,
  Zap,
  ShieldCheck,
  RotateCcw,
  Truck,
  Building2,
  ChevronRight,
  Plus,
  Minus,
  Award,
  Heart,
} from "lucide-react";
import { useWishlist } from "@/hooks/useWishlist";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { IProductItem, IProductSelectedAttributeValue, IProductVariantItem } from "@/types";
import { formatTaka } from "@/lib/money";
import {
  doesVariantMatchOption,
  isVisualSwatchAttribute,
  resolveOptionSwatchDisplay,
} from "@/lib/swatches";

function extractVariantAttributesMap(
  variant: IProductVariantItem | null | undefined
): Record<string, string> {
  if (!variant) return {};
  const map: Record<string, string> = variant.attributes ? { ...variant.attributes } : {};
  for (const av of variant.attributeValues || []) {
    if (av.attributeName && av.value && !map[av.attributeName]) {
      map[av.attributeName] = av.value;
    }
  }
  return map;
}

interface ProductInfoProps {
  product: IProductItem;
  activeVariant: IProductVariantItem | null;
  onVariantChange: (variant: IProductVariantItem) => void;
  onJumpToReviews: () => void;
}

export function ProductInfo({
  product,
  activeVariant,
  onVariantChange,
  onJumpToReviews,
}: ProductInfoProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [isAdding, setIsAdding] = useState<boolean>(false);
  const { addItem } = useCart();
  const { isWishlisted: checkWishlist, toggleWishlist, isToggling } = useWishlist();
  const isWishlisted = checkWishlist(product.id);
  const router = useRouter();
  const needsVariant = product.productType === "VARIABLE" && (product.variants?.length ?? 0) > 0;

  // Current pricing & stock based on active variant or base product
  const currentPrice = activeVariant ? activeVariant.price : product.basePrice;
  const currentComparePrice = activeVariant
    ? activeVariant.comparePrice ?? product.comparePrice
    : product.comparePrice;
  const currentStock = activeVariant ? activeVariant.stock : product.stock;
  const currentSku = activeVariant ? activeVariant.sku : product.sku;

  const savings =
    currentComparePrice && currentComparePrice > currentPrice
      ? currentComparePrice - currentPrice
      : 0;

  const discountPercent =
    currentComparePrice && currentComparePrice > currentPrice
      ? Math.round(((currentComparePrice - currentPrice) / currentComparePrice) * 100)
      : null;

  const isOutOfStock = currentStock <= 0;

  // Track currently chosen attribute values (e.g. { Color: "212-BERRY", Size: "M" })
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>(() => {
    const initialMap = extractVariantAttributesMap(activeVariant);
    if (Object.keys(initialMap).length > 0) return initialMap;
    if (product.variants && product.variants.length > 0) {
      return extractVariantAttributesMap(product.variants[0]);
    }
    return {};
  });

  // Handle attribute option click and resolve matching variant (with smart in-stock fallback)
  const handleSelectAttribute = (
    attrName: string,
    valObj: IProductSelectedAttributeValue
  ) => {
    const updated = { ...selectedAttributes, [attrName]: valObj.value };
    const variants = (product.variants || []).filter((v) => v.isActive !== false);

    if (variants.length === 0) {
      setSelectedAttributes(updated);
      return;
    }

    // 1. Try exact match across all selected attribute dimensions
    const exactMatch = variants.find((v) => {
      const vMap = extractVariantAttributesMap(v);
      return Object.entries(updated).every(
        ([key, value]) =>
          vMap[key] === value ||
          (key === attrName && doesVariantMatchOption(v, attrName, valObj))
      );
    });

    if (exactMatch) {
      setSelectedAttributes(updated);
      onVariantChange(exactMatch);
      return;
    }

    // 2. Fallback: find first in-stock variant (or any active variant) matching clicked option
    const matchingForOption = variants.filter((v) =>
      doesVariantMatchOption(v, attrName, valObj)
    );
    const fallbackVariant =
      matchingForOption.find((v) => (v.stock ?? 0) > 0) || matchingForOption[0];

    if (fallbackVariant) {
      const syncedMap = extractVariantAttributesMap(fallbackVariant);
      setSelectedAttributes({ ...updated, ...syncedMap, [attrName]: valObj.value });
      onVariantChange(fallbackVariant);
      return;
    }

    setSelectedAttributes(updated);
  };

  const handleQuantityChange = (delta: number) => {
    setQuantity((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > currentStock) {
        toast.info(`Only ${currentStock} units available in stock`);
        return currentStock;
      }
      return next;
    });
  };

  const addCurrentToCart = async (options: { openDrawer?: boolean; silent?: boolean } = {}) => {
    if (isOutOfStock) {
      toast.error("This item is currently out of stock");
      return false;
    }
    if (needsVariant && !activeVariant) {
      toast.error("Please choose an option first");
      return false;
    }
    const title = activeVariant ? `${product.name} (${activeVariant.title})` : product.name;
    const variantImg =
      typeof activeVariant?.image === "string"
        ? activeVariant.image
        : activeVariant?.image?.media?.url;
    const prodMainImg =
      typeof product.mainImage === "string"
        ? product.mainImage
        : product.mainImage?.media?.url;
    const firstGalleryImg =
      product.images && product.images.length > 0
        ? product.images[0].url || product.images[0].image?.media?.url || ""
        : "";
    const mainImg = variantImg || prodMainImg || firstGalleryImg || "";

    setIsAdding(true);
    const ok = await addItem(
      {
        productId: product.id,
        variantId: activeVariant?.id ?? null,
        quantity,
        name: title,
        product: {
          id: product.id,
          name: product.name,
          slug: product.slug,
          mainImage: mainImg,
          basePrice: product.basePrice,
          stock: product.stock,
          isPlatformOwned: product.isPlatformOwned,
          isFreeShipping: Boolean(product.isFreeShipping),
        },
        variant: activeVariant
          ? {
              id: activeVariant.id ?? "default",
              title: activeVariant.title,
              sku: activeVariant.sku,
              price: activeVariant.price,
              stock: activeVariant.stock,
              image: variantImg || null,
              attributes: activeVariant.attributes || null,
            }
          : null,
        seller: product.seller
          ? {
              id: product.seller.id,
              storeName: product.seller.storeName,
              storeSlug: product.seller.storeSlug,
              storeLogo: product.seller.storeLogo ?? null,
              isVerified: Boolean(product.seller.isVerified),
              metaPixelId: product.seller.metaPixelId ?? null,
              gaMeasurementId: product.seller.gaMeasurementId ?? null,
            }
          : null,
        unitPrice: currentPrice,
        comparePrice: currentComparePrice,
        maxAvailableStock: currentStock,
      },
      options
    );
    setIsAdding(false);
    return ok;
  };

  const handleAddToCart = () => {
    void addCurrentToCart({ openDrawer: true, silent: true });
  };

  const handleBuyNow = async () => {
    if (await addCurrentToCart({ silent: true })) router.push("/checkout");
  };

  return (
    <div className="flex flex-col space-y-5">
      {/* 1. Breadcrumb navigation */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 overflow-x-auto whitespace-nowrap scrollbar-none">
        <Link href="/" className="hover:text-brand transition">
          Home
        </Link>
        <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
        <Link href="/products" className="hover:text-brand transition">
          Products
        </Link>
        {product.category && (
          <>
            <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
            <Link
              href={`/products?category=${product.category.slug}`}
              className="hover:text-brand transition font-medium"
            >
              {product.category.name}
            </Link>
          </>
        )}
      </nav>

      {/* 2. Brand & SKU & Stock Status Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {product.brand && (
            <Link
              href={`/products?brand=${product.brand.slug}`}
              className="rounded border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700 hover:border-slate-300 transition"
            >
              {product.brand.name}
            </Link>
          )}
          <span className="text-xs text-slate-400 font-mono">SKU: {currentSku}</span>
          {activeVariant?.barcode && (
            <span className="text-xs text-slate-400 font-mono">
              • Barcode: {activeVariant.barcode}
            </span>
          )}
        </div>

        {/* Stock Status */}
        {isOutOfStock ? (
          <span className="inline-flex items-center gap-1.5 rounded border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
            Out of Stock
          </span>
        ) : currentStock <= 5 ? (
          <span className="inline-flex items-center gap-1.5 rounded border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            Only {currentStock} Left
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            In Stock ({currentStock} available)
          </span>
        )}
      </div>

      {/* 3. Product Title */}
      <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight leading-snug">
        {product.name}
      </h1>

      {/* 4. Rating & Reviews & Total Sold Summary */}
      <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-600 pb-3 border-b border-slate-200">
        <button
          type="button"
          onClick={onJumpToReviews}
          className="flex items-center gap-1.5 hover:text-brand transition cursor-pointer"
        >
          <div className="flex items-center text-amber-400">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
          <span className="font-bold text-slate-900">{product.ratingAverage || 5.0}</span>
          <span className="text-slate-500 underline underline-offset-2">
            ({product.ratingCount || 0} Customer Reviews)
          </span>
        </button>

        <span className="text-slate-300">•</span>

        <span className="text-slate-600 font-medium">
          {product.totalSold || 0} Units Sold
        </span>
      </div>

      {/* 5. Pricing Box */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl sm:text-3xl font-extrabold text-brand-deep tracking-tight">
            {formatTaka(currentPrice)}
          </span>

          {currentComparePrice && currentComparePrice > currentPrice && (
            <span className="text-sm sm:text-base text-slate-400 line-through">
              {formatTaka(currentComparePrice)}
            </span>
          )}

          {discountPercent && discountPercent > 0 && (
            <span className="rounded bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {savings > 0 && (
          <p className="mt-1 text-xs font-semibold text-emerald-700">
            You save {formatTaka(savings)} on this order
          </p>
        )}

        <p className="mt-1.5 text-[11px] text-slate-500">
          Inclusive of all applicable VAT &amp; Taxes • Cash on Delivery available across Bangladesh
        </p>
      </div>

      {/* 6. Product Attributes & Variants Selector (for Variable Products) */}
      {product.selectedAttributes && product.selectedAttributes.length > 0 && (
        <div className="space-y-4 pt-1">
          {product.selectedAttributes.map((attr) => {
            const attrName = attr.name || "Option";
            const selectedVal = selectedAttributes[attrName];
            const isVisualAttr = isVisualSwatchAttribute(attr.type, attrName);

            const optionEntries = attr.values.map((valObj) => {
              const swatch = resolveOptionSwatchDisplay(product, attr, valObj);

              // Check if this option is in stock with the user's OTHER selected attributes
              const otherSelections = Object.entries(selectedAttributes).filter(
                ([k]) => k !== attrName
              );
              const isAvailableWithCurrentSelection =
                swatch.matchingVariants.length === 0
                  ? swatch.hasInStockVariant
                  : otherSelections.length === 0
                  ? swatch.hasInStockVariant
                  : swatch.matchingVariants.some((v) => {
                      if ((v.stock ?? 0) <= 0) return false;
                      const vMap = extractVariantAttributesMap(v);
                      return otherSelections.every(([k, selectedV]) => vMap[k] === selectedV);
                    });

              return { valObj, swatch, isAvailableWithCurrentSelection };
            });

            // Only visual attributes (Color, Image Swatch, Pattern, Shade, Print) render image cards;
            // Size, Storage, Weight, etc. always stay clean option pills.
            const useImageSwatchCards =
              isVisualAttr &&
              optionEntries.some((entry) => Boolean(entry.swatch.imageUrl));

            return (
              <div key={attr.attributeId} className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 uppercase tracking-wider">
                    Select {attrName}:{" "}
                    <span className="font-semibold text-brand-deep normal-case">
                      {selectedVal || "Choose an option"}
                    </span>
                  </span>
                </div>

                {useImageSwatchCards ? (
                  <div className="flex flex-wrap gap-2.5 sm:gap-3">
                    {optionEntries.map(({ valObj, swatch }) => {
                      const valueStr = valObj.value;
                      const isSelected = selectedVal === valueStr;

                      return (
                        <button
                          key={valObj.attributeValueId ?? valueStr}
                          type="button"
                          aria-pressed={isSelected}
                          title={
                            swatch.hasInStockVariant
                              ? valueStr
                              : `${valueStr} (Out of stock)`
                          }
                          onClick={() => handleSelectAttribute(attrName, valObj)}
                          className={`group flex w-10 sm:w-12 flex-col items-center gap-1.5 cursor-pointer text-center ${
                            !swatch.hasInStockVariant ? "opacity-55" : ""
                          }`}
                        >
                          <span
                            className={`relative block w-full rounded-md border bg-white p-1 transition-all duration-150 ${
                              isSelected
                                ? "border-brand-deep ring-1 ring-brand-deep"
                                : "border-slate-200 group-hover:border-slate-400"
                            }`}
                          >
                            <span className="block aspect-square w-full overflow-hidden rounded-xs bg-slate-50">
                              {swatch.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={swatch.imageUrl}
                                  alt={valueStr}
                                  loading="lazy"
                                  className="h-full w-full object-cover rounded transition-transform duration-200 group-hover:scale-105"
                                />
                              ) : swatch.colorCode ? (
                                <span
                                  className="block h-full w-full rounded-xs"
                                  style={{ backgroundColor: swatch.colorCode }}
                                />
                              ) : (
                                <span className="flex h-full w-full items-center justify-center px-1 text-[10px] font-bold text-slate-600">
                                  {valueStr.slice(0, 4)}
                                </span>
                              )}
                            </span>

                            {isSelected && (
                              <span className="absolute -top-1.5 -right-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-brand-deep text-white">
                                <Check className="h-2.5 w-2.5 stroke-3" />
                              </span>
                            )}
                          </span>

                          <span
                            className={`w-full line-clamp-2 wrap-break-word text-[11px] leading-tight ${
                              isSelected
                                ? "font-semibold text-slate-900"
                                : "text-slate-600"
                            }`}
                          >
                            {valueStr}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {optionEntries.map(({ valObj, swatch, isAvailableWithCurrentSelection }) => {
                      const valueStr = valObj.value;
                      const isSelected = selectedVal === valueStr;

                      if (isVisualAttr && swatch.colorCode) {
                        return (
                          <button
                            key={valObj.attributeValueId ?? valueStr}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleSelectAttribute(attrName, valObj)}
                            title={`${attrName}: ${valueStr}`}
                            className={`relative flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                              isSelected
                                ? "border-brand-deep bg-sky-50/70 text-slate-900"
                                : isAvailableWithCurrentSelection
                                ? "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                                : "border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-slate-400"
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-slate-300 shrink-0"
                              style={{ backgroundColor: swatch.colorCode }}
                            />
                            <span>{valueStr}</span>
                            {isSelected && <Check className="h-3.5 w-3.5 text-brand-deep ml-0.5" />}
                          </button>
                        );
                      }

                      return (
                        <button
                          key={valObj.attributeValueId ?? valueStr}
                          type="button"
                          aria-pressed={isSelected}
                          title={
                            isAvailableWithCurrentSelection
                              ? `${attrName}: ${valueStr}`
                              : swatch.hasInStockVariant
                              ? `${valueStr} (available in another ${product.selectedAttributes?.find((a) => (a.name || "Option") !== attrName)?.name || "option"})`
                              : `${valueStr} (Out of stock)`
                          }
                          onClick={() => handleSelectAttribute(attrName, valObj)}
                          className={`rounded-md border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                            isSelected
                              ? "border-brand-deep bg-brand-deep text-white"
                              : isAvailableWithCurrentSelection
                              ? "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                              : "border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-slate-400"
                          }`}
                        >
                          {valueStr}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 7. Quantity & Cart Action Row */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Quantity Counter */}
          <div className="flex items-center justify-between sm:justify-start rounded-md border border-slate-300 bg-white p-0.5">
            <button
              type="button"
              disabled={quantity <= 1 || isOutOfStock}
              onClick={() => handleQuantityChange(-1)}
              className="flex h-10 w-10 items-center justify-center rounded text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>

            <span className="w-11 text-center text-sm font-bold text-slate-900">
              {quantity}
            </span>

            <button
              type="button"
              disabled={quantity >= currentStock || isOutOfStock}
              onClick={() => handleQuantityChange(1)}
              className="flex h-10 w-10 items-center justify-center rounded text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* Add to Cart Button */}
          <button
            type="button"
            disabled={isOutOfStock || isAdding}
            onClick={handleAddToCart}
            className={`flex-1 flex items-center justify-center gap-2 rounded-md py-3 px-5 text-sm font-semibold transition-colors active:scale-[0.99] cursor-pointer ${
              isOutOfStock
                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                : "bg-brand-deep hover:bg-brand text-white"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{isAdding ? "Adding..." : "Add to Cart"}</span>
          </button>

          {/* Buy Now Instant Checkout Button */}
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleBuyNow}
            className={`flex-1 flex items-center justify-center gap-2 rounded-md py-3 px-5 text-sm font-semibold border transition-colors active:scale-[0.99] cursor-pointer ${
              isOutOfStock
                ? "border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed"
                : "border-slate-900 bg-slate-900 hover:bg-slate-800 text-white"
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>Buy Now</span>
          </button>

          {/* Wishlist Button */}
          <button
            type="button"
            disabled={isToggling}
            onClick={() => toggleWishlist(product.id, product.name)}
            className={`flex items-center justify-center h-11 w-11 rounded-md border transition-colors cursor-pointer shrink-0 ${
              isWishlisted
                ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                : "border-slate-300 bg-white text-slate-500 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/40"
            }`}
            title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
            aria-label={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
          >
            <Heart className={`h-4.5 w-4.5 transition-transform active:scale-90 ${isWishlisted ? "fill-rose-500 text-rose-500" : ""}`} />
          </button>
        </div>
      </div>

      {/* 8. Trust & Delivery Assurance Badges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-slate-200">
        <div className="flex items-center gap-2.5 rounded-md border border-slate-200 bg-white p-2.5">
          <ShieldCheck className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
          <div>
            <h4 className="text-xs font-semibold text-slate-900">100% Authentic</h4>
            <p className="text-[11px] text-slate-500">Direct from authorized brands</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-md border border-slate-200 bg-white p-2.5">
          <Truck className="h-4.5 w-4.5 text-brand-deep shrink-0" />
          <div>
            <h4 className="text-xs font-semibold text-slate-900">Fast Nationwide Delivery</h4>
            <p className="text-[11px] text-slate-500">Inside Dhaka 48h, Nationwide 3-5d</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-md border border-slate-200 bg-white p-2.5">
          <RotateCcw className="h-4.5 w-4.5 text-slate-600 shrink-0" />
          <div>
            <h4 className="text-xs font-semibold text-slate-900">7 Days Easy Return</h4>
            <p className="text-[11px] text-slate-500">Hassle-free replacement policy</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-md border border-slate-200 bg-white p-2.5">
          <Award className="h-4.5 w-4.5 text-slate-600 shrink-0" />
          <div>
            <h4 className="text-xs font-semibold text-slate-900">Warranty Coverage</h4>
            <p className="text-[11px] text-slate-500">{product.warranty || "Standard 7 Days Warranty"}</p>
          </div>
        </div>
      </div>

      {/* 9. Seller / Vendor Information Card */}
      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-700">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-slate-900 truncate">
                {product.seller ? product.seller.storeName : "Shopora Direct Official"}
              </span>
              <span className="inline-flex items-center rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                Verified Store
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">
              {product.isPlatformOwned ? "Fulfilled & Shipped by Shopora" : "Marketplace Verified Merchant"}
            </p>
          </div>
        </div>

        {product.seller?.storeSlug && (
          <Link
            href={`/vendors/${product.seller.storeSlug}`}
            className="shrink-0 rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-deep hover:text-brand-deep transition"
          >
            Visit Store
          </Link>
        )}
      </div>
    </div>
  );
}
