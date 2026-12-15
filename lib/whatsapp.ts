export const demoWhatsAppNumber = "12025550147";

export function normalizeWhatsAppNumber(value: string) {
  const number = value.replace(/[\s()+-]/g, "");
  return /^[1-9]\d{7,14}$/.test(number) ? number : "";
}

export function formatPhoneNumber(number: string) {
  const nepal = number.match(/^977(9\d{2})(\d{7})$/);
  return nepal ? `+977 ${nepal[1]}-${nepal[2]}` : `+${number}`;
}

export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
