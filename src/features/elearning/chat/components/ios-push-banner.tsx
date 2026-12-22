import Alert from "@mui/material/Alert";

import { useInstallPrompt } from "@/hooks/use-install-prompt";

/** iOS < 16.4, and iOS outside an installed home-screen PWA, have no PushManager: say so instead of staying silent. */
export function IosPushBanner() {
  const { isIos } = useInstallPrompt();
  if (!isIos || "PushManager" in window) return null;
  return <Alert severity="info">Máy này chưa nhận được thông báo đẩy. Mở ERG thường xuyên để xem tin mới.</Alert>;
}
