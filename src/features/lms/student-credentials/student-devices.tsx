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

export type StudentDeviceTarget = { classId: string; portal: "lms" | "lcms"; studentId: string };

const STATUS_COPY: Record<StudentDeviceStatus, string> = {
  ACTIVE: "Đang dùng",
  IDLE: "Không hoạt động, tự nhả chỗ sau 2 giờ",
  PENDING: "Chờ duyệt (vượt giới hạn thiết bị)",
  APPROVED: "Đã duyệt, chờ học sinh đăng nhập",
};

const devicesKey = (classId: string, studentId: string) => ["lms", "student-devices", classId, studentId];

export function useStudentDevices({ classId, portal, studentId }: StudentDeviceTarget) {
  return useQuery({ queryKey: devicesKey(classId, studentId), queryFn: () => getStudentDevices({ classId, portal, studentId }), staleTime: 0 });
}

/** The student's signed-in devices: the class teacher frees a slot or lets a refused device in. */
export function StudentDevices({ classId, portal, studentId }: StudentDeviceTarget) {
  const queryClient = useQueryClient();
  const queryKey = devicesKey(classId, studentId);
  const devices = useStudentDevices({ classId, portal, studentId });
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
  if (!data) {
    if (!devices.isError) return <Typography color="text.secondary" role="status" variant="body2">Đang tải danh sách thiết bị…</Typography>;
    return (
      <Stack spacing={1} sx={{ alignItems: "flex-start" }}>
        <Typography color="error" role="alert" variant="body2">Chưa tải được danh sách thiết bị.</Typography>
        <ErgButton loading={devices.isFetching} onClick={() => void devices.refetch()} type="button" variant="outlined">Thử lại</ErgButton>
      </Stack>
    );
  }
  const busy = (device: StudentDevice) => (remove.isPending && remove.variables === device.deviceId) || (approve.isPending && approve.variables === device.deviceId);

  return (
    <Stack spacing={1}>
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
