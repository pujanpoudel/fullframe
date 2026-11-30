import { cache } from "react";
import { draftMode } from "next/headers";
import { isAdmin } from "./auth";
import { readPublishedContent } from "./published-content";
import { readContent } from "./store";

export const isDraftPreview = cache(async () => (await draftMode()).isEnabled && await isAdmin());
export const readSiteContent = cache(async () => await isDraftPreview() ? readContent("draft") : readPublishedContent());
