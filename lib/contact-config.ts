import { demoWhatsAppNumber, normalizeWhatsAppNumber } from "./whatsapp";

export function contactEmail() {
  return process.env.CONTACT_PUBLIC_EMAIL || process.env.CONTACT_TO_EMAIL || "";
}

// Fullframe Studio, Kathmandu: +977 971-4700520 (calls and WhatsApp).
export const studioPhoneNumber = "9779714700520";

export function whatsappNumber(published?: string) {
  return [published, process.env.NEXT_PUBLIC_WHATSAPP_NUMBER, studioPhoneNumber]
    .map(value => normalizeWhatsAppNumber(value ?? ""))
    .find(number => number && number !== demoWhatsAppNumber) ?? "";
}

export function contactReady() {
  return Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_FROM_EMAIL && process.env.CONTACT_TO_EMAIL &&
    (process.env.VERCEL_ENV !== "production" || (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN)));
}
