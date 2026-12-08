declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

export const successfulEnquiryEvent = "fullframe_enquiry_sent";

export function track(event: "cta_click" | "package_selected" | typeof successfulEnquiryEvent, properties: Record<string, string> = {}) {
  if (process.env.NEXT_PUBLIC_GA_ID) window.gtag?.("event", event, properties);
  if (process.env.NEXT_PUBLIC_META_PIXEL_ID) {
    window.fbq?.(event === successfulEnquiryEvent ? "track" : "trackCustom", event === successfulEnquiryEvent ? "Lead" : event, properties);
  }
}
