import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { satellites } from "../data/satellites";
import { ConstellationEditor } from "./ConstellationEditor";

describe("ConstellationEditor", () => {
  it("renders editable satellite rows when open", () => {
    render(
      <ConstellationEditor
        satellites={satellites}
        isOpen
        onToggle={vi.fn()}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Скрыть данные" })).toBeInTheDocument();
    expect(screen.getByDisplayValue("LEO-1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Добавить спутник" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Сохранить изменения" })).toBeInTheDocument();
  });

  it("applies table changes immediately", () => {
    const handleChange = vi.fn();
    render(
      <ConstellationEditor
        satellites={satellites}
        isOpen
        onToggle={vi.fn()}
        onChange={handleChange}
        onReset={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByDisplayValue("550"), { target: { value: "600" } });

    expect(handleChange).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ id: "leo-1", altitudeKm: 600 })]),
    );
  });

  it("locks GEO orbital fields and keeps only the station longitude editable", () => {
    render(
      <ConstellationEditor
        satellites={satellites}
        isOpen
        onToggle={vi.fn()}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getAllByDisplayValue("35786")[0]).toBeDisabled();
    screen
      .getAllByLabelText("Долгота точки стояния")
      .forEach((input) => expect(input).not.toBeDisabled());
    expect(screen.queryByRole("columnheader", { name: "Период" })).not.toBeInTheDocument();
  });
});
