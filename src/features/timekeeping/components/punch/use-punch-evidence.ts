import { useEffect, useState } from "react";

import { useFaceConsentMutation } from "../../api/timekeeping-query";
import type { TodayView } from "../../api/timekeeping-types";
import { useCameraCapture, type CameraFacing } from "../../hooks/use-camera-capture";
import { resizePhotoFile } from "./punch-photo";

/** The photo a punch may need: face consent, the live camera, and picking a file when the camera will not open. */
export function usePunchEvidence(today: TodayView | undefined, finished: boolean) {
  const { videoRef, start, stop, capture, supported, fallbackInputProps } = useCameraCapture();
  const consent = useFaceConsentMutation();
  const [consentGiven, setConsentGiven] = useState<boolean | null>(null);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [cameraFailed, setCameraFailed] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [facing, setFacing] = useState<CameraFacing>("user");

  const needsFace = today?.requireFace === true;
  const needsConsent = consentGiven === null ? Boolean(today) && needsFace && !today?.faceConsented : !consentGiven;
  const live = Boolean(today) && needsFace && supported && !needsConsent && !finished && !cameraFailed;

  useEffect(() => {
    if (!live) return;
    start(facing).catch(() => {
      setCameraFailed(true);
      setMessage("Không mở được camera, hãy chọn ảnh từ máy.");
    });
    return stop;
  }, [live, facing, start, stop]);

  /** The photo to send: a new shot while the camera is live, unless `keepShot` (a retry of the same punch). `null` when the shot failed. */
  const take = async (keepShot: boolean): Promise<{ photo: Blob | null } | null> => {
    if (!live || (photo && keepShot)) return { photo };
    try {
      const shot = await capture();
      setPhoto(shot);
      return { photo: shot };
    } catch {
      setMessage("Chưa chụp được ảnh, thử lại.");
      return null;
    }
  };

  return {
    needsFace, needsConsent, live, photo, take, stop,
    consenting: consent.isPending,
    accept: () => consent.mutate(undefined, { onSuccess: () => setConsentGiven(true) }),
    revokeConsent: () => setConsentGiven(false),
    frameProps: {
      error: message,
      fallbackInputProps,
      hasPhoto: Boolean(photo),
      live,
      onPickFile: (file: File) => void resizePhotoFile(file).then((blob) => { setPhoto(blob); setMessage(null); }, (e: Error) => setMessage(e.message)),
      onSwitchCamera: () => setFacing((f) => (f === "user" ? "environment" : "user")),
      videoRef,
    },
  };
}
