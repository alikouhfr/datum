import type { MetadataRoute } from "next";
import { getCore } from "@/shared/lib/core";
import { listMarkets } from "@/shared/lib/markets";
import { siteUrl } from "@/shared/lib/seo";

const sitemap = async (): Promise<MetadataRoute.Sitemap> => {
  const base = siteUrl();
  const core = getCore();
  const markets = await listMarkets();
  const entries: MetadataRoute.Sitemap = [{ url: base, changeFrequency: "weekly", priority: 1 }];

  for (const market of markets) {
    entries.push({ url: `${base}/${market.code}`, changeFrequency: "daily", priority: 0.9 });
    entries.push({ url: `${base}/${market.code}/search`, changeFrequency: "daily", priority: 0.8 });
    const cards = await core.property.listPublished(market.id);
    const agencies = new Set<string>();
    for (const card of cards) {
      entries.push({
        url: `${base}/${market.code}/property/${card.ref}`,
        lastModified: card.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
      agencies.add(card.agencySlug);
    }
    for (const slug of agencies) {
      entries.push({ url: `${base}/${market.code}/agency/${slug}`, changeFrequency: "weekly", priority: 0.6 });
    }
  }
  return entries;
};

export default sitemap;
