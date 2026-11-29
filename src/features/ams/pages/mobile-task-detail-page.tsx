import { useParams } from "@tanstack/react-router";

import { MobileTaskDetailView } from "@/features/ams/mobile/mobile-task-detail-view";

export function MobileTaskDetailPage() {
  const { taskId } = useParams({ strict: false }) as { taskId?: string };
  return <MobileTaskDetailView taskId={taskId ?? ""} />;
}
