import { Component, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { BufferGeometry, Float32BufferAttribute } from "three";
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

// ── Error boundary ────────────────────────────────────────────────────────────

type EBState = { hasError: boolean; message: string };

function LightVersionLink() {
  return (
    <a className="webgl-error-link" href="/light.html">
      Открыть легкую версию
    </a>
  );
}

function WebGLUnavailableMessage({ detail }: { detail: string }) {
  return (
    <div className="webgl-error">
      <p>3D-сцена недоступна в этом браузере.</p>
      <p className="webgl-error-detail">{detail}</p>
      <LightVersionLink />
    </div>
  );
}

function canCreateWebGLContext(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("experimental-webgl", { failIfMajorPerformanceCaveat: false });

    return Boolean(context);
  } catch {
    return false;
  }
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, EBState> {
  state: EBState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: unknown): EBState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : String(error),
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="webgl-error">
          <p>3D-сцена недоступна.</p>
          <p className="webgl-error-detail">{this.state.message}</p>
          <LightVersionLink />
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Context lost guard (inside Canvas) ───────────────────────────────────────

function ContextLostGuard({ onContextLost }: { onContextLost: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const handle = (e: Event) => { e.preventDefault(); onContextLost(); };
    canvas.addEventListener("webglcontextlost", handle);
    return () => canvas.removeEventListener("webglcontextlost", handle);
  }, [gl, onContextLost]);
  return null;
}

// ── Stars (PointsMaterial, no custom shaders) ─────────────────────────────────

const STAR_COUNT = 1400;

function SimpleStars() {
  const positions = useMemo(() => {
    const arr = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 32 + Math.random() * 20;
      arr[i * 3 + 0] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, []);

  const geo = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    return g;
  }, [positions]);

  return (
    <points geometry={geo}>
      <pointsMaterial size={0.1} color="#ffffff" sizeAttenuation />
    </points>
  );
}

// ── Scene ─────────────────────────────────────────────────────────────────────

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
    satellites.find((s) => s.id === selectedSatelliteId) ?? null;
  const [contextLost, setContextLost] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isWebGLAvailable, setIsWebGLAvailable] = useState(() => canCreateWebGLContext());
  const handleContextLost = useCallback(() => setContextLost(true), []);

  useEffect(() => {
    setIsWebGLAvailable(canCreateWebGLContext());
  }, []);

  if (!isWebGLAvailable) {
    return (
      <WebGLUnavailableMessage detail="WebGL не удалось запустить. Обычно это связано с драйвером GPU, отключенным аппаратным ускорением или неподдерживаемым браузером. Легкая версия работает без WebGL." />
    );
  }

  if (contextLost) {
    return (
      <WebGLUnavailableMessage detail="3D-сцена потеряла контекст WebGL. Это часто связано с драйвером GPU. Легкая версия работает без WebGL." />
    );
  }

  return (
    <SceneErrorBoundary>
      {isLoading && (
        <div className="scene-loading">
          <p>Загрузка 3D…</p>
        </div>
      )}
      <Canvas
        className="scene-canvas"
        camera={{ position: [0, 2.4, 11], fov: 58, near: 0.01, far: 120 }}
        dpr={[1, 1.5]}
        gl={{
          antialias: false,
          powerPreference: "default",
          failIfMajorPerformanceCaveat: false,
        }}
        onCreated={() => setIsLoading(false)}
        onPointerMissed={() => onSelectSatellite(null)}
      >
        <ContextLostGuard onContextLost={handleContextLost} />
        <SatelliteCameraView
          mode={cameraMode}
          satellite={selectedSatellite}
          sceneRotation={sceneRotation}
        />
        <color attach="background" args={["#02040a"]} />
        <ambientLight intensity={0.18} />
        <hemisphereLight args={["#d8edff", "#06101f", 0.52]} />
        <directionalLight position={sunPosition} intensity={3} color="#fff1d4" />
        <pointLight position={[-4.5, 1.6, -3.6]} intensity={0.55} color="#67e8f9" />
        <SimpleStars />
        <group rotation={sceneRotation}>
          <Suspense fallback={null}>
            <Earth sunPosition={sunPosition} />
          </Suspense>
          {areOrbitsVisible && cameraMode !== "satellite"
            ? satellites.map((satellite) => (
                <Orbit key={`${satellite.id}-orbit`} satellite={satellite} />
              ))
            : null}
          <Suspense fallback={null}>
            {satellites.map((satellite) =>
              cameraMode === "satellite" && satellite.id === selectedSatelliteId
                ? null
                : (
                  <Satellite
                    key={satellite.id}
                    satellite={satellite}
                    isSelected={satellite.id === selectedSatelliteId}
                    onSelect={onSelectSatellite}
                  />
                )
            )}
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
      </Canvas>
    </SceneErrorBoundary>
  );
}
