// No graphics code in here: the game, solver and daily generator will all share it.
// shortcut: one whisper and gossips only, add villager types and same-day ties for level 2.

export type Link = readonly [number, number];
export type Told = { who: number; from: number | null }; // from: null is the player's whisper

/** New believers, day by day. Day 0 is the whisper. */
export function spread(links: readonly Link[], whisperTo: number): Told[][] {
  const heard = new Set([whisperTo]);
  const days: Told[][] = [[{ who: whisperTo, from: null }]];
  for (;;) {
    const today: Told[] = [];
    for (const { who: from } of days[days.length - 1]) {
      for (const [a, b] of links) {
        const who = a === from ? b : b === from ? a : -1;
        if (who < 0 || heard.has(who)) continue;
        heard.add(who);
        today.push({ who, from });
      }
    }
    if (!today.length) return days;
    days.push(today);
  }
}

export const comesTrue = (believers: number, total: number) => believers > total / 2;
