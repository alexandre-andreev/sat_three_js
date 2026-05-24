export type OrbitType = "LEO" | "MEO" | "GEO";

export type SatelliteStatus = "active" | "inactive";

export type SatelliteData = {
  id: string;
  name: string;
  orbitType: OrbitType;
  altitudeKm: number;
  eccentricity: number;
  argumentOfPerigeeDeg: number;
  inclinationDeg: number;
  periodMin: number;
  phaseDeg: number;
  status: SatelliteStatus;
};
