import * as THREE from 'three';
export type Solid = 'cube' | 'sphere' | 'torus' | 'cylinder' | 'cone' | 'plane';

let gl: THREE.WebGLRenderer | null = null;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.z = 6;
const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>(undefined, material);
const sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.position.set(3, 4, 5);
scene.add(mesh, sun, new THREE.AmbientLight(0xffffff, 0.6));

const make: Record<Solid, () => THREE.BufferGeometry> = {
  cube: () => new THREE.BoxGeometry(1.5, 1.5, 1.5),
  sphere: () => new THREE.SphereGeometry(1.2, 48, 32),
  torus: () => new THREE.TorusGeometry(0.9, 0.35, 24, 64),
  cylinder: () => new THREE.CylinderGeometry(0.8, 0.8, 1.8, 48),
  cone: () => new THREE.ConeGeometry(1, 1.9, 48),
  plane: () => new THREE.PlaneGeometry(2, 2),
};
const cache = new Map<Solid, THREE.BufferGeometry>();

/** Render satu benda 3D; hasilnya harus langsung disalin ke kanvas 2D. */
export function solid(kind: Solid, color: string, rx: number, ry: number, roughness: number, metalness: number) {
  if (!gl) {
    gl = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    gl.setSize(1024, 1024, false);
  }
  let g = cache.get(kind);
  if (!g) cache.set(kind, (g = make[kind]()));
  mesh.geometry = g;
  material.color.set(color);
  material.roughness = roughness;
  material.metalness = metalness;
  mesh.rotation.set(rx * Math.PI / 180, ry * Math.PI / 180, 0);
  gl.render(scene, camera);
  return gl.domElement;
}
