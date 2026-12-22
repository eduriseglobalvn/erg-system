import { useEffect, useRef, useState } from "react";
import PhotoCameraRoundedIcon from "@mui/icons-material/PhotoCameraRounded";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { cropAvatar } from "@/features/profile/utils/crop-avatar";
import { removeMyAvatar, uploadMyAvatar } from "@/platform/auth/api/account-security-api";
import { setMyAvatarUrl, useMyAvatarUrl } from "@/platform/auth/hooks/use-my-avatar";

type Pending = { blob: Blob; preview: string };

/** Avatar with upload / change / remove for the signed-in user. Pick → square 256px preview → save. Initials when there is none. */
export function AvatarUploadControl({ initials, name, onChange, portal, size = 56, showAvatar = true, onPreview }: {
  initials: string;
  name: string;
  /** Receives the new stored URL ("" after removal). */
  onChange?: (url: string) => void;
  /** Portal holding the session token (a student's is "elearning"). */
  portal?: "lms" | "lcms" | "elearning";
  size?: number;
  /** False when the caller already draws the picture (e.g. inside a rank crest): only the buttons render. */
  showAvatar?: boolean;
  /** Photo waiting to be saved (undefined once saved or cancelled); lets a caller that draws the picture show it. */
  onPreview?: (url: string | undefined) => void;
}) {
  const saved = useMyAvatarUrl(portal);
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState<"crop" | "save" | "remove" | null>(null);

  useEffect(() => () => { if (pending) URL.revokeObjectURL(pending.preview); }, [pending]);
  useEffect(() => { onPreview?.(pending?.preview); }, [onPreview, pending]);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy("crop");
    try {
      const blob = await cropAvatar(file);
      setPending({ blob, preview: URL.createObjectURL(blob) });
    } catch {
      toast.error("Không đọc được ảnh này. Chọn ảnh JPG, PNG hoặc WebP khác.");
    } finally {
      setBusy(null);
    }
  };

  const run = async (kind: "save" | "remove", action: () => Promise<string>, done: string) => {
    setBusy(kind);
    try {
      const url = await action();
      setMyAvatarUrl(url);
      onChange?.(url);
      setPending(null);
      toast.success(done);
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Không cập nhật được ảnh đại diện.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      {showAvatar ? (
        <Avatar alt={name || "Ảnh đại diện"} src={pending?.preview ?? saved} sx={{ bgcolor: "primary.main", color: "primary.contrastText", height: size, width: size }}>
          <Typography color="inherit" component="span" variant="h6">{initials}</Typography>
        </Avatar>
      ) : null}
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        <input
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = ""; }}
          ref={input}
          type="file"
        />
        {pending ? (
          <>
            <ErgButton loading={busy === "save"} onClick={() => void run("save", () => uploadMyAvatar(pending.blob, portal), "Đã lưu ảnh đại diện.")} size="small" variant="outlined">
              Lưu ảnh
            </ErgButton>
            <ErgButton disabled={busy === "save"} onClick={() => setPending(null)} size="small" variant="text">Huỷ</ErgButton>
          </>
        ) : (
          <>
            <ErgButton disabled={busy === "remove"} loading={busy === "crop"} onClick={() => input.current?.click()} size="small" startIcon={<PhotoCameraRoundedIcon />} variant="outlined">
              {saved ? "Đổi ảnh" : "Tải ảnh lên"}
            </ErgButton>
            {saved ? (
              <ErgButton color="error" loading={busy === "remove"} onClick={() => void run("remove", async () => { await removeMyAvatar(portal); return ""; }, "Đã gỡ ảnh đại diện.")} size="small" variant="text">
                Gỡ ảnh
              </ErgButton>
            ) : null}
          </>
        )}
      </Box>
    </Stack>
  );
}
