import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { dataDirectory, readContent } from "./store";

const publishedTag = "fullframe-studio-published";

export const readPublishedContent = unstable_cache(
  () => readContent("published"),
  [
    publishedTag,
    dataDirectory,
    process.env.CMS_STORAGE ?? "",
    process.env.R2_ACCOUNT_ID ?? "",
    process.env.R2_BUCKET_NAME ?? "",
    process.env.CMS_R2_PREFIX ?? "",
  ],
  { tags: [publishedTag], revalidate: 300 },
);

export function invalidatePublishedContent() {
  revalidateTag(publishedTag, { expire: 0 });
  revalidatePath("/", "layout");
}
