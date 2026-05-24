import { useEffect, useMemo, useState } from "react";
import earthDayUrl from "../assets/earth-day.jpg";
import type { GeoPoint } from "../utils/orbit";
import {
  getGroundTrackGeoPoints,
  getSimulationElapsedSeconds,
  getSubSatellitePoint,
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

function buildTrackPath(points: GeoPoint[]) {
  return points
    .map((point, index) => {
      const { x, y } = projectPoint(point);
      return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

export function GroundMapPanel({ satellite, onClose }: GroundMapPanelProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(getSimulationElapsedSeconds);
  const trackPoints = useMemo(() => getGroundTrackGeoPoints(satellite), [satellite]);
  const trackPath = useMemo(() => buildTrackPath(trackPoints), [trackPoints]);
  const currentPoint = getSubSatellitePoint(satellite, elapsedSeconds);
  const projectedCurrentPoint = projectPoint(currentPoint);
  const equatorY = projectPoint({ latitude: 0, longitude: 0 }).y;

  useEffect(() => {
    let animationFrame = 0;

    const tick = () => {
      setElapsedSeconds(getSimulationElapsedSeconds());
      animationFrame = requestAnimationFrame(tick);
    };

    tick();

    return () => cancelAnimationFrame(animationFrame);
  }, [satellite.id]);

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
        <path d={trackPath} className="map-track" />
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
