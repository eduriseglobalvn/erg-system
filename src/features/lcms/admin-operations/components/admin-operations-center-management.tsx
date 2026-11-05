import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Search from "@mui/icons-material/Search";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import { alpha } from "@mui/material/styles";
import { listEducationUnits, updateEducationUnit, type LmsEducationUnitDTO } from "@/features/lms/infrastructure/lms-dashboard-api";
import type { ClassroomSchool, ClassroomSnapshot } from "@/domain/school/classroom-types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { ManagementScope } from "@/types/scope-types";
import { queryKeys } from "@/lib/query-keys";
import { QUERY_POLICIES } from "@/lib/query-policy";
import { getDefaultTenantId } from "@/lib/graphql-client";
import { getCurrentAccountId } from "@/platform/auth/api/auth-storage";
import { AppSelect } from "@/components/erg-mui/app-select";
import { LcmsListSkeleton, LcmsMiniStat, LcmsPanel, LcmsPanelHeader, LcmsStatusChip } from "@/features/lcms/components/admin-ui";
import { EducationUnitEditor } from "./admin-operations-education-editor";
import { OperationalErrorState } from "./admin-operations-support";
import { UnitAvatar, UnitTypeBadge, sortEducationUnits } from "./admin-operations-insight";

const APP_BG = "#f7f9fc";
const SIDEBAR_BG = "#f4f7fb";
const PANEL_BORDER = "#d9e2ef";

export function CenterManagement({
  centers,
  classes,
  managementScope,
  onCreateUnit,
  scopeDescription,
}: {
  centers: ClassroomSchool[];
  classes: ClassroomSnapshot[];
  managementScope: ManagementScope;
  onCreateUnit: () => void;
  scopeDescription: string;
}) {
  const queryClient = useQueryClient();
  const tenantId = getDefaultTenantId();
  const accountId = getCurrentAccountId("lcms");
  const [units, setUnits] = useState<LmsEducationUnitDTO[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [keyword, setKeyword] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [sourceWarning, setSourceWarning] = useState("");
  const [unitSource, setUnitSource] = useState<"api" | "mock">("api");
  const [successMessage, setSuccessMessage] = useState("");
  const [retryToken, setRetryToken] = useState(0);
  const debouncedKeyword = useDebouncedValue(keyword, 220);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setErrorMessage("");
    setSourceWarning("");
    void queryClient
      .fetchQuery({
        queryKey: queryKeys.adminOperations.educationUnits(debouncedKeyword, typeFilter, tenantId, accountId),
        queryFn: ({ signal }) =>
          listEducationUnits({
            keyword: debouncedKeyword.trim() || undefined,
            type: typeFilter || undefined,
            limit: 100,
          }, signal),
        staleTime: QUERY_POLICIES.transactional.staleTime,
      })
      .then((response) => {
        if (cancelled) return;
        const items = response.items ?? [];
        setUnits(items);
        setUnitSource(response.source ?? "api");
        setSourceWarning(response.source === "mock" ? response.sourceError || "Backend chưa sẵn sàng, đang dùng dữ liệu mẫu để test flow." : "");
        setSelectedUnitId((current) => (items.some((unit) => unit.id === current) ? current : items[0]?.id ?? ""));
      })
      .catch((error) => {
        if (cancelled) return;
        setUnits([]);
        setUnitSource("api");
        setSourceWarning("");
        setErrorMessage(error instanceof Error ? error.message : "Không tải được danh sách cơ sở giáo dục từ BE.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [accountId, debouncedKeyword, queryClient, retryToken, tenantId, typeFilter]);

  const selectedUnit = units.find((unit) => unit.id === selectedUnitId) ?? units[0];
  const sortedUnits = useMemo(() => sortEducationUnits(units), [units]);
  const systemCount = units.filter((unit) => unit.type === "system").length;
  const centerCount = units.filter((unit) => unit.type === "center").length;
  const schoolCount = units.filter((unit) => unit.type === "school").length;
  const hasLoadError = Boolean(errorMessage && !isLoading && units.length === 0);

  function retryLoadUnits() {
    void queryClient.invalidateQueries({ queryKey: queryKeys.adminOperations.educationUnits(undefined, undefined, tenantId, accountId) });
    setRetryToken((current) => current + 1);
  }

  async function handleSave(input: LmsEducationUnitDTO) {
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const updated = await updateEducationUnit(input.id, {
        address: input.address ?? "",
        avatarUrl: input.avatarUrl ?? "",
        description: input.description ?? "",
        email: input.email ?? "",
        managerUserId: input.managerUserId ?? "",
        name: input.name,
        parentId: input.parentId ?? "",
        phone: input.phone ?? "",
        status: input.status ?? "active",
        type: input.type as "system" | "center" | "school",
        website: input.website ?? "",
      });
      setUnits((current) => current.map((unit) => (unit.id === updated.id ? updated : unit)));
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOperations.educationUnits(undefined, undefined, tenantId, accountId) });
      setSuccessMessage("Đã lưu thông tin cơ sở giáo dục thành công.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Không lưu được thông tin cơ sở giáo dục.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <LcmsPanel sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, overflow: "hidden" }}>
      <LcmsPanelHeader
        eyebrow="Quản lý phạm vi"
        title="Trường & trung tâm"
        description={scopeDescription}
        action={
          <>
            <LcmsStatusChip tone={unitSource === "mock" ? "amber" : "emerald"}>
              {isLoading ? "Đang tải" : unitSource === "mock" ? "Mock data" : "BE live"}
            </LcmsStatusChip>
            <LcmsMiniStat label="Hệ thống" value={systemCount} tone="slate" />
            <LcmsMiniStat label="Trung tâm" value={centerCount} tone="emerald" />
            <LcmsMiniStat label="Trường" value={schoolCount} tone="blue" />
            <Button variant="contained" size="small" onClick={onCreateUnit}>Tạo đơn vị</Button>
          </>
        }
      />

      {sourceWarning ? (
        <Box sx={{ bgcolor: "warning.light", borderBottom: "1px solid", borderColor: "warning.main", color: "warning.dark", flexShrink: 0, px: 2, py: 1, typography: "caption", fontWeight: "fontWeightBold" }}>
          Đang dùng dữ liệu mẫu để test luồng chọn trường/import lớp. <Box component="span" sx={{ fontWeight: "fontWeightMedium" }}>{sourceWarning}</Box>
        </Box>
      ) : null}

      <Box sx={{ bgcolor: APP_BG, display: "grid", flex: 1, gridTemplateColumns: { lg: "320px minmax(0,1fr)" }, minHeight: 0 }}>
        <Box
          component="aside"
          sx={{ bgcolor: SIDEBAR_BG, borderBottom: { xs: "1px solid", lg: 0 }, borderColor: PANEL_BORDER, borderRight: { lg: "1px solid" }, display: "flex", flexDirection: "column", minHeight: 0 }}
        >
          <Box sx={{ borderBottom: "1px solid", borderColor: PANEL_BORDER, flexShrink: 0, p: 1.5 }}>
            <Box sx={{ display: "grid", gap: 1 }}>
              <TextField
                size="small"
                fullWidth
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Tìm trường..."
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search fontSize="small" sx={{ color: "text.disabled" }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <AppSelect value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="">Tất cả đơn vị</option>
                <option value="system">Hệ thống</option>
                <option value="center">Trung tâm</option>
                <option value="school">Trường học</option>
              </AppSelect>
            </Box>
          </Box>

          {errorMessage ? (
            <OperationalErrorState
              message={errorMessage}
              onRetry={retryLoadUnits}
              sx={{ m: 1.5 }}
              title="Không tải được dữ liệu"
            />
          ) : null}

          <Box sx={{ display: "flex", flex: 1, flexDirection: "column", gap: 0.5, minHeight: 0, overflowY: "auto", p: 1 }}>
            {isLoading && !units.length ? <LcmsListSkeleton rows={6} /> : null}

            {sortedUnits.map((unit) => {
              const selected = selectedUnit?.id === unit.id;
              return (
                <ButtonBase
                  key={unit.id}
                  type="button"
                  onClick={() => {
                    setSelectedUnitId(unit.id);
                    setSuccessMessage("");
                    setErrorMessage("");
                  }}
                  sx={(theme) => ({
                    alignItems: "center",
                    bgcolor: selected ? "background.paper" : "transparent",
                    border: "1px solid",
                    borderColor: selected ? alpha(theme.palette.primary.main, 0.4) : "transparent",
                    borderRadius: 2,
                    boxShadow: selected ? 1 : "none",
                    display: "flex",
                    flexShrink: 0,
                    gap: 1,
                    justifyContent: "flex-start",
                    px: 1.25,
                    py: 1,
                    textAlign: "left",
                    transition: "background-color 0.15s, border-color 0.15s",
                    width: "100%",
                    "&:hover": selected ? undefined : { bgcolor: "background.paper", borderColor: PANEL_BORDER },
                  })}
                >
                  <UnitAvatar unit={unit} size="sm" />
                  <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                    <Box component="span" sx={{ display: "block", fontWeight: "fontWeightBold", overflow: "hidden", textOverflow: "ellipsis", typography: "body2", whiteSpace: "nowrap" }}>{unit.name}</Box>
                    <Box component="span" sx={{ alignItems: "center", display: "flex", gap: 0.75, minWidth: 0, mt: 0.25 }}>
                      <UnitTypeBadge type={unit.type} />
                      <Box component="span" sx={{ color: "text.disabled", fontWeight: "fontWeightBold", overflow: "hidden", textOverflow: "ellipsis", typography: "caption", whiteSpace: "nowrap" }}>{unit.code || "NO-CODE"}</Box>
                    </Box>
                  </Box>
                </ButtonBase>
              );
            })}

            {!units.length && !isLoading && !hasLoadError ? (
              <Box sx={{ bgcolor: "background.paper", border: "1px dashed", borderColor: "divider", borderRadius: 2, color: "text.disabled", px: 2, py: 4, textAlign: "center", typography: "body2" }}>
                Không có đơn vị phù hợp.
              </Box>
            ) : null}
          </Box>
        </Box>

        <Box component="section" sx={{ bgcolor: APP_BG, minHeight: 0, minWidth: 0, overflow: "hidden" }}>
          {selectedUnit ? (
            <EducationUnitEditor
              key={selectedUnit.id}
              unit={selectedUnit}
              units={units}
              centers={centers}
              classes={classes}
              isSaving={isSaving}
              managementScope={managementScope}
              successMessage={successMessage}
              onSave={handleSave}
            />
          ) : (
            <Box sx={{ display: "grid", height: "100%", placeItems: "center", px: 3, textAlign: "center" }}>
              <Box>
                <Box sx={{ fontWeight: "fontWeightBold", typography: "body2" }}>
                  {hasLoadError ? "Chưa có dữ liệu để chỉnh sửa" : "Chọn một trường"}
                </Box>
                <Box component="p" sx={{ color: "text.disabled", lineHeight: 1.75, m: 0, maxWidth: 448, mt: 1, typography: "caption" }}>
                  {hasLoadError ? "Kiểm tra API hoặc tải lại để tiếp tục." : "Thông tin và import lớp sẽ mở ở đây."}
                </Box>
              </Box>
            </Box>
          )}
        </Box>
      </Box>
    </LcmsPanel>
  );
}
