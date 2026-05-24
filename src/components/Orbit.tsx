import { Line } from "@react-three/drei";
import { useMemo } from "react";
import { Color } from "three";
import type { SatelliteData } from "../types/satellite";
import { getOrbitPathPoints } from "../utils/orbit";

type OrbitProps = {
  satellite: SatelliteData;
};

const orbitColors: Record<SatelliteData["orbitType"], string> = {
  LEO: "#67e8f9",
  MEO: "#a7f3d0",
  GEO: "#f8d477",
};

export function Orbit({ satellite }: OrbitProps) {
  const points = useMemo(() => getOrbitPathPoints(satellite), [satellite]);

  return (
    <Line
      points={points}
      color={new Color(orbitColors[satellite.orbitType])}
      lineWidth={1}
      transparent
      opacity={0.45}
    />
  );
}
