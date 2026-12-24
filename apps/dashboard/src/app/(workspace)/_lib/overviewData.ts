import type { BarItem, FigureItem } from "@datum/ui";
import type { AttentionItem, ModelQueueItem, OverviewData } from "@datum/core";
import { getCore } from "@/shared/lib/core";
import { formatDay, formatLongDay } from "@/shared/lib/listing";

export type OverviewView = {
  figures: FigureItem[];
  districtBars: BarItem[];
  districtNote: string;
  headline: string;
  needsAttention: AttentionItem[];
  modelQueue: Array<ModelQueueItem & { updatedLabel: string }>;
};

export const loadOverviewView = async (agencyId: string, totalListings: number): Promise<OverviewView> => {
  const overview: OverviewData = await getCore().workspace.overview(agencyId);
  const f = overview.figures;
  const coverage = f.liveListings > 0 ? Math.round((f.modelReadyLive / f.liveListings) * 100) : 0;
  const viewsNote = f.statsThrough ? `Views through ${formatDay(f.statsThrough)}` : "No listing views recorded yet";

  const figures: FigureItem[] = [
    {
      label: "Live listings",
      value: f.liveListings,
      note: f.draftListings > 0 ? `${f.draftListings} ${f.draftListings === 1 ? "draft" : "drafts"} still in the editor` : "Nothing left in the editor",
    },
    {
      label: "Model coverage",
      value: `${coverage}%`,
      note: `${f.modelReadyLive} of ${f.liveListings} live listings have the model ready`,
    },
    { label: "Views, 7 days", value: f.views7d.toLocaleString("en-US"), note: viewsNote },
    {
      label: "Open inquiries",
      value: f.openInquiries,
      note: `${f.newInquiries} new, waiting for a first reply`,
    },
  ];

  const topDistricts = overview.byDistrict.slice(0, 7);
  const max = topDistricts.reduce((highest, entry) => Math.max(highest, entry.count), 0);
  const districtBars: BarItem[] = topDistricts.map((entry) => ({
    label: entry.districtName,
    value: entry.count,
    max,
  }));

  const headline = f.statsThrough
    ? `${formatLongDay(f.statsThrough)} · figures read from the agency's ${totalListings} ${totalListings === 1 ? "listing" : "listings"}`
    : `Figures read from the agency's ${totalListings} ${totalListings === 1 ? "listing" : "listings"}`;

  return {
    figures,
    districtBars,
    districtNote: `${totalListings} ${totalListings === 1 ? "listing" : "listings"}, published and draft`,
    headline,
    needsAttention: overview.needsAttention,
    modelQueue: overview.modelQueue.map((item) => ({ ...item, updatedLabel: formatDay(item.updatedAt) })),
  };
};
