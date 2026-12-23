import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ErgButton } from "@/components/erg-mui/erg-actions";
import { formatDateTimeVi } from "@/domain/formatters/format-date";
import { formatUserAgent } from "@/features/employee-management/lib/user-agent";
import { ProfileCard, SectionHeader } from "@/features/profile/components/profile-primitives";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { queryKeys } from "@/lib/query-keys";
import { listMyLoginSessions, logoutOtherDevices, revokeMyLoginSession, type LoginSessionLog } from "@/platform/auth/api/account-api";

type Device = { key: string; name: string; current: boolean; lastSeenAt?: string; sessionIds: string[] };

/** Live sessions grouped per device, this device first, then the most recently used. */
export function groupDevices(sessions: readonly LoginSessionLog[], now = Date.now()): Device[] {
  const devices = new Map<string, Device>();
  for (const session of sessions) {
    if (session.revoked || (session.expiresAt && Date.parse(session.expiresAt) <= now)) continue;
    const key = session.deviceId || session.sessionId;
    // The server names a browser by its raw User-Agent ("Win32 - Mozilla/5.0 ..."): show "Chrome · Windows" instead.
    const rawName = session.deviceName || session.deviceType || "Thiết bị không rõ tên";
    const device = devices.get(key) ?? { key, name: (rawName.includes("Mozilla/") && formatUserAgent(rawName)) || rawName, current: false, sessionIds: [] };
    device.current ||= session.current;
    device.sessionIds.push(session.sessionId);
    const seen = session.lastSeenAt ?? session.createdAt;
    if (seen && (!device.lastSeenAt || seen > device.lastSeenAt)) device.lastSeenAt = seen;
    devices.set(key, device);
  }
  return [...devices.values()].sort((a, b) => Number(b.current) - Number(a.current) || (b.lastSeenAt ?? "").localeCompare(a.lastSeenAt ?? ""));
}

/** Devices signed in to this account; each can be signed out, or every one but this. */
export function DeviceSessionsCard({ accountId }: { accountId: string | undefined }) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.account.loginSessions(getDefaultTenantId(), accountId);
  const sessions = useQuery({ queryKey, queryFn: ({ signal }) => listMyLoginSessions(signal) });
  const refresh = () => queryClient.invalidateQueries({ queryKey });
  const signOut = useMutation({
    mutationFn: (device: Device) => Promise.all(device.sessionIds.map((id) => revokeMyLoginSession(id))),
    onSuccess: () => {
      toast.success("Đã đăng xuất thiết bị.");
      void refresh();
    },
    onError: () => toast.error("Chưa đăng xuất được thiết bị. Vui lòng thử lại."),
  });
  const signOutOthers = useMutation({
    mutationFn: logoutOtherDevices,
    onSuccess: () => {
      toast.success("Đã đăng xuất mọi thiết bị khác.");
      void refresh();
    },
    onError: () => toast.error("Chưa đăng xuất được các thiết bị khác. Vui lòng thử lại."),
  });
  const devices = groupDevices(sessions.data ?? []);
  const hasOthers = devices.some((device) => !device.current);

  return (
    <ProfileCard aria-labelledby="profile-section-devices" component="section">
      <SectionHeader description="Đăng nhập trên thiết bị mới không làm đăng xuất các thiết bị còn lại." id="profile-section-devices" title="Thiết bị đang đăng nhập" />
      <Box sx={{ display: "grid", gap: 1, px: { xs: 2.5, md: 3 }, py: 2 }}>
        {sessions.isLoading ? (
          <Typography color="text.secondary" variant="body2">Đang tải...</Typography>
        ) : devices.length === 0 ? (
          <Typography color="text.secondary" variant="body2">Không có thiết bị nào đang đăng nhập.</Typography>
        ) : (
          devices.map((device) => (
            <Box key={device.key} sx={{ alignItems: "center", border: 1, borderColor: "divider", borderRadius: 1.25, display: "flex", gap: 1, justifyContent: "space-between", p: 1.5 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap variant="body2">{device.name}</Typography>
                <Typography color="text.secondary" variant="caption">
                  {device.current ? "Thiết bị này" : `Hoạt động lần cuối ${formatDateTimeVi(device.lastSeenAt) || "không rõ"}`}
                </Typography>
              </Box>
              {device.current ? null : (
                <ErgButton
                  color="error"
                  loading={signOut.isPending && signOut.variables?.key === device.key}
                  onClick={() => signOut.mutate(device)}
                  size="small"
                  type="button"
                  variant="text"
                >
                  Đăng xuất thiết bị này
                </ErgButton>
              )}
            </Box>
          ))
        )}
        {hasOthers ? (
          <ErgButton color="error" loading={signOutOthers.isPending} onClick={() => signOutOthers.mutate()} sx={{ justifySelf: "start", mt: 1 }} type="button" variant="outlined">
            Đăng xuất tất cả thiết bị khác
          </ErgButton>
        ) : null}
      </Box>
    </ProfileCard>
  );
}
