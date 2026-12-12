"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, ArrowDown, PhoneCall } from "lucide-react";
import { useGetWebsiteSettingsQuery } from "@/redux";
import { buildWhatsAppHref, resolveContactChannels } from "@/lib/contact";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function LandingHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const { data: settings } = useGetWebsiteSettingsQuery();

  const contact = resolveContactChannels(settings?.contact_phone);
  const whatsappHref = buildWhatsAppHref(
    settings?.contact_phone,
    "Hello! I want to know more about ordering from Shopora."
  );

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
          ? "border-slate-200/80 bg-white/85 backdrop-blur-md"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2.5 px-3 sm:h-18 sm:gap-4 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <Link href="/" className="group flex min-w-0 shrink-0 items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-deep text-white sm:h-9 sm:w-9">
            <ShoppingBag className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            Shopora<span className="text-brand">.</span>
          </span>
        </Link>

        {/* Center Section Links (Desktop) */}
        <nav
          aria-label="Landing sections"
          className="hidden items-center gap-6 text-xs font-semibold text-slate-600 lg:flex"
        >
          <a href="#benefits" className="transition hover:text-brand-deep">
            Benefits
          </a>
          <a href="#reviews" className="transition hover:text-brand-deep">
            Reviews
          </a>
          <a href="#faq" className="transition hover:text-brand-deep">
            FAQ
          </a>
        </nav>

        {/* Quick WhatsApp, Call & Order CTA */}
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 sm:w-auto sm:gap-1.5 sm:px-3.5"
          >
            <WhatsAppIcon className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="hidden text-xs font-semibold sm:inline">WhatsApp</span>
          </a>

          <a
            href={contact.telHref}
            aria-label={`Call ${contact.display}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 sm:w-auto sm:gap-1.5 sm:px-3.5"
          >
            <PhoneCall className="h-4 w-4 shrink-0 text-slate-700" />
            <span className="hidden text-xs font-semibold md:inline">Call Us</span>
          </a>

          <a
            href="#order-form"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-brand-deep px-3.5 text-xs font-semibold text-white transition hover:bg-brand sm:h-10 sm:px-5 sm:text-sm"
          >
            <span>Order Now</span>
            <ArrowDown className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </a>
        </div>
      </div>
    </header>
  );
}
