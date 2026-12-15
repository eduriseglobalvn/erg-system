import type { AmsLabelLookup } from "@/features/ams/api/ams-types";

/** Phone screen for a looked-up label: the machine when linked, the booking form when blank, nothing when the label is not ours. */
export function labelRoute(lookup: AmsLabelLookup, token: string): string | null {
  if (lookup.state === "linked" && lookup.assetId) return `/ams/m/a/${lookup.assetId}`;
  return lookup.state === "blank" ? `/ams/m/label/${encodeURIComponent(token)}` : null;
}
