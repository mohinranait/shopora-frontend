"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, ShieldCheck, ArrowDown } from "lucide-react";

export function LandingHeader() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };

    const rafId = window.requestAnimationFrame(handleScroll);
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
        isScrolled
          ? "border-slate-200/70 bg-white/75 backdrop-blur-md"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-3 sm:h-18 sm:gap-4 sm:px-6 lg:px-8">
        {/* Compact Brand Mark */}
        <Link href="/" className="group flex min-w-0 shrink-0 items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-deep text-white sm:h-9 sm:w-9">
            <ShoppingBag className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            Shopora<span className="text-brand">.</span>
          </span>
        </Link>

        {/* Subtle Trust Text (Desktop / Tablet) */}
        <div className="hidden items-center gap-1.5 text-xs font-medium text-slate-600 md:inline-flex">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>100% Authentic · Cash on Delivery Across Bangladesh</span>
        </div>

        {/* Focused Action CTA */}
        <a
          href="#order-form"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-brand-deep px-3.5 text-xs font-semibold text-white transition hover:bg-brand sm:h-10 sm:px-5 sm:text-sm"
        >
          <span>Order Now</span>
          <ArrowDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </a>
      </div>
    </header>
  );
}
