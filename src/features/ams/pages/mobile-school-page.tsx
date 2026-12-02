import { useParams } from "@tanstack/react-router";

import { MobileSchoolView } from "@/features/ams/mobile/mobile-school-view";

export function MobileSchoolPage() {
  const { schoolId } = useParams({ strict: false }) as { schoolId?: string };
  return <MobileSchoolView schoolId={schoolId ?? ""} />;
}
