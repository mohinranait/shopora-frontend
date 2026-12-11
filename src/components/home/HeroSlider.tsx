"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Sparkles, ArrowRight, Flame, ShoppingBag } from "lucide-react";
import Autoplay from "embla-carousel-autoplay";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  CarouselDots,
} from "@/components/ui/carousel";
import { useGetSlidersQuery } from "@/redux";
import {
  type ISliderItem,
  SLIDER_TEXT_LIMITS,
  truncateSliderText,
} from "@/types";

/**
 * Safely resolve slider image URL without `any` casts
 */
function getSlideImageUrl(slide: ISliderItem): string {
  return (
    slide.image?.media?.url ||
    slide.useMedia?.media?.url ||
    slide.imageUrl ||
    ""
  );
}

/**
 * High-fidelity Skeleton Loader for the Hero Slider
 * Clean, light aesthetic matching the Shopora storefront theme without harsh dark flashes.
 */
export function HeroSliderSkeleton() {
  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-4 select-none">
      <div className="relative w-full h-56 sm:h-88 md:h-108 lg:h-120 rounded-lg sm:rounded-xl overflow-hidden bg-linear-to-r from-slate-100 via-sky-50/50 to-slate-100 border border-slate-200">
        {/* Animated Shimmer sweep */}
        <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-linear-to-r from-transparent via-white/80 to-transparent pointer-events-none" />

        {/* Content Placeholder */}
        <div className="relative z-10 h-full flex flex-col justify-center px-10 sm:px-14 lg:px-16 max-w-2xl space-y-2 sm:space-y-3.5">
          {/* Badge pill */}
          <div className="h-5 sm:h-6 w-28 sm:w-32 rounded-full bg-slate-200 animate-pulse" />

          {/* Heading lines */}
          <div className="space-y-2">
            <div className="h-6 sm:h-10 w-4/5 max-w-lg rounded-md bg-slate-200 animate-pulse" />
            <div className="h-5 sm:h-9 w-3/5 max-w-sm rounded-md bg-slate-200/80 animate-pulse" />
          </div>

          {/* Subtitle */}
          <div className="space-y-1.5 pt-0.5">
            <div className="h-3 sm:h-3.5 w-full max-w-md rounded bg-slate-200/70 animate-pulse" />
            <div className="h-3 sm:h-3.5 w-2/3 max-w-xs rounded bg-slate-200/60 animate-pulse hidden sm:block" />
          </div>

          {/* CTA Button */}
          <div className="pt-1">
            <div className="h-8 sm:h-10 w-28 sm:w-36 rounded-md bg-brand/20 border border-brand/30 animate-pulse" />
          </div>
        </div>

        {/* Right side subtle glow */}
        <div className="absolute right-8 top-1/2 -translate-y-1/2 hidden md:flex items-center justify-center pointer-events-none">
          <div className="w-64 h-64 lg:w-80 lg:h-80 rounded-full bg-white/60 blur-3xl" />
        </div>

        {/* Bottom indicator placeholders */}
        <div className="absolute bottom-2.5 sm:bottom-4 inset-x-0 z-10 flex items-center justify-center gap-1.5">
          <div className="w-6 h-2 rounded-full bg-brand/40 animate-pulse" />
          <div className="w-2 h-2 rounded-full bg-slate-300 animate-pulse" />
          <div className="w-2 h-2 rounded-full bg-slate-300 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

// Default Fallback Slide if database has no active slides
export const DEFAULT_FALLBACK_SLIDE: ISliderItem = {
  id: "default-fallback-slide",
  type: "CONTENT_ONLY",
  title: "Authentic Products, Best Prices in Bangladesh",
  subtitle: "Explore verified electronics, fashion, lifestyle and home essentials with nationwide doorstep delivery.",
  badgeText: "Welcome to Shopora",
  buttonText: "Start Shopping",
  linkUrl: "/products",
  bgGradient: "from-brand-deep via-[#0c5c9e] to-sky-600",
  displayOrder: 1,
  isActive: true,
};

export interface HeroSliderProps {
  initialSliders?: ISliderItem[];
}

/**
 * Shadcn-powered Hero Carousel using shadcn Carousel, Navigation & Pagination
 */
export function HeroSlider({ initialSliders = [DEFAULT_FALLBACK_SLIDE] }: HeroSliderProps) {
  const effectiveSliders = initialSliders.length > 0 ? initialSliders : [DEFAULT_FALLBACK_SLIDE];
  const { data: rawSliders } = useGetSlidersQuery(undefined, {
    skip: effectiveSliders.length > 0,
  });

  // Autoplay plugin memoized safely for React 19 render cycle (no ref access during render)
  const autoplayPlugin = useMemo(
    () =>
      Autoplay({
        delay: 5500,
        stopOnInteraction: false,
        stopOnMouseEnter: true,
      }),
    []
  );

  const activeSliders = (rawSliders && rawSliders.length > 0 ? rawSliders : effectiveSliders).filter(
    (s) => s.isActive
  );
  const sliders: ISliderItem[] = activeSliders.length > 0 ? activeSliders : [DEFAULT_FALLBACK_SLIDE];
  const total = sliders.length;

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2 sm:pt-4 select-none">
      <div className="relative w-full h-56 sm:h-88 md:h-108 lg:h-120 rounded-lg sm:rounded-xl overflow-hidden bg-slate-100 border border-slate-200 group">
        <Carousel
          plugins={total > 1 ? [autoplayPlugin] : []}
          opts={{
            loop: total > 1,
            align: "start",
          }}
          className="w-full h-full relative"
        >
          <CarouselContent className="ml-0 h-full">
            {sliders.map((slide, idx) => {
              const displayImage = getSlideImageUrl(slide);
              const badgeText = truncateSliderText(slide.badgeText, SLIDER_TEXT_LIMITS.badgeText);
              const titleText = truncateSliderText(slide.title, SLIDER_TEXT_LIMITS.title);
              const subtitleText = truncateSliderText(slide.subtitle, SLIDER_TEXT_LIMITS.subtitle);
              const descriptionText = truncateSliderText(
                slide.description,
                SLIDER_TEXT_LIMITS.description
              );
              const buttonLabel = truncateSliderText(
                slide.buttonText ||
                  (slide.type === "CONTENT_ONLY" ? "Shop Collection" : "Shop Now"),
                SLIDER_TEXT_LIMITS.buttonText
              );

              return (
                <CarouselItem
                  key={slide.id || idx}
                  className="pl-0 h-56 sm:h-88 md:h-108 lg:h-120 relative w-full"
                >
                  {/* VARIANT 1: IMAGE_ONLY */}
                  {slide.type === "IMAGE_ONLY" && (
                    <div className="relative w-full h-full bg-slate-100">
                      {slide.linkUrl ? (
                        <Link
                          href={slide.linkUrl}
                          className="block w-full h-full relative cursor-pointer"
                        >
                          {displayImage ? (
                            <Image
                              src={displayImage}
                              alt={titleText || "Hero Banner"}
                              fill
                              priority={idx === 0}
                              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 95vw, 1280px"
                              className="object-cover object-center"
                            />
                          ) : null}
                          <div className="absolute inset-0 bg-black/10 hover:bg-transparent transition-colors" />
                        </Link>
                      ) : (
                        <div className="w-full h-full relative">
                          {displayImage ? (
                            <Image
                              src={displayImage}
                              alt={titleText || "Hero Banner"}
                              fill
                              priority={idx === 0}
                              sizes="(max-width: 768px) 100vw, (max-width: 1280px) 95vw, 1280px"
                              className="object-cover object-center"
                            />
                          ) : null}
                        </div>
                      )}
                    </div>
                  )}

                  {/* VARIANT 2: IMAGE_BG_CONTENT (Background Image with Content Overlay) */}
                  {slide.type === "IMAGE_BG_CONTENT" && (
                    <div className="relative w-full h-full overflow-hidden bg-slate-900 flex items-center">
                      {/* Background Image */}
                      {displayImage && (
                        <Image
                          src={displayImage}
                          alt={titleText || "Slide Background"}
                          fill
                          priority={idx === 0}
                          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 95vw, 1280px"
                          className="object-cover object-center transition-transform duration-1000 ease-out group-hover:scale-105"
                        />
                      )}

                      {/* Gradient Scrim Overlay for high legibility */}
                      <div className="absolute inset-0 bg-linear-to-r from-slate-950/90 via-slate-900/65 to-slate-900/20 sm:via-slate-900/60 sm:to-black/20" />
                      <div className="absolute inset-0 bg-radial-at-c from-transparent via-black/15 to-black/50" />

                      {/* Content Container (padded on x to stay clear of mobile side arrows) */}
                      <div
                        className={`relative z-10 w-full max-w-2xl pb-6 pt-3 sm:py-0 space-y-1.5 sm:space-y-3.5 ${
                          total > 1 ? "px-10 sm:px-14 lg:px-16" : "px-4 sm:px-10 lg:px-14"
                        }`}
                      >
                        {badgeText && (
                          <div className="inline-flex max-w-full items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-md bg-white/10 backdrop-blur-md border border-white/20 text-white text-[10px] sm:text-xs font-semibold">
                            <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-300 shrink-0" />
                            <span className="truncate">{badgeText}</span>
                          </div>
                        )}

                        {titleText && (
                          <h2 className="text-lg sm:text-3xl md:text-4xl lg:text-5xl font-extrabold sm:font-black text-white tracking-tight leading-[1.2] sm:leading-[1.15] line-clamp-2">
                            {titleText}
                          </h2>
                        )}

                        {subtitleText && (
                          <p className="text-[11px] sm:text-sm md:text-base text-slate-200 leading-snug sm:leading-relaxed line-clamp-2 max-w-xl">
                            {subtitleText}
                          </p>
                        )}

                        {descriptionText && (
                          <p className="text-[11px] sm:text-xs text-slate-300 hidden md:line-clamp-2 max-w-lg">
                            {descriptionText}
                          </p>
                        )}

                        <div className="pt-1 sm:pt-1.5">
                          <Link
                            href={slide.linkUrl || "/products"}
                            className="inline-flex max-w-full items-center gap-1.5 sm:gap-2 h-8 sm:h-10 px-3.5 sm:px-5 rounded-md bg-brand-deep hover:bg-brand text-white text-[11px] sm:text-sm font-semibold transition cursor-pointer"
                          >
                            <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                            <span className="truncate max-w-44 sm:max-w-60 whitespace-nowrap">
                              {buttonLabel}
                            </span>
                            <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* VARIANT 3: CONTENT_ONLY (Stylized Gradient Promo Banner) */}
                  {slide.type === "CONTENT_ONLY" && (
                    <div
                      className={`relative w-full h-full overflow-hidden flex items-center justify-center text-center pt-3 pb-6 sm:py-10 ${
                        total > 1 ? "px-10 sm:px-14" : "px-4 sm:px-10"
                      } ${
                        slide.bgGradient
                          ? `bg-linear-to-br ${slide.bgGradient}`
                          : "bg-linear-to-br from-brand-deep via-[#0c5c9e] to-sky-600"
                      }`}
                      style={slide.bgColor ? { backgroundColor: slide.bgColor } : undefined}
                    >
                      {/* Subtle ambient lighting */}
                      <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none" />
                      <div className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-sky-500/20 blur-3xl pointer-events-none" />

                      {/* Centered Content */}
                      <div className="relative z-10 w-full max-w-2xl space-y-1.5 sm:space-y-3.5 flex flex-col items-center">
                        {badgeText && (
                          <div className="inline-flex max-w-full items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-md bg-white/15 backdrop-blur-md border border-white/20 text-white text-[10px] sm:text-xs font-semibold tracking-wide">
                            <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-rose-400 shrink-0" />
                            <span className="truncate">{badgeText}</span>
                          </div>
                        )}

                        {titleText && (
                          <h2 className="text-lg sm:text-3xl md:text-4xl lg:text-5xl font-extrabold sm:font-black text-white tracking-tight leading-[1.2] sm:leading-tight line-clamp-2">
                            {titleText}
                          </h2>
                        )}

                        {subtitleText && (
                          <p className="text-[11px] sm:text-sm md:text-base text-slate-100 leading-snug sm:leading-relaxed max-w-xl font-medium line-clamp-2">
                            {subtitleText}
                          </p>
                        )}

                        {descriptionText && (
                          <p className="text-[11px] sm:text-xs text-sky-100/90 hidden md:line-clamp-2 max-w-lg">
                            {descriptionText}
                          </p>
                        )}

                        <div className="pt-1 sm:pt-1.5">
                          <Link
                            href={slide.linkUrl || "/products"}
                            className="inline-flex max-w-full items-center gap-1.5 sm:gap-2 h-8 sm:h-10 px-4 sm:px-6 rounded-md bg-white text-slate-900 hover:bg-slate-100 text-[11px] sm:text-sm font-bold transition cursor-pointer"
                          >
                            <span className="truncate max-w-44 sm:max-w-60 whitespace-nowrap">
                              {buttonLabel}
                            </span>
                            <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-900 shrink-0" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}
                </CarouselItem>
              );
            })}
          </CarouselContent>

          {/* Shadcn Carousel Navigation (Previous / Next) */}
          {total > 1 && (
            <>
              <CarouselPrevious className="left-1.5 sm:left-4 z-20 h-7 w-7 sm:h-10 sm:w-10 rounded-md bg-white/90 hover:bg-white text-slate-800 border-slate-200 shadow-sm backdrop-blur-xs opacity-80 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer" />
              <CarouselNext className="right-1.5 sm:right-4 z-20 h-7 w-7 sm:h-10 sm:w-10 rounded-md bg-white/90 hover:bg-white text-slate-800 border-slate-200 shadow-sm backdrop-blur-xs opacity-80 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition cursor-pointer" />
            </>
          )}

          {/* Shadcn Carousel Pagination Dots */}
          {total > 1 && <CarouselDots className="bottom-2 sm:bottom-4" />}
        </Carousel>
      </div>
    </div>
  );
}
