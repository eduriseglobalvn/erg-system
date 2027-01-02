import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { toast } from "sonner";

import type { LmsStudentGroup, LmsStudentGroupInput } from "@/features/lms/api/lms-assignment-command-api";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

export type StudentGroup = {
  id: string;
  name: string;
  note: string;
  color: string;
  studentIds: string[];
  serverBacked?: boolean;
};

// Persisted group colors (sent to the API as data), not styling tokens.
export const groupColorOptions = [
  { label: "Xanh dương", value: "var(--erg-blue)" },
  { label: "Xanh biển", value: "#0ea5e9" },
  { label: "Chàm", value: "var(--erg-blue)" },
  { label: "Xanh lá", value: "#10b981" },
  { label: "Ngọc", value: "#14b8a6" },
  { label: "Lục", value: "#22c55e" },
  { label: "Cam", value: "#f97316" },
  { label: "Đỏ cam", value: "#ef4444" },
  { label: "Đỏ hồng", value: "#f43f5e" },
  { label: "Tím", value: "#8b5cf6" },
  { label: "Tím đậm", value: "#7c3aed" },
  { label: "Hồng", value: "#ec4899" },
  { label: "Hồng sen", value: "#d946ef" },
  { label: "Vàng", value: "#eab308" },
  { label: "Hổ phách", value: "#f59e0b" },
  { label: "Nâu", value: "#a16207" },
  { label: "Xám xanh", value: "#64748b" },
  { label: "Than", value: "#334155" },
];

/** Turns a GraphQL scope error into Vietnamese copy; returns null when there is no error. */
export function resolveStudentGroupsError(error: unknown): string | null {
  if (!error) return null;
  const message = error instanceof Error ? error.message : String(error);
  if (/class scope is not allowed/i.test(message)) {
    return "Bạn chưa được phân quyền quản lý nhóm học sinh cho lớp này. Hãy chọn lớp bạn phụ trách hoặc liên hệ quản trị viên.";
  }
  return "Không tải được dữ liệu nhóm học sinh. Vui lòng thử lại sau.";
}

export function GroupColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <Box sx={{ border: 1, borderColor: "divider", borderRadius: `${ergEnterpriseTokens.radius.control}px`, bgcolor: "background.default", px: 1.5, py: 1.25 }}>
      <Stack direction="row" spacing={1.5} sx={{ mb: 1, alignItems: "center", justifyContent: "space-between" }}>
        <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: "fontWeightMedium" }}>Màu nhóm</Typography>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
          <Box component="span" sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: value }} />
          <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: "fontWeightMedium" }}>Hiển thị ở danh sách nhóm</Typography>
        </Stack>
      </Stack>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {groupColorOptions.map((option) => {
          const selected = option.value === value;
          return (
            <ButtonBase
              key={option.label}
              aria-label={`Chọn màu ${option.label}`}
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              sx={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                border: 1,
                borderColor: selected ? "text.primary" : "divider",
                bgcolor: "background.paper",
                boxShadow: selected ? 1 : 0,
                transition: "border-color 0.15s ease",
                "&:hover": selected ? undefined : { borderColor: "text.secondary" },
              }}
            >
              <Box component="span" sx={{ width: 20, height: 20, borderRadius: "50%", bgcolor: option.value }} />
            </ButtonBase>
          );
        })}
      </Box>
    </Box>
  );
}

export function toStudentGroupPayload(group: StudentGroup, selectedClassId?: string): LmsStudentGroupInput {
  return {
    classId: selectedClassId ?? null,
    color: group.color,
    name: group.name,
    note: group.note,
    studentIds: group.studentIds,
  };
}

export function toUiStudentGroup(group: LmsStudentGroup, existing: StudentGroup | undefined, index: number): StudentGroup {
  return {
    color: group.color ?? existing?.color ?? groupColorOptions[index % groupColorOptions.length].value,
    id: group.id,
    name: group.name,
    note: group.note ?? existing?.note ?? "",
    serverBacked: true,
    studentIds: group.studentIds,
  };
}

export function notifyStudentGroupSyncError(error: unknown) {
  const message = error instanceof Error ? error.message : "Không thể đồng bộ nhóm học sinh với máy chủ.";
  toast.error(message);
}
