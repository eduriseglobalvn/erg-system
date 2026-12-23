import { scheduleTokens } from "./schedule-cell-sx";

// Do la mau «trung lich», khong dung cho giao vien de khong lan voi o xung dot.
const TONES = Object.entries(scheduleTokens.tones).filter(([key]) => key !== "red").map(([, tone]) => tone);

/** Mau on dinh theo giao vien (hash id), dung chung cho luoi tuan, danh sach loc va popover. */
export function teacherTone(userId?: string | null) {
  if (!userId) return TONES[0];
  let hash = 0;
  for (const char of userId) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}

/**
 * One tone per teacher of a known list, by id order (so it does not move when names or counts change).
 * The hash alone lands several teachers on the same or a look-alike tone; past 7 teachers (the palette) the tones repeat.
 */
export function teacherTonesFor(ids: readonly string[]): typeof teacherTone {
  const order = new Map([...ids].sort().map((id, index) => [id, index]));
  return (userId) => {
    const index = userId ? order.get(userId) : undefined;
    return index === undefined ? teacherTone(userId) : TONES[index % TONES.length];
  };
}

type Timed = { endTime: string; startTime: string };

/**
 * Chia cac tiet trong mot o thanh cum: tiet giao nhau nam chung mot cum (xep canh nhau), cum khac nhau xep doc.
 * shortcut: so sanh theo chuoi hh:mm, du cho gio trong ngay.
 */
export function overlapClusters<T extends Timed>(events: readonly T[]): T[][] {
  const sorted = [...events].sort((a, b) => a.startTime.localeCompare(b.startTime) || a.endTime.localeCompare(b.endTime));
  const clusters: T[][] = [];
  let end = "";
  for (const event of sorted) {
    if (clusters.length && event.startTime < end) {
      clusters[clusters.length - 1].push(event);
      if (event.endTime > end) end = event.endTime;
    } else {
      clusters.push([event]);
      end = event.endTime;
    }
  }
  return clusters;
}

/** Xep tiet vao lan trong tung cum: tiet chi chiem 1 lan, rong = 100/so lan toi da cua cum (khong chia theo tong so tiet trong cum). */
export function overlapLanes<T extends Timed>(events: readonly T[]): { event: T; lane: number; lanes: number }[] {
  return overlapClusters(events).flatMap((cluster) => {
    const ends: string[] = [];
    const placed = cluster.map((event) => {
      let lane = ends.findIndex((end) => end <= event.startTime);
      if (lane < 0) lane = ends.length;
      ends[lane] = event.endTime;
      return { event, lane };
    });
    return placed.map((item) => ({ ...item, lanes: ends.length }));
  });
}

/**
 * overlapLanes capped at `max` lanes: a cluster needing more keeps `max - 1` lanes and folds the rest into "+N" groups
 * (`more`, one per run of overlapping hidden events) drawn in the last lane. A group of one is just shown there.
 */
export function foldedLanes<T extends Timed>(events: readonly T[], max: number): { more: T[][]; shown: { event: T; lane: number; lanes: number }[] } {
  const laid = overlapLanes(events);
  const shown = laid.filter((item) => item.lanes <= max || item.lane < max - 1).map((item) => ({ ...item, lanes: Math.min(item.lanes, max) }));
  const groups = overlapClusters(laid.filter((item) => item.lanes > max && item.lane >= max - 1).map((item) => item.event));
  for (const group of groups) if (group.length === 1) shown.push({ event: group[0], lane: max - 1, lanes: max });
  return { more: groups.filter((group) => group.length > 1), shown };
}
