import * as React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { initRuntime } from "../src/runtime";
import { PreferencesPanel } from "../src/preferences";
import { followPresetSize, hasOwnSize, parseConfig, saveAsPreset, setRoleScale, type Config } from "../src/presets";
import { makeFakeApi } from "../scripts/test-harness";

// Default size 80, Move 60, then Default size 60: every row reads 60, but Move
// keeps a size of its own that a later Default size change leaves behind.
function pinnedMove(): Config {
  let cfg: Config = { ...parseConfig(""), defaultScale: 0.8 };
  cfg = setRoleScale(cfg, "crop-move", 0.6);
  return { ...cfg, defaultScale: 0.6 };
}

function render(config: Config): string {
  const { api } = makeFakeApi(React, JSON.stringify(config));
  initRuntime(api);
  return renderToString(React.createElement(PreferencesPanel));
}

function sizeInput(html: string, label: string): string {
  return html.match(new RegExp(`<input[^>]*aria-label="${label} size"[^>]*>`))?.[0] ?? "";
}

function followButton(html: string, label: string): string {
  return html.match(new RegExp(`<button[^>]*aria-label="${label}: follow the default size"[^>]*>`))?.[0] ?? "";
}

describe("a cursor that keeps a size of its own", () => {
  it("is told apart from one that follows Default size", () => {
    const cfg = pinnedMove();
    expect(hasOwnSize(cfg, "crop-move")).toBe(true);
    expect(hasOwnSize(cfg, "zoom-in")).toBe(false);
  });

  it("counts a preset's own size as the preset's, not a tweak", () => {
    const saved = saveAsPreset({ ...parseConfig(""), scales: { pick: 0.4 } }, "Small picker");
    expect(hasOwnSize(saved, "pick")).toBe(false);
    expect(hasOwnSize(setRoleScale(saved, "pick", 0.5), "pick")).toBe(true);
  });

  it("goes back to following Default size, or to the preset's own size", () => {
    const cfg = followPresetSize(pinnedMove(), "crop-move");
    expect(cfg.scales).toEqual({});
    expect(followPresetSize({ ...cfg, defaultScale: 0.8 }, "crop-move").scales).toEqual({});
    const saved = saveAsPreset({ ...parseConfig(""), scales: { pick: 0.4 } }, "Small picker");
    expect(followPresetSize(setRoleScale(saved, "pick", 0.5), "pick").scales).toEqual({ pick: 0.4 });
  });

  it("says so on its size field, even while the number matches Default size", () => {
    const html = render(pinnedMove());
    expect(sizeInput(html, "Move")).toMatch(/title="[^"]*Default size doesn&#x27;t change it/);
    expect(sizeInput(html, "Zoom in")).toMatch(/title="Follows Default size"/);
  });

  it("offers a follow-Default-size button only on that cursor", () => {
    const html = render(pinnedMove());
    expect(followButton(html, "Move")).not.toBe("");
    expect(followButton(html, "Move")).not.toMatch(/disabled/);
    expect(followButton(html, "Zoom in")).toMatch(/disabled/);
  });
});
