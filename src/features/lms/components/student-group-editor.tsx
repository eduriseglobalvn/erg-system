import { type ReactNode, useState } from "react";
import AddCircleIcon from "@mui/icons-material/AddCircle";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import RemoveCircleOutlineRoundedIcon from "@mui/icons-material/RemoveCircleOutlineRounded";
import SendIcon from "@mui/icons-material/Send";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { ErgButton, ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgCard, ergCardRowSx, ErgPersonAvatar } from "@/components/erg-mui/erg-card-parts";
import { ErgConfirmDialog } from "@/components/erg-mui/erg-confirm-dialog";
import { ErgSearchField, ErgSelect, ErgTextField } from "@/components/erg-mui/erg-form";
import { foldSearchText } from "@/domain/formatters/search-text";
import type { ClassroomStudent } from "@/domain/school/classroom-types";
import { GroupColorPicker, type StudentGroup } from "@/features/lms/components/student-groups-parts";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const actionSx = { border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.control}px`, height: 40, width: 40 } as const;
const listSx = { listStyle: "none", m: 0, maxHeight: { lg: "calc(100vh - 430px)", xs: 420 }, minHeight: 200, overflowY: "auto", p: 0 } as const;

export function GroupTile({ color, size = 40 }: { color: string; size?: number }) {
  return (
    <Box aria-hidden sx={{ bgcolor: color, borderRadius: `${t.radius.control}px`, color: "common.white", display: "grid", flexShrink: 0, height: size, placeItems: "center", width: size }}>
      <GroupsOutlinedIcon fontSize="small" />
    </Box>
  );
}

type Props = {
  classFilter: string;
  classOptions: Array<{ label: string; value: string }>;
  group: StudentGroup;
  onAssign?: () => void;
  onClassFilter: (classId: string) => void;
  /** Saves a finished change (members, colour). */
  onCommit: (updater: (group: StudentGroup) => StudentGroup) => void;
  onDelete: () => void;
  /** Saves what was typed, on leaving the field. */
  onSaveDraft: () => void;
  /** Typing in name or note: kept locally until `onSaveDraft`. */
  onType: (patch: Pick<Partial<StudentGroup>, "name" | "note">) => void;
  pending: boolean;
  /** Students of the class picked in the filter, or of every class. */
  roster: ClassroomStudent[];
};

/** One group: what it is and its actions, then who is in it beside who can be added. */
export function StudentGroupEditor({ classFilter, classOptions, group, onAssign, onClassFilter, onCommit, onDelete, onSaveDraft, onType, pending, roster }: Props) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [search, setSearch] = useState("");
  const members = roster.filter((student) => group.studentIds.includes(student.id));
  const shownMembers = matching(members, memberSearch);
  const candidates = matching(roster.filter((student) => !group.studentIds.includes(student.id)), search);
  const elsewhere = group.studentIds.length - members.length;
  const setMembers = (change: (ids: string[]) => string[]) => onCommit((current) => ({ ...current, studentIds: change(current.studentIds) }));

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
      <ErgCard>
        <Box sx={{ alignItems: "center", display: "flex", flexWrap: "wrap", gap: 1.5 }}>
          <GroupTile color={group.color} size={48} />
          <Box sx={{ flex: "1 1 160px", minWidth: 0 }}>
            <Typography component="h2" noWrap variant="h4">{group.name}</Typography>
            <Typography color="text.secondary" component="p" sx={t.type.small}>{group.note || `${group.studentIds.length} em trong nhóm`}</Typography>
          </Box>
          <Box sx={{ alignItems: "center", display: "flex", gap: 1 }}>
            {onAssign ? <ErgButton onClick={onAssign} startIcon={<SendIcon />} variant="outlined">Giao bài</ErgButton> : null}
            <ErgIconButton aria-expanded={editing} label="Sửa tên, màu, ghi chú" onClick={() => setEditing(!editing)} sx={actionSx}><EditOutlinedIcon fontSize="small" /></ErgIconButton>
            <ErgIconButton disabled={pending} label="Xoá nhóm" onClick={() => setDeleting(true)} sx={{ ...actionSx, color: "error.main" }}><DeleteOutlineRoundedIcon fontSize="small" /></ErgIconButton>
          </Box>
        </Box>
        {editing ? (
          <Box sx={{ borderTop: `1px solid ${t.color.divider}`, display: "grid", gap: 1.5, mt: 2, pt: 2 }}>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: { md: "1fr 1.4fr" } }}>
              <ErgTextField label="Tên nhóm" onBlur={onSaveDraft} onChange={(event) => onType({ name: event.target.value })} value={group.name} />
              <ErgTextField label="Ghi chú" onBlur={onSaveDraft} onChange={(event) => onType({ note: event.target.value })} placeholder="Mục tiêu nhóm, lịch ôn tập..." value={group.note} />
            </Box>
            <GroupColorPicker onChange={(color) => onCommit((current) => ({ ...current, color }))} value={group.color} />
          </Box>
        ) : null}
      </ErgCard>

      <Box sx={{ alignItems: "start", display: "grid", gap: 2, gridTemplateColumns: { lg: "repeat(2, minmax(0, 1fr))", xs: "minmax(0, 1fr)" } }}>
        <ErgCard
          action={members.length ? <ErgButton onClick={() => setMembers((ids) => ids.filter((id) => !members.some((student) => student.id === id)))} size="small" variant="text">Bỏ tất cả</ErgButton> : null}
          flush
          hint={`${group.studentIds.length} em${elsewhere > 0 ? `, ${elsewhere} em ở lớp khác (chọn «Tất cả lớp» để xem)` : ""}`}
          title="Trong nhóm"
        >
          <Box sx={{ pb: 1.5, px: { md: 2.5, xs: 2 } }}><ErgSearchField onChange={(event) => setMemberSearch(event.target.value)} placeholder="Tìm trong nhóm" value={memberSearch} /></Box>
          <Box aria-label="Học sinh trong nhóm" component="ul" sx={listSx}>
            {shownMembers.map((student) => (
              <StudentRow key={student.id} student={student}>
                <ErgIconButton label={`Bỏ ${student.name} khỏi nhóm`} onClick={() => setMembers((ids) => ids.filter((id) => id !== student.id))} sx={{ color: "error.main" }}><RemoveCircleOutlineRoundedIcon /></ErgIconButton>
              </StudentRow>
            ))}
            {shownMembers.length ? null : <Empty text={members.length ? "Không có em nào khớp." : "Chưa có em nào. Thêm từ danh sách bên cạnh."} />}
          </Box>
        </ErgCard>

        <ErgCard
          action={candidates.length ? <ErgButton onClick={() => setMembers((ids) => [...new Set([...ids, ...candidates.map((student) => student.id)])])} size="small" variant="text">Thêm cả {candidates.length} em</ErgButton> : null}
          flush
          hint="Bấm dấu cộng để thêm vào nhóm"
          title="Thêm học sinh"
        >
          <Box sx={{ display: "flex", gap: 1, pb: 1.5, px: { md: 2.5, xs: 2 } }}>
            <ErgSelect fullWidth={false} onChange={(event) => onClassFilter(event.target.value)} options={classOptions} size="small" slotProps={{ htmlInput: { "aria-label": "Lớp" } }} sx={{ flexShrink: 0, width: 132 }} value={classFilter} />
            <ErgSearchField onChange={(event) => setSearch(event.target.value)} placeholder="Tìm học sinh" value={search} />
          </Box>
          <Box aria-label="Học sinh có thể thêm" component="ul" sx={listSx}>
            {candidates.map((student) => (
              <StudentRow key={student.id} student={student}>
                <ErgIconButton label={`Thêm ${student.name} vào nhóm`} onClick={() => setMembers((ids) => (ids.includes(student.id) ? ids : [...ids, student.id]))} sx={{ color: "primary.main" }}><AddCircleIcon /></ErgIconButton>
              </StudentRow>
            ))}
            {candidates.length ? null : <Empty text="Không còn em nào để thêm với bộ lọc này." />}
          </Box>
        </ErgCard>
      </Box>

      <ErgConfirmDialog
        confirmLabel="Xoá nhóm"
        description="Học sinh vẫn ở lớp của mình, bài đã giao cho nhóm vẫn giữ nguyên."
        destructive
        onCancel={() => setDeleting(false)}
        onConfirm={() => {
          setDeleting(false);
          onDelete();
        }}
        open={deleting}
        title={`Xoá nhóm «${group.name}»?`}
      />
    </Box>
  );
}

function matching(students: ClassroomStudent[], search: string) {
  const needle = foldSearchText(search);
  return needle ? students.filter((student) => foldSearchText(`${student.name} ${student.className}`).includes(needle)) : students;
}

function StudentRow({ children, student }: { children: ReactNode; student: ClassroomStudent }) {
  return (
    <Box component="li" sx={{ ...ergCardRowSx, py: 1 }}>
      <ErgPersonAvatar name={student.name} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap variant="subtitle2">{student.name}</Typography>
        <Typography color="text.secondary" component="p" noWrap variant="caption">{`Lớp ${student.className.replace(/^Lớp\s+/i, "")} · ${student.currentStage}`}</Typography>
      </Box>
      {children}
    </Box>
  );
}

function Empty({ text }: { text: string }) {
  return <Typography color="text.secondary" component="li" sx={{ borderTop: `1px solid ${t.color.divider}`, p: 3, textAlign: "center" }} variant="body2">{text}</Typography>;
}
