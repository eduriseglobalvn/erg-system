import Eye from "@mui/icons-material/VisibilityRounded";
import EyeOff from "@mui/icons-material/VisibilityOffRounded";
import Alert from "@mui/material/Alert";
import Box, { type BoxProps } from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { ErgTextField } from "@/components/erg-mui/erg-form";
import type { ProfileNotice as Notice } from "@/features/profile/types/profile-types";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { color, motion, radius } = ergEnterpriseTokens;

/** Flat settings card: 1px border, no shadow (design system "Card"). */
export function ProfileCard({ sx, ...props }: BoxProps) {
  return (
    <Box
      sx={[
        { bgcolor: "background.paper", border: `1px solid ${color.border}`, borderRadius: `${radius.card}px`, minWidth: 0 },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      {...props}
    />
  );
}

export function SectionHeader({ description, id, title }: { description: ReactNode; id?: string; title: string }) {
  return (
    <Box sx={{ borderBottom: `1px solid ${color.divider}`, px: { xs: 2.5, md: 3 }, py: 2.5 }}>
      <Typography component="h2" id={id} variant="h5">
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5 }} variant="body2">
        {description}
      </Typography>
    </Box>
  );
}

export function Field({
  children,
  fullWidth = false,
  helper,
  htmlFor,
  label,
}: {
  children: ReactNode;
  fullWidth?: boolean;
  helper?: ReactNode;
  /** id of the control this label names. */
  htmlFor: string;
  label: string;
}) {
  return (
    <Box sx={{ gridColumn: fullWidth ? { md: "1 / -1" } : undefined, minWidth: 0 }}>
      <Typography component="label" htmlFor={htmlFor} sx={{ display: "block", mb: 0.75 }} variant="subtitle2">
        {label}
      </Typography>
      {children}
      {helper ? (
        <Typography color="text.secondary" sx={{ display: "block", mt: 0.75 }} variant="caption">
          {helper}
        </Typography>
      ) : null}
    </Box>
  );
}

/** Two-column field grid from md, one column below. */
export function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" } }}>
      {children}
    </Box>
  );
}

export function PasswordInput({
  autoComplete,
  disabled,
  id,
  onChange,
  onToggle,
  placeholder,
  show,
  value,
}: {
  autoComplete: string;
  disabled: boolean;
  id: string;
  onChange: (value: string) => void;
  onToggle: () => void;
  placeholder: string;
  show: boolean;
  value: string;
}) {
  return (
    <ErgTextField
      autoComplete={autoComplete}
      compact
      disabled={disabled}
      id={id}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"} edge="end" onClick={onToggle} size="small">
                {show ? <EyeOff fontSize="small" /> : <Eye fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
      type={show ? "text" : "password"}
      value={value}
    />
  );
}

/** Card footer holding the page's single primary action; sticks to the screen bottom on mobile. */
export function StickyActionBar({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <Box
      sx={{
        alignItems: "center",
        bgcolor: color.surfaceMuted,
        borderBottomLeftRadius: `${radius.card}px`,
        borderBottomRightRadius: `${radius.card}px`,
        borderTop: `1px solid ${color.divider}`,
        bottom: 0,
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        gap: 1.5,
        justifyContent: "space-between",
        pb: { xs: "calc(12px + env(safe-area-inset-bottom, 0px))", md: 2 },
        position: { xs: "sticky", md: "static" },
        pt: 2,
        px: { xs: 2.5, md: 3 },
        zIndex: 1,
        "& > button": { minHeight: 44, width: { xs: "100%", md: "auto" } },
      }}
    >
      <Typography color="text.secondary" variant="caption">
        {hint}
      </Typography>
      {children}
    </Box>
  );
}

export function ProfileTabButton({
  active,
  icon,
  id,
  onClick,
  panelId,
  title,
}: {
  active: boolean;
  icon: ReactNode;
  id: string;
  onClick: () => void;
  panelId: string;
  title: string;
}) {
  return (
    <Box
      aria-controls={panelId}
      aria-selected={active}
      component="button"
      id={id}
      onClick={onClick}
      role="tab"
      tabIndex={active ? 0 : -1}
      type="button"
      sx={{
        alignItems: "center",
        bgcolor: active ? color.primarySofter : "transparent",
        border: 0,
        borderRadius: `${radius.control}px`,
        color: active ? "primary.main" : "text.secondary",
        cursor: "pointer",
        display: "flex",
        font: "inherit",
        gap: 1.25,
        minHeight: 40,
        px: 1.5,
        py: 1,
        textAlign: "left",
        transition: `background-color ${motion.duration.fast}ms ${motion.easing.standard}`,
        width: "100%",
        "&:hover": { bgcolor: active ? color.primarySofter : color.surfaceSubtle },
        "&:focus-visible": { boxShadow: ergEnterpriseTokens.shadow.focus, outline: "none" },
      }}
    >
      <Box sx={{ display: "flex" }}>{icon}</Box>
      <Typography color="inherit" variant="subtitle2">
        {title}
      </Typography>
    </Box>
  );
}

export function NoticeBox({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return (
    <Alert severity={notice.tone === "success" ? "success" : "error"} sx={{ borderRadius: `${radius.control}px` }}>
      {notice.message}
    </Alert>
  );
}

/** Thin horizontal meter; `tone` is a palette key so the colour always comes from the theme. */
export function Meter({ label, tone, value }: { label: string; tone: "primary" | "success" | "warning" | "error"; value: number }) {
  return (
    <Box
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={value}
      role="progressbar"
      sx={{ bgcolor: color.divider, borderRadius: `${radius.chip}px`, height: 6, overflow: "hidden" }}
    >
      <Box
        sx={{
          bgcolor: `${tone}.main`,
          borderRadius: "inherit",
          height: "100%",
          transition: `width ${motion.duration.base}ms ${motion.easing.standard}`,
          width: `${value}%`,
        }}
      />
    </Box>
  );
}

/** Label/value rows rendered as a description list. */
export function DescriptionList({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <Box component="dl" sx={{ m: 0 }}>
      {items.map((item, index) => (
        <Box
          key={item.label}
          sx={{
            alignItems: "baseline",
            borderTop: index ? `1px solid ${color.divider}` : "none",
            display: "flex",
            gap: 2,
            justifyContent: "space-between",
            py: 1.25,
          }}
        >
          <Typography color="text.secondary" component="dt" variant="body2">
            {item.label}
          </Typography>
          <Typography component="dd" sx={{ m: 0, minWidth: 0, overflowWrap: "anywhere", textAlign: "right" }} variant="subtitle2">
            {item.value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
