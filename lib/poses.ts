import * as THREE from 'three';
import type { RiggedCharacter } from './rig';

export interface Pose {
  name: string;
  label: string;
  rotations: Record<string, [number, number, number]>;
}

const d = THREE.MathUtils.degToRad;

/** وضعيات جاهزة تُطبق مباشرة على العظام (بالدرجات). */
export const POSES: Pose[] = [
  {
    name: 'tpose',
    label: 'وضعية T',
    rotations: {
      upperArm_L: [0, 0, -90],
      upperArm_R: [0, 0, 90],
      forearm_L: [0, 0, 0],
      forearm_R: [0, 0, 0],
      thigh_L: [0, 0, 0],
      thigh_R: [0, 0, 0],
    },
  },
  {
    name: 'apose',
    label: 'وضعية A',
    rotations: {
      upperArm_L: [0, 0, -35],
      upperArm_R: [0, 0, 35],
      forearm_L: [0, 0, 0],
      forearm_R: [0, 0, 0],
    },
  },
  {
    name: 'hands_on_hips',
    label: 'يد على الخاصرة',
    rotations: {
      upperArm_L: [0, 0, -28],
      upperArm_R: [0, 0, 28],
      forearm_L: [0, 0, 78],
      forearm_R: [0, 0, -78],
      head: [0, 0, 0],
    },
  },
  {
    name: 'ready',
    label: 'استعداد',
    rotations: {
      upperArm_L: [-35, 0, -12],
      upperArm_R: [-35, 0, 12],
      forearm_L: [-45, 0, 0],
      forearm_R: [-45, 0, 0],
      thigh_L: [-8, 0, 0],
      thigh_R: [-8, 0, 0],
      shin_L: [12, 0, 0],
      shin_R: [12, 0, 0],
      chest: [6, 0, 0],
    },
  },
  {
    name: 'look_around',
    label: 'التفاتة',
    rotations: {
      head: [0, 35, 0],
      neck: [0, 15, 0],
      chest: [0, 6, 0],
      upperArm_L: [0, 0, -8],
      upperArm_R: [0, 0, 8],
    },
  },
  {
    name: 'wave_pose',
    label: 'تحية باليد',
    rotations: {
      upperArm_R: [0, 0, 150],
      forearm_R: [0, 0, 25],
      head: [0, 0, 6],
      chest: [0, 0, -4],
    },
  },
];

/** يطبّق وضعية على الشخصية ويوقف أي حركة قيد التشغيل. */
export function applyPose(char: RiggedCharacter, pose: Pose | null): void {
  char.resetPose();
  if (!pose) return;
  for (const [boneName, euler] of Object.entries(pose.rotations)) {
    const bone = char.bones.get(boneName);
    if (!bone) continue;
    bone.rotation.set(d(euler[0]), d(euler[1]), d(euler[2]));
  }
  char.mesh.updateMatrixWorld(true);
}
