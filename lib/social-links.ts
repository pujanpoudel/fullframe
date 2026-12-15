export const socialPlatforms = [
  { key: "instagram", label: "Instagram", domain: "instagram.com", profile: "https://www.instagram.com/fullframe.studio" },
  { key: "tiktok", label: "TikTok", domain: "tiktok.com", profile: "https://www.tiktok.com/@fullframe.studio" },
  { key: "facebook", label: "Facebook", domain: "facebook.com", profile: "https://www.facebook.com/fullframe.studio.np" },
] as const;

type Platform = (typeof socialPlatforms)[number]["key"];
export type SocialProfiles = Partial<Record<Platform, string>>;

export function validSocialProfile(value: unknown, domain: string) {
  if (typeof value !== "string" || value.length > 500) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      [domain, `www.${domain}`, `m.${domain}`].includes(url.hostname);
  } catch {
    return false;
  }
}

export function footerSocialLinks(profiles?: SocialProfiles) {
  return socialPlatforms.map(({ key, label, domain, profile }) => {
    const url = profiles?.[key];
    return { label, url: url && validSocialProfile(url, domain) ? new URL(url.trim()).href : profile };
  });
}
