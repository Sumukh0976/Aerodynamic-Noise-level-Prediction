import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function foilShape() {
  const shape = new THREE.Shape();
  const points = 60;
  const thickness = (x) =>
    5 * 0.12 * (0.2969 * Math.sqrt(Math.max(x, 0.00001)) - 0.126 * x - 0.3516 * x ** 2 + 0.2843 * x ** 3 - 0.1036 * x ** 4);
  for (let index = 0; index <= points; index += 1) {
    const x = 0.5 * (1 - Math.cos((index / points) * Math.PI));
    const point = new THREE.Vector2(x * 2 - 1, thickness(x) * 2.6);
    if (index === 0) shape.moveTo(point.x, point.y);
    else shape.lineTo(point.x, point.y);
  }
  for (let index = points; index >= 0; index -= 1) {
    const x = 0.5 * (1 - Math.cos((index / points) * Math.PI));
    shape.lineTo(x * 2 - 1, -thickness(x) * 2.6);
  }
  shape.closePath();
  return shape;
}

function AirfoilModel({ angle, chord, velocity, interactive }) {
  const group = useRef();
  const particles = useRef();
  const geometry = useMemo(() => new THREE.ExtrudeGeometry(foilShape(), { depth: 0.12, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 16 }), []);
  const particleCount = 44;
  const positions = useMemo(() => {
    const values = new Float32Array(particleCount * 3);
    for (let index = 0; index < particleCount; index += 1) {
      values[index * 3] = (Math.random() - 0.5) * 6;
      values[index * 3 + 1] = (Math.random() - 0.5) * 1.8;
      values[index * 3 + 2] = (Math.random() - 0.5) * 0.4 - 0.28;
    }
    return values;
  }, []);
  useFrame((state, delta) => {
    if (group.current && !interactive) group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.25) * 0.11;
    if (group.current && interactive) group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, -angle * Math.PI / 180, 3, delta);
    if (group.current) group.current.scale.x = THREE.MathUtils.damp(group.current.scale.x, 0.58 + ((chord - 0.0254) / (0.3048 - 0.0254)) * 0.75, 3, delta);
    if (particles.current) {
      const array = particles.current.geometry.attributes.position.array;
      const speed = (velocity / 71.3) * delta * 1.8;
      for (let index = 0; index < particleCount; index += 1) {
        const offset = index * 3;
        array[offset] += speed;
        if (array[offset] > 3) array[offset] = -3;
      }
      particles.current.geometry.attributes.position.needsUpdate = true;
    }
  });
  return (
    <>
      <group ref={group} position={[0, 0, 0]}>
        <mesh geometry={geometry} rotation={[Math.PI / 2, 0, 0]}>
          <meshStandardMaterial color="#6d879a" metalness={0.08} roughness={0.68} />
        </mesh>
        <mesh position={[-0.95, 0, 0.06]}><sphereGeometry args={[0.035, 16, 16]} /><meshBasicMaterial color="#f7f8f8" /></mesh>
      </group>
      <points ref={particles}>
        <bufferGeometry><bufferAttribute attach="attributes-position" count={particleCount} array={positions} itemSize={3} /></bufferGeometry>
        <pointsMaterial color="#8da6b5" size={0.018} transparent opacity={0.48} sizeAttenuation />
      </points>
    </>
  );
}

export default function Airfoil3D({ angle = 5, chord = 0.16, velocity = 50, interactive = false, className = "" }) {
  return (
    <div className={`airfoil-canvas ${className}`}>
      <Canvas camera={{ position: [0.2, 0.65, 4.1], fov: 42 }} dpr={[1, 1.6]} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[2, 3, 4]} intensity={1.7} color="#ffffff" />
        <pointLight position={[-2, 1, -2]} intensity={0.55} color="#c4d3dc" />
        <AirfoilModel angle={angle} chord={chord} velocity={velocity} interactive={interactive} />
        <OrbitControls enablePan={interactive} enableZoom={interactive} enableDamping dampingFactor={0.08} autoRotate={!interactive} autoRotateSpeed={0.55} />
      </Canvas>
    </div>
  );
}
