import * as React from "react";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyCursors, heldElsewhereCss, initRuntime, reclaimCursors } from "../src/runtime";
import {
  FALLBACK_LABELS,
  allPresets,
  isDirty,
  parseConfig,
  renamePreset,
  saveAsPreset,
  setRoleScale,
  type Config,
  type CursorContribution,
} from "../src/presets";
import type { SafelightAPI } from "../src/safelight";
import { makeFakeApi } from "../scripts/test-harness";

const SELF = "com.safelight.custom-cursors";
// Crop registers the very art core ships for this token, so while Crop holds it
// and after Crop lets go, resolve() returns the same string.
const CORE_ROTATE: CursorContribution = {
  id: "crop-rotate",
  image: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M9 18A9 9 0 0 1 18 9"/></svg>',
  hotspotX: 12,
  hotspotY: 12,
  fallback: "grab",
};

/** Core's cursor store: built-in specs, first extension to register keeps a token,
 *  and unloading an extension restores the built-in spec. */
function coreRegistry() {
  const toCss = (c: CursorContribution) =>
    c.css ?? `url("data:image/svg+xml,${encodeURIComponent((c.image ?? "").trim())}") ${c.hotspotX ?? 0} ${c.hotspotY ?? 0}, ${c.fallback ?? "auto"}`;
  const builtin: Record<string, CursorContribution> = { "crop-rotate": CORE_ROTATE };
  const held: Record<string, { by?: string; c: CursorContribution }> = { "crop-rotate": { c: CORE_ROTATE } };
  const ignored: string[] = [];
  return {
    ignored,
    register(by: string, c: CursorContribution) {
      const holder = held[c.id]?.by;
      if (holder !== undefined && holder !== by) {
        ignored.push(`${by}:${c.id}`);
        return;
      }
      held[c.id] = { by, c };
    },
    resolve: (id: string) => (held[id] ? toCss(held[id].c) : id),
    unload(by: string) {
      for (const id of Object.keys(held)) {
        if (held[id].by !== by) continue;
        if (builtin[id]) held[id] = { c: builtin[id] };
        else delete held[id];
      }
    },
  };
}

const rotateArc: Config = { ...parseConfig(""), overrides: { "crop-rotate": "rotate" }, defaultScale: 0.5 };

function cropHoldsRotate() {
  const reg = coreRegistry();
  const { api } = makeFakeApi(React, JSON.stringify(rotateArc));
  const host: SafelightAPI = {
    ...api,
    registerCursor: (c: CursorContribution) => reg.register(SELF, c),
    cursors: { labels: { ...FALLBACK_LABELS, "crop-rotate": "Rotate" }, resolve: reg.resolve },
  };
  reg.register("safelight.crop", CORE_ROTATE);
  initRuntime(host);
  applyCursors(rotateArc);
  return reg;
}

describe("a token whose holder drew core's own art", () => {
  it("is taken back when the Preferences tab opens after the holder lets go", () => {
    const reg = cropHoldsRotate();
    expect(heldElsewhereCss("crop-rotate")).toBeDefined();
    reg.unload("safelight.crop");
    reclaimCursors();
    expect(reg.resolve("crop-rotate")).toContain(encodeURIComponent('width="12"'));
    expect(heldElsewhereCss("crop-rotate")).toBeUndefined();
  });

  it("stays marked as held when the holder still has it", () => {
    const reg = cropHoldsRotate();
    reclaimCursors();
    expect(heldElsewhereCss("crop-rotate")).toBeDefined();
    expect(reg.resolve("crop-rotate")).not.toContain(encodeURIComponent('width="12"'));
  });

  it("is still not retried on every edit", () => {
    const reg = cropHoldsRotate();
    applyCursors({ ...rotateArc, scales: { "crop-move": 0.85 } });
    applyCursors({ ...rotateArc, scales: { "crop-move": 0.6 } });
    expect(reg.ignored).toHaveLength(1);
  });
});

describe("preset names stay distinct", () => {
  it("gives Save as a free name when the name is taken", () => {
    const once = saveAsPreset(parseConfig(""), "Square zoom");
    const twice = saveAsPreset(once, "Square zoom");
    expect(allPresets(twice).map((p) => p.label)).toEqual(["Default", "Square zoom", "Square zoom (2)"]);
  });

  it("never saves a preset called Default", () => {
    const saved = saveAsPreset(parseConfig(""), "Default");
    expect(allPresets(saved).map((p) => p.label)).toEqual(["Default", "Default (2)"]);
  });

  it("gives Rename a free name, and keeps the preset's own name when it is unchanged", () => {
    const a = saveAsPreset(parseConfig(""), "A");
    const b = saveAsPreset(a, "B");
    const renamed = renamePreset(b, b.preset, "A");
    expect(allPresets(renamed).map((p) => p.label)).toEqual(["Default", "A", "A (2)"]);
    expect(allPresets(renamePreset(b, b.preset, "B")).map((p) => p.label)).toEqual(["Default", "A", "B"]);
    expect(allPresets(renamePreset(b, b.preset, "Default")).map((p) => p.label)).toEqual(["Default", "A", "Default (2)"]);
  });
});

describe("typing a size the cursor already inherits", () => {
  const squareZoom = (): Config => saveAsPreset({ ...parseConfig(""), scales: { pick: 0.4 } }, "Square zoom");

  it("is not a change", () => {
    const back = setRoleScale(setRoleScale(squareZoom(), "crop-move", 0.85), "crop-move", 0.6);
    expect(back.scales).toEqual({ pick: 0.4 });
    expect(isDirty(back)).toBe(false);
  });

  it("keeps a size the preset sets itself", () => {
    const back = setRoleScale(setRoleScale(squareZoom(), "pick", 0.85), "pick", 0.4);
    expect(back.scales).toEqual({ pick: 0.4 });
    expect(isDirty(back)).toBe(false);
  });

  it("still counts a size that differs from what the preset gives", () => {
    const cfg = squareZoom();
    expect(isDirty(setRoleScale(cfg, "pick", 0.6))).toBe(true);
    expect(isDirty(setRoleScale(cfg, "crop-move", 0.85))).toBe(true);
  });
});

describe("README on a cursor another extension draws", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  it("says when the row comes back after that extension is turned off", () => {
    expect(readme).toMatch(/turned off[^.]*next time[^.]*opens/i);
  });
});
