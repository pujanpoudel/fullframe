export const demoWhatsAppNumber = "12025550147";

export function normalizeWhatsAppNumber(value: string) {
  const number = value.replace(/[\s()+-]/g, "");
  return /^[1-9]\d{7,14}$/.test(number) ? number : "";
}

export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
