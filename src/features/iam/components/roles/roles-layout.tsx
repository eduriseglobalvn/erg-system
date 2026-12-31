import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import { AccessFrame } from "@/features/iam/components/shared/access-frame";

const EDITOR_WIDE = "@media (min-width: 1360px)";

/**
 * Role list | the role | side cards. `notice` (unsaved changes) must stay in sight while switching: it keeps the side
 * column on any desktop, sticks there, and moves above the role on narrower screens. Plain side cards go under the role.
 */
export function RolesLayout({ actions, children, list, notice, side }: { actions?: ReactNode; children: ReactNode; list: ReactNode; notice?: ReactNode; side?: ReactNode }) {
  const wide = { gridTemplateColumns: "minmax(0, 1fr) 280px" };
  const column = { alignSelf: "start", display: "grid", gap: 1.75, maxHeight: "calc(100vh - 32px)", overflowY: "auto", position: "sticky", top: 16 };
  return (
    <AccessFrame actions={actions}>
      <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: { md: notice ? "220px minmax(0, 1fr)" : "260px minmax(0, 1fr)", xs: "minmax(0, 1fr)" } }}>
        {list}
        <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: "minmax(0, 1fr)", minWidth: 0, ...(notice ? { [EDITOR_WIDE]: wide } : side ? { "@media (min-width: 1536px)": wide } : {}) }}>
          <Box sx={{ minWidth: 0 }}>{children}</Box>
          {notice ? (
            <Box sx={{ display: "contents", [EDITOR_WIDE]: column }}>
              <Box sx={{ order: -1, [EDITOR_WIDE]: { order: 0 } }}>{notice}</Box>
              {side ? <Box sx={{ display: "grid", gap: 1.75 }}>{side}</Box> : null}
            </Box>
          ) : side ? <Box sx={{ display: "grid", gap: 1.75 }}>{side}</Box> : null}
        </Box>
      </Box>
    </AccessFrame>
  );
}
