import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";

import { buildLoginRedirectTarget } from "@/platform/auth/utils/auth-redirects";

import type { QuizDraftSyncStatus } from "../../sync/quiz-draft-sync-engine";

export function QuizEditorOfflineBanner({ status }: { status: QuizDraftSyncStatus }) {
  if (status.kind === "signed-out") return <QuizEditorSignedOutAlert />;
  if (status.kind !== "offline") return null;
  return (
    <Alert severity="warning">
      Mất kết nối. Bạn vẫn soạn bình thường, mọi thay đổi được giữ trên máy này và tự gửi khi có mạng lại.
    </Alert>
  );
}

/** Sign-in opens in a new tab so this page, and the edits it still has to send, stay put; they go out once the session is back. */
export function QuizEditorSignedOutAlert() {
  const openLogin = () => {
    const { pathname, search, hash } = window.location;
    window.open(buildLoginRedirectTarget(pathname, search, hash) ?? "/login", "_blank", "noopener");
  };
  return (
    <Alert
      action={<Button color="inherit" onClick={openLogin} size="small" variant="outlined">Đăng nhập lại</Button>}
      severity="error"
    >
      Phiên đăng nhập đã hết. Thay đổi vẫn được giữ trên máy này và tự gửi ngay khi bạn đăng nhập lại (ở tab mới), đừng tải lại trang.
    </Alert>
  );
}
