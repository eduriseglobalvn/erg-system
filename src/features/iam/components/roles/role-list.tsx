import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { Meta, PickRow } from "@/features/iam/components/shared/access-parts";
import { formatCount, matchesText } from "@/features/iam/lib/access-text";
import type { RoleSummary } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

/** Left column of "Vai trò": built-in roles, then the ones made here. */
export function RoleList({ onSelect, roles, selectedId }: { onSelect: (roleId: string) => void; roles: RoleSummary[]; selectedId?: string }) {
  const [query, setQuery] = useState("");
  const found = roles.filter((role) => matchesText(role.label, query));
  const groups = [
    { items: found.filter((role) => role.kind !== "CUSTOM"), title: "Theo chức danh" },
    { items: found.filter((role) => role.kind === "CUSTOM"), title: "Tuỳ chỉnh" },
  ].filter((group) => group.items.length > 0);

  return (
    <Box component="nav" aria-label="Danh sách vai trò" sx={{ alignSelf: "start", bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, maxHeight: { md: "none", xs: 320 }, minWidth: 0, overflowY: { md: "visible", xs: "auto" }, p: 1.25 }}>
      <ErgSearchField onChange={(event) => setQuery(event.target.value)} placeholder="Tìm vai trò" slotProps={{ htmlInput: { "aria-label": "Tìm vai trò" } }} value={query} />
      {groups.map((group) => (
        <Box key={group.title}>
          <Typography component="h3" sx={{ color: "text.secondary", letterSpacing: "0.04em", pb: 0.75, pt: 1.75, px: 1.5, textTransform: "uppercase", ...t.type.microStrong }}>{group.title}</Typography>
          {group.items.map((role) => (
            <PickRow active={role.id === selectedId} hint={`${formatCount(role.holders)} người`} key={role.id} label={role.label} onClick={() => onSelect(role.id)} />
          ))}
        </Box>
      ))}
      {groups.length ? null : <Box sx={{ px: 1.5, py: 2 }}><Meta>Không có vai trò nào khớp.</Meta></Box>}
    </Box>
  );
}
