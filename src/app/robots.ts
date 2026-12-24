import type { MetadataRoute } from "next";
import { getAppOrigin } from "@/config/env";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/attempt/", "/result/", "/attempts/", "/bookmarks", "/api/"],
    },
    sitemap: new URL("/sitemap.xml", getAppOrigin()).href,
  };
}
