// Dev-only render smoke test: server-render the Preferences panel across every
// preset, each preset sub-panel and the custom-editor path to catch runtime (not
// just type) errors, and pin the panel's kit-only, tooltip-only shape.

import * as React from "react";
import { renderToString } from "react-dom/server";
import { initRuntime } from "../src/runtime";
import { PreferencesPanel } from "../src/preferences";
import { PRESETS, ROLES } from "../src/presets";
import { makeFakeApi, seededReact } from "./test-harness";

const assert = (c: unknown, m: string) => {
  if (!c) throw new Error("FAIL: " + m);
};

const { api, store } = makeFakeApi(React);
initRuntime(api);

const render = () => renderToString(React.createElement(PreferencesPanel));
const renderSeeded = (seed: { mode?: string; advOpen?: boolean }) => {
  initRuntime({ ...api, react: seededReact(React, seed) });
  try {
    return render();
  } finally {
    initRuntime(api);
  }
};

const INLINE_TYPE = /font-size|font-weight|font-family|font:|letter-spacing|line-height|text-transform/;
const COLOUR_LITERAL = /#fff\b|rgba?\(/;
const assertChrome = (html: string, where: string) => {
  // The preview box's split backdrop is the one deliberate literal: it shows the art over a light and a dark photo.
  const styles = [...html.matchAll(/style="([^"]*)"/g)].map((m) => m[1].replace(/linear-gradient\([^)]*\)/g, "")).join(";");
  assert(!INLINE_TYPE.test(styles), `${where}: no inline type in chrome`);
  assert(!COLOUR_LITERAL.test(styles), `${where}: no colour literals in chrome`);
};

let html = render();
if (!html.includes("preset") && !html.includes("Colour")) {
  throw new Error("panel did not render");
}
assertChrome(html, "default");
assert(!html.includes("Pick a preset, fine-tune"), "no intro help paragraph");
assert(!html.includes("recommended set.</div>"), "preset description is not a caption line");
assert(html.includes('title="Target-ring picker, magnifier zoom'), "preset description is the picker's tooltip");
assert(!html.includes("data-badge=\"\">Modified"), "no Modified badge when clean");
assert(html.includes("Pan and resize") && html.includes('aria-expanded="false"'), "Advanced is a kit disclosure button");
assert(!html.includes("Advanced —"), "disclosure label carries no parenthetical hint");
assert(html.includes("<span>Default size</span>"), "Default size is a kit Field label");

store.config = JSON.stringify({ preset: "safelight", overrides: { pick: "loupe" }, custom: {} });
html = render();
assert(html.includes('data-badge="">Modified</span>'), "Modified badge when the preset is tweaked");
assert(!html.includes("• modified"), "no modified caption");

for (const p of PRESETS) {
  store.config = JSON.stringify({ preset: p.id, overrides: {}, custom: {} });
  html = render();
}

for (const mode of ["save", "rename", "delete", "export", "import"]) {
  html = renderSeeded({ mode });
  assertChrome(html, mode);
  assert(html.includes('data-card=""><section>'), `${mode}: sub-panel is a kit Card + Section`);
}
html = renderSeeded({ mode: "save" });
assert(html.includes("<section><div>Save current cursors as a preset</div>"), "save title is the Section title");
html = renderSeeded({ mode: "import" });
assert(/<input[^>]*type="file"[^>]*style="display:none"/.test(html), "import file input is hidden");
assert(html.includes(">Choose file…</button>"), "import has a kit Choose file button");

html = renderSeeded({ advOpen: true });
assert(html.includes('aria-expanded="true"'), "disclosure reports open");
assertChrome(html, "advanced");
assert(html.includes('data-badge="">OS</span>'), "system-cursor preview uses the kit Badge");

const overrides: Record<string, string> = {};
const custom: Record<string, unknown> = {};
for (const r of ROLES) {
  overrides[r.role] = "custom";
  custom[r.role] = { svg: "", hotspotX: 1, hotspotY: 2 };
}
store.config = JSON.stringify({ preset: "safelight", overrides, custom });
html = renderSeeded({ advOpen: true });
assertChrome(html, "custom");
assert(!html.includes("Hotspot is in the SVG"), "no custom-editor caption");
assert(html.includes('title="Paste a small SVG; a 24×24 viewBox works best. The size control scales it."'), "SVG editor tooltip");
assert(html.includes("own pixels\""), "hotspot tooltip");
assert(html.includes("<span>Hotspot X</span>") && html.includes("<span>Hotspot Y</span>"), "hotspots are kit Field labels");

console.log(`SMOKE OK — final render ${html.length} chars across ${PRESETS.length} presets, 5 sub-panels + custom path`);
