import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { AuthCard, AuthPageBackdrop } from "@/platform/auth/components/auth-page-layout";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/**
 * The code a mail put after "#". The fragment never reaches the server or its logs.
 * Only 4-64 printable ASCII characters count; anything else is treated as no code.
 */
export function codeFromHash(hash: string): string | null {
  let raw = hash.replace(/^#/, "");
  try {
    raw = decodeURIComponent(raw);
  } catch {
    return null;
  }
  return /^[\x21-\x7E]{4,64}$/.test(raw) ? raw : null;
}

/** For in-app mail browsers and old webviews that have no Clipboard API or refuse it. */
function legacyCopy(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  area.remove();
  return copied;
}

/** Landing page of the "Sao chép mã" button in ERG mails: mail clients run no script, so the copy happens here. */
export function CopyCodePage() {
  const [code, setCode] = useState(() => codeFromHash(window.location.hash));
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    // A second mail link opened in this same tab only changes the fragment; the page does not reload.
    const onHashChange = () => {
      const next = codeFromHash(window.location.hash);
      if (!next) return;
      setCode(next);
      setStatus("idle");
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const copyOnTap = useCallback(async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus(legacyCopy(code) ? "copied" : "failed");
    }
  }, [code]);

  useEffect(() => {
    // Keep the code out of the address bar and the browser history.
    window.history.replaceState(null, "", window.location.pathname);
    if (!code) return;
    // Best effort: Safari refuses a copy without a tap, and that is not worth an error message.
    void navigator.clipboard?.writeText(code).then(() => setStatus("copied"), () => undefined);
  }, [code]);

  return (
    <AuthPageBackdrop>
      <AuthCard>
        {code ? (
          <Stack spacing={2}>
            <Box>
              <Typography component="h1" variant="h5">Mã xác minh của bạn</Typography>
              <Typography color="text.secondary" variant="body2">
                Dán mã này vào màn hình xác minh của ERG.
              </Typography>
            </Box>
            <Typography
              aria-label="Mã xác minh"
              component="p"
              sx={{
                bgcolor: t.color.primarySofter,
                border: 1,
                borderColor: t.color.primarySoft,
                borderRadius: `${t.radius.card}px`,
                ...t.type.display,
                fontFamily: t.font.mono,
                letterSpacing: "0.16em",
                overflowWrap: "anywhere",
                px: 2,
                py: 2.5,
                textAlign: "center",
                userSelect: "all",
              }}
            >
              {code}
            </Typography>
            <ErgButton fullWidth onClick={() => void copyOnTap()} size="large">
              {status === "copied" ? "Đã sao chép" : "Sao chép mã"}
            </ErgButton>
            <Typography aria-live="polite" color="text.secondary" sx={{ textAlign: "center" }} variant="body2">
              {status === "copied" && "Mã đã nằm trong bộ nhớ tạm. Bạn có thể đóng trang này."}
              {status === "failed" && "Trình duyệt không cho sao chép tự động. Hãy chạm giữ vào mã để sao chép."}
            </Typography>
          </Stack>
        ) : (
          <Alert severity="warning">
            Liên kết không chứa mã hợp lệ. Hãy mở lại thư ERG và bấm nút sao chép mã.
          </Alert>
        )}
      </AuthCard>
    </AuthPageBackdrop>
  );
}
