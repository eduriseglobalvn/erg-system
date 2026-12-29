import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Paper from "@mui/material/Paper";

import { ErgButton } from "@/components/erg-mui/erg-actions";
import { SchoolPanel, SchoolPanelRow } from "@/features/lcms/school-management/components/school-ui";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

export type SetupFact = { label: string; note: string; value: string };
export type SetupTodo = { action: string; key: string; note?: string; onClick: () => void; title: string };
export type SetupCheck = { done: boolean; label: string; onClick: () => void; value: string };

const lineSx = { borderBottom: 1, borderColor: t.color.divider, "&:last-of-type": { borderBottom: 0 } } as const;

/** What the school has, what is still to do, and how complete each part of the setup is. */
export function SchoolSetupOverview({ checks, facts, todos }: { checks: SetupCheck[]; facts: SetupFact[]; todos: SetupTodo[] }) {
  return (
    <>
      <Paper aria-label="Quy mô trường" component="section" sx={{ overflow: "hidden" }} variant="outlined">
        <Box sx={{ bgcolor: t.color.divider, display: "grid", gap: "1px", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: `repeat(${facts.length}, minmax(0, 1fr))` } }}>
          {facts.map((fact) => (
            <Box key={fact.label} sx={{ bgcolor: "background.paper", display: "grid", gap: 0.25, px: 2.25, py: 2 }}>
              <Box sx={{ color: "text.secondary", ...t.type.small }}>{fact.label}</Box>
              <Box sx={{ fontVariantNumeric: "tabular-nums", ...t.type.stat, lineHeight: 1.25 }}>{fact.value}</Box>
              <Box sx={{ color: "text.secondary", ...t.type.note }}>{fact.note}</Box>
            </Box>
          ))}
        </Box>
      </Paper>
      <SchoolPanelRow>
        <SchoolPanel grow="1 1 min(420px, 100%)" title="Việc cần làm">
          {todos.length ? (
            <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
              {todos.map((todo) => (
                <Box component="li" key={todo.key} sx={{ alignItems: "center", display: "flex", gap: 1.5, justifyContent: "space-between", py: 1.25, ...lineSx }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Box sx={{ typography: "subtitle2" }}>{todo.title}</Box>
                    {todo.note ? <Box sx={{ color: "text.secondary", ...t.type.small }}>{todo.note}</Box> : null}
                  </Box>
                  <ErgButton onClick={todo.onClick} size="small" sx={{ flexShrink: 0 }} variant="outlined">{todo.action}</ErgButton>
                </Box>
              ))}
            </Box>
          ) : <Box sx={{ color: "text.secondary", typography: "body2" }}>Không còn việc nào.</Box>}
        </SchoolPanel>
        <SchoolPanel grow="1 1 min(420px, 100%)" title="Mức hoàn tất">
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
            {checks.map((check) => (
              <Box component="li" key={check.label} sx={lineSx}>
                <ButtonBase onClick={check.onClick} sx={{ display: "flex", gap: 1.5, justifyContent: "space-between", minHeight: 48, textAlign: "left", typography: "subtitle2", width: "100%", "&:hover": { color: "primary.main" }, "&:focus-visible": { boxShadow: t.shadow.focus } }}>
                  <span>{check.label}</span>
                  <Box component="span" sx={{ color: check.done ? t.statusTint.success.color : t.statusTint.warning.color, fontVariantNumeric: "tabular-nums" }}>{check.value}</Box>
                </ButtonBase>
              </Box>
            ))}
          </Box>
        </SchoolPanel>
      </SchoolPanelRow>
    </>
  );
}
