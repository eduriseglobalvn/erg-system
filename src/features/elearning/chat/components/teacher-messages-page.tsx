import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

import { ErgSelect } from "@/components/erg-mui/erg-form";

import { CHAT_MESSAGING_ENABLED } from "../chat-flags";
import { chatKeys, loadContacts } from "../api/chat-api";
import { TeacherChatLockDialog } from "./chat-peer-locks";
import { ChatWorkspace } from "./chat-workspace";

/** Teacher «Tin nhắn»: the shared workspace with a class filter and the locks of their classes. */
export function TeacherMessagesPage() {
  const contacts = useQuery({ queryKey: chatKeys.contacts, queryFn: ({ signal }) => loadContacts("lms", signal), enabled: CHAT_MESSAGING_ENABLED }).data ?? [];
  const [classId, setClassId] = useState("ALL");
  const [locking, setLocking] = useState(false);
  const classes = [...new Map(contacts.map((c) => [c.academicClassId, c.classLabel || c.academicClassId]))];
  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ChatWorkspace
        classId={classId === "ALL" ? undefined : classId}
        filter={(
          <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
            <ErgSelect
              label="Lớp"
              onChange={(event) => setClassId(String(event.target.value))}
              options={[{ label: "Tất cả lớp", value: "ALL" }, ...classes.map(([value, label]) => ({ label: label ?? "", value: value ?? "" }))]}
              size="small"
              sx={{ flex: 1, minWidth: 0 }}
              value={classId}
            />
            <Button onClick={() => setLocking(true)} startIcon={<LockOutlinedIcon />} sx={{ flexShrink: 0, whiteSpace: "nowrap" }} variant="outlined">Khoá chat</Button>
          </Box>
        )}
        role="TEACHER"
      />
      <TeacherChatLockDialog onClose={() => setLocking(false)} open={locking} />
    </Box>
  );
}
