// Custom Cursors in the interface's language (Safelight 3.2.11, #326). Its
// Preferences tab reads its text through api.i18n, keyed by the English, and
// Safelight translates the section's title under the same key. Every locale
// file translates every key the extension shows; en.json holds only the
// English plural forms. Saved and exported preset names stay as typed.

import * as React from "react";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import { activate } from "../src/index";
import { applyCursors, initRuntime } from "../src/runtime";
import { PreferencesPanel } from "../src/preferences";
import { ROLES, importPresets, parseConfig, saveAsPreset, type Config } from "../src/presets";
import type { SafelightAPI, SettingsContribution } from "../src/safelight";
import { makeFakeApi, seededReact, type Message } from "../scripts/test-harness";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOCALES = join(ROOT, "locales");
const TRANSLATIONS = manifest.languages.available.filter((code) => code !== "en");
const locale = (code: string): Record<string, Message> => JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));

const placeholders = (message: Message) => {
  const texts = typeof message === "string" ? [message] : Object.values(message).filter((t) => t !== undefined);
  return [...new Set(texts.flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
};

/** Every t("…") literal in the source, so a state no render reaches (an
 *  import's result line) is still checked. */
function sourceKeys(): string[] {
  const dir = join(ROOT, "src");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".ts") && !f.endsWith(".d.ts"))
    .flatMap((f) => [...readFileSync(join(dir, f), "utf8").matchAll(/\bt\(("(?:[^"\\]|\\.)*")/g)].map((m) => JSON.parse(m[1]) as string));
}

const BAD_SVG = "<svg";

/** A saved preset, tweaked, with a custom SVG that can't be read on every cursor
 *  and a size of its own on one. */
function everyState(): Config {
  const overrides: Config["overrides"] = {};
  const custom: Config["custom"] = {};
  for (const r of ROLES) {
    overrides[r.role] = "custom";
    custom[r.role] = { svg: BAD_SVG, hotspotX: 1, hotspotY: 2 };
  }
  const saved = saveAsPreset({ ...parseConfig(""), scales: { pick: 0.4 } }, "Mine");
  return { ...saved, overrides, custom, scales: { ...saved.scales, "zoom-in": 0.6 }, defaultScale: 0.8 };
}

function render(api: SafelightAPI, seed?: { mode?: string; advOpen?: boolean }): string {
  initRuntime(seed ? { ...api, react: seededReact(React, seed) } : api);
  return renderToString(React.createElement(PreferencesPanel));
}

/** Every key Custom Cursors shows: what it registers, and what its Preferences
 *  tab asks for in every state it has. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  const sections: SettingsContribution[] = [];
  const registered = makeFakeApi(React);
  activate({ ...registered.api, registerSettings: (c: SettingsContribution) => void sections.push(c) });
  for (const s of sections) if (s.title) keys.add(s.title);

  const rigs = [makeFakeApi(React), makeFakeApi(React, JSON.stringify(everyState()))];
  for (const { api } of rigs) {
    render(api, { advOpen: true });
    for (const mode of ["save", "rename", "delete", "export", "import"]) render(api, { mode });
  }
  const held = makeFakeApi(React, JSON.stringify(everyState()));
  initRuntime({ ...held.api, cursors: { labels: held.api.cursors.labels, resolve: () => "crosshair" } });
  applyCursors(everyState());
  renderToString(React.createElement(PreferencesPanel));
  const old = makeFakeApi(React);
  render({ ...old.api, ui: undefined });

  for (const { asked } of [...rigs, held, old]) for (const k of asked) keys.add(k);
  for (const bad of ["{", "[]"]) {
    const error = importPresets(parseConfig(""), bad).error;
    if (error) keys.add(error);
  }
  for (const k of sourceKeys()) keys.add(k);
  return keys;
}

describe("Custom Cursors in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of TRANSLATIONS) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
    const en = locale("en");
    expect(Object.keys(en).filter((k) => !keys.includes(k)), "en has unused").toEqual([]);
    for (const [k, message] of Object.entries(en)) {
      expect(typeof message, `en ${k} is a plural message`).toBe("object");
      expect(placeholders(message), `en ${k}`).toEqual(placeholders(k));
    }
  });

  it("names the cursors, their choices and the buttons in the language in use", () => {
    const fr = locale("fr");
    const { api } = makeFakeApi(React, undefined, { language: "fr", messages: fr });
    const html = render(api, { advOpen: true });
    expect(html).toContain(`>${fr["Colour picker"]}</span>`);
    expect(html).toContain(`>${fr["From preset"]}</option>`);
    expect(html).toContain(`>${fr["Save as preset"]}</button>`);
    expect(html).toContain(`▾ ${fr["Pan and resize"]}</button>`);
    expect(html).not.toContain(">Colour picker</span>");
  });

  it("counts imported presets with the language's plural forms, and keeps a saved preset's own name", () => {
    const de = locale("de");
    const { api } = makeFakeApi(React, JSON.stringify(saveAsPreset(parseConfig(""), "Mein Satz")), { language: "de", messages: de });
    const html = render(api);
    expect(html).toContain(">Mein Satz (gespeichert)</option>");
    const imported = de["Imported {count} presets."];
    expect(typeof imported === "object" && imported.one).toBe("{count} Vorgabe importiert.");
  });
});
