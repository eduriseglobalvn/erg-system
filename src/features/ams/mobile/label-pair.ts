import type { AmsAsset } from "@/features/ams/api/ams-types";

export type PairResult = "match" | "mismatch" | "filled";

const norm = (s: string) => s.trim().toUpperCase();

/** What the scanned maker serial means for the asset the label was stuck on. `labelCode` is kept for call-site clarity: the asset was already looked up by it. */
export function pairResult(_labelCode: string, scannedSerial: string, asset: Pick<AmsAsset, "serial">): PairResult {
  if (asset.serial == null || asset.serial === "") return "filled";
  return norm(asset.serial) === norm(scannedSerial) ? "match" : "mismatch";
}
