import Box from "@mui/material/Box";
import type { ReactNode } from "react";

import { AccessFrame } from "@/features/iam/components/shared/access-frame";

/** Role list | the role | side cards. The side cards drop under the role, then under the list, as the screen narrows. */
export function RolesLayout({ actions, children, list, side }: { actions?: ReactNode; children: ReactNode; list: ReactNode; side?: ReactNode }) {
  return (
    <AccessFrame actions={actions}>
      <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: { md: "260px minmax(0, 1fr)", xs: "minmax(0, 1fr)" } }}>
        {list}
        <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: { xl: side ? "minmax(0, 1fr) 300px" : "minmax(0, 1fr)", xs: "minmax(0, 1fr)" }, minWidth: 0 }}>
          <Box sx={{ minWidth: 0 }}>{children}</Box>
          {side ? <Box sx={{ display: "grid", gap: 1.75, order: { xs: -1, xl: 0 } }}>{side}</Box> : null}
        </Box>
      </Box>
    </AccessFrame>
  );
}
