import * as THREE from 'three';

/**
 * تعريف مفصل واحد: اسم، والأب، والموضع (بصيغة كسر من طول الشخصية).
 */
export interface JointDef {
  name: string;
  parent: string | null;
  position: [number, number, number];
}

/**
 * هيكل بشري قياسي (24 مفصلًا)، إحداثيات معيارية:
 * - القدمان على y=0 والرأس على y=1
 * - الذراعان على الجانبين (A-pose)
 * - المحور السيني متناظر حول 0
 */
export const HUMANOID_JOINTS: JointDef[] = [
  { name: 'hips', parent: null, position: [0, 0.52, 0] },
  { name: 'spine', parent: 'hips', position: [0, 0.6, 0] },
  { name: 'chest', parent: 'spine', position: [0, 0.7, 0] },
  { name: 'neck', parent: 'chest', position: [0, 0.8, 0] },
  { name: 'head', parent: 'neck', position: [0, 0.87, 0] },
  { name: 'head_end', parent: 'head', position: [0, 1.0, 0] },

  { name: 'shoulder_L', parent: 'chest', position: [-0.09, 0.78, 0] },
  { name: 'upperArm_L', parent: 'shoulder_L', position: [-0.11, 0.64, 0] },
  { name: 'forearm_L', parent: 'upperArm_L', position: [-0.12, 0.5, 0] },
  { name: 'hand_L', parent: 'forearm_L', position: [-0.12, 0.44, 0] },

  { name: 'shoulder_R', parent: 'chest', position: [0.09, 0.78, 0] },
  { name: 'upperArm_R', parent: 'shoulder_R', position: [0.11, 0.64, 0] },
  { name: 'forearm_R', parent: 'upperArm_R', position: [0.12, 0.5, 0] },
  { name: 'hand_R', parent: 'forearm_R', position: [0.12, 0.44, 0] },

  { name: 'thigh_L', parent: 'hips', position: [-0.055, 0.5, 0] },
  { name: 'shin_L', parent: 'thigh_L', position: [-0.06, 0.28, 0] },
  { name: 'foot_L', parent: 'shin_L', position: [-0.06, 0.07, 0] },
  { name: 'toe_L', parent: 'foot_L', position: [-0.06, 0.02, 0.09] },

  { name: 'thigh_R', parent: 'hips', position: [0.055, 0.5, 0] },
  { name: 'shin_R', parent: 'thigh_R', position: [0.06, 0.28, 0] },
  { name: 'foot_R', parent: 'shin_R', position: [0.06, 0.07, 0] },
  { name: 'toe_R', parent: 'foot_R', position: [0.06, 0.02, 0.09] },
];

/** يوفّر مفاصل بمقياس طول معيّن (الرأس = height). */
export function scaledJoints(height: number): JointDef[] {
  return HUMANOID_JOINTS.map((j) => ({
    ...j,
    position: [j.position[0] * height, j.position[1] * height, j.position[2] * height],
  }));
}

/** يضع المفاصل داخل الصندوق المحيط بنموذج ما (لتدريج تلقائي لنماذج مرفوعة). */
export function jointsForBounds(box: THREE.Box3): { joints: JointDef[]; height: number } {
  const size = new THREE.Vector3();
  box.getSize(size);
  const center = new THREE.Vector3();
  box.getCenter(center);
  const height = Math.max(size.y, 1e-4);
  const joints = HUMANOID_JOINTS.map((j) => ({
    ...j,
    position: [
      center.x + j.position[0] * height,
      box.min.y + j.position[1] * height,
      center.z + j.position[2] * height,
    ] as [number, number, number],
  }));
  return { joints, height };
}

function jointPosition(joints: JointDef[], name: string): THREE.Vector3 {
  const j = joints.find((x) => x.name === name);
  if (!j) return new THREE.Vector3();
  return new THREE.Vector3(...j.position);
}

/** يبني العظام (Bone) من تعريف المفاصل. */
export function createSkeleton(joints: JointDef[]): {
  bones: Map<string, THREE.Bone>;
  root: THREE.Bone;
  skeleton: THREE.Skeleton;
} {
  const bones = new Map<string, THREE.Bone>();
  for (const j of joints) {
    const bone = new THREE.Bone();
    bone.name = j.name;
    bones.set(j.name, bone);
  }
  for (const j of joints) {
    const bone = bones.get(j.name)!;
    const pos = jointPosition(joints, j.name);
    if (j.parent) {
      const parent = bones.get(j.parent)!;
      bone.position.copy(pos.sub(jointPosition(joints, j.parent)));
      parent.add(bone);
    } else {
      bone.position.copy(pos);
    }
  }
  const root = bones.get(joints[0].name)!;
  const skeleton = new THREE.Skeleton(Array.from(bones.values()));
  return { bones, root, skeleton };
}

/** أقرب مسافة بين نقطة وقطعة مستقيمة. */
function distanceToSegment(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  tmp: THREE.Vector3,
  ab: THREE.Vector3,
  ap: THREE.Vector3,
): number {
  ab.subVectors(b, a);
  ap.subVectors(p, a);
  const lenSq = Math.max(ab.lengthSq(), 1e-9);
  const t = THREE.MathUtils.clamp(ap.dot(ab) / lenSq, 0, 1);
  tmp.copy(a).addScaledVector(ab, t);
  return tmp.distanceTo(p);
}

/**
 * يحسب أوزان التغطية (Skinning Weights) لكل رأس بناءً على قربه من عظام الهيكل.
 * يشبه المبدأ العام في UniRig / RigNet لكن بأسلوب هندسي بسيط وسريع.
 */
export function applySkinWeights(
  geometry: THREE.BufferGeometry,
  joints: JointDef[],
  maxInfluences = 4,
): void {
  const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
  const count = pos.count;

  const segments = joints.map((j) => {
    const a = jointPosition(joints, j.name);
    const b = j.parent
      ? jointPosition(joints, j.parent)
      : a.clone().add(new THREE.Vector3(0, 0.05, 0));
    return { a, b };
  });

  const indices = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);

  const v = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ap = new THREE.Vector3();
  const scored: { i: number; w: number }[] = [];

  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(pos, i);
    scored.length = 0;
    for (let b = 0; b < segments.length; b++) {
      const d = distanceToSegment(v, segments[b].a, segments[b].b, tmp, ab, ap);
      scored.push({ i: b, w: 1 / (d * d + 1e-6) });
    }
    scored.sort((x, y) => y.w - x.w);
    const top = scored.slice(0, maxInfluences);
    const sum = top.reduce((s, x) => s + x.w, 0) || 1;
    for (let k = 0; k < 4; k++) {
      const idx = i * 4 + k;
      if (k < top.length) {
        indices[idx] = top[k].i;
        weights[idx] = top[k].w / sum;
      } else {
        indices[idx] = 0;
        weights[idx] = 0;
      }
    }
  }

  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
}

/** يعيد هندسة في الفضاء العالمي (تطبّق مصفوفة العالم). */
export function geometryInWorld(mesh: THREE.Object3D): THREE.BufferGeometry {
  mesh.updateWorldMatrix(true, false);
  const geo = (mesh as THREE.Mesh).geometry.clone();
  geo.applyMatrix4(mesh.matrixWorld);
  return geo;
}

export interface RiggedCharacterOptions {
  maxInfluences?: number;
}

/**
 * مغلِّف للشخصية المُهيكلة: الشبكة، العظام، المحرّك (Mixer)، والمقاطع.
 */
export class RiggedCharacter {
  mesh: THREE.SkinnedMesh;
  bones: Map<string, THREE.Bone>;
  skeleton: THREE.Skeleton;
  mixer: THREE.AnimationMixer;
  clips: Record<string, THREE.AnimationClip> = {};
  height: number;
  private initialPose = new Map<string, { pos: THREE.Vector3; quat: THREE.Quaternion }>();
  private currentAction: THREE.AnimationAction | null = null;
  private currentName = '';

  constructor(
    geometry: THREE.BufferGeometry,
    joints: JointDef[],
    height: number,
    clips: Record<string, THREE.AnimationClip>,
    options: RiggedCharacterOptions = {},
  ) {
    this.height = height;
    const { bones, root, skeleton } = createSkeleton(joints);
    this.bones = bones;
    this.skeleton = skeleton;

    applySkinWeights(geometry, joints, options.maxInfluences ?? 4);

    const material = new THREE.MeshStandardMaterial({
      color: 0x8ab4ff,
      roughness: 0.65,
      metalness: 0.05,
    });

    const mesh = new THREE.SkinnedMesh(geometry, material);
    mesh.name = 'character';
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.add(root);
    mesh.updateMatrixWorld(true);
    mesh.bind(skeleton);
    this.mesh = mesh;

    this.mixer = new THREE.AnimationMixer(mesh);
    this.clips = clips;

    for (const [name, bone] of bones) {
      this.initialPose.set(name, { pos: bone.position.clone(), quat: bone.quaternion.clone() });
    }
  }

  setAnimation(name: string | null): void {
    const target = name ?? '';
    if (this.currentAction) {
      this.currentAction.fadeOut(0.2);
      this.currentAction = null;
    }
    this.currentName = target;
    if (target && this.clips[target]) {
      const action = this.mixer.clipAction(this.clips[target]);
      action.reset().fadeIn(0.2).play();
      this.currentAction = action;
    }
  }

  getAnimation(): string {
    return this.currentName;
  }

  resetPose(): void {
    this.setAnimation(null);
    for (const [name, bone] of this.bones) {
      const init = this.initialPose.get(name);
      if (init) {
        bone.position.copy(init.pos);
        bone.quaternion.copy(init.quat);
      }
    }
    this.mesh.updateMatrixWorld(true);
  }

  update(dt: number): void {
    this.mixer.update(dt);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.skeleton.dispose();
  }
}
