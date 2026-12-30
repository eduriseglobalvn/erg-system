import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";

import { ErgIconButton } from "@/components/erg-mui/erg-actions";
import type { GameSource, GameType, RoomRules } from "@/features/games/game-types";
import { GAMES } from "@/features/games/teacher/game-catalog";
import { GameSheet, GameSheetButton, pill } from "@/features/games/teacher/game-sheet";
import { MinutesInput } from "@/features/games/teacher/minutes-input";
import { clampDuration, DURATION_MAX, DURATION_MIN, kindCounts, type RoomSettings } from "@/features/games/teacher/room-settings";
import { ergEnterpriseTokens as t } from "@/themes/erg-enterprise-tokens";

type SettingsStepProps = {
  game: GameType;
  settings: RoomSettings;
  classes: { id: string; label: string }[];
  /** The picked lessons combined into one. */
  source: GameSource | undefined;
  /** First problem from validateSettings, shown under the form; null when valid. */
  problem: string | null;
  failure: string | null;
  busy: boolean;
  onChange: (next: RoomSettings) => void;
  onBack: () => void;
  onSubmit: () => void;
};

type SwitchKey = "showLeaderboard" | "showSolution" | "allowLateJoin";
const SWITCHES: { key: SwitchKey; label: string; hint: string }[] = [
  { key: "showLeaderboard", label: "Hiện bảng xếp hạng", hint: "Trên máy học sinh trong lúc chơi." },
  { key: "showSolution", label: "Hiện đáp án đúng khi sai", hint: "Kèm lời giải của LMS." },
  { key: "allowLateJoin", label: "Cho vào muộn", hint: "Học sinh vào sau khi ván đã bắt đầu." },
];
const ORDERS: { value: RoomRules["questionOrder"]; label: string }[] = [
  { value: "RANDOM", label: "Ngẫu nhiên" },
  { value: "LESSON", label: "Theo bài" },
  { value: "WRONG_FIRST", label: "Ưu tiên câu sai" },
];

/** What ends the game: always the clock, only the ranking shown differs. */
const ENDING: Record<GameType, string> = {
  CLIMB: "Hết giờ thì ván dừng và hiện top 5 bạn cao nhất.",
  SWING: "Hết giờ thì ván dừng và hiện top 5 bạn leo cao nhất.",
  TOWN: "Hết giờ thì ván dừng và hiện top 5 bạn giàu nhất.",
  DIG: "Hết giờ thì ván dừng và hiện top 5 bạn nhiều điểm nhất.",
  POP: "Hết giờ thì ván dừng và hiện top 5 bạn nhiều điểm nhất.",
  SEA: "Hết giờ thì ván dừng và hiện top 5 bạn nhiều điểm nhất.",
  HACK: "Hết giờ thì ván dừng.",
};
const OWN_RULES: Record<GameType, string> = {
  CLIMB: "Chế độ chơi (đơn, đôi, đội), màn đầu tiên và thời lượng còn đổi được ở phòng chờ, trước khi bấm Bắt đầu.",
  SWING: "Chế độ chơi (đơn, đội) và thời lượng còn đổi được ở phòng chờ, trước khi bấm Bắt đầu.",
  DIG: "Cả lớp giải cùng những màn dò mìn ngược, mỗi bạn một bàn, thi điểm. Thời lượng còn đổi được ở phòng chờ. Trò này chơi trên máy tính.",
  POP: "Lớp chơi theo bàn 3-5 bạn; số bạn mỗi bàn và thời lượng còn đổi được ở phòng chờ, trước khi bấm Bắt đầu. Trò này chơi trên máy tính, bằng bàn phím.",
  SEA: "Ở phòng chờ, thầy cô chọn mỗi phòng 2, 3, 4 hay 5 bạn, đổi chỗ các bạn và thời lượng trước khi bấm Bắt đầu. Trò này chơi trên máy tính.",
  TOWN: "Số bạn mỗi bàn (4 hoặc 3) và thời lượng còn đổi được ở phòng chờ, trước khi bấm Bắt đầu. Nên chơi 15 phút. Trò này chơi trên máy tính.",
  HACK: "Chơi cá nhân hay chia đội (4, 5, 6 bạn) chọn ở phòng chờ, trước khi bấm Bắt đầu.",
};

function Section({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) {
  return (
    <Box component="section">
      <Typography component="h2" variant="h5" sx={{ mb: 1.5 }}>{title}</Typography>
      {children}
      {hint ? <Typography variant="body2" sx={{ mt: children ? 1 : 0, color: "text.secondary" }}>{hint}</Typography> : null}
    </Box>
  );
}

function Choices<V extends string>({ label, accent, value, options, onChange }: { label: string; accent: string; value: V; options: { value: V; label: string; disabled?: boolean }[]; onChange: (value: V) => void }) {
  return (
    <Box role="radiogroup" aria-label={label} sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
      {options.map((option) => {
        const checked = option.value === value;
        return (
          <ButtonBase
            key={option.value}
            role="radio"
            aria-checked={checked}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            sx={{
              flex: 1, minWidth: 120, minHeight: 48, px: 2, py: 1, borderRadius: pill, typography: "subtitle1", opacity: option.disabled ? 0.5 : 1,
              color: checked ? "common.white" : "text.primary", bgcolor: checked ? accent : "background.default",
              "&:hover": { bgcolor: checked ? accent : "divider" }, "&.Mui-focusVisible": { outline: `3px solid ${accent}`, outlineOffset: 2 },
            }}
          >
            {option.label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

/** LMS 3 · Cài đặt phòng (LmsSettings): duration, question set and the room rules. */
export function SettingsStep({ game, settings, classes, source, problem, failure, busy, onChange, onBack, onSubmit }: SettingsStepProps) {
  const set = <K extends keyof RoomSettings>(key: K, value: RoomSettings[K]) => onChange({ ...settings, [key]: value });
  const { name, accent } = GAMES[game];
  const className = classes.find((item) => item.id === settings.classId)?.label;
  const classWrongCount = source?.classWrongCount ?? 0;
  const onlyWrong = settings.questionSet === "CLASS_WRONG";
  const leftOut = kindCounts(source?.filteredByKind).map(({ label, count }) => `${count} câu ${label}`).join(", ") || (source?.filteredCount ? `${source.filteredCount} câu` : "");
  const setHint = onlyWrong
    ? "Chỉ hỏi những câu lớp từng làm sai."
    : `Mọi câu chơi được của các bài đã chọn.${leftOut ? ` ${leftOut} không dùng được trong game.` : ""}${classWrongCount ? "" : " Lớp chưa có câu sai nào."}`;
  const roundSx = { width: 48, height: 48, borderRadius: pill, border: 1, borderColor: "divider", bgcolor: "background.paper", "&:hover": { bgcolor: "background.paper", borderColor: accent, color: accent } };
  return (
    <GameSheet
      game={game}
      title={className ? `Cài đặt phòng cho lớp ${className}` : "Cài đặt phòng"}
      subtitle={["Bước 3/3", source?.classSize ? `${source.classSize} học sinh` : "", source?.title].filter(Boolean).join(" · ")}
      backLabel="Chọn bài khác"
      onBack={onBack}
      footer={
        <>
          {failure ? <Alert severity="error">{failure}</Alert> : (
            <Typography role="status" variant="body2" sx={{ color: "text.secondary" }}>
              {problem ?? <><Typography component="span" variant="h4" sx={{ color: "text.primary" }}>{onlyWrong ? classWrongCount : source?.playableCount} câu</Typography> cho ván {settings.durationMinutes} phút</>}
            </Typography>
          )}
          <GameSheetButton game={game} loading={busy} disabled={problem !== null} onClick={onSubmit}>Tạo phòng và lấy mã</GameSheetButton>
        </>
      }
    >
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" }, columnGap: 6, rowGap: 3 }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <Section title="Chơi trong bao lâu?" hint={`${ENDING[game]} Bấm vào số để gõ, từ ${DURATION_MIN} đến ${DURATION_MAX} phút.`}>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 3, p: 2, borderRadius: `${t.radius.card}px`, bgcolor: "background.default", "& > span": t.type.display, "& > span > span": t.type.pageLead }}>
              <ErgIconButton label="Giảm 1 phút" onClick={() => set("durationMinutes", clampDuration(settings.durationMinutes - 1))} disabled={settings.durationMinutes <= DURATION_MIN} sx={roundSx}><RemoveIcon /></ErgIconButton>
              <MinutesInput variant="h3" value={settings.durationMinutes} onChange={(minutes) => set("durationMinutes", minutes)} />
              <ErgIconButton label="Tăng 1 phút" onClick={() => set("durationMinutes", clampDuration(settings.durationMinutes + 1))} disabled={settings.durationMinutes >= DURATION_MAX} sx={roundSx}><AddIcon /></ErgIconButton>
            </Box>
          </Section>
          <Section title="Dùng câu hỏi nào?" hint={setHint}>
            <Choices label="Bộ câu" accent={accent} value={settings.questionSet} onChange={(value) => set("questionSet", value)} options={[{ value: "ALL", label: "Cả bài" }, { value: "CLASS_WRONG", label: "Câu lớp hay sai", disabled: classWrongCount <= 0 }]} />
          </Section>
          <Section title="Thứ tự câu">
            <Choices label="Thứ tự câu" accent={accent} value={settings.questionOrder} onChange={(value) => set("questionOrder", value)} options={ORDERS} />
          </Section>
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <Section title="Trong lúc chơi">
            <Box sx={{ px: 2, py: 1, borderRadius: `${t.radius.card}px`, bgcolor: "background.default" }}>
              {SWITCHES.map((row) => (
                <Box component="label" key={row.key} sx={{ display: "flex", alignItems: "center", gap: 2, py: 1, cursor: "pointer" }}>
                  <Box component="span" sx={{ flex: 1 }}>
                    <Typography component="span" variant="subtitle1" sx={{ display: "block" }}>{row.label}</Typography>
                    <Typography component="span" variant="body2" sx={{ display: "block", color: "text.secondary" }}>{row.hint}</Typography>
                  </Box>
                  <Switch checked={settings[row.key]} onChange={(_, checked) => set(row.key, checked)} slotProps={{ input: { "aria-label": row.label } }} sx={{ "& .Mui-checked": { color: `${accent} !important` }, "& .Mui-checked + .MuiSwitch-track": { bgcolor: `${accent} !important` } }} />
                </Box>
              ))}
            </Box>
          </Section>
          <Section title={`Luật riêng của ${name}`} hint={OWN_RULES[game]} />
        </Box>
      </Box>
    </GameSheet>
  );
}
