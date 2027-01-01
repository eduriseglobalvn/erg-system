import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";

import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type ActionSwitchProps = {
  /** Differs from the default of the role: orange ring. */
  changed: boolean;
  /** Fixed by the backend, cannot be switched. */
  fixed: boolean;
  label: string;
  /** Full name for screen readers: "Điểm · Chốt". */
  name: string;
  on: boolean;
  onToggle?: () => void;
};

/** One thing a role can do: a pill with a small switch in it. */
export function ActionSwitch({ changed, fixed, label, name, on, onToggle }: ActionSwitchProps) {
  const readOnly = !onToggle || fixed;
  return (
    <ButtonBase
      aria-checked={on}
      aria-label={changed ? `${name} (khác mặc định)` : name}
      disabled={readOnly}
      onClick={onToggle}
      role="switch"
      sx={{
        bgcolor: on ? t.color.primarySofter : "background.paper", border: `1px solid ${on ? t.color.primarySoft : t.color.border}`, borderRadius: `${t.radius.chip}px`,
        boxShadow: changed ? `0 0 0 2px ${t.classLog.late.edge}` : "none", color: on ? t.color.primaryHover : "text.secondary", gap: 0.75, minHeight: 28, pl: 1, pr: 1.25,
        textAlign: "left", ...(on ? t.type.label : t.type.noteMedium), "&:hover": { borderColor: readOnly ? undefined : "primary.main" }, "&.Mui-focusVisible": { boxShadow: t.shadow.focus },
      }}
      title={onToggle && fixed ? "Việc này cố định, không bật tắt được" : undefined}
    >
      <Box component="span" sx={{ bgcolor: on ? "primary.main" : t.color.borderStrong, borderRadius: `${t.radius.chip}px`, flexShrink: 0, height: 12, position: "relative", width: 22 }}>
        <Box component="span" sx={{ bgcolor: t.color.surface, borderRadius: "50%", height: 10, left: on ? 11 : 1, position: "absolute", top: 1, transition: `left ${t.motion.duration.fast}ms ${t.motion.easing.standard}`, width: 10 }} />
      </Box>
      {label}
    </ButtonBase>
  );
}
