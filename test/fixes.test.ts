import * as React from "react";
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { initRuntime } from "../src/runtime";
import { PreferencesPanel, takeChosenFile } from "../src/preferences";
import {
  FALLBACK_LABELS,
  applyPreset,
  clampHotspot,
  clampScale,
  isDirty,
  managedRoles,
  isUsableSvg,
  parseConfig,
  patchCustomArt,
  resetTweaks,
  resolveAll,
  resolveRole,
  saveAsPreset,
  type Config,
} from "../src/presets";
import type { NumberInputProps, SafelightAPI } from "../src/safelight";
import { makeFakeApi, seededReact } from "../scripts/test-harness";

const ZOOM_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" fill="#fff" stroke="#111"/></svg>';

function render(api: SafelightAPI, seed?: { mode?: string; advOpen?: boolean }): string {
  initRuntime(seed ? { ...api, react: seededReact(React, seed) } : api);
  return renderToString(React.createElement(PreferencesPanel));
}

function squareZoomPreset(): Config {
  let cfg = applyPreset(parseConfig(""), "safelight");
  cfg = { ...cfg, overrides: { "zoom-in": "custom" }, custom: { "zoom-in": { svg: ZOOM_SVG, hotspotX: 12, hotspotY: 12 } }, scales: { pick: 0.4 } };
  return saveAsPreset(cfg, "Square zoom");
}

describe("role labels and size suffixes carry core's small type", () => {
  it("renders each role label and % suffix in core's 11px text class, which Larger text raises", () => {
    const { api } = makeFakeApi(React);
    const html = render(api, { advOpen: true });
    for (const label of ["Colour picker", "Zoom in", "Pan (dragging)", "Resize (↖↘)"]) {
      expect(html).toContain(`<span class="text-[11px] text-text-primary">${label}</span>`);
    }
    expect(html).not.toMatch(/<span(?![^>]*class=)[^>]*>%<\/span>/);
    expect(html).toContain('<span class="text-[11px] text-text-muted">%</span>');
  });
});

describe("size inputs fit their own values", () => {
  it("gives every per-cursor size input the Default size input's width, wide enough for 200", () => {
    const widths: (string | undefined)[] = [];
    const { api } = makeFakeApi(React);
    const ui = api.ui!;
    const record = (p: NumberInputProps) => {
      widths.push(p.width);
      return ui.NumberInput(p);
    };
    render({ ...api, ui: { ...ui, NumberInput: record } }, { advOpen: true });
    expect(widths.length).toBeGreaterThan(1);
    const [defaultWidth, ...rowWidths] = widths;
    expect(parseInt(defaultWidth ?? "0", 10)).toBeGreaterThanOrEqual(60);
    for (const w of rowWidths) expect(w).toBe(defaultWidth);
  });
});

describe("Reset tweaks returns to the selected preset", () => {
  it("keeps a saved preset's own custom SVGs and sizes", () => {
    const saved = squareZoomPreset();
    expect(resolveRole("zoom-in", saved).image).toBeTruthy();
    const tweaked: Config = { ...saved, overrides: { pick: "loupe" }, scales: { ...saved.scales, crosshair: 1.5 } };
    expect(isDirty(tweaked)).toBe(true);

    const reset = resetTweaks(tweaked);
    expect(resolveRole("zoom-in", reset).image).toBe(resolveRole("zoom-in", saved).image);
    expect(resolveRole("pick", reset)).toEqual(resolveRole("pick", saved));
    expect(isDirty(reset)).toBe(false);
  });

  it("keeps the default size", () => {
    const cfg: Config = { ...applyPreset(parseConfig(""), "safelight"), defaultScale: 0.9, overrides: { pick: "loupe" } };
    expect(resetTweaks(cfg).defaultScale).toBe(0.9);
    expect(resetTweaks(cfg).overrides).toEqual({});
  });
});

describe("custom hotspots stay inside their declared range and the image", () => {
  it("rounds and clamps typed values to 0..32", () => {
    expect(clampHotspot(-5)).toBe(0);
    expect(clampHotspot(99)).toBe(32);
    expect(clampHotspot(3.7)).toBe(4);
    expect(clampHotspot(Number.NaN)).toBe(0);
  });

  it("stores the clamped value when a hotspot is patched", () => {
    const cfg = parseConfig("");
    const a = patchCustomArt(cfg, "zoom-in", { svg: ZOOM_SVG, hotspotX: -5, hotspotY: 99 });
    expect(a.custom["zoom-in"]).toEqual({ svg: ZOOM_SVG, hotspotX: 0, hotspotY: 32 });
    const b = patchCustomArt(a, "zoom-in", { hotspotX: 3.7 });
    expect(b.custom["zoom-in"]?.hotspotX).toBe(4);
  });

  it("never registers a hotspot outside the scaled image", () => {
    const cfg: Config = { ...parseConfig(""), overrides: { "zoom-in": "custom" }, custom: { "zoom-in": { svg: ZOOM_SVG, hotspotX: 32, hotspotY: 32 } } };
    const c = resolveRole("zoom-in", cfg);
    const size = Number(c.image?.match(/width="(\d+)"/)?.[1]);
    expect(c.hotspotX).toBeLessThan(size);
    expect(c.hotspotY).toBeLessThan(size);
  });

  it("clamps hotspots read back from a stored or imported config", () => {
    const cfg = parseConfig(JSON.stringify({ version: 2, custom: { "zoom-in": { svg: ZOOM_SVG, hotspotX: -3, hotspotY: 40.2 } } }));
    expect(cfg.custom["zoom-in"]).toEqual({ svg: ZOOM_SVG, hotspotX: 0, hotspotY: 32 });
  });
});

describe("the import file input", () => {
  it("clears its value after a file is taken, so choosing the same file again fires a change", () => {
    const file = { name: "export-preset.json" };
    const input = { files: [file], value: "C:\\fakepath\\export-preset.json" };
    expect(takeChosenFile(input)).toBe(file);
    expect(input.value).toBe("");
  });
});

describe("the system-cursor preview", () => {
  it("puts the OS badge on a theme surface, not the light/dark art backdrop", () => {
    const { api } = makeFakeApi(React);
    const html = render(api, { advOpen: true });
    const osBox = html.match(/<div style="([^"]*)"[^>]*><span data-badge="">OS<\/span><\/div>/);
    expect(osBox).toBeTruthy();
    expect(osBox?.[1]).toContain("background:var(--color-surface-2)");
    expect(osBox?.[1]).not.toContain("linear-gradient");
  });
});

describe("the crop rotate cursor", () => {
  const withRotate: Record<string, string> = { ...FALLBACK_LABELS, "crop-rotate": "Rotate" };
  const { "crop-rotate": _gone, ...withoutRotate } = withRotate;

  it("is managed only on a host whose cursor vocabulary has it", () => {
    expect(managedRoles(withRotate)).toContain("crop-rotate");
    expect(managedRoles(withoutRotate)).not.toContain("crop-rotate");
    expect(managedRoles(undefined)).not.toContain("crop-rotate");
  });

  it("follows the default size", () => {
    const cfg: Config = { ...parseConfig(""), defaultScale: 0.9 };
    const rotate = resolveAll(cfg, managedRoles(withRotate)).find((c) => c.id === "crop-rotate");
    expect(rotate?.image).toContain(`width="${Math.round(24 * 0.9)}"`);
    expect(rotate?.fallback).toBe("grab");
  });

  it("gets a row in Preferences when the host has it, and none when it doesn't", () => {
    const { api } = makeFakeApi(React);
    expect(render({ ...api, cursors: { ...api.cursors, labels: withRotate } })).toContain(">Rotate</span>");
    expect(render({ ...api, cursors: { ...api.cursors, labels: withoutRotate } })).not.toContain(">Rotate</span>");
  });
});

describe("an unreadable custom SVG", () => {
  it("is not registered as an image", () => {
    expect(isUsableSvg("<svg nonsense")).toBe(false);
    expect(isUsableSvg(ZOOM_SVG)).toBe(true);
    expect(isUsableSvg('<?xml version="1.0"?>\n' + ZOOM_SVG)).toBe(true);
    const cfg: Config = { ...parseConfig(""), overrides: { "zoom-in": "custom" }, custom: { "zoom-in": { svg: "<svg nonsense", hotspotX: 12, hotspotY: 12 } } };
    expect(resolveRole("zoom-in", cfg)).toEqual({ id: "zoom-in", css: "zoom-in" });
  });

  it("says so under the SVG field", () => {
    const { api, store } = makeFakeApi(React);
    store.config = JSON.stringify({ version: 2, overrides: { "zoom-in": "custom" }, custom: { "zoom-in": { svg: "<svg nonsense", hotspotX: 12, hotspotY: 12 } } });
    expect(render(api)).toContain('role="alert"');
    store.config = JSON.stringify({ version: 2, overrides: { "zoom-in": "custom" }, custom: { "zoom-in": { svg: ZOOM_SVG, hotspotX: 12, hotspotY: 12 } } });
    expect(render(api)).not.toContain('role="alert"');
  });
});

describe("cursor sizes snap to the inputs' 5% step", () => {
  it("rounds to the nearest 5% inside the range", () => {
    expect(clampScale(0.63)).toBeCloseTo(0.65, 9);
    expect(clampScale(0.62)).toBeCloseTo(0.6, 9);
    expect(clampScale(0.07)).toBeCloseTo(0.35, 9);
    expect(clampScale(2.4)).toBeCloseTo(2, 9);
  });
});

describe("the delete confirmation", () => {
  it("keeps the preset's name out of the uppercase Section title", () => {
    const { api, store } = makeFakeApi(React);
    store.config = JSON.stringify(squareZoomPreset());
    const html = render(api, { mode: "delete" });
    expect(html).toContain("<section><div>Delete preset</div>");
    expect(html).not.toMatch(/<section><div>[^<]*Square zoom/);
    expect(html).toContain("Square zoom");
  });
});

describe("README", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  it("describes the Default preset's picker as the target ring", () => {
    expect(readme).not.toContain("clean eyedropper");
    expect(readme).toMatch(/target[- ]ring/i);
  });
  it("names Preferences, and the Developer Tools extension for a dev folder", () => {
    expect(readme).not.toContain("Settings ▸");
    expect(readme).toContain("Preferences");
    expect(readme).toContain("Developer Tools");
  });
});
