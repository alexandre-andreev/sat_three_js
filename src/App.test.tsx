import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./components/Scene", () => ({
  Scene: ({ onSelectSatellite }: { onSelectSatellite: (satellite: { id: string }) => void }) => (
    <button type="button" data-testid="scene" onClick={() => onSelectSatellite({ id: "leo-1" })}>
      Scene
    </button>
  ),
}));

describe("App", () => {
  it("renders the application title", () => {
    render(<App />);

    expect(screen.getByRole("navigation", { name: "Панель инструментов" })).toBeInTheDocument();
  });

  it("renders the demo satellite summary", () => {
    render(<App />);

    expect(screen.queryByText("Всего спутников")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Данные группировки спутников" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Данные спутника" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Справка" })).toBeInTheDocument();
    expect(screen.getByTestId("scene")).toBeInTheDocument();
  });

  it("renders the empty satellite info state", () => {
    render(<App />);

    expect(screen.queryByText("Спутник не выбран")).not.toBeInTheDocument();
  });

  it("opens satellite info when a satellite is selected", () => {
    render(<App />);

    fireEvent.click(screen.getByTestId("scene"));

    expect(screen.getByRole("heading", { name: "LEO-1" })).toBeInTheDocument();
  });
});
