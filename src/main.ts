import { createScene } from './scene';
import { cameTrue, says, spread, type Belief } from './rules';
import { endings, levels, linksFor, rumors, trade, villagers } from './levels';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const title = $('h1');
const prompt = $('#prompt');
const tiles = $('#tiles');
const swap = $<HTMLButtonElement>('#swap');
const next = $<HTMLButtonElement>('#next');
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const list = new Intl.ListFormat('en');

function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

const tileButtons = rumors.map((rumor, step) => {
  const button = add(tiles, 'button', rumor);
  button.dataset.step = String(step);
  button.onclick = () => pick(step);
  return button;
});
const people = villagers.map((name, who) => {
  const button = add($('#villagers'), 'button');
  const slip = add(button, 'span');
  add(slip, 'b', name);
  button.onclick = () => tapVillager(who);
  return { button, slip, kind: add(slip, 'i'), belief: add(slip, 'span') };
});

let index = 0;
let seats: readonly number[] = [];
let chosen: number | null = null;
let trading = false;
let partner: number | null = null; // the first villager tapped in a trade
let playing = false;
let won = false;

const level = () => levels[index];
const links = () => linksFor(level().map, seats);
const swapped = () => seats !== level().seats;

function open(to: number) {
  index = to;
  seats = level().seats;
  $('#level').textContent = `Level ${index + 1} of ${levels.length}`;
  title.textContent = level().request;
  $('#why').textContent = level().why;
  people.forEach(({ kind }, who) => (kind.textContent = level().kinds[who]));
  scene.seat(level().map, seats, false);
  restart();
  prompt.textContent = level().hint;
}

/** Another try. Villagers stay where the player put them. */
function restart() {
  chosen = null;
  playing = won = false;
  for (const { belief } of people) belief.textContent = '';
  scene.reset();
  showBeliefs(villagers.map(() => null));
  prompt.textContent = 'Pick a rumor, then tap who hears it first.';
  show();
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
  next.hidden = true;
  swap.hidden = playing || !level().swap;
  swap.textContent = swapped() ? 'Undo the swap' : trading ? 'Cancel the swap' : 'Swap two villagers';
}

function pick(step: number) {
  chosen = chosen === step ? null : step;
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
  if (chosen === null) prompt.textContent = explain(who);
  else whisper(who, chosen);
}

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
  const kind = level().kinds[who];
  const habit = kind === 'gossip' ? 'Repeats exactly what they hear.'
    : kind === 'hermit' ? 'Believes what they hear, but tells nobody.'
    : rumors.map((rumor, step) => {
      const said = says(kind, step);
      return `Hears ${rumor}, says ${said === null ? 'nothing' : rumors[said]}.`;
    }).join(' ');
  return `${villagers[who]} the ${kind} stands next to ${list.format(neighbors(who).map((i) => villagers[i]))}. ${habit}`;
}

/** The bar follows whichever version has the most believers. */
function showBeliefs(beliefs: readonly Belief[]) {
  const believers = (step: number) => beliefs.filter((belief) => belief === step).length;
  const leading = rumors.reduce((best, _, step) => (believers(step) > believers(best) ? step : best), level().goal);
  $('#fill').dataset.step = String(leading);
  $('#fill').style.width = `${(believers(leading) / villagers.length) * 100}%`;
  $('#count').textContent = `${believers(leading)} of ${villagers.length} believe it’s ${rumors[leading]}`;
}

async function whisper(first: number, said: number) {
  playing = true;
  show();
  const { kinds, goal } = level();
  const beliefs: Belief[] = villagers.map(() => null);
  for (const [day, told] of spread(links(), kinds, first, said).entries()) {
    prompt.textContent = `Day ${day}: ` + told
      .map(({ who, from, step }) => `${from === null ? 'you tell' : `${villagers[from]} tells`} ${villagers[who]} it’s ${rumors[step]}`)
      .join(', ') + '.';
    for (const { who, from, step } of told) scene.tell(step, who, from);
    await wait(750);
    for (const { who, step } of told) {
      scene.hop(who);
      beliefs[who] = step;
      people[who].belief.textContent = rumors[step];
    }
    showBeliefs(beliefs);
    await wait(1050);
  }
  // Say why a rumor stopped early.
  for (const [who, step] of beliefs.entries()) {
    if (step === null || says(kinds[who], step) !== null || neighbors(who).every((i) => beliefs[i] !== null)) continue;
    prompt.textContent = kinds[who] === 'hermit' ? `${villagers[who]} keeps it to themselves.` : `${villagers[who]} has nothing juicier to say.`;
    await wait(2000);
  }
  const result = cameTrue(beliefs);
  won = result === goal;
  if (result !== null) scene.showBridge(result);
  const last = index + 1 === levels.length;
  prompt.textContent = (result === null ? 'Too few people believe the same thing, so no bridge appears.' : endings[result])
    + (won ? (last ? ' That was the last level!' : ' Just what they asked for!') : ` They asked for ${rumors[goal]}.`);
  next.textContent = !won ? 'Try again' : last ? 'Play again from level 1' : 'Next level';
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
  open(0);
} catch (error) {
  console.error(error);
  for (const part of ['#bar', '#tiles', '#villagers']) $(part).hidden = true;
  prompt.textContent = 'This browser can’t draw the village because WebGL is off or unsupported.';
}
