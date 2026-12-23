import type { MetadataRoute } from "next";
import { ROUTES, SITE_URL } from "@/lib/constants";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}${ROUTES.home}`,
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
