"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, ShoppingBag, Heart, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { IProductItem } from "@/types";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/hooks/useWishlist";
import { formatTaka } from "@/lib/money";

export type ProductCardData = IProductItem;

interface ProductCardProps {
  product: ProductCardData;
}

/**
 * Helper to safely resolve the primary product image URL from Prisma relational data or API payload
 */
function resolveProductImageUrl(product: IProductItem): string {
  // 1. Check mainImage relation (UseMedia object with media.url)
  if (product.mainImage?.media?.url) {
    return product.mainImage.media.url;
  }

  // 2. Check product gallery images list
  if (product.images && product.images.length > 0) {
    const firstImg = product.images[0];
    if (firstImg?.image?.media?.url) {
      return firstImg.image.media.url;
    }
  }

  return "/images/placeholder-product.svg";
}

/**
 * Reusable Product Card Skeleton Loader
 */
export function ProductCardSkeleton() {
  return (
    <div className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse">
      <div className="relative aspect-square bg-slate-100 flex items-center justify-center p-3 sm:p-4">
        <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-md bg-slate-200/70" />
      </div>
      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-3.5 space-y-2.5 sm:space-y-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="h-3 w-16 bg-slate-200 rounded" />
          </div>
          <div className="h-4 w-full bg-slate-200 rounded" />
          <div className="h-4 w-3/4 bg-slate-200 rounded" />
          <div className="h-3 w-24 bg-slate-100 rounded" />
        </div>
        <div className="pt-2.5 sm:pt-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="h-5 w-20 bg-slate-200 rounded" />
            <div className="h-3 w-12 bg-slate-100 rounded" />
          </div>
          <div className="h-8 w-full bg-slate-200 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

/**
 * Storefront Product Card
 * Strictly typed with DB schema relations (Product, UseMedia, SellerProfile, Category)
 */
export const ProductCard = React.memo<ProductCardProps>(function ProductCard({ product }) {
  const { isWishlisted: checkWishlist, toggleWishlist, isToggling } = useWishlist();
  const isWishlisted = checkWishlist(product.id);
  const [isAdded, setIsAdded] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const { addItem } = useCart();
  const router = useRouter();

  // Variable products need an option (size, colour, etc.) chosen on the product page
  const needsOptions = product.productType === "VARIABLE";
  const imageUrl = resolveProductImageUrl(product);

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (needsOptions) {
      router.push(`/products/${product.slug}`);
      return;
    }
    setIsAdding(true);

    const ok = await addItem({
      productId: String(product.id),
      quantity: 1,
      name: product.name,
      product: {
        id: String(product.id),
        name: product.name,
        slug: product.slug,
        mainImage: imageUrl,
        basePrice: product.basePrice,
        stock: product.stock,
        isPlatformOwned: product.isPlatformOwned ?? false,
        isFreeShipping: Boolean(product.isFreeShipping),
      },
      seller: product.seller
        ? {
            id: String(product.seller.id),
            storeName: product.seller.storeName,
            storeSlug: product.seller.storeSlug,
            storeLogo:
              typeof product.seller.logo === "string"
                ? product.seller.logo
                : product.seller.logo?.media?.url ?? product.seller.storeLogo ?? null,
            isVerified: product.seller.isVerified ?? true,
          }
        : null,
      unitPrice: product.basePrice,
      comparePrice: product.comparePrice ?? null,
      maxAvailableStock: product.stock,
    });
    setIsAdding(false);
    if (ok) {
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 1500);
    }
  };

  // Safe pricing calculations
  const basePrice = product.basePrice || 0;
  const comparePrice = product.comparePrice ?? null;
  const savings =
    comparePrice && comparePrice > basePrice ? comparePrice - basePrice : 0;

  // Safe discount percentage calculation
  const discountPercent =
    product.discountPercent ??
    (comparePrice && comparePrice > basePrice
      ? Math.round(((comparePrice - basePrice) / comparePrice) * 100)
      : null);

  // Trending / Hot badge from DB model
  const isHot = Boolean(product.isTrending || product.isHot);

  // Category display name
  const categoryName = product.category?.name || "Collection";

  // Safe rating & review count from DB model
  const rating = product.ratingAverage ? Number(product.ratingAverage.toFixed(1)) : 5.0;
  const reviewCount = product.ratingCount ?? 0;
  const inStock = (product.stock ?? 0) > 0;

  return (
    <div className="group relative flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white overflow-hidden transition-all duration-200 hover:border-brand/60 hover:shadow-md">
      {/* Top Image Section */}
      <div className="relative aspect-square overflow-hidden bg-slate-50/70 p-2 pb-0 sm:p-3 sm:pb-0 flex items-center justify-center">
        {/* Discount / Hot Badge */}
        <div className="absolute left-2 top-2 sm:left-2.5 sm:top-2.5 z-10 flex flex-col gap-1">
          {discountPercent !== null && discountPercent > 0 && (
            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-[11px] font-bold text-white shadow-2xs">
              -{discountPercent}%
            </span>
          )}
          {isHot && (
            <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[9px] sm:px-2 sm:text-[10px] font-extrabold uppercase tracking-wider text-white shadow-2xs">
              HOT
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          disabled={isToggling}
          onClick={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            await toggleWishlist(product.id, product.name);
          }}
          className={`absolute right-2 top-2 sm:right-2.5 sm:top-2.5 z-10 flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition hover:scale-110 active:scale-95 cursor-pointer ${
            isWishlisted ? "text-rose-500 shadow-rose-100" : "text-slate-400 hover:text-rose-500"
          }`}
          aria-label={isWishlisted ? "Remove from favorites" : "Add to favorites"}
          title={isWishlisted ? "Remove from favorites" : "Add to favorites"}
        >
          <Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 transition-colors ${isWishlisted ? "fill-rose-500 text-rose-500" : ""}`} />
        </button>

        {/* Product Image with Next.js optimized Image */}
        <Link
          href={`/products/${product.slug}`}
          className="relative h-full w-full flex items-center justify-center"
        >
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 260px"
            className="object-cover rounded-lg transition-transform duration-300"
            loading="lazy"
          />
        </Link>
      </div>

      {/* Product Content Details */}
      <div className="flex flex-1 min-w-0 flex-col justify-between p-2.5 sm:p-3.5">
        <div className="min-w-0">
          {/* Category Tag */}
          <div className="flex min-w-0 items-center justify-between text-[10px] sm:text-[11px] text-slate-500 mb-1 gap-1.5">
            <span className="font-medium uppercase tracking-wider text-slate-400 truncate">
              {categoryName}
            </span>
          </div>

          {/* Title (no `block` class so `line-clamp-2`'s -webkit-box is never overridden) */}
          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 min-h-9 sm:min-h-10 text-[13px] sm:text-sm font-semibold text-slate-900 leading-snug group-hover:text-brand transition-colors"
            title={product.name}
          >
            {product.name}
          </Link>

          {/* Rating & Review */}
          <div className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[11px] sm:text-xs text-slate-600">
            <div className="flex items-center text-amber-400">
              <Star className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-amber-400 text-amber-400" />
            </div>
            <span className="font-bold text-slate-900">{rating}</span>
            <span className="text-slate-400">({reviewCount})</span>
            <span className="mx-0.5 text-slate-300">•</span>
            {inStock ? (
              <span className="inline-flex items-center gap-1 whitespace-nowrap text-[10px] sm:text-[11px] font-semibold text-emerald-600">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> In Stock
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 whitespace-nowrap text-[10px] sm:text-[11px] font-semibold text-rose-500">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-500"></span> Out of Stock
              </span>
            )}
          </div>
        </div>

        {/* Price & Action Row */}
        <div className="mt-2.5 pt-2.5 sm:mt-3.5 sm:pt-3 border-t border-slate-100">
          <div className="mb-2 sm:mb-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <div className="flex flex-wrap items-baseline gap-x-1.5 min-w-0">
              <span className="whitespace-nowrap text-sm sm:text-base font-extrabold text-brand-deep">
                {formatTaka(basePrice)}
              </span>
              {comparePrice && comparePrice > basePrice && (
                <span className="whitespace-nowrap text-[11px] sm:text-xs text-slate-400 line-through">
                  {formatTaka(comparePrice)}
                </span>
              )}
            </div>
            {savings > 0 && (
              <span className="shrink-0 whitespace-nowrap rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600">
                Save {formatTaka(savings)}
              </span>
            )}
          </div>

          {/* Add to Cart Button */}
          <button
            type="button"
            disabled={!inStock || isAdding}
            onClick={handleAddToCart}
            className={`w-full flex items-center justify-center gap-1.5 rounded-md py-1.5 sm:py-2 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold transition-all  ${
              !inStock
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : isAdded
                ? "bg-emerald-600 text-white"
                : "bg-brand-deep text-white hover:bg-brand active:scale-[0.99]"
            }`}
          >
            {!inStock ? (
              "Out of Stock"
            ) : isAdding ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Adding…
              </>
            ) : needsOptions ? (
              "Choose options"
            ) : isAdded ? (
              <>
                <Check className="h-3.5 w-3.5" /> Added to Cart!
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" /> Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
});
