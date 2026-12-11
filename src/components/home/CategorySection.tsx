import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import type { ICategory } from "@/types";
import { CategoryCardItem } from "./CategoryCardItem";
import { CategoryMobileSlider } from "./CategoryMobileSlider";

export function CategorySectionSkeleton() {
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="h-4 w-32 bg-slate-200 rounded-md animate-pulse mb-1" />
          <div className="h-6 w-44 bg-slate-200 rounded-md animate-pulse mb-1" />
          <div className="h-3 w-56 bg-slate-100 rounded-md animate-pulse" />
        </div>
        <div className="h-4 w-24 bg-slate-200 rounded-md animate-pulse" />
      </div>

      {/* Mobile 2x2 Slider Skeleton */}
      <div className="sm:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="flex flex-col items-center text-center p-3 rounded-xl border border-slate-200/80 bg-white/60 shadow-xs animate-pulse"
            >
              <div className="h-12 w-12 rounded-xl bg-slate-200 mb-2.5" />
              <div className="h-3.5 w-20 bg-slate-200 rounded-md mb-1.5" />
              <div className="h-2.5 w-12 bg-slate-100 rounded-md" />
            </div>
          ))}
        </div>
      </div>

      {/* Desktop / Tablet Grid Cards Skeleton */}
      <div className="hidden sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
          <div
            key={i}
            className="flex flex-col items-center text-center p-4 rounded-2xl border border-slate-200/80 bg-white/60 shadow-xs animate-pulse"
          >
            <div className="h-14 w-14 rounded-2xl bg-slate-200 mb-3" />
            <div className="h-3.5 w-20 bg-slate-200 rounded-md mb-1.5" />
            <div className="h-2.5 w-12 bg-slate-100 rounded-md" />
          </div>
        ))}
      </div>
    </section>
  );
}

export interface CategorySectionProps {
  initialCategories?: ICategory[];
}

/**
 * Pre-rendered Synchronous Category Section (Zero Streaming Delay, Zero CLS)
 * Renders a 2x2 touch carousel on mobile and a responsive multi-column grid on sm+.
 */
export function CategorySection({ initialCategories = [] }: CategorySectionProps) {
  if (!initialCategories || initialCategories.length === 0) {
    return null;
  }

  // Display top root or main categories (limit to 12 for clean responsive grid / 3 mobile slides)
  const displayCategories = initialCategories.slice(0, 12);

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-brand uppercase tracking-wider mb-0.5">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>Curated Collections</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Popular Categories
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Browse authentic products across top catalog niches in Bangladesh
          </p>
        </div>

        <Link
          href="/categories"
          className="group inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-brand hover:text-brand-deep transition-colors"
        >
          <span>All Categories</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>

      {/* Mobile: 2 rows x 2 columns Carousel */}
      <CategoryMobileSlider categories={displayCategories} />

      {/* Tablet / Desktop: Responsive Grid */}
      <div className="hidden sm:grid sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
        {displayCategories.map((cat, idx) => (
          <CategoryCardItem key={cat.id} category={cat} colorIndex={idx} />
        ))}
      </div>
    </section>
  );
}
