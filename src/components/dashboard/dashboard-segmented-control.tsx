import Box from "@mui/material/Box";

type DashboardSegmentOption = {
  value: string;
  label: string;
};

export function DashboardSegmentedControl({
  onChange,
  options,
  value,
}: {
  options: DashboardSegmentOption[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Box
      sx={{
        alignItems: "center",
        bgcolor: "background.default",
        border: 1,
        borderColor: "divider",
        borderRadius: 1.5,
        display: "inline-flex",
        gap: 0.5,
        p: 0.5,
      }}
    >
      {options.map((option) => {
        const active = option.value === value;

        return (
          <Box
            component="button"
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            sx={{
              bgcolor: active ? "background.paper" : "transparent",
              border: 0,
              borderRadius: 1,
              boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              color: active ? "text.primary" : "text.secondary",
              cursor: "pointer",
              fontFamily: "inherit",
              fontWeight: "fontWeightMedium",
              minHeight: 28,
              px: 1.5,
              position: "relative",
              transition: "all 0.15s",
              typography: "caption",
              whiteSpace: "nowrap",
              "&:hover": { color: "text.primary" },
            }}
          >
            {option.label}
          </Box>
        );
      })}
    </Box>
  );
}
