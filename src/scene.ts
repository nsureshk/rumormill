import * as THREE from 'three';
import * as art from './art';
import { createEdges, createPainter } from './watercolor';
import type { Belief, Link } from './rules';

// The village is one painting cut into layers. Each layer is scaled by its distance, so the
// painting lines up exactly from the resting camera and only comes apart when the camera moves.
const CAMERA_Z = 20;
const VIEW_HEIGHT = 78; // painting units visible top to bottom
const CENTER_Y = 57;
const MIN_HALF_WIDTH = 23; // the four villagers must always fit
const MIN_UNIT = 7.2; // pixels per painting unit, so the villagers' labels never touch
const LABEL_ROOM = 20; // extra pixels of grass under the villagers
const HALF_FOV = Math.tan(THREE.MathUtils.degToRad(15));
const unit = (z: number) => ((CAMERA_Z - z) * 2 * HALF_FOV) / VIEW_HEIGHT;
const at = (x: number, y: number, z: number) => new THREE.Vector3(x * unit(z), (y - CENTER_Y) * unit(z), z);

const SPOTS = [
  { x: -17, y: 28.5, z: 2.2 },
  { x: -5.8, y: 32, z: -0.6 },
  { x: 6, y: 31.2, z: -0.4 },
  { x: 17, y: 28.5, z: 2.4 },
];
const HEAD = 19; // note height above the feet
const BRIDGE_Z = -4;

export function createScene(canvas: HTMLCanvasElement, links: readonly Link[]) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); // the page shows past the painted edge
  const paint = createPainter(renderer);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#f8e6d2', 24, 190); // far washes are paler
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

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
  const clouds = layer(art.clouds(), -70);
  layer(art.mountains(), -55);
  layer(art.hills(), -40);
  layer(art.mist(), -33);
  layer(art.backTown(), -27);
  const backWater = layer(art.backWater(), -20);
  layer(art.midTown(), -13);
  const frontWater = layer(art.frontWater(), -8);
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

  for (const { x, y, z } of SPOTS) place(art.shadow(), x, y, z - 0.01);
  const people = art.people.map((make, i) => place(make(), SPOTS[i].x, SPOTS[i].y, SPOTS[i].z));
  const hopped = people.map(() => -10);

  // Dotted paths show who talks to whom.
  const dotMap = new THREE.CanvasTexture(art.dot().canvas);
  function points(positions: THREE.Vector3[], size: number, color: string, order: number) {
    const material = new THREE.PointsMaterial({ map: dotMap, size, color, transparent: true, depthWrite: false, depthTest: false });
    const mesh = new THREE.Points(new THREE.BufferGeometry().setFromPoints(positions), material);
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  }
  points(
    links.flatMap(([a, b]) => Array.from({ length: 7 }, (_, i) => {
      const t = 0.2 + i * 0.1, A = SPOTS[a], B = SPOTS[b];
      return at(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t - Math.sin(t * Math.PI) * 1.2, A.z + (B.z - A.z) * t);
    })), 0.42, '#fffdf5', 1.7);

  // Drifting lights at many distances fill the air between the layers.
  const random = (from: number, to: number) => from + Math.random() * (to - from);
  const lights = points(Array.from({ length: 46 }, () => at(random(-60, 60), random(24, 66), random(-14, 9))), 0.15, '#fffdf2', 5);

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
  const home = { eye: new THREE.Vector3(0, 0, CAMERA_Z), look: new THREE.Vector3(0, 0, 0) };
  const want = { eye: home.eye.clone(), look: home.look.clone() };
  const eye = home.eye.clone();
  const look = home.look.clone();
  const headOf = (i: number) => at(SPOTS[i].x, SPOTS[i].y + HEAD, SPOTS[i].z + 0.1);

  function moveCamera(point: THREE.Vector3 | null, closer = 0) {
    if (!point || still.matches) {
      want.eye.copy(home.eye);
      want.look.copy(home.look);
      return;
    }
    // Small moves only: everyone's label has to stay in the picture on a phone.
    want.look.set(point.x * 0.12, point.y * 0.05, point.z);
    want.eye.set(point.x * 0.3, point.y * 0.1, CAMERA_Z - closer);
  }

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
    const ease = 1 - Math.exp(-dt * 2.2);
    eye.lerp(want.eye, ease);
    look.lerp(want.look, ease);
    camera.position.copy(eye);
    if (!still.matches) {
      camera.position.x += Math.sin(now * 0.45) * 1.15;
      camera.position.y += Math.sin(now * 0.31) * 0.28;
      clouds.position.x = Math.sin(now * 0.03) * 5;
      backWater.position.x = Math.sin(now * 0.22) * 0.5;
      frontWater.position.x = Math.sin(now * 0.28 + 1) * 0.5;
      lights.position.set(Math.sin(now * 0.2) * 0.8, Math.sin(now * 0.33) * 0.4, 0);
    }
    camera.lookAt(look);

    people.forEach((mesh, i) => {
      const size = unit(SPOTS[i].z);
      const hop = Math.min((now - hopped[i]) / 0.45, 1);
      mesh.position.y = at(0, SPOTS[i].y + (still.matches ? 0 : Math.sin(hop * Math.PI) * 2.4), SPOTS[i].z).y;
      mesh.scale.y = size * (still.matches ? 1 : 1 + Math.sin(now * 2 + i * 1.7) * 0.012);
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

  function addNote(step: number, who: number, from = headOf(who)) {
    const mesh = place(noteArt[step].cut, SPOTS[who].x, SPOTS[who].y + HEAD, SPOTS[who].z + 0.1, 0, 0, noteArt[step].map);
    mesh.renderOrder = 6;
    flying.push({ mesh, from, to: headOf(who), born: now });
  }

  return {
    onFrame(callback: () => void) {
      onFrame = callback;
    },
    /** Villager outline in canvas pixels, for the tap targets. */
    boxOf(i: number) {
      const { x, y, z } = SPOTS[i];
      const toScreen = (p: THREE.Vector3) => {
        p.project(camera);
        return { x: ((p.x + 1) / 2) * canvas.clientWidth, y: ((1 - p.y) / 2) * canvas.clientHeight };
      };
      const a = toScreen(at(x - 5, y + 17, z));
      const b = toScreen(at(x + 5, y, z));
      return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
    },
    /** Shows a case as the player finds it: everyone's belief over their head and the bridge that came true. */
    openCase(beliefs: readonly Belief[], trueStep: number) {
      clearNotes();
      moveCamera(null);
      setBridge(trueStep);
      beliefs.forEach((step, who) => step !== null && addNote(step, who));
    },
    /** A note flies to `who` from another villager, or from off screen. */
    tell(step: number, who: number, from: number | null) {
      addNote(step, who, from === null ? new THREE.Vector3(0, -2.5, CAMERA_Z - 7) : headOf(from));
      moveCamera(headOf(who), 0.6);
    },
    hop(who: number) {
      hopped[who] = now;
    },
    showBridge(step: number) {
      clearNotes();
      setBridge(step);
      moveCamera(at(0, 50, BRIDGE_Z), 1);
    },
    /** Back to before the rumor: no notes, and the bridge still broken. */
    reset() {
      clearNotes();
      setBridge(bridges.length - 1);
      moveCamera(null);
    },
  };
}
