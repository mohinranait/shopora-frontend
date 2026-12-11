"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/ui/ProductCard";
import { IProductItem } from "@/types";

interface RelatedProductsProps {
  products: IProductItem[];
  categoryName?: string;
  categorySlug?: string;
}

export function RelatedProducts({
  products,
  categoryName,
  categorySlug,
}: RelatedProductsProps) {
  if (!products || products.length === 0) {
    return null;
  }

  return (
    <section className="space-y-5 pt-4">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 border-b border-slate-200 pb-3.5">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Similar Recommendations
          </span>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-0.5">
            Related Products You May Like
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Handpicked choices from {categoryName || "the same catalog category"}
          </p>
        </div>

        {categorySlug && (
          <Link
            href={`/products?category=${categorySlug}`}
            className="group inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:text-brand-deep transition-colors"
          >
            <span>View All in {categoryName || "Category"}</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </div>

      {/* Grid of Related Products */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-5 lg:gap-6">
        {products.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
