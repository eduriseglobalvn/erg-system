import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import { AccessPanel, Meta, NoteBox } from "@/features/iam/components/shared/access-parts";
import { useAccessScreens, useRoles } from "@/features/iam/hooks/use-iam-queries";
import { formatCount, uniqueText } from "@/features/iam/lib/access-text";
import type { ActionRef } from "@/features/iam/types/iam-types";
import type { CatalogIndex } from "@/features/iam/lib/role-draft";

/** Money of a role: which switches are on, on which screens the figures show, and who else sees them. Hidden when no money switch is on. */
export function RoleMoneyCard({ enabled, index, roleLabel }: { enabled: ReadonlySet<ActionRef>; index: CatalogIndex; roleLabel: string }) {
  const screens = useAccessScreens().data ?? [];
  const roles = useRoles().data ?? [];
  const on = [...index.money].filter((ref) => enabled.has(ref));
  if (!on.length) return null;
  const places = screens.flatMap((screen) => screen.widgets.filter((widget) => widget.dataClass === "MONEY").map((widget) => ({ ...widget, screen: screen.label })));
  const mine = places.filter((place) => place.roles.includes(roleLabel));
  const viewers = uniqueText(places.flatMap((place) => place.roles));
  return (
    <>
      <AccessPanel note={`${on.length} trên ${index.money.size} việc`} title="Việc về tiền đang bật">
        {on.map((ref) => <Typography key={ref} sx={{ borderBottom: 1, borderColor: "divider", py: 0.625 }} variant="body2">{index.labelOf(ref)}</Typography>)}
        {mine.length ? (
          <Box sx={{ mt: 1.25 }}>
            <Meta>Số tiền hiện ở {mine.length} chỗ</Meta>
            {mine.map((place) => <Typography key={`${place.screen}-${place.code}`} sx={{ py: 0.375 }} variant="body2">{place.screen}: {place.label}</Typography>)}
          </Box>
        ) : null}
        <Box sx={{ mt: 1.25 }}><NoteBox>Tắt các việc này thì máy chủ không trả số tiền nữa: những chỗ đó để trống với vai trò {roleLabel}.</NoteBox></Box>
      </AccessPanel>
      {viewers.length ? (
        <AccessPanel title="Ai đang xem được số tiền">
          {viewers.map((label) => {
            const holders = roles.find((role) => role.label === label)?.holders;
            return (
              <Box key={label} sx={{ display: "flex", gap: 1, justifyContent: "space-between", py: 0.5 }}>
                <Typography variant="body2">{label}</Typography>
                {holders === undefined ? null : <Meta>{formatCount(holders)} người</Meta>}
              </Box>
            );
          })}
        </AccessPanel>
      ) : null}
    </>
  );
}
