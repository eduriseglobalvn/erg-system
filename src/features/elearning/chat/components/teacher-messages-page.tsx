import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Box from "@mui/material/Box";

import { ErgSelect } from "@/components/erg-mui/erg-form";

import { CHAT_MESSAGING_ENABLED } from "../chat-flags";
import { chatKeys, loadContacts } from "../api/chat-api";
import { ChatWorkspace } from "./chat-workspace";

/** Teacher «Tin nhắn»: the shared workspace with a class filter. */
export function TeacherMessagesPage() {
  const contacts = useQuery({ queryKey: chatKeys.contacts, queryFn: ({ signal }) => loadContacts("lms", signal), enabled: CHAT_MESSAGING_ENABLED }).data ?? [];
  const [classId, setClassId] = useState("ALL");
  const classes = [...new Map(contacts.map((c) => [c.academicClassId, c.classLabel || c.academicClassId]))];
  return (
    <Box sx={{ pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 } }}>
      <ChatWorkspace
        classId={classId === "ALL" ? undefined : classId}
        filter={(
          <ErgSelect
            label="Lớp"
            onChange={(event) => setClassId(String(event.target.value))}
            options={[{ label: "Tất cả lớp", value: "ALL" }, ...classes.map(([value, label]) => ({ label: label ?? "", value: value ?? "" }))]}
            size="small"
            sx={{ width: 180 }}
            value={classId}
          />
        )}
        role="TEACHER"
      />
    </Box>
  );
}
