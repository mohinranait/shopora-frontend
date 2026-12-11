import { IUseMediaItem } from "./media.type";

export type SliderType = "IMAGE_ONLY" | "IMAGE_BG_CONTENT" | "CONTENT_ONLY";

export const SLIDER_TEXT_LIMITS = {
  badgeText: 30,
  title: 55,
  subtitle: 110,
  description: 120,
  buttonText: 22,
} as const;

/**
 * Clamp slider text to a fixed character budget so long CMS strings cannot overflow mobile slides.
 */
export function truncateSliderText(
  value: string | null | undefined,
  maxLength: number
): string {
  const trimmed = value?.trim();
  if (!trimmed) return "";
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength - 1).trimEnd()}…`;
}

export interface ISliderItem {
  id: string;
  type: SliderType;
  title?: string | null;
  subtitle?: string | null;
  description?: string | null;
  badgeText?: string | null;
  imageUrl?: string | null;
  mobileImageUrl?: string | null;
  linkUrl?: string | null;
  buttonText?: string | null;
  bgGradient?: string | null;
  bgColor?: string | null;
  textColor?: "LIGHT" | "DARK" | null;
  displayOrder: number;
  isActive: boolean;
  imageId?: string | null;
  useMediaId?: string | null;
  image?: IUseMediaItem | null;
  useMedia?: IUseMediaItem | null;
  mobileImageId?: string | null;
  mobileUseMediaId?: string | null;
  mobileImage?: IUseMediaItem | null;
  mobileUseMedia?: IUseMediaItem | null;
  startDate?: string | null;
  endDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ICreateSliderPayload {
  type: SliderType;
  title?: string | null;
  subtitle?: string | null;
  description?: string | null;
  badgeText?: string | null;
  imageUrl?: string | null;
  mobileImageUrl?: string | null;
  linkUrl?: string | null;
  buttonText?: string | null;
  bgGradient?: string | null;
  bgColor?: string | null;
  textColor?: "LIGHT" | "DARK";
  displayOrder?: number;
  isActive?: boolean;
  imageId?: string | null;
  useMediaId?: string | null;
  mobileImageId?: string | null;
  mobileUseMediaId?: string | null;
  startDate?: string | null;
  endDate?: string | null;
}

export type IUpdateSliderPayload = Partial<ICreateSliderPayload>;
