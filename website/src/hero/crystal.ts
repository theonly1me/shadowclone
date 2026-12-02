import { EdgesGeometry, Group, IcosahedronGeometry, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial } from "three";

export function skillCrystal(): Group {
  const geometry = new IcosahedronGeometry(1.05, 0);
  const crystal = new Mesh(
    geometry,
    new MeshStandardMaterial({ color: 0x9a7bff, flatShading: true, roughness: 0.35, metalness: 0.15, emissive: 0x2a1670 }),
  );
  const edges = new LineSegments(new EdgesGeometry(geometry), new LineBasicMaterial({ color: 0x000000 }));
  const shell = new Mesh(
    new IcosahedronGeometry(1.32, 0),
    new MeshStandardMaterial({ color: 0xb6a2ee, flatShading: true, transparent: true, opacity: 0.12, wireframe: true }),
  );
  const group = new Group();
  group.add(crystal, edges, shell);
  return group;
}
