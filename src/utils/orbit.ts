import type { SatelliteData } from "../types/satellite";

export const EARTH_RADIUS = 1;
export const EARTH_RADIUS_KM = 6_371;
export const TIME_SCALE = 20;
export const EARTH_ROTATION_SPEED = 0.035;
export const EARTH_ROTATION_OFFSET = -0.35;
export const GEO_ALTITUDE_KM = 35_786;
const EARTH_GRAVITATIONAL_PARAMETER_KM3_S2 = 398_600.4418;

export type Vector3Tuple = readonly [number, number, number];
export type GeoPoint = {
  latitude: number;
  longitude: number;
};

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function getOrbitRadius(altitudeKm: number): number {
  return EARTH_RADIUS + altitudeKm / EARTH_RADIUS_KM;
}

export function getOrbitalPeriodMin(satellite: SatelliteData): number {
  const semiMajorAxisKm = EARTH_RADIUS_KM + satellite.altitudeKm;
  const periodSeconds =
    Math.PI * 2 *
    Math.sqrt(semiMajorAxisKm ** 3 / EARTH_GRAVITATIONAL_PARAMETER_KM3_S2);

  return periodSeconds / 60;
}

export function getSimulationElapsedSeconds(): number {
  return performance.now() / 1000;
}

export function getEarthRotationAngle(elapsedSeconds: number): number {
  return EARTH_ROTATION_OFFSET + elapsedSeconds * EARTH_ROTATION_SPEED;
}

function normalizeLongitude(degrees: number): number {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

function isGeostationary(satellite: SatelliteData): boolean {
  return satellite.orbitType === "GEO";
}

export function getPerigeeAltitudeKm(satellite: SatelliteData): number {
  return (
    (getOrbitRadius(satellite.altitudeKm) * (1 - satellite.eccentricity) -
      EARTH_RADIUS) *
    EARTH_RADIUS_KM
  );
}

export function getApogeeAltitudeKm(satellite: SatelliteData): number {
  return (
    (getOrbitRadius(satellite.altitudeKm) * (1 + satellite.eccentricity) -
      EARTH_RADIUS) *
    EARTH_RADIUS_KM
  );
}

export function getCurrentOrbitRadius(
  satellite: SatelliteData,
  elapsedSeconds: number,
): number {
  const semiMajorAxis = getOrbitRadius(satellite.altitudeKm);

  if (satellite.eccentricity === 0) {
    return semiMajorAxis;
  }

  const trueAnomaly =
    getOrbitAngle(elapsedSeconds, getOrbitalPeriodMin(satellite)) +
    degreesToRadians(satellite.phaseDeg);

  return (
    (semiMajorAxis * (1 - satellite.eccentricity ** 2)) /
    (1 + satellite.eccentricity * Math.cos(trueAnomaly))
  );
}

export function getCurrentAltitudeKm(
  satellite: SatelliteData,
  elapsedSeconds: number,
): number {
  return (getCurrentOrbitRadius(satellite, elapsedSeconds) - EARTH_RADIUS) * EARTH_RADIUS_KM;
}

export function getOrbitAngle(elapsedSeconds: number, periodMin: number): number {
  const periodSeconds = periodMin * 60;
  const scaledElapsed = elapsedSeconds * TIME_SCALE;

  return ((scaledElapsed % periodSeconds) / periodSeconds) * Math.PI * 2;
}

export function getSatellitePosition(
  satellite: SatelliteData,
  elapsedSeconds: number,
): Vector3Tuple {
  const radius = getCurrentOrbitRadius(satellite, elapsedSeconds);
  const angle = getOrbitAngle(elapsedSeconds, getOrbitalPeriodMin(satellite)) + degreesToRadians(satellite.phaseDeg);
  const perigeeArgument = degreesToRadians(satellite.argumentOfPerigeeDeg);
  const inclinedAngle = angle + perigeeArgument;
  const inclination = degreesToRadians(satellite.inclinationDeg);
  const x = Math.cos(inclinedAngle) * radius;
  const orbitalZ = Math.sin(inclinedAngle) * radius;
  const y = orbitalZ * Math.sin(inclination);
  const z = orbitalZ * Math.cos(inclination);

  return [x, y, z];
}

export function getOrbitPathPoints(
  satellite: SatelliteData,
  segments = 160,
): Vector3Tuple[] {
  return Array.from({ length: segments + 1 }, (_, index) => {
    const progress = index / segments;
    const elapsedSeconds = (getOrbitalPeriodMin(satellite) * 60 * progress) / TIME_SCALE;

    return getSatellitePosition(satellite, elapsedSeconds);
  });
}

export function getSubSatellitePoint(
  satellite: SatelliteData,
  elapsedSeconds: number,
): GeoPoint {
  if (isGeostationary(satellite)) {
    return {
      latitude: 0,
      longitude: normalizeLongitude(satellite.phaseDeg),
    };
  }

  const [x, y, z] = getSatellitePosition(satellite, elapsedSeconds);
  const radius = Math.hypot(x, y, z);

  if (radius === 0) {
    return { latitude: 0, longitude: 0 };
  }

  return {
    latitude: (Math.asin(y / radius) * 180) / Math.PI,
    longitude: normalizeLongitude(
      ((Math.atan2(z, x) - getEarthRotationAngle(elapsedSeconds)) * 180) /
        Math.PI,
    ),
  };
}

export function getGroundTrackGeoPoints(
  satellite: SatelliteData,
  segmentsPerOrbit = 90,
  orbitCount = 2,
): GeoPoint[] {
  const segments = segmentsPerOrbit * orbitCount;

  return Array.from({ length: segments + 1 }, (_, index) => {
    const progress = index / segments;
    const elapsedSeconds = (getOrbitalPeriodMin(satellite) * 60 * progress * orbitCount) / TIME_SCALE;

    return getSubSatellitePoint(satellite, elapsedSeconds);
  });
}

export function getOrbitSummary(satellites: SatelliteData[]) {
  return satellites.reduce(
    (summary, satellite) => {
      summary.total += 1;
      summary.byType[satellite.orbitType] += 1;
      summary.byStatus[satellite.status] += 1;
      return summary;
    },
    {
      total: 0,
      byType: { LEO: 0, MEO: 0, GEO: 0 },
      byStatus: { active: 0, inactive: 0 },
    },
  );
}
