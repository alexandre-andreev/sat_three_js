import { useFrame, useThree } from "@react-three/fiber";
import { Euler, PerspectiveCamera, Vector3 } from "three";
import type { CameraMode } from "../types/camera";
import type { SatelliteData } from "../types/satellite";
import { getSatellitePosition, getSimulationElapsedSeconds } from "../utils/orbit";

type SatelliteCameraViewProps = {
  mode: CameraMode;
  satellite: SatelliteData | null;
  sceneRotation: readonly [number, number, number];
};

const desiredCameraPosition = new Vector3();
const localSatellitePosition = new Vector3();
const earthDirection = new Vector3();
const sceneEuler = new Euler();
const cameraSideOffset = new Vector3();
const overviewFov = 58;
const satelliteFov = 52;
const followFov = 46;

export function SatelliteCameraView({
  mode,
  satellite,
  sceneRotation,
}: SatelliteCameraViewProps) {
  const { camera } = useThree();

  useFrame(() => {
    if ((mode !== "satellite" && mode !== "follow") || !satellite) {
      if (camera instanceof PerspectiveCamera && camera.fov !== overviewFov) {
        camera.fov += (overviewFov - camera.fov) * 0.16;
        camera.updateProjectionMatrix();
      }
      return;
    }

    const position = getSatellitePosition(satellite, getSimulationElapsedSeconds());
    sceneEuler.set(...sceneRotation);
    localSatellitePosition.set(...position).applyEuler(sceneEuler);
    earthDirection.copy(localSatellitePosition).normalize();
    cameraSideOffset.set(-earthDirection.z, 0, earthDirection.x).normalize();

    if (mode === "follow") {
      desiredCameraPosition
        .copy(localSatellitePosition)
        .addScaledVector(earthDirection, 0.86)
        .addScaledVector(cameraSideOffset, 0.62)
        .add(new Vector3(0, 0.18, 0));
      camera.position.lerp(desiredCameraPosition, 0.18);
      camera.lookAt(localSatellitePosition);

      if (camera instanceof PerspectiveCamera && camera.fov !== followFov) {
        camera.fov += (followFov - camera.fov) * 0.16;
        camera.updateProjectionMatrix();
      }

      return;
    }

    desiredCameraPosition
      .copy(localSatellitePosition)
      .addScaledVector(earthDirection, 0.72)
      .addScaledVector(cameraSideOffset, 0.08);

    camera.position.copy(desiredCameraPosition);
    camera.lookAt(0, 0, 0);

    if (camera instanceof PerspectiveCamera && camera.fov !== satelliteFov) {
      camera.fov += (satelliteFov - camera.fov) * 0.16;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
