import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";

import { ErgSelect } from "@/components/erg-mui/erg-form";
import type { StudentPreviewClassState } from "@/features/elearning/student-dashboard/hooks/use-student-preview-class";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export const STUDENT_PREVIEW_BANNER_TEXT = "Bạn đang xem với tư cách giáo viên. Bài làm không được tính điểm.";

type ClassPicker = Pick<StudentPreviewClassState, "classes" | "previewClass" | "selectClass">;

/** Full-bleed strip above the desktop shell; `inset` makes it a rounded card inside the phone scroll area. */
export function StudentPreviewBanner({ classPicker, inset = false, preview }: { classPicker?: ClassPicker; inset?: boolean; preview: boolean }) {
  if (!preview) return null;
  return (
    <Alert severity="info" sx={inset ? { borderRadius: `${t.radius.card}px`, mb: 2 } : { borderRadius: 0 }}>
      {STUDENT_PREVIEW_BANNER_TEXT}
      {classPicker?.classes.length ? (
        <Box sx={{ maxWidth: 320, mt: 1 }}>
          <ErgSelect
            label="Xem như học sinh của lớp"
            onChange={(event) => classPicker.selectClass(String(event.target.value))}
            options={[{ label: "Chưa chọn lớp", value: "" }, ...classPicker.classes.map((item) => ({ label: item.name || item.id, value: item.id }))]}
            size="small"
            value={classPicker.previewClass?.id ?? ""}
          />
        </Box>
      ) : null}
    </Alert>
  );
}
