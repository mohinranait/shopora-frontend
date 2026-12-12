"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowDown,
  Banknote,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  MapPin,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Truck,
  User,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  IOrderQuote,
  IProductItem,
  IReviewItem,
  PaymentMethod,
} from "@/types";
import { useAuth } from "@/context/AuthContext";
import { useGetProductReviewsQuery } from "@/redux/api/reviewApi";
import { CartApiError, cartApi } from "@/lib/cart/api";
import { formatTaka } from "@/lib/money";
import { createTrackingEventId, getBrowserTrackingContext } from "@/lib/tracking/cookies";
import { trackInitiateCheckout, trackViewProduct } from "@/lib/tracking";
import { doesVariantMatchOption, resolveUseMediaUrl } from "@/lib/swatches";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";

export interface ProductLandingViewProps {
  product: IProductItem;
}

interface SelectableVariantRow {
  rowKey: string;
  variantId: string | null;
  title: string;
  sku: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  image: string;
  attributes: Record<string, string> | null;
  isDefault: boolean;
}

const DIVISIONS = [
  "Dhaka",
  "Chattogram",
  "Khulna",
  "Rajshahi",
  "Barishal",
  "Sylhet",
  "Rangpur",
  "Mymensingh",
];

const PAYMENT_OPTIONS: {
  value: Extract<PaymentMethod, "COD" | "BKASH" | "NAGAD">;
  label: string;
  hint: string;
  icon: React.ReactNode;
}[] = [
  {
    value: "COD",
    label: "Cash on Delivery",
    hint: "Pay when you receive",
    icon: <Banknote className="h-4 w-4 text-emerald-600" />,
  },
  {
    value: "BKASH",
    label: "bKash",
    hint: "Pay via bKash after order",
    icon: <Smartphone className="h-4 w-4 text-pink-600" />,
  },
  {
    value: "NAGAD",
    label: "Nagad",
    hint: "Pay via Nagad after order",
    icon: <Smartphone className="h-4 w-4 text-orange-600" />,
  },
];

const SAVED_ADDRESS_KEY = "shopora_checkout_address";

const landingOrderSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name"),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine(
      (v) => /^(?:\+?88)?01[3-9]\d{8}$/.test(v),
      "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)"
    ),
  state: z.string().min(1, "Select your division"),
  city: z.string().trim().min(2, "Enter your city or district"),
  streetAddress: z.string().trim().min(5, "Enter your house, road and area"),
  notes: z.string().trim().max(300).optional(),
  paymentMethod: z.enum(["COD", "BKASH", "NAGAD"]),
});

type LandingOrderForm = z.input<typeof landingOrderSchema>;
type LandingOrderValues = z.output<typeof landingOrderSchema>;

function collectProductImages(product: IProductItem): string[] {
  const list: string[] = [];
  const pushUnique = (url: string | null | undefined) => {
    if (url && !list.includes(url)) list.push(url);
  };

  pushUnique(resolveUseMediaUrl(product.mainImage));

  if (Array.isArray(product.images)) {
    for (const img of product.images) {
      pushUnique(img.url || resolveUseMediaUrl(img.image));
    }
  }

  if (Array.isArray(product.variants)) {
    for (const variant of product.variants) {
      pushUnique(resolveUseMediaUrl(variant.image));
    }
  }

  if (Array.isArray(product.selectedAttributes)) {
    for (const attr of product.selectedAttributes) {
      for (const val of attr.values ?? []) {
        pushUnique(resolveUseMediaUrl(val.swatchImage));
        pushUnique(resolveUseMediaUrl(val.image));
      }
    }
  }

  if (list.length === 0) {
    list.push("/images/placeholder-product.svg");
  }

  return list;
}

function resolveVariantRowImage(
  product: IProductItem,
  variant: NonNullable<IProductItem["variants"]>[number],
  fallbackImage: string
): string {
  const direct = resolveUseMediaUrl(variant.image);
  if (direct) return direct;

  if (Array.isArray(product.selectedAttributes)) {
    for (const attr of product.selectedAttributes) {
      const attrName = attr.name || "Option";
      for (const val of attr.values ?? []) {
        if (doesVariantMatchOption(variant, attrName, val)) {
          const swatchUrl =
            resolveUseMediaUrl(val.swatchImage) || resolveUseMediaUrl(val.image);
          if (swatchUrl) return swatchUrl;
        }
      }
    }
  }

  return fallbackImage;
}

function buildSelectableRows(product: IProductItem, fallbackImage: string): SelectableVariantRow[] {
  const activeVariants = (product.variants ?? []).filter((v) => v.isActive !== false);

  if (activeVariants.length > 0) {
    return activeVariants.map((v, idx) => ({
      rowKey: String(v.id || v.sku || `variant-${idx}`),
      variantId: v.id ?? null,
      title: v.title || Object.values(v.attributes ?? {}).join(" / ") || product.name,
      sku: v.sku || product.sku,
      price: Number(v.price ?? product.basePrice),
      comparePrice: v.comparePrice ?? product.comparePrice ?? null,
      stock: Number(v.stock ?? 0),
      image: resolveVariantRowImage(product, v, fallbackImage),
      attributes: v.attributes ?? null,
      isDefault: Boolean(v.isDefault),
    }));
  }

  return [
    {
      rowKey: "default-product",
      variantId: null,
      title: product.name,
      sku: product.sku,
      price: Number(product.basePrice),
      comparePrice: product.comparePrice ?? null,
      stock: Number(product.stock ?? 0),
      image: fallbackImage,
      attributes: null,
      isDefault: true,
    },
  ];
}

function resolveVideoEmbed(rawUrl: string): { kind: "video" | "iframe"; src: string } {
  const url = rawUrl.trim();
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) || url.includes("/video/upload/")) {
    return { kind: "video", src: url };
  }

  const ytMatch = url.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  if (ytMatch?.[1]) {
    return { kind: "iframe", src: `https://www.youtube.com/embed/${ytMatch[1]}` };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch?.[1]) {
    return { kind: "iframe", src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  return { kind: "iframe", src: url };
}

const LANDING_FAQS = [
  {
    q: "Can I order multiple colors or sizes together?",
    a: "Yes! Check the boxes next to every color or size you want in Step 1 and set each quantity — they will all be placed in one single order.",
  },
  {
    q: "Do I have to pay in advance?",
    a: "No. Cash on Delivery is available across all 64 districts in Bangladesh — inspect your package and pay upon delivery.",
  },
  {
    q: "How fast will I receive my order?",
    a: "Orders are dispatched within 24 hours. Delivery takes 24–48 hours inside Dhaka and 2–4 business days nationwide.",
  },
  {
    q: "What if a size or color doesn't fit as expected?",
    a: "You are covered by Shopora's 7-Day Easy Replacement Policy. You can request a quick size exchange or replacement directly from your order tracking page.",
  },
];

const inputClass = (hasError?: boolean) =>
  `w-full min-w-0 rounded-md border bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 ${
    hasError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
      : "border-slate-300 focus:border-brand-deep focus:ring-brand/15"
  }`;

export function ProductLandingView({ product }: ProductLandingViewProps) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  const allImages = useMemo(() => collectProductImages(product), [product]);
  const primaryImage = allImages[0];

  const selectableRows = useMemo(
    () => buildSelectableRows(product, primaryImage),
    [product, primaryImage]
  );

  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>(() => {
    const defaultRow =
      selectableRows.find((r) => r.isDefault && r.stock > 0) ||
      selectableRows.find((r) => r.stock > 0);
    return defaultRow ? { [defaultRow.rowKey]: 1 } : {};
  });

  // Slider & active thumbnail state
  const [galleryApi, setGalleryApi] = useState<CarouselApi>();
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);

  const [isOverviewExpanded, setIsOverviewExpanded] = useState<boolean>(false);
  const [couponInput, setCouponInput] = useState<string>("");
  const [appliedCoupon, setAppliedCoupon] = useState<string>("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [quote, setQuote] = useState<IOrderQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Smart mobile sticky bar visibility: hides when near/inside #order-form, shows when away
  const orderSectionRef = useRef<HTMLElement | null>(null);
  const [isNearOrderForm, setIsNearOrderForm] = useState<boolean>(false);

  const { data: liveReviews } = useGetProductReviewsQuery(product.id);
  const reviews: IReviewItem[] =
    liveReviews && liveReviews.length > 0 ? liveReviews : product.reviews ?? [];

  const videoConfig = useMemo(
    () => (product.videoUrl ? resolveVideoEmbed(product.videoUrl) : null),
    [product.videoUrl]
  );

  const plainDescriptionLength = useMemo(() => {
    const raw = product.description || product.shortDescription || "";
    return raw.replace(/<[^>]+>/g, " ").trim().length;
  }, [product.description, product.shortDescription]);

  const showOverviewToggle = plainDescriptionLength > 180;

  // Sync slider active index with Embla
  useEffect(() => {
    if (!galleryApi) return;

    const onSelect = () => {
      setActiveSlideIndex(galleryApi.selectedScrollSnap());
    };

    onSelect();
    galleryApi.on("select", onSelect);
    galleryApi.on("reInit", onSelect);

    return () => {
      galleryApi.off("select", onSelect);
      galleryApi.off("reInit", onSelect);
    };
  }, [galleryApi]);

  // Observe #order-form proximity to toggle mobile sticky bar
  useEffect(() => {
    const target = orderSectionRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsNearOrderForm(entry.isIntersecting);
        }
      },
      {
        root: null,
        rootMargin: "100px 0px 100px 0px",
        threshold: 0.02,
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const jumpToImageUrl = (url: string | null | undefined) => {
    if (!url) return;
    const idx = allImages.indexOf(url);
    if (idx >= 0) {
      setActiveSlideIndex(idx);
      galleryApi?.scrollTo(idx);
    }
  };

  const selectedItems = useMemo(
    () =>
      selectableRows
        .filter((row) => (selectedQuantities[row.rowKey] ?? 0) > 0 && row.stock > 0)
        .map((row) => ({
          row,
          quantity: Math.min(selectedQuantities[row.rowKey] ?? 1, row.stock),
        })),
    [selectableRows, selectedQuantities]
  );

  const checkoutLines = useMemo(
    () =>
      selectedItems.map(({ row, quantity }) => ({
        productId: product.id,
        variantId: row.variantId,
        quantity,
      })),
    [selectedItems, product.id]
  );

  const checkoutLinesKey = JSON.stringify(checkoutLines);

  const totalUnits = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const fallbackSubtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.row.price * item.quantity, 0),
    [selectedItems]
  );

  const anyInStock = selectableRows.some((r) => r.stock > 0);

  const minPrice = useMemo(
    () => Math.min(...selectableRows.map((r) => r.price)),
    [selectableRows]
  );
  const maxComparePrice = product.comparePrice ?? null;
  const heroSavings =
    maxComparePrice && maxComparePrice > minPrice ? maxComparePrice - minPrice : 0;
  const heroDiscountPercent =
    maxComparePrice && maxComparePrice > minPrice
      ? Math.round(((maxComparePrice - minPrice) / maxComparePrice) * 100)
      : null;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LandingOrderForm, unknown, LandingOrderValues>({
    resolver: zodResolver(landingOrderSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      state: "Dhaka",
      city: "",
      streetAddress: "",
      notes: "",
      paymentMethod: "COD",
    },
  });

  const paymentMethod = useWatch({ control, name: "paymentMethod" });

  useEffect(() => {
    let saved: Partial<LandingOrderForm> = {};
    try {
      saved = JSON.parse(localStorage.getItem(SAVED_ADDRESS_KEY) || "{}");
    } catch {
      saved = {};
    }
    reset((current) => ({
      ...current,
      ...saved,
      fullName: saved.fullName || user?.name || current.fullName,
      phone: saved.phone || user?.phone || current.phone,
      state: saved.state || current.state || "Dhaka",
      paymentMethod: current.paymentMethod,
    }));
  }, [user, reset]);

  useEffect(() => {
    let active = true;
    const parsedLines = JSON.parse(checkoutLinesKey) as typeof checkoutLines;

    const timer = setTimeout(async () => {
      if (parsedLines.length === 0) {
        if (active) {
          setQuote(null);
          setCouponError(null);
        }
        return;
      }

      setQuoteLoading(true);
      try {
        const res = await cartApi.quote(parsedLines, appliedCoupon || undefined);
        if (!active) return;
        setQuote(res);
        if (appliedCoupon && !res.coupon) {
          setCouponError(res.couponMessage || "Invalid or inapplicable coupon code");
        } else {
          setCouponError(null);
        }
      } catch {
        if (!active) return;
        setQuote(null);
      } finally {
        if (active) setQuoteLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [checkoutLinesKey, appliedCoupon]);

  const toggleRowSelection = (row: SelectableVariantRow) => {
    if (row.stock <= 0) {
      toast.info(`${row.title} is currently out of stock`);
      return;
    }

    setSelectedQuantities((prev) => {
      const currentQty = prev[row.rowKey] ?? 0;
      if (currentQty > 0) {
        const next = { ...prev };
        delete next[row.rowKey];
        return next;
      }
      return { ...prev, [row.rowKey]: 1 };
    });

    jumpToImageUrl(row.image);
  };

  const updateRowQuantity = (row: SelectableVariantRow, delta: number) => {
    if (row.stock <= 0) return;

    setSelectedQuantities((prev) => {
      const currentQty = prev[row.rowKey] ?? 0;
      const nextQty = currentQty + delta;

      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[row.rowKey];
        return next;
      }

      if (nextQty > row.stock) {
        toast.info(`Only ${row.stock} units available for ${row.title}`);
        return { ...prev, [row.rowKey]: row.stock };
      }

      return { ...prev, [row.rowKey]: nextQty };
    });

    if (delta > 0) {
      jumpToImageUrl(row.image);
    }
  };

  const selectAllAvailable = () => {
    const next: Record<string, number> = {};
    for (const row of selectableRows) {
      if (row.stock > 0) {
        next[row.rowKey] = Math.max(1, selectedQuantities[row.rowKey] ?? 1);
      }
    }
    setSelectedQuantities(next);
  };

  const clearAllSelections = () => {
    setSelectedQuantities({});
  };

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setAppliedCoupon(code);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon("");
    setCouponInput("");
    setCouponError(null);
  };

  const activeQuote = selectedItems.length > 0 ? quote : null;
  const displaySubtotal = activeQuote?.subtotal ?? fallbackSubtotal;
  const displayShipping = activeQuote?.shippingFee ?? 0;
  const displayDiscount = activeQuote?.discount ?? 0;
  const displayTotal =
    selectedItems.length === 0
      ? 0
      : activeQuote?.totalAmount ??
        Math.max(0, fallbackSubtotal + displayShipping - displayDiscount);

  const trackedProductIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!product?.id || trackedProductIdRef.current === product.id) return;
    trackedProductIdRef.current = product.id;

    trackViewProduct({
      id: product.id,
      name: product.name,
      sku: product.sku,
      category: product.category?.name || null,
      price: minPrice,
      quantity: 1,
      seller: product.seller
        ? {
            id: product.seller.id,
            storeName: product.seller.storeName,
            metaPixelId: product.seller.metaPixelId ?? null,
            gaMeasurementId: product.seller.gaMeasurementId ?? null,
          }
        : null,
    });
  }, [product, minPrice]);

  const onSubmitOrder = async (values: LandingOrderValues) => {
    if (checkoutLines.length === 0) {
      toast.error("Please select at least one variant / item to order");
      const step1 = document.getElementById("variant-selection");
      step1?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSubmitting(true);
    try {
      trackInitiateCheckout(
        selectedItems.map(({ row, quantity }) => ({
          id: product.id,
          name: product.name,
          variant: row.title,
          category: product.category?.name || null,
          price: row.price,
          quantity,
          seller: product.seller
            ? {
                id: product.seller.id,
                storeName: product.seller.storeName,
                metaPixelId: product.seller.metaPixelId ?? null,
                gaMeasurementId: product.seller.gaMeasurementId ?? null,
              }
            : null,
        })),
        quote?.coupon?.code
      );

      const trackingCtx = getBrowserTrackingContext(createTrackingEventId("purchase"));
      const order = await cartApi.checkout({
        items: checkoutLines,
        shippingAddress: {
          fullName: values.fullName,
          phone: values.phone,
          streetAddress: values.streetAddress,
          city: values.city,
          state: values.state,
          country: "Bangladesh",
        },
        paymentMethod: values.paymentMethod,
        couponCode: quote?.coupon?.code || undefined,
        notes: values.notes || undefined,
        guestEmail: !isAuthenticated && user?.email ? user.email : undefined,
        guestPhone: values.phone,
        tracking: trackingCtx,
      });

      try {
        const { notes: _notes, paymentMethod: _pm, ...address } = values;
        void _notes;
        void _pm;
        localStorage.setItem(SAVED_ADDRESS_KEY, JSON.stringify(address));
        sessionStorage.setItem(
          "shopora_last_order",
          JSON.stringify({
            ...order,
            itemCount: totalUnits,
            phone: values.phone,
            address: `${values.streetAddress}, ${values.city}, ${values.state}`,
          })
        );
      } catch {
        // storage unavailable
      }

      toast.success("Order confirmed! Redirecting to your receipt...");
      router.replace(`/checkout/success?order=${encodeURIComponent(order.orderNumber)}`);
    } catch (error) {
      toast.error(
        error instanceof CartApiError || error instanceof Error
          ? error.message
          : "Could not complete your order. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="overflow-x-clip bg-white pb-20 text-slate-900 sm:pb-0">
      {/* ================================================================= */}
      {/* 1. HERO: TITLE -> SHORT DESC -> PRICE -> IMAGE SLIDER             */}
      {/* Clean flat e-commerce aesthetic (crisp borders, tight radii)      */}
      {/* ================================================================= */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 px-3 pt-4 pb-8 sm:gap-6 sm:px-6 sm:py-10 lg:grid-cols-12 lg:items-start lg:gap-x-10 lg:gap-y-5 lg:px-8 lg:py-12">
          {/* BLOCK 1: Title, Short Desc & Price (Always visible above Image on Mobile) */}
          <div className="min-w-0 space-y-2 sm:space-y-3 lg:col-span-6 lg:col-start-1 lg:row-start-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold sm:text-xs">
              {heroDiscountPercent !== null && heroDiscountPercent > 0 && (
                <span className="rounded bg-rose-600 px-2 py-0.5 font-bold text-white">
                  {heroDiscountPercent}% OFF
                </span>
              )}
              <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span>{product.ratingAverage ? product.ratingAverage.toFixed(1) : "4.7"}</span>
                <span className="text-slate-400">·</span>
                <span>{product.totalSold || 0} sold</span>
              </span>
            </div>

            <h1 className="text-xl font-extrabold leading-snug tracking-tight text-slate-900 sm:text-3xl lg:text-4xl lg:leading-tight">
              {product.name}
            </h1>

            <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 sm:line-clamp-none sm:text-sm">
              {product.shortDescription ||
                "Crafted for breathable all-day comfort, clean tailoring, and effortless everyday style."}
            </p>

            {/* Price Row (Right above Image on Mobile) */}
            <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 sm:inline-flex sm:gap-3 sm:px-4 sm:py-2.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-2xl font-black tracking-tight text-brand-deep sm:text-3xl">
                  {formatTaka(minPrice)}
                </span>
                {maxComparePrice && maxComparePrice > minPrice && (
                  <span className="text-sm text-slate-400 line-through">
                    {formatTaka(maxComparePrice)}
                  </span>
                )}
              </div>
              {heroSavings > 0 && (
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                  Save {formatTaka(heroSavings)}
                </span>
              )}
            </div>
          </div>

          {/* BLOCK 2: Product Image Slider + Clickable Bottom Thumbnails */}
          <div className="min-w-0 space-y-2.5 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1">
            {allImages.length > 1 ? (
              <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                <Carousel
                  setApi={setGalleryApi}
                  opts={{ loop: true, align: "start" }}
                  className="w-full"
                >
                  <CarouselContent className="-ml-0">
                    {allImages.map((imgUrl, idx) => (
                      <CarouselItem key={`${imgUrl}-${idx}`} className="pl-0">
                        <div className="relative aspect-4/3 w-full bg-white sm:aspect-square">
                          <Image
                            src={imgUrl}
                            alt={`${product.name} - view ${idx + 1}`}
                            fill
                            priority={idx === 0}
                            sizes="(max-width: 1024px) 100vw, 50vw"
                            className="object-contain p-3 sm:p-5"
                          />
                        </div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>

                  <button
                    type="button"
                    onClick={() => galleryApi?.scrollPrev()}
                    aria-label="Previous product image"
                    className="absolute left-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md border border-slate-200 bg-white/90 text-slate-700 transition hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryApi?.scrollNext()}
                    aria-label="Next product image"
                    className="absolute right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md border border-slate-200 bg-white/90 text-slate-700 transition hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </Carousel>

                {product.isFreeShipping && (
                  <span className="absolute left-3 top-3 z-10 rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                    Free Shipping
                  </span>
                )}
              </div>
            ) : (
              <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg border border-slate-200 bg-white sm:aspect-square">
                <Image
                  src={allImages[0]}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-contain p-3 sm:p-5"
                />
                {product.isFreeShipping && (
                  <span className="absolute left-3 top-3 rounded bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                    Free Shipping
                  </span>
                )}
              </div>
            )}

            {/* Clickable Bottom Thumbnails (when multiple images exist) */}
            {allImages.length > 1 && (
              <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
                {allImages.map((imgUrl, idx) => {
                  const isActive = activeSlideIndex === idx;
                  return (
                    <button
                      key={`thumb-${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => {
                        setActiveSlideIndex(idx);
                        galleryApi?.scrollTo(idx);
                      }}
                      aria-label={`Show image ${idx + 1}`}
                      className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-md border bg-white transition cursor-pointer sm:h-16 sm:w-16 ${
                        isActive
                          ? "border-brand-deep ring-2 ring-brand/30"
                          : "border-slate-200 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={imgUrl}
                        alt={`${product.name} thumbnail ${idx + 1}`}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* BLOCK 3: Action Buttons & Trust Strip */}
          <div className="min-w-0 space-y-3.5 lg:col-span-6 lg:col-start-1 lg:row-start-2">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href="#order-form"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-brand-deep px-6 text-sm font-bold text-white transition hover:bg-brand"
              >
                <span>Order Now — Cash on Delivery</span>
                <ArrowDown className="h-4 w-4" />
              </a>
              {videoConfig ? (
                <a
                  href="#product-video"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  <Video className="h-4 w-4 text-rose-600" />
                  <span>Watch Video</span>
                </a>
              ) : (
                <a
                  href="#benefits"
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  <span>Product Details</span>
                </a>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600 sm:text-xs">
              <div className="flex items-center gap-1.5 font-medium">
                <PackageCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">Cash on Delivery</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <Truck className="h-4 w-4 shrink-0 text-brand" />
                <span className="truncate">48h Delivery</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <RotateCcw className="h-4 w-4 shrink-0 text-amber-600" />
                <span className="truncate">7-Day Exchange</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 2. PRODUCT VIDEO DEMO (shown whenever product.videoUrl is set)    */}
      {/* ================================================================= */}
      {videoConfig && (
        <section
          id="product-video"
          className="scroll-mt-14 border-b border-slate-200 bg-slate-950 py-10 text-white sm:py-12"
        >
          <div className="mx-auto max-w-4xl px-3 sm:px-6 lg:px-8">
            <div className="mb-5 text-center">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-sky-300">
                <Video className="h-4 w-4 text-rose-400" />
                <span>Product Video</span>
              </span>
              <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
                Watch Product Demo
              </h2>
            </div>

            <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-slate-800 bg-black">
              {videoConfig.kind === "video" ? (
                <video
                  src={videoConfig.src}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-contain"
                />
              ) : (
                <iframe
                  src={videoConfig.src}
                  title={`${product.name} video demo`}
                  className="absolute inset-0 h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              )}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* 3. PRODUCT HIGHLIGHTS & COLLAPSIBLE OVERVIEW                      */}
      {/* ================================================================= */}
      <section
        id="benefits"
        className="scroll-mt-14 mx-auto max-w-6xl px-3 py-10 sm:px-6 sm:py-12 lg:px-8"
      >
        <div className="mb-6">
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Product Highlights &amp; Overview
          </h2>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Quality-checked apparel built for comfort, fit, and everyday reliability.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <Sparkles className="h-5 w-5 text-brand-deep" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900">Breathable Comfort</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Soft, skin-friendly fabric suited for all-day wear in Bangladesh weather.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900">Tailored Smart Fit</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Clean cut that works smoothly for office hours and weekend casual wear.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <ShieldCheck className="h-5 w-5 text-amber-600" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900">Quality Checked</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Verified stitching &amp; sizing backed by {product.warranty || "7-Day Replacement"}.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <Truck className="h-5 w-5 text-brand" />
            <h3 className="mt-2.5 text-sm font-bold text-slate-900">Cash on Delivery</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Fast 48h doorstep delivery across 64 districts — inspect and pay on arrival.
            </p>
          </div>
        </div>

        {/* Full Product Overview with Show More / Show Less */}
        <div className="mt-6 grid gap-6 rounded-lg border border-slate-200 bg-white p-4 sm:p-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <h3 className="text-base font-bold text-slate-900">Full Product Overview</h3>

            <div className="relative mt-2.5">
              <div
                className={`overflow-hidden transition-all duration-300 ${
                  showOverviewToggle && !isOverviewExpanded ? "max-h-32" : "max-h-none"
                }`}
              >
                {product.description ? (
                  <div
                    className="prose prose-sm max-w-none wrap-break-word text-slate-600 [&_img]:h-auto [&_img]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:overflow-x-auto"
                    dangerouslySetInnerHTML={{ __html: product.description }}
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-slate-600">
                    {product.shortDescription}
                  </p>
                )}
              </div>

              {showOverviewToggle && !isOverviewExpanded && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-white via-white/85 to-transparent"
                />
              )}
            </div>

            {showOverviewToggle && (
              <button
                type="button"
                aria-expanded={isOverviewExpanded}
                onClick={() => setIsOverviewExpanded((prev) => !prev)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-brand-deep transition hover:bg-slate-100 cursor-pointer"
              >
                <span>{isOverviewExpanded ? "Show Less" : "Show More"}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    isOverviewExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>
            )}
          </div>

          <dl className="grid min-w-0 grid-cols-2 gap-2.5 self-start lg:col-span-5">
            <div className="min-w-0 rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                SKU
              </dt>
              <dd className="mt-0.5 truncate text-xs font-bold text-slate-900">{product.sku}</dd>
            </div>
            <div className="min-w-0 rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Category
              </dt>
              <dd className="mt-0.5 truncate text-xs font-bold text-slate-900">
                {product.category?.name || "Apparel"}
              </dd>
            </div>
            <div className="min-w-0 rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Brand
              </dt>
              <dd className="mt-0.5 truncate text-xs font-bold text-slate-900">
                {product.brand?.name || "Official"}
              </dd>
            </div>
            <div className="min-w-0 rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Warranty
              </dt>
              <dd className="mt-0.5 truncate text-xs font-bold text-slate-900">
                {product.warranty || "7-Day Replacement"}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ================================================================= */}
      {/* 4. CUSTOMER REVIEWS                                               */}
      {/* ================================================================= */}
      <section
        id="reviews"
        className="scroll-mt-14 border-y border-slate-200 bg-slate-50 py-10 sm:py-12"
      >
        <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                Customer Reviews
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Verified feedback from customers across Bangladesh.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 sm:text-sm">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span>{product.ratingAverage ? product.ratingAverage.toFixed(1) : "4.7"} / 5.0</span>
              <span className="text-xs font-medium text-slate-500">
                ({reviews.length || product.ratingCount || 0})
              </span>
            </div>
          </div>

          {reviews.length > 0 ? (
            <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {reviews.slice(0, 3).map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"
                          }`}
                        />
                      ))}
                    </div>
                    {rev.comment && (
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{rev.comment}</p>
                    )}
                  </div>
                  <p className="mt-3 text-xs font-bold text-slate-900">
                    {rev.user?.name || "Verified Buyer"}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-lg border border-slate-200 bg-white p-5 text-center text-xs text-slate-500">
              Rated {product.ratingAverage ? product.ratingAverage.toFixed(1) : "4.7"} stars across{" "}
              {product.ratingCount || 0} verified orders.
            </div>
          )}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 5. FAQ SECTION                                                    */}
      {/* ================================================================= */}
      <section className="mx-auto max-w-3xl px-3 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="text-center">
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-5 space-y-2">
          {LANDING_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={faq.q}
                className="overflow-hidden rounded-lg border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-xs font-bold text-slate-900 hover:bg-slate-50 cursor-pointer sm:px-5 sm:text-sm"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-4 py-3 text-xs leading-relaxed text-slate-600 sm:px-5 sm:text-sm">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* 6. ACTION: MULTI-VARIANT ROW SELECTOR + ON-PAGE EXPRESS CHECKOUT  */}
      {/* ================================================================= */}
      <section
        id="order-form"
        ref={orderSectionRef}
        className="scroll-mt-14 border-t border-slate-200 bg-slate-50 py-10 sm:py-14"
      >
        <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded bg-brand-deep px-3 py-1 text-xs font-bold text-white">
              <Lock className="h-3.5 w-3.5" /> 1-Step Express Order
            </span>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Select Your Options &amp; Confirm Order
            </h2>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Check one or multiple options below, adjust quantities, and enter your delivery info.
            </p>
          </div>

          <form
            onSubmit={handleSubmit(onSubmitOrder)}
            noValidate
            className="mt-7 grid items-start gap-6 lg:grid-cols-12 lg:gap-8"
          >
            {/* Left Column: Multi-Select Variant Rows + Delivery Form */}
            <div className="min-w-0 space-y-5 lg:col-span-7">
              {/* Step 1: Multi-Select Variant Rows */}
              <div
                id="variant-selection"
                className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
              >
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-brand-deep text-xs font-bold text-white">
                      1
                    </span>
                    <span>
                      {selectableRows.length > 1
                        ? `Choose Variant(s) & Qty (${selectedItems.length} selected)`
                        : "Choose Product & Quantity"}
                    </span>
                  </h3>

                  {selectableRows.length > 1 && (
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={selectAllAvailable}
                        className="text-brand-deep hover:underline cursor-pointer"
                      >
                        Select all
                      </button>
                      {selectedItems.length > 0 && (
                        <>
                          <span className="text-slate-300">|</span>
                          <button
                            type="button"
                            onClick={clearAllSelections}
                            className="text-slate-500 hover:text-slate-800 hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  {selectableRows.map((row) => {
                    const qty = selectedQuantities[row.rowKey] ?? 0;
                    const isChecked = qty > 0 && row.stock > 0;
                    const outOfStock = row.stock <= 0;

                    return (
                      <div
                        key={row.rowKey}
                        className={`flex flex-col gap-2.5 rounded-md border p-3 transition sm:flex-row sm:items-center sm:justify-between ${
                          outOfStock
                            ? "border-slate-200 bg-slate-50 opacity-60"
                            : isChecked
                            ? "border-brand-deep bg-sky-50/40"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div
                          onClick={() => toggleRowSelection(row)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 sm:gap-3"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={outOfStock}
                            onChange={() => toggleRowSelection(row)}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Select ${row.title}`}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition ${
                              isChecked
                                ? "border-brand-deep bg-brand-deep text-white"
                                : "border-slate-300 bg-white"
                            }`}
                          >
                            {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>

                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded border border-slate-200 bg-white">
                            <Image
                              src={row.image}
                              alt={row.title}
                              fill
                              sizes="48px"
                              className="object-contain p-0.5"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                              {row.title}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                              <span className="truncate">SKU: {row.sku}</span>
                              <span>•</span>
                              {outOfStock ? (
                                <span className="font-semibold text-rose-600">Out of stock</span>
                              ) : (
                                <span className="font-medium text-emerald-700">
                                  {row.stock} in stock
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0">
                          <div className="text-left sm:text-right">
                            <p className="text-sm font-extrabold text-brand-deep">
                              {formatTaka(row.price)}
                            </p>
                            {row.comparePrice && row.comparePrice > row.price && (
                              <p className="text-[11px] text-slate-400 line-through">
                                {formatTaka(row.comparePrice)}
                              </p>
                            )}
                          </div>

                          <div className="inline-flex items-center rounded-md border border-slate-300 bg-white">
                            <button
                              type="button"
                              disabled={outOfStock || qty <= 0}
                              onClick={() => updateRowQuantity(row, -1)}
                              aria-label={`Decrease quantity for ${row.title}`}
                              className="flex h-8 w-8 items-center justify-center text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-bold text-slate-900">
                              {qty}
                            </span>
                            <button
                              type="button"
                              disabled={outOfStock || qty >= row.stock}
                              onClick={() => updateRowQuantity(row, 1)}
                              aria-label={`Increase quantity for ${row.title}`}
                              className="flex h-8 w-8 items-center justify-center text-slate-600 transition hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Delivery Information */}
              <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
                <h3 className="mb-3.5 flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-brand-deep text-xs font-bold text-white">
                    2
                  </span>
                  <User className="h-4 w-4 text-slate-400" />
                  <span>Delivery Details</span>
                </h3>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name *
                    </span>
                    <input
                      {...register("fullName")}
                      autoComplete="name"
                      placeholder="e.g. Rahim Uddin"
                      className={inputClass(!!errors.fullName)}
                    />
                    {errors.fullName && (
                      <span className="mt-1 block text-xs text-rose-600">
                        {errors.fullName.message}
                      </span>
                    )}
                  </label>

                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">
                      Mobile Number *
                    </span>
                    <input
                      {...register("phone")}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      placeholder="01XXXXXXXXX"
                      className={inputClass(!!errors.phone)}
                    />
                    {errors.phone && (
                      <span className="mt-1 block text-xs text-rose-600">
                        {errors.phone.message}
                      </span>
                    )}
                  </label>

                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">
                      Division *
                    </span>
                    <select {...register("state")} className={inputClass(!!errors.state)}>
                      <option value="">Select division</option>
                      {DIVISIONS.map((div) => (
                        <option key={div} value={div}>
                          {div}
                        </option>
                      ))}
                    </select>
                    {errors.state && (
                      <span className="mt-1 block text-xs text-rose-600">
                        {errors.state.message}
                      </span>
                    )}
                  </label>

                  <label className="block min-w-0">
                    <span className="mb-1 block text-xs font-semibold text-slate-700">
                      City / District *
                    </span>
                    <input
                      {...register("city")}
                      placeholder="e.g. Dhaka / Chattogram"
                      className={inputClass(!!errors.city)}
                    />
                    {errors.city && (
                      <span className="mt-1 block text-xs text-rose-600">
                        {errors.city.message}
                      </span>
                    )}
                  </label>

                  <label className="block min-w-0 sm:col-span-2">
                    <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span>Full Delivery Address *</span>
                    </span>
                    <input
                      {...register("streetAddress")}
                      autoComplete="street-address"
                      placeholder="House, Road, Area / Thana (e.g. House 12, Road 4, Dhanmondi)"
                      className={inputClass(!!errors.streetAddress)}
                    />
                    {errors.streetAddress && (
                      <span className="mt-1 block text-xs text-rose-600">
                        {errors.streetAddress.message}
                      </span>
                    )}
                  </label>

                  <label className="block min-w-0 sm:col-span-2">
                    <span className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>Order Note</span>
                      <span className="font-normal text-slate-400">Optional</span>
                    </span>
                    <input
                      {...register("notes")}
                      placeholder="Preferred delivery time or landmark..."
                      className={inputClass(false)}
                    />
                  </label>
                </div>
              </div>

              {/* Step 3: Payment Method */}
              <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
                <h3 className="mb-3.5 flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-brand-deep text-xs font-bold text-white">
                    3
                  </span>
                  <span>Payment Method</span>
                </h3>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const selected = paymentMethod === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex cursor-pointer flex-col gap-1 rounded-md border p-3 transition ${
                          selected
                            ? "border-brand-deep bg-sky-50/50"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <input
                          type="radio"
                          value={opt.value}
                          {...register("paymentMethod")}
                          className="sr-only"
                        />
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            {opt.icon}
                            <span>{opt.label}</span>
                          </span>
                          {selected && <Check className="h-3.5 w-3.5 text-brand-deep" />}
                        </div>
                        <span className="text-[11px] text-slate-500">{opt.hint}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Sticky Multi-Item Order Summary & Confirm */}
            <div className="min-w-0 lg:sticky lg:top-20 lg:col-span-5">
              <div className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="text-base font-bold text-slate-900">Order Summary</h3>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {totalUnits} item{totalUnits === 1 ? "" : "s"}
                  </span>
                </div>

                {/* Selected Variant Items List */}
                <div className="mt-3.5 max-h-60 space-y-2 overflow-y-auto pr-1">
                  {selectedItems.length > 0 ? (
                    selectedItems.map(({ row, quantity }) => (
                      <div
                        key={row.rowKey}
                        className="flex items-center gap-2.5 rounded-md border border-slate-100 bg-slate-50 p-2"
                      >
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded border border-slate-200 bg-white">
                          <Image
                            src={row.image}
                            alt={row.title}
                            fill
                            sizes="44px"
                            className="object-contain p-0.5"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900">
                            {row.title}
                          </p>
                          <p className="text-[11px] font-semibold text-brand-deep">
                            {formatTaka(row.price)} × {quantity}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900">
                            {formatTaka(row.price * quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleRowSelection(row)}
                            aria-label={`Remove ${row.title}`}
                            className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-md border border-dashed border-amber-300 bg-amber-50 p-3.5 text-center text-xs font-medium text-amber-800">
                      No options selected yet. Please check at least one option.
                    </div>
                  )}
                </div>

                {/* Coupon Code Box */}
                <div className="mt-4">
                  <div className="flex gap-2">
                    <div className="relative min-w-0 flex-1">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Promo / coupon code"
                        aria-label="Coupon code"
                        className="w-full min-w-0 rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-brand-deep"
                      />
                    </div>
                    {appliedCoupon ? (
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-300 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" /> Remove
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={!couponInput.trim() || quoteLoading || selectedItems.length === 0}
                        className="shrink-0 rounded-md bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                  {couponError && <p className="mt-1.5 text-xs text-rose-600">{couponError}</p>}
                  {quote?.coupon && !couponError && (
                    <p className="mt-1.5 text-xs font-semibold text-emerald-600">
                      Coupon {quote.coupon.code} applied (-{formatTaka(displayDiscount)})
                    </p>
                  )}
                </div>

                {/* Totals */}
                <dl className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-sm">
                  <div className="flex items-center justify-between text-slate-600">
                    <dt>
                      Subtotal ({totalUnits} unit{totalUnits === 1 ? "" : "s"})
                    </dt>
                    <dd className="font-semibold text-slate-900">{formatTaka(displaySubtotal)}</dd>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <dt>Delivery Fee</dt>
                    <dd className="font-semibold text-slate-900">
                      {selectedItems.length === 0
                        ? "—"
                        : quoteLoading
                        ? "Calculating..."
                        : displayShipping === 0
                        ? "Free / Standard"
                        : formatTaka(displayShipping)}
                    </dd>
                  </div>
                  {displayDiscount > 0 && (
                    <div className="flex items-center justify-between text-emerald-600">
                      <dt>Discount</dt>
                      <dd className="font-bold">-{formatTaka(displayDiscount)}</dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-base font-extrabold text-slate-900">
                    <dt>Total Payable</dt>
                    <dd className="text-lg text-brand-deep">{formatTaka(displayTotal)}</dd>
                  </div>
                </dl>

                {/* Confirm Order Button */}
                <button
                  type="submit"
                  disabled={submitting || !anyInStock || selectedItems.length === 0}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-brand-deep px-5 py-3.5 text-sm font-bold text-white transition hover:bg-brand disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Confirming Order...</span>
                    </>
                  ) : !anyInStock ? (
                    <span>Currently Out of Stock</span>
                  ) : selectedItems.length === 0 ? (
                    <span>Select at least 1 option</span>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Confirm Order — {formatTaka(displayTotal)}</span>
                    </>
                  )}
                </button>

                <p className="mt-2.5 text-center text-[11px] text-slate-500">
                  Cash on Delivery · 7-day easy replacement guarantee
                </p>
              </div>
            </div>
          </form>
        </div>
      </section>

      {/* ================================================================= */}
      {/* SMART MOBILE STICKY BAR (Shows when away from form, hides near it) */}
      {/* ================================================================= */}
      <div
        aria-hidden={isNearOrderForm}
        className={`fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-slate-200 bg-white/95 px-3 py-2.5 backdrop-blur-sm transition-transform duration-300 ease-out sm:hidden ${
          isNearOrderForm
            ? "pointer-events-none translate-y-full"
            : "pointer-events-auto translate-y-0"
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-black text-brand-deep">
              {formatTaka(totalUnits > 0 ? displayTotal : minPrice)}
            </span>
            {maxComparePrice && maxComparePrice > minPrice && totalUnits <= 1 && (
              <span className="text-xs text-slate-400 line-through">
                {formatTaka(maxComparePrice)}
              </span>
            )}
          </div>
          <p className="truncate text-[11px] font-medium text-slate-500">
            {totalUnits > 0
              ? `${selectedItems.length} option${selectedItems.length > 1 ? "s" : ""} · ${totalUnits} item${totalUnits > 1 ? "s" : ""}`
              : "Tap to select options"}
          </p>
        </div>
        <a
          href="#order-form"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-brand-deep px-4 py-2.5 text-xs font-bold text-white"
        >
          <span>Order Now</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
