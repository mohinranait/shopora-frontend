import Link from "next/link";
import Image from "next/image";
import { ICategory, getCategoryImageUrl } from "@/types";

const CATEGORY_COLORS = [
  "from-blue-500 to-indigo-600 text-white",
  "from-purple-500 to-pink-600 text-white",
  "from-emerald-500 to-teal-600 text-white",
  "from-amber-500 to-orange-600 text-white",
  "from-rose-500 to-red-600 text-white",
  "from-cyan-500 to-blue-600 text-white",
  "from-violet-500 to-purple-600 text-white",
  "from-slate-700 to-slate-900 text-white",
];

export interface CategoryCardItemProps {
  category: ICategory;
  colorIndex: number;
}

/**
 * Shared Category Card used by both the desktop grid and the mobile 2x2 slider.
 */
export function CategoryCardItem({ category, colorIndex }: CategoryCardItemProps) {
  const imageUrl = getCategoryImageUrl(category);
  const gradient = CATEGORY_COLORS[colorIndex % CATEGORY_COLORS.length];

  return (
    <Link
      href={`/products?category=${encodeURIComponent(category.slug || category.id)}`}
      className="group relative flex min-w-0 flex-col items-center text-center p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/90 bg-white hover:border-brand/60 hover:shadow-md hover:shadow-brand/5 transition-all duration-200"
    >
      {/* Category Thumbnail / Avatar */}
      <div className="relative h-12 w-12 sm:h-14 sm:w-14 rounded-xl sm:rounded-2xl overflow-hidden mb-2.5 sm:mb-3 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 shadow-xs">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={category.useMedia?.alt || category.name}
            width={56}
            height={56}
            sizes="56px"
            className="w-full h-full object-cover object-center"
            loading="lazy"
          />
        ) : (
          <div
            className={`w-full h-full bg-linear-to-br ${gradient} flex items-center justify-center font-black text-base sm:text-lg`}
          >
            {category.name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      {/* Title & Subtitle */}
      <h3 className="text-xs font-bold text-slate-900 group-hover:text-brand transition-colors line-clamp-1 w-full">
        {category.name}
      </h3>
      <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-1 w-full">
        {category.description || "Verified Stock"}
      </p>
    </Link>
  );
}
