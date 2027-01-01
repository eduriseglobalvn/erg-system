import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Typography from "@mui/material/Typography";
import { useState } from "react";

import { ActionSwitch } from "@/features/iam/components/roles/action-switch";
import { AccessChip } from "@/features/iam/components/shared/access-parts";
import { actionRef } from "@/features/iam/lib/role-draft";
import type { ActionRef, RoleProduct, RoleResource } from "@/features/iam/types/iam-types";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type BoardProps = {
  /** Switches that differ from this set get an orange ring. */
  compareWith?: ReadonlySet<ActionRef>;
  enabled: ReadonlySet<ActionRef>;
  /** Switches nobody may change (LOCKED role, or fixed by the backend). */
  locked?: ReadonlySet<ActionRef>;
  money: ReadonlySet<ActionRef>;
  /** Left out = read-only. */
  onToggle?: (ref: ActionRef) => void;
  products: RoleProduct[];
};

/** Every switch of a role, one card per product, one row per thing people work on. */
export function RoleSwitchBoard({ products, ...rest }: BoardProps) {
  return (
    <Box sx={{ display: "grid", gap: 1.75 }}>
      {products.filter((product) => product.resources.length > 0).map((product) => <ProductCard key={product.code} product={product} {...rest} />)}
    </Box>
  );
}

function ProductCard({ product, ...rest }: Omit<BoardProps, "products"> & { product: RoleProduct }) {
  const refs = product.resources.flatMap((resource) => resource.actions.map((action) => actionRef(resource.code, action.code)));
  const on = refs.filter((ref) => rest.enabled.has(ref)).length;
  // A product nobody switched on starts folded; once opened or closed by hand it stays that way.
  const [chosen, setChosen] = useState<boolean>();
  const open = chosen ?? on > 0;
  const bodyId = `access-product-${product.code}`;

  return (
    <Box component="section" sx={{ bgcolor: "background.paper", border: `1px solid ${t.color.border}`, borderRadius: `${t.radius.card}px`, overflow: "hidden" }}>
      <ButtonBase
        aria-controls={open ? bodyId : undefined}
        aria-expanded={open}
        onClick={() => setChosen(!open)}
        sx={{ alignItems: "center", bgcolor: t.color.surfaceMuted, borderBottom: `1px solid ${open || on === 0 ? t.color.border : "transparent"}`, display: "flex", gap: 1, justifyContent: "space-between", px: 2, py: 1.5, textAlign: "left", width: "100%" }}
      >
        <Typography component="h3" variant="subtitle2">{product.label}</Typography>
        <Box component="span" sx={{ alignItems: "center", color: "text.secondary", display: "inline-flex", gap: 0.5, ...t.type.note }}>
          {on} trên {refs.length} việc đang bật
          <KeyboardArrowDownRoundedIcon sx={{ height: t.size.iconMd, transform: open ? "rotate(180deg)" : "none", transition: `transform ${t.motion.duration.fast}ms ${t.motion.easing.standard}`, width: t.size.iconMd }} />
        </Box>
      </ButtonBase>
      {open ? (
        <Box id={bodyId}>{product.resources.map((resource) => <ResourceRow key={resource.code} resource={resource} {...rest} />)}</Box>
      ) : on === 0 ? (
        <Typography sx={{ color: "text.secondary", px: 2, py: 1.25, ...t.type.note }}>Chưa bật việc nào. Bấm để mở {product.resources.length} đối tượng của sản phẩm này.</Typography>
      ) : null}
    </Box>
  );
}

function ResourceRow({ compareWith, enabled, locked, money, onToggle, resource }: Omit<BoardProps, "products"> & { resource: RoleResource }) {
  const hasMoney = resource.actions.some((action) => money.has(actionRef(resource.code, action.code)));
  return (
    <Box
      data-money={hasMoney || undefined}
      sx={{
        alignItems: { sm: "center" }, bgcolor: hasMoney ? t.statusTint.warning.bg : undefined, borderTop: `1px solid ${t.color.divider}`, display: "flex",
        flexDirection: { xs: "column", sm: "row" }, gap: { xs: 0.75, sm: 2 }, px: 2, py: 1.125, "&:first-of-type": { borderTop: 0 },
      }}
    >
      <Box sx={{ alignItems: "center", display: "flex", flex: { sm: "0 0 200px", xl: "0 0 236px" }, gap: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: "fontWeightMedium" }} variant="body2">{resource.label}</Typography>
        {hasMoney ? <AccessChip tone="warning">Tiền</AccessChip> : null}
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, minWidth: 0 }}>
        {resource.actions.map((action) => {
          const ref = actionRef(resource.code, action.code);
          const on = enabled.has(ref);
          return (
            <ActionSwitch
              changed={compareWith ? compareWith.has(ref) !== on : false}
              fixed={locked?.has(ref) ?? false}
              key={action.code}
              label={action.label}
              name={`${resource.label} · ${action.label}`}
              on={on}
              onToggle={onToggle ? () => onToggle(ref) : undefined}
            />
          );
        })}
      </Box>
    </Box>
  );
}
