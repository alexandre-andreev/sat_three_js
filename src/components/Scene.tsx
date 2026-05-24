import { Suspense } from "react";
import { OrbitControls, Stars } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import type { CameraMode } from "../types/camera";
import type { SatelliteData } from "../types/satellite";
import { Earth } from "./Earth";
import { Orbit } from "./Orbit";
import { Satellite } from "./Satellite";
import { SatelliteCameraView } from "./SatelliteCameraView";

type SceneProps = {
  satellites: SatelliteData[];
  selectedSatelliteId: string | null;
  cameraMode: CameraMode;
  areOrbitsVisible: boolean;
  onSelectSatellite: (satellite: SatelliteData | null) => void;
};

const sceneRotation: [number, number, number] = [0.16, 0, -0.2];
const sunPosition: [number, number, number] = [6.5, 2.8, 4.2];

export function Scene({
  satellites,
  selectedSatelliteId,
  cameraMode,
  areOrbitsVisible,
  onSelectSatellite,
}: SceneProps) {
  const selectedSatellite =
    satellites.find((satellite) => satellite.id === selectedSatelliteId) ?? null;

  return (
    <Canvas
      className="scene-canvas"
      camera={{ position: [0, 3.6, 16.5], fov: 58, near: 0.01, far: 120 }}
      dpr={[1, 2]}
      gl={{ antialias: true }}
      onPointerMissed={() => onSelectSatellite(null)}
    >
      <SatelliteCameraView
        mode={cameraMode}
        satellite={selectedSatellite}
        sceneRotation={sceneRotation}
      />
      <color attach="background" args={["#02040a"]} />
      <ambientLight intensity={0.18} />
      <hemisphereLight args={["#d8edff", "#06101f", 0.52]} />
      <directionalLight
        position={sunPosition}
        intensity={3}
        color="#fff1d4"
      />
      <pointLight position={[-4.5, 1.6, -3.6]} intensity={0.55} color="#67e8f9" />
      <Stars radius={40} depth={24} count={1300} factor={4} fade speed={0.35} />
      <group rotation={sceneRotation}>
        <Earth sunPosition={sunPosition} />
        {areOrbitsVisible && cameraMode !== "satellite"
          ? satellites.map((satellite) => (
              <Orbit key={`${satellite.id}-orbit`} satellite={satellite} />
            ))
          : null}
        <Suspense fallback={null}>
          {satellites.map((satellite) => (
            cameraMode === "satellite" && satellite.id === selectedSatelliteId ? null : (
              <Satellite
                key={satellite.id}
                satellite={satellite}
                isSelected={satellite.id === selectedSatelliteId}
                onSelect={onSelectSatellite}
              />
            )
          ))}
        </Suspense>
      </group>
      {cameraMode === "overview" ? (
        <OrbitControls
          enableDamping
          dampingFactor={0.08}
          minDistance={1.6}
          maxDistance={28}
          target={[0, 0, 0]}
        />
      ) : null}
      <EffectComposer multisampling={2}>
        <Bloom intensity={0.28} luminanceThreshold={0.62} luminanceSmoothing={0.42} mipmapBlur />
        <Vignette eskil={false} offset={0.28} darkness={0.48} />
      </EffectComposer>
    </Canvas>
  );
}
