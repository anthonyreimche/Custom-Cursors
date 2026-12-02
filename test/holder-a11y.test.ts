import * as React from "react";
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { applyCursors, initRuntime } from "../src/runtime";
import { PreferencesPanel } from "../src/preferences";
import { FALLBACK_LABELS, allPresets, importPresets, parseConfig, saveAsPreset, exportPresets, type Config, type CursorContribution } from "../src/presets";
import type { SafelightAPI } from "../src/safelight";
import { makeFakeApi, seededReact } from "../scripts/test-harness";

const ZOOM_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" fill="#fff" stroke="#111"/></svg>';
const CROP_ROTATE = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M9 18A9 9 0 0 1 18 9"/></svg>';
const SELF = "com.safelight.custom-cursors";

/** Core's cursor registry rule: the first extension to register a token keeps it. */
function firstWinsRegistry() {
  const held: Record<string, { by: string; c: CursorContribution }> = {};
  const toCss = (c: CursorContribution) =>
    c.css ?? `url("data:image/svg+xml,${encodeURIComponent((c.image ?? "").trim())}") ${c.hotspotX ?? 0} ${c.hotspotY ?? 0}, ${c.fallback ?? "auto"}`;
  const register = (by: string, c: CursorContribution) => {
    const holder = held[c.id];
    if (holder && holder.by !== by) {
      calls.ignored.push(`${by}:${c.id}`);
      return;
    }
    held[c.id] = { by, c };
  };
  const calls = { ignored: [] as string[] };
  const resolve = (id: string) => (held[id] ? toCss(held[id].c) : id);
  const unload = (by: string) => {
    for (const id of Object.keys(held)) if (held[id].by === by) delete held[id];
  };
  return { register, resolve, unload, calls };
}

const labels: Record<string, string> = { ...FALLBACK_LABELS, "crop-rotate": "Rotate" };

function hostWithRegistry(config?: Config) {
  const reg = firstWinsRegistry();
  const { api, store } = makeFakeApi(React, config ? JSON.stringify(config) : undefined);
  const host: SafelightAPI = { ...api, registerCursor: (c: CursorContribution) => reg.register(SELF, c), cursors: { labels, resolve: reg.resolve } };
  return { host, reg, store };
}

const rotateArc: Config = { ...parseConfig(""), overrides: { "crop-rotate": "rotate" }, defaultScale: 0.5 };

describe("a cursor token another extension already holds", () => {
  it("is not re-registered on every edit while that extension still holds it", () => {
    const { host, reg } = hostWithRegistry();
    reg.register("safelight.crop", { id: "crop-rotate", image: CROP_ROTATE, hotspotX: 12, hotspotY: 12, fallback: "grab" });
    initRuntime(host);
    applyCursors(rotateArc);
    applyCursors({ ...rotateArc, defaultScale: 0.7 });
    applyCursors({ ...rotateArc, defaultScale: 0.9 });
    expect(reg.calls.ignored.filter((c) => c.endsWith(":crop-rotate"))).toHaveLength(1);
  });

  it("is taken over once the holder lets go of it", () => {
    const { host, reg } = hostWithRegistry();
    reg.register("safelight.crop", { id: "crop-rotate", image: CROP_ROTATE, hotspotX: 12, hotspotY: 12, fallback: "grab" });
    initRuntime(host);
    applyCursors(rotateArc);
    reg.unload("safelight.crop");
    applyCursors(rotateArc);
    expect(reg.resolve("crop-rotate")).toContain(encodeURIComponent('width="12"'));
  });

  it("disables that cursor's row and says why, instead of showing a setting that does nothing", () => {
    const { host, reg } = hostWithRegistry(rotateArc);
    reg.register("safelight.crop", { id: "crop-rotate", image: CROP_ROTATE, hotspotX: 12, hotspotY: 12, fallback: "grab" });
    initRuntime(host);
    applyCursors(rotateArc);
    const html = renderToString(React.createElement(PreferencesPanel));
    const row = html.slice(html.indexOf(">Rotate</span>"), html.indexOf("Pan and resize"));
    expect(row).toMatch(/<select[^>]*disabled/);
    expect(row).toContain("Another extension is drawing this cursor");
    expect(row).not.toContain('type="number"');
    expect(row).toContain(encodeURIComponent(CROP_ROTATE));
  });

  it("leaves rows it holds itself enabled", () => {
    const { host } = hostWithRegistry(rotateArc);
    initRuntime(host);
    applyCursors(rotateArc);
    const html = renderToString(React.createElement(PreferencesPanel));
    expect(html).not.toMatch(/<select[^>]*disabled/);
  });
});

describe("form controls have accessible names", () => {
  function renderAll(config: Config): string {
    const { api, store } = makeFakeApi(React);
    store.config = JSON.stringify(config);
    initRuntime({ ...api, react: seededReact(React, { advOpen: true }) });
    return renderToString(React.createElement(PreferencesPanel));
  }
  const custom: Config = { ...parseConfig(""), overrides: { "zoom-in": "custom" }, custom: { "zoom-in": { svg: ZOOM_SVG, hotspotX: 12, hotspotY: 12 } } };

  it("names every dropdown and number field", () => {
    const html = renderAll(custom);
    const selects = [...html.matchAll(/<select[^>]*>/g)].map((m) => m[0]);
    const numbers = [...html.matchAll(/<input[^>]*type="number"[^>]*>/g)].map((m) => m[0]);
    expect(selects.length).toBeGreaterThan(5);
    expect(numbers.length).toBeGreaterThan(5);
    for (const el of [...selects, ...numbers]) expect(el).toMatch(/aria-label="[^"]+"/);
  });

  it("names the preset picker, sizes and hotspots after what they set", () => {
    const html = renderAll(custom);
    expect(html).toMatch(/<select[^>]*aria-label="Preset"/);
    expect(html).toMatch(/<select[^>]*aria-label="Zoom in cursor"/);
    expect(html).toMatch(/aria-label="Zoom in size"/);
    expect(html).toMatch(/aria-label="Default size"/);
    expect(html).toMatch(/aria-label="Zoom in hotspot X"/);
    expect(html).toMatch(/aria-label="Zoom in hotspot Y"/);
  });

  it("lines the custom SVG editor up with the row's dropdown", () => {
    const html = renderAll(custom);
    const labelCol = Number(html.match(/<div style="width:(\d+)px;flex-shrink:0"/)?.[1]);
    const rowGap = Number(html.match(/<div style="display:flex;gap:(\d+)px;align-items:center;padding:4px 0/)?.[1]);
    const editorIndent = Number(html.match(/padding:2px 0 6px (\d+)px/)?.[1]);
    expect(labelCol).toBeGreaterThan(0);
    expect(editorIndent).toBe(labelCol + rowGap);
  });
});

describe("importing a preset whose name is taken", () => {
  it("gives the copy a name the list can tell apart", () => {
    const saved = saveAsPreset(parseConfig(""), "Square zoom");
    const r = importPresets(saved, exportPresets(saved.userPresets));
    const twice = importPresets(r.config, exportPresets(saved.userPresets));
    const names = allPresets(twice.config).map((p) => p.label);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toEqual(["Default", "Square zoom", "Square zoom (2)", "Square zoom (3)"]);
  });

  it("also separates duplicates inside one import", () => {
    const base = parseConfig("");
    const r = importPresets(base, JSON.stringify({ presets: [{ label: "A", map: {} }, { label: "A", map: {} }] }));
    expect(r.config.userPresets.map((p) => p.label)).toEqual(["A", "A (2)"]);
  });
});

describe("README matches the panel", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  it("says native cursors show a dash, not a disabled control", () => {
    expect(readme).not.toContain("size control is disabled");
  });
  it("doesn't call System default Safelight's built-in cursor for every role", () => {
    expect(readme).not.toContain("Safelight's built-in cursor for that role");
  });
});
