export const DEFAULT_STORE_PHONE = "+880 1812-345678";

/**
 * Normalize Bangladeshi or international contact phone into tel: and WhatsApp (wa.me) links.
 */
export function resolveContactChannels(rawPhone?: string | null): {
  display: string;
  telHref: string;
  waDigits: string;
} {
  const cleanedInput = rawPhone?.trim() || DEFAULT_STORE_PHONE;
  const digits = cleanedInput.replace(/\D/g, "");

  let waDigits = digits;
  if (digits.startsWith("01") && digits.length === 11) {
    waDigits = `88${digits}`;
  } else if (!digits.startsWith("880") && digits.length === 10 && digits.startsWith("1")) {
    waDigits = `880${digits}`;
  }

  const telDigits = waDigits ? `+${waDigits}` : "+8801812345678";

  return {
    display: cleanedInput,
    telHref: `tel:${telDigits}`,
    waDigits: waDigits || "8801812345678",
  };
}

export function buildWhatsAppHref(rawPhone?: string | null, message?: string): string {
  const { waDigits } = resolveContactChannels(rawPhone);
  if (!message) {
    return `https://wa.me/${waDigits}`;
  }
  return `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;
}
