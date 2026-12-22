import type { ComponentProps } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";

import { ChatThread } from "./chat-thread";

/** The phone thread covers the whole screen, dock included; the thread's own back button closes it. */
export function ChatMobileThread(props: ComponentProps<typeof ChatThread>) {
  return (
    <Dialog
      aria-label={props.conversation.title}
      fullScreen
      onClose={props.onBack}
      open
      slotProps={{ paper: { sx: { pb: "env(safe-area-inset-bottom, 0px)", pt: "env(safe-area-inset-top, 0px)" } } }}
    >
      <Box sx={{ display: "grid", flex: 1, gridTemplateRows: "minmax(0, 1fr)", minHeight: 0 }}>
        <ChatThread {...props} />
      </Box>
    </Dialog>
  );
}
