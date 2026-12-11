import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import { PackageSearch, ArrowRight } from "lucide-react";
import { fetchData } from "@/lib/fetchData";
import type { IProductItem } from "@/types";
import { ProductLandingView } from "@/components/landing/ProductLandingView";

const FEATURED_LANDING_SLUG = "premium-slim-fit-casual-cotton-shirt";

async function getLandingProductBySlug(slug: string): Promise<IProductItem | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 900 });
  cacheTag("products", `product-${slug}`);

  try {
    const product = await fetchData<IProductItem>(
      `/products/detail/${encodeURIComponent(slug)}`,
      {
        revalidate: 60,
        tags: [`product-${slug}`],
      }
    );
    return product ?? null;
  } catch (error) {
    console.error(`[LandingPage] Failed to fetch product "${slug}":`, error);
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const product = await getLandingProductBySlug(FEATURED_LANDING_SLUG);
  if (!product) {
    return {
      title: "Featured Product Offer | Shopora",
      description:
        "Order authentic verified seller products with Cash on Delivery across Bangladesh on Shopora.",
    };
  }
  return {
    title: `${product.name} | Shopora`,
    description:
      product.shortDescription ||
      `Order ${product.name} directly from ${product.seller?.storeName || "Shopora Verified Seller"}.`,
  };
}

function LandingSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 animate-pulse">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="h-6 w-44 rounded-full bg-slate-200" />
          <div className="h-12 w-full rounded-xl bg-slate-200" />
          <div className="h-5 w-4/5 rounded-lg bg-slate-100" />
          <div className="h-14 w-56 rounded-2xl bg-slate-200" />
          <div className="h-12 w-64 rounded-xl bg-slate-200" />
        </div>
        <div className="aspect-square rounded-3xl bg-slate-100 lg:col-span-6" />
      </div>
    </div>
  );
}

async function FeaturedProductLandingContent() {
  const product = await getLandingProductBySlug(FEATURED_LANDING_SLUG);

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <PackageSearch className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-2xl font-black text-slate-900">
          Featured Product Unavailable Right Now
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Could not load{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5">{FEATURED_LANDING_SLUG}</code>.
          Ensure the backend server is running and seeded.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-deep px-5 py-2.5 text-sm font-bold text-white hover:bg-brand"
          >
            <span>Browse Storefront</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return <ProductLandingView product={product} />;
}

export default function LandingPage() {
  return (
    <Suspense fallback={<LandingSkeleton />}>
      <FeaturedProductLandingContent />
    </Suspense>
  );
}
