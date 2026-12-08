import * as THREE from 'three';

/** Height of the stand-in in world units, so framing can be derived from it. */
export const MANNEQUIN_HEIGHT = 1.8;

const limb = (radius: number, length: number, mat: THREE.Material) => {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(0.001, length - radius * 2), 6, 14), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

const ball = (radius: number, mat: THREE.Material) => {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

export interface MannequinColors {
  tunic: string;
  cloak: string;
  hair: string;
  skin: string;
}

export function applyMannequinColors(root: THREE.Object3D, colors: MannequinColors) {
  const mats = root.userData.colorMaterials as Record<keyof MannequinColors, THREE.MeshStandardMaterial> | undefined;
  if (!mats) return;
  (Object.keys(mats) as (keyof MannequinColors)[]).forEach((key) => mats[key].color.set(colors[key]));
}

/** A simple wooden artist's mannequin, standing relaxed and facing +Z. Feet rest at y = 0. */
export function buildMannequin(): THREE.Group {
  const wood = new THREE.MeshStandardMaterial({ color: '#e0bd84', roughness: 0.62, metalness: 0 });
  const joint = new THREE.MeshStandardMaterial({ color: '#8a6a3f', roughness: 0.7, metalness: 0 });

  const tunic = new THREE.MeshStandardMaterial({ color: '#e0bd84', roughness: 0.75, metalness: 0 });
  const skin = new THREE.MeshStandardMaterial({ color: '#e0bd84', roughness: 0.6, metalness: 0 });
  const hair = new THREE.MeshStandardMaterial({ color: '#3a2c20', roughness: 0.85, metalness: 0 });
  const cloak = new THREE.MeshStandardMaterial({ color: '#e0bd84', roughness: 0.8, metalness: 0, side: THREE.DoubleSide });

  const root = new THREE.Group();
  root.name = 'studio-mannequin';
  root.userData.colorMaterials = { tunic, skin, hair, cloak };

  const pelvis = limb(0.15, 0.28, wood);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.position.y = 0.95;
  root.add(pelvis);

  const torso = limb(0.17, 0.62, tunic);
  torso.position.y = 1.28;
  root.add(torso);

  const neck = limb(0.05, 0.14, joint);
  neck.position.y = 1.6;
  root.add(neck);

  const head = ball(0.12, skin);
  head.scale.set(0.9, 1.1, 0.95);
  head.position.y = 1.7;
  root.add(head);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.128, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hair);
  hairCap.scale.set(0.9, 1.1, 0.98);
  hairCap.position.set(0, 1.705, -0.006);
  hairCap.castShadow = true;
  root.add(hairCap);

  const cloakMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.95, 1, 1), cloak);
  cloakMesh.position.set(0, 1.08, -0.2);
  cloakMesh.rotation.x = 0.08;
  cloakMesh.castShadow = true;
  root.add(cloakMesh);

  const side = (dir: 1 | -1) => {
    const shoulder = ball(0.06, joint);
    shoulder.position.set(0.24 * dir, 1.5, 0);
    root.add(shoulder);

    const upperArm = limb(0.05, 0.3, tunic);
    upperArm.position.set(0.28 * dir, 1.34, 0);
    upperArm.rotation.z = 0.12 * dir;
    root.add(upperArm);

    const elbow = ball(0.045, joint);
    elbow.position.set(0.31 * dir, 1.18, 0);
    root.add(elbow);

    const forearm = limb(0.042, 0.28, wood);
    forearm.position.set(0.33 * dir, 1.04, 0.02);
    forearm.rotation.z = 0.08 * dir;
    root.add(forearm);

    const hand = ball(0.05, skin);
    hand.scale.set(0.8, 1.2, 0.6);
    hand.position.set(0.345 * dir, 0.86, 0.03);
    root.add(hand);

    const hip = ball(0.07, joint);
    hip.position.set(0.1 * dir, 0.92, 0);
    root.add(hip);

    const thigh = limb(0.075, 0.45, wood);
    thigh.position.set(0.1 * dir, 0.7, 0);
    root.add(thigh);

    const knee = ball(0.058, joint);
    knee.position.set(0.1 * dir, 0.46, 0);
    root.add(knee);

    const shin = limb(0.06, 0.42, wood);
    shin.position.set(0.1 * dir, 0.25, 0);
    root.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.24), joint);
    foot.position.set(0.1 * dir, 0.03, 0.06);
    foot.castShadow = true;
    foot.receiveShadow = true;
    root.add(foot);
  };
  side(1);
  side(-1);

  return root;
}
