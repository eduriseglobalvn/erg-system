import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import {
  approveStudentDevice,
  getStudentDevices,
  removeStudentDevice,
  type StudentDevice,
  type StudentDeviceStatus,
} from "@/features/lms/api/lms-student-credential-api";

type Props = { classId: string; portal: "lms" | "lcms"; studentId: string };

const STATUS_COPY: Record<StudentDeviceStatus, string> = {
  ACTIVE: "Đang dùng",
  IDLE: "Không hoạt động, tự nhả chỗ sau 2 giờ",
  PENDING: "Chờ duyệt (vượt giới hạn thiết bị)",
  APPROVED: "Đã duyệt, chờ học sinh đăng nhập",
};

/** The student's signed-in devices: the class teacher frees a slot or lets a refused device in. */
export function StudentDevices({ classId, portal, studentId }: Props) {
  const queryClient = useQueryClient();
  const queryKey = ["lms", "student-devices", classId, studentId];
  const devices = useQuery({ queryKey, queryFn: () => getStudentDevices({ classId, portal, studentId }), staleTime: 0 });
  const onSuccess = (message: string) => (result: Awaited<ReturnType<typeof getStudentDevices>>) => {
    queryClient.setQueryData(queryKey, result);
    toast.success(message);
  };
  const remove = useMutation({
    mutationFn: (deviceId: string) => removeStudentDevice({ classId, portal, studentId, deviceId }),
    onSuccess: onSuccess("Đã đăng xuất thiết bị và nhả chỗ cho học sinh."),
    onError: () => toast.error("Chưa gỡ được thiết bị. Thầy cô thử lại sau ít phút."),
  });
  const approve = useMutation({
    mutationFn: (deviceId: string) => approveStudentDevice({ classId, portal, studentId, deviceId }),
    onSuccess: onSuccess("Đã duyệt. Học sinh đăng nhập lại trên thiết bị này được một lần."),
    onError: () => toast.error("Chưa duyệt được thiết bị. Thầy cô thử lại sau ít phút."),
  });
  const data = devices.data;
  if (!data) return null;
  const busy = (device: StudentDevice) => (remove.isPending && remove.variables === device.deviceId) || (approve.isPending && approve.variables === device.deviceId);

  return (
    <Stack spacing={1} sx={{ mt: 1.5 }}>
      <Typography variant="subtitle2">
        Thiết bị đăng nhập ({data.devices.filter((device) => device.status === "ACTIVE" || device.status === "IDLE").length}/{data.limit})
      </Typography>
      {data.devices.length === 0 ? (
        <Typography color="text.secondary" variant="body2">Chưa đăng nhập trên thiết bị nào.</Typography>
      ) : (
        data.devices.map((device) => (
          <Box key={device.deviceId} sx={{ alignItems: "center", border: 1, borderColor: "divider", borderRadius: 1.25, display: "flex", gap: 1, justifyContent: "space-between", p: 1.25 }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap variant="body2">{device.deviceName || "Thiết bị không rõ tên"}</Typography>
              <Typography color={device.status === "PENDING" ? "warning.main" : "text.secondary"} variant="caption">
                {STATUS_COPY[device.status] ?? device.status}
                {device.lastActiveAt ? ` · ${formatDateTimeVi(device.lastActiveAt)}` : ""}
              </Typography>
            </Box>
            {device.status === "PENDING" ? (
              <ErgButton loading={busy(device)} onClick={() => approve.mutate(device.deviceId)} size="small" type="button" variant="outlined">
                Duyệt
              </ErgButton>
            ) : (
              <ErgButton color="error" loading={busy(device)} onClick={() => remove.mutate(device.deviceId)} size="small" type="button" variant="text">
                Gỡ
              </ErgButton>
            )}
          </Box>
        ))
      )}
    </Stack>
  );
}
