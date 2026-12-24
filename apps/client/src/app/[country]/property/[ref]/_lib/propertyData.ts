import { notFound } from "next/navigation";
import { compactDealPriceLines } from "@datum/contracts";
import type { MoneySpec } from "@datum/contracts";
import type { CountryInventoryCounts, Market, PropertyCard } from "@datum/core";
import type { MapPin, MetroPoint } from "@datum/maps";
import type { StageModel, StageStill } from "@datum/viewer/poster";
import { getStorage } from "@/shared/lib/storage";
import { toMarketOptions } from "@/features/market";
import type { MarketOption } from "@/features/market";
import { getCore } from "@/shared/lib/core";
import { getMarketByCode, listMarkets } from "@/shared/lib/markets";

export type PropertyData = {
  market: Market;
  markets: MarketOption[];
  counts: CountryInventoryCounts;
  card: PropertyCard;
  pins: MapPin[];
  metro: MetroPoint | null;
  stage: StageModel | null;
};

export const loadPropertyData = async (code: string, ref: string): Promise<PropertyData> => {
  const market = await getMarketByCode(code);
  if (!market) notFound();

  const core = getCore();
  const [card, markets, counts, modelStage] = await Promise.all([
    core.property.getByRef(market.id, ref),
    listMarkets(),
    core.property.counts(market.id),
    core.property.getModelStage(market.id, ref),
  ]);
  if (!card) notFound();

  const money: MoneySpec = { minorUnits: market.currencyMinorUnits, label: market.currencyLabel };
  const lines = compactDealPriceLines({
    dealType: card.dealType,
    priceAmount: card.priceAmount,
    pricePerM2Amount: card.pricePerM2Amount,
    depositAmount: card.depositAmount,
    rentAmount: card.rentAmount,
    exchangeNote: card.exchangeNote,
    money,
  });

  const pins: MapPin[] =
    card.latitude != null && card.longitude != null
      ? [
          {
            ref: card.ref,
            lng: card.longitude,
            lat: card.latitude,
            label: `${card.ref} · ${card.streetAddress}`,
            tag: lines.price,
          },
        ]
      : [];

  const metro: MetroPoint | null =
    card.metroName && card.metroWalkMin != null && card.metroLat != null && card.metroLng != null
      ? { name: card.metroName, walkMin: card.metroWalkMin, lng: card.metroLng, lat: card.metroLat }
      : null;

  let stage: StageModel | null = null;
  if (card.modelStatus === "READY" && modelStage && modelStage.status === "READY") {
    const storage = getStorage();
    const ttlSeconds = 3600;
    const labels = ["Exterior", "Street", "Plan"];
    const stills: StageStill[] = modelStage.captureKeys.slice(0, 3).map((key, index) => ({
      key,
      label: labels[index] ?? `Still ${index + 1}`,
      url: storage.signRead(key, ttlSeconds).url,
    }));
    stage = {
      ref: card.ref,
      fileName: modelStage.fileName,
      format: modelStage.format,
      revision: modelStage.revision,
      sizeBytes: modelStage.fileSizeBytes,
      triangles: modelStage.triangles,
      authorName: modelStage.authorName,
      processedAt: modelStage.processedAt ? modelStage.processedAt.toISOString() : null,
      glbUrl: storage.signRead(modelStage.storageKey, ttlSeconds).url,
      posterUrl: modelStage.posterKey ? storage.signRead(modelStage.posterKey, ttlSeconds).url : null,
      stills,
      levels: modelStage.levels,
    };
  }

  return { market, markets: toMarketOptions(markets), counts, card, pins, metro, stage };
};
