import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { Box3, Group, Vector3 } from "three";
import chandraModelUrl from "../assets/models/chandra.glb";
import fermiModelUrl from "../assets/models/fermi.glb";
import landsatModelUrl from "../assets/models/landsat-7.glb";
import type { SatelliteData } from "../types/satellite";
import { getSatellitePosition, getSimulationElapsedSeconds } from "../utils/orbit";

type SatelliteProps = {
  satellite: SatelliteData;
  isSelected: boolean;
  onSelect: (satellite: SatelliteData) => void;
};

const satelliteColors: Record<SatelliteData["status"], string> = {
  active: "#f8d477",
  inactive: "#94a3b8",
};

const satelliteVisualScale = 0.5;
const modelUrls: Record<SatelliteData["orbitType"], string> = {
  LEO: chandraModelUrl,
  MEO: landsatModelUrl,
  GEO: fermiModelUrl,
};

const modelTargets: Record<SatelliteData["orbitType"], number> = {
  LEO: 0.51,
  MEO: 0.42,
  GEO: 0.32,
};

const modelRotations: Record<SatelliteData["orbitType"], [number, number, number]> = {
  LEO: [0, Math.PI * 1.5, 0],
  MEO: [0, Math.PI / 2, 0],
  GEO: [0, Math.PI / 2, 0],
};

type SatelliteBodyProps = Pick<SatelliteData, "orbitType"> & {
  isSelected: boolean;
};

function SatelliteBody({ orbitType, isSelected }: SatelliteBodyProps) {
  const { scene } = useGLTF(modelUrls[orbitType]);
  const model = useMemo(() => scene.clone(true), [scene]);
  const scale = useMemo(() => {
    const size = new Vector3();
    new Box3().setFromObject(model).getSize(size);
    const maxAxis = Math.max(size.x, size.y, size.z);

    return maxAxis > 0 ? modelTargets[orbitType] / maxAxis : 1;
  }, [model, orbitType]);

  return (
    <group scale={scale} rotation={modelRotations[orbitType]}>
      <primitive object={model} />
      {isSelected ? <pointLight color="#60a5fa" intensity={0.45} distance={0.8} /> : null}
    </group>
  );
}

export function Satellite({ satellite, isSelected, onSelect }: SatelliteProps) {
  const satelliteRef = useRef<Group>(null);

  useFrame(() => {
    const elapsedSeconds = getSimulationElapsedSeconds();
    const position = getSatellitePosition(satellite, elapsedSeconds);

    if (!satelliteRef.current) {
      return;
    }

    satelliteRef.current.position.set(...position);
    satelliteRef.current.lookAt(0, 0, 0);
    if (!isSelected) {
      satelliteRef.current.rotateY(elapsedSeconds * 0.45);
    }
    const targetScale = satellite.orbitType === "LEO" ? 1 : 1.16;
    const selectedScale = isSelected ? targetScale * 1.8 : targetScale;
    satelliteRef.current.scale.setScalar(selectedScale * satelliteVisualScale);
  });

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    onSelect(satellite);
  };

  return (
    <group
      ref={satelliteRef}
      name={satellite.name}
      onPointerDown={handlePointerDown}
      onPointerOver={(event) => event.stopPropagation()}
    >
      <mesh>
        <sphereGeometry args={[0.34, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <SatelliteBody orbitType={satellite.orbitType} isSelected={isSelected} />
      {isSelected ? (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.28, 0.003, 10, 72]} />
          <meshBasicMaterial color="#60a5fa" transparent opacity={0.92} />
        </mesh>
      ) : null}
      <mesh position={[0, 0.055, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.004, 0.004, 0.08, 8]} />
        <meshStandardMaterial
          color={satelliteColors[satellite.status]}
          emissive={satelliteColors[satellite.status]}
          emissiveIntensity={satellite.status === "active" ? 0.28 : 0.1}
        />
      </mesh>
      <mesh position={[0, 0.105, 0]}>
        <sphereGeometry args={[0.012, 12, 12]} />
        <meshStandardMaterial
          color={satelliteColors[satellite.status]}
          emissive={satelliteColors[satellite.status]}
          emissiveIntensity={satellite.status === "active" ? 0.45 : 0.16}
        />
      </mesh>
    </group>
  );
}
