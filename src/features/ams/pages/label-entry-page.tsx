import { useEffect } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";

import { ErgEmptyState } from "@/components/erg-mui";
import { useAmsLabelLookup } from "@/features/ams/api/ams-query";
import { AmsQueryState } from "@/features/ams/components/ams-ui";
import { parseLabelToken } from "@/features/ams/labels/label-token";
import { labelRoute } from "@/features/ams/mobile/label-route";
import { PublicLabelView } from "@/features/ams/mobile/public-label-view";
import { getCurrentAccount } from "@/platform/auth/api/auth-storage";

const NOT_OURS = <ErgEmptyState description="Đây không phải tem ERG, hoặc tem chưa được in từ hệ thống." title="Tem không có trong hệ thống" />;

function SignedInEntry({ token }: { token: string }) {
  const navigate = useNavigate();
  const query = useAmsLabelLookup(token);
  const to = query.data ? labelRoute(query.data, token) : null;
  useEffect(() => {
    if (to) void navigate({ href: to });
  }, [to, navigate]);
  return <AmsQueryState query={query}>{() => (to ? null : NOT_OURS)}</AmsQueryState>;
}

/** `/t/{token}`: a signed-in phone is sent to the machine or the booking form, anyone else gets the public view. */
export function LabelEntry({ token, signedIn }: { token: string; signedIn: boolean }) {
  if (!parseLabelToken(token)) return NOT_OURS;
  return signedIn ? <SignedInEntry token={token} /> : <PublicLabelView token={token} />;
}

export function LabelEntryPage() {
  const { token } = useParams({ strict: false }) as { token?: string };
  return <LabelEntry signedIn={Boolean(getCurrentAccount("lms"))} token={token ?? ""} />;
}
