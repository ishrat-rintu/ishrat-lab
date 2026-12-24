import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/site";

// A single page; its sections are fragments of the same URL.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 }];
}
