import { useEffect, useMemo, useState } from "react";
import type { CameraMode } from "../types/camera";
import type { SatelliteData } from "../types/satellite";
import {
  getApogeeAltitudeKm,
  getCurrentAltitudeKm,
  getOrbitalPeriodMin,
  getPerigeeAltitudeKm,
  getSimulationElapsedSeconds,
} from "../utils/orbit";

type SatelliteInfoPanelProps = {
  satellite: SatelliteData | null;
  cameraMode: CameraMode;
  isLightMode?: boolean;
  isGroundMapVisible: boolean;
  onCameraModeChange: (mode: CameraMode) => void;
  onToggleGroundMap: () => void;
};

const orbitTypeText: Record<SatelliteData["orbitType"], string> = {
  LEO: "низкая круговая орбита",
  MEO: "эллиптическая орбита",
  GEO: "геостационарная орбита",
};

const statusText: Record<SatelliteData["status"], string> = {
  active: "активен",
  inactive: "неактивен",
};

function formatKm(value: number) {
  return Math.round(value).toLocaleString("ru-RU");
}

export function SatelliteInfoPanel({
  satellite,
  cameraMode,
  isLightMode = false,
  isGroundMapVisible,
  onCameraModeChange,
  onToggleGroundMap,
}: SatelliteInfoPanelProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(getSimulationElapsedSeconds);

  useEffect(() => {
    if (!satellite) {
      return undefined;
    }

    let animationFrame = 0;

    const tick = () => {
      setElapsedSeconds(getSimulationElapsedSeconds());
      animationFrame = requestAnimationFrame(tick);
    };

    tick();

    return () => cancelAnimationFrame(animationFrame);
  }, [satellite]);

  const altitudeDetails = useMemo(() => {
    if (!satellite) {
      return null;
    }

    const currentAltitudeKm = getCurrentAltitudeKm(satellite, elapsedSeconds);
    const perigeeKm = getPerigeeAltitudeKm(satellite);
    const apogeeKm = getApogeeAltitudeKm(satellite);

    return {
      currentAltitudeKm,
      perigeeKm,
      apogeeKm,
    };
  }, [elapsedSeconds, satellite]);
  const periodMin = satellite ? getOrbitalPeriodMin(satellite) : 0;

  if (!satellite) {
    return (
      <section className="info-panel" aria-label="Информация о спутнике">
        <h2>Спутник не выбран</h2>
        <p>Нажмите на аппарат в 3D-сцене, чтобы посмотреть параметры.</p>
      </section>
    );
  }

  return (
    <section className="info-panel" aria-label="Информация о спутнике">
      <h2>{satellite.name}</h2>
      {isLightMode ? null : (
        <div className="camera-mode-controls" aria-label="Режим камеры">
          <button
            className={cameraMode === "overview" ? "is-active" : ""}
            type="button"
            onClick={() => onCameraModeChange("overview")}
          >
            Общий обзор
          </button>
          <button
            className={cameraMode === "follow" ? "is-active" : ""}
            type="button"
            onClick={() => onCameraModeChange("follow")}
          >
            Вид со стороны спутника
          </button>
          <button
            className={cameraMode === "satellite" ? "is-active" : ""}
            type="button"
            onClick={() => onCameraModeChange("satellite")}
          >
            Вид со спутника
          </button>
        </div>
      )}
      <button className="map-toggle-button" type="button" onClick={onToggleGroundMap}>
        {isGroundMapVisible ? "Скрыть карту" : "Показать карту"}
      </button>
      <dl>
        <div>
          <dt>Тип орбиты</dt>
          <dd>
            {satellite.orbitType} · {orbitTypeText[satellite.orbitType]}
          </dd>
        </div>
        <div>
          <dt>{satellite.eccentricity > 0 ? "Высота / БПО" : "Высота"}</dt>
          <dd>
            {altitudeDetails ? formatKm(altitudeDetails.currentAltitudeKm) : formatKm(satellite.altitudeKm)} км
            {satellite.eccentricity > 0 && altitudeDetails ? (
              <small>
                {formatKm(altitudeDetails.perigeeKm)}-{formatKm(altitudeDetails.apogeeKm)} км
              </small>
            ) : null}
          </dd>
        </div>
        <div>
          <dt>Эксцентриситет</dt>
          <dd>{satellite.eccentricity.toFixed(2)}</dd>
        </div>
        <div>
          <dt>Наклонение</dt>
          <dd>{satellite.inclinationDeg}°</dd>
        </div>
        <div>
          <dt>Период</dt>
          <dd>{Math.round(periodMin).toLocaleString("ru-RU")} мин</dd>
        </div>
        <div>
          <dt>{satellite.orbitType === "GEO" ? "Долгота точки стояния" : "Точка / фаза"}</dt>
          <dd>{satellite.phaseDeg}°</dd>
        </div>
        <div>
          <dt>Статус</dt>
          <dd>{statusText[satellite.status]}</dd>
        </div>
      </dl>
    </section>
  );
}
