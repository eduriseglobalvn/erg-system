import type { PetClip, PetMood } from "@/features/elearning/student-pet/pet-model";

/** One thing the floating PET does by itself: a gesture, with a line in its speech bubble when it talks. */
export type PetAct = { clip: PetClip; text?: string };
/** student: the given name the PET calls the student by ("" when unknown). name: the PET's own name. */
export type TalkContext = { mood: PetMood; name: string; student: string; dueToday: boolean; streak: number; expToNext: number | null; seeds: number; hour: number };

export const TALK_MS = 6000;
export const PLAY_MS = 3200;
/** Pause between two acts of an idle PET. */
export const ACT_GAP_MS: [number, number] = [7_000, 15_000];
/** Gestures a happy PET plays between its lines. */
const PLAY_CLIPS: PetClip[] = ["wave", "dance", "clap", "jump", "think", "surprised", "cheer", "bow"];

/** "Nguyễn Văn An" is called "An": a Vietnamese given name is the last word. */
export const givenName = (fullName: string | null | undefined) => (fullName ?? "").trim().split(/\s+/).pop() ?? "";

const greeting = (hour: number) => (hour < 11 ? "chào buổi sáng" : hour < 14 ? "trưa rồi, ăn cơm chưa" : hour < 18 ? "chào buổi chiều" : "buổi tối vui nhé");

/** What the PET says by itself right now; its mood decides the whole list. */
export function talkLines(c: TalkContext): PetAct[] {
  const hey = c.student ? `${c.student} ơi` : "Bạn ơi";
  const you = c.student || "bạn";
  if (c.mood === "asleep") return [{ clip: "sleep", text: `Zzz… Mình ngủ đông vì đói lâu quá. ${hey}, nộp 1 bài là mình thức dậy.` }];
  if (c.mood === "sleepy") return [{ clip: "sleep", text: `Zzz… Khuya rồi ${you}, ngủ sớm mai học tiếp nhé.` }];
  if (c.mood === "sad") {
    return [
      { clip: "sad", text: `${hey}, mình buồn vì có bài bị bỏ…` },
      { clip: "comfort", text: `Không sao đâu ${you}. Nộp bài tiếp theo là mình vui lại liền.` },
      { clip: "encourage", text: `${hey}, mình làm bài tiếp theo cùng nhau nhé!` },
    ];
  }
  if (c.mood === "hungry") {
    return [
      { clip: "beg", text: `${hey}, mình đói rồi, cho mình 1 hạt nhé.` },
      { clip: "hungry", text: "Bụng mình kêu ọt ọt rồi nè…" },
      { clip: "beg", text: `Cho mình xin 1 hạt thôi, đi mà ${you}!` },
      { clip: "hungry", text: "Mình đói đến hoa cả mắt rồi." },
      c.seeds > 0 ? { clip: "beg", text: `${hey}, bạn còn ${c.seeds} hạt kìa, cho mình ăn với!` } : { clip: "point", text: `Hết hạt rồi ${you} ơi. Nộp bài đúng hạn là có hạt cho mình đó.` },
    ];
  }
  const lines: PetAct[] = [
    { clip: "wave", text: `${hey}, ${greeting(c.hour)}!` },
    { clip: "talk", text: `${c.name} đây! Hôm nay ${you} học gì thế?` },
    { clip: "encourage", text: `Cố lên ${you}, mình tin ${you} làm được!` },
    { clip: "dance", text: `${hey}, xem mình nhảy nè!` },
    { clip: "bow", text: `Cảm ơn ${you} đã chăm mình.` },
    ...adviceLines(c),
  ];
  if (c.dueToday) lines.push({ clip: "point", text: `${hey}, hôm nay có bài đến hạn, mình làm cùng nhé!` }, { clip: "encourage", text: "Làm bài sớm rồi mình chơi tiếp nha!" });
  if (c.streak >= 2) lines.push({ clip: "clap", text: `Chuỗi ${c.streak} ngày rồi đó ${you}, giữ tiếp nhé!` });
  if (c.expToNext != null) lines.push({ clip: "cheer", text: `Còn ${c.expToNext} EXP nữa là mình lên cấp. Giúp mình với nha!` });
  return lines;
}

/** Study advice, said as a friend would. */
function adviceLines(c: TalkContext): PetAct[] {
  const you = c.student || "bạn";
  return [
    { clip: "think", text: "Làm bài xong nhớ xem lại câu sai, lần sau sẽ nhớ lâu hơn." },
    { clip: "talk", text: `Học 25 phút rồi nghỉ 5 phút cho đỡ mỏi mắt nha ${you}.` },
    { clip: "point", text: "Đọc kỹ đề rồi hãy chọn, đừng vội." },
    { clip: "talk", text: `${you} uống nước chưa? Ngồi thẳng lưng lên nào!` },
    { clip: "yes", text: "Nộp bài đúng hạn là mình có hạt để ăn đó." },
  ];
}

/** What the PET says back when the student taps it. */
export function tapLines(c: TalkContext): PetAct[] {
  if (c.mood !== "happy") return talkLines(c);
  const you = c.student || "bạn";
  return [
    { clip: "surprised", text: `Ơ, ${you} gọi mình à?` },
    { clip: "shy", text: `${you} nhìn mình hoài, ngại quá.` },
    { clip: "wave", text: `${c.name} nghe nè, ${you} nói đi!` },
    { clip: "yes", text: "Mình đây, mình đây!" },
  ];
}

const pick = <T,>(list: readonly T[], random: () => number): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))];

/** The next idle act: a line most of the time, a silent gesture otherwise; an unhappy PET only asks for what it needs. */
export function idleAct(c: TalkContext, random: () => number = Math.random): PetAct {
  if (c.mood !== "happy" || random() < 0.6) return pick(talkLines(c), random);
  return { clip: pick(PLAY_CLIPS, random) };
}

export const tapAct = (c: TalkContext, random: () => number = Math.random): PetAct => pick(tapLines(c), random);

/** "Nói tiếp": another line, never the one just said. */
export function chatAct(c: TalkContext, last: string | undefined, random: () => number = Math.random): PetAct {
  const lines = talkLines(c).filter((l) => l.text !== last);
  return pick(lines.length ? lines : talkLines(c), random);
}
