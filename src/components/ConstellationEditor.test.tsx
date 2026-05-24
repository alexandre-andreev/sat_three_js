import { render, screen } from "@testing-library/react";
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
});
