import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";

import { ErgSearchField } from "@/components/erg-mui/erg-form";
import { ergSegmentedTabsSx } from "@/components/erg-mui/erg-tabs";
import { ScopeTree } from "@/features/iam/components/grants/scope-tree";
import { AccessAvatar, AccessChip, Meta, QueryState } from "@/features/iam/components/shared/access-parts";
import { useGroups, useMembers, useRoles, useScopeSearch } from "@/features/iam/hooks/use-iam-queries";
import { matchesText, scopeTypesText } from "@/features/iam/lib/access-text";
import type { GrantPrincipal, GrantScope } from "@/features/iam/lib/grant-draft";
import type { AccessCatalog, PrincipalType, RoleSummary } from "@/features/iam/types/iam-types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

function Choice({ children, on, onPick }: { children: ReactNode; on: boolean; onPick: () => void }) {
  return (
    <ButtonBase
      aria-checked={on}
      onClick={onPick}
      role="radio"
      sx={{ alignItems: "center", bgcolor: on ? t.color.primarySofter : "background.paper", border: `1px solid ${on ? t.color.primary : t.color.border}`, borderRadius: `${t.radius.control}px`, gap: 1.25, justifyContent: "flex-start", px: 1.5, py: 1.125, textAlign: "left", width: "100%" }}
    >
      {children}
    </ButtonBase>
  );
}

const ChoiceList = ({ children, label }: { children: ReactNode; label: string }) => (
  <Box aria-label={label} role="radiogroup" sx={{ display: "grid", gap: 1, maxHeight: 340, overflowY: "auto", pr: 0.5 }}>{children}</Box>
);

export function PrincipalStep({ onPick, picked }: { onPick: (next: GrantPrincipal) => void; picked?: GrantPrincipal }) {
  const [type, setType] = useState<PrincipalType>(picked?.type ?? "USER");
  const [query, setQuery] = useState("");
  const members = useMembers({ page: 0, query: useDebouncedValue(query.trim()), size: 20 }, type === "USER");
  const groups = useGroups();
  const found: Array<GrantPrincipal & { hint: string }> = type === "USER"
    ? (members.data?.items ?? []).map((member) => ({ external: member.external, hint: member.email, id: member.userId, name: member.fullName, type: "USER" }))
    : (groups.data ?? []).filter((group) => matchesText(group.name, query)).map((group) => ({ external: false, hint: `${group.memberCount} người`, id: group.id, name: group.name, type: "GROUP" }));
  const state = type === "USER" ? members : groups;
  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      <Tabs aria-label="Cấp cho" onChange={(_, next: PrincipalType) => setType(next)} sx={ergSegmentedTabsSx} value={type} variant="fullWidth">
        <Tab label="Một người" value="USER" />
        <Tab label="Một nhóm" value="GROUP" />
      </Tabs>
      <ErgSearchField onChange={(event) => setQuery(event.target.value)} placeholder={type === "USER" ? "Tìm theo tên hoặc email" : "Tìm nhóm"} slotProps={{ htmlInput: { "aria-label": "Tìm người hoặc nhóm" } }} value={query} />
      {state.data ? (
        <ChoiceList label="Người hoặc nhóm">
          {found.map(({ hint, ...item }) => (
            <Choice key={item.id} on={picked?.id === item.id && picked.type === item.type} onPick={() => onPick(item)}>
              <AccessAvatar name={item.name} square={item.type === "GROUP"} />
              <Box sx={{ flex: 1, minWidth: 0 }}><Typography variant="subtitle2">{item.name}</Typography><Meta>{hint}</Meta></Box>
              {item.external ? <AccessChip tone="warning">Ngoài tổ chức</AccessChip> : null}
            </Choice>
          ))}
          {found.length ? null : <Meta>Không tìm thấy.</Meta>}
        </ChoiceList>
      ) : <QueryState query={state} rows={4} title="Không tải được danh sách" />}
    </Box>
  );
}

export function RoleStep({ catalog, external, onPick, picked }: { catalog?: AccessCatalog; external: boolean; onPick: (next: RoleSummary) => void; picked?: string }) {
  const roles = useRoles();
  const [query, setQuery] = useState("");
  const found = (roles.data ?? []).filter((role) => matchesText(role.label, query))
    // For an outside account the roles made for outsiders come first; the rest stay pickable, the server decides.
    .sort((a, b) => (external ? Number(b.externalAllowed) - Number(a.externalAllowed) : 0));
  return (
    <Box sx={{ display: "grid", gap: 1.5 }}>
      <ErgSearchField onChange={(event) => setQuery(event.target.value)} placeholder="Tìm vai trò" slotProps={{ htmlInput: { "aria-label": "Tìm vai trò để cấp" } }} value={query} />
      {roles.data ? (
        <ChoiceList label="Vai trò">
          {found.map((role) => (
            <Choice key={role.id} on={picked === role.id} onPick={() => onPick(role)}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ alignItems: "center", columnGap: 1, display: "flex", flexWrap: "wrap", rowGap: 0.5 }}>
                  <Typography variant="subtitle2">{role.label}</Typography>
                  {external && role.externalAllowed ? <AccessChip tone="success">Hợp với người ngoài</AccessChip> : null}
                </Box>
                <Meta>{role.description}</Meta>
                <Meta>Cấp được ở: {scopeTypesText(role.scopeTypes, catalog)}</Meta>
              </Box>
            </Choice>
          ))}
          {found.length ? null : <Meta>Không có vai trò nào khớp.</Meta>}
        </ChoiceList>
      ) : <QueryState query={roles} rows={5} title="Không tải được vai trò" />}
    </Box>
  );
}

export function ScopeStep({ onPick, picked, role, tenantLabel }: { onPick: (next: GrantScope) => void; picked?: GrantScope; role: RoleSummary; tenantLabel: string }) {
  const [text, setText] = useState("");
  const query = useDebouncedValue(text.trim());
  const searchable = role.scopeTypes.filter((type) => type !== "TENANT");
  const results = useScopeSearch(searchable, query, Boolean(query));
  return (
    <Box sx={{ display: "grid", gap: 1 }}>
      <Typography variant="subtitle2">Vai trò có hiệu lực ở đâu</Typography>
      {searchable.length ? <ErgSearchField onChange={(event) => setText(event.target.value)} placeholder="Tìm trung tâm, trường hoặc lớp" slotProps={{ htmlInput: { "aria-label": "Tìm phạm vi" } }} value={text} /> : null}
      {query ? (
        <ChoiceList label="Phạm vi tìm thấy">
          {results.data.map((item) => (
            <Choice key={`${item.type}-${item.id}`} on={picked?.id === item.id && picked.type === item.type} onPick={() => onPick({ id: item.id, label: item.label, type: item.type })}>
              <Box><Typography variant="subtitle2">{item.label}</Typography>{item.parentLabel ? <Meta>{item.parentLabel}</Meta> : null}</Box>
            </Choice>
          ))}
          {results.data.length ? null : <Meta>{results.isFetching ? "Đang tìm..." : results.isError ? "Không tìm được lúc này. Thử lại sau." : "Không tìm thấy nơi nào vai trò này cấp được."}</Meta>}
        </ChoiceList>
      ) : <ScopeTree allowed={role.scopeTypes} onPick={onPick} picked={picked} tenantLabel={tenantLabel} />}
      <Meta>Chọn một trung tâm thì mọi trường và lớp bên trong, kể cả trường thêm sau này, đều được tính.</Meta>
    </Box>
  );
}
