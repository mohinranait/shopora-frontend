import type {
  IProductItem,
  IProductSelectedAttributeItem,
  IProductSelectedAttributeValue,
  IProductVariantItem,
  IUseMediaItem,
} from "@/types";

export interface ResolvedSwatchDisplay {
  imageUrl: string | null;
  colorCode: string | null;
  matchingVariants: IProductVariantItem[];
  hasInStockVariant: boolean;
}

export function resolveUseMediaUrl(
  val: string | IUseMediaItem | null | undefined
): string | null {
  if (!val) return null;
  if (typeof val === "string") return val || null;
  return val.media?.url ?? null;
}

/**
 * Determine whether an attribute represents visual color/pattern/shade swatches.
 * Non-visual attributes (e.g. Size, Storage, Weight) must stay text/pill controls.
 */
export function isVisualSwatchAttribute(
  type?: string | null,
  name?: string | null
): boolean {
  if (type === "COLOR" || type === "IMAGE_SWATCH") return true;
  if (!name) return false;
  return /\b(color|colour|shade|pattern|print|design|style|finish)\b/i.test(name);
}

/**
 * Check if a ProductVariant matches a specific attribute option value
 * via normalized attributeValues relation OR cached attributes dictionary.
 */
export function doesVariantMatchOption(
  variant: IProductVariantItem,
  attrName: string,
  valObj: IProductSelectedAttributeValue
): boolean {
  if (Array.isArray(variant.attributeValues) && variant.attributeValues.length > 0) {
    if (
      valObj.attributeValueId &&
      variant.attributeValues.some(
        (av) => av.attributeValueId === valObj.attributeValueId
      )
    ) {
      return true;
    }
    if (
      variant.attributeValues.some(
        (av) =>
          av.attributeName.toLowerCase() === attrName.toLowerCase() &&
          av.value === valObj.value
      )
    ) {
      return true;
    }
  }

  if (variant.attributes) {
    if (variant.attributes[attrName] === valObj.value) return true;
    const matchedEntry = Object.entries(variant.attributes).find(
      ([k]) => k.toLowerCase() === attrName.toLowerCase()
    );
    if (matchedEntry && matchedEntry[1] === valObj.value) return true;
  }

  return false;
}

/**
 * Enterprise Swatch Priority Resolution (Shopify / Amazon / Daraz pattern):
 * 1. Product-level attribute value swatchImage override (ProductAttributeValue.swatchImage)
 * 2. Matching Variant image (ProductVariant.image)
 * 3. Global attribute value default image (AttributeValue.image)
 * 4. Hex color swatch (AttributeValue.colorCode)
 */
export function resolveOptionSwatchDisplay(
  product: IProductItem,
  attr: IProductSelectedAttributeItem,
  valObj: IProductSelectedAttributeValue
): ResolvedSwatchDisplay {
  const attrName = attr.name || "Option";
  const variants = (product.variants || []).filter((v) => v.isActive !== false);
  const matchingVariants = variants.filter((v) =>
    doesVariantMatchOption(v, attrName, valObj)
  );

  const hasInStockVariant =
    matchingVariants.length === 0
      ? (product.stock ?? 0) > 0
      : matchingVariants.some((v) => (v.stock ?? 0) > 0);

  const productSwatchUrl = resolveUseMediaUrl(valObj.swatchImage);
  const variantImageUrl =
    matchingVariants
      .map((v) => resolveUseMediaUrl(v.image))
      .find((u): u is string => Boolean(u)) ?? null;
  const globalSwatchUrl = resolveUseMediaUrl(valObj.image);

  return {
    imageUrl: productSwatchUrl || variantImageUrl || globalSwatchUrl || null,
    colorCode: valObj.colorCode || null,
    matchingVariants,
    hasInStockVariant,
  };
}
