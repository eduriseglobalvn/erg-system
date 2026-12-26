import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import { useNavigate, useSearch } from "@tanstack/react-router";

import { ErgButton, ErgErrorState, ErgPageHeader } from "@/components/erg-mui";
import { ContentPendingSkeleton } from "@/routes/route-feedback";

import { useCampaign } from "../api/campaign-query";
import { fromCampaign } from "../model/campaign-form-schema";
import { greetingDraft } from "../model/campaign-greetings";
import { type ComposePortalKind, notificationsHomePath, notificationsInboxPath } from "../model/campaign-paths";
import { CampaignComposeForm } from "./campaign-compose-form";

type Props = { campaignId?: string; portalKind: ComposePortalKind };

const EDITABLE = new Set(["DRAFT", "SCHEDULED"]);

/** Page body for .../notifications/compose[/$campaignId]: new message, or a saved draft / scheduled one. */
export function CampaignComposeScreen({ campaignId, portalKind }: Props) {
  const navigate = useNavigate();
  const campaign = useCampaign(campaignId);
  const { greeting } = useSearch({ strict: false }) as { greeting?: unknown };
  const back = (
    <ErgButton onClick={() => void navigate({ href: notificationsHomePath(portalKind) })} variant="text">Về Hộp thư</ErgButton>
  );

  let body;
  if (!campaignId) body = <CampaignComposeForm initial={greetingDraft(greeting, portalKind, new Date())} key={String(greeting)} portalKind={portalKind} />;
  else if (campaign.error) body = <ErgErrorState action={back} description={campaign.error instanceof Error ? campaign.error.message : ""} title="Không tải được thông báo" />;
  else if (!campaign.data) body = <ContentPendingSkeleton />;
  else if (!EDITABLE.has(campaign.data.status ?? "")) {
    body = (
      <Alert action={back} role="status" severity="info">
        Thông báo này đã gửi hoặc đã huỷ nên không sửa được.
      </Alert>
    );
  } else body = <CampaignComposeForm campaignId={campaignId} initial={fromCampaign(campaign.data)} key={campaignId} portalKind={portalKind} />;

  return (
    // Teacher: the shared Teacher page edge (TeacherPageFrame), not a centred column.
    <Box sx={portalKind === "teacher"
      ? { boxSizing: "border-box", maxWidth: 824, pb: 3, pt: { md: 3, xs: 2 }, px: { md: 4, xs: 2 }, width: "100%" }
      : { maxWidth: 760, mx: "auto", px: { xs: 2, sm: 3 }, py: 3, width: "100%" }}>
      <Link component="button" onClick={() => void navigate({ href: notificationsInboxPath(portalKind) })} sx={{ mb: 1, typography: "body2" }} type="button" underline="none">← Hộp thư</Link>
      <ErgPageHeader title={campaignId ? "Sửa thông báo" : "Soạn thông báo"} />
      {body}
    </Box>
  );
}
