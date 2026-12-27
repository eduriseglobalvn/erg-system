import { useEffect, useMemo, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useQuery } from "@tanstack/react-query";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { ErgSelect } from "@/components/erg-mui/erg-form";
import { readPreviewClassId } from "@/features/elearning/student-dashboard/utils/student-preview-class";
import { loadLmsDashboardBootstrap } from "@/features/lms/infrastructure/lms-dashboard-api";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { queryKeys } from "@/lib/query-keys";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { startPreviewStudent } from "@/platform/auth/api/preview-student-session";
import { useAuthSession } from "@/platform/auth/hooks/use-auth-session";
import { teacherPath } from "@/platform/workspaces/workspace-paths";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type PreviewClassOption = { id: string; className: string; schoolId: string; schoolName: string };

/** Schools in scope, each with its classes, sorted by name (vi). */
export function groupPreviewClasses(classes: readonly PreviewClassOption[]) {
  const schools = new Map<string, { id: string; name: string; classes: PreviewClassOption[] }>();
  for (const item of classes) {
    const school = schools.get(item.schoolId) ?? { id: item.schoolId, name: item.schoolName || "Trường", classes: [] };
    school.classes.push(item);
    schools.set(item.schoolId, school);
  }
  const byName = (a: string, b: string) => a.localeCompare(b, "vi", { numeric: true });
  return [...schools.values()]
    .map((school) => ({ ...school, classes: school.classes.sort((a, b) => byName(a.className, b.className)) }))
    .sort((a, b) => byName(a.name, b.name));
}

/**
 * Staff opening the student portal: pick a school, then a class, and enter as that class's "Học sinh thử".
 * Same class list as the teacher shell's switcher (shared bootstrap cache).
 */
export function StudentPreviewPicker() {
  const { account, session } = useAuthSession("lms");
  // Super admins have no tenant in their session: fall back like the teacher shell does.
  const tenantId = session?.tenantId?.trim() || getDefaultTenantId();
  const bootstrap = useQuery({
    queryKey: queryKeys.lmsTeacherShell.bootstrap(tenantId, account?.id),
    queryFn: ({ signal }) => loadLmsDashboardBootstrap(signal),
    staleTime: QUERY_POLICIES.reference.staleTime,
    gcTime: QUERY_POLICIES.reference.gcTime,
  });
  const schools = useMemo(() => groupPreviewClasses(bootstrap.data?.classes ?? []), [bootstrap.data]);
  const requestedId = typeof window === "undefined" ? "" : readPreviewClassId(window.location.search);
  const requested = schools.flatMap((school) => school.classes).find((item) => item.id === requestedId);
  const [schoolId, setSchoolId] = useState("");
  const [classId, setClassId] = useState("");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const school = schools.find((item) => item.id === (schoolId || (schools.length === 1 ? schools[0].id : ""))) ?? null;
  const picked = school?.classes.find((item) => item.id === classId) ?? null;

  const enter = (target: PreviewClassOption) => {
    setStarting(true);
    setError("");
    startPreviewStudent(target.id, target.className).catch(() => {
      setStarting(false);
      setError("Không vào được tài khoản Học sinh thử của lớp này. Thử lại sau.");
    });
  };

  // "Xem như học sinh" from a class page carries ?previewClass=: go straight in.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!requested || autoStarted.current) return;
    autoStarted.current = true;
    enter(requested);
  }, [requested]);

  return (
    <Box sx={{ bgcolor: "background.default", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", minHeight: "100dvh", placeItems: "center", p: 2 }}>
      <Box sx={{ bgcolor: "background.paper", border: 1, borderColor: "divider", borderRadius: `${t.radius.shell}px`, maxWidth: 440, p: 3, width: "100%" }}>
        <Typography variant="h5" component="h1">Xem như học sinh</Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
          Chọn trường và lớp. Bạn sẽ vào cổng học sinh bằng tài khoản Học sinh thử của lớp: làm bài, ôn tập, xem rank như một học sinh thật.
          Học sinh thử không tính vào sĩ số, số đã nộp, rank hay thống kê.
        </Typography>
        {bootstrap.isPending ? (
          <ErgSkeleton height={120} sx={{ mt: 2 }} />
        ) : (
          <Stack spacing={2} sx={{ mt: 2.5 }}>
            <ErgSelect
              label="Trường"
              onChange={(event) => { setSchoolId(String(event.target.value)); setClassId(""); }}
              options={[{ label: "Chọn trường", value: "" }, ...schools.map((item) => ({ label: item.name, value: item.id }))]}
              value={school?.id ?? ""}
            />
            <ErgSelect
              disabled={!school}
              label="Lớp"
              onChange={(event) => setClassId(String(event.target.value))}
              options={[{ label: "Chọn lớp", value: "" }, ...(school?.classes ?? []).map((item) => ({ label: item.className || item.id, value: item.id }))]}
              value={picked?.id ?? ""}
            />
            {error ? <Typography variant="body2" sx={{ color: "error.main" }}>{error}</Typography> : null}
            {!schools.length ? <Typography variant="body2" sx={{ color: "text.secondary" }}>Bạn chưa phụ trách lớp nào.</Typography> : null}
            <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
              <Button variant="text" href={teacherPath("/")}>Về trang giáo viên</Button>
              <ErgButton disabled={!picked} loading={starting} onClick={() => picked && enter(picked)}>Vào như học sinh</ErgButton>
            </Stack>
          </Stack>
        )}
      </Box>
    </Box>
  );
}
