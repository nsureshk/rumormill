import * as THREE from 'three';
import * as art from './art';
import { createEdges, createPainter } from './watercolor';
import { MAPS, type MapName } from './levels';
import type { Whisper } from './rules';

// The village is one painting cut into layers. Each layer is scaled by its distance, so the
// painting lines up exactly from where the camera sits.
const CAMERA_Z = 20;
const VIEW_HEIGHT = 78; // painting units visible top to bottom
const CENTER_Y = 57;
const MIN_HALF_WIDTH = 23; // the four villagers must always fit
const MIN_UNIT = 7.2; // pixels per painting unit, so the villagers' labels never touch
const LABEL_ROOM = 20; // extra pixels of grass under the villagers
const HALF_FOV = Math.tan(THREE.MathUtils.degToRad(15));
const unit = (z: number) => ((CAMERA_Z - z) * 2 * HALF_FOV) / VIEW_HEIGHT;
const at = (x: number, y: number, z: number) => new THREE.Vector3(x * unit(z), (y - CENTER_Y) * unit(z), z);

type Spot = { x: number; y: number; aside?: number }; // aside: the note floats this far to the side, clear of the label above
const SIX: readonly Spot[] = [{ x: -17, y: 40 }, { x: -17, y: 24, aside: 6.2 }, { x: -5.7, y: 31.5 }, { x: 5.7, y: 31.5 }, { x: 17, y: 40 }, { x: 17, y: 24, aside: -6.2 }];
const SPOTS: Record<MapName, readonly Spot[]> = {
  line: [{ x: -17, y: 28.5 }, { x: -5.8, y: 32 }, { x: 6, y: 31.2 }, { x: 17, y: 28.5 }],
  star: [{ x: -5.7, y: 24.5 }, { x: -17, y: 31 }, { x: 5.8, y: 33 }, { x: 17, y: 30 }], // the middle seat stands in front
  loop: SIX,
  lane: SIX.slice(0, 5),
  bend: [SIX[0], SIX[1], SIX[2], SIX[3], SIX[5]],
  triangle: SIX,
  ring: SIX,
  hook: SIX,
  horseshoe: SIX,
};
const sizeOf = (map: MapName) => (SPOTS[map].length > 4 ? 0.78 : 1);
const depth = (y: number) => 2.6 - y / 100; // nearer villagers overlap those behind
const HEAD = 19; // note height above the feet
const BRIDGE_Z = -4;

export function createScene(canvas: HTMLCanvasElement) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); // the page shows past the painted edge
  const paint = createPainter(renderer);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#f8e6d2', 24, 190); // far washes are paler
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  camera.position.z = CAMERA_Z; // never moves: a drifting background made a player nauseous

  /** Cutouts pivot on (px, py) in painting units, so they can hop, bob and pop from their base. */
  function place(cut: art.Cutout, x: number, y: number, z: number, px = 0, py = 0, map = paint(cut)) {
    const geometry = new THREE.PlaneGeometry(cut.x1 - cut.x0, cut.y1 - cut.y0);
    geometry.translate((cut.x0 + cut.x1) / 2 - px, (cut.y0 + cut.y1) / 2 - py, 0);
    const material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(at(x, y, z));
    mesh.scale.setScalar(unit(z));
    mesh.renderOrder = z;
    scene.add(mesh);
    return mesh;
  }
  const layer = (cut: art.Cutout, z: number) => place(cut, 0, 0, z);

  for (const mesh of [layer(art.sky(), -95), layer(art.sun(), -90)]) mesh.material.fog = false;
  layer(art.clouds(), -70);
  layer(art.mountains(), -55);
  layer(art.hills(), -40);
  layer(art.mist(), -33);
  layer(art.backTown(), -27);
  layer(art.backWater(), -20);
  layer(art.midTown(), -13);
  layer(art.frontWater(), -8);
  layer(art.abutments(), -3.4); // just in front of the bridge, so its ends sit in the ground
  layer(art.nearBank(), -1);
  layer(art.frontBank(), 1.6);
  const left = layer(art.foreground(), 8);
  const right = layer(art.foreground(), 8);
  right.scale.x *= -1;
  right.material.side = THREE.DoubleSide;

  // Bridges share a spot; the one that came true pops up in place of the last.
  const bridges = [...art.bridges, art.brokenBridge].map((make) => {
    const mesh = place(make(), 0, 41, BRIDGE_Z, 0, 41);
    mesh.visible = false;
    return mesh;
  });
  let bridge = bridges[bridges.length - 1];
  bridge.visible = true;
  let bridgeBorn = -10;

  const paths = (Object.keys(MAPS) as MapName[]).map((map) => ({ map, mesh: layer(art.footpath(SPOTS[map], MAPS[map]), 1.7) }));
  let size = 1; // villagers shrink a little when there are six

  const people = art.people.map((make) => {
    const start: Spot = { x: 0, y: 0 };
    const shadow = place(art.shadow(), 0, 0, 2);
    return { shadow, body: place(make(), 0, 0, 2), spot: { ...start }, to: start, hopped: -10 };
  });

  const noteArt = art.notes.map((make) => {
    const cut = make();
    return { cut, map: paint(cut) };
  });
  type Note = { mesh: ReturnType<typeof place>; from: THREE.Vector3; to: THREE.Vector3; born: number };
  let flying: Note[] = [];

  const edges = createEdges();
  scene.add(edges);

  const timer = new THREE.Timer();
  timer.connect(document);
  let now = 0;
  const headOf = ({ to }: (typeof people)[number]) => at(to.x + (to.aside ?? 0), to.y + (to.aside ? 12 : HEAD * size), depth(to.y) + 0.1);

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    edges.material.uniforms.size.value.set(w, h);
    // A short stage shows the bottom of the painting instead of shrinking all of it.
    const height = Math.max((MIN_HALF_WIDTH * 2 * h) / w, Math.min(VIEW_HEIGHT, h / MIN_UNIT));
    const full = Math.max(VIEW_HEIGHT, height);
    const fullHeight = (h * full) / height;
    camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan((HALF_FOV * full) / VIEW_HEIGHT));
    camera.setViewOffset(w, fullHeight, 0, fullHeight - h + LABEL_ROOM, w, h);
    const edge = (height * w) / h / 2;
    left.position.x = -edge * unit(8);
    right.position.x = edge * unit(8);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const pop = (t: number) => (t >= 1 ? 1 : 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2); // overshoots, then settles
  const moving = new THREE.Vector3();
  let onFrame = () => {};

  renderer.setAnimationLoop(() => {
    timer.update();
    const dt = Math.min(Math.max(timer.getDelta(), 0), 0.1);
    now += dt;
    people.forEach(({ body, shadow, spot, to, hopped }, i) => {
      const step = still.matches ? 1 : 1 - Math.exp(-dt * 7); // walks to a new seat
      spot.x += (to.x - spot.x) * step;
      spot.y += (to.y - spot.y) * step;
      const z = depth(spot.y);
      const hop = still.matches ? 0 : Math.sin(Math.min((now - hopped) / 0.45, 1) * Math.PI) * 2.4;
      body.position.copy(at(spot.x, spot.y + hop, z));
      body.scale.set(unit(z) * size, unit(z) * size * (still.matches ? 1 : 1 + Math.sin(now * 2 + i * 1.7) * 0.012), 1);
      body.renderOrder = z;
      shadow.position.copy(at(spot.x, spot.y, z));
      shadow.scale.setScalar(unit(z) * size);
      shadow.renderOrder = z - 0.001;
    });
    for (const { mesh, from, to, born } of flying) {
      const t = still.matches ? 1 : Math.min((now - born) / 0.75, 1);
      const smooth = t * t * (3 - 2 * t);
      mesh.position.copy(moving.lerpVectors(from, to, smooth));
      mesh.position.y += Math.sin(smooth * Math.PI) * 0.7;
    }
    bridge.scale.y = unit(BRIDGE_Z) * (still.matches ? 1 : Math.max(pop((now - bridgeBorn) / 0.6), 0.01));

    renderer.render(scene, camera);
    onFrame();
  });

  function clearNotes() {
    for (const { mesh } of flying) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    flying = [];
  }

  function setBridge(which: number) {
    bridge.visible = false;
    bridge = bridges[which];
    bridge.visible = true;
    bridgeBorn = now;
  }

  function addNote(step: number, who: number, from: THREE.Vector3) {
    const { cut, map } = noteArt[step];
    const to = headOf(people[who]);
    const mesh = place(cut, 0, 0, to.z, 0, 0, map);
    mesh.scale.multiplyScalar(size);
    mesh.renderOrder = 6;
    flying.push({ mesh, from, to, born: now });
  }

  return {
    onFrame(callback: () => void) {
      onFrame = callback;
    },
    /** Villager outline in canvas pixels, for the tap targets. */
    boxOf(i: number) {
      const { x, y } = people[i].spot, z = depth(y);
      const toScreen = (p: THREE.Vector3) => {
        p.project(camera);
        return { x: ((p.x + 1) / 2) * canvas.clientWidth, y: ((1 - p.y) / 2) * canvas.clientHeight };
      };
      const a = toScreen(at(x - 5 * size, y + 17 * size, z));
      const b = toScreen(at(x + 5 * size, y, z));
      return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
    },
    /** Puts each villager in their seat. `walk` lets them get there on foot. */
    seat(map: MapName, seats: readonly number[], walk: boolean) {
      for (const path of paths) path.mesh.visible = path.map === map;
      size = sizeOf(map);
      people.forEach(({ body, shadow }, who) => (body.visible = shadow.visible = seats.includes(who)));
      seats.forEach((who, i) => {
        people[who].to = SPOTS[map][i];
        if (!walk) people[who].spot = { ...SPOTS[map][i] };
      });
    },
    /** A note flies to `who` from another villager, or from off screen. */
    tell(step: number, who: number, from: number | null) {
      addNote(step, who, from === null ? new THREE.Vector3(0, -2.5, CAMERA_Z - 7) : headOf(people[from]));
    },
    /** Shows only these notes, waiting over their villagers. */
    hold(whispers: readonly Whisper[]) {
      clearNotes();
      for (const { who, step } of whispers) addNote(step, who, headOf(people[who]));
    },
    hop(who: number) {
      people[who].hopped = now;
    },
    showBridge(step: number) {
      clearNotes();
      setBridge(step);
    },
    /** Back to before the rumor: no notes, and the bridge still broken. */
    reset() {
      clearNotes();
      setBridge(bridges.length - 1);
    },
  };
}
