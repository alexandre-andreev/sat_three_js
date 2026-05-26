import type { ChangeEvent } from "react";
import { useEffect, useRef, useState } from "react";
import type { OrbitType, SatelliteData, SatelliteStatus } from "../types/satellite";
import { GEO_ALTITUDE_KM } from "../utils/orbit";

type ConstellationEditorProps = {
  satellites: SatelliteData[];
  isOpen: boolean;
  onToggle: () => void;
  onChange: (satellites: SatelliteData[]) => void;
  onReset: () => void;
};

const orbitTypes: OrbitType[] = ["LEO", "MEO", "GEO"];
const statuses: SatelliteStatus[] = ["active", "inactive"];

const numericFields = [
  "altitudeKm",
  "eccentricity",
  "argumentOfPerigeeDeg",
  "inclinationDeg",
  "phaseDeg",
] as const;

type NumericField = (typeof numericFields)[number];

function createSatellite(index: number): SatelliteData {
  return {
    id: `custom-${Date.now()}-${index}`,
    name: `SAT-${index}`,
    orbitType: "LEO",
    altitudeKm: 700,
    eccentricity: 0,
    argumentOfPerigeeDeg: 0,
    inclinationDeg: 55,
    phaseDeg: 0,
    status: "active",
  };
}

function clampSatellite(satellite: SatelliteData): SatelliteData {
  const clampedSatellite = {
    ...satellite,
    altitudeKm: Math.max(160, satellite.altitudeKm),
    eccentricity: Math.min(0.75, Math.max(0, satellite.eccentricity)),
    inclinationDeg: Math.min(180, Math.max(0, satellite.inclinationDeg)),
  };

  if (clampedSatellite.orbitType === "GEO") {
    return {
      ...clampedSatellite,
      altitudeKm: GEO_ALTITUDE_KM,
      eccentricity: 0,
      argumentOfPerigeeDeg: 0,
      inclinationDeg: 0,
    };
  }

  return clampedSatellite;
}

export function ConstellationEditor({
  satellites,
  isOpen,
  onToggle,
  onChange,
  onReset,
}: ConstellationEditorProps) {
  const [draftSatellites, setDraftSatellites] = useState<SatelliteData[]>(satellites);
  const [newSatelliteIds, setNewSatelliteIds] = useState<Set<string>>(new Set());
  const pendingFocusId = useRef<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (isOpen) {
      setDraftSatellites(satellites);
      setNewSatelliteIds(new Set());
    }
  }, [isOpen, satellites]);

  useEffect(() => {
    if (!pendingFocusId.current) {
      return;
    }

    const input = inputRefs.current[pendingFocusId.current];
    input?.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    input?.focus();
    input?.select();
    pendingFocusId.current = null;
  }, [draftSatellites]);

  const updateSatellite = (id: string, patch: Partial<SatelliteData>) => {
    const nextSatellites = draftSatellites.map((satellite) =>
      satellite.id === id ? clampSatellite({ ...satellite, ...patch }) : satellite,
    );
    setDraftSatellites(nextSatellites);
    onChange(nextSatellites);
  };

  const handleNumericChange =
    (satellite: SatelliteData, field: NumericField) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      updateSatellite(satellite.id, { [field]: Number(event.target.value) });
    };

  return (
    <section className={`editor-panel ${isOpen ? "is-open" : ""}`} aria-label="Редактор группировки">
      {isOpen ? (
        <div className="editor-body">
          <button className="editor-toggle editor-toggle-floating" type="button" onClick={onToggle}>
            Скрыть данные
          </button>
          <div className="editor-actions">
            <button
              type="button"
              onClick={() => {
                const satellite = createSatellite(draftSatellites.length + 1);
                const nextSatellites = [...draftSatellites, satellite];
                pendingFocusId.current = satellite.id;
                setNewSatelliteIds((currentIds) => new Set([...currentIds, satellite.id]));
                setDraftSatellites(nextSatellites);
                onChange(nextSatellites);
              }}
            >
              Добавить спутник
            </button>
            <button
              type="button"
              onClick={() => {
                onChange(draftSatellites);
                setNewSatelliteIds(new Set());
              }}
            >
              Сохранить изменения
            </button>
            <button type="button" onClick={onReset}>
              Сбросить
            </button>
          </div>
          <div className="editor-table-wrap">
            <table className="editor-table">
              <thead>
                <tr>
                  <th>Название</th>
                  <th>Тип</th>
                  <th>Высота / БПО</th>
                  <th>e</th>
                  <th>ω</th>
                  <th>i</th>
                  <th>Фаза / точка</th>
                  <th>Статус</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {draftSatellites.map((satellite) => (
                  <tr
                    key={satellite.id}
                    className={newSatelliteIds.has(satellite.id) ? "is-new-row" : ""}
                  >
                    <td>
                      <input
                        ref={(input) => {
                          inputRefs.current[satellite.id] = input;
                        }}
                        value={satellite.name}
                        onChange={(event) =>
                          updateSatellite(satellite.id, { name: event.target.value })
                        }
                      />
                    </td>
                    <td>
                      <select
                        value={satellite.orbitType}
                        onChange={(event) =>
                          updateSatellite(satellite.id, {
                            orbitType: event.target.value as OrbitType,
                          })
                        }
                      >
                        {orbitTypes.map((orbitType) => (
                          <option key={orbitType} value={orbitType}>
                            {orbitType}
                          </option>
                        ))}
                      </select>
                    </td>
                    {numericFields.map((field) => {
                      const isGeoAutoField =
                        satellite.orbitType === "GEO" && field !== "phaseDeg";

                      return (
                      <td key={field}>
                        <input
                          type="number"
                          step={field === "eccentricity" ? "0.01" : "1"}
                          value={satellite[field]}
                          disabled={isGeoAutoField}
                          aria-label={
                            satellite.orbitType === "GEO" && field === "phaseDeg"
                              ? "Долгота точки стояния"
                              : undefined
                          }
                          onChange={handleNumericChange(satellite, field)}
                        />
                      </td>
                      );
                    })}
                    <td>
                      <select
                        value={satellite.status}
                        onChange={(event) =>
                          updateSatellite(satellite.id, {
                            status: event.target.value as SatelliteStatus,
                          })
                        }
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => {
                          const nextSatellites = draftSatellites.filter(
                            (candidate) => candidate.id !== satellite.id,
                          );
                          setDraftSatellites(nextSatellites);
                          onChange(nextSatellites);
                        }}
                      >
                        Удалить
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </section>
  );
}
