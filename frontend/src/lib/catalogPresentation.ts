import type { PoiRecord } from "@/types/api";
import { formatUsd } from "@/lib/format";

/** A zero used for routing is not evidence of free admission. */
export function getCatalogPriceLabel(poi: Pick<PoiRecord, "price_source" | "price_usd">): string {
  if (poi.price_source === "guide_exact") {
    return poi.price_usd === 0 ? "Gratis" : formatUsd(poi.price_usd);
  }
  if (poi.price_source === "default_tier") {
    return `${formatUsd(poi.price_usd)} · Referencial`;
  }
  return "Sin tarifa publicada";
}
