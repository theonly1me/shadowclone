import { BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineLoop, Points, PointsMaterial } from "three";

export function orbitPath(radius: number): LineLoop {
  const segments = 120;
  const positions = new Float32Array(segments * 3);
  for (let index = 0; index < segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    positions.set([Math.cos(angle) * radius, -0.05, Math.sin(angle) * radius], index * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  const ring = new LineLoop(geometry, new LineBasicMaterial({ color: 0x9a7bff, transparent: true, opacity: 0.6, depthWrite: false }));
  ring.renderOrder = -1;
  return ring;
}

export function driftField(options: { readonly count: number; readonly spread: number }): Group {
  const positions = new Float32Array(options.count * 3);
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let index = 0; index < options.count; index += 1) {
    const angle = random() * Math.PI * 2;
    const distance = options.spread * (0.35 + random() * 0.75);
    positions.set([Math.cos(angle) * distance, (random() - 0.5) * options.spread * 0.9, Math.sin(angle) * distance], index * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  const group = new Group();
  const points = new Points(geometry, new PointsMaterial({ color: 0xb6a2ee, size: 0.07, transparent: true, opacity: 0.8, depthWrite: false }));
  points.renderOrder = -2;
  group.add(points);
  return group;
}
