import { describe, expect, it } from "vitest";
import { satellites } from "../data/satellites";
import {
  EARTH_RADIUS,
  degreesToRadians,
  getCurrentAltitudeKm,
  getCurrentOrbitRadius,
  getGroundTrackGeoPoints,
  getApogeeAltitudeKm,
  getOrbitAngle,
  getOrbitPathPoints,
  getOrbitRadius,
  getOrbitalPeriodMin,
  getOrbitSummary,
  getPerigeeAltitudeKm,
  getSatellitePosition,
  getSubSatellitePoint,
} from "./orbit";

describe("orbit utilities", () => {
  it("converts degrees to radians", () => {
    expect(degreesToRadians(180)).toBeCloseTo(Math.PI);
    expect(degreesToRadians(90)).toBeCloseTo(Math.PI / 2);
  });

  it("scales altitude into scene orbit radius", () => {
    expect(getOrbitRadius(0)).toBe(EARTH_RADIUS);
    expect(getOrbitRadius(6_371)).toBe(2);
  });

  it("keeps circular orbit radius constant", () => {
    const satellite = satellites[0];

    expect(getCurrentOrbitRadius(satellite, 0)).toBeCloseTo(getCurrentOrbitRadius(satellite, 200));
  });

  it("changes radius and altitude for elliptical orbit", () => {
    const satellite = satellites.find((candidate) => candidate.orbitType === "MEO")!;
    const firstRadius = getCurrentOrbitRadius(satellite, 0);
    const laterRadius = getCurrentOrbitRadius(satellite, 1_200);

    expect(firstRadius).not.toBeCloseTo(laterRadius);
    expect(getCurrentAltitudeKm(satellite, 0)).not.toBeCloseTo(
      getCurrentAltitudeKm(satellite, 1_200),
    );
  });

  it("derives elliptical altitude bounds from the orbital radius", () => {
    const satellite = satellites.find((candidate) => candidate.id === "meo-1")!;

    expect(getPerigeeAltitudeKm(satellite)).toBeCloseTo(14_354.38);
    expect(getApogeeAltitudeKm(satellite)).toBeCloseTo(26_045.62);
  });

  it("computes a time-scaled orbit angle", () => {
    expect(getOrbitAngle(0, 100)).toBe(0);
    expect(getOrbitAngle(150, 100)).toBeCloseTo(Math.PI);
  });

  it("derives orbital period from the orbit radius", () => {
    expect(getOrbitalPeriodMin(satellites[0])).toBeCloseTo(95.5, 1);
    expect(getOrbitalPeriodMin(satellites.find((candidate) => candidate.id === "geo-1")!)).toBeCloseTo(
      1_435.7,
      1,
    );
  });

  it("places the satellite on its scaled orbit radius", () => {
    const satellite = satellites[0];
    const position = getSatellitePosition(satellite, 12);
    const distance = Math.hypot(...position);

    expect(distance).toBeCloseTo(getCurrentOrbitRadius(satellite, 12));
  });

  it("uses phase offset to separate satellites on the same orbit", () => {
    const firstGeo = satellites.find((satellite) => satellite.id === "geo-1");
    const secondGeo = satellites.find((satellite) => satellite.id === "geo-2");

    expect(firstGeo).toBeDefined();
    expect(secondGeo).toBeDefined();

    const firstPosition = getSatellitePosition(firstGeo!, 0);
    const secondPosition = getSatellitePosition(secondGeo!, 0);
    const separation = Math.hypot(
      firstPosition[0] - secondPosition[0],
      firstPosition[1] - secondPosition[1],
      firstPosition[2] - secondPosition[2],
    );

    expect(separation).toBeGreaterThan(2);
  });

  it("keeps zero-inclination orbits in the scene equatorial plane", () => {
    const satellite = satellites.find((candidate) => candidate.id === "geo-1")!;
    const position = getSatellitePosition(satellite, 25);

    expect(position[1]).toBeCloseTo(0);
  });

  it("builds a closed path for orbit rendering", () => {
    const points = getOrbitPathPoints(satellites[0], 24);
    const first = points[0];
    const last = points[points.length - 1];

    expect(points).toHaveLength(25);
    expect(last[0]).toBeCloseTo(first[0]);
    expect(last[1]).toBeCloseTo(first[1]);
    expect(last[2]).toBeCloseTo(first[2]);
  });

  it("computes sub-satellite latitude and longitude", () => {
    const point = getSubSatellitePoint(satellites[0], 0);

    expect(point.latitude).toBeGreaterThanOrEqual(-90);
    expect(point.latitude).toBeLessThanOrEqual(90);
    expect(point.longitude).toBeGreaterThanOrEqual(-180);
    expect(point.longitude).toBeLessThanOrEqual(180);
  });

  it("keeps GEO satellites over a fixed sub-satellite point", () => {
    const satellite = satellites.find((candidate) => candidate.id === "geo-1")!;
    const firstPoint = getSubSatellitePoint(satellite, 0);
    const laterPoint = getSubSatellitePoint(satellite, 5_000);

    expect(laterPoint.latitude).toBeCloseTo(firstPoint.latitude);
    expect(laterPoint.longitude).toBeCloseTo(firstPoint.longitude);
  });

  it("builds two earth-fixed ground track orbits in geographic coordinates", () => {
    const points = getGroundTrackGeoPoints(satellites[0], 12);

    expect(points).toHaveLength(25);
    expect(points[0].longitude).not.toBeCloseTo(points[points.length - 1].longitude);
    points.forEach((point) => {
      expect(point.latitude).toBeGreaterThanOrEqual(-90);
      expect(point.latitude).toBeLessThanOrEqual(90);
      expect(point.longitude).toBeGreaterThanOrEqual(-180);
      expect(point.longitude).toBeLessThanOrEqual(180);
    });
  });

  it("summarizes demo satellites by orbit type and status", () => {
    const summary = getOrbitSummary(satellites);

    expect(summary.total).toBe(9);
    expect(summary.byType).toEqual({ LEO: 4, MEO: 3, GEO: 2 });
    expect(summary.byStatus).toEqual({ active: 6, inactive: 3 });
  });
});
