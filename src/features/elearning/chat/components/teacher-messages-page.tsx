import { useState, type ReactElement } from "react";
import { useQuery } from "@tanstack/react-query";
import BugReportOutlinedIcon from "@mui/icons-material/BugReportOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

import { ErgSelect } from "@/components/erg-mui/erg-form";
import { TeacherPageFrame } from "@/features/lms/components/teacher-page-frame";

import { CHAT_ENTRY_LABEL, CHAT_MESSAGING_ENABLED } from "../chat-flags";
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
    <>
      <ChatWorkspace
        classId={classId === "ALL" ? undefined : classId}
        filter={(
          <ErgSelect
            label="Lớp"
            onChange={(event) => setClassId(String(event.target.value))}
            options={[{ label: "Tất cả lớp", value: "ALL" }, ...classes.map(([value, label]) => ({ label: label ?? "", value: value ?? "" }))]}
            size="small"
            sx={{ width: "100%" }}
            value={classId}
          />
        )}
        frame={({ body, onCreateGroup, onNewMessage, onReport, unread }) => (
          <TeacherPageFrame
            actions={(
              <>
                <HeadButton icon={<BugReportOutlinedIcon />} label="Báo lỗi cho IT" onClick={onReport} />
                {CHAT_MESSAGING_ENABLED ? <HeadButton icon={<LockOutlinedIcon />} label="Khoá chat" onClick={() => setLocking(true)} /> : null}
                {onCreateGroup ? <HeadButton icon={<GroupAddOutlinedIcon />} label="Tạo nhóm" onClick={onCreateGroup} /> : null}
                {onNewMessage ? <HeadButton icon={<EditOutlinedIcon />} label="Tin nhắn mới" main onClick={onNewMessage} /> : null}
              </>
            )}
            description={unread ? `${unread} tin chưa đọc` : "Không có tin chưa đọc"}
            title={CHAT_ENTRY_LABEL}
          >
            {body}
          </TeacherPageFrame>
        )}
        role="TEACHER"
      />
      <TeacherChatLockDialog onClose={() => setLocking(false)} open={locking} />
    </>
  );
}

/** Icon and label on a computer, the icon alone on a phone: four buttons must fit one line. */
function HeadButton({ icon, label, main = false, onClick }: { icon: ReactElement; label: string; main?: boolean; onClick: () => void }) {
  return (
    <Button aria-label={label} onClick={onClick} sx={{ minWidth: 44, px: { md: 2, xs: 1.25 }, whiteSpace: "nowrap", "& .MuiButton-startIcon": { ml: 0, mr: { md: 1, xs: 0 } } }} startIcon={icon} variant={main ? "contained" : "outlined"}>
      <Box component="span" sx={{ display: { md: "inline", xs: "none" } }}>{label}</Box>
    </Button>
  );
}
