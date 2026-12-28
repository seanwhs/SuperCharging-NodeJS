import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { QueueTask } from '@/pages/Simulator';

interface SceneProps {
  pending: QueueTask[];
  processed: QueueTask[];
}

const MICRO_COLOR = '#ffc02e';
const MACRO_COLOR = '#35579e';
const SYNC_COLOR = '#d43a26';

function LoopRing() {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((_state, delta) => {
    if (ring.current) {
      ring.current.rotation.z += delta * 0.9;
    }
  });
  return (
    <mesh ref={ring} rotation={[Math.PI / 2.2, 0, 0]}>
      <torusGeometry args={[2.4, 0.28, 24, 96]} />
      <meshStandardMaterial color="#0b7a75" metalness={0.35} roughness={0.35} />
    </mesh>
  );
}

function QueueSphere({ task, index, total, orbit }: { task: QueueTask; index: number; total: number; orbit: 'micro' | 'other' }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime * (orbit === 'micro' ? 1.6 : 0.9);
    const radius = orbit === 'micro' ? 3.4 : 4.0;
    const offset = orbit === 'micro' ? 0 : Math.PI;
    const angle = t + (index / Math.max(total, 1)) * Math.PI * 2 + offset;
    group.current.position.set(Math.cos(angle) * radius, orbit === 'micro' ? 1.1 : -1.1, Math.sin(angle) * radius);
  });
  const color = task.kind === 'micro' ? MICRO_COLOR : task.kind === 'macro' ? MACRO_COLOR : SYNC_COLOR;
  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[0.28, 24, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.35} />
      </mesh>
      <Html center distanceFactor={9}>
        <div className="pointer-events-none whitespace-nowrap rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-white">
          {task.label}
        </div>
      </Html>
    </group>
  );
}

function StackBoxes({ processed }: { processed: QueueTask[] }) {
  return (
    <group position={[0, -2.6, 0]}>
      {processed.slice(0, 5).map((task, index) => {
        const color = task.kind === 'micro' ? MICRO_COLOR : task.kind === 'macro' ? MACRO_COLOR : SYNC_COLOR;
        return (
          <mesh key={task.id} position={[0, index * 0.45, 0]}>
            <boxGeometry args={[0.9, 0.38, 0.9]} />
            <meshStandardMaterial color={color} opacity={0.85} transparent />
          </mesh>
        );
      })}
      <Html center position={[1.9, 1, 0]} distanceFactor={9}>
        <div className="pointer-events-none whitespace-nowrap rounded bg-black/70 px-2 py-0.5 text-[11px] text-white">
          completed stack
        </div>
      </Html>
    </group>
  );
}

function Labels() {
  return (
    <>
      <Html center position={[0, 2.9, 0]} distanceFactor={12}>
        <div className="pointer-events-none rounded bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
          the event loop
        </div>
      </Html>
      <Html center position={[3.4, 1.7, 0]} distanceFactor={12}>
        <div className="pointer-events-none whitespace-nowrap rounded bg-black/70 px-2.5 py-1 text-xs text-amber-200">
          microtask queue — drains first
        </div>
      </Html>
      <Html center position={[-3.4, -1.7, 0]} distanceFactor={12}>
        <div className="pointer-events-none whitespace-nowrap rounded bg-black/70 px-2.5 py-1 text-xs text-sky-200">
          macrotask queue — timers, I/O
        </div>
      </Html>
    </>
  );
}

/**
 * The 3D event-loop scene. Pure visualization: every element maps to a
 * concept taught in Part 01, and the simulation logic itself lives in the
 * page component so the lesson survives without WebGL.
 */
export default function EventLoop3D({ pending, processed }: SceneProps) {
  const microTasks = pending.filter((task) => task.kind === 'micro');
  const otherTasks = pending.filter((task) => task.kind !== 'micro');

  return (
    <Canvas
      camera={{ position: [0, 3.5, 9], fov: 50 }}
      onCreated={({ gl }) => {
        gl.domElement.setAttribute('aria-label', '3D visualization of the Node.js event loop');
      }}
    >
      <color attach="background" args={['#070d0c']} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[5, 8, 4]} intensity={1.4} />
      <pointLight position={[-6, -3, 2]} intensity={0.6} color={MICRO_COLOR} />
      <LoopRing />
      <Labels />
      {microTasks.map((task, index) => (
        <QueueSphere key={task.id} task={task} index={index} total={microTasks.length} orbit="micro" />
      ))}
      {otherTasks.map((task, index) => (
        <QueueSphere key={task.id} task={task} index={index} total={otherTasks.length} orbit="other" />
      ))}
      <StackBoxes processed={processed} />
      <OrbitControls enablePan={false} minDistance={5} maxDistance={16} />
    </Canvas>
  );
}
