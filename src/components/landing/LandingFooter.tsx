import React from "react";
import Link from "next/link";
import { ShoppingBag, ShieldCheck, Truck, RotateCcw } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-4 py-8 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <div className="space-y-1.5">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-deep text-white">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <span className="text-base font-bold tracking-tight text-white">
              Shopora<span className="text-brand">.</span>
            </span>
          </Link>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} Shopora Marketplace. Cash on Delivery across Bangladesh.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> Authentic Quality
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Truck className="h-4 w-4 text-brand" /> 48h Delivery
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RotateCcw className="h-4 w-4 text-amber-400" /> 7-Day Replacement
          </span>
          <Link
            href="/track-order"
            className="font-semibold text-sky-300 underline underline-offset-2 hover:text-white"
          >
            Track Order
          </Link>
        </div>
      </div>
    </footer>
  );
}
