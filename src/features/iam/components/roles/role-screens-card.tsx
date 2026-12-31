import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { AccessPanel, Meta } from "@/features/iam/components/shared/access-parts";
import { useAccessScreens } from "@/features/iam/hooks/use-iam-queries";
import { uniqueText } from "@/features/iam/lib/access-text";

const SHORT_LIST = 12;

/** "Mở được N màn hình": screens the saved role opens, by portal. `/screens` names roles by label, so the label is the key. */
export function RoleScreensCard({ roleLabel }: { roleLabel: string }) {
  const [all, setAll] = useState(false);
  const screens = (useAccessScreens().data ?? []).filter((screen) => screen.roles.includes(roleLabel));
  if (!screens.length) return null;
  const shown = all ? screens : screens.slice(0, SHORT_LIST);
  return (
    <AccessPanel title={`Mở được ${screens.length} màn hình`}>
      {uniqueText(shown.map((screen) => screen.portalLabel)).map((portal) => (
        <Box key={portal} sx={{ mt: 0.75 }}>
          <Meta>{portal}</Meta>
          {shown.filter((screen) => screen.portalLabel === portal).map((screen) => <Typography key={screen.code} sx={{ py: 0.5 }} variant="body2">{screen.label}</Typography>)}
        </Box>
      ))}
      {screens.length > SHORT_LIST ? (
        <ErgButton onClick={() => setAll(!all)} size="small" sx={{ mt: 0.75 }} variant="text">{all ? "Thu gọn" : `và ${screens.length - SHORT_LIST} màn hình khác`}</ErgButton>
      ) : null}
    </AccessPanel>
  );
}
