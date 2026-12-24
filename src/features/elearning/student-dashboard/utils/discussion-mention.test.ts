import { describe, expect, it } from "vitest";

import { applyMention, mentionedIds, suggestMentions, trailingMentionQuery } from "@/features/elearning/student-dashboard/utils/discussion-mention";

const people = [
  { id: "u-bao", name: "Gia Bảo" },
  { id: "u-hanh", name: "Cô Hạnh" },
  { id: "", name: "Minh Anh", self: true },
];

describe("discussion mentions", () => {
  it("reads the @text being typed only at the end of the draft", () => {
    expect(trailingMentionQuery("Nhờ @gia b")).toBe("gia b");
    expect(trailingMentionQuery("@")).toBe("");
    expect(trailingMentionQuery("mail a@b")).toBeNull();
    expect(trailingMentionQuery("@Gia Bảo xong rồi\nxuống dòng")).toBeNull();
  });

  it("suggests by name ignoring case, never the reader", () => {
    expect(suggestMentions("Nhờ @GIA", people).map((person) => person.id)).toEqual(["u-bao"]);
    expect(suggestMentions("@", people).map((person) => person.id)).toEqual(["u-bao", "u-hanh"]);
    expect(suggestMentions("không có a còng", people)).toEqual([]);
  });

  it("completes the name and sends only people still named in the text", () => {
    const text = applyMention("Nhờ @gia", people[0]);
    expect(text).toBe("Nhờ @Gia Bảo ");
    expect(mentionedIds(`${text}và @Minh Anh`, people)).toEqual(["u-bao"]);
    expect(mentionedIds("Nhờ Gia Bảo", people)).toEqual([]);
  });
});
