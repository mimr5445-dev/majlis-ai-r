'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import type { RiggedCharacter } from '@/lib/rig';
import { ikChainFor, solveTwoBoneIK } from '@/lib/ik';

type IKHandle = 'hand_L' | 'hand_R' | 'foot_L' | 'foot_R';

export interface ViewerProps {
  char: RiggedCharacter;
  animation: string | null;
  selectedBone: string | null;
  onSelectBone: (name: string | null) => void;
  ikEnabled: boolean;
  showSkeleton: boolean;
  wireframe: boolean;
  autoRotate: boolean;
  onInteract: () => void;
  onDraggingChange: (dragging: boolean) => void;
}

const IK_NAMES = new Set<IKHandle>(['hand_L', 'hand_R', 'foot_L', 'foot_R']);

function Rig(props: ViewerProps) {
  const { char } = props;
  const handleRefs = useRef(new Map<string, THREE.Mesh>());
  const planeRef = useRef(new THREE.Plane());
  const [dragging, setDragging] = useState<IKHandle | null>(null);
  const [helper, setHelper] = useState<THREE.SkeletonHelper | null>(null);
  const { camera, gl, raycaster } = useThree();

  // تشغيل الحركة المحددة
  useEffect(() => {
    char.setAnimation(props.animation);
  }, [char, props.animation]);

  // سلك (wireframe)
  useEffect(() => {
    (char.mesh.material as THREE.MeshStandardMaterial).wireframe = props.wireframe;
  }, [char, props.wireframe]);

  // أداة إظهار العظام
  useEffect(() => {
    const h = new THREE.SkeletonHelper(char.mesh);
    const mat = h.material as THREE.LineBasicMaterial;
    mat.linewidth = 2;
    mat.depthTest = false;
    h.visible = props.showSkeleton;
    setHelper(h);
    return () => {
      h.geometry.dispose();
      (h.material as THREE.Material).dispose();
      setHelper(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [char]);

  useEffect(() => {
    if (helper) helper.visible = props.showSkeleton;
  }, [helper, props.showSkeleton]);

  // تحديث المحرّك ومتابعة العظام
  useFrame((_, dt) => {
    char.update(Math.min(dt, 0.05));
    for (const [name, bone] of char.bones) {
      const m = handleRefs.current.get(name);
      if (m) bone.getWorldPosition(m.position);
    }
  });

  // السحب التفاعلي (IK)
  useEffect(() => {
    if (!dragging) return;
    const el = gl.domElement;

    const onMove = (ev: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const pointer = new THREE.Vector2(
        ((ev.clientX - rect.left) / rect.width) * 2 - 1,
        -((ev.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(planeRef.current, hit)) {
        const chain = ikChainFor(char.bones, dragging);
        if (chain) solveTwoBoneIK(chain.root, chain.mid, chain.end, hit, chain.pole);
      }
    };
    const onUp = () => {
      setDragging(null);
      props.onDraggingChange(false);
    };

    props.onDraggingChange(true);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
    };
  }, [dragging, gl, camera, raycaster, char]);

  const onHandleDown = (e: ThreeEvent<PointerEvent>, name: string) => {
    e.stopPropagation();
    props.onSelectBone(name);
    if (!props.ikEnabled || !IK_NAMES.has(name as IKHandle)) return;
    const bone = char.bones.get(name);
    if (!bone) return;
    const wp = bone.getWorldPosition(new THREE.Vector3());
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);
    planeRef.current.setFromNormalAndCoplanarPoint(camDir, wp);
    setDragging(name as IKHandle);
    props.onDraggingChange(true);
    // إيقاف الحركة تلقائيًا أثناء التفاعل اليدوي حتى لا يتعارض المحرّك مع السحب
    props.onInteract();
  };

  return (
    <>
      <primitive object={char.mesh} />
      {helper ? <primitive object={helper} /> : null}

      {/* مقابض العظام */}
      {Array.from(char.bones.entries()).map(([name]) => {
        const isIK = IK_NAMES.has(name as IKHandle);
        return (
          <mesh
            key={name}
            ref={(el) => {
              if (el) handleRefs.current.set(name, el);
              else handleRefs.current.delete(name);
            }}
            onPointerDown={(e) => onHandleDown(e, name)}
            onClick={(e) => {
              e.stopPropagation();
              props.onSelectBone(name);
            }}
          >
            <sphereGeometry args={[isIK ? 0.055 : 0.02, 12, 12]} />
            <meshBasicMaterial
              color={props.selectedBone === name ? '#f59e0b' : isIK ? '#22d3ee' : '#475569'}
              transparent
              opacity={isIK ? 0.95 : 0.6}
              depthTest={isIK ? false : true}
            />
          </mesh>
        );
      })}

      {/* الأرضية والشبكة */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[0, -0.002, 0]}
        receiveShadow
        onClick={() => props.onSelectBone(null)}
      >
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#0d1424" roughness={1} metalness={0} />
      </mesh>
      <Grid
        position={[0, 0.001, 0]}
        args={[24, 24]}
        cellSize={0.25}
        cellThickness={0.6}
        cellColor="#1e293b"
        sectionSize={1}
        sectionThickness={1}
        sectionColor="#334155"
        fadeDistance={18}
        fadeStrength={1.5}
        infiniteGrid
      />
    </>
  );
}

export default function Viewer(props: ViewerProps) {
  const [dragging, setDragging] = useState(false);
  return (
    <Canvas
      shadows
      camera={{ position: [2.4, 1.7, 3.4], fov: 45 }}
      dpr={[1, 2]}
      onPointerMissed={() => props.onSelectBone(null)}
      className="bg-ink"
    >
      <color attach="background" args={['#0b0f19']} />
      <fog attach="fog" args={['#0b0f19', 8, 22]} />

      <ambientLight intensity={0.55} />
      <directionalLight
        position={[4, 6, 4]}
        intensity={1.4}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-4, 3, -3]} intensity={0.4} color="#a78bfa" />
      <pointLight position={[0, 3, 0]} intensity={0.3} color="#22d3ee" />

      <Rig {...props} />

      <OrbitControls
        target={[0, 1, 0]}
        enabled={!dragging}
        autoRotate={props.autoRotate}
        autoRotateSpeed={1.2}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.2}
        maxDistance={12}
        maxPolarAngle={Math.PI / 2 + 0.05}
      />
    </Canvas>
  );
}
