import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { ErgDrawer } from "@/components/erg-mui/erg-overlays";
import type { ClassroomStudent, StudentStatus } from "@/domain/school/classroom-types";
import type { StudentDeviceTarget } from "@/features/lms/student-credentials/student-devices";

import { StudentProfileAccount } from "./student-profile-account";
import { StudentProfileStudy } from "./student-profile-study";
import { StudentProfileTabs } from "./student-profile-tabs";

export type StudentProfileStatusOption<TValue extends string = string> = {
  label: string;
  value: TValue;
};

type StudentProfileDetailDrawerProps<TValue extends string = StudentStatus> = {
  /** Login controls under the login name (e.g. «Mở khóa đăng nhập»); shown only when the student has a login. */
  accountActions?: ReactNode;
  /** Gives the «Thiết bị» tab; without it, or without a login, there are no tabs. */
  deviceTarget?: StudentDeviceTarget;
  /** At the end of «Học tập», e.g. the teacher's «Báo nghỉ học». */
  enrollmentActions?: ReactNode;
  onClose: () => void;
  /** Shown as «Cấp lại mật khẩu» next to the login name when given. */
  onResetPassword?: () => void;
  /** Takes effect at once (a login lock); the profile itself has no save on the server, so nothing else is editable. */
  onStatusChange?: (value: TValue) => void;
  statusLabel?: string;
  statusOptions?: Array<StudentProfileStatusOption<TValue>>;
  statusValue?: TValue;
  student: ClassroomStudent;
};

export function StudentProfileDetailDrawer<TValue extends string = StudentStatus>({
  accountActions,
  deviceTarget,
  enrollmentActions,
  onClose,
  onResetPassword,
  onStatusChange,
  statusLabel = "Trạng thái học tập",
  statusOptions,
  statusValue,
  student,
}: StudentProfileDetailDrawerProps<TValue>) {
  const study = (
    <StudentProfileStudy
      enrollmentActions={enrollmentActions}
      statusControl={statusOptions?.length && statusValue && onStatusChange ? (
        <Box component="label" sx={{ display: "block" }}>
          <Typography color="text.secondary" component="span" sx={{ display: "block", mb: 0.5 }} variant="caption">{statusLabel}</Typography>
          <ErgSelect onChange={(event) => onStatusChange(event.target.value as TValue)} options={statusOptions} size="small" value={statusValue} />
        </Box>
      ) : null}
      student={student}
    />
  );

  return (
    <ErgDrawer
      contentSx={{ bgcolor: "background.paper", flex: 1, overflow: "hidden", p: 0 }}
      description={
        <>
          {student.className} · {student.schoolName}
          {student.studentCode ? <> · <Box component="span" sx={{ whiteSpace: "nowrap" }}>{student.studentCode}</Box></> : null}
        </>
      }
      onClose={onClose}
      open
      slotProps={{ paper: { sx: { maxWidth: "calc(100vw - 20px)", width: { xs: 560, sm: 560 } } } }}
      title={<Box component="span" sx={{ overflowWrap: "anywhere" }}>{student.name}</Box>}
    >
      {/* A tall screen keeps the account and tab bar put; a short one scrolls everything as one (no nested scrollers). */}
      <Box sx={{ display: "flex", flex: 1, flexDirection: "column", minHeight: 0, overflow: "auto" }}>
        <Box sx={{ flexShrink: 0 }}>
          <StudentProfileAccount
            actions={accountActions}
            key={student.id}
            onResetPassword={onResetPassword}
            username={student.username}
          />
        </Box>
        <Box
          sx={{
            display: "flex",
            flex: "1 0 0",
            flexDirection: "column",
            minHeight: 240,
            "@media (max-height: 600px)": { flex: "none", minHeight: "auto", "& > div:not(.MuiTabs-root)": { flex: "none", overflow: "visible" } },
          }}
        >
          {deviceTarget && student.username
            ? <StudentProfileTabs deviceTarget={deviceTarget} key={student.id} study={study} />
            : <Box sx={{ flex: 1, minHeight: 0, overflow: "auto", p: 2 }}>{study}</Box>}
        </Box>
      </Box>

      {/* flexShrink 0 + safe-area padding keep «Đóng» on screen on phones (BUG-052). */}
      <Stack direction="row" sx={{ bgcolor: "background.default", borderColor: "divider", borderTop: 1, flexShrink: 0, justifyContent: "flex-end", p: 1.5, pb: "calc(12px + env(safe-area-inset-bottom, 0px))" }}>
        <ErgButton onClick={onClose} sx={{ width: { xs: "100%", sm: "auto" } }} type="button" variant="contained">
          Đóng
        </ErgButton>
      </Stack>
    </ErgDrawer>
  );
}
