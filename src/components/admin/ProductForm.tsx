"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Layers,
  Sparkles,
  DollarSign,
  Truck,
  Globe,
  Upload,
  Plus,
  Trash2,
  Check,
  X,
  ArrowLeft,
  Loader2,
  Image as ImageIcon,
  CheckCircle2,
  Info,

  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  useGetBrandsQuery,
  useGetAttributesQuery,
  useGetProductsQuery,
  useGenerateCombinationsMutation,
  useCreateProductMutation,
  useUpdateProductMutation,
} from "@/redux";
import { getApiErrorMessage } from "@/services/api";
import {
  IProductItem,
  IProductImageItem,
  IProductVariantItem,
  ICreateProductPayload,
  IProductVariantInput,
  IProductImageInput,
  IProductSelectedAttributeInput,
  SelectedMediaPayload,
} from "@/types";
import { MediaLibraryModal } from "@/components/media/MediaLibraryModal";
import { CategoryTreeSelector } from "./CategoryTreeSelector";
import { toast } from "sonner";
import { formatTaka, roundTaka } from "@/lib/money";
import { isVisualSwatchAttribute } from "@/lib/swatches";

/* ========================================================================== */
/* UI Helper Interfaces                                                       */
/* ========================================================================== */

interface SwatchImageSelection {
  url: string;
  imageId: string;
}

interface SelectedAttrGroup {
  attributeId: string;
  attributeName: string;
  type: string;
  selectedValues: string[];
  swatchImages: Record<string, SwatchImageSelection>;
}

interface FormGalleryImage {
  url: string;
  imageId?: string;
  altText?: string;
}

interface ProductFormProps {
  initialData?: IProductItem;
  isEdit?: boolean;
  backUrl?: string;
}

/**
 * Helpers to safely extract media info from DB relational models without any typecasting
 */
function getInitialMainImageUrl(product?: IProductItem): string {
  if (!product?.mainImage) return "";
  if (typeof product.mainImage === "string") return product.mainImage;
  if (typeof product.mainImage === "object" && product.mainImage.media?.url) {
    return product.mainImage.media.url;
  }
  return "";
}

function getInitialMainImageUseMediaId(product?: IProductItem): string | undefined {
  if (product?.mainImageId) return product.mainImageId;
  if (typeof product?.mainImage === "object" && product?.mainImage?.id) {
    return product.mainImage.id;
  }
  return undefined;
}

function getInitialGalleryImages(images?: IProductImageItem[]): FormGalleryImage[] {
  if (!images || images.length === 0) return [];
  return images.map((img) => {
    const resolvedUrl =
      img.url ||
      img.image?.media?.url ||
      "";
    const mediaId = img.imageId ?? img.image?.id ?? undefined;
    return {
      url: resolvedUrl,
      imageId: mediaId,
      altText: img.altText ?? undefined,
    };
  });
}

function resolveVariantImageUrl(v: IProductVariantItem): string | null {
  if (typeof v.image === "string") return v.image;
  if (typeof v.image === "object" && v.image?.media?.url) return v.image.media.url;
  return null;
}

export function ProductForm({ initialData, isEdit = false, backUrl = "/admin/products" }: ProductFormProps) {
  const router = useRouter();

  // ==========================================
  // Global Data Catalogs (RTK Query Cache)
  // ==========================================
  // const { data: categories = [], isLoading: isCategoriesLoading } = useGetCategoriesQuery();
  const { data: brandsData } = useGetBrandsQuery(true);
  const brands = brandsData?.brands || [];
  const { data: availableAttributes = [] } = useGetAttributesQuery(true);
  const [generateCombinations, { isLoading: isGenerating }] = useGenerateCombinationsMutation();
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();

  // ==========================================
  // Form State: 1. Core General Info
  // ==========================================
  const [name, setName] = useState(initialData?.name || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [isSlugCustomized, setIsSlugCustomized] = useState(false);
  const [categoryId, setCategoryId] = useState<string | "">(initialData?.categoryId ? String(initialData.categoryId) : "");
  const [brandId, setBrandId] = useState<string | "">(initialData?.brandId ? String(initialData.brandId) : "");
  const [shortDescription, setShortDescription] = useState(initialData?.shortDescription || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [tagsInput, setTagsInput] = useState(initialData?.tags?.join(", ") || "");
  const [warranty, setWarranty] = useState(initialData?.warranty || "");
  const [videoUrl, setVideoUrl] = useState(initialData?.videoUrl || "");
  const [selectedBundleProductIds, setSelectedBundleProductIds] = useState<string[]>(
    initialData?.bundleProductIds || []
  );
  const [bundleSearchQuery, setBundleSearchQuery] = useState("");
  const { data: catalogProductsData } = useGetProductsQuery({ limit: 100 });
  const allCatalogProducts = catalogProductsData?.products || [];

  // ==========================================
  // Form State: 2. Product Type
  // ==========================================
  const [productType, setProductType] = useState<"SIMPLE" | "VARIABLE">(
    initialData?.productType || "SIMPLE"
  );

  // ==========================================
  // Form State: 3. Pricing & Inventory (Simple Fallback)
  // ==========================================
  const [basePrice, setBasePrice] = useState<number | "">(initialData?.basePrice ?? "");
  const [comparePrice, setComparePrice] = useState<number | "">(initialData?.comparePrice ?? "");
  const [costPrice, setCostPrice] = useState<number | "">(initialData?.costPrice ?? "");
  const [sku, setSku] = useState(initialData?.sku || "");
  const [stock, setStock] = useState<number | "">(initialData?.stock ?? 0);
  const [lowStockThreshold, setLowStockThreshold] = useState<number | "">(
    initialData?.lowStockThreshold ?? 5
  );
  const [trackStock, setTrackStock] = useState(initialData?.trackStock ?? true);

  // ==========================================
  // Form State: 4. Media
  // ==========================================
  const [mainImageUrl, setMainImageUrl] = useState(() => getInitialMainImageUrl(initialData));
  const [mainImageUseMediaId, setMainImageUseMediaId] = useState<string | undefined>(() =>
    getInitialMainImageUseMediaId(initialData)
  );
  const [galleryImages, setGalleryImages] = useState<FormGalleryImage[]>(() =>
    getInitialGalleryImages(initialData?.images)
  );

  // Media Modal Trigger Target
  const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
  const [mediaTarget, setMediaTarget] = useState<
    "main" | "gallery" | { variantIndex: number } | { swatchAttrId: string; valueId: string }
  >("main");

  // ==========================================
  // Form State: 5. Variable Products (Attributes & Variant Matrix)
  // ==========================================
  const [selectedAttributeGroups, setSelectedAttributeGroups] = useState<SelectedAttrGroup[]>(() => {
    if (!initialData?.selectedAttributes || initialData.selectedAttributes.length === 0) return [];
    return initialData.selectedAttributes.map((sa) => {
      const swatchMap: Record<string, SwatchImageSelection> = {};
      for (const v of sa.values) {
        if (v.attributeValueId) {
          const url = v.swatchImage?.media?.url;
          const imgId = v.swatchImageId ?? v.swatchImage?.id ?? null;
          if (url && imgId) {
            swatchMap[v.attributeValueId] = { url, imageId: imgId };
          }
        }
      }
      return {
        attributeId: String(sa.attributeId),
        attributeName: sa.name || `Attribute #${sa.attributeId}`,
        type: sa.type || "SELECT",
        selectedValues: sa.values
          .map((v) => v.attributeValueId)
          .filter((v): v is string => Boolean(v)),
        swatchImages: swatchMap,
      };
    });
  });

  const [variantRows, setVariantRows] = useState<IProductVariantInput[]>(() => {
    if (!initialData?.variants || initialData.variants.length === 0) return [];
    return initialData.variants.map((v) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      price: v.price,
      comparePrice: v.comparePrice,
      costPrice: v.costPrice,
      stock: v.stock,
      lowStockThreshold: v.lowStockThreshold || 5,
      image: resolveVariantImageUrl(v),
      imageId: v.imageId ?? (typeof v.image === "object" ? v.image?.id : null) ?? null,
      barcode: v.barcode,
      weightKg: v.weightKg,
      dimensions: v.dimensions ?? null,
      isDefault: v.isDefault,
      isActive: v.isActive,
      attributeValueIds: v.attributeValues?.map((av) => av.attributeValueId) || [],
      attributes: v.attributes,
    }));
  });

  // Bulk Edit Inputs
  const [bulkPrice, setBulkPrice] = useState<string>("");
  const [bulkCostPrice, setBulkCostPrice] = useState<string>("");
  const [bulkStock, setBulkStock] = useState<string>("");
  const [bulkLowStock, setBulkLowStock] = useState<string>("");
  const [expandedRowIndices, setExpandedRowIndices] = useState<Record<number, boolean>>({});

  // ==========================================
  // Form State: 6. Shipping & Dimensions
  // ==========================================
  const [weightKg, setWeightKg] = useState<number | "">(initialData?.weightKg ?? "");
  const [lengthCm, setLengthCm] = useState<number | "">(initialData?.dimensions?.length ?? "");
  const [widthCm, setWidthCm] = useState<number | "">(initialData?.dimensions?.width ?? "");
  const [heightCm, setHeightCm] = useState<number | "">(initialData?.dimensions?.height ?? "");
  const [isFreeShipping, setFreeShipping] = useState(initialData?.isFreeShipping ?? false);

  // ==========================================
  // Form State: 7. SEO Metadata (SEO-Friendly!)
  // ==========================================
  const [metaTitle, setMetaTitle] = useState(initialData?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(initialData?.metaDescription || "");
  const [metaKeywords, setMetaKeywords] = useState(initialData?.metaKeywords || "");

  // ==========================================
  // Form State: 8. Status & Flags
  // ==========================================
  const [status, setStatus] = useState<"PUBLISHED" | "UNPUBLISHED" | "ARCHIVED">(
    initialData?.status || "PUBLISHED"
  );
  const [isFeatured, setIsFeatured] = useState(initialData?.isFeatured ?? false);
  const [isTrending, setIsTrending] = useState(initialData?.isTrending ?? false);

  const [submitting, setSubmitting] = useState(false);

  // ==========================================
  // 1. Auto-generate Slug from Product Name
  // ==========================================
  const handleNameChange = (val: string) => {
    setName(val);
    if (!isSlugCustomized) {
      const generatedSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setSlug(generatedSlug);
      if (!metaTitle) {
        setMetaTitle(val ? `${val} | Shopora Bangladesh` : "");
      }
    }
  };

  // ==========================================
  // 3. Media Selection Callback
  // ==========================================
  const handleMediaSelected = (payload: SelectedMediaPayload) => {
    if (mediaTarget === "main") {
      setMainImageUrl(payload.url);
      setMainImageUseMediaId(payload.useMediaId);
      toast.success("Main product image updated.");
    } else if (mediaTarget === "gallery") {
      setGalleryImages((prev) => [
        ...prev,
        { url: payload.url, imageId: payload.useMediaId, altText: payload.alt },
      ]);
      toast.success("Image added to gallery.");
    } else if (typeof mediaTarget === "object" && "variantIndex" in mediaTarget) {
      const idx = mediaTarget.variantIndex;
      setVariantRows((prev) =>
        prev.map((r, i) =>
          i === idx ? { ...r, image: payload.url, imageId: payload.useMediaId } : r
        )
      );
      toast.success("Variant image assigned.");
    } else if (typeof mediaTarget === "object" && "swatchAttrId" in mediaTarget) {
      const { swatchAttrId, valueId } = mediaTarget;
      setSelectedAttributeGroups((prev) =>
        prev.map((g) =>
          g.attributeId === swatchAttrId
            ? {
                ...g,
                swatchImages: {
                  ...g.swatchImages,
                  [valueId]: { url: payload.url, imageId: payload.useMediaId },
                },
              }
            : g
        )
      );
      setVariantRows((prev) =>
        prev.map((r) =>
          !r.imageId && r.attributeValueIds?.includes(valueId)
            ? { ...r, image: payload.url, imageId: payload.useMediaId }
            : r
        )
      );
      toast.success("Swatch image set & auto-linked to matching variants.");
    }
    setIsMediaModalOpen(false);
  };

  const handleClearSwatchImage = (attrId: string, valueId: string) => {
    setSelectedAttributeGroups((prev) =>
      prev.map((g) => {
        if (g.attributeId !== attrId) return g;
        const nextSwatches = { ...g.swatchImages };
        delete nextSwatches[valueId];
        return { ...g, swatchImages: nextSwatches };
      })
    );
  };

  const handleApplySwatchesToMatchingVariants = (group: SelectedAttrGroup) => {
    const entries = Object.entries(group.swatchImages);
    if (entries.length === 0) {
      toast.info("Set at least one option swatch image first.");
      return;
    }
    let updatedCount = 0;
    setVariantRows((prev) =>
      prev.map((r) => {
        const matchedEntry = entries.find(([valId]) =>
          r.attributeValueIds?.includes(valId)
        );
        if (!matchedEntry) return r;
        updatedCount++;
        return {
          ...r,
          image: matchedEntry[1].url,
          imageId: matchedEntry[1].imageId,
        };
      })
    );
    toast.success(`Synced swatch images to ${updatedCount} matching variant rows.`);
  };

  // Remove Gallery Image
  const handleRemoveGalleryImage = (index: number) => {
    setGalleryImages((prev) => prev.filter((_, i) => i !== index));
  };

  // ==========================================
  // 4. Attribute Group Selection for Variable Products
  // ==========================================
  const handleAddAttributeGroup = (attrId: string) => {
    if (!attrId) return;
    if (selectedAttributeGroups.some((g) => g.attributeId === attrId)) {
      toast.info("This attribute is already added to the product.");
      return;
    }

    const matched = availableAttributes.find((a) => a.id === attrId);
    if (!matched) return;

    setSelectedAttributeGroups((prev) => [
      ...prev,
      {
        attributeId: matched.id,
        attributeName: matched.name,
        type: matched.type,
        selectedValues: matched.values.map((v) => v.id), // Default to selecting all
        swatchImages: {},
      },
    ]);
  };

  const handleRemoveAttributeGroup = (attrId: string) => {
    setSelectedAttributeGroups((prev) => prev.filter((g) => g.attributeId !== attrId));
  };

  const handleToggleAttributeValue = (attrId: string, valueId: string) => {
    setSelectedAttributeGroups((prev) =>
      prev.map((g) => {
        if (g.attributeId !== attrId) return g;
        const exists = g.selectedValues.includes(valueId);
        const updated = exists
          ? g.selectedValues.filter((id) => id !== valueId)
          : [...g.selectedValues, valueId];
        return { ...g, selectedValues: updated };
      })
    );
  };

  const handleSelectAllValues = (attrId: string) => {
    const matched = availableAttributes.find((a) => a.id === attrId);
    if (!matched) return;
    setSelectedAttributeGroups((prev) =>
      prev.map((g) =>
        g.attributeId === attrId ? { ...g, selectedValues: matched.values.map((v) => v.id) } : g
      )
    );
  };

  const handleClearAllValues = (attrId: string) => {
    setSelectedAttributeGroups((prev) =>
      prev.map((g) => (g.attributeId === attrId ? { ...g, selectedValues: [] } : g))
    );
  };

  // ==========================================
  // 5. Variant Combinations Generator ("Generate" Button!)
  // ==========================================
  const handleGenerateVariants = async () => {
    const validGroups = selectedAttributeGroups.filter((g) => g.selectedValues.length > 0);
    if (validGroups.length === 0) {
      toast.error("Please select at least one attribute with values before generating variants.");
      return;
    }

    try {
      const res = await generateCombinations({
        attributes: validGroups.map((g) => ({
          attributeId: g.attributeId,
          valueIds: g.selectedValues,
        })),
      }).unwrap();

      // Calculate master SKU base (unique per product)
      const skuBase =
        sku.trim() ||
        `${name.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, "PRD")}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      // Build swatch lookup across active attribute groups
      const swatchLookup = new Map<string, SwatchImageSelection>();
      for (const g of validGroups) {
        for (const [valId, swatch] of Object.entries(g.swatchImages)) {
          swatchLookup.set(valId, swatch);
        }
      }

      // Map generated combinations into variant rows
      const rows: IProductVariantInput[] = res.variants.map((v, i) => {
        // If an existing row had the same title, preserve price & stock
        const existingRow = variantRows.find((r) => r.title === v.title);
        const inheritedSwatch =
          v.attributeValueIds
            ?.map((id) => swatchLookup.get(id))
            .find((s): s is SwatchImageSelection => Boolean(s)) ?? null;

        return {
          id: existingRow?.id,
          title: v.title,
          sku: existingRow?.sku || `${skuBase}-${v.suggestedSkuSuffix || `VAR${i + 1}`}`,
          price: existingRow?.price || (typeof basePrice === "number" ? basePrice : 0),
          comparePrice: existingRow?.comparePrice || (typeof comparePrice === "number" ? comparePrice : null),
          costPrice: existingRow?.costPrice ?? (typeof costPrice === "number" ? costPrice : null),
          stock: existingRow?.stock ?? (typeof stock === "number" ? stock : 0),
          lowStockThreshold: existingRow?.lowStockThreshold ?? (typeof lowStockThreshold === "number" ? lowStockThreshold : 5),
          image: existingRow?.image || inheritedSwatch?.url || null,
          imageId: existingRow?.imageId || inheritedSwatch?.imageId || null,
          barcode: existingRow?.barcode || null,
          weightKg: existingRow?.weightKg ?? (typeof weightKg === "number" ? weightKg : null),
          dimensions: existingRow?.dimensions ?? (
            typeof lengthCm === "number" || typeof widthCm === "number" || typeof heightCm === "number"
              ? {
                  length: typeof lengthCm === "number" ? lengthCm : undefined,
                  width: typeof widthCm === "number" ? widthCm : undefined,
                  height: typeof heightCm === "number" ? heightCm : undefined,
                }
              : null
          ),
          isDefault: i === 0,
          isActive: true,
          attributeValueIds: v.attributeValueIds,
          attributes: v.attributes,
        };
      });

      setVariantRows(rows);
      toast.success(
        `Generated ${rows.length} product variants across ${validGroups.length} attributes!`
      );
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err));
    }
  };

  // Bulk Apply Price
  const handleApplyBulkPrice = () => {
    const num = parseFloat(bulkPrice);
    if (isNaN(num) || num < 0) {
      toast.error("Please enter a valid price amount");
      return;
    }
    setVariantRows((prev) => prev.map((r) => ({ ...r, price: roundTaka(num) })));
    toast.success(`Updated price to ${formatTaka(num)} on all ${variantRows.length} variants.`);
    setBulkPrice("");
  };

  // Bulk Apply Stock
  const handleApplyBulkStock = () => {
    const num = parseInt(bulkStock, 10);
    if (isNaN(num) || num < 0) {
      toast.error("Please enter a valid stock quantity");
      return;
    }
    setVariantRows((prev) => prev.map((r) => ({ ...r, stock: num })));
    toast.success(`Updated stock to ${num} units on all ${variantRows.length} variants.`);
    setBulkStock("");
  };

  // Bulk Apply Cost Price
  const handleApplyBulkCostPrice = () => {
    const num = parseFloat(bulkCostPrice);
    if (isNaN(num) || num < 0) {
      toast.error("Please enter a valid cost price");
      return;
    }
    setVariantRows((prev) => prev.map((r) => ({ ...r, costPrice: roundTaka(num) })));
    toast.success(`Updated cost price to ${formatTaka(num)} on all ${variantRows.length} variants.`);
    setBulkCostPrice("");
  };

  // Bulk Apply Low Stock Alert Threshold
  const handleApplyBulkLowStock = () => {
    const num = parseInt(bulkLowStock, 10);
    if (isNaN(num) || num < 0) {
      toast.error("Please enter a valid low stock threshold");
      return;
    }
    setVariantRows((prev) => prev.map((r) => ({ ...r, lowStockThreshold: num })));
    toast.success(`Updated low stock threshold to ${num} units on all ${variantRows.length} variants.`);
    setBulkLowStock("");
  };

  // Toggle Row Expansion for Barcode & Weight
  const toggleRowExpanded = (idx: number) => {
    setExpandedRowIndices((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  // Delete Individual Variant Row
  const handleRemoveVariantRow = (index: number) => {
    setVariantRows((prev) => prev.filter((_, i) => i !== index));
  };

  // Set Default Variant
  const handleSetDefaultVariant = (index: number) => {
    setVariantRows((prev) =>
      prev.map((r, i) => ({
        ...r,
        isDefault: i === index,
      }))
    );
  };

  // ==========================================
  // 6. Submit Master Product Form
  // ==========================================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!name.trim()) {
      toast.error("Product title is required.");
      return;
    }

    if (!categoryId) {
      toast.error("Please select a primary category.");
      return;
    }

    if (!description.trim() || description.length < 10) {
      toast.error("Full product description must be at least 10 characters long.");
      return;
    }

    if (!mainImageUrl && !mainImageUseMediaId) {
      toast.error("Please upload or select a main product image.");
      return;
    }

    if (productType === "SIMPLE") {
      if (typeof basePrice !== "number" || basePrice <= 0) {
        toast.error("Please provide a valid regular base price greater than 0.");
        return;
      }
    } else {
      if (variantRows.length === 0) {
        toast.error("Variable products must have at least one generated variant row.");
        return;
      }
      for (let i = 0; i < variantRows.length; i++) {
        const v = variantRows[i];
        if (typeof v.price !== "number" || v.price <= 0) {
          toast.error(`Variant row #${i + 1} ("${v.title}") requires a valid price greater than 0.`);
          return;
        }
      }
    }

    try {
      setSubmitting(true);

      // Parse tags
      const parsedTags = tagsInput
        ? tagsInput
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        : [];

      // Calculate total stock if variable
      const finalStock =
        productType === "VARIABLE"
          ? variantRows.reduce((sum, v) => sum + (v.stock || 0), 0)
          : typeof stock === "number"
          ? stock
          : 0;

      // Base price for variable product (take lowest variant price if not set)
      const finalBasePrice =
        productType === "VARIABLE"
          ? typeof basePrice === "number" && basePrice > 0
            ? basePrice
            : Math.min(...variantRows.map((v) => v.price))
          : Number(basePrice);

      // Build Selected Attributes Input Payload
      const selectedAttributesPayload: IProductSelectedAttributeInput[] =
        productType === "VARIABLE"
          ? selectedAttributeGroups.map((g) => ({
              attributeId: g.attributeId,
              isVariation: true,
              values: g.selectedValues,
              swatchImages:
                Object.keys(g.swatchImages).length > 0
                  ? Object.fromEntries(
                      Object.entries(g.swatchImages).map(([valId, info]) => [
                        valId,
                        info.imageId,
                      ])
                    )
                  : undefined,
            }))
          : [];

      // Build Gallery Images Payload
      const imagesPayload: IProductImageInput[] = galleryImages.map((img, idx) => ({
        url: img.url,
        imageId: img.imageId,
        altText: img.altText || name,
        displayOrder: idx,
        isPrimary: idx === 0,
      }));

      // Assemble Master Payload
      const payload: ICreateProductPayload = {
        name: name.trim(),
        shortDescription: shortDescription.trim() || undefined,
        description: description.trim(),
        categoryId: String(categoryId),
        brandId: brandId ? String(brandId) : null,
        sku: sku.trim() || undefined,
        productType,
        // Prices go to the API with at most 2 decimals
        basePrice: roundTaka(finalBasePrice),
        comparePrice: typeof comparePrice === "number" ? roundTaka(comparePrice) : null,
        costPrice: typeof costPrice === "number" ? roundTaka(costPrice) : null,
        stock: finalStock,
        lowStockThreshold: typeof lowStockThreshold === "number" ? lowStockThreshold : 5,
        mainImage: mainImageUrl,
        mainImageId: mainImageUseMediaId,
        images: imagesPayload,
        selectedAttributes: selectedAttributesPayload,
        variants:
          productType === "VARIABLE"
            ? variantRows.map((v) => ({
                ...v,
                price: roundTaka(Number(v.price) || 0),
                comparePrice:
                  typeof v.comparePrice === "number" && !isNaN(v.comparePrice)
                    ? roundTaka(v.comparePrice)
                    : null,
                costPrice:
                  typeof v.costPrice === "number" && !isNaN(v.costPrice)
                    ? roundTaka(v.costPrice)
                    : null,
                stock: Math.max(0, parseInt(String(v.stock), 10) || 0),
                lowStockThreshold:
                  typeof v.lowStockThreshold === "number" && !isNaN(v.lowStockThreshold)
                    ? v.lowStockThreshold
                    : 5,
                barcode: v.barcode ? v.barcode.trim() : null,
                weightKg:
                  typeof v.weightKg === "number" && !isNaN(v.weightKg)
                    ? v.weightKg
                    : null,
                dimensions: v.dimensions ?? null,
                imageId: v.imageId ?? null,
                isActive: v.isActive !== false,
              }))
            : [],
        tags: parsedTags,
        bundleProductIds: selectedBundleProductIds,
        warranty: warranty.trim() || undefined,
        weightKg: typeof weightKg === "number" ? weightKg : undefined,
        dimensions:
          typeof lengthCm === "number" || typeof widthCm === "number" || typeof heightCm === "number"
            ? {
                length: typeof lengthCm === "number" ? lengthCm : undefined,
                width: typeof widthCm === "number" ? widthCm : undefined,
                height: typeof heightCm === "number" ? heightCm : undefined,
              }
            : undefined,
        videoUrl: videoUrl.trim() || undefined,
        trackStock,
        isFreeShipping,
        metaTitle: metaTitle.trim() || `${name.trim()} | Shopora Bangladesh`,
        metaDescription: metaDescription.trim() || shortDescription.trim() || undefined,
        metaKeywords: metaKeywords.trim() || undefined,
        isFeatured,
        isTrending,
      };

      if (isEdit && initialData) {
        await updateProduct({
          id: initialData.id,
          body: {
            ...payload,
            status,
          },
        }).unwrap();
        toast.success(`Product "${name}" updated successfully!`);
      } else {
        const created = await createProduct(payload).unwrap();
        if (created.approvalStatus === "PENDING") {
          toast.success(`Product "${created.name}" created and submitted for admin review!`);
        } else {
          toast.success(`Product "${created.name}" created and published successfully!`);
        }
      }

      router.push(backUrl);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Live SEO Snippet Computations
  const seoPreviewUrl = `https://shopora.com/products/${slug || "product-slug"}`;
  const seoPreviewTitle = metaTitle || `${name || "Product Name"} | Shopora Bangladesh`;
  const seoPreviewDesc =
    metaDescription ||
    shortDescription ||
    "Discover authentic premium products with fast nationwide shipping, warranty, and cash on delivery at Shopora Bangladesh.";

  return (
    <form onSubmit={handleSubmit} className="space-y-8 pb-20">
      {/* Top Header & Save Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <Link href={backUrl}>
            <Button size="sm" variant="outline" type="button" className="h-9 w-9 p-0">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                {isEdit ? `Edit Product: ${initialData?.name}` : "Create New Product"}
              </h1>
              <Badge variant={productType === "VARIABLE" ? "purple" : "brand"} className="text-[10px] uppercase font-bold">
                {productType === "VARIABLE" ? "Variable Product" : "Simple Product"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Fill in product specifications, dynamic variants, media, and SEO attributes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href={backUrl}>
            <Button type="button" variant="outline" size="sm" className="text-xs">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            variant="brand"
            size="sm"
            disabled={submitting || isCreating || isUpdating}
            className="text-xs gap-1.5 font-bold px-4"
          >
            {submitting || isCreating || isUpdating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Saving Product...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isEdit ? "Update Product" : "Publish Product"}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* SECTION 1: Product Type Toggle (Simple vs Variable)               */}
      {/* ================================================================= */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="bg-muted/30 p-4 border-b border-border">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Layers className="h-4 w-4 text-brand" />
            <span>Select Product Architecture</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Simple Product Card */}
            <div
              onClick={() => setProductType("SIMPLE")}
              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                productType === "SIMPLE"
                  ? "bg-brand/10 border-brand text-foreground"
                  : "bg-muted/30 border-border text-muted-foreground hover:border-border/80"
              }`}
            >
              <div
                className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                  productType === "SIMPLE" ? "bg-brand text-white" : "bg-muted text-muted-foreground border border-border"
                }`}
              >
                <Package className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">Simple Product</h4>
                  {productType === "SIMPLE" && (
                    <span className="h-2 w-2 rounded-full bg-brand" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Single SKU item with a single set price, weight, and inventory level (e.g. books, single-size tech accessories).
                </p>
              </div>
            </div>

            {/* Variable Product Card */}
            <div
              onClick={() => setProductType("VARIABLE")}
              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                productType === "VARIABLE"
                  ? "bg-purple-600/10 border-purple-500 text-foreground"
                  : "bg-muted/30 border-border text-muted-foreground hover:border-border/80"
              }`}
            >
              <div
                className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                  productType === "VARIABLE"
                    ? "bg-purple-600 text-white"
                    : "bg-muted text-muted-foreground border border-border"
                }`}
              >
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">Variable Product (Dynamic Variants)</h4>
                  {productType === "VARIABLE" && (
                    <span className="h-2 w-2 rounded-full bg-purple-400" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Generates multi-attribute variations (e.g. Color × Size, RAM × Storage) with custom pricing, SKU, and stock per row.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* SECTION 2: General Information                                    */}
      {/* ================================================================= */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="bg-muted/30 p-4 border-b border-border">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Info className="h-4 w-4 text-sky-400" />
            <span>General Information</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-4">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Product Title / Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Apex Swift Pro Ultra Wireless Gaming Mouse"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-border bg-background text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand font-medium"
            />
          </div>

          {/* Slug (URL Identifier) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-foreground">
                SEO Permalinks / Slug
              </label>
              <button
                type="button"
                onClick={() => setIsSlugCustomized(!isSlugCustomized)}
                className="text-[11px] text-brand hover:underline font-semibold"
              >
                {isSlugCustomized ? "Lock (Auto-generate)" : "Customize Slug"}
              </button>
            </div>
            <div className="flex items-center rounded-xl border border-border bg-muted/40 px-3 text-xs text-muted-foreground font-mono">
              <span className="text-muted-foreground select-none">shopora.com/products/</span>
              <input
                type="text"
                value={slug}
                readOnly={!isSlugCustomized}
                onChange={(e) => setSlug(e.target.value)}
                className={`flex-1 h-9 bg-transparent px-1 text-foreground font-mono text-xs focus:outline-none ${
                  isSlugCustomized ? "border-b border-brand" : "text-foreground"
                }`}
              />
            </div>
          </div>

          {/* Category Selection (Hierarchical Tree & Cascading Drilldown) */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-foreground">
                Primary Product Category <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-muted-foreground">
                Main Category → Subcategory hierarchy
              </span>
            </div>
            <CategoryTreeSelector
              value={categoryId}
              onChange={(id) => setCategoryId(id)}
              required
            />
          </div>

          {/* Brand Selection */}
          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-semibold text-foreground">
              Brand / Manufacturer (Optional)
            </label>
            <select
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand font-medium"
            >
              <option value="">-- Select Brand (No Brand) --</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Short Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Short Description / Key Highlights
            </label>
            <input
              type="text"
              placeholder="e.g. PixArt 3395 Sensor, 26,000 DPI, 54g Ultra-lightweight, 80-Hour Battery"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>

          {/* Full Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Detailed Description & Specifications <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={5}
              placeholder="Provide a comprehensive product overview, in-depth technical specifications, box contents, and customer benefits..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand leading-relaxed"
            />
          </div>

          {/* Warranty, Tags & Video URL */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                Official Warranty
              </label>
              <input
                type="text"
                placeholder="e.g. 1 Year Official Brand Warranty"
                value={warranty}
                onChange={(e) => setWarranty(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                Search Tags (Comma-separated)
              </label>
              <input
                type="text"
                placeholder="e.g. gaming, wireless, rgb, lightweight"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                Product Video Embed / URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://youtube.com/watch?v=..."
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* SECTION 3: Media & Gallery                                        */}
      {/* ================================================================= */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="bg-muted/30 p-4 border-b border-border">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-emerald-400" />
            <span>Product Imagery &amp; Media Assets</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-5">
          {/* Main Product Thumbnail */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-foreground">
              Primary Product Thumbnail <span className="text-rose-500">*</span>
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div
                onClick={() => {
                  setMediaTarget("main");
                  setIsMediaModalOpen(true);
                }}
                className="h-28 w-28 rounded-2xl border-2 border-dashed border-border bg-muted/20 hover:border-brand transition flex flex-col items-center justify-center p-2 text-center cursor-pointer group relative overflow-hidden"
              >
                {mainImageUrl ? (
                  <>
                    <img
                      src={mainImageUrl}
                      alt="Product main thumbnail"
                      className="h-full w-full object-contain"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-xs text-white font-medium">
                      Change
                    </div>
                  </>
                ) : (
                  <>
                    <Upload className="h-6 w-6 text-muted-foreground group-hover:text-brand transition mb-1" />
                    <span className="text-[10px] text-muted-foreground group-hover:text-foreground">
                      Select Main Image
                    </span>
                  </>
                )}
              </div>

              <div className="space-y-1 text-xs text-muted-foreground">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMediaTarget("main");
                    setIsMediaModalOpen(true);
                  }}
                  className="text-xs gap-1.5"
                >
                  <Upload className="h-3.5 w-3.5 text-brand" />
                  <span>Choose from Cloudinary Media Library</span>
                </Button>
                <p className="text-[11px] text-muted-foreground">
                  Recommended size: 1000 × 1000 px. Transparent PNG or clean white background.
                </p>
              </div>
            </div>
          </div>

          {/* Product Gallery Images */}
          <div className="space-y-2 pt-3 border-t border-border">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-foreground">
                Product Image Gallery ({galleryImages.length})
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setMediaTarget("gallery");
                  setIsMediaModalOpen(true);
                }}
                className="text-xs gap-1.5 h-8"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-400" />
                <span>Add Gallery Image</span>
              </Button>
            </div>

            <div className="flex flex-wrap gap-3">
              {galleryImages.map((img, idx) => (
                <div
                  key={idx}
                  className="h-20 w-20 rounded-xl border border-border bg-muted/30 p-1 relative group overflow-hidden"
                >
                  <img
                    src={img.url}
                    alt={`Gallery ${idx}`}
                    className="h-full w-full object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveGalleryImage(idx)}
                    className="absolute top-1 right-1 h-5 w-5 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                    title="Remove Image"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}

              <div
                onClick={() => {
                  setMediaTarget("gallery");
                  setIsMediaModalOpen(true);
                }}
                className="h-20 w-20 rounded-xl border-2 border-dashed border-border hover:border-foreground/50 bg-muted/20 flex flex-col items-center justify-center cursor-pointer transition text-muted-foreground hover:text-foreground"
              >
                <Plus className="h-5 w-5" />
                <span className="text-[9px] mt-0.5">Add More</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* SECTION 4: SIMPLE PRODUCT PRICING & INVENTORY                     */}
      {/* ================================================================= */}
      {productType === "SIMPLE" && (
        <Card className="bg-card border-border overflow-hidden">
          <CardHeader className="bg-muted/30 p-4 border-b border-border">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-emerald-400" />
              <span>Simple Product Pricing &amp; Stock</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Base Price */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Regular / Selling Price (BDT) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs">
                    ৳
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    required
                    placeholder="2500"
                    value={basePrice}
                    onChange={(e) => setBasePrice(e.target.value ? Number(e.target.value) : "")}
                    className="w-full h-10 pl-8 pr-3 rounded-xl border border-border bg-background text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
              </div>

              {/* Compare Price */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Original / Strikethrough Price (Optional)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs">
                    ৳
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="2990"
                    value={comparePrice}
                    onChange={(e) => setComparePrice(e.target.value ? Number(e.target.value) : "")}
                    className="w-full h-10 pl-8 pr-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
                {typeof basePrice === "number" &&
                  typeof comparePrice === "number" &&
                  comparePrice > basePrice && (
                    <span className="text-[10px] text-emerald-400 font-bold">
                      {Math.round(((comparePrice - basePrice) / comparePrice) * 100)}% Discount Displayed
                    </span>
                  )}
              </div>

              {/* Cost Price */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Cost Price (For Merchant Profit Calculation)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold text-xs">
                    ৳
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    placeholder="1800"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value ? Number(e.target.value) : "")}
                    className="w-full h-10 pl-8 pr-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>
                {typeof basePrice === "number" &&
                  typeof costPrice === "number" &&
                  basePrice > costPrice && (
                    <span className="text-[10px] text-purple-400 font-bold">
                      Gross Profit: ৳{basePrice - costPrice} (
                      {Math.round(((basePrice - costPrice) / basePrice) * 100)}% Margin)
                    </span>
                  )}
              </div>
            </div>

            {/* Inventory Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Master SKU (Stock Keeping Unit)
                </label>
                <input
                  type="text"
                  placeholder="e.g. SHO-APX-001"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-background text-xs font-mono uppercase text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Stock Units Available
                </label>
                <input
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value ? Number(e.target.value) : 0)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-background text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-foreground">
                  Low Stock Alert Threshold
                </label>
                <input
                  type="number"
                  min={1}
                  value={lowStockThreshold}
                  onChange={(e) =>
                    setLowStockThreshold(e.target.value ? Number(e.target.value) : 5)
                  }
                  className="w-full h-10 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-border mt-3">
              <input
                type="checkbox"
                id="trackStockCheckbox"
                checked={trackStock}
                onChange={(e) => setTrackStock(e.target.checked)}
                className="h-4 w-4 rounded border-border bg-background text-brand focus:ring-brand"
              />
              <label
                htmlFor="trackStockCheckbox"
                className="text-xs text-foreground font-medium cursor-pointer select-none"
              >
                Track inventory stock count automatically
              </label>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ================================================================= */}
      {/* SECTION 5: VARIABLE PRODUCT (Attributes Selection & Matrix Table)  */}
      {/* ================================================================= */}
      {productType === "VARIABLE" && (
        <Card className="bg-card border-purple-500/30 overflow-hidden">
          <CardHeader className="bg-purple-950/40 p-4 border-b border-purple-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-purple-200 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-400" />
                <span>Variable Attributes &amp; Variant Generation</span>
              </CardTitle>
              <CardDescription className="text-xs text-purple-300/70 mt-1">
                Select specification attributes, check the values for this product, then click &quot;Generate Variants&quot;.
              </CardDescription>
            </div>

            {/* Global Attributes Selector Dropdown */}
            <div className="flex items-center gap-2">
              <select
                onChange={(e) => {
                  if (e.target.value) {
                    handleAddAttributeGroup(e.target.value);
                    e.target.value = "";
                  }
                }}
                className="h-9 px-3 rounded-xl border border-purple-500/40 bg-background text-xs text-purple-700 dark:text-purple-200 focus:outline-none focus:ring-1 focus:ring-purple-400 font-semibold"
              >
                <option value="">+ Add Attribute (e.g. Color, Size)...</option>
                {availableAttributes
                  .filter((a) => !selectedAttributeGroups.some((g) => g.attributeId === a.id))
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.values?.length || 0} values)
                    </option>
                  ))}
              </select>
            </div>
          </CardHeader>

          <CardContent className="p-4 sm:p-6 space-y-6">
            {/* Step 1: Selected Attributes Box */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  Step 1: Choose Attribute Values for this Product
                </h4>
                <span className="text-[11px] text-muted-foreground">
                  {selectedAttributeGroups.length} attributes active
                </span>
              </div>

              {selectedAttributeGroups.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-border rounded-2xl space-y-2 bg-muted/20">
                  <SlidersHorizontal className="h-7 w-7 text-purple-400 mx-auto" />
                  <p className="text-xs font-bold text-foreground">No attributes added yet</p>
                  <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                    Choose attributes (such as Color and Size) from the dropdown above to define variations for this product.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedAttributeGroups.map((group) => {
                    const fullAttr = availableAttributes.find((a) => a.id === group.attributeId);
                    const valuesList = fullAttr?.values || [];

                    return (
                      <div
                        key={group.attributeId}
                        className="p-4 rounded-xl border border-border bg-muted/30 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-foreground">{group.attributeName}</span>
                            <Badge variant="outline" className="text-[10px] border-border text-muted-foreground">
                              {group.type}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground">
                              ({group.selectedValues.length} of {valuesList.length} selected)
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSelectAllValues(group.attributeId)}
                              className="text-[11px] text-brand hover:underline font-medium"
                            >
                              Select All
                            </button>
                            <span className="text-muted-foreground/60">•</span>
                            <button
                              type="button"
                              onClick={() => handleClearAllValues(group.attributeId)}
                              className="text-[11px] text-muted-foreground hover:text-foreground font-medium"
                            >
                              Clear
                            </button>
                            <span className="text-muted-foreground/60">•</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveAttributeGroup(group.attributeId)}
                              className="text-[11px] text-rose-400 hover:text-rose-300 font-medium"
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {/* Values Pill Checklist */}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {valuesList.map((val) => {
                            const isChecked = group.selectedValues.includes(val.id);
                            const swatchThumb =
                              group.swatchImages[val.id]?.url || val.image?.media?.url;

                            return (
                              <button
                                key={val.id}
                                type="button"
                                onClick={() => handleToggleAttributeValue(group.attributeId, val.id)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                                  isChecked
                                    ? "bg-purple-600 text-white border-purple-500"
                                    : "bg-background text-muted-foreground border-border hover:border-foreground/30 hover:text-foreground"
                                }`}
                              >
                                {swatchThumb ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={swatchThumb}
                                    alt={val.value}
                                    className="h-3.5 w-3.5 rounded-xs object-cover shrink-0 border border-white/30"
                                  />
                                ) : (group.type === "COLOR" || group.type === "IMAGE_SWATCH") && val.colorCode ? (
                                  <span
                                    className="h-2.5 w-2.5 rounded-full border border-white/30 shrink-0"
                                    style={{ backgroundColor: val.colorCode }}
                                  />
                                ) : null}
                                <span>{val.value}</span>
                                {isChecked && <Check className="h-3 w-3 stroke-3" />}
                              </button>
                            );
                          })}
                        </div>

                        {/* Product-Specific Swatch Image Overrides (ideal for Printed / Multi-Color / Shades) */}
                        {isVisualSwatchAttribute(group.type, group.attributeName) &&
                          group.selectedValues.length > 0 && (
                            <div className="pt-3 mt-2 border-t border-border/70 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="text-[11px] font-bold text-foreground">
                                    Option Swatch Photos (Recommended for Prints / Multi-Color / Shades)
                                  </p>
                                  <p className="text-[10px] text-muted-foreground">
                                    Upload this product&apos;s photo for each option so customers see real product thumbnails instead of a flat color dot.
                                  </p>
                                </div>
                                {variantRows.length > 0 &&
                                  Object.keys(group.swatchImages).length > 0 && (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="secondary"
                                      onClick={() => handleApplySwatchesToMatchingVariants(group)}
                                      className="h-7 text-[10px] px-2.5 shrink-0"
                                    >
                                      Apply Swatches to Variants
                                    </Button>
                                  )}
                              </div>

                              <div className="flex flex-wrap gap-2.5">
                                {group.selectedValues.map((valId) => {
                                  const valObj = valuesList.find((v) => v.id === valId);
                                  if (!valObj) return null;
                                  const override = group.swatchImages[valId];
                                  const globalUrl = valObj.image?.media?.url;
                                  const displayThumb = override?.url || globalUrl;

                                  return (
                                    <div
                                      key={valId}
                                      className="flex items-center gap-2 rounded-lg border border-border bg-card p-1.5 pr-2.5"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setMediaTarget({
                                            swatchAttrId: group.attributeId,
                                            valueId: valId,
                                          });
                                          setIsMediaModalOpen(true);
                                        }}
                                        className="relative h-10 w-10 rounded-md border border-dashed border-border bg-muted/40 flex items-center justify-center overflow-hidden hover:border-brand transition shrink-0 cursor-pointer"
                                        title={`Select product photo for ${valObj.value}`}
                                      >
                                        {displayThumb ? (
                                          // eslint-disable-next-line @next/next/no-img-element
                                          <img
                                            src={displayThumb}
                                            alt={valObj.value}
                                            className="h-full w-full object-contain"
                                          />
                                        ) : valObj.colorCode ? (
                                          <span
                                            className="h-5 w-5 rounded-full border border-slate-300"
                                            style={{ backgroundColor: valObj.colorCode }}
                                          />
                                        ) : (
                                          <Upload className="h-3.5 w-3.5 text-muted-foreground" />
                                        )}
                                      </button>

                                      <div className="min-w-0">
                                        <p className="text-[11px] font-semibold text-foreground max-w-28 truncate">
                                          {valObj.value}
                                        </p>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setMediaTarget({
                                              swatchAttrId: group.attributeId,
                                              valueId: valId,
                                            });
                                            setIsMediaModalOpen(true);
                                          }}
                                          className="text-[10px] text-brand hover:underline font-medium cursor-pointer"
                                        >
                                          {override ? "Change photo" : "Set photo"}
                                        </button>
                                      </div>

                                      {override && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleClearSwatchImage(group.attributeId, valId)
                                          }
                                          className="p-0.5 text-muted-foreground hover:text-rose-500 cursor-pointer"
                                          title="Remove custom swatch photo"
                                          aria-label={`Remove swatch photo for ${valObj.value}`}
                                        >
                                          <X className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 2: "Generate Variants" Action Button */}
            {selectedAttributeGroups.length > 0 && (
              <div className="pt-2 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-purple-500/5 border border-purple-500/20">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-purple-200 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-purple-400" />
                    <span>Variant Multiplier Ready</span>
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Click the button to automatically compute combinations and generate individual variation rows.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="default"
                  onClick={handleGenerateVariants}
                  disabled={isGenerating}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs gap-2 px-5 h-10 shrink-0"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Generating Combinations...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Generate Variants</span>
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Step 3: Variants Matrix Table */}
            {variantRows.length > 0 && (
              <div className="space-y-4 pt-3 border-t border-border">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                      <span>Step 3: Variant Inventory Matrix ({variantRows.length} Rows)</span>
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Configure individual price, stock, and thumbnail per variation.
                    </p>
                  </div>

                  {/* Bulk Action Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Bulk Price */}
                    <div className="flex items-center gap-1 bg-muted/40 border border-border rounded-lg p-1" title="Set price for all variations">
                      <input
                        type="number"
                        placeholder="Price ৳"
                        value={bulkPrice}
                        onChange={(e) => setBulkPrice(e.target.value)}
                        className="w-20 h-7 bg-transparent px-2 text-xs text-foreground focus:outline-none"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleApplyBulkPrice}
                        className="h-7 text-[10px] px-2"
                      >
                        Set All
                      </Button>
                    </div>

                    {/* Bulk Cost Price */}
                    <div className="flex items-center gap-1 bg-muted/40 border border-border rounded-lg p-1" title="Set cost price for profit calculation on all variations">
                      <input
                        type="number"
                        placeholder="Cost ৳"
                        value={bulkCostPrice}
                        onChange={(e) => setBulkCostPrice(e.target.value)}
                        className="w-20 h-7 bg-transparent px-2 text-xs text-foreground focus:outline-none"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleApplyBulkCostPrice}
                        className="h-7 text-[10px] px-2"
                      >
                        Set All
                      </Button>
                    </div>

                    {/* Bulk Stock */}
                    <div className="flex items-center gap-1 bg-muted/40 border border-border rounded-lg p-1" title="Set stock units for all variations">
                      <input
                        type="number"
                        placeholder="Stock"
                        value={bulkStock}
                        onChange={(e) => setBulkStock(e.target.value)}
                        className="w-16 h-7 bg-transparent px-2 text-xs text-foreground focus:outline-none"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleApplyBulkStock}
                        className="h-7 text-[10px] px-2"
                      >
                        Set All
                      </Button>
                    </div>

                    {/* Bulk Low Stock Alert */}
                    <div className="flex items-center gap-1 bg-muted/40 border border-border rounded-lg p-1" title="Set low stock alert threshold for all variations">
                      <input
                        type="number"
                        placeholder="Alert ≤"
                        value={bulkLowStock}
                        onChange={(e) => setBulkLowStock(e.target.value)}
                        className="w-16 h-7 bg-transparent px-2 text-xs text-amber-300 focus:outline-none"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleApplyBulkLowStock}
                        className="h-7 text-[10px] px-2"
                      >
                        Set All
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Table */}
                <div className="rounded-xl border border-border overflow-x-auto">
                  <Table className="w-full text-left text-xs min-w-237.5">
                    <TableHeader className="bg-muted/40 border-b border-border">
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="py-2.5 px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Image</TableHead>
                        <TableHead className="py-2.5 px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Variant Combination</TableHead>
                        <TableHead className="py-2.5 px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">SKU</TableHead>
                        <TableHead className="py-2.5 px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Cost (৳)</TableHead>
                        <TableHead className="py-2.5 px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Price (৳)</TableHead>
                        <TableHead className="py-2.5 px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Compare (৳)</TableHead>
                        <TableHead className="py-2.5 px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Stock Units</TableHead>
                        <TableHead className="py-2.5 px-3 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Low Alert</TableHead>
                        <TableHead className="py-2.5 px-3 text-center text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Specs</TableHead>
                        <TableHead className="py-2.5 px-3 text-center text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Default</TableHead>
                        <TableHead className="py-2.5 px-3 text-right text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="divide-y divide-border bg-card">
                      {variantRows.map((v, idx) => (
                        <React.Fragment key={idx}>
                          <tr className="hover:bg-muted/50 transition">
                            {/* Image */}
                            <td className="py-2 px-3">
                              <div
                                onClick={() => {
                                  setMediaTarget({ variantIndex: idx });
                                  setIsMediaModalOpen(true);
                                }}
                                className="h-10 w-10 rounded-lg border border-border bg-muted/20 flex items-center justify-center cursor-pointer hover:border-brand overflow-hidden shrink-0 group relative"
                                title="Click to select image for this variant"
                              >
                                {v.image ? (
                                  <img
                                    src={typeof v.image === "string" ? v.image : v.image?.media?.url}
                                    alt={v.title}
                                    className="h-full w-full object-contain"
                                  />
                                ) : (
                                  <Upload className="h-3.5 w-3.5 text-muted-foreground group-hover:text-brand" />
                                )}
                              </div>
                            </td>

                            {/* Variant Title */}
                            <td className="py-2 px-3 font-semibold text-foreground">
                              <div className="flex items-center gap-1.5">
                                <span>{v.title}</span>
                                {v.isActive === false && (
                                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border font-normal">
                                    Disabled
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* SKU */}
                            <td className="py-2 px-3">
                              <input
                                type="text"
                                value={v.sku || ""}
                                onChange={(e) =>
                                  setVariantRows((prev) =>
                                    prev.map((r, i) =>
                                      i === idx ? { ...r, sku: e.target.value } : r
                                    )
                                  )
                                }
                                className="w-32 h-8 px-2 rounded-lg border border-border bg-background text-[11px] font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                                placeholder="SKU"
                              />
                            </td>

                            {/* Cost Price */}
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                placeholder="Cost ৳"
                                value={v.costPrice ?? ""}
                                onChange={(e) =>
                                  setVariantRows((prev) =>
                                    prev.map((r, i) =>
                                      i === idx
                                        ? {
                                            ...r,
                                            costPrice: e.target.value ? Number(e.target.value) : null,
                                          }
                                        : r
                                    )
                                  )
                                }
                                className="w-24 h-8 px-2 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                                title="Merchant cost price for profit calculation"
                              />
                            </td>

                            {/* Price */}
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                required
                                placeholder="Price ৳"
                                value={v.price}
                                onChange={(e) =>
                                  setVariantRows((prev) =>
                                    prev.map((r, i) =>
                                      i === idx
                                        ? { ...r, price: Number(e.target.value) || 0 }
                                        : r
                                    )
                                  )
                                }
                                className="w-24 h-8 px-2 rounded-lg border border-border bg-background text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                              />
                            </td>

                            {/* Compare Price */}
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                min={0}
                                step="0.01"
                                placeholder="Optional"
                                value={v.comparePrice ?? ""}
                                onChange={(e) =>
                                  setVariantRows((prev) =>
                                    prev.map((r, i) =>
                                      i === idx
                                        ? {
                                            ...r,
                                            comparePrice: e.target.value
                                              ? Number(e.target.value)
                                              : null,
                                          }
                                        : r
                                    )
                                  )
                                }
                                className="w-24 h-8 px-2 rounded-lg border border-border bg-background text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                              />
                            </td>

                            {/* Stock */}
                            <td className="py-2 px-3">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={0}
                                  value={v.stock}
                                  onChange={(e) =>
                                    setVariantRows((prev) =>
                                      prev.map((r, i) =>
                                        i === idx
                                          ? {
                                              ...r,
                                              stock: Math.max(0, parseInt(e.target.value, 10) || 0),
                                            }
                                          : r
                                      )
                                    )
                                  }
                                  className={`w-20 h-8 px-2 rounded-lg border bg-background text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-brand ${
                                    v.stock === 0
                                      ? "border-rose-500/60 text-rose-400"
                                      : v.stock <= (v.lowStockThreshold ?? 5)
                                      ? "border-amber-500/60 text-amber-300"
                                      : "border-border text-foreground"
                                  }`}
                                />
                                {v.stock === 0 ? (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold">
                                    OOS
                                  </span>
                                ) : v.stock <= (v.lowStockThreshold ?? 5) ? (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                                    Low
                                  </span>
                                ) : null}
                              </div>
                            </td>

                            {/* Low Stock Alert Threshold */}
                            <td className="py-2 px-3">
                              <input
                                type="number"
                                min={0}
                                placeholder="Alert"
                                value={v.lowStockThreshold ?? 5}
                                onChange={(e) =>
                                  setVariantRows((prev) =>
                                    prev.map((r, i) =>
                                      i === idx
                                        ? {
                                            ...r,
                                            lowStockThreshold: e.target.value
                                              ? Math.max(0, parseInt(e.target.value, 10) || 0)
                                              : 5,
                                          }
                                        : r
                                    )
                                  )
                                }
                                className="w-16 h-8 px-2 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                                title="Threshold to trigger low stock notification"
                              />
                            </td>

                            {/* More Specs Button (Barcode, Weight) */}
                            <td className="py-2 px-3 text-center">
                              <button
                                type="button"
                                onClick={() => toggleRowExpanded(idx)}
                                className={`px-2 py-1 rounded-lg border transition text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                  expandedRowIndices[idx]
                                    ? "border-purple-600 bg-purple-500/20 text-purple-300"
                                    : v.barcode || v.weightKg
                                    ? "border-sky-500/40 bg-sky-500/10 text-sky-400"
                                    : "border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                                }`}
                                title="Toggle extra specs: Barcode & Shipping Weight"
                              >
                                <SlidersHorizontal className="h-3 w-3" />
                                <span className="text-[10px]">{expandedRowIndices[idx] ? "Hide" : "More"}</span>
                              </button>
                            </td>

                            {/* Is Default */}
                            <td className="py-2 px-3 text-center">
                              <input
                                type="radio"
                                name="defaultVariantRadio"
                                checked={v.isDefault}
                                onChange={() => handleSetDefaultVariant(idx)}
                                className="h-4 w-4 text-purple-600 focus:ring-purple-500 cursor-pointer"
                                title="Set as default storefront variant"
                              />
                            </td>

                            {/* Delete Action */}
                            <td className="py-2 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveVariantRow(idx)}
                                className="p-1 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-muted transition cursor-pointer"
                                title="Remove Variant"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>

                          {/* Expanded Specifications Row */}
                          {expandedRowIndices[idx] && (
                            <tr className="bg-muted/40 border-b border-purple-500/20 animate-in fade-in duration-150">
                              <td colSpan={11} className="py-2.5 px-4">
                                <div className="flex flex-wrap items-center gap-4 text-xs">
                                  {/* Barcode */}
                                  <div className="flex items-center gap-2">
                                    <label className="text-[11px] font-semibold text-muted-foreground">
                                      Barcode (UPC/EAN):
                                    </label>
                                    <input
                                      type="text"
                                      placeholder="Scan or type barcode"
                                      value={v.barcode || ""}
                                      onChange={(e) =>
                                        setVariantRows((prev) =>
                                          prev.map((r, i) =>
                                            i === idx ? { ...r, barcode: e.target.value || null } : r
                                          )
                                        )
                                      }
                                      className="w-48 h-7 px-2 rounded-lg border border-border bg-background text-xs font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                                    />
                                  </div>

                                  {/* Weight for courier */}
                                  <div className="flex items-center gap-2">
                                    <label className="text-[11px] font-semibold text-muted-foreground">
                                      Weight (Kg) for Shipping:
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      step="0.01"
                                      placeholder="e.g. 0.25"
                                      value={v.weightKg ?? ""}
                                      onChange={(e) =>
                                        setVariantRows((prev) =>
                                          prev.map((r, i) =>
                                            i === idx
                                              ? {
                                                  ...r,
                                                  weightKg: e.target.value
                                                    ? parseFloat(e.target.value)
                                                    : null,
                                                }
                                              : r
                                          )
                                        )
                                      }
                                      className="w-28 h-7 px-2 rounded-lg border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
                                    />
                                  </div>

                                  {/* Active for sale */}
                                  <div className="flex items-center gap-2 ml-auto">
                                    <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-foreground select-none">
                                      <input
                                        type="checkbox"
                                        checked={v.isActive !== false}
                                        onChange={(e) =>
                                          setVariantRows((prev) =>
                                            prev.map((r, i) =>
                                              i === idx ? { ...r, isActive: e.target.checked } : r
                                            )
                                          )
                                        }
                                        className="h-3.5 w-3.5 rounded border-border bg-background text-brand focus:ring-brand cursor-pointer"
                                      />
                                      <span>Active for sale</span>
                                    </label>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ================================================================= */}
      {/* SECTION 6: Shipping & Logistics                                   */}
      {/* ================================================================= */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="bg-muted/30 p-4 border-b border-border">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Truck className="h-4 w-4 text-sky-400" />
            <span>Shipping &amp; Physical Dimensions</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">Weight (KG)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                placeholder="0.25"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value ? Number(e.target.value) : "")}
                className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">Length (CM)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                placeholder="12.5"
                value={lengthCm}
                onChange={(e) => setLengthCm(e.target.value ? Number(e.target.value) : "")}
                className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">Width (CM)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                placeholder="6.5"
                value={widthCm}
                onChange={(e) => setWidthCm(e.target.value ? Number(e.target.value) : "")}
                className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">Height (CM)</label>
              <input
                type="number"
                step="0.1"
                min={0}
                placeholder="4.0"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value ? Number(e.target.value) : "")}
                className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="freeShippingCheck"
              checked={isFreeShipping}
              onChange={(e) => setFreeShipping(e.target.checked)}
              className="h-4 w-4 rounded border-border bg-background text-brand focus:ring-brand"
            />
            <label htmlFor="freeShippingCheck" className="text-xs text-foreground cursor-pointer select-none">
              Free Shipping for this Product across Bangladesh
            </label>
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* SECTION 6: Frequently Bought Together (Bundle Recommendations)    */}
      {/* ================================================================= */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="bg-muted/30 p-4 border-b border-border">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            <span>Frequently Bought Together / Companion Products</span>
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Select up to 4 companion products from your catalog to recommend as a bundle on this product page (e.g. phone case, charger, screen protector). Customers get an instant 5% bundle discount when buying them together. If left empty, the system will automatically recommend items from the same category.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-4">
          {/* Selected Products Chips */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground">
              Selected Companion Items ({selectedBundleProductIds.length}/4):
            </span>
            {selectedBundleProductIds.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">
                No companion products manually selected. System will auto-recommend relevant items from the same category.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {selectedBundleProductIds.map((pId) => {
                  const pItem = allCatalogProducts.find((p) => p.id === pId);
                  return (
                    <div
                      key={pId}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-card border border-border text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-muted border border-border overflow-hidden shrink-0 relative flex items-center justify-center">
                          {pItem?.mainImage ? (
                            <img
                              src={
                                typeof pItem.mainImage === "string"
                                  ? pItem.mainImage
                                  : pItem.mainImage.media?.url || ""
                              }
                              alt={pItem.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Package className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-foreground truncate max-w-50">
                            {pItem?.name || pId}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatTaka(pItem?.basePrice)} {pItem?.sku ? `• SKU: ${pItem.sku}` : ""}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedBundleProductIds((prev) => prev.filter((id) => id !== pId))
                        }
                        className="p-1 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-muted"
                        title="Remove from bundle"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Add companion item selector */}
          {selectedBundleProductIds.length < 4 && (
            <div className="pt-2 border-t border-border space-y-2">
              <label className="block text-xs font-semibold text-foreground">
                Search & Add Companion Product:
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={bundleSearchQuery}
                  onChange={(e) => setBundleSearchQuery(e.target.value)}
                  placeholder="Search catalog product by title or SKU..."
                  className="flex-1 px-3 py-2 rounded-xl bg-background border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-indigo-500"
                />
              </div>

              {bundleSearchQuery.trim().length >= 2 && (
                <div className="max-h-48 overflow-y-auto rounded-xl border border-border bg-card divide-y divide-border">
                  {allCatalogProducts
                    .filter(
                      (p) =>
                        p.id !== initialData?.id &&
                        !selectedBundleProductIds.includes(p.id) &&
                        (p.name.toLowerCase().includes(bundleSearchQuery.toLowerCase()) ||
                          p.sku?.toLowerCase().includes(bundleSearchQuery.toLowerCase()))
                    )
                    .slice(0, 5)
                    .map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 flex items-center justify-between hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="h-8 w-8 rounded-lg bg-muted border border-border overflow-hidden shrink-0 relative flex items-center justify-center">
                            {item.mainImage ? (
                              <img
                                src={
                                  typeof item.mainImage === "string"
                                    ? item.mainImage
                                    : item.mainImage.media?.url || ""
                                }
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Package className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate max-w-60">
                              {item.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {formatTaka(item.basePrice)} {item.sku ? `• ${item.sku}` : ""}
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedBundleProductIds((prev) => [...prev, item.id]);
                            setBundleSearchQuery("");
                          }}
                          className="h-7 text-[11px] border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/20"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Add
                        </Button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* SECTION 7: SEO Friendly Metadata & Live Google Preview            */}
      {/* ================================================================= */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="bg-muted/30 p-4 border-b border-border">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
            <Globe className="h-4 w-4 text-emerald-400" />
            <span>Search Engine Optimization (SEO Friendly)</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-5">
          {/* Live Google Search Snippet Box */}
          <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-1.5">
            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
              Google SERP Search Preview
            </span>
            <div className="space-y-0.5">
              <p className="text-xs text-emerald-400 font-mono truncate">{seoPreviewUrl}</p>
              <h4 className="text-base text-sky-400 font-medium hover:underline cursor-pointer truncate">
                {seoPreviewTitle}
              </h4>
              <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                {seoPreviewDesc}
              </p>
            </div>
          </div>

          {/* Meta Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-foreground">Meta Title</label>
              <span className="text-[11px] text-muted-foreground">{metaTitle.length} / 60 characters</span>
            </div>
            <input
              type="text"
              placeholder="e.g. Apex Swift Pro Ultra Gaming Mouse | Shopora Bangladesh"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand font-medium"
            />
          </div>

          {/* Meta Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-foreground">
                Meta Description
              </label>
              <span className="text-[11px] text-muted-foreground">
                {metaDescription.length} / 160 characters
              </span>
            </div>
            <textarea
              rows={3}
              placeholder="Provide a concise summary for search engine bots (aim for 120-160 characters)..."
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full p-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand leading-relaxed"
            />
          </div>

          {/* Meta Focus Keywords */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-foreground">
              Meta Keywords (Comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. gaming mouse, wireless mouse, apex swift pro, buy mouse bangladesh"
              value={metaKeywords}
              onChange={(e) => setMetaKeywords(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-brand"
            />
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* SECTION 8: Visibility & Flags                                     */}
      {/* ================================================================= */}
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader className="bg-muted/30 p-4 border-b border-border">
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-brand" />
            <span>Publishing Status &amp; Storefront Flags</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">Publishing Status</label>
              <select
                value={status}
                onChange={(e) =>
                  setStatus(e.target.value as "PUBLISHED" | "UNPUBLISHED" | "ARCHIVED")
                }
                className="w-full h-9 px-3 rounded-xl border border-border bg-background text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-brand"
              >
                <option value="PUBLISHED">Published (Visible on storefront)</option>
                <option value="UNPUBLISHED">Unpublished (Hidden from search)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="isFeaturedCheck"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-border bg-background text-brand focus:ring-brand"
              />
              <label htmlFor="isFeaturedCheck" className="text-xs text-foreground cursor-pointer select-none">
                Featured Deal / Homepage Spotlight
              </label>
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="isTrendingCheck"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="h-4 w-4 rounded border-border bg-background text-brand focus:ring-brand"
              />
              <label htmlFor="isTrendingCheck" className="text-xs text-foreground cursor-pointer select-none">
                Trending / Best Seller Badge
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ================================================================= */}
      {/* Bottom Sticky Action Bar                                          */}
      {/* ================================================================= */}
      <div className="sticky bottom-4 z-30 p-3 sm:p-4 rounded-2xl bg-card/90 backdrop-blur-md border border-border flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Ready to save changes</span>
        </div>

        <div className="flex items-center gap-2">
          <Link href={backUrl}>
            <Button type="button" variant="outline" size="sm" className="text-xs">
              Discard Changes
            </Button>
          </Link>
          <Button
            type="submit"
            variant="brand"
            size="sm"
            disabled={submitting || isCreating || isUpdating}
            className="text-xs gap-1.5 font-bold px-6 h-10"
          >
            {submitting || isCreating || isUpdating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>{isEdit ? "Update Product" : "Publish Product"}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Media Library Modal Integration */}
      <MediaLibraryModal
        isOpen={isMediaModalOpen}
        onClose={() => setIsMediaModalOpen(false)}
        onSelect={handleMediaSelected}
        title={
          mediaTarget === "main"
            ? "Select Primary Product Image"
            : mediaTarget === "gallery"
            ? "Add to Product Gallery"
            : typeof mediaTarget === "object" && "swatchAttrId" in mediaTarget
            ? "Select Option Swatch Photo"
            : "Select Variant Thumbnail"
        }
      />
    </form>
  );
}
