import { describe, expect, it } from "vitest";

import type { ChatMessage } from "../api/chat-api";
import { withMyReaction } from "./chat-reactions";

const message = (extra: Partial<ChatMessage>) => ({ id: "m1", reactions: [], myReaction: null, ...extra }) as ChatMessage;

describe("withMyReaction", () => {
  it("adds, moves and removes my reaction, keeping other people's", () => {
    const added = withMyReaction(message({ reactions: [{ emoji: "😂", count: 2 }] }), "👍");
    expect(added).toMatchObject({ myReaction: "👍", reactions: [{ emoji: "😂", count: 2 }, { emoji: "👍", count: 1 }] });

    const moved = withMyReaction(added, "😂");
    expect(moved).toMatchObject({ myReaction: "😂", reactions: [{ emoji: "😂", count: 3 }] });

    const removed = withMyReaction(moved, "");
    expect(removed).toMatchObject({ myReaction: null, reactions: [{ emoji: "😂", count: 2 }] });
  });

  it("leaves the message alone when nothing changes", () => {
    const same = message({ myReaction: "👍", reactions: [{ emoji: "👍", count: 1 }] });
    expect(withMyReaction(same, "👍")).toBe(same);
  });
});
