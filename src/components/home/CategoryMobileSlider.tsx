"use client";

import React, { useMemo } from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from "@/components/ui/carousel";
import type { ICategory } from "@/types";
import { CategoryCardItem } from "./CategoryCardItem";

export interface CategoryMobileSliderProps {
  categories: ICategory[];
}

const MOBILE_ITEMS_PER_SLIDE = 4; // 2 rows x 2 columns per mobile slide

/**
 * Mobile-only 2x2 Category Carousel (2 columns, 2 rows per slide).
 */
export function CategoryMobileSlider({ categories }: CategoryMobileSliderProps) {
  const slides = useMemo(() => {
    const pages: ICategory[][] = [];
    for (let i = 0; i < categories.length; i += MOBILE_ITEMS_PER_SLIDE) {
      pages.push(categories.slice(i, i + MOBILE_ITEMS_PER_SLIDE));
    }
    return pages;
  }, [categories]);

  if (slides.length === 0) return null;

  return (
    <div className="sm:hidden">
      <Carousel
        opts={{
          align: "start",
          loop: slides.length > 1,
        }}
        className="relative w-full"
      >
        <CarouselContent className="-ml-2.5">
          {slides.map((group, slideIdx) => (
            <CarouselItem key={slideIdx} className="pl-2.5">
              <div className="grid grid-cols-2 grid-rows-2 gap-2.5">
                {group.map((cat, idxInSlide) => (
                  <CategoryCardItem
                    key={cat.id}
                    category={cat}
                    colorIndex={slideIdx * MOBILE_ITEMS_PER_SLIDE + idxInSlide}
                  />
                ))}
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>

        {slides.length > 1 && (
          <>
            <CarouselPrevious
              variant="outline"
              size="icon"
              className="left-1 top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-full border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:border-brand hover:text-brand-deep"
            />
            <CarouselNext
              variant="outline"
              size="icon"
              className="right-1 top-1/2 z-10 h-8 w-8 -translate-y-1/2 rounded-full border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:border-brand hover:text-brand-deep"
            />
          </>
        )}
      </Carousel>
    </div>
  );
}
