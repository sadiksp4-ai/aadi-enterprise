/**
 * Reusable WhatsApp enquiry helpers for Aadi Enterprises.
 * Keeps the destination number and message formatting in one place.
 */

export const WHATSAPP_DISPLAY_NUMBER = "+91 90763 04428";
export const WHATSAPP_DIGITS = "919076304428";

export function getWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_DIGITS}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function getGeneralEnquiryMessage(): string {
  return "Hello Aadi Enterprises! I would like to enquire about your hospitality solutions.";
}

export function getProductEnquiryMessage(productName: string, categoryTitle?: string): string {
  if (categoryTitle) {
    return `Hello Aadi Enterprises! I would like to enquire about "${productName}" (${categoryTitle}). Please share details.`;
  }
  return `Hello Aadi Enterprises! I would like to enquire about "${productName}". Please share details.`;
}

/**
 * Contextual enquiry for the showroom and equipment explorer.
 *
 * Only the equipment category and a verified related brand are included. The
 * generic 3D model is never named, so the message cannot imply that the model
 * on screen is the brand's product.
 */
export function getEquipmentEnquiryMessage(category: string, brand?: string): string {
  const introduction =
    "Hello Aadi Enterprises! I am interested in your commercial kitchen and hospitality solutions.";
  const request = `I would like information about ${category}. Please share the available options.`;
  if (!brand) return `${introduction} ${request}`;
  return `${introduction} ${request} I understand you work with ${brand}; please include the options you supply.`;
}

export function getContactPageEnquiryMessage(): string {
  return "Hello Aadi Enterprises! I reached you from the Contact page and would like to discuss my requirement.";
}

/**
 * Salva brand-page enquiry.
 *
 * Names the manufacturer, the selected equipment category and — when the
 * visitor has chosen one — the exact model, then asks for pricing and
 * information. No availability, lead time or price is implied by the message.
 */
export function getSalvaEnquiryMessage(
  category: string,
  model?: string
): string {
  if (model) {
    return `Hello Aadi Enterprises! I would like pricing and information for the Salva ${model} (${category}). Please share the details and next steps.`;
  }
  return `Hello Aadi Enterprises! I would like pricing and information for the Salva ${category} range. Please share the available models and details.`;
}
