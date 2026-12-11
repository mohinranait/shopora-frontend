import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cacheLife, cacheTag } from "next/cache";
import { fetchData } from "@/lib/fetchData";
import type { IProductItem } from "@/types";
import { ProductLandingView } from "@/components/landing/ProductLandingView";

type PageProps = {
  params: Promise<{ slug: string }>;
};

async function getProductBySlug(slug: string): Promise<IProductItem | null> {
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
    console.error(`[LandingSlugPage] Failed to fetch product "${slug}":`, error);
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    return { title: "Product Not Found | Shopora" };
  }
  return {
    title: `${product.name} | Shopora`,
    description:
      product.shortDescription ||
      `Order ${product.name} directly from ${product.seller?.storeName || "Shopora Verified Seller"}.`,
  };
}

function LandingSlugSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 animate-pulse">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="h-6 w-44 rounded-full bg-slate-200" />
          <div className="h-12 w-full rounded-xl bg-slate-200" />
          <div className="h-5 w-4/5 rounded-lg bg-slate-100" />
          <div className="h-14 w-56 rounded-2xl bg-slate-200" />
        </div>
        <div className="aspect-square rounded-3xl bg-slate-100 lg:col-span-6" />
      </div>
    </div>
  );
}

async function ProductLandingSlugContent({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) {
    notFound();
  }
  return <ProductLandingView product={product} />;
}

export default function ProductSlugLandingPage({ params }: PageProps) {
  return (
    <Suspense fallback={<LandingSlugSkeleton />}>
      <ProductLandingSlugContent params={params} />
    </Suspense>
  );
}
