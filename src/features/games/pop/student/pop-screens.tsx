// Everything a student sees around the maze: waiting, countdown, paused, offline and the result.
import backdropUrl from "@/features/games/assets/logos/pop-backdrop.svg";
import logoUrl from "@/features/games/assets/logos/pop.svg";
import { ClimbHero } from "@/features/games/climb/student/climb-hero";
import type { RoomEndedData, RoomSummary } from "@/features/games/game-types";
import { PopBuddy } from "@/features/games/pop/ui/pop-buddy";
import { POP_MODE, POP_NAME, POP_RULES, POP_SCORE } from "@/features/games/pop/ui/pop-copy";
import { PopRuleIcon } from "@/features/games/pop/ui/pop-rule-icon";
import type { RoomViewState } from "@/features/games/room-state";
import { GameCountdown, GameLobby, GameNotice, GameResult, type GameLook, type NoticeAction } from "@/features/games/ui/game-screens";

const RULES = POP_RULES.map((text, no) => ({ icon: <PopRuleIcon no={no} />, text }));
const plain = (size: number) => <PopBuddy size={size} />;

/** Above the stage of the running game, which is fixed over the page. */
const LOOK: GameLook = { name: POP_NAME, logo: logoUrl, backdrop: `url("${backdropUrl}") 50% 50% / cover`, rules: RULES, hero: <PopBuddy size={112} />, mode: POP_MODE, score: POP_SCORE };

export const PopLobby = ({ state, room, onLeave, onStart }: { state: RoomViewState; room: RoomSummary | undefined; onLeave: () => void; onStart?: () => void }) => <GameLobby look={{ ...LOOK, hero: <ClimbHero plain={plain} /> }} state={state} room={room} onLeave={onLeave} onStart={onStart} />;
export const PopCountdown = ({ state }: { state: RoomViewState }) => <GameCountdown look={LOOK} state={state} />;
/** Over the backdrop, or over the running game when `over` is set. */
export const PopNotice = ({ over = false, title, text, action, secondaryAction }: { over?: boolean; title: string; text: string; action?: NoticeAction; secondaryAction?: NoticeAction }) => <GameNotice look={LOOK} backdrop={!over} title={title} text={text} action={action} secondaryAction={secondaryAction} />;
export const PopResult = ({ ended, onLeave }: { ended: RoomEndedData; onLeave: () => void }) => <GameResult look={LOOK} ended={ended} onLeave={onLeave} />;
