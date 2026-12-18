import { useEffect, useRef } from "react";

import { createDetector, type Detector, type ScanFormat } from "@/features/ams/mobile/barcode-detector-loader";

/** Only the camera stream is needed: the detector falls back to a bundled wasm reader. */
export const qrCameraSupported = () => typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

const QR_ONLY: ScanFormat[] = ["qr_code"];

const POLL_MS = 300;

/** Streams the rear camera into `videoRef` and calls `onCode` for each QR found; tracks stop on unmount. */
export function useQrCamera(onCode: (code: string) => void, active: boolean, onError: () => void, formats: ScanFormat[] = QR_ONLY) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onCodeRef.current = onCode;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    if (!active || !qrCameraSupported()) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stream: MediaStream | undefined;
    let detector: Detector | undefined;

    const tick = async () => {
      const video = videoRef.current;
      if (stopped || !video || !detector) return;
      try {
        const found = video.readyState >= 2 ? await detector.detect(video) : [];
        if (!stopped && found[0]?.rawValue) onCodeRef.current(found[0].rawValue);
      } catch {
        // a failed frame is retried on the next tick
      }
      if (!stopped) timer = setTimeout(() => void tick(), POLL_MS);
    };

    // The camera error path also covers a detector that fails to load: manual typing stays available.
    createDetector(formats)
      .then(async (d) => {
        detector = d;
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        const video = videoRef.current;
        if (video) {
          video.srcObject = s;
          void video.play().catch(() => undefined);
        }
        void tick();
      })
      .catch(() => onErrorRef.current());

    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active, formats]);

  return videoRef;
}
