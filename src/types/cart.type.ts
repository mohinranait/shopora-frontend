import type { ISplitShippingPackage } from "./logistics.type";

export interface ICartItem {
  id: string | number;
  productId: string;
  variantId: string | null;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    mainImage: string;
    basePrice: number;
    stock: number;
    isPlatformOwned: boolean;
    isFreeShipping?: boolean;
  } | null;
  variant: {
    id: string;
    title: string;
    sku: string;
    price: number;
    stock: number;
    image?: string | null;
    attributes?: Record<string, string> | null;
  } | null;
  seller: {
    id: string;
    storeName: string;
    storeSlug: string;
    storeLogo?: string | null;
    isVerified?: boolean;
    metaPixelId?: string | null;
    gaMeasurementId?: string | null;
  } | null;
  unitPrice: number;
  comparePrice: number | null;
  itemTotal: number;
  inStock: boolean;
  isAvailable: boolean;
  maxAvailableStock: number;
}

export interface ICart {
  items: ICartItem[];
  subtotal: number;
  totalItems: number;
}

export interface IOrderQuote {
  subtotal: number;
  savings: number;
  discount: number;
  shippingFee: number;
  tax: number;
  totalAmount: number;
  freeShippingThreshold: number;
  coupon: { code: string; discountType: string; discountValue: number } | null;
  couponMessage: string | null;
  issues: { productId: string | number; variantId: string | number | null; message: string }[];
  itemCount: number;
  /** Payment methods currently enabled for checkout */
  paymentMethods?: string[];
  packages?: ISplitShippingPackage[];
}

export interface ICheckoutAddress {
  fullName: string;
  phone: string;
  streetAddress: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
}

export type PaymentMethod = "COD" | "BKASH" | "NAGAD";

export interface IOrderTrackingMeta {
  eventId?: string;
  fbp?: string;
  fbc?: string;
  gaClientId?: string;
  sourceUrl?: string;
}

export interface ICheckoutPayload {
  items: { productId: string | number; variantId: string | number | null; quantity: number }[];
  shippingAddress: ICheckoutAddress;
  paymentMethod: PaymentMethod;
  couponCode?: string;
  notes?: string;
  guestEmail?: string;
  guestPhone?: string;
  tracking?: IOrderTrackingMeta;
}

export interface IPlacedSubOrderSummary {
  id: string;
  subOrderNumber: string;
  sellerId: string | null;
  isPlatformOwned: boolean;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  metaPixelId?: string | null;
  gaMeasurementId?: string | null;
  items: Array<{
    id: string;
    name: string;
    variant: string | null;
    price: number;
    quantity: number;
  }>;
}

export interface IPlacedOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  paymentMethod: string;
  createdAt: string;
  trackingEventId?: string;
  subOrders?: IPlacedSubOrderSummary[];
}
