import type { MouseEventHandler, ReactNode } from "react";
import AddIcon from "@mui/icons-material/Add";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import DesktopWindowsIcon from "@mui/icons-material/DesktopWindows";
import GridViewIcon from "@mui/icons-material/GridView";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import TimerIcon from "@mui/icons-material/Timer";
import ViewListIcon from "@mui/icons-material/ViewList";
import Box from "@mui/material/Box";
import { alpha, type SxProps, type Theme } from "@mui/material/styles";

export type ExplorerViewMode = "grid" | "list";

const mergeSx = (base: SxProps<Theme>, extra?: SxProps<Theme>): SxProps<Theme> => [
  ...(Array.isArray(base) ? base : [base]),
  ...(Array.isArray(extra) ? extra : [extra]),
];

// Native <button> reset (the old utility reset did this globally).
const buttonReset = {
  appearance: "none",
  bgcolor: "transparent",
  border: 0,
  color: "inherit",
  cursor: "pointer",
  font: "inherit",
  m: 0,
  p: 0,
} as const;

const toolbarButtonSx = {
  ...buttonReset,
  alignItems: "center",
  borderRadius: 0.5,
  display: "grid",
  flexShrink: 0,
  placeItems: "center",
  "&:hover:not(:disabled)": { bgcolor: "info.light" },
  "&:disabled": { cursor: "not-allowed" },
} as const;

type LearningResourceExplorerShellProps = {
  children: ReactNode;
  sx?: SxProps<Theme>;
};

export function LearningResourceExplorerShell({ children, sx }: LearningResourceExplorerShellProps) {
  return (
    <Box
      sx={mergeSx(
        {
          bgcolor: "background.paper",
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          boxShadow: 1,
          color: "text.primary",
          flex: 1,
          minHeight: 0,
          overflow: "hidden",
          typography: "body2",
        },
        sx,
      )}
    >
      {children}
    </Box>
  );
}

type LearningResourceExplorerBreadcrumbItem = {
  label: string;
  onClick: () => void;
};

type LearningResourceExplorerTopBarProps = {
  breadcrumbItems: LearningResourceExplorerBreadcrumbItem[];
  canGoBack?: boolean;
  sx?: SxProps<Theme>;
  onBack?: () => void;
  onRefresh: () => void;
  searchLabel: string;
  searchPlaceholder: string;
  searchValue: string;
  title?: string;
  onSearchChange: (value: string) => void;
};

export function LearningResourceExplorerTopBar({
  breadcrumbItems,
  canGoBack = false,
  sx,
  onBack,
  onRefresh,
  searchLabel,
  searchPlaceholder,
  searchValue,
  title,
  onSearchChange,
}: LearningResourceExplorerTopBarProps) {
  const navButtonSx = { ...toolbarButtonSx, color: "text.secondary", height: 32, width: 32 };

  return (
    <Box
      sx={mergeSx(
        {
          alignItems: "center",
          bgcolor: "background.default",
          borderBottom: 1,
          borderColor: "divider",
          display: "flex",
          flexShrink: 0,
          gap: 1,
          height: 48,
          px: 1.5,
        },
        sx,
      )}
    >
      <Box
        component="button"
        type="button"
        sx={{ ...navButtonSx, "&:disabled": { color: "text.disabled", cursor: "not-allowed" } }}
        onClick={onBack}
        disabled={!canGoBack}
        aria-label="Quay lại"
      >
        <ChevronLeftIcon fontSize="small" />
      </Box>
      <Box
        component="button"
        type="button"
        sx={{ ...navButtonSx, color: "text.disabled" }}
        disabled
        aria-label="Tiến tới"
      >
        <ChevronRightIcon fontSize="small" />
      </Box>
      <Box component="button" type="button" sx={navButtonSx} onClick={onRefresh} aria-label="Tải lại">
        <RefreshIcon fontSize="small" />
      </Box>
      <Box
        sx={{
          alignItems: "center",
          bgcolor: "background.paper",
          borderRadius: 1,
          boxShadow: 1,
          display: "flex",
          flex: 1,
          height: 32,
          minWidth: 0,
          overflow: "hidden",
          px: 1,
        }}
        title={title}
      >
        {breadcrumbItems.length ? <DesktopWindowsIcon fontSize="small" sx={{ color: "text.secondary", flexShrink: 0, mx: 1 }} /> : null}
        {breadcrumbItems.map((item, index) => (
          <Box component="span" key={`${item.label}-${index}`} sx={{ alignItems: "center", display: "flex", minWidth: 0 }}>
            {index > 0 ? <ChevronRightIcon fontSize="small" sx={{ color: "text.secondary", flexShrink: 0, mx: 0.5 }} /> : null}
            <Box
              component="button"
              type="button"
              onClick={item.onClick}
              sx={{
                ...buttonReset,
                borderRadius: 0.5,
                color: "text.primary",
                fontWeight: index === breadcrumbItems.length - 1 ? "fontWeightMedium" : "fontWeightRegular",
                overflow: "hidden",
                px: 0.75,
                py: 0.25,
                textAlign: "left",
                textOverflow: "ellipsis",
                transition: "background-color 0.15s",
                typography: "body2",
                whiteSpace: "nowrap",
                "&:hover": { bgcolor: "action.hover" },
              }}
            >
              {item.label}
            </Box>
          </Box>
        ))}
      </Box>
      <Box
        component="label"
        sx={{
          alignItems: "center",
          bgcolor: "background.paper",
          borderRadius: 1,
          boxShadow: 1,
          display: "flex",
          flexShrink: 0,
          height: 32,
          maxWidth: "28vw",
          px: 1.5,
          width: 280,
        }}
      >
        <Box
          component="span"
          sx={{ clip: "rect(0 0 0 0)", height: 1, overflow: "hidden", position: "absolute", whiteSpace: "nowrap", width: 1 }}
        >
          {searchLabel}
        </Box>
        <SearchIcon fontSize="small" sx={{ color: "text.secondary", mr: 1 }} />
        <Box
          component="input"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder}
          type="text"
          sx={{
            bgcolor: "transparent",
            border: 0,
            color: "inherit",
            flex: 1,
            font: "inherit",
            minWidth: 0,
            outline: "none",
            "&::placeholder": { color: "text.secondary" },
          }}
        />
      </Box>
    </Box>
  );
}

export type LearningResourceExplorerCommand = {
  disabled?: boolean;
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  title?: string;
  variant?: "text" | "icon" | "separator";
  tone?: "primary" | "neutral";
};

type LearningResourceExplorerCommandBarProps = {
  actions: LearningResourceExplorerCommand[];
  sx?: SxProps<Theme>;
  viewMode: ExplorerViewMode;
  onViewModeChange: (mode: ExplorerViewMode) => void;
};

export function LearningResourceExplorerCommandBar({
  actions,
  sx,
  viewMode,
  onViewModeChange,
}: LearningResourceExplorerCommandBarProps) {
  return (
    <Box
      sx={mergeSx(
        {
          alignItems: "center",
          bgcolor: "background.paper",
          borderBottom: 1,
          borderColor: "divider",
          display: "flex",
          flexShrink: 0,
          gap: 0.5,
          height: 48,
          px: 1.5,
        },
        sx,
      )}
    >
      {actions.map((action, index) => {
        if (action.variant === "separator") {
          return <Box key={`${action.label}-${index}`} sx={{ bgcolor: "divider", height: 28, mx: 1, width: "1px" }} />;
        }

        if (action.variant === "icon") {
          return (
            <Box
              component="button"
              key={`${action.label}-${index}`}
              type="button"
              onClick={action.onClick}
              disabled={action.disabled}
              sx={{ ...toolbarButtonSx, color: "text.secondary", height: 36, width: 36, "&:disabled": { cursor: "not-allowed", opacity: 0.5 } }}
              title={action.title ?? action.label}
              aria-label={action.label}
            >
              {action.icon}
            </Box>
          );
        }

        return (
          <Box
            component="button"
            key={`${action.label}-${index}`}
            type="button"
            onClick={action.onClick}
            disabled={action.disabled}
            sx={{
              ...toolbarButtonSx,
              color: "text.primary",
              display: "inline-flex",
              gap: 1,
              height: 36,
              px: 1,
              "&:disabled": { cursor: "not-allowed", opacity: 0.5 },
            }}
            title={action.title ?? action.label}
          >
            {action.icon}
            <span>{action.label}</span>
          </Box>
        );
      })}
      <ExplorerViewToggle viewMode={viewMode} onViewModeChange={onViewModeChange} />
    </Box>
  );
}

type LearningResourceExplorerTreePaneProps = {
  children: ReactNode;
  sx?: SxProps<Theme>;
  navSx?: SxProps<Theme>;
  onContextMenu?: MouseEventHandler<HTMLElement>;
  onClick?: MouseEventHandler<HTMLElement>;
};

export function LearningResourceExplorerTreePane({
  children,
  sx,
  navSx,
  onContextMenu,
  onClick,
}: LearningResourceExplorerTreePaneProps) {
  return (
    <Box
      component="aside"
      sx={mergeSx(
        {
          bgcolor: "background.default",
          borderColor: "divider",
          borderRight: 1,
          minHeight: 0,
          overflowY: "auto",
          px: 0.75,
          py: 1,
          scrollbarGutter: "stable",
        },
        sx,
      )}
      onContextMenu={onContextMenu}
      onClick={onClick}
    >
      <Box component="nav" sx={mergeSx({ display: "flex", flexDirection: "column", gap: 0.25, pt: 0.5 }, navSx)}>
        {children}
      </Box>
    </Box>
  );
}

type LearningResourceExplorerTreeRowProps = {
  action?: ReactNode;
  actionDisabled?: boolean;
  actionLabel?: string;
  depth?: number;
  expanded?: boolean;
  hasChildren?: boolean;
  icon: ReactNode;
  indentBase?: number;
  indentStep?: number;
  label: string;
  onAction?: () => void;
  onContextMenu?: MouseEventHandler<HTMLDivElement>;
  onSelect: () => void;
  onToggle?: () => void;
  selected?: boolean;
  title?: string;
};

export function LearningResourceExplorerTreeRow({
  action,
  actionDisabled,
  actionLabel = "Thêm bên trong",
  depth = 0,
  expanded = false,
  hasChildren = false,
  icon,
  indentBase = 6,
  indentStep = 18,
  label,
  onAction,
  onContextMenu,
  onSelect,
  onToggle,
  selected = false,
  title,
}: LearningResourceExplorerTreeRowProps) {
  return (
    <Box
      sx={(theme) => ({
        alignItems: "center",
        bgcolor: selected ? alpha(theme.palette.primary.main, 0.12) : "transparent",
        borderRadius: 1,
        boxShadow: selected ? `inset 3px 0 0 ${theme.palette.primary.main}` : "none",
        color: selected ? "primary.dark" : "text.primary",
        display: "flex",
        fontWeight: selected ? "fontWeightBold" : "fontWeightRegular",
        gap: 0.5,
        height: 32,
        justifyContent: "space-between",
        overflow: "hidden",
        pl: `${indentBase + Math.min(depth, 8) * indentStep}px`,
        pr: 0.75,
        position: "relative",
        transition: "background-color 0.15s",
        typography: "body2",
        width: "100%",
        "& svg": selected ? { color: "primary.main" } : undefined,
        "&:hover": { bgcolor: selected ? undefined : "action.hover" },
        "&:hover .row-action": { opacity: 1 },
        "&:focus-within": { boxShadow: `inset 0 0 0 2px ${theme.palette.primary.light}` },
      })}
      onContextMenu={onContextMenu}
    >
      <Box sx={{ alignItems: "center", display: "flex", flex: 1, gap: 0.75, minWidth: 0 }}>
        {hasChildren ? (
          <Box
            component="button"
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onToggle?.();
            }}
            sx={{ ...buttonReset, borderRadius: 0.5, color: "text.secondary", display: "grid", flexShrink: 0, height: 24, placeItems: "center", width: 20, "&:hover": { bgcolor: "action.hover" } }}
            aria-label={expanded ? "Thu gọn" : "Mở rộng"}
          >
            <ChevronRightIcon
              fontSize="small"
              sx={{ transform: expanded ? "rotate(90deg)" : "none", transition: "transform 0.15s" }}
            />
          </Box>
        ) : (
          <Box component="span" sx={{ flexShrink: 0, width: 20 }} />
        )}
        <Box
          component="button"
          type="button"
          onClick={onSelect}
          aria-selected={selected}
          sx={{
            ...buttonReset,
            alignItems: "center",
            display: "flex",
            flex: 1,
            gap: 0.75,
            minWidth: 0,
            pr: action || onAction ? 3.5 : 0,
            textAlign: "left",
          }}
          title={title ?? label}
        >
          <Box component="span" sx={{ flexShrink: 0 }}>{icon}</Box>
          <Box
            component="span"
            sx={{
              color: selected ? "primary.dark" : "text.primary",
              flex: 1,
              fontWeight: selected ? "fontWeightBold" : "fontWeightMedium",
              minWidth: 0,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {label}
          </Box>
        </Box>
      </Box>
      {action || onAction ? (
        <Box
          className="row-action"
          component="button"
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onAction?.();
          }}
          disabled={actionDisabled}
          sx={{
            ...buttonReset,
            bgcolor: "background.paper",
            borderRadius: 0.5,
            boxShadow: 1,
            color: "text.secondary",
            display: "grid",
            flexShrink: 0,
            height: 24,
            opacity: 0,
            placeItems: "center",
            position: "absolute",
            right: 8,
            top: "50%",
            transform: "translateY(-50%)",
            transition: "opacity 0.15s",
            width: 24,
            "&:hover": { color: "primary.main" },
            "&:disabled": { color: "text.disabled", cursor: "not-allowed" },
          }}
          aria-label={actionLabel}
        >
          {action ?? <AddIcon fontSize="small" />}
        </Box>
      ) : null}
    </Box>
  );
}

type WindowsFolderIconProps = {
  open?: boolean;
  size?: "sm" | "lg";
};

type LearningResourceExplorerCardGridProps = {
  children: ReactNode;
  sx?: SxProps<Theme>;
  contentSx?: SxProps<Theme>;
  onClick?: MouseEventHandler<HTMLDivElement>;
};

export function LearningResourceExplorerCardGrid({
  children,
  sx,
  contentSx,
  onClick,
}: LearningResourceExplorerCardGridProps) {
  return (
    <Box sx={mergeSx({ height: "100%", overflowY: "auto", p: 2, scrollbarGutter: "stable" }, sx)} onClick={onClick}>
      <Box sx={mergeSx({ display: "grid", gap: 2, gridTemplateColumns: "repeat(auto-fill, 210px)" }, contentSx)}>{children}</Box>
    </Box>
  );
}

export function WindowsFolderIcon({ open = false, size = "sm" }: WindowsFolderIconProps) {
  const dimensions = size === "lg" ? { height: 88, width: 96 } : { height: 22, width: 24 };
  const idSuffix = `${size}-${open ? "open" : "closed"}`;

  return (
    <Box component="svg" sx={{ display: "block", flexShrink: 0, ...dimensions }} viewBox="0 0 96 88" aria-hidden="true">
      <defs>
        <linearGradient id={`folder-tab-${idSuffix}`} x1="0" x2="0" y1="12" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffd35c" />
          <stop offset="1" stopColor="#f5aa18" />
        </linearGradient>
        <linearGradient id={`folder-front-${idSuffix}`} x1="0" x2="0" y1="25" y2="82" gradientUnits="userSpaceOnUse">
          <stop stopColor="#ffe892" />
          <stop offset="0.42" stopColor="#ffd664" />
          <stop offset="1" stopColor="#f3b72a" />
        </linearGradient>
        <linearGradient id={`folder-lip-${idSuffix}`} x1="0" x2="0" y1="27" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fff4bd" />
          <stop offset="1" stopColor="#ffd66b" />
        </linearGradient>
        <filter id={`folder-shadow-${idSuffix}`} x="-8%" y="-8%" width="116%" height="120%">
          <feDropShadow dx="0" dy="1.4" stdDeviation="1.2" floodColor="#9a6a05" floodOpacity="0.22" />
        </filter>
      </defs>
      <g filter={`url(#folder-shadow-${idSuffix})`}>
        <path
          d="M7 15.5C7 13.6 8.6 12 10.5 12h25.8c3.3 0 5.1 1.9 7.2 5.2l3.6 5.7H86c2.2 0 4 1.8 4 4V42H7V15.5Z"
          fill={`url(#folder-tab-${idSuffix})`}
        />
        <path
          d={open ? "M4 29C4 26.8 5.8 25 8 25h80.8c2.1 0 3.8 1.8 3.7 4L90.8 77.4C90.7 79.9 88.6 82 86 82H10c-2.6 0-4.7-2-4.8-4.6L4 29Z" : "M4 29C4 26.8 5.8 25 8 25h80c2.2 0 4 1.8 4 4v49c0 2.2-1.8 4-4 4H8c-2.2 0-4-1.8-4-4V29Z"}
          fill={`url(#folder-front-${idSuffix})`}
          stroke="#d49a11"
          strokeWidth="1"
        />
        <path d="M6 29.5C6 28.7 6.7 28 7.5 28h81c.8 0 1.5.7 1.5 1.5V42H6V29.5Z" fill={`url(#folder-lip-${idSuffix})`} opacity="0.92" />
        <path d="M7.5 81.5h81" stroke="#d89d10" strokeWidth="1" opacity="0.65" />
      </g>
    </Box>
  );
}

type ExplorerViewToggleProps = {
  viewMode: ExplorerViewMode;
  onViewModeChange: (mode: ExplorerViewMode) => void;
};

export function ExplorerViewToggle({ viewMode, onViewModeChange }: ExplorerViewToggleProps) {
  const toggleSx = (active: boolean) => ({
    ...buttonReset,
    bgcolor: active ? "info.light" : "transparent",
    color: active ? "primary.main" : "text.secondary",
    display: "grid",
    height: 32,
    placeItems: "center",
    transition: "background-color 0.15s",
    width: 36,
    "&:hover": { bgcolor: active ? "info.light" : "action.hover" },
  });

  return (
    <Box
      sx={{
        alignItems: "center",
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        boxShadow: 1,
        display: "flex",
        height: 32,
        ml: "auto",
        overflow: "hidden",
      }}
    >
      <Box
        component="button"
        type="button"
        title="Dạng lưới"
        aria-pressed={viewMode === "grid"}
        onClick={() => onViewModeChange("grid")}
        sx={{ ...toggleSx(viewMode === "grid"), borderRight: 1, borderColor: "divider" }}
      >
        <GridViewIcon fontSize="small" />
      </Box>
      <Box
        component="button"
        type="button"
        title="Dạng danh sách"
        aria-pressed={viewMode === "list"}
        onClick={() => onViewModeChange("list")}
        sx={toggleSx(viewMode === "list")}
      >
        <ViewListIcon fontSize="small" />
      </Box>
    </Box>
  );
}

type LearningResourceFolderTileProps = {
  icon?: ReactNode;
  label: string;
  open?: boolean;
  selected?: boolean;
  title?: string;
  onClick: () => void;
  onContextMenu?: MouseEventHandler<HTMLButtonElement>;
  onDoubleClick?: () => void;
};

export function LearningResourceFolderTile({
  icon,
  label,
  open = false,
  selected = false,
  title,
  onClick,
  onContextMenu,
  onDoubleClick,
}: LearningResourceFolderTileProps) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      onContextMenu={onContextMenu}
      onDoubleClick={onDoubleClick}
      title={title}
      sx={(theme) => ({
        ...buttonReset,
        alignItems: "center",
        aspectRatio: "1 / 1",
        bgcolor: selected ? alpha(theme.palette.primary.main, 0.08) : "transparent",
        border: 1,
        borderColor: selected ? "primary.main" : "transparent",
        borderRadius: 0.5,
        boxShadow: selected ? `0 0 0 3px ${alpha(theme.palette.primary.main, 0.12)}` : "none",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        overflow: "hidden",
        position: "relative",
        px: 2,
        textAlign: "center",
        transition: "background-color 0.15s",
        width: "100%",
        "&:hover": { bgcolor: selected ? undefined : "action.hover" },
        "&:focus-visible": { outline: `2px solid ${theme.palette.primary.main}` },
      })}
      aria-selected={selected}
    >
      {selected ? (
        <Box
          component="span"
          sx={{ bgcolor: "primary.main", height: "100%", left: 0, position: "absolute", top: 0, width: 4 }}
          aria-hidden="true"
        />
      ) : null}
      <Box
        component="span"
        sx={{ alignItems: "center", display: "flex", justifyContent: "center", left: 0, position: "absolute", right: 0, top: "45%", transform: "translateY(-50%)" }}
      >
        <span>{icon ?? <WindowsFolderIcon size="lg" open={open} />}</span>
      </Box>
      <Box
        component="span"
        sx={{
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: 2,
          bottom: 20,
          color: "text.primary",
          display: "-webkit-box",
          fontWeight: "fontWeightMedium",
          left: 16,
          overflow: "hidden",
          position: "absolute",
          right: 16,
          typography: "body2",
        }}
      >
        {label}
      </Box>
    </Box>
  );
}

type LearningResourceSquareCardProps = {
  actionLabel: string;
  heading: string;
  minutes: number;
  questions: number;
  statusLabel?: string;
  tag: string;
  title: string;
  unit: string;
  onOpen: () => void;
};

export function LearningResourceSquareCard({
  actionLabel,
  heading,
  minutes,
  questions,
  statusLabel = "Chưa sử dụng",
  tag,
  title,
  unit,
  onOpen,
}: LearningResourceSquareCardProps) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onOpen}
      sx={(theme) => ({
        ...buttonReset,
        aspectRatio: "4 / 5",
        bgcolor: "background.paper",
        border: 1,
        borderColor: "divider",
        borderRadius: 1,
        boxShadow: 1,
        display: "flex",
        overflow: "hidden",
        textAlign: "left",
        transition: "all 0.15s",
        width: "100%",
        "&:hover": { bgcolor: "info.light", borderColor: "primary.main" },
        "&:hover .square-card-action": { bgcolor: "primary.dark" },
        "&:focus-visible": { outline: `2px solid ${theme.palette.primary.main}` },
      })}
    >
      <Box component="span" sx={{ display: "flex", flexDirection: "column", height: "100%", width: "100%" }}>
        <Box
          component="span"
          sx={{ bgcolor: "background.default", borderBottom: 1, borderColor: "divider", flexShrink: 0, height: "50%", overflow: "hidden", position: "relative" }}
        >
          <Box
            component="span"
            sx={{
              alignItems: "center",
              bgcolor: "info.light",
              border: 1,
              borderColor: "primary.main",
              borderRadius: 1,
              boxShadow: 1,
              color: "primary.main",
              display: "flex",
              height: 44,
              justifyContent: "center",
              left: 16,
              position: "absolute",
              top: 16,
              width: 32,
            }}
          >
            <Box component="span" sx={{ bgcolor: "background.paper", border: 1, borderColor: "primary.main", borderRadius: 0.5, height: 24, width: 16 }} />
          </Box>
          <Box
            component="span"
            sx={{
              bgcolor: "primary.main",
              borderRadius: "6px 0 0 6px",
              boxShadow: 1,
              color: "primary.contrastText",
              fontWeight: "fontWeightBold",
              position: "absolute",
              px: 1.5,
              py: 0.5,
              right: 0,
              top: 8,
              typography: "caption",
            }}
          >
            {tag}
          </Box>
          <Box
            component="span"
            sx={{ color: "text.primary", left: 24, position: "absolute", right: 24, textAlign: "center", top: 58, typography: "subtitle1" }}
          >
            {heading}
            <br />
            {unit}
          </Box>
          <Box
            component="span"
            sx={{
              alignItems: "center",
              bgcolor: "background.paper",
              borderTop: 1,
              borderColor: "divider",
              bottom: 0,
              color: "text.secondary",
              display: "flex",
              fontWeight: "fontWeightBold",
              gap: 1.5,
              height: 28,
              justifyContent: "center",
              left: 0,
              position: "absolute",
              right: 0,
              typography: "caption",
            }}
          >
            <Box component="span" sx={{ alignItems: "center", display: "inline-flex", gap: 0.5 }}>
              <TimerIcon fontSize="inherit" />
              {minutes} Phút
            </Box>
            <Box component="span" sx={{ bgcolor: "divider", height: 16, width: "1px" }} />
            <span>{questions} Câu</span>
          </Box>
        </Box>
        <Box
          component="span"
          sx={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "space-between", minHeight: 0, px: 2, py: 1.5 }}
        >
          <Box component="span" sx={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "flex-start", minHeight: 0 }}>
            <Box
              component="span"
              sx={(theme) => ({
                alignItems: "center",
                bgcolor: alpha(theme.palette.warning.main, 0.12),
                borderRadius: 1,
                color: "warning.main",
                display: "inline-flex",
                fontWeight: "fontWeightMedium",
                gap: 0.75,
                mb: 1,
                px: 1.25,
                py: 0.5,
                typography: "caption",
                width: "fit-content",
              })}
            >
              <Box component="span" sx={{ border: 3, borderColor: "warning.main", borderRadius: 1, height: 10, width: 10 }} />
              {statusLabel}
            </Box>
            <Box
              component="span"
              sx={{
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
                color: "text.primary",
                display: "-webkit-box",
                fontWeight: "fontWeightMedium",
                overflow: "hidden",
                typography: "body2",
              }}
            >
              {title}
            </Box>
          </Box>
          <Box
            className="square-card-action"
            component="span"
            sx={{
              alignItems: "center",
              bgcolor: "primary.main",
              borderRadius: 1,
              boxShadow: 1,
              color: "primary.contrastText",
              display: "inline-flex",
              fontWeight: "fontWeightBold",
              gap: 1,
              height: 32,
              px: 1.5,
              transition: "background-color 0.15s",
              typography: "body2",
              width: "fit-content",
            }}
          >
            <PlayArrowIcon fontSize="small" />
            {actionLabel}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
