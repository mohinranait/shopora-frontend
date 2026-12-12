"use client";

import React, { useState, useMemo } from "react";
import { Heart, Share2, ZoomIn, Check, Truck, Flame } from "lucide-react";
import { toast } from "sonner";
import { IProductItem } from "@/types";
import { resolveUseMediaUrl } from "@/lib/swatches";

interface ProductGalleryProps {
  product: IProductItem;
  selectedVariantImage?: string | null;
}

export function ProductGallery({ product, selectedVariantImage }: ProductGalleryProps) {
  // Aggregate all unique available images (main, secondary gallery, variants, swatch photos)
  const allImages = useMemo(() => {
    const list: string[] = [];
    const pushUnique = (u: string | null | undefined) => {
      if (u && !list.includes(u)) list.push(u);
    };

    pushUnique(resolveUseMediaUrl(product.mainImage));

    if (product.images && Array.isArray(product.images)) {
      product.images.forEach((img) => {
        pushUnique(resolveUseMediaUrl(img.image) || img.url);
      });
    }

    if (product.variants && Array.isArray(product.variants)) {
      product.variants.forEach((v) => {
        pushUnique(resolveUseMediaUrl(v.image));
      });
    }

    if (product.selectedAttributes && Array.isArray(product.selectedAttributes)) {
      product.selectedAttributes.forEach((attr) => {
        attr.values?.forEach((val) => {
          pushUnique(resolveUseMediaUrl(val.swatchImage));
          pushUnique(resolveUseMediaUrl(val.image));
        });
      });
    }

    if (list.length === 0) {
      list.push("/images/placeholder-product.png");
    }

    return list;
  }, [product.mainImage, product.images, product.variants, product.selectedAttributes]);

  // User-selected thumbnail override
  const [activeImageOverride, setActiveImageOverride] = useState<string | null>(null);
  const [prevVariantImage, setPrevVariantImage] = useState<string | null | undefined>(
    selectedVariantImage
  );

  // Synchronize during render when variant image changes (React 19 recommended pattern, no useEffect needed)
  if (prevVariantImage !== selectedVariantImage) {
    setPrevVariantImage(selectedVariantImage);
    setActiveImageOverride(null);
  }

  // Active image calculation
  const currentImage =
    activeImageOverride ||
    (selectedVariantImage && allImages.includes(selectedVariantImage)
      ? selectedVariantImage
      : allImages[0]);

  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [isCopied, setIsCopied] = useState(false);

  // Handle Mouse Zoom
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  // Handle Share Link
  const handleShare = async () => {
    if (typeof window !== "undefined") {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setIsCopied(true);
        toast.success("Link copied to clipboard!");
        setTimeout(() => setIsCopied(false), 2000);
      } catch {
        toast.info("Share this URL: " + window.location.href);
      }
    }
  };

  // Safe discount calculation
  const discountPercent =
    product.comparePrice && product.comparePrice > product.basePrice
      ? Math.round(((product.comparePrice - product.basePrice) / product.comparePrice) * 100)
      : null;

  return (
    <div className="flex flex-col gap-3">
      {/* Main Showcase Image Container */}
      <div
        className="group relative aspect-square w-full rounded-lg border border-slate-200 bg-white p-3 sm:p-5 flex items-center justify-center overflow-hidden cursor-crosshair select-none"
        onMouseEnter={() => setIsZoomed(true)}
        onMouseLeave={() => setIsZoomed(false)}
        onMouseMove={handleMouseMove}
      >
        {/* Floating Badges */}
        <div className="absolute left-3 top-3 z-20 flex flex-col gap-1.5 pointer-events-none">
          {discountPercent && discountPercent > 0 && (
            <span className="rounded bg-rose-600 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
              -{discountPercent}% OFF
            </span>
          )}
          {product.isTrending && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              <Flame className="h-3 w-3 fill-white" /> HOT
            </span>
          )}
          {product.isFreeShipping && (
            <span className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
              <Truck className="h-3 w-3" /> Free Shipping
            </span>
          )}
        </div>

        {/* Floating Action Buttons */}
        <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
          {/* Wishlist Toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsWishlisted(!isWishlisted);
              toast[isWishlisted ? "info" : "success"](
                isWishlisted
                  ? "Removed from wishlist"
                  : "Saved to your wishlist!"
              );
            }}
            className={`flex h-8 w-8 items-center justify-center rounded-md bg-white border border-slate-200 transition active:scale-95 cursor-pointer ${
              isWishlisted
                ? "text-rose-500 border-rose-200 bg-rose-50"
                : "text-slate-500 hover:text-rose-500 hover:border-slate-300"
            }`}
            title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            aria-label="Wishlist"
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? "fill-rose-500" : ""}`} />
          </button>

          {/* Share Product */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleShare();
            }}
            className="flex h-8 w-8 items-center justify-center rounded-md bg-white border border-slate-200 transition active:scale-95 text-slate-500 hover:text-brand hover:border-slate-300 cursor-pointer"
            title="Share product link"
            aria-label="Share"
          >
            {isCopied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Main Image with Zoom Simulation */}
        <div className="relative h-full w-full flex items-center justify-center overflow-hidden">
          <img
            src={currentImage}
            alt={product.name}
            className={`h-full w-full object-contain transition-transform duration-150 ${
              isZoomed ? "scale-175" : "scale-100"
            }`}
            style={
              isZoomed
                ? {
                    transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                  }
                : undefined
            }
            loading="eager"
          />
        </div>

        {/* Hover Zoom Hint */}
        <div className="absolute bottom-2.5 right-2.5 z-10 hidden sm:flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-white px-2 py-1 rounded border border-slate-200 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
          <ZoomIn className="h-3 w-3" />
          <span>Hover to zoom</span>
        </div>
      </div>

      {/* Thumbnails Gallery Strip */}
      {allImages.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
          {allImages.map((img, index) => {
            const isActive = img === currentImage;
            return (
              <button
                key={`${img}-${index}`}
                type="button"
                onClick={() => setActiveImageOverride(img)}
                className={`relative h-16 w-16 sm:h-18 sm:w-18 shrink-0 rounded-md border-2 bg-white p-1 transition-colors cursor-pointer overflow-hidden ${
                  isActive
                    ? "border-brand-deep"
                    : "border-slate-200 opacity-75 hover:opacity-100 hover:border-slate-300"
                }`}
              >
                <img
                  src={img}
                  alt={`${product.name} thumbnail ${index + 1}`}
                  className="h-full w-full object-contain"
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
