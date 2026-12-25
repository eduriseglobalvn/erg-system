import type { PetClip, PetMood } from "@/features/elearning/student-pet/pet-model";

/** One thing the floating PET does by itself: a gesture, with a line in its speech bubble when it talks. */
export type PetAct = { clip: PetClip; text?: string };
export type TalkContext = { mood: PetMood; name: string; dueToday: boolean; streak: number; expToNext: number | null; seeds: number; hour: number };

export const TALK_MS = 5000;
export const PLAY_MS = 3200;
/** Pause between two acts of an idle PET. */
export const ACT_GAP_MS: [number, number] = [7_000, 15_000];
/** Gestures a happy PET plays between its lines. */
const PLAY_CLIPS: PetClip[] = ["wave", "dance", "clap", "jump", "think", "surprised", "cheer", "bow"];

const greeting = (hour: number) => (hour < 11 ? "Chào buổi sáng!" : hour < 14 ? "Trưa rồi, bạn ăn cơm chưa?" : hour < 18 ? "Chào buổi chiều!" : "Buổi tối vui nhé!");

/** Everything the PET may say right now; its mood decides the whole list. */
export function talkLines(c: TalkContext): PetAct[] {
  if (c.mood === "asleep") return [{ clip: "sleep", text: "Zzz… Mình ngủ đông vì đói lâu quá. Nộp 1 bài là mình thức dậy." }];
  if (c.mood === "sleepy") return [{ clip: "sleep", text: "Zzz… Khuya rồi, mai học tiếp nhé." }];
  if (c.mood === "sad") {
    return [
      { clip: "sad", text: "Mình buồn vì có bài bị bỏ." },
      { clip: "comfort", text: "Không sao đâu. Nộp bài tiếp theo là mình vui lại." },
      { clip: "encourage", text: "Mình làm bài tiếp theo cùng nhau nhé!" },
    ];
  }
  if (c.mood === "hungry") {
    return [
      { clip: "beg", text: "Mình đói rồi, cho mình 1 hạt nhé." },
      { clip: "hungry", text: "Bụng mình kêu ọt ọt rồi…" },
      c.seeds > 0 ? { clip: "beg", text: `Bạn còn ${c.seeds} hạt kìa, cho mình ăn với!` } : { clip: "point", text: "Hết hạt rồi. Nộp bài đúng hạn là có hạt cho mình đó." },
    ];
  }
  const lines: PetAct[] = [
    { clip: "wave", text: greeting(c.hour) },
    { clip: "talk", text: `${c.name} đây! Hôm nay bạn học gì thế?` },
    { clip: "encourage", text: "Cố lên, bạn làm được mà!" },
    { clip: "dance", text: "Xem mình nhảy nè!" },
    { clip: "think", text: "Mình đang nghĩ xem hôm nay học gì…" },
    { clip: "bow", text: "Cảm ơn bạn đã chăm mình." },
    { clip: "talk", text: "Làm bài đúng hạn là mình có hạt để ăn đó." },
  ];
  if (c.dueToday) lines.push({ clip: "point", text: "Hôm nay có bài đến hạn, mình làm cùng nhé!" }, { clip: "encourage", text: "Làm bài sớm với mình nhé!" });
  if (c.streak >= 2) lines.push({ clip: "clap", text: `Chuỗi ${c.streak} ngày rồi, giữ tiếp nhé!` });
  if (c.expToNext != null) lines.push({ clip: "cheer", text: `Còn ${c.expToNext} EXP nữa là mình lên cấp!` });
  return lines;
}

/** What the PET says back when the student taps it. */
export function tapLines(c: TalkContext): PetAct[] {
  if (c.mood !== "happy") return talkLines(c);
  return [
    { clip: "surprised", text: "Ơ, bạn gọi mình à?" },
    { clip: "shy", text: "Bạn nhìn mình hoài, ngại quá." },
    { clip: "wave", text: `${c.name} nghe nè!` },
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
