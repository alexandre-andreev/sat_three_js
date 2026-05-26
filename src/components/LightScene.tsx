import { useEffect, useMemo, useState } from "react";
import earthDayUrl from "../assets/earth-day.jpg";
import type { SatelliteData } from "../types/satellite";
import {
  EARTH_RADIUS,
  getOrbitPathPoints,
  getSatellitePosition,
  getSimulationElapsedSeconds,
  type Vector3Tuple,
} from "../utils/orbit";

type LightSceneProps = {
  satellites: SatelliteData[];
  selectedSatelliteId: string | null;
  areOrbitsVisible: boolean;
  onSelectSatellite: (satellite: SatelliteData | null) => void;
};

const viewBoxSize = 1000;
const center = viewBoxSize / 2;
const earthRadiusPx = 78;
const orbitPaddingPx = 72;
const lightSceneSpeedMultiplier = 8;
const defaultLightZoom = 2.5;
const minLightZoom = 1;
const maxLightZoom = 7;
const earthVisualRotationMultiplier = 0.28;

const orbitColors: Record<SatelliteData["orbitType"], string> = {
  LEO: "#67e8f9",
  MEO: "#a7f3d0",
  GEO: "#f8d477",
};

const satelliteColors: Record<SatelliteData["status"], string> = {
  active: "#f8d477",
  inactive: "#94a3b8",
};

function projectPosition([x, y, z]: Vector3Tuple, scale: number) {
  return {
    x: center + x * scale,
    y: center + (z * 0.62 - y * 0.55) * scale,
  };
}

function buildPath(points: Vector3Tuple[], scale: number) {
  return points
    .map((point, index) => {
      const projected = projectPosition(point, scale);
      const command = index === 0 ? "M" : "L";

      return `${command} ${projected.x.toFixed(1)} ${projected.y.toFixed(1)}`;
    })
    .join(" ");
}

export function LightScene({
  satellites,
  selectedSatelliteId,
  areOrbitsVisible,
  onSelectSatellite,
}: LightSceneProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(getSimulationElapsedSeconds);
  const [zoom, setZoom] = useState(defaultLightZoom);
  const visualElapsedSeconds = elapsedSeconds * lightSceneSpeedMultiplier;
  const earthLongitudeShift = ((visualElapsedSeconds * earthVisualRotationMultiplier) % 360) - 360;
  const maxRadius = useMemo(
    () =>
      Math.max(
        EARTH_RADIUS,
        ...satellites.flatMap((satellite) =>
          getOrbitPathPoints(satellite, 64).map(([x, y, z]) => Math.hypot(x, y, z)),
        ),
      ),
    [satellites],
  );
  const sceneScale = (center - orbitPaddingPx) / maxRadius;
  const zoomTransform = `translate(${center} ${center}) scale(${zoom}) translate(${-center} ${-center})`;
  const orbitPaths = useMemo(
    () =>
      satellites.map((satellite) => ({
        id: satellite.id,
        color: orbitColors[satellite.orbitType],
        path: buildPath(getOrbitPathPoints(satellite, 144), sceneScale),
      })),
    [satellites, sceneScale],
  );
  const satellitePoints = satellites.map((satellite) => ({
    satellite,
    point: projectPosition(getSatellitePosition(satellite, visualElapsedSeconds), sceneScale),
  }));

  useEffect(() => {
    let animationFrame = 0;

    const tick = () => {
      setElapsedSeconds(getSimulationElapsedSeconds());
      animationFrame = requestAnimationFrame(tick);
    };

    tick();

    return () => cancelAnimationFrame(animationFrame);
  }, []);

  return (
    <section className="light-scene" aria-label="Легкая 2D-сцена орбитальной группировки">
      <svg
        className="light-scene-svg"
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        role="img"
        aria-label="Схема орбит спутников вокруг Земли"
        onPointerDown={() => onSelectSatellite(null)}
        onWheel={(event) => {
          event.preventDefault();
          const direction = event.deltaY > 0 ? -1 : 1;
          setZoom((currentZoom) =>
            Math.min(maxLightZoom, Math.max(minLightZoom, currentZoom + direction * 0.25)),
          );
        }}
      >
        <defs>
          <radialGradient id="light-scene-space" cx="50%" cy="45%" r="68%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#02040a" />
          </radialGradient>
          <clipPath id="light-earth-clip">
            <circle cx={center} cy={center} r={earthRadiusPx} />
          </clipPath>
          <pattern
            id="light-earth-map"
            patternUnits="userSpaceOnUse"
            x={center - earthRadiusPx * 3}
            y={center - earthRadiusPx}
            width={earthRadiusPx * 4}
            height={earthRadiusPx * 2}
          >
            <image
              href={earthDayUrl}
              x={earthLongitudeShift.toFixed(2)}
              y="0"
              width={earthRadiusPx * 4}
              height={earthRadiusPx * 2}
              preserveAspectRatio="none"
            />
            <image
              href={earthDayUrl}
              x={(earthLongitudeShift + earthRadiusPx * 4).toFixed(2)}
              y="0"
              width={earthRadiusPx * 4}
              height={earthRadiusPx * 2}
              preserveAspectRatio="none"
            />
          </pattern>
          <linearGradient id="light-earth-shade" x1="18%" x2="88%" y1="28%" y2="72%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.2)" />
            <stop offset="52%" stopColor="rgba(255,255,255,0)" />
            <stop offset="100%" stopColor="rgba(2,6,23,0.45)" />
          </linearGradient>
        </defs>
        <rect width={viewBoxSize} height={viewBoxSize} fill="url(#light-scene-space)" />
        {Array.from({ length: 150 }, (_, index) => {
          const x = (index * 137.5) % viewBoxSize;
          const y = (index * 251.9) % viewBoxSize;
          const radius = index % 7 === 0 ? 1.4 : 0.7;

          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r={radius}
              className="light-star"
              opacity={0.28 + (index % 5) * 0.09}
            />
          );
        })}
        <g className="light-scene-zoom-layer" transform={zoomTransform}>
          {areOrbitsVisible
            ? orbitPaths.map((orbitPath) => (
                <path
                  key={orbitPath.id}
                  d={orbitPath.path}
                  className="light-orbit"
                  stroke={orbitPath.color}
                />
              ))
            : null}
          <circle cx={center} cy={center} r={earthRadiusPx + 4} className="light-earth-glow" />
          <circle
            cx={center}
            cy={center}
            r={earthRadiusPx}
            fill="url(#light-earth-map)"
            clipPath="url(#light-earth-clip)"
          />
          <circle cx={center} cy={center} r={earthRadiusPx} fill="url(#light-earth-shade)" />
          <line
            x1={center}
            x2={center}
            y1={center - earthRadiusPx - 18}
            y2={center + earthRadiusPx + 18}
            className="light-earth-axis"
          />
          <circle cx={center} cy={center} r={earthRadiusPx} className="light-earth-rim" />
          {satellitePoints.map(({ satellite, point }) => {
            const isSelected = satellite.id === selectedSatelliteId;

            return (
              <g
                key={satellite.id}
                className="light-satellite"
                data-satellite-id={satellite.id}
                transform={`translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`}
                onPointerDown={(event) => {
                  event.stopPropagation();
                  onSelectSatellite(satellite);
                }}
              >
                <circle r={isSelected ? 15 : 10} className="light-satellite-hit" />
                {isSelected ? <circle r="18" className="light-satellite-selected" /> : null}
                <circle r={satellite.orbitType === "GEO" ? 7 : 5.5} fill={satelliteColors[satellite.status]} />
                <line x1="-13" x2="-6" y1="0" y2="0" className="light-satellite-panel" />
                <line x1="6" x2="13" y1="0" y2="0" className="light-satellite-panel" />
                <title>{satellite.name}</title>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="light-mode-badge">
        <strong>Light</strong>
        <span>2D без WebGL · {zoom.toFixed(1)}x</span>
      </div>
    </section>
  );
}
