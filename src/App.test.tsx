import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";

vi.mock("./components/Scene", () => ({
  Scene: ({ onSelectSatellite }: { onSelectSatellite: (satellite: { id: string }) => void }) => (
    <button type="button" data-testid="scene" onClick={() => onSelectSatellite({ id: "leo-1" })}>
      Scene
    </button>
  ),
}));

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as RenderingContext);
});

afterEach(() => {
  vi.restoreAllMocks();
  window.history.pushState({}, "", "/");
});

describe("App", () => {
  it("renders the application title", async () => {
    render(<App />);

    expect(screen.getByRole("navigation", { name: "Панель инструментов" })).toBeInTheDocument();
    await screen.findByTestId("scene");
  });

  it("renders the demo satellite summary", async () => {
    render(<App />);

    expect(screen.queryByText("Всего спутников")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Данные группировки спутников" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Данные спутника" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Справка" })).toBeInTheDocument();
    expect(await screen.findByTestId("scene")).toBeInTheDocument();
  });

  it("renders the empty satellite info state", async () => {
    render(<App />);

    expect(screen.queryByText("Спутник не выбран")).not.toBeInTheDocument();
    await screen.findByTestId("scene");
  });

  it("opens satellite info when a satellite is selected", async () => {
    render(<App />);

    fireEvent.click(await screen.findByTestId("scene"));

    expect(screen.getByRole("heading", { name: "LEO-1" })).toBeInTheDocument();
  });

  it("renders the light scene on the light route", () => {
    window.history.pushState({}, "", "/light");

    render(<App />);

    expect(screen.getByLabelText("Легкая 2D-сцена орбитальной группировки")).toBeInTheDocument();
    expect(screen.queryByTestId("scene")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Открыть 3D-версию" })).toHaveAttribute("href", "/");
  });
});
