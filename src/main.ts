import { createScene } from './scene';
import { cameTrue, says, spread, type Belief, type Kind, type Whisper } from './rules';
import { endings, levels, linksFor, rumors, trade, villagers } from './levels';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const title = $('h1');
const prompt = $('#prompt');
const tiles = $('#tiles');
const swap = $<HTMLButtonElement>('#swap');
const clues = $('#clues');
const rules = $<HTMLDialogElement>('#rules');
const go = $<HTMLButtonElement>('#go');
const next = $<HTMLButtonElement>('#next');
const guessRow = $('#guess');
const log = $<HTMLDetailsElement>('#log');
const SAVED = 'rumor-mill-level';
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const list = new Intl.ListFormat('en');

function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

const KINDS: readonly Kind[] = ['gossip', 'exaggerator', 'liar', 'hermit'];
const ICONS: Record<Kind, string> = {
  gossip: 'M3 8h18M15 2.5 21 8l-6 5.5', // straight on
  exaggerator: 'M1 10h12M8 5l5 5-5 5M19 1.5v8M15 5.5h8', // on, and a bit more
  liar: 'M8 2 3 6.5 8 11M3 6.5h13a4 4 0 0 1 0 8h-4', // turned around
  hermit: 'M7 3l10 10M17 3 7 13', // stops here
};
const icon = (kind: Kind) => `<svg class="icon" viewBox="0 0 24 16" aria-hidden="true"><path d="${ICONS[kind]}"/></svg>`;

/** Sets text with an icon in front of every villager type it mentions. */
function setText(element: HTMLElement, text: string) {
  element.replaceChildren(...text.split(/((?:gossip|exaggerator|liar|hermit)s?)/).map((part) => {
    const kind = KINDS.find((k) => part === k || part === `${k}s`);
    if (!kind) return part;
    const span = document.createElement('span');
    span.className = 'kind';
    span.innerHTML = icon(kind);
    span.append(part);
    return span;
  }));
}

const tileButtons = rumors.map((rumor, step) => {
  const button = add(tiles, 'button', rumor);
  button.dataset.step = String(step);
  button.onclick = () => pick(step);
  return button;
});
for (const rumor of rumors) add($('#rules thead tr'), 'th', rumor).scope = 'col';
for (const kind of KINDS) {
  const row = add($('#rules tbody'), 'tr');
  const head = add(row, 'th');
  head.scope = 'row';
  setText(head, kind);
  rumors.forEach((_, step) => {
    const said = says(kind, step);
    add(row, 'td', said === null ? 'nothing' : rumors[said]).classList.toggle('silent', said === null);
  });
}
$('#help').onclick = () => rules.showModal();

const guessButtons = [...KINDS, null].map((kind) => {
  const button = add(guessRow, 'button');
  if (kind) setText(button, kind);
  else button.textContent = 'Not sure';
  button.onclick = () => {
    guesses[looking!] = kind;
    showKinds();
    prompt.textContent = explain(looking!);
    show();
  };
  return button;
});

const people = villagers.map((name, who) => {
  const button = add($('#villagers'), 'button');
  const slip = add(button, 'span');
  const sign = add(add(slip, 'b', name), 'span');
  button.onclick = () => tapVillager(who);
  return { button, slip, sign, kind: add(slip, 'i'), belief: add(slip, 'span') };
});

let index = 0;
let seats: readonly number[] = [];
let chosen: number | null = null;
let trading = false;
let partner: number | null = null; // the first villager tapped in a trade
let whispers: readonly Whisper[] = []; // handed out, but not spreading yet
let guesses: (Kind | null)[] = []; // pencilled in, on levels that hide the types
let looking: number | null = null; // whose guess the guess buttons set
let last: Belief[] = []; // what everyone believed at the end of the last try
let tries = 0;
let playing = false;
let won = false;

const level = () => levels[index];
const links = () => linksFor(level().map, seats);
const out = () => (level().loose ? [level().loose!, ...whispers] : whispers); // everything spreading from day 0
const most = () => level().whispers ?? 1;
const unused = () => most() - whispers.length;
const count = (n: number) => `${COUNTS[n]} whisper${n === 1 ? '' : 's'}`;
const swapped = () => seats !== level().seats;

function open(to: number) {
  index = to;
  won = false;
  tries = 0;
  last = [];
  log.hidden = true;
  history.replaceState(null, '', `#${to + 1}`);
  try {
    localStorage.setItem(SAVED, String(to + 1));
  } catch {} // storage can be blocked, and then progress just isn't kept
  seats = level().seats;
  $('#level').textContent = `Level ${index + 1} of ${levels.length}`;
  title.textContent = level().request;
  $('#why').textContent = level().why;
  people.forEach(({ button }, who) => (button.hidden = who >= level().kinds.length));
  guesses = level().kinds.map(() => null);
  showKinds();
  showClues();
  scene.seat(level().map, seats, false);
  restart();
  prompt.textContent = level().hint;
}

const COUNTS = ['no', 'one', 'two', 'three', 'four'];

function showClues() {
  const { clues: lines, kinds } = level();
  if (!lines) return;
  const cast = KINDS.map((kind) => ({ kind, n: kinds.filter((k) => k === kind).length })).filter(({ n }) => n);
  setText($('#cast'), `In the village: ${list.format(cast.map(({ kind, n }) => `${COUNTS[n]} ${kind}${n > 1 ? 's' : ''}`))}.`);
  $('#clues ol').replaceChildren();
  for (const line of lines) {
    const button = add(add($('#clues ol'), 'li'), 'button');
    setText(button, line);
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true')); // crossed off
  }
}

/** Shows each villager's type, or the player's guess while it's a secret. */
function showKinds() {
  const secret = level().clues && !won;
  people.forEach(({ sign, kind }, who) => {
    const shown = secret ? guesses[who] : level().kinds[who];
    sign.innerHTML = (shown ? icon(shown) : '') + (secret ? '?' : ''); // the ? stays when the type word is hidden on a phone
    kind.textContent = shown ?? '';
  });
}

/** Another try. Villagers stay where the player put them. */
function restart() {
  chosen = null;
  looking = null;
  playing = won = false;
  whispers = [];
  scene.reset();
  showWhispers();
  prompt.textContent = 'Pick a rumor, then tap who hears it first.';
  show();
}

/** Puts every waiting rumor over its villager, and on the bar. */
function showWhispers() {
  scene.hold(out());
  const beliefs: Belief[] = level().kinds.map((_, who) => out().find((whisper) => whisper.who === who)?.step ?? null);
  people.forEach(({ belief }, who) => {
    const was = beliefs[who] == null ? last[who] : null; // the last try's ending, as evidence, until they're told again
    belief.textContent = beliefs[who] != null ? rumors[beliefs[who]] : was != null ? `was ${rumors[was]}` : '';
    belief.classList.toggle('was', was != null);
  });
  showBeliefs(level().loose ? beliefs : beliefs.map(() => null));
}

function show() {
  tileButtons.forEach((button, step) => {
    button.disabled = playing;
    button.setAttribute('aria-pressed', String(step === chosen));
  });
  people.forEach(({ button }, who) => {
    button.disabled = playing;
    button.classList.toggle('partner', who === partner);
  });
  tiles.hidden = playing;
  clues.hidden = playing || !level().clues; // makes room for the story on a phone
  guessRow.hidden = playing || looking === null;
  if (looking !== null) {
    $('#guess-who').textContent = `Pencil in ${villagers[looking]} as`;
    guessButtons.forEach((button, i) => button.setAttribute('aria-pressed', String((KINDS[i] ?? null) === guesses[looking!])));
  }
  next.hidden = true;
  go.hidden = playing;
  go.disabled = !out().length;
  go.textContent = go.disabled ? `Hand out your ${most() > 1 ? 'whispers' : 'whisper'} first` : unused() ? `Let it spread with ${count(unused())} unused` : 'Let it spread';
  $('#left').hidden = playing;
  $('#left').textContent = unused() ? `You have ${count(unused())}${whispers.length ? ' left' : ''}.` : most() > 1 ? 'Both whispers are ready.' : 'Your whisper is ready.';
  swap.hidden = playing || !level().swap;
  swap.textContent = swapped() ? 'Undo the swap' : trading ? 'Cancel the swap' : 'Swap two villagers';
}

function pick(step: number) {
  chosen = chosen === step ? null : step;
  looking = null; // the next tap whispers, so the guess buttons get out of the way
  trading = false;
  partner = null;
  prompt.textContent = chosen === null
    ? 'Pick a rumor, then tap who hears it first.'
    : `“The bridge is ${rumors[step]}.” Now tap who hears it first.`;
  show();
}

swap.onclick = () => {
  partner = null;
  if (swapped()) {
    seats = level().seats;
    scene.seat(level().map, seats, true);
    prompt.textContent = 'Everyone is back where they started.';
  } else {
    trading = !trading;
    chosen = null;
    prompt.textContent = trading ? 'Tap the two villagers who should trade places.' : 'Nobody moved.';
  }
  show();
};

function tapVillager(who: number) {
  if (trading) return tradeWith(who);
  if (who === level().loose?.who && chosen !== null) prompt.textContent = `${villagers[who]} won’t listen. Tell someone else.`;
  else handOut(who);
}

/** Says what a villager does. If that's hidden, offers the guess buttons for them. */
function consider(who: number) {
  if (level().clues) looking = who;
  prompt.textContent = explain(who);
  show();
}

/** Gives a villager one of the level's whispers, or takes it back. */
function handOut(who: number) {
  let others = whispers.filter((whisper) => whisper.who !== who);
  if (chosen === null) {
    if (others.length === whispers.length) return consider(who);
    whispers = others;
    prompt.textContent = `You take back what you told ${villagers[who]}.`;
  } else {
    if (others.length === most()) {
      if (most() > 1) {
        prompt.textContent = 'Both whispers are used. To take one back, put the rumor down and tap whoever has it.';
        return;
      }
      others = []; // a single whisper moves to whoever was tapped
    }
    whispers = [...others, { who, step: chosen }];
    prompt.textContent = `${villagers[who]} will hear it’s ${rumors[chosen]}. `
      + (unused() ? 'One whisper left.' : `Tap ${villagers[who]} again to take it back, or let it spread.`);
    chosen = null;
  }
  showWhispers();
  show();
}

go.onclick = () => play();

function tradeWith(who: number) {
  if (partner === null || partner === who) {
    partner = partner === who ? null : who;
    prompt.textContent = partner === null ? 'Tap the two villagers who should trade places.' : `Now tap who trades places with ${villagers[who]}.`;
  } else {
    seats = trade(seats, partner, who);
    scene.seat(level().map, seats, true);
    prompt.textContent = `${villagers[partner]} and ${villagers[who]} traded places. Now pick a rumor.`;
    partner = null;
    trading = false;
  }
  show();
}

const neighbors = (who: number) => links().filter((link) => link.includes(who)).map(([a, b]) => (a === who ? b : a));

function explain(who: number) {
  const kind = level().clues ? guesses[who] : level().kinds[who];
  const near = `stands next to ${list.format(neighbors(who).map((i) => villagers[i]))}.`;
  if (!kind) return `${villagers[who]} ${near} No guess yet.`;
  const habit = kind === 'gossip' ? 'Repeats exactly what they hear.'
    : kind === 'hermit' ? 'Believes what they hear, but tells nobody.'
    : rumors.map((rumor, step) => {
      const said = says(kind, step);
      return said === null ? `Can’t top ${rumor}, so tells nobody.` : `Hears ${rumor}, says ${rumors[said]}.`;
    }).join(' ');
  return level().clues ? `If ${villagers[who]} is ${kind === 'exaggerator' ? 'an' : 'a'} ${kind}: ${habit} ${villagers[who]} ${near}` : `${villagers[who]} the ${kind} ${near} ${habit}`;
}

/** The bar follows whichever version has the most believers. */
function showBeliefs(beliefs: readonly Belief[]) {
  const believers = (step: number) => beliefs.filter((belief) => belief === step).length;
  const total = level().kinds.length;
  const leading = rumors.reduce((best, _, step) => (believers(step) > believers(best) ? step : best), level().goal);
  $('#fill').dataset.step = String(leading);
  $('#fill').style.width = `${(believers(leading) / total) * 100}%`;
  $('#count').textContent = `${believers(leading)} of ${total} believe it’s ${rumors[leading]}`;
}

/** Shows a line now, and keeps it in the list of what happened. */
function say(text: string) {
  prompt.textContent = text;
  add(log.querySelector('ol')!, 'li', text);
}

async function play() {
  playing = true;
  tries++;
  show();
  const { kinds, goal, loose } = level();
  const beliefs: Belief[] = kinds.map(() => null);
  scene.hold([]);
  for (const { belief } of people) {
    belief.textContent = '';
    belief.classList.remove('was');
  }
  log.querySelector('ol')!.replaceChildren();
  log.hidden = false;
  showBeliefs(beliefs);
  for (const [day, told] of spread(links(), kinds, out()).entries()) {
    say(`Day ${day}: ` + told
      .map(({ who, from, step }) => from === null && who === loose?.who
        ? `${villagers[who]} says it’s ${rumors[step]}`
        : `${from === null ? 'you tell' : `${villagers[from]} tells`} ${villagers[who]} it’s ${rumors[step]}`)
      .join(', ') + '.');
    for (const { who, from, step } of told) scene.tell(step, who, from);
    await wait(750);
    for (const { who, step } of told) {
      scene.hop(who);
      beliefs[who] = step;
      people[who].belief.textContent = rumors[step];
    }
    showBeliefs(beliefs);
    await wait(1050);
    for (const { who, step, over } of told) {
      if (over === undefined) continue;
      say(`${villagers[who]} hears ${rumors[over]} and ${rumors[step]} on the same day, and believes the juicier one.`);
      await wait(2600);
    }
  }
  // Say why a rumor stopped early.
  for (const [who, step] of beliefs.entries()) {
    if (step === null || says(kinds[who], step) !== null || neighbors(who).every((i) => beliefs[i] !== null)) continue;
    say(level().clues ? `${villagers[who]} says nothing to anyone.` : kinds[who] === 'hermit' ? `${villagers[who]} keeps it to themselves.` : `${villagers[who]} can’t top ${rumors[step]}, so tells nobody.`);
    await wait(2000);
  }
  const result = cameTrue(beliefs);
  won = result === goal;
  last = beliefs;
  if (result !== null) scene.showBridge(result);
  if (won) showKinds();
  const final = index + 1 === levels.length;
  say((result === null ? 'Too few people believe the same thing, so no bridge appears.' : endings[result])
    + (won ? (final ? ' That was the last level!' : ' Just what they asked for!') : ` They asked for ${rumors[goal]}.${unused() ? ` You still had ${count(unused())} left.` : ''}`));
  if (won) prompt.append(tries === 1 ? ' Solved on the first try!' : ` Solved in ${COUNTS[tries] ?? tries} tries.`);
  next.textContent = !won ? 'Try again' : final ? 'Play again from level 1' : 'Next level';
  next.hidden = false;
  next.focus({ preventScroll: true });
}

next.onclick = () => {
  if (!won) {
    restart();
    tileButtons[0].focus({ preventScroll: true });
    return;
  }
  open((index + 1) % levels.length);
  scrollTo(0, 0);
  title.focus();
};

let scene: ReturnType<typeof createScene>;
try {
  scene = createScene($<HTMLCanvasElement>('canvas'));
  scene.onFrame(() => people.forEach(({ button, slip }, i) => {
    const { x, y, width, height } = scene.boxOf(i);
    const middle = x + width / 2;
    button.style.transform = `translate(${x}px, ${y}px)`;
    button.style.width = `${width}px`;
    button.style.height = `${height}px`;
    slip.style.marginLeft = `${Math.min(Math.max(middle, 45), $('#stage').clientWidth - 45) - middle}px`; // names stay on screen
  }));
  let saved = '';
  try {
    saved = localStorage.getItem(SAVED) ?? '';
  } catch {} // blocked storage starts at level 1
  const asked = Number(location.hash.slice(1) || saved); // index.html#7 opens level 7
  open(levels[asked - 1] ? asked - 1 : 0);
} catch (error) {
  console.error(error);
  for (const part of ['#bar', '#tiles', '#villagers', '#go', '#clues']) $(part).hidden = true;
  prompt.textContent = 'This browser can’t draw the village because WebGL is off or unsupported.';
}
