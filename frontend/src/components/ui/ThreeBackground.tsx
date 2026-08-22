import React, { Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';

// Simple floating neural network node
function Node({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.2, 32, 32]} />
      <MeshDistortMaterial
        color="#00f0ff"
        distort={0.3}
        speed={2}
        transparent
        opacity={0.8}
      />
    </mesh>
  );
}

// Animated connections between nodes
function Connections({ nodes }: { nodes: Array<[number, number, number]> }) {
  const lineRef = React.useRef<THREE.Line>(null!);
  const totalLines = (nodes.length * (nodes.length - 1)) / 2;
  const positions = React.useMemo(() => new Float32Array(totalLines * 2 * 3), [nodes]);

  useFrame(() => {
    let i = 0;
    for (let a = 0; a < nodes.length; a++) {
      for (let b = a + 1; b < nodes.length; b++) {
        const p1 = nodes[a];
        const p2 = nodes[b];
        positions[i++] = p1[0];
        positions[i++] = p1[1];
        positions[i++] = p1[2];
        positions[i++] = p2[0];
        positions[i++] = p2[1];
        positions[i++] = p2[2];
      }
    }
    lineRef.current.geometry.setDrawRange(0, totalLines);
    lineRef.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <lineSegments ref={lineRef as any}>
      <bufferGeometry attach="geometry" setAttribute="position" args={[positions]} />
      <lineBasicMaterial attach="material" color="#00ffff" opacity={0.3} transparent />
    </lineSegments>
  );
}

export const ThreeBackground: React.FC = () => {
  // Generate random node positions once
  const nodes = React.useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    for (let i = 0; i < 6; i++) {
      arr.push([
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 8,
      ]);
    }
    return arr;
  }, []);

  return (
    <Canvas
      className="pointer-events-none fixed inset-0"
      camera={{ position: [0, 0, 12], fov: 50 }}
    >
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <Suspense fallback={null}>
        {nodes.map((pos, i) => (
          <Node key={i} position={pos} />
        ))}
        <Connections nodes={nodes} />
      </Suspense>
      <OrbitControls enableZoom={false} enableRotate={false} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade />
    </Canvas>
  );
};




