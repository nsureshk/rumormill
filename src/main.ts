import { createScene } from './scene';
import { cameTrue, fits, says, spread, type Accusation, type Kind } from './rules';
import { cases, endings, links, rumors, villagers } from './cases';
import { accusation, missing, tap, type Column, type Notebook } from './notebook';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const stage = $('#stage');
const title = $('h1');
const prompt = $('#prompt');
const table = $<HTMLTableElement>('#notebook');
const accuse = $<HTMLButtonElement>('#accuse');
const next = $<HTMLButtonElement>('#next');
const fill = $('#fill');
const count = $('#count');

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const INTRO = 'One villager heard it first and told the neighbors. Everyone believes the first version they hear, then passes on their own. Tap a type to see how. Tap a square once to rule it out, twice to choose it.';
const SYMBOLS = { blank: '', out: '✕', chosen: '●' };
const MARKS = { blank: 'blank', out: 'ruled out', chosen: 'chosen' };

function add<K extends keyof HTMLElementTagNameMap>(parent: HTMLElement, tag: K, text = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

const labels = villagers.map((name) => {
  const item = add($('#villagers'), 'li');
  const slip = add(item, 'div');
  add(slip, 'b', name);
  return { item, belief: add(slip, 'span'), kind: add(slip, 'i') };
});

let index = 0;
let notebook: Notebook = [];
let accusations = 0;
let unchanged = false; // since the last wrong accusation
let cells: { who: number; column: Column; button: HTMLButtonElement }[] = [];

const beliefText = (who: number) => {
  const step = cases[index].beliefs[who];
  return step === null ? 'heard nothing' : rumors[step];
};
const truth = () => cameTrue(cases[index].beliefs)!;

function setBelievers(n: number) {
  fill.style.width = `${(n / villagers.length) * 100}%`;
  count.textContent = `${n} of ${villagers.length} believe it’s ${rumors[truth()]}`;
}

function open(to: number) {
  index = to;
  notebook = villagers.map(() => ({}));
  accusations = 0;
  unchanged = false;
  const { beliefs } = cases[index];
  [title.textContent, $('#ending').textContent] = endings[truth()];
  labels.forEach(({ belief, kind }, who) => {
    belief.textContent = beliefText(who);
    kind.textContent = '';
  });
  fill.dataset.step = String(truth());
  setBelievers(beliefs.filter((step) => step === truth()).length);
  prompt.textContent = INTRO;
  buildNotebook();
  table.hidden = accuse.hidden = false;
  next.hidden = true;
  scene.openCase(beliefs, truth());
}

function buildNotebook() {
  const { cast } = cases[index];
  const kinds = [...new Set(cast)];
  const head = table.tHead!.rows[0];
  const body = table.tBodies[0];
  head.replaceChildren();
  body.replaceChildren();
  add(head, 'td');
  for (const kind of kinds) {
    const cell = add(head, 'th');
    cell.scope = 'col';
    const button = add(cell, 'button', `${capital(kind)} ×${cast.filter((k) => k === kind).length}`);
    button.onclick = () => (prompt.textContent = explain(kind));
  }
  add(head, 'th', 'Heard it first').scope = 'col';
  cells = villagers.flatMap((name, who) => {
    const row = add(body, 'tr');
    add(row, 'th', name).scope = 'row';
    return [...kinds, 'first' as const].map((column) => {
      const button = add(add(row, 'td'), 'button');
      button.onclick = () => {
        notebook = tap(notebook, who, column);
        unchanged = false;
        showNotebook();
      };
      return { who, column, button };
    });
  });
  showNotebook();
}

function showNotebook() {
  for (const { who, column, button } of cells) {
    const mark = notebook[who][column] ?? 'blank';
    button.textContent = SYMBOLS[mark];
    button.dataset.mark = mark;
    button.setAttribute('aria-label', `${villagers[who]}, ${column === 'first' ? 'heard it first' : column}: ${MARKS[mark]}`);
  }
  const problem = unchanged ? 'Change your answer to accuse again' : missing(notebook, cases[index].cast);
  accuse.disabled = problem !== null;
  accuse.textContent = problem ?? 'Make your accusation';
}

const explain = (kind: Kind) => `${capital(kind)}: ` + rumors
  .map((rumor, step) => {
    const said = says(kind, step);
    return `${step ? 'Hears' : 'hears'} ${rumor}, says ${said === null ? 'nothing' : rumors[said]}.`;
  })
  .join(' ');

accuse.onclick = () => {
  const answer = accusation(notebook);
  accusations++;
  if (fits(links, cases[index].beliefs, answer)) return solved(answer);
  unchanged = true;
  prompt.textContent = `That isn’t how it happened. Accusations so far: ${accusations}.`;
  showNotebook();
};

/** Plays the accusation out, so the player sees their own answer happen. */
async function solved({ kinds, first }: Accusation) {
  const { beliefs } = cases[index];
  table.hidden = accuse.hidden = true;
  for (const { belief } of labels) belief.textContent = '';
  let believers = 0;
  setBelievers(believers);
  scene.reset();
  const days = spread(links, kinds, first, beliefs[first]!);
  for (const [day, told] of days.entries()) {
    prompt.textContent = `Day ${day}: ` + told
      .map(({ who, from, step }) => `${from === null ? 'a stranger' : villagers[from]} tells ${villagers[who]} it’s ${rumors[step]}`)
      .join(', ') + '.';
    for (const { who, from, step } of told) {
      scene.tell(step, who, from);
      if (from !== null) labels[from].kind.textContent = kinds[from];
    }
    await wait(750);
    for (const { who, step } of told) {
      scene.hop(who);
      labels[who].belief.textContent = beliefText(who);
      if (step === truth()) believers++;
    }
    setBelievers(believers);
    await wait(1050);
  }
  for (const { who, step } of days.flat()) {
    if (says(kinds[who], step) !== null) continue;
    prompt.textContent = `${villagers[who]} has nothing juicier to say.`;
    await wait(2000);
  }
  labels.forEach(({ belief, kind }, who) => {
    belief.textContent = beliefText(who);
    kind.textContent = kinds[who];
  });
  scene.showBridge(truth());
  prompt.textContent = `That’s how it happened. Solved ${accusations === 1 ? 'on your first accusation' : `in ${accusations} accusations`}.`;
  next.textContent = index + 1 < cases.length ? 'Next case' : 'Start again from case 1';
  next.hidden = false;
  next.focus();
}

next.onclick = () => {
  open((index + 1) % cases.length);
  scrollTo(0, 0);
  title.focus();
};

let scene: ReturnType<typeof createScene>;
try {
  scene = createScene($<HTMLCanvasElement>('canvas'), links);
  scene.onFrame(() => labels.forEach(({ item }, i) => {
    const box = scene.boxOf(i);
    const middle = Math.min(Math.max(box.x + box.width / 2, 45), stage.clientWidth - 45); // labels stay on screen
    item.style.transform = `translate(${middle}px, ${box.y}px)`;
    item.style.height = `${box.height}px`;
  }));
  open(0);
} catch (error) {
  console.error(error);
  table.hidden = accuse.hidden = $('#bar').hidden = true;
  prompt.textContent = 'This browser can’t draw the village because WebGL is off or unsupported.';
}
