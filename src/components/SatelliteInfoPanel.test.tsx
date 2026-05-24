import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { satellites } from "../data/satellites";
import { SatelliteInfoPanel } from "./SatelliteInfoPanel";

describe("SatelliteInfoPanel", () => {
  it("shows camera mode controls when a satellite is selected", () => {
    render(
      <SatelliteInfoPanel
        satellite={satellites[0]}
        cameraMode="satellite"
        isGroundMapVisible={false}
        onCameraModeChange={vi.fn()}
        onToggleGroundMap={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Общий обзор" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Вид со стороны спутника" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Вид со спутника" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Вид со спутника" })).toHaveClass("is-active");
    expect(screen.getByRole("button", { name: "Показать карту" })).toBeInTheDocument();
  });
});
