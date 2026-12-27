import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";

import { ErgErrorState } from "@/components/erg-mui/erg-feedback";
import { ContentPendingSkeleton } from "@/routes/route-feedback";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

import { chatKeys, loadSupportMembers, setSupportMember } from "../api/chat-api";

const cardSx = { border: 1, borderColor: "divider", borderRadius: `${t.radius.card}px`, "& > * + *": { borderTop: 1, borderColor: "divider" } };

/** Admin: who appears as «IT hỗ trợ» in chat and hears of new bug reports. Roles are not touched. */
export function AdminSupportMembers() {
  const queryClient = useQueryClient();
  const members = useQuery({ queryKey: chatKeys.supportMembers, queryFn: ({ signal }) => loadSupportMembers("lcms", signal) });
  const change = useMutation({
    mutationFn: ({ userId, listed }: { userId: string; listed: boolean }) => setSupportMember("lcms", userId, listed),
    onSettled: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: chatKeys.supportMembers }),
      queryClient.invalidateQueries({ queryKey: chatKeys.supportStaff }),
    ]),
  });
  if (members.isLoading) return <ContentPendingSkeleton />;
  if (members.isError) return <ErgErrorState action={<Button onClick={() => void members.refetch()} variant="outlined">Thử lại</Button>} description="Chỉ Quản trị và Phòng đào tạo sửa được danh sách này. Nếu bạn có quyền, hãy kiểm tra mạng rồi thử lại." title="Không tải được danh sách IT hỗ trợ" />;
  const rows = members.data ?? [];
  const last = rows.filter((row) => row.listed).length === 1;
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: "minmax(0, 1fr)", maxWidth: 720 }}>
      <Typography color="text.secondary" variant="body2">
        Người đang bật hiện trong mục «IT hỗ trợ» của khung chat và nhận thông báo khi có báo lỗi. Tắt đi không đổi quyền tài khoản, tin nhắn cũ vẫn mở được.
      </Typography>
      <Box sx={cardSx}>
        {rows.map((row) => (
          <Box key={row.userId} sx={{ alignItems: "center", display: "flex", gap: 1.5, px: 2, py: 1.25 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap variant="subtitle2">{row.displayName}</Typography>
              <Typography color="text.secondary" component="p" variant="caption">
                {!row.listed ? "Không hiện trong IT hỗ trợ" : last ? "Đang hỗ trợ · cần giữ ít nhất một người" : "Đang hỗ trợ"}
              </Typography>
            </Box>
            <Switch
              checked={row.listed} disabled={change.isPending || (row.listed && last)}
              onChange={(event) => change.mutate({ userId: row.userId, listed: event.target.checked })}
              slotProps={{ input: { "aria-label": `Hiện trong IT hỗ trợ: ${row.displayName}` } }}
            />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
