import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import type { ReactNode } from "react";

import type { DoorState, FirewallActionKind, FirewallTarget, MachineView } from "@/features/games/game-types";
import { hk } from "@/features/games/hack/hack-tokens";
import { HackButton, Panel } from "@/features/games/hack/ui/hack-ui";

const c = hk.color;

export type Act = (kind: FirewallActionKind, extra?: { target?: string; door?: number; item?: number }) => void;
const DOOR_LABEL: Record<DoorState, string> = { EMPTY: "trống", LOCKED: "khóa", STRONG: "khóa chắc", BROKEN: "đã phá" };

type FirewallActionsProps = {
  phone: boolean;
  myId: string;
  machine: MachineView;
  target: FirewallTarget | null;
  serverNow: number;
  locked: boolean;
  onPick: (playerId: string) => void;
  onAct: Act;
};

function Small({ children, onClick, disabled, tone = c.green }: { children: ReactNode; onClick: () => void; disabled?: boolean; tone?: string }) {
  return (
    <ButtonBase
      type="button" onClick={onClick} disabled={disabled}
      sx={{ padding: "6px 12px", border: `1px solid ${disabled ? c.strike : tone}`, borderRadius: `${hk.radius.chip}px`, color: disabled ? c.strike : tone, fontFamily: "inherit", fontSize: hk.fs[14], fontWeight: hk.font.weightBold, "&.Mui-focusVisible": { outline: `2px solid ${c.white}` } }}
    >
      {children}
    </ButtonBase>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box component="section" aria-label={title} sx={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <Box sx={{ color: c.dim, fontSize: hk.fs[12], fontWeight: hk.font.weightBold, letterSpacing: ".08em" }}>{title.toUpperCase()}</Box>
      {children}
    </Box>
  );
}

const Row = ({ children }: { children: ReactNode }) => <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", fontSize: hk.fs[14] }}>{children}</Box>;

/** Every move the server takes from the machine screen; each one opens a question in the LMS player. */
export function FirewallActions({ phone, myId, machine, target, serverNow, locked, onPick, onAct }: FirewallActionsProps) {
  const full = machine.holes.length >= machine.maxHoles;
  // The server lets the oldest hole through when every slot is taken and none has waited long enough.
  const stuck = full && !machine.holes.some((hole) => hole.ready);
  const finaleOpen = serverNow >= machine.finale.opensAt && machine.finale.broken < machine.finale.locks;
  const blocked = locked || full;

  return (
    <Panel component="section" sx={{ margin: phone ? "10px" : "16px", padding: "16px", display: "flex", flexDirection: "column", gap: "18px", overflowY: "auto" }}>
      <HackButton fullWidth disabled={blocked || !machine.canDecode} onClick={() => onAct("DECODE")}>
        {"> GIẢI MÃ CÂU MỚI"}
      </HackButton>
      {full ? <Box role="status" sx={{ color: c.pink, fontSize: hk.fs[14] }}>Máy đủ {machine.maxHoles} lỗ hổng: vá một lỗ trước rồi mới giải mã hay hack tiếp.</Box> : null}

      {machine.holes.length ? (
        <Section title="Lỗ hổng của bạn">
          <Row>
            {machine.holes.map((hole) => (
              <Small key={hole.index} tone={c.red} disabled={locked || !(hole.ready || (stuck && hole.index === 0))} onClick={() => onAct("PATCH", { target: myId, item: hole.index })}>
                Vá lỗ {hole.index + 1}{hole.ready || (stuck && hole.index === 0) ? "" : " · chờ"}
              </Small>
            ))}
          </Row>
        </Section>
      ) : null}

      {target ? (
        <Section title="Hack máy khác">
          <Row>
            {machine.targets.map((t) => (
              <Small key={t.playerId} tone={t.playerId === target.playerId ? c.yellow : c.dim} onClick={() => onPick(t.playerId)}>{t.displayName}</Small>
            ))}
          </Row>
          <Box sx={{ fontSize: hk.fs[14], color: target.shielded ? c.strike : c.text }}>
            {target.displayName} · {target.doors.map((door) => DOOR_LABEL[door]).join(" / ")}{target.holes ? ` · ${target.holes} lỗ hổng` : ""}{target.shielded ? " · đang được che" : ""}
          </Box>
          <Row>
            {target.doors.map((door, index) =>
              door === "LOCKED" || door === "STRONG" ? (
                <Small key={index} tone={door === "STRONG" ? c.green : c.cyan} disabled={blocked || target.shielded} onClick={() => onAct("HACK", { target: target.playerId, door: index })}>
                  Phá khóa {index + 1}
                </Small>
              ) : null,
            )}
            {target.holes ? (
              <Small tone={c.pink} disabled={blocked || target.shielded} onClick={() => onAct("HACK", { target: target.playerId, door: -1, item: 0 })}>Vào lỗ hổng</Small>
            ) : null}
          </Row>
        </Section>
      ) : null}

      <Section title="Giữ điểm">
        <Row>
          <Small tone={c.mint} disabled={locked || !machine.canStore} onClick={() => onAct("STORE")}>Cất kho</Small>
          {machine.thefts.map((theft, index) => (
            <Small key={index} tone={c.yellow} disabled={locked} onClick={() => onAct("RECOVER", { target: myId, item: index })}>
              Đòi lại {theft.amount} từ {theft.byName}
            </Small>
          ))}
        </Row>
      </Section>

      {machine.mates.length ? (
        <Section title="Đồng đội">
          {machine.mates.map((mate) => (
            <Row key={mate.playerId}>
              <Box component="span" sx={{ color: mate.online ? c.text : c.strike }}>{mate.displayName}</Box>
              {mate.holes.filter((hole) => hole.ready).map((hole) => (
                <Small key={hole.index} tone={c.red} disabled={locked} onClick={() => onAct("PATCH", { target: mate.playerId, item: hole.index })}>Vá giúp lỗ {hole.index + 1}</Small>
              ))}
              {mate.thefts ? <Small tone={c.yellow} disabled={locked} onClick={() => onAct("RECOVER", { target: mate.playerId, item: 0 })}>Đòi lại giúp</Small> : null}
            </Row>
          ))}
        </Section>
      ) : null}

      {machine.finale.locks ? (
        <Section title="Máy chủ tổng">
          <Row>
            <Small tone={c.yellow} disabled={blocked || !finaleOpen} onClick={() => onAct("SERVER")}>
              {finaleOpen ? `Hack máy chủ · ${machine.finale.broken}/${machine.finale.locks} khóa đã phá` : "Mở ở 2 phút cuối"}
            </Small>
          </Row>
        </Section>
      ) : null}
    </Panel>
  );
}
