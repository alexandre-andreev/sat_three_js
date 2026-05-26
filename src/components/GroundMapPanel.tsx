import { useEffect, useMemo, useState } from "react";
import earthDayUrl from "../assets/earth-day.jpg";
import type { GeoPoint } from "../utils/orbit";
import {
  getSimulationElapsedSeconds,
  getSubSatellitePoint,
  getOrbitalPeriodMin,
  TIME_SCALE,
} from "../utils/orbit";
import type { SatelliteData } from "../types/satellite";

type GroundMapPanelProps = {
  satellite: SatelliteData;
  onClose: () => void;
};

const mapWidth = 480;
const mapHeight = 270;

function projectPoint({ latitude, longitude }: GeoPoint) {
  return {
    x: ((longitude + 180) / 360) * mapWidth,
    y: ((90 - latitude) / 180) * mapHeight,
  };
}

function buildTrackPaths(points: GeoPoint[]) {
  return points.reduce<string[]>((paths, point, index) => {
    const previousPoint = points[index - 1];
    const startsNewPath =
      index === 0 ||
      (previousPoint && Math.abs(point.longitude - previousPoint.longitude) > 180);
    const command = startsNewPath ? "M" : "L";
    const { x, y } = projectPoint(point);

    if (startsNewPath) {
      paths.push("");
    }

    paths[paths.length - 1] = `${paths[paths.length - 1]} ${command} ${x.toFixed(1)} ${y.toFixed(
      1,
    )}`;
    return paths;
  }, []);
}

function buildTrackPathElements(points: GeoPoint[]) {
  return buildTrackPaths(points)
    .map((path) => path.trim())
    .filter(Boolean);
}

export function GroundMapPanel({ satellite, onClose }: GroundMapPanelProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(getSimulationElapsedSeconds);
  const [trackPoints, setTrackPoints] = useState<GeoPoint[]>([]);
  const trackPaths = useMemo(() => buildTrackPathElements(trackPoints), [trackPoints]);
  const currentPoint = getSubSatellitePoint(satellite, elapsedSeconds);
  const projectedCurrentPoint = projectPoint(currentPoint);
  const equatorY = projectPoint({ latitude: 0, longitude: 0 }).y;

  useEffect(() => {
    let animationFrame = 0;
    const startSeconds = getSimulationElapsedSeconds();
    const orbitSeconds = (getOrbitalPeriodMin(satellite) * 60) / TIME_SCALE;
    let previousOrbitIndex = 0;
    setElapsedSeconds(startSeconds);
    setTrackPoints([getSubSatellitePoint(satellite, startSeconds)]);

    const tick = () => {
      const nextElapsedSeconds = getSimulationElapsedSeconds();
      const orbitIndex = Math.floor((nextElapsedSeconds - startSeconds) / orbitSeconds);
      const nextPoint = getSubSatellitePoint(satellite, nextElapsedSeconds);

      setElapsedSeconds(nextElapsedSeconds);
      setTrackPoints((currentPoints) => {
        if (orbitIndex !== previousOrbitIndex) {
          previousOrbitIndex = orbitIndex;
          return [nextPoint];
        }

        const lastPoint = currentPoints[currentPoints.length - 1];

        if (
          lastPoint &&
          Math.abs(lastPoint.latitude - nextPoint.latitude) < 0.05 &&
          Math.abs(lastPoint.longitude - nextPoint.longitude) < 0.05
        ) {
          return currentPoints;
        }

        return [...currentPoints, nextPoint].slice(-240);
      });
      animationFrame = requestAnimationFrame(tick);
    };

    tick();

    return () => cancelAnimationFrame(animationFrame);
  }, [satellite]);

  return (
    <section className="ground-map-panel" aria-label="Плоская карта подспутниковой точки">
      <div className="ground-map-header">
        <div>
          <h2>Карта трассы</h2>
          <p>{satellite.name}</p>
        </div>
        <button type="button" onClick={onClose}>
          Скрыть
        </button>
      </div>
      <svg viewBox={`0 0 ${mapWidth} ${mapHeight}`} role="img" aria-label="Карта долготы и широты">
        <defs>
          <linearGradient id="map-ocean" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f3d72" />
            <stop offset="100%" stopColor="#051b33" />
          </linearGradient>
        </defs>
        <rect width={mapWidth} height={mapHeight} rx="6" fill="url(#map-ocean)" />
        <image
          href={earthDayUrl}
          x="0"
          y="0"
          width={mapWidth}
          height={mapHeight}
          preserveAspectRatio="none"
          opacity="0.82"
        />
        <rect width={mapWidth} height={mapHeight} rx="6" className="map-shade" />
        {[-120, -60, 0, 60, 120].map((longitude) => {
          const x = projectPoint({ latitude: 0, longitude }).x;
          return (
            <g key={longitude}>
              <line x1={x} x2={x} y1="0" y2={mapHeight} className="map-grid" />
              <text x={x + 4} y={equatorY - 6} className="map-label">
                {longitude}°
              </text>
            </g>
          );
        })}
        {[-60, -30, 0, 30, 60].map((latitude) => {
          const y = projectPoint({ latitude, longitude: 0 }).y;
          return (
            <g key={latitude}>
              <line x1="0" x2={mapWidth} y1={y} y2={y} className="map-grid" />
              <text x="6" y={y - 4} className="map-label">
                {latitude}°
              </text>
            </g>
          );
        })}
        {trackPaths.map((trackPath, index) => (
          <path key={`${satellite.id}-track-${index}`} d={trackPath} className="map-track" />
        ))}
        <circle
          cx={projectedCurrentPoint.x}
          cy={projectedCurrentPoint.y}
          r="4"
          className="map-current-point"
        />
      </svg>
      <div className="ground-map-coordinates">
        <span>Широта {currentPoint.latitude.toFixed(1)}°</span>
        <span>Долгота {currentPoint.longitude.toFixed(1)}°</span>
      </div>
    </section>
  );
}
