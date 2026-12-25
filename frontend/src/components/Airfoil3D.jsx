import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

function foilShape() {
  const shape = new THREE.Shape();
  const points = 100;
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

function AirfoilModel({ angle, chord, interactive }) {
  const group = useRef();
  const geometry = useMemo(() => {
    const span = 0.85;
    const mesh = new THREE.ExtrudeGeometry(foilShape(), {
      depth: span,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: 0.01,
      bevelThickness: 0.01,
      curveSegments: 32,
    });
    const positions = mesh.attributes.position;
    for (let index = 0; index < positions.count; index += 1) {
      const section = THREE.MathUtils.clamp(positions.getZ(index) / span, 0, 1);
      const taper = 1 - section * 0.2;
      positions.setX(index, positions.getX(index) * taper + section * 0.12);
      positions.setY(index, positions.getY(index) * (1 - section * 0.1));
    }
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  const streamlines = useMemo(() => [-1, 1].map((side) => (
    Array.from({ length: 48 }, (_, index) => {
      const x = -2.5 + (index / 47) * 5;
      const lift = Math.exp(-(((x + 0.1) / 0.75) ** 2)) * 0.18;
      return new THREE.Vector3(x, side * (0.2 + lift), 0.3);
    })
  )), []);
  useFrame((_, delta) => {
    if (group.current && interactive) group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, -angle * Math.PI / 180, 3, delta);
    if (group.current) group.current.scale.x = THREE.MathUtils.damp(group.current.scale.x, 0.58 + ((chord - 0.0254) / (0.3048 - 0.0254)) * 0.75, 3, delta);
  });
  return (
    <>
      <group ref={group} position={[0, 0, 0]}>
        <mesh geometry={geometry} castShadow receiveShadow>
          <meshPhysicalMaterial color="#628fac" metalness={0.28} roughness={0.32} clearcoat={0.38} clearcoatRoughness={0.24} />
        </mesh>
      </group>
      {streamlines.map((points, index) => (
        <Line key={index} points={points} color="#4b8cb8" transparent opacity={0.42} lineWidth={1} />
      ))}
    </>
  );
}

export default function Airfoil3D({ angle = 5, chord = 0.16, interactive = false, className = "" }) {
  return (
    <div className={`airfoil-canvas ${className}`}>
      <Canvas camera={{ position: [1.8, 1.45, 4], fov: 38 }} dpr={[1, 1.6]} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.72} />
        <directionalLight position={[2, 3, 4]} intensity={2.2} color="#ffffff" />
        <pointLight position={[-2, 1, -2]} intensity={0.8} color="#d5e5ee" />
        <AirfoilModel angle={angle} chord={chord} interactive={interactive} />
        <OrbitControls enablePan={interactive} enableZoom={interactive} enableRotate={interactive} enableDamping dampingFactor={0.08} />
      </Canvas>
    </div>
  );
}
