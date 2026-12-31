import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgEmptyState } from "@/components/erg-mui/erg-feedback";
import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { useAccessConsole } from "@/features/iam/components/access-console-context";
import { ScreenDetail } from "@/features/iam/components/screens/screen-detail";
import { AccessFrame } from "@/features/iam/components/shared/access-frame";
import { Meta, PickRow, QueryState } from "@/features/iam/components/shared/access-parts";
import { useAccessCatalog, useAccessScreens, useRoles } from "@/features/iam/hooks/use-iam-queries";
import { matchesText, uniqueText } from "@/features/iam/lib/access-text";
import { indexCatalog } from "@/features/iam/lib/role-draft";
import { buildScreensCsv } from "@/features/iam/lib/screens-csv";
import type { AccessScreen } from "@/features/iam/types/iam-types";
import { todayInput } from "@/domain/formatters/format-date";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

function downloadCsv(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `quyen-man-hinh-${todayInput()}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

/** "Màn hình": every screen of every portal, who opens it and who may press what. */
export function ScreensTab() {
  const { go, search } = useAccessConsole();
  const screens = useAccessScreens();
  const roles = useRoles().data;
  const index = indexCatalog(useAccessCatalog().data);
  const all = screens.data ?? [];
  const picked = all.find((screen) => screen.code === search.id) ?? all[0];

  return (
    <AccessFrame actions={all.length ? <ErgButton onClick={() => downloadCsv(buildScreensCsv(all, index))} variant="outlined">Xuất bảng quyền màn hình</ErgButton> : undefined}>
      {!screens.data ? <QueryState query={screens} title="Không tải được danh sách màn hình" /> : !picked ? <ErgEmptyState title="Chưa có màn hình nào" /> : (
        <Box sx={{ alignItems: "start", display: "grid", gap: 2.5, gridTemplateColumns: { md: "300px minmax(0, 1fr)", xs: "minmax(0, 1fr)" } }}>
          <ScreenList onPick={(id) => go({ id, tab: "screens" })} pickedCode={picked.code} screens={all} />
          <ScreenDetail index={index} roles={roles} screen={picked} />
        </Box>
      )}
    </AccessFrame>
  );
}

function ScreenList({ onPick, pickedCode, screens }: { onPick: (code: string) => void; pickedCode: string; screens: AccessScreen[] }) {
  const [query, setQuery] = useState("");
  const pickedPortal = screens.find((screen) => screen.code === pickedCode)?.portalLabel;
  // Only the portal being looked at is unfolded, until others are opened by hand.
  const [opened, setOpened] = useState<string[]>([]);
  const found = screens.filter((screen) => matchesText(`${screen.label} ${screen.group}`, query));
  return (
    <Box aria-label="Danh sách màn hình" component="nav" sx={{ bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, maxHeight: { md: "none", xs: 320 }, minWidth: 0, overflowY: { md: "visible", xs: "auto" }, p: 1.25 }}>
      <ErgSearchField onChange={(event) => setQuery(event.target.value)} placeholder="Tìm màn hình" slotProps={{ htmlInput: { "aria-label": "Tìm màn hình" } }} value={query} />
      {uniqueText(found.map((screen) => screen.portalLabel)).map((portal) => {
        const items = found.filter((screen) => screen.portalLabel === portal);
        const folded = !query && portal !== pickedPortal && !opened.includes(portal);
        return (
          <Box key={portal} sx={{ mt: 1 }}>
            {portal === pickedPortal || query ? (
              <Typography component="h3" sx={{ color: "text.secondary", px: 1.5, py: 0.75, textTransform: "uppercase", ...t.type.microStrong }}>{portal} · {items.length}</Typography>
            ) : (
              <PickRow active={false} hint={folded ? "Mở" : "Thu gọn"} label={`${portal} · ${items.length}`} onClick={() => setOpened(folded ? [...opened, portal] : opened.filter((name) => name !== portal))} />
            )}
            {folded ? null : uniqueText(items.map((screen) => screen.group)).map((group) => (
              <Box key={group}>
                <Typography component="h4" sx={{ color: "text.secondary", pb: 0.25, pt: 1, px: 1.5, ...t.type.label }}>{group}</Typography>
                {items.filter((screen) => screen.group === group).map((screen) => (
                  <PickRow active={screen.code === pickedCode} hint={`${screen.roles.length} vai trò`} key={screen.code} label={screen.label} onClick={() => onPick(screen.code)} />
                ))}
              </Box>
            ))}
          </Box>
        );
      })}
      {found.length ? null : <Box sx={{ px: 1.5, py: 2 }}><Meta>Không có màn hình nào khớp.</Meta></Box>}
    </Box>
  );
}
