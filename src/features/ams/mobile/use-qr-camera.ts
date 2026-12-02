import { useEffect, useRef } from "react";

interface Detector {
  detect(source: HTMLVideoElement): Promise<Array<{ rawValue: string }>>;
}
type DetectorCtor = new (options: { formats: string[] }) => Detector;

const detectorCtor = (): DetectorCtor | undefined =>
  typeof window === "undefined" ? undefined : (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector;

/** Safari 15 has no BarcodeDetector: callers fall back to manual input. */
export const qrCameraSupported = () => Boolean(detectorCtor()) && Boolean(navigator.mediaDevices?.getUserMedia);

const POLL_MS = 300;

/** Streams the rear camera into `videoRef` and calls `onCode` for each QR found; tracks stop on unmount. */
export function useQrCamera(onCode: (code: string) => void, active: boolean, onError: () => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onCodeRef.current = onCode;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    const Ctor = detectorCtor();
    if (!active || !Ctor || !navigator.mediaDevices?.getUserMedia) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stream: MediaStream | undefined;
    const detector = new Ctor({ formats: ["qr_code"] });

    const tick = async () => {
      const video = videoRef.current;
      if (stopped || !video) return;
      try {
        const found = video.readyState >= 2 ? await detector.detect(video) : [];
        if (!stopped && found[0]?.rawValue) onCodeRef.current(found[0].rawValue);
      } catch {
        // a failed frame is retried on the next tick
      }
      if (!stopped) timer = setTimeout(() => void tick(), POLL_MS);
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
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
  }, [active]);

  return videoRef;
}
