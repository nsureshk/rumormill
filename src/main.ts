import { createScene } from './scene';
import { spread, comesTrue } from './rules';
import { endings, goal, links, rumors, villagers } from './level1';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const prompt = $('#prompt');
const tiles = $('#tiles');
const again = $<HTMLButtonElement>('#again');
const fill = $('#fill');
const count = $('#count');
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const tileButtons = rumors.map((rumor, step) => {
  const button = document.createElement('button');
  button.textContent = rumor;
  button.dataset.step = String(step);
  button.onclick = () => choose(step);
  tiles.append(button);
  return button;
});
const villagerButtons = villagers.map((name, who) => {
  const button = document.createElement('button');
  button.setAttribute('aria-label', `Whisper to ${name}`);
  const label = document.createElement('span');
  label.textContent = name;
  button.append(label);
  button.onclick = () => whisper(who);
  $('#villagers').append(button);
  return button;
});

let chosen: number | null = null;

function choose(step: number | null) {
  chosen = step;
  tileButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === step)));
  prompt.textContent = step === null
    ? 'Pick a rumor to whisper. Everyone here repeats exactly what they hear.'
    : `“The bridge ${rumors[step]}.” Now tap who hears it first.`;
}

function setBelievers(n: number) {
  fill.style.width = `${(n / villagers.length) * 100}%`;
  count.textContent = `${n} of ${villagers.length} believe it`;
}

function lock(locked: boolean) {
  for (const button of [...tileButtons, ...villagerButtons]) button.disabled = locked;
}

async function whisper(who: number) {
  if (chosen === null) {
    prompt.textContent = 'First pick what to say, below.';
    return;
  }
  const step = chosen;
  lock(true);
  fill.dataset.step = String(step);
  let believers = 0;
  for (const [day, told] of spread(links, villagers.map(() => 'gossip' as const), who, step).entries()) {
    prompt.textContent = `Day ${day}: ` + told
      .map(({ who, from }) => `${from === null ? 'you whisper to' : `${villagers[from]} tells`} ${villagers[who]}`)
      .join(', ') + '.';
    for (const { who, from } of told) scene.tell(step, who, from);
    await wait(750);
    for (const { who } of told) scene.hop(who);
    setBelievers((believers += told.length));
    await wait(1050);
  }
  if (comesTrue(believers, villagers.length)) {
    scene.showBridge(step);
    prompt.textContent = endings[step];
  }
  again.textContent = step === goal ? 'Play again' : 'Try another whisper';
  tiles.hidden = true;
  again.hidden = false;
  again.focus({ preventScroll: true });
}

again.onclick = () => {
  scene.reset();
  setBelievers(0);
  tiles.hidden = false;
  again.hidden = true;
  lock(false);
  choose(null);
  tileButtons[0].focus({ preventScroll: true });
};

let scene: ReturnType<typeof createScene>;
try {
  scene = createScene($<HTMLCanvasElement>('canvas'), links);
  scene.onFrame(() => villagerButtons.forEach((button, i) => {
    const box = scene.boxOf(i);
    button.style.transform = `translate(${box.x}px, ${box.y}px)`;
    button.style.width = `${box.width}px`;
    button.style.height = `${box.height}px`;
  }));
  setBelievers(0);
  choose(null);
} catch (error) {
  console.error(error);
  lock(true);
  prompt.textContent = 'This browser can’t draw the village because WebGL is off or unsupported.';
}
