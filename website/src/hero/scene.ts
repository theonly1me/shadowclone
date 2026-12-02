import {
  AmbientLight,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { agents, cardAspect, cardCanvas, sharedSkills } from "./cards";
import { driftField, orbitPath } from "./atmosphere";
import { skillCrystal } from "./crystal";
import { pulseProgress, type Timeline } from "./timeline";

type Card = {
  readonly group: Group;
  readonly face: MeshBasicMaterial;
  readonly textures: readonly CanvasTexture[];
  readonly beam: Line;
  readonly pulse: Mesh;
  readonly angle: number;
};

const ringTilt = (17 * Math.PI) / 180;
const ringRadius = 3.9;
const cardHeight = 1.8;
const fieldOfView = 36;
const ringHalfWidth = ringRadius + (cardHeight * cardAspect) / 2;

function texture(canvas: HTMLCanvasElement): CanvasTexture {
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function makeCard(options: { readonly agent: string; readonly index: number }): Card {
  const textures = [null, 0, 1, 2].map((lit) => texture(cardCanvas({ agent: options.agent, lit })));
  const face = new MeshBasicMaterial({ map: textures[0], transparent: true });
  const plane = new PlaneGeometry(cardHeight * cardAspect, cardHeight);
  const shadow = new Mesh(plane, new MeshBasicMaterial({ color: 0x4b2fb0, transparent: true }));
  shadow.position.set(0.09, -0.09, -0.02);
  const group = new Group();
  group.add(shadow, new Mesh(plane, face));
  const beam = new Line(
    new BufferGeometry().setFromPoints([new Vector3(), new Vector3()]),
    new LineBasicMaterial({ color: 0x9a7bff, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  beam.renderOrder = -1;
  const pulse = new Mesh(new PlaneGeometry(0.28, 0.28), new MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }));
  pulse.renderOrder = -1;
  return { group, face, textures, beam, pulse, angle: (options.index / agents.length) * Math.PI * 2 };
}

export type HeroScene = {
  readonly render: (options: { readonly timeline: Timeline; readonly pointerX: number; readonly pointerY: number }) => void;
  readonly resize: (options: { readonly width: number; readonly height: number }) => void;
  readonly dispose: () => void;
};

export function createHeroScene(options: { readonly canvas: HTMLCanvasElement; readonly pixelRatio: number }): HeroScene {
  const renderer = new WebGLRenderer({ canvas: options.canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(options.pixelRatio);
  const scene = new Scene();
  const camera = new PerspectiveCamera(fieldOfView, 1, 0.1, 80);
  camera.position.set(0, 3.6, 10.5);
  camera.lookAt(0, 0, 0);
  scene.add(new AmbientLight(0xffffff, 1.1));
  const light = new DirectionalLight(0xffffff, 2.4);
  light.position.set(3, 5, 6);
  scene.add(light);
  const tilt = new Group();
  tilt.rotation.z = ringTilt;
  scene.add(tilt);
  const world = new Group();
  tilt.add(world);
  const drift = driftField({ count: 140, spread: 6.5 });
  scene.add(drift);
  world.add(orbitPath(ringRadius));
  const crystal = skillCrystal();
  world.add(crystal);
  const cards = agents.map((agent, index) => makeCard({ agent, index }));
  for (const card of cards) world.add(card.beam, card.pulse, card.group);
  const position = new Vector3();
  const facing = new Quaternion();
  const worldTurn = new Quaternion();

  function render(frame: { readonly timeline: Timeline; readonly pointerX: number; readonly pointerY: number }): void {
    const { timeline } = frame;
    world.rotation.y = timeline.spin + frame.pointerX * 0.28;
    tilt.rotation.x = frame.pointerY * 0.1;
    drift.rotation.y = timeline.seconds * 0.03 + frame.pointerX * 0.12;
    crystal.rotation.set(timeline.seconds * 0.21, timeline.seconds * 0.34, 0);
    crystal.scale.setScalar((0.9 + 0.1 * timeline.intro(0)) * (1 + 0.06 * timeline.beat));
    world.updateMatrixWorld();
    world.getWorldQuaternion(worldTurn);
    facing.copy(worldTurn).invert().multiply(camera.quaternion);
    cards.forEach((card, index) => {
      const arrive = timeline.intro(index + 1);
      const radius = ringRadius * arrive;
      position.set(Math.cos(card.angle) * radius, Math.sin(timeline.seconds * 0.7 + index) * 0.16, Math.sin(card.angle) * radius);
      card.group.position.copy(position);
      card.group.scale.setScalar(0.62 + 0.38 * arrive + 0.05 * timeline.glow(index));
      card.group.quaternion.copy(facing);
      card.group.rotateZ(index % 2 ? 0.05 : -0.05);
      card.face.opacity = arrive;
      const lit = timeline.glow(index) > 0.15 ? (timeline.syncs(index) % sharedSkills.length) + 1 : 0;
      const map = card.textures[lit] ?? card.textures[0];
      if (card.face.map !== map) card.face.map = map ?? null;
      card.beam.geometry.setFromPoints([new Vector3(), position]);
      const along = pulseProgress({ timeline, index });
      card.pulse.visible = along !== null;
      card.pulse.position.copy(position).multiplyScalar(along ?? 0);
      card.pulse.quaternion.copy(facing);
      card.pulse.rotateZ(Math.PI / 4);
    });
    renderer.render(scene, camera);
  }

  return {
    render,
    resize: (size) => {
      renderer.setSize(size.width, size.height, false);
      camera.aspect = size.width / Math.max(size.height, 1);
      const halfView = Math.tan(((fieldOfView / 2) * Math.PI) / 180) * Math.min(camera.aspect, 1.6);
      const distance = Math.max(8.5, (ringHalfWidth / halfView) * 0.98);
      camera.position.set(0, distance * 0.34, distance);
      camera.lookAt(0, -0.2, 0);
      camera.updateProjectionMatrix();
    },
    dispose: () => {
      for (const card of cards) for (const map of card.textures) map.dispose();
      renderer.dispose();
    },
  };
}
