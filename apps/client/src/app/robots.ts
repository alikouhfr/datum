import type { MetadataRoute } from "next";
import { siteUrl } from "@/shared/lib/seo";

const robots = (): MetadataRoute.Robots => ({
  rules: [
    {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/ir/account", "/tr/account"],
    },
  ],
  sitemap: `${siteUrl()}/sitemap.xml`,
});

export default robots;
