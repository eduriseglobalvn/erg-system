export type ScanFormat = "qr_code" | "code_128" | "code_39" | "ean_13" | "data_matrix";
export const ALL_SCAN_FORMATS: ScanFormat[] = ["qr_code", "code_128", "code_39", "ean_13", "data_matrix"];

export interface Detector {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue: string }>>;
}
type DetectorCtor = (new (options: { formats: string[] }) => Detector) & { getSupportedFormats?: () => Promise<string[]> };

const nativeCtor = () => (typeof window === "undefined" ? undefined : (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector);

/** Native BarcodeDetector when it reads every wanted format, else the zxing-wasm ponyfill (iPhone, desktop Chrome), loaded on demand. */
export async function createDetector(formats: ScanFormat[]): Promise<Detector> {
  const Native = nativeCtor();
  if (Native) {
    try {
      const supported = (await Native.getSupportedFormats?.()) ?? [];
      if (formats.every((f) => supported.includes(f))) return new Native({ formats });
    } catch {
      // fall through to the ponyfill
    }
  }
  const [{ BarcodeDetector, setZXingModuleOverrides }, { default: wasmUrl }] = await Promise.all([
    import("barcode-detector/ponyfill"),
    import("zxing-wasm/reader/zxing_reader.wasm?url"),
  ]);
  // Serve the wasm from our own build instead of the library's default jsDelivr CDN.
  setZXingModuleOverrides({ locateFile: (name, prefix) => (name.endsWith(".wasm") ? wasmUrl : prefix + name) });
  return new BarcodeDetector({ formats });
}
