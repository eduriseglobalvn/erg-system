import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import MenuList from "@mui/material/MenuList";
import Paper from "@mui/material/Paper";
import Popper from "@mui/material/Popper";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { applyMention, suggestMentions, type MentionPerson } from "@/features/elearning/student-dashboard/utils/discussion-mention";
import { ergEnterpriseTokens } from "@/themes/erg-enterprise-tokens";

const { color } = ergEnterpriseTokens;

/** Text with every known "@name" in the primary colour. */
export function MentionText({ people, text }: { people: readonly MentionPerson[]; text: string }) {
  const names = [...new Set(people.map((person) => `@${person.name}`))].sort((a, b) => b.length - a.length);
  if (!names.length || !text.includes("@")) return <>{text}</>;
  const parts: ReactNode[] = [];
  let rest = text;
  while (rest) {
    let at = -1;
    let found = "";
    for (const name of names) {
      const index = rest.indexOf(name);
      if (index >= 0 && (at < 0 || index < at)) {
        at = index;
        found = name;
      }
    }
    if (at < 0) break;
    if (at > 0) parts.push(rest.slice(0, at));
    parts.push(<Box component="span" key={parts.length} sx={{ color: color.primary, fontWeight: "fontWeightBold" }}>{found}</Box>);
    rest = rest.slice(at + found.length);
  }
  if (rest) parts.push(rest);
  return <>{parts}</>;
}

/** A text field that suggests people once the writer types "@"; Enter or a click picks one. */
export function MentionField({ onChange, onSubmit, people, value, ...props }: Omit<TextFieldProps, "onChange" | "onSubmit" | "value"> & {
  onChange: (value: string) => void;
  /** Enter without Shift, when no suggestion is open. */
  onSubmit?: () => void;
  people: readonly MentionPerson[];
  value: string;
}) {
  const anchor = useRef<HTMLDivElement | null>(null);
  const [focused, setFocused] = useState(false);
  const suggestions = focused ? suggestMentions(value, people) : [];

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (suggestions.length) {
      event.preventDefault();
      onChange(applyMention(value, suggestions[0]));
    } else if (onSubmit) {
      event.preventDefault();
      onSubmit();
    }
  }

  return (
    <>
      <TextField
        {...props}
        ref={anchor}
        value={value}
        onBlur={() => setFocused(false)}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onKeyDown={onKeyDown}
      />
      <Popper anchorEl={anchor.current} open={suggestions.length > 0} placement="bottom-start" sx={{ zIndex: "modal" }}>
        <Paper sx={{ borderRadius: `${ergEnterpriseTokens.radius.card}px`, boxShadow: ergEnterpriseTokens.shadow.float, minWidth: 240, my: 0.5 }}>
          <MenuList aria-label="Gợi ý nhắc đến" role="listbox">
          {suggestions.map((person) => (
            // mousedown, not click: the field must keep focus so the list stays open until the pick lands.
            <MenuItem key={person.id} role="option" onMouseDown={(event) => { event.preventDefault(); onChange(applyMention(value, person)); }} sx={{ display: "block" }}>
              <Typography variant="subtitle2">{person.name}</Typography>
              {person.note ? <Typography variant="caption" sx={{ color: color.textMuted }}>{person.note}</Typography> : null}
            </MenuItem>
          ))}
          </MenuList>
        </Paper>
      </Popper>
    </>
  );
}
