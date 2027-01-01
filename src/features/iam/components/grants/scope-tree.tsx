import ArrowRightRoundedIcon from "@mui/icons-material/ArrowRightRounded";
import CheckBoxOutlineBlankRoundedIcon from "@mui/icons-material/CheckBoxOutlineBlankRounded";
import CheckBoxRoundedIcon from "@mui/icons-material/CheckBoxRounded";
import IndeterminateCheckBoxRoundedIcon from "@mui/icons-material/IndeterminateCheckBoxRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import { ErgSkeleton } from "@/components/erg-mui/erg-feedback";
import { Meta } from "@/features/iam/components/shared/access-parts";
import { useScopeChildren } from "@/features/iam/hooks/use-iam-queries";
import type { GrantScope } from "@/features/iam/lib/grant-draft";
import type { ScopeType } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

const LEVELS: ScopeType[] = ["TENANT", "CENTER", "SCHOOL", "CLASS"];

type TreeProps = { allowed: ScopeType[]; onPick: (scope: GrantScope) => void; picked?: GrantScope };
type NodeProps = TreeProps & { inherited: boolean; scope: GrantScope };

export function ScopeTree({ tenantLabel, ...props }: TreeProps & { tenantLabel: string }) {
  return (
    <Box aria-label="Phạm vi" role="radiogroup" sx={{ border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, maxHeight: 340, overflowY: "auto", p: 0.75 }}>
      <ScopeNode {...props} inherited={false} scope={{ id: null, label: tenantLabel, path: [], type: "TENANT" }} />
    </Box>
  );
}

const sameScope = (a: GrantScope | undefined, b: GrantScope) => a?.type === b.type && a.id === b.id;

function ScopeNode({ inherited, scope, ...tree }: NodeProps) {
  const depth = LEVELS.indexOf(scope.type);
  const selectable = tree.allowed.includes(scope.type);
  // Nothing below can be picked: no arrow, nothing to load.
  const expandable = tree.allowed.some((type) => LEVELS.indexOf(type) > depth);
  const [open, setOpen] = useState(scope.type === "TENANT");
  const on = sameScope(tree.picked, scope);
  const partly = !on && Boolean(scope.id ? tree.picked?.path?.includes(scope.id) : tree.picked && tree.picked.type !== "TENANT");
  const Tick = on || inherited ? CheckBoxRoundedIcon : partly ? IndeterminateCheckBoxRoundedIcon : CheckBoxOutlineBlankRoundedIcon;

  return (
    <>
      <Box sx={{ alignItems: "center", bgcolor: on ? t.color.primarySofter : undefined, borderRadius: `${t.radius.sm}px`, display: "flex", pl: depth * 2.5 }}>
        {expandable ? (
          <ErgIconButton aria-expanded={open} label={open ? `Thu gọn ${scope.label}` : `Mở ${scope.label}`} onClick={() => setOpen(!open)} size="small" sx={{ transform: open ? "rotate(90deg)" : "none" }}><ArrowRightRoundedIcon fontSize="small" /></ErgIconButton>
        ) : <Box sx={{ flexShrink: 0, width: 30 }} />}
        <ButtonBase
          aria-checked={on}
          disabled={!selectable || inherited}
          onClick={() => tree.onPick(scope)}
          role="radio"
          sx={{ borderRadius: `${t.radius.sm}px`, flex: 1, gap: 1, justifyContent: "flex-start", minHeight: 36, minWidth: 0, pr: 1, textAlign: "left" }}
        >
          {selectable || inherited || partly ? <Tick fontSize="small" sx={{ color: on || inherited || partly ? "primary.main" : "text.disabled" }} /> : null}
          <Typography component="span" sx={{ color: selectable || inherited ? "text.primary" : "text.secondary", fontWeight: on ? "fontWeightBold" : "fontWeightRegular" }} variant="body2">{scope.label}</Typography>
        </ButtonBase>
      </Box>
      {expandable && open ? <ScopeChildren {...tree} inherited={inherited || on} parent={scope} /> : null}
    </>
  );
}

function ScopeChildren({ parent, ...rest }: TreeProps & { inherited: boolean; parent: GrantScope }) {
  const depth = LEVELS.indexOf(parent.type) + 1;
  const query = useScopeChildren(LEVELS[depth], parent.id ?? undefined, true);
  // An organisation without centres lists its schools at the top.
  const noCentres = parent.type === "TENANT" && query.data?.length === 0;
  const schools = useScopeChildren("SCHOOL", undefined, noCentres);
  const items = noCentres ? schools.data : query.data;
  const indent = { pl: depth * 2.5 + 4 };
  if (query.isError || (noCentres && schools.isError)) return <Box sx={indent}><Meta>Không tải được danh sách. Dùng ô tìm kiếm ở trên.</Meta></Box>;
  if (!items) return <Box sx={{ ...indent, py: 0.75 }}><ErgSkeleton height={20} width={180} /></Box>;
  if (!items.length) return <Box sx={{ ...indent, py: 0.5 }}><Meta>Chưa có mục nào bên trong.</Meta></Box>;
  return items.map((item) => (
    <ScopeNode {...rest} key={item.id} scope={{ id: item.id, label: item.label, path: [...(parent.path ?? []), ...(parent.id ? [parent.id] : [])], type: item.type }} />
  ));
}
