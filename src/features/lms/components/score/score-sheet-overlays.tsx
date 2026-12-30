import Add from "@mui/icons-material/Add";
import Lock from "@mui/icons-material/Lock";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import type { CSSProperties } from "react";

import { ErgButton, ErgDialog, ErgTextField } from "@/components/erg-mui";
import { StudentProfileDetailDrawer } from "@/features/lms/classroom/components/student-profile-detail-drawer";
import {
  getClassificationChipSx,
} from "./score-sheet-model";
import type { PendingClassification, ScoreSheetController } from "./use-score-sheet-controller";

/** The server refuses a longer comment. */
const MAX_CLASSIFICATION_COMMENT = 500;

export function ScoreSheetOverlays({ controller }: { controller: ScoreSheetController }) {
  const selectedStudent = controller.selectedStudent;
  return (
    <>
      {controller.contextMenu && (
        <div
          style={{
            position: "fixed",
            top: controller.contextMenu.y,
            left: controller.contextMenu.x,
            zIndex: 100,
            backgroundColor: "white",
            border: "1px solid #e5e7eb",
            borderRadius: 8,
            boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            minWidth: 180,
            overflow: "hidden",
          }}
        >
          <div style={{ padding: "8px 12px", borderBottom: "1px solid #e5e7eb" }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{controller.contextMenu.student.name}</div>
          </div>
          <button
            onClick={() => {
              controller.setNotice("Đã mở thêm HS chuyển lớp");
              controller.setContextMenu(null);
            }}
            style={menuItemStyle}
          >
            <Add style={{ fontSize: 18 }} />
            Thêm HS chuyển lớp
          </button>
          <button
            onClick={() => {
              if (controller.contextMenu) controller.disableStudent(controller.contextMenu.student);
              controller.setContextMenu(null);
            }}
            style={{ ...menuItemStyle, color: "#dc2626" }}
          >
            <Lock style={{ fontSize: 18 }} />
            Nghỉ học / khóa
          </button>
        </div>
      )}
      {controller.contextMenu && (
        <div style={{ position: "fixed", inset: 0, zIndex: 99 }} onClick={() => controller.setContextMenu(null)} />
      )}

      {selectedStudent && (
        <StudentProfileDetailDrawer
          onClose={() => controller.setSelectedStudentId(null)}
          onStatusChange={(state) => {
            if (state === "disabled") controller.disableStudent(selectedStudent);
            else controller.enableStudent(selectedStudent);
          }}
          statusLabel="Trạng thái"
          statusOptions={[
            { label: "Đang học", value: "active" },
            { label: "Nghỉ học", value: "disabled" },
          ]}
          statusValue={controller.getStudentState(selectedStudent)}
          student={selectedStudent}
        />
      )}

      {controller.pendingClassification && (
        <ClassificationChangeDialog
          comment={controller.classificationComment}
          pending={controller.pendingClassification}
          onCancel={() => {
            controller.setPendingClassification(null);
            controller.setClassificationComment("");
          }}
          onCommentChange={controller.setClassificationComment}
          onSave={controller.saveClassificationChange}
          saving={controller.notePending}
        />
      )}
    </>
  );
}

const menuItemStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  width: "100%",
  padding: "8px 12px",
  border: "none",
  background: "none",
  fontSize: 13,
  fontWeight: 500,
  cursor: "pointer",
  textAlign: "left",
};

function ClassificationChangeDialog({
  comment,
  pending,
  saving,
  onCancel,
  onCommentChange,
  onSave,
}: {
  comment: string;
  pending: Exclude<PendingClassification, null>;
  saving: boolean;
  onCancel: () => void;
  onCommentChange: (value: string) => void;
  onSave: () => void;
}) {
  const changed = pending.from !== pending.to;
  return (
    <ErgDialog
      actions={
        <>
          <ErgButton disabled={saving} onClick={onCancel} variant="outlined">Hủy</ErgButton>
          <ErgButton disabled={!comment.trim()} loading={saving} onClick={onSave}>Lưu thay đổi</ErgButton>
        </>
      }
      maxWidth="xs"
      onClose={saving ? undefined : onCancel}
      open
      title={changed ? "Đổi xếp loại học sinh" : "Nhận xét xếp loại"}
    >
      <Typography color="text.secondary" variant="body2">{pending.student.name}</Typography>
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", my: 2 }}>
        <Chip label={pending.from} sx={getClassificationChipSx(pending.from)} />
        {changed ? (
          <>
            <Typography color="text.secondary">→</Typography>
            <Chip label={pending.to} sx={getClassificationChipSx(pending.to)} />
          </>
        ) : null}
      </Stack>
      <ErgTextField
        autoFocus
        label="Nhận xét (bắt buộc)"
        minRows={3}
        multiline
        onChange={(event) => onCommentChange(event.target.value)}
        placeholder="Nhập lý do đổi xếp loại..."
        slotProps={{ htmlInput: { maxLength: MAX_CLASSIFICATION_COMMENT } }}
        value={comment}
      />
    </ErgDialog>
  );
}
