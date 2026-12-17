// No graphics code in here: the game and the level tests share it.

export type Link = readonly [number, number];
export type Kind = 'gossip' | 'exaggerator' | 'liar' | 'hermit';
export type Belief = number | null; // a step from 0 straw to 3 gold; null heard nothing
export type Whisper = { who: number; step: number };
/** step is the version `who` hears. `over` is a milder version that reached them the same day. */
export type Told = { who: number; from: number | null; step: number; over?: number };

const JUICIEST = 3;

/** What a villager passes on after hearing `step`. null is silence. */
export function says(kind: Kind, step: number): Belief {
  if (kind === 'liar') return JUICIEST - step;
  if (kind === 'gossip') return step;
  if (kind === 'hermit') return null;
  return step < JUICIEST ? step + 1 : null;
}

/** New believers, day by day. Day 0 is the whispers. First heard wins; on the same day, the juicier version does. */
export function spread(links: readonly Link[], kinds: readonly Kind[], whispers: readonly Whisper[]): Told[][] {
  const heard = new Set(whispers.map(({ who }) => who));
  const days: Told[][] = [whispers.map(({ who, step }) => ({ who, from: null, step }))];
  for (;;) {
    const today: Told[] = [];
    for (const { who: from, step: believed } of days[days.length - 1]) {
      const step = says(kinds[from], believed);
      if (step === null) continue;
      for (const [a, b] of links) {
        const who = a === from ? b : b === from ? a : -1;
        if (who < 0 || heard.has(who)) continue;
        const rival = today.find((told) => told.who === who);
        if (!rival) today.push({ who, from, step });
        else if (step > rival.step) Object.assign(rival, { from, step, over: rival.step });
        else if (step < rival.step) rival.over = step;
      }
    }
    if (!today.length) return days;
    for (const { who } of today) heard.add(who);
    days.push(today);
  }
}

export const comesTrue = (believers: number, total: number) => believers > total / 2;

/** The version more than half the village believes, if there is one. */
export const cameTrue = (beliefs: readonly Belief[]): Belief =>
  beliefs.find((step) => step !== null && comesTrue(beliefs.filter((b) => b === step).length, beliefs.length)) ?? null;
