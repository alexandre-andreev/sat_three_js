import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { ConstellationEditor } from "./components/ConstellationEditor";
import { GroundMapPanel } from "./components/GroundMapPanel";
import { LightScene } from "./components/LightScene";
import { SatelliteInfoPanel } from "./components/SatelliteInfoPanel";
import { satellites as demoSatellites } from "./data/satellites";
import type { CameraMode } from "./types/camera";
import type { SatelliteData } from "./types/satellite";
import { getOrbitSummary } from "./utils/orbit";

const Scene = lazy(() => import("./components/Scene").then((module) => ({ default: module.Scene })));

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

export default function App() {
  const [isLightMode] = useState(() => window.location.pathname.startsWith("/light"));
  const [shouldRedirectToLight] = useState(
    () => !isLightMode && !canCreateWebGLContext(),
  );
  const [satellites, setSatellites] = useState<SatelliteData[]>(demoSatellites);
  const [selectedSatelliteId, setSelectedSatelliteId] = useState<string | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>("overview");
  const [isGroundMapVisible, setIsGroundMapVisible] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSatellitePanelVisible, setIsSatellitePanelVisible] = useState(false);
  const [isGroupPanelVisible, setIsGroupPanelVisible] = useState(false);
  const [isHelpVisible, setIsHelpVisible] = useState(true);
  const [areOrbitsVisible, setAreOrbitsVisible] = useState(false);
  const selectedSatellite = useMemo(
    () => satellites.find((satellite) => satellite.id === selectedSatelliteId) ?? null,
    [satellites, selectedSatelliteId],
  );
  const orbitSummary = useMemo(() => getOrbitSummary(satellites), [satellites]);
  const orbitRows = useMemo(
    () => [
      {
        label: "LEO",
        description: "низкие круговые орбиты",
        value: orbitSummary.byType.LEO,
      },
      {
        label: "MEO",
        description: "эллиптические орбиты",
        value: orbitSummary.byType.MEO,
      },
      {
        label: "GEO",
        description: "геостационарные орбиты",
        value: orbitSummary.byType.GEO,
      },
    ],
    [orbitSummary],
  );

  useEffect(() => {
    if (!selectedSatelliteId) {
      setCameraMode("overview");
      setIsGroundMapVisible(false);
    }
  }, [selectedSatelliteId]);

  useEffect(() => {
    if (selectedSatelliteId && !selectedSatellite) {
      setSelectedSatelliteId(null);
    }
  }, [selectedSatellite, selectedSatelliteId]);

  const handleSelectSatellite = (satellite: SatelliteData | null) => {
    setSelectedSatelliteId(satellite?.id ?? null);

    if (satellite) {
      setIsSatellitePanelVisible(true);
    }
  };

  useEffect(() => {
    if (shouldRedirectToLight) {
      window.location.replace("/light.html");
    }
  }, [shouldRedirectToLight]);

  if (shouldRedirectToLight) {
    return (
      <main className="app-shell">
        <div className="webgl-error">
          <p>Открываем легкую версию.</p>
          <p className="webgl-error-detail">
            WebGL недоступен, поэтому загружается 2D-версия без GPU.
          </p>
          <a className="webgl-error-link" href="/light.html">
            Открыть легкую версию
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className={`app-shell ${isLightMode ? "is-light-mode" : ""}`}>
      {isLightMode ? (
        <LightScene
          satellites={satellites}
          selectedSatelliteId={selectedSatelliteId}
          areOrbitsVisible={areOrbitsVisible}
          onSelectSatellite={handleSelectSatellite}
        />
      ) : (
        <Suspense
          fallback={
            <div className="scene-loading">
              <p>Загрузка 3D…</p>
            </div>
          }
        >
          <Scene
            satellites={satellites}
            selectedSatelliteId={selectedSatelliteId}
            cameraMode={cameraMode}
            areOrbitsVisible={areOrbitsVisible}
            onSelectSatellite={handleSelectSatellite}
          />
        </Suspense>
      )}
      <nav className="tool-bar" aria-label="Панель инструментов">
        <a
          className="tool-link"
          href={isLightMode ? "/" : "/light.html"}
          aria-label={isLightMode ? "Открыть 3D-версию" : "Открыть легкую версию"}
          data-tooltip={isLightMode ? "Открыть 3D-версию" : "Открыть легкую версию"}
        >
          {isLightMode ? "3D" : "L"}
        </a>
        <button
          className={areOrbitsVisible ? "is-active" : ""}
          type="button"
          aria-label={areOrbitsVisible ? "Скрыть орбиты" : "Показать орбиты"}
          data-tooltip={areOrbitsVisible ? "Скрыть орбиты" : "Показать орбиты"}
          onClick={() => setAreOrbitsVisible((isVisible) => !isVisible)}
        >
          ◎
        </button>
        <button
          className={isSatellitePanelVisible ? "is-active" : ""}
          type="button"
          aria-label="Данные спутника"
          data-tooltip="Данные спутника"
          onClick={() => setIsSatellitePanelVisible((isVisible) => !isVisible)}
        >
          ◉
        </button>
        <button
          className={isGroupPanelVisible ? "is-active" : ""}
          type="button"
          aria-label="Данные группировки спутников"
          data-tooltip="Данные группировки спутников"
          onClick={() => setIsGroupPanelVisible((isVisible) => !isVisible)}
        >
          ☷
        </button>
        <button
          className={isHelpVisible ? "is-active" : ""}
          type="button"
          aria-label="Справка"
          data-tooltip="Справка"
          onClick={() => setIsHelpVisible(true)}
        >
          ?
        </button>
      </nav>
      {isGroupPanelVisible ? (
        <aside className="hud-panel" aria-labelledby="app-title">
          <h1 id="app-title">Группировка спутников</h1>
          <div className="total-count" aria-label="Всего спутников">
            <span>Всего спутников</span>
            <strong>{orbitSummary.total}</strong>
          </div>
          <dl className="orbit-list" aria-label="Состав орбитальной группировки">
            {orbitRows.map((row) => (
              <div key={row.label}>
                <dt>
                  <span>{row.label}</span>
                  <small>{row.description}</small>
                </dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
          <button className="editor-toggle" type="button" onClick={() => setIsEditorOpen((isOpen) => !isOpen)}>
            {isEditorOpen ? "Скрыть данные" : "Данные группировки"}
          </button>
        </aside>
      ) : null}
      {isSatellitePanelVisible ? (
        <SatelliteInfoPanel
          satellite={selectedSatellite}
          cameraMode={cameraMode}
          isLightMode={isLightMode}
          isGroundMapVisible={isGroundMapVisible}
          onCameraModeChange={setCameraMode}
          onToggleGroundMap={() => setIsGroundMapVisible((isVisible) => !isVisible)}
        />
      ) : null}
      {selectedSatellite && isGroundMapVisible ? (
        <GroundMapPanel
          satellite={selectedSatellite}
          onClose={() => setIsGroundMapVisible(false)}
        />
      ) : null}
      <ConstellationEditor
        satellites={satellites}
        isOpen={isEditorOpen}
        onToggle={() => setIsEditorOpen(false)}
        onChange={setSatellites}
        onReset={() => {
          setSatellites(demoSatellites);
          setSelectedSatelliteId(null);
        }}
      />
      {isHelpVisible ? (
        <div className="help-backdrop" role="presentation">
          <section className="help-dialog" role="dialog" aria-modal="false" aria-labelledby="help-title">
            <div className="help-header">
              <h2 id="help-title">О программе</h2>
              <button type="button" onClick={() => setIsHelpVisible(false)} aria-label="Закрыть справку">
                ×
              </button>
            </div>
            <p>
              Satellite Earth 3D показывает орбитальную группировку вокруг Земли:
              орбиты, движение спутников, параметры выбранного аппарата и карту
              подспутниковой точки.
            </p>
            <p>
              Если 3D-сцена не запускается из-за драйверов или отсутствия GPU,
              откройте легкую версию через кнопку L.
            </p>
            <p>
              Для включения и отключения элементов сцены используйте панель с
              кнопками в левом верхнем углу экрана.
            </p>
            <p>Для управления сценой используйте мышь.</p>
            <ul>
              <li>Колесо мыши: приближение и отдаление.</li>
              <li>Мышь влево-вправо-вперед-назад: вращение сцены в общем обзоре.</li>
              <li>Клик по спутнику: выбор аппарата.</li>
              <li>Клик мимо объектов: сброс выбора.</li>
              <li>В панели спутника доступны режимы камер и карта трассы.</li>
            </ul>
          </section>
        </div>
      ) : null}
    </main>
  );
}
