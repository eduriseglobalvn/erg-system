import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { AccessPanel, Meta, NoteBox } from "@/features/iam/components/shared/access-parts";
import { useAccessScreens } from "@/features/iam/hooks/use-iam-queries";
import { uniqueText } from "@/features/iam/lib/access-text";
import { indexCatalog } from "@/features/iam/lib/role-draft";
import { permissionsOf, screenReach, type ShortScreens } from "@/features/iam/lib/screen-reach";
import type { AccessCatalog, AccessScreen, ActionRef } from "@/features/iam/types/iam-types";

const SHORT_LIST = 12;
const SHORT_NAMES = 4;

/** "Mở được N màn hình": screens the saved role opens, by portal. `/screens` names roles by label, so the label is the key. */
export function RoleScreensCard({ roleLabel }: { roleLabel: string }) {
  const screens = (useAccessScreens().data ?? []).filter((screen) => screen.roles.includes(roleLabel));
  return screens.length ? <ScreensPanel screens={screens} /> : null;
}

/** The same for switches that are not saved yet, plus the screens that lack one more switch. */
export function DraftScreensCard({ catalog, enabled }: { catalog: AccessCatalog; enabled: ReadonlySet<ActionRef> }) {
  const all = useAccessScreens().data;
  if (!all || !enabled.size) return null;
  const { open, short } = screenReach(all, permissionsOf(catalog, enabled), indexCatalog(catalog));
  return <ScreensPanel screens={open} short={short} />;
}

function ScreensPanel({ screens, short = [] }: { screens: AccessScreen[]; short?: ShortScreens[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? screens : screens.slice(0, SHORT_LIST);
  return (
    <AccessPanel title={screens.length ? `Mở được ${screens.length} màn hình` : "Chưa mở được màn hình nào"}>
      {uniqueText(shown.map((screen) => screen.portalLabel)).map((portal) => (
        <Box key={portal} sx={{ mt: 0.75 }}>
          <Meta>{portal}</Meta>
          {shown.filter((screen) => screen.portalLabel === portal).map((screen) => <Typography key={screen.code} sx={{ py: 0.5 }} variant="body2">{screen.label}</Typography>)}
        </Box>
      ))}
      {screens.length > SHORT_LIST ? (
        <ErgButton onClick={() => setAll(!all)} size="small" sx={{ mt: 0.75 }} variant="text">{all ? "Thu gọn" : `và ${screens.length - SHORT_LIST} màn hình khác`}</ErgButton>
      ) : null}
      {short.map(({ need, screens: waiting }) => (
        <Box key={need} sx={{ mt: 1 }}>
          <NoteBox>Cần thêm: {need} để mở {namesOf(waiting)}.</NoteBox>
        </Box>
      ))}
    </AccessPanel>
  );
}

function namesOf(screens: AccessScreen[]) {
  const names = screens.slice(0, SHORT_NAMES).map((screen) => `«${screen.label}»`).join(", ");
  return screens.length > SHORT_NAMES ? `${names} và ${screens.length - SHORT_NAMES} màn hình khác` : names;
}
