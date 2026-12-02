import * as React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { initRuntime } from "../src/runtime";
import { PreferencesPanel } from "../src/preferences";
import { allPresets, importPresets, exportPresets, isDirty, parseConfig, renamePreset, saveAsPreset, setRoleScale, type Config } from "../src/presets";
import { makeFakeApi } from "../scripts/test-harness";

const squareZoom = (): Config => saveAsPreset({ ...parseConfig(""), scales: { pick: 0.4 } }, "Square zoom");
const labels = (c: Config) => allPresets(c).map((p) => p.label);

describe("a cursor size that matches the default size again", () => {
  it("is not a change once the default size comes back to the preset's", () => {
    let cfg = { ...squareZoom(), defaultScale: 0.8 };
    cfg = setRoleScale(cfg, "crop-move", 0.6);
    expect(cfg.scales).toEqual({ pick: 0.4, "crop-move": 0.6 });
    cfg = { ...cfg, defaultScale: 0.6 };
    expect(isDirty(cfg)).toBe(false);
  });

  it("still counts a cursor whose shown size differs from the preset's", () => {
    const cfg = { ...setRoleScale({ ...squareZoom(), defaultScale: 0.8 }, "crop-move", 0.7), defaultScale: 0.6 };
    expect(isDirty(cfg)).toBe(true);
  });

  it("still counts a changed default size on a saved preset", () => {
    expect(isDirty({ ...squareZoom(), defaultScale: 0.8 })).toBe(true);
  });
});

describe("preset names that only read as duplicates", () => {
  it("treats a name differing only in case as taken", () => {
    expect(labels(saveAsPreset(parseConfig(""), "default"))).toEqual(["Default", "default (2)"]);
    expect(labels(saveAsPreset(squareZoom(), "SQUARE ZOOM"))).toEqual(["Default", "Square zoom", "SQUARE ZOOM (2)"]);
  });

  it("leaves off the list's own (saved) suffix when a name is typed with it", () => {
    expect(labels(saveAsPreset(squareZoom(), "Square zoom (saved)"))).toEqual(["Default", "Square zoom", "Square zoom (2)"]);
    expect(labels(saveAsPreset(parseConfig(""), "Mine (Saved)"))).toEqual(["Default", "Mine"]);
  });

  it("applies the same rules to Rename, and keeps a preset's own name in another case", () => {
    const b = saveAsPreset(squareZoom(), "B");
    expect(labels(renamePreset(b, b.preset, "square zoom (saved)"))).toEqual(["Default", "Square zoom", "square zoom (2)"]);
    expect(labels(renamePreset(b, b.preset, "b"))).toEqual(["Default", "Square zoom", "b"]);
  });

  it("applies the same rules to imported presets", () => {
    const json = exportPresets([{ id: "x", label: "square ZOOM (saved)", map: {} }]);
    expect(labels(importPresets(squareZoom(), json).config)).toEqual(["Default", "Square zoom", "square ZOOM (2)"]);
  });
});

describe("the Pan and resize disclosure", () => {
  it("sits at the start of its own row, like the role labels above it", () => {
    const { api } = makeFakeApi(React);
    initRuntime(api);
    const html = renderToString(React.createElement(PreferencesPanel));
    expect(html).toMatch(/<div style="display:flex;(?![^"]*column)[^"]*"><button[^>]*aria-expanded="false"[^>]*>▸ Pan and resize<\/button><\/div>/);
  });
});
