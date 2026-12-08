import * as THREE from 'three';

type Euler = [number, number, number];

const deg = THREE.MathUtils.degToRad;

/** مسار دوران (Quaternion) لعظم معيّن من زوايا أويلر (بالدرجات). */
function quatTrack(bone: string, times: number[], eulers: Euler[]): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const [x, y, z] of eulers) {
    q.setFromEuler(e.set(deg(x), deg(y), deg(z)));
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values);
}

/** مسار موضح (Vector) لعظم معيّن. */
function vecTrack(bone: string, times: number[], positions: [number, number, number][]): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (const p of positions) values.push(p[0], p[1], p[2]);
  return new THREE.VectorKeyframeTrack(`${bone}.position`, times, values);
}

const HIPS_Y = 1.04;

export interface AnimationDef {
  name: string;
  label: string;
  clip: THREE.AnimationClip;
}

/** يبني مكتبة الحركات الإجرائية للهيكل البشري المعياري. */
export function buildAnimationClips(): Record<string, THREE.AnimationClip> {
  const clips: Record<string, THREE.AnimationClip> = {};

  // ─────────────────────── تغيّر خفيف (Idle) ───────────────────────
  {
    const t = [0, 1, 2, 3, 4];
    clips.idle = new THREE.AnimationClip('idle', 4, [
      quatTrack('chest', t, [[0, 0, 0], [2.5, 0, 0], [0, 0, 0], [2.5, 0, 0], [0, 0, 0]]),
      quatTrack('chest', t, [[0, 0, 0], [0, 0, 0.6], [0, 0, 0], [0, 0, -0.6], [0, 0, 0]]),
      quatTrack('upperArm_L', t, [[0, 0, -2], [0, 0, -4], [0, 0, -2], [0, 0, -4], [0, 0, -2]]),
      quatTrack('upperArm_R', t, [[0, 0, 2], [0, 0, 4], [0, 0, 2], [0, 0, 4], [0, 0, 2]]),
      quatTrack('head', t, [[0, 0, 0], [0, 6, 0], [0, 0, 0], [0, -6, 0], [0, 0, 0]]),
      vecTrack('hips', t, [
        [0, HIPS_Y, 0],
        [0, HIPS_Y + 0.005, 0],
        [0, HIPS_Y, 0],
        [0, HIPS_Y + 0.005, 0],
        [0, HIPS_Y, 0],
      ]),
    ]);
  }

  // ─────────────────────── مشية (Walk) ───────────────────────
  {
    const t = [0, 0.25, 0.5, 0.75, 1];
    clips.walk = new THREE.AnimationClip('walk', 1, [
      quatTrack('thigh_L', t, [[28, 0, 0], [0, 0, 0], [-28, 0, 0], [0, 0, 0], [28, 0, 0]]),
      quatTrack('thigh_R', t, [[-28, 0, 0], [0, 0, 0], [28, 0, 0], [0, 0, 0], [-28, 0, 0]]),
      quatTrack('shin_L', t, [[5, 0, 0], [18, 0, 0], [6, 0, 0], [40, 0, 0], [5, 0, 0]]),
      quatTrack('shin_R', t, [[6, 0, 0], [40, 0, 0], [5, 0, 0], [18, 0, 0], [6, 0, 0]]),
      quatTrack('upperArm_L', t, [[-18, 0, 0], [0, 0, 0], [18, 0, 0], [0, 0, 0], [-18, 0, 0]]),
      quatTrack('upperArm_R', t, [[18, 0, 0], [0, 0, 0], [-18, 0, 0], [0, 0, 0], [18, 0, 0]]),
      quatTrack('forearm_L', t, [[-10, 0, 0], [0, 0, 0], [-10, 0, 0], [0, 0, 0], [-10, 0, 0]]),
      quatTrack('forearm_R', t, [[-10, 0, 0], [0, 0, 0], [-10, 0, 0], [0, 0, 0], [-10, 0, 0]]),
      quatTrack('chest', t, [[3, 0, 0], [3, 0, 0], [3, 0, 0], [3, 0, 0], [3, 0, 0]]),
      vecTrack('hips', t, [
        [0, HIPS_Y, 0],
        [0, HIPS_Y - 0.02, 0],
        [0, HIPS_Y, 0],
        [0, HIPS_Y - 0.02, 0],
        [0, HIPS_Y, 0],
      ]),
    ]);
  }

  // ─────────────────────── تلويحة (Wave) ───────────────────────
  {
    const t = [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4];
    clips.wave = new THREE.AnimationClip('wave', 2.4, [
      quatTrack('upperArm_R', t, [
        [0, 0, 2], [0, 0, -140], [0, 0, -155], [0, 0, -140], [0, 0, -155], [0, 0, -140], [0, 0, 2],
      ]),
      quatTrack('forearm_R', t, [
        [0, 0, 0], [0, 0, -25], [0, 0, 25], [0, 0, -25], [0, 0, 25], [0, 0, -25], [0, 0, 0],
      ]),
      quatTrack('head', t, [
        [0, 0, 0], [0, 0, 8], [0, 0, 10], [0, 0, 8], [0, 0, 10], [0, 0, 8], [0, 0, 0],
      ]),
      quatTrack('chest', t, [
        [0, 0, 0], [0, 0, 4], [0, 0, 5], [0, 0, 4], [0, 0, 5], [0, 0, 4], [0, 0, 0],
      ]),
    ]);
  }

  // ─────────────────────── قفزة (Jump) ───────────────────────
  {
    const t = [0, 0.2, 0.5, 0.8, 1.2];
    clips.jump = new THREE.AnimationClip('jump', 1.2, [
      vecTrack('hips', t, [
        [0, HIPS_Y, 0],
        [0, HIPS_Y - 0.14, 0],
        [0, HIPS_Y + 0.34, 0],
        [0, HIPS_Y - 0.05, 0],
        [0, HIPS_Y, 0],
      ]),
      quatTrack('thigh_L', t, [[0, 0, 0], [45, 0, 0], [-25, 0, 0], [35, 0, 0], [0, 0, 0]]),
      quatTrack('thigh_R', t, [[0, 0, 0], [45, 0, 0], [-25, 0, 0], [35, 0, 0], [0, 0, 0]]),
      quatTrack('shin_L', t, [[0, 0, 0], [70, 0, 0], [-12, 0, 0], [50, 0, 0], [0, 0, 0]]),
      quatTrack('shin_R', t, [[0, 0, 0], [70, 0, 0], [-12, 0, 0], [50, 0, 0], [0, 0, 0]]),
      quatTrack('upperArm_L', t, [[0, 0, -5], [0, 0, 45], [0, 0, -50], [0, 0, 45], [0, 0, -5]]),
      quatTrack('upperArm_R', t, [[0, 0, 5], [0, 0, -45], [0, 0, 50], [0, 0, -45], [0, 0, 5]]),
      quatTrack('chest', t, [[0, 0, 0], [8, 0, 0], [-8, 0, 0], [5, 0, 0], [0, 0, 0]]),
    ]);
  }

  // ─────────────────────── رقصة (Dance) ───────────────────────
  {
    const t = [0, 0.75, 1.5, 2.25, 3];
    clips.dance = new THREE.AnimationClip('dance', 3, [
      quatTrack('hips', t, [
        [0, 0, 0], [0, 18, 0], [0, 0, 0], [0, -18, 0], [0, 0, 0],
      ]),
      vecTrack('hips', t, [
        [0, HIPS_Y, 0],
        [0, HIPS_Y - 0.04, 0],
        [0, HIPS_Y + 0.06, 0],
        [0, HIPS_Y - 0.04, 0],
        [0, HIPS_Y, 0],
      ]),
      quatTrack('upperArm_L', t, [[0, 0, -30], [0, 0, -70], [0, 0, -30], [0, 0, -70], [0, 0, -30]]),
      quatTrack('upperArm_R', t, [[0, 0, 30], [0, 0, 70], [0, 0, 30], [0, 0, 70], [0, 0, 30]]),
      quatTrack('forearm_L', t, [[0, 0, -20], [0, 0, -50], [0, 0, -20], [0, 0, -50], [0, 0, -20]]),
      quatTrack('forearm_R', t, [[0, 0, 20], [0, 0, 50], [0, 0, 20], [0, 0, 50], [0, 0, 20]]),
      quatTrack('thigh_L', t, [[12, 0, 0], [-12, 0, 0], [12, 0, 0], [-12, 0, 0], [12, 0, 0]]),
      quatTrack('thigh_R', t, [[-12, 0, 0], [12, 0, 0], [-12, 0, 0], [12, 0, 0], [-12, 0, 0]]),
      quatTrack('head', t, [[0, 0, 0], [0, 0, 12], [0, 0, 0], [0, 0, -12], [0, 0, 0]]),
      quatTrack('chest', t, [[0, 0, 0], [0, 0, -6], [0, 0, 0], [0, 0, 6], [0, 0, 0]]),
    ]);
  }

  // ─────────────────────── استرخاء / جلوس (Sit) ───────────────────────
  {
    const t = [0, 0.6, 1.2];
    clips.sit = new THREE.AnimationClip('sit', 1.2, [
      vecTrack('hips', t, [[0, HIPS_Y, 0], [0, HIPS_Y - 0.45, 0], [0, HIPS_Y - 0.45, 0]]),
      quatTrack('thigh_L', t, [[0, 0, 0], [-85, 0, 0], [-85, 0, 0]]),
      quatTrack('thigh_R', t, [[0, 0, 0], [-85, 0, 0], [-85, 0, 0]]),
      quatTrack('shin_L', t, [[0, 0, 0], [95, 0, 0], [95, 0, 0]]),
      quatTrack('shin_R', t, [[0, 0, 0], [95, 0, 0], [95, 0, 0]]),
      quatTrack('upperArm_L', t, [[0, 0, -2], [-20, 0, -5], [-20, 0, -5]]),
      quatTrack('upperArm_R', t, [[0, 0, 2], [-20, 0, 5], [-20, 0, 5]]),
      quatTrack('chest', t, [[0, 0, 0], [8, 0, 0], [8, 0, 0]]),
    ]);
  }

  return clips;
}

const LABELS: Record<string, string> = {
  idle: 'تغيّر خفيف',
  walk: 'مشية',
  wave: 'تلويحة',
  jump: 'قفزة',
  dance: 'رقصة',
  sit: 'جلوس',
};

/** يبني المكتبة كاملة: المقاطع + قائمة جاهزة للواجهة. */
export function buildAnimationLibrary(): {
  clips: Record<string, THREE.AnimationClip>;
  list: AnimationDef[];
} {
  const clips = buildAnimationClips();
  const list = Object.keys(clips).map((name) => ({
    name,
    label: LABELS[name] ?? name,
    clip: clips[name],
  }));
  return { clips, list };
}
