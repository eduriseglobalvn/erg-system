import type { CreateRoomBody, GameSource, GameType, RoomSummary } from "@/features/games/game-types";
import { API_ENDPOINTS } from "@/lib/api/api-endpoints";
import { apiRequest } from "@/lib/api-client";

/** Student: trade the 4-digit code for a room id. 404 wrong code, 403 not in the class. */
export function joinGameRoom(code: string) {
  return apiRequest<{ roomId: string }>(API_ENDPOINTS.games.roomJoin, {
    method: "POST",
    body: JSON.stringify({ code }),
    portal: "elearning",
  });
}

/** The room a teacher has open for the student's class right now, or null. No code: the server looks the class up. */
export async function fetchOpenGameRoom(): Promise<RoomSummary | null> {
  try {
    const { roomId } = await joinGameRoom("");
    return await fetchGameRoom(roomId);
  } catch {
    return null; // nothing open (404), or a problem the code field below reports when used
  }
}

export function fetchGameRoom(roomId: string) {
  return apiRequest<RoomSummary>(API_ENDPOINTS.games.room(roomId), { portal: "elearning" });
}

// Teacher side (lms portal).
const lms = { portal: "lms" } as const;

/** `gameType`: count only the kinds that game plays. With a classId the items also carry classSize and classWrongCount; lastGame is always there. */
export function fetchGameSources(filter: { classId?: string; gameType?: string } = {}) {
  const query = new URLSearchParams(Object.entries(filter).filter(([, value]) => value)).toString();
  return apiRequest<GameSource[]>(query ? `${API_ENDPOINTS.games.sources}?${query}` : API_ENDPOINTS.games.sources, lms);
}

export function createGameRoom(body: CreateRoomBody) {
  return apiRequest<RoomSummary>(API_ENDPOINTS.games.rooms, { ...lms, method: "POST", body: JSON.stringify(body) });
}

/** A match for the teacher alone, with sample questions and machine players; it takes the place of their last one. */
export function openPracticeRoom(gameType: GameType) {
  return apiRequest<RoomSummary>(API_ENDPOINTS.games.practice, { ...lms, method: "POST", body: JSON.stringify({ gameType }) });
}

/** `status` is a comma list (LOBBY,RUNNING,...); omit for every room. */
export function fetchGameRooms(status?: string) {
  return apiRequest<RoomSummary[]>(status ? `${API_ENDPOINTS.games.rooms}?status=${encodeURIComponent(status)}` : API_ENDPOINTS.games.rooms, lms);
}

export function fetchGameRoomAsHost(roomId: string) {
  return apiRequest<RoomSummary>(API_ENDPOINTS.games.room(roomId), lms);
}
