// src/cursors.ts
var BASE = 24;
var NS = 'xmlns="http://www.w3.org/2000/svg"';
function buildCursorSvg(inner, size) {
  const s = Math.max(1, Math.round(size));
  return `<svg ${NS} width="${s}" height="${s}" viewBox="0 0 ${BASE} ${BASE}">${inner}</svg>`;
}
function filled(shape, w = 1.3) {
  return `<g fill="#fff" stroke="#111" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${shape}</g>`;
}
function lines(paths, outline = 3, coreW = 1.6) {
  return `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#111" stroke-width="${outline}">${paths}</g><g stroke="#fff" stroke-width="${coreW}">${paths}</g></g>`;
}
function detail(paths, w = 0.8) {
  return `<g fill="none" stroke="#111" stroke-width="${w}" stroke-linecap="round">${paths}</g>`;
}
var DROP = '<rect x="8.6" y="2" width="6.8" height="4.8" rx="2.2"/><rect x="10.6" y="6.2" width="2.8" height="9.2" rx="1"/><path d="M10.6 14.8 L12 19.8 L13.4 14.8 Z"/>';
var DROPPER = `<g transform="rotate(45 12 12)">${filled(DROP)}</g>`;
var ART = {
  // Eyedropper / colour picker ─────────────────────────────────────────────────
  dropper: { label: "Eyedropper", hotspotX: 6, hotspotY: 18, roles: ["pick"], inner: DROPPER },
  "dropper-plus": {
    label: "Eyedropper + (add)",
    hotspotX: 6,
    hotspotY: 18,
    roles: ["pick"],
    inner: DROPPER + lines(`<path d="M19.6 2.6V6"/><path d="M17.9 4.3H21.3"/>`, 2.6, 1.3)
  },
  "dropper-minus": {
    label: "Eyedropper \u2212 (subtract)",
    hotspotX: 6,
    hotspotY: 18,
    roles: ["pick"],
    inner: DROPPER + lines(`<path d="M17.9 4.3H21.3"/>`, 2.6, 1.3)
  },
  loupe: {
    label: "Loupe (pixel grid)",
    hotspotX: 10,
    hotspotY: 10,
    roles: ["pick"],
    inner: lines(`<path d="M14.5 14.5 L20 20"/>`, 3.6, 2.4) + filled(`<rect x="3.5" y="3.5" width="12" height="12" rx="2.6"/>`) + detail(`<path d="M7.3 4.2V14.8"/><path d="M11.5 4.2V14.8"/><path d="M4.2 7.3H14.8"/><path d="M4.2 11.5H14.8"/>`, 0.7)
  },
  // Zoom ────────────────────────────────────────────────────────────────────────
  "magnifier-plus": {
    label: "Magnifier +",
    hotspotX: 10,
    hotspotY: 10,
    roles: ["zoom-in"],
    inner: lines(`<circle cx="10" cy="10" r="6.3"/><path d="M14.6 14.6 L21 21"/><path d="M10 6.8V13.2"/><path d="M6.8 10H13.2"/>`, 3, 1.5)
  },
  "magnifier-minus": {
    label: "Magnifier \u2212",
    hotspotX: 10,
    hotspotY: 10,
    roles: ["zoom-out"],
    inner: lines(`<circle cx="10" cy="10" r="6.3"/><path d="M14.6 14.6 L21 21"/><path d="M6.8 10H13.2"/>`, 3, 1.5)
  },
  // Crosshair / target ────────────────────────────────────────────────────────
  "crosshair-thin": {
    label: "Crosshair",
    hotspotX: 12,
    hotspotY: 12,
    roles: ["pick", "crosshair", "crop-move"],
    inner: lines(`<path d="M12 2V9"/><path d="M12 15V22"/><path d="M2 12H9"/><path d="M15 12H22"/>`, 3, 1.4)
  },
  "crosshair-dot": {
    label: "Crosshair + dot",
    hotspotX: 12,
    hotspotY: 12,
    roles: ["pick", "crosshair", "crop-move"],
    inner: lines(`<path d="M12 2V9"/><path d="M12 15V22"/><path d="M2 12H9"/><path d="M15 12H22"/>`, 3, 1.6) + `<circle cx="12" cy="12" r="1.6" fill="#fff" stroke="#111" stroke-width="0.7"/>`
  },
  reticle: {
    label: "Target ring",
    hotspotX: 12,
    hotspotY: 12,
    roles: ["pick", "crosshair"],
    inner: lines(`<circle cx="12" cy="12" r="6"/><path d="M12 1V4"/><path d="M12 20V23"/><path d="M1 12H4"/><path d="M20 12H23"/>`, 3, 1.4)
  },
  // Move / crop ─────────────────────────────────────────────────────────────────
  move: {
    label: "Four-way move",
    hotspotX: 12,
    hotspotY: 12,
    roles: ["crop-move"],
    inner: lines(
      `<path d="M12 3V21"/><path d="M3 12H21"/><path d="M9 6l3-3 3 3"/><path d="M9 18l3 3 3-3"/><path d="M6 9l-3 3 3 3"/><path d="M18 9l3 3-3 3"/>`,
      2.8,
      1.4
    )
  },
  crop: {
    label: "Crop brackets",
    hotspotX: 12,
    hotspotY: 12,
    roles: ["crop-move", "crosshair"],
    inner: lines(`<path d="M8 3 V15 a1.5 1.5 0 0 0 1.5 1.5 H21"/><path d="M3 8 H14.5 a1.5 1.5 0 0 1 1.5 1.5 V21"/>`, 3, 1.6)
  },
  // Rotate: a quarter arc with an arrowhead at each end.
  rotate: {
    label: "Rotate arc",
    hotspotX: 12,
    hotspotY: 12,
    roles: ["crop-rotate"],
    inner: lines(`<path d="M6 17A11 11 0 0 1 17 6"/><path d="M3.5 14.5L6 17L8.5 14.5"/><path d="M14.5 3.5L17 6L14.5 8.5"/>`, 3, 1.5)
  },
  // Pan (hand) ────────────────────────────────────────────────────────────────
  hand: {
    label: "Open hand",
    hotspotX: 12,
    hotspotY: 11,
    roles: ["pan", "panning"],
    inner: filled(`<rect x="7" y="10" width="9" height="9" rx="3"/><rect x="7.6" y="6" width="2" height="6" rx="1"/><rect x="9.9" y="5" width="2" height="7" rx="1"/><rect x="12.1" y="5.2" width="2" height="7" rx="1"/><rect x="14.2" y="6.5" width="2" height="6" rx="1"/><rect x="5.3" y="10.5" width="2.3" height="5" rx="1.1"/>`)
  },
  grab: {
    label: "Closed hand",
    hotspotX: 12,
    hotspotY: 12,
    roles: ["pan", "panning"],
    inner: filled(`<rect x="7" y="10" width="9.5" height="8" rx="3.5"/><rect x="7.8" y="8" width="2" height="3.2" rx="1"/><rect x="10" y="7.6" width="2" height="3.6" rx="1"/><rect x="12.2" y="7.8" width="2" height="3.4" rx="1"/><rect x="14.2" y="8.4" width="2" height="3" rx="1"/>`)
  }
};
function svgToDataUrl(markup) {
  return `data:image/svg+xml,${encodeURIComponent(markup)}`;
}
function scaleCustomSvg(svg, scale) {
  const vb = svg.match(/viewBox\s*=\s*"\s*[\d.+-]+\s+[\d.+-]+\s+([\d.]+)\s+([\d.]+)/);
  let bw = BASE;
  let bh = BASE;
  if (vb) {
    bw = parseFloat(vb[1]) || BASE;
    bh = parseFloat(vb[2]) || BASE;
  } else {
    const w = svg.match(/\bwidth\s*=\s*"([\d.]+)/);
    const hh = svg.match(/\bheight\s*=\s*"([\d.]+)/);
    if (w) bw = parseFloat(w[1]) || BASE;
    if (hh) bh = parseFloat(hh[1]) || BASE;
  }
  const tw = Math.max(1, Math.round(bw * scale));
  const th = Math.max(1, Math.round(bh * scale));
  let out = svg;
  out = /\bwidth\s*=\s*"/.test(out) ? out.replace(/\bwidth\s*=\s*"[^"]*"/, `width="${tw}"`) : out.replace(/<svg/, `<svg width="${tw}"`);
  out = /\bheight\s*=\s*"/.test(out) ? out.replace(/\bheight\s*=\s*"[^"]*"/, `height="${th}"`) : out.replace(/<svg/, `<svg height="${th}"`);
  return out;
}

// src/presets.ts
var NATIVE_CSS = {
  pick: "crosshair",
  pan: "grab",
  panning: "grabbing",
  "zoom-in": "zoom-in",
  "zoom-out": "zoom-out",
  crosshair: "crosshair",
  "crop-move": "move",
  "crop-resize-nwse": "nwse-resize",
  "crop-resize-nesw": "nesw-resize",
  "crop-resize-ns": "ns-resize",
  "crop-resize-ew": "ew-resize",
  "crop-rotate": "grab"
};
var FALLBACK_LABELS = {
  pick: "Colour picker",
  "zoom-in": "Zoom in",
  "zoom-out": "Zoom out",
  crosshair: "Crosshair",
  "crop-move": "Move",
  pan: "Pan",
  panning: "Pan (dragging)",
  "crop-resize-nwse": "Resize (\u2196\u2198)",
  "crop-resize-nesw": "Resize (\u2197\u2199)",
  "crop-resize-ns": "Resize (\u2195)",
  "crop-resize-ew": "Resize (\u2194)",
  "crop-rotate": "Rotate"
};
var ROLES = [
  { role: "pick", hint: "White balance / colour sampling", group: "primary" },
  { role: "zoom-in", group: "primary" },
  { role: "zoom-out", group: "primary" },
  { role: "crosshair", hint: "Precise mode / drawing a crop", group: "primary" },
  { role: "crop-move", hint: "Dragging the crop box", group: "primary" },
  { role: "crop-rotate", hint: "Dragging outside the crop box to turn the photo", group: "primary", hostToken: true },
  { role: "pan", hint: "Hand \u2014 drag the image around", group: "advanced" },
  { role: "panning", group: "advanced" },
  { role: "crop-resize-nwse", group: "advanced" },
  { role: "crop-resize-nesw", group: "advanced" },
  { role: "crop-resize-ns", group: "advanced" },
  { role: "crop-resize-ew", group: "advanced" }
];
var ALL_ROLES = ROLES.map((r) => r.role);
function managedRoles(labels) {
  return ROLES.filter((r) => !r.hostToken || labels?.[r.role] !== void 0).map((r) => r.role);
}
var PRESETS = [
  {
    id: "safelight",
    label: "Default",
    description: "Target-ring picker, magnifier zoom, crosshair and move \u2014 the recommended set.",
    map: { pick: "reticle", "zoom-in": "magnifier-plus", "zoom-out": "magnifier-minus", crosshair: "crosshair-thin", "crop-move": "move" }
  }
];
var PRESET_IDS = PRESETS.map((p) => p.id);
var DEFAULT_SCALE = 0.6;
var MIN_SCALE = 0.35;
var MAX_SCALE = 2;
var SCALE_STEPS_PER_UNIT = 20;
var HOTSPOT_MAX = 32;
var CONFIG_VERSION = 2;
function clampScale(n) {
  if (!Number.isFinite(n)) return DEFAULT_SCALE;
  const snapped = Math.round(n * SCALE_STEPS_PER_UNIT) / SCALE_STEPS_PER_UNIT;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, snapped));
}
function clampHotspot(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.min(HOTSPOT_MAX, Math.max(0, Math.round(n)));
}
function isUsableSvg(svg) {
  const t = svg.trim();
  if (!/^(?:<\?xml[^>]*\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg(?=[\s>/])[^>]*(?:\/>|>[\s\S]*<\/svg>)$/i.test(t)) return false;
  if (typeof DOMParser === "undefined") return true;
  const doc = new DOMParser().parseFromString(t, "image/svg+xml");
  return doc.documentElement.localName === "svg" && doc.getElementsByTagName("parsererror").length === 0;
}
var DEFAULT_CONFIG = {
  version: CONFIG_VERSION,
  preset: "safelight",
  overrides: {},
  custom: {},
  scales: {},
  defaultScale: DEFAULT_SCALE,
  userPresets: []
};
function clone(c) {
  return JSON.parse(JSON.stringify(c));
}
function asObj(v) {
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
}
function asScales(v) {
  const out = {};
  const o = asObj(v);
  for (const k of Object.keys(o)) {
    const n = Number(o[k]);
    if (Number.isFinite(n)) out[k] = clampScale(n);
  }
  return out;
}
function isUserPresetShape(p) {
  return !!p && typeof p === "object" && typeof p.label === "string" && !!p.map && typeof p.map === "object";
}
function asCustom(v) {
  const out = {};
  const o = asObj(v);
  for (const k of Object.keys(o)) {
    const c = asObj(o[k]);
    if (typeof c.svg !== "string") continue;
    out[k] = { svg: c.svg, hotspotX: clampHotspot(Number(c.hotspotX)), hotspotY: clampHotspot(Number(c.hotspotY)) };
  }
  return out;
}
function sanitizeUserPreset(p) {
  return {
    id: typeof p.id === "string" ? p.id : genId(),
    label: String(p.label).slice(0, 80) || "Untitled",
    map: asObj(p.map),
    custom: asCustom(p.custom),
    scales: asScales(p.scales),
    defaultScale: typeof p.defaultScale === "number" ? clampScale(p.defaultScale) : void 0
  };
}
function parseConfig(raw) {
  if (typeof raw !== "string" || raw.length === 0) return clone(DEFAULT_CONFIG);
  try {
    const o = JSON.parse(raw);
    const version = typeof o.version === "number" ? o.version : 1;
    const defaultScale = version < CONFIG_VERSION || typeof o.defaultScale !== "number" ? DEFAULT_SCALE : clampScale(o.defaultScale);
    return {
      version: CONFIG_VERSION,
      preset: typeof o.preset === "string" ? o.preset : "safelight",
      overrides: asObj(o.overrides),
      custom: asCustom(o.custom),
      scales: asScales(o.scales),
      defaultScale,
      userPresets: Array.isArray(o.userPresets) ? o.userPresets.filter(isUserPresetShape).map(sanitizeUserPreset) : []
    };
  } catch {
    return clone(DEFAULT_CONFIG);
  }
}
function allPresets(config) {
  const builtin = PRESETS.map((p) => ({ id: p.id, label: p.label, description: p.description, builtin: true, map: p.map }));
  const user = config.userPresets.map((p) => ({ id: p.id, label: p.label, builtin: false, map: p.map, custom: p.custom, scales: p.scales, defaultScale: p.defaultScale }));
  return [...builtin, ...user];
}
function getPreset(config, id) {
  return allPresets(config).find((p) => p.id === id);
}
function activeMap(config) {
  return getPreset(config, config.preset)?.map ?? {};
}
function resolvedChoice(role, config) {
  const override = config.overrides[role];
  if (override && override !== "preset") return override;
  return activeMap(config)[role] ?? "system";
}
function scaleFor(role, config) {
  return clampScale(config.scales[role] ?? config.defaultScale ?? DEFAULT_SCALE);
}
function imageContribution(role, art, scale, fallback) {
  return {
    id: role,
    image: buildCursorSvg(art.inner, BASE * scale),
    hotspotX: Math.round(art.hotspotX * scale),
    hotspotY: Math.round(art.hotspotY * scale),
    fallback
  };
}
function systemContribution(role, scale = DEFAULT_SCALE) {
  if (role === "pick") return imageContribution("pick", ART["reticle"], scale, "crosshair");
  if (role === "crop-rotate") return imageContribution("crop-rotate", ART["rotate"], scale, NATIVE_CSS[role]);
  return { id: role, css: NATIVE_CSS[role] };
}
function hotspotWithin(n, scale, size) {
  return Math.min(Math.max(0, size - 1), Math.max(0, Math.round(n * scale)));
}
function resolveRole(role, config) {
  const fallback = NATIVE_CSS[role];
  const choice = resolvedChoice(role, config);
  const scale = scaleFor(role, config);
  if (choice === "custom") {
    const c = config.custom[role];
    if (c && typeof c.svg === "string" && isUsableSvg(c.svg)) {
      const image = scaleCustomSvg(c.svg, scale);
      const w = Number(image.match(/\swidth="(\d+)"/)?.[1] ?? BASE);
      const hh = Number(image.match(/\sheight="(\d+)"/)?.[1] ?? BASE);
      return { id: role, image, hotspotX: hotspotWithin(c.hotspotX, scale, w), hotspotY: hotspotWithin(c.hotspotY, scale, hh), fallback };
    }
    return systemContribution(role, scale);
  }
  if (choice === "system") return systemContribution(role, scale);
  const art = ART[choice];
  if (!art) return systemContribution(role, scale);
  return imageContribution(role, art, scale, fallback);
}
function resolveAll(config, roles = ALL_ROLES) {
  return roles.map((role) => resolveRole(role, config));
}
function snapshotFromConfig(config) {
  const map = {};
  const custom = {};
  for (const role of ALL_ROLES) {
    const c = resolvedChoice(role, config);
    if (c !== "system") map[role] = c;
    if (c === "custom" && config.custom[role]) custom[role] = config.custom[role];
  }
  return { map, custom, scales: { ...config.scales }, defaultScale: config.defaultScale };
}
function stable(s) {
  const sort = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const scales = Object.fromEntries(ALL_ROLES.map((r) => [r, clampScale(s.scales[r] ?? s.defaultScale)]));
  return JSON.stringify({ map: sort(s.map), custom: sort(s.custom), scales, defaultScale: s.defaultScale });
}
function isDirty(config) {
  const p = getPreset(config, config.preset);
  const cur = snapshotFromConfig(config);
  if (!p) return Object.keys(cur.map).length > 0;
  const base = { map: p.map, custom: p.custom ?? {}, scales: p.scales ?? {}, defaultScale: p.defaultScale ?? config.defaultScale };
  return stable(cur) !== stable(base);
}
function activeIsUserPreset(config) {
  return config.userPresets.some((p) => p.id === config.preset);
}
function genId() {
  return `user-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}
function applyPreset(config, id) {
  const p = getPreset(config, id);
  return {
    ...config,
    preset: id,
    overrides: {},
    custom: p?.custom ? { ...p.custom } : {},
    scales: p?.scales ? { ...p.scales } : {},
    defaultScale: p?.defaultScale ?? config.defaultScale
  };
}
function resetTweaks(config) {
  return { ...applyPreset(config, config.preset), defaultScale: config.defaultScale };
}
function patchCustomArt(config, role, patch) {
  const cur = config.custom[role] ?? { svg: "", hotspotX: 12, hotspotY: 12 };
  const next = { ...cur, ...patch };
  return { ...config, custom: { ...config.custom, [role]: { svg: next.svg, hotspotX: clampHotspot(next.hotspotX), hotspotY: clampHotspot(next.hotspotY) } } };
}
function saveAsPreset(config, label) {
  const snap = snapshotFromConfig(config);
  const taken = allPresets(config).map((p) => p.label);
  const preset = { id: genId(), label: unusedLabel(typedLabel(label) || "Untitled", taken), map: snap.map, custom: snap.custom, scales: snap.scales, defaultScale: snap.defaultScale };
  return { ...config, userPresets: [...config.userPresets, preset], preset: preset.id, overrides: {} };
}
function updateActivePreset(config) {
  const idx = config.userPresets.findIndex((p) => p.id === config.preset);
  if (idx < 0) return config;
  const snap = snapshotFromConfig(config);
  const userPresets = config.userPresets.slice();
  userPresets[idx] = { ...userPresets[idx], map: snap.map, custom: snap.custom, scales: snap.scales, defaultScale: snap.defaultScale };
  return { ...config, userPresets, overrides: {} };
}
function renamePreset(config, id, label) {
  const taken = allPresets(config).filter((p) => p.id !== id).map((p) => p.label);
  return { ...config, userPresets: config.userPresets.map((p) => p.id === id ? { ...p, label: unusedLabel(typedLabel(label) || p.label, taken) } : p) };
}
function setRoleScale(config, role, scale) {
  const next = clampScale(scale);
  const scales = { ...config.scales };
  const ownInPreset = getPreset(config, config.preset)?.scales?.[role] !== void 0;
  if (!ownInPreset && next === config.defaultScale) delete scales[role];
  else scales[role] = next;
  return { ...config, scales };
}
function presetScale(config, role) {
  return getPreset(config, config.preset)?.scales?.[role];
}
function hasOwnSize(config, role) {
  const own = config.scales[role];
  return own !== void 0 && own !== presetScale(config, role);
}
function followPresetSize(config, role) {
  const scales = { ...config.scales };
  const fromPreset = presetScale(config, role);
  if (fromPreset === void 0) delete scales[role];
  else scales[role] = fromPreset;
  return { ...config, scales };
}
function deletePreset(config, id) {
  const next = { ...config, userPresets: config.userPresets.filter((p) => p.id !== id) };
  return config.preset === id ? applyPreset(next, "safelight") : next;
}
var EXPORT_TAG = "safelightCursorPresets";
function exportPresets(presets) {
  return JSON.stringify({ [EXPORT_TAG]: 1, presets }, null, 2);
}
function exportCurrent(config, label) {
  const snap = snapshotFromConfig(config);
  return exportPresets([{ id: genId(), label, map: snap.map, custom: snap.custom, scales: snap.scales, defaultScale: snap.defaultScale }]);
}
function importPresets(config, json) {
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    return { config, added: 0, error: "That doesn't look like valid JSON." };
  }
  let list = [];
  if (Array.isArray(data)) list = data;
  else if (data && typeof data === "object" && Array.isArray(data.presets)) list = data.presets;
  else if (isUserPresetShape(data)) list = [data];
  const taken = allPresets(config).map((p) => p.label);
  const valid = list.filter(isUserPresetShape).map((p) => {
    const preset = { ...sanitizeUserPreset(p), id: genId() };
    preset.label = unusedLabel(typedLabel(preset.label) || "Untitled", taken);
    taken.push(preset.label);
    return preset;
  });
  if (!valid.length) return { config, added: 0, error: "No cursor presets found in that data." };
  return { config: { ...config, userPresets: [...config.userPresets, ...valid] }, added: valid.length };
}
var SAVED_SUFFIX = " (saved)";
function typedLabel(label) {
  let t = label.trim();
  const suffix = SAVED_SUFFIX.trim().toLowerCase();
  while (t.toLowerCase().endsWith(suffix)) t = t.slice(0, -suffix.length).trim();
  return t;
}
function unusedLabel(label, taken) {
  const lower = new Set(taken.map((t) => t.toLowerCase()));
  if (!lower.has(label.toLowerCase())) return label;
  let n = 2;
  while (lower.has(`${label} (${n})`.toLowerCase())) n++;
  return `${label} (${n})`;
}

// src/runtime.ts
var apiRef;
var React;
var CONFIG_KEY = "config";
var heldElsewhere = /* @__PURE__ */ new Map();
function initRuntime(_api) {
  apiRef = _api;
  React = _api.react;
  heldElsewhere.clear();
}
function api() {
  if (!apiRef) throw new Error("Custom Cursors: api used before activate()");
  return apiRef;
}
function h(type, props, ...children) {
  return React.createElement(type, props, ...children);
}
function useT() {
  return api().i18n.useT();
}
function cursorLabel(role) {
  return apiRef?.cursors?.labels?.[role] ?? FALLBACK_LABELS[role] ?? role;
}
function hostRoles() {
  return managedRoles(apiRef?.cursors?.labels);
}
function hasUi() {
  return !!apiRef?.ui;
}
function getUi() {
  const ui = api().ui;
  if (!ui) throw new Error("Custom Cursors requires a newer Safelight build (api.ui).");
  return ui;
}
function getConfig() {
  return parseConfig(api().settings.get(CONFIG_KEY, ""));
}
function saveConfig(config) {
  api().settings.set(CONFIG_KEY, JSON.stringify(config));
  applyCursors(config);
}
function applyCursors(config, retryHeld = false) {
  const host = api();
  const resolve = host.cursors?.resolve;
  for (const contribution of resolveAll(config, hostRoles())) {
    const role = contribution.id;
    if (!retryHeld && resolve && heldElsewhere.get(role) === resolve(role)) continue;
    host.registerCursor(contribution);
    if (!resolve) continue;
    const live = resolve(role);
    if (shows(live, contribution)) heldElsewhere.delete(role);
    else heldElsewhere.set(role, live);
  }
}
function reclaimCursors() {
  const config = getConfig();
  applyCursors(config, true);
  return config;
}
function shows(live, c) {
  if (c.css !== void 0) return live === c.css;
  if (c.image === void 0) return false;
  const image = c.image.trim();
  return live.includes(svgToDataUrl(image)) || live.includes(image);
}
function heldElsewhereCss(role) {
  return heldElsewhere.get(role);
}

// src/preferences.ts
var SPLIT = "linear-gradient(90deg,#dcdcdc 0 50%,#262626 50% 100%)";
var LABEL_TEXT = "text-[11px] text-text-primary";
var MUTED_TEXT = "text-[11px] text-text-muted";
var NOTE_TEXT = "text-[11px] text-text-secondary";
var SIZE_INPUT_WIDTH = "60px";
var ROLE_COLUMN = 100;
var ROW_GAP = 6;
var SIZE_COLUMN = 98;
var HELD_ELSEWHERE = "Another extension is drawing this cursor, so this setting has no effect while it's on.";
var S = {
  fallback: { margin: 0 },
  roleInfo: { width: `${ROLE_COLUMN}px`, flexShrink: 0 },
  selectWrap: { flex: 1, minWidth: 0 },
  pctWrap: { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "2px", width: `${SIZE_COLUMN}px`, flexShrink: 0 },
  sizeNA: { width: `${SIZE_COLUMN}px`, flexShrink: 0, textAlign: "right", paddingRight: "4px" },
  previewBox: { width: "34px", height: "26px", flexShrink: 0, borderRadius: "4px", border: "1px solid var(--color-border)", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" },
  previewImg: { maxWidth: "30px", maxHeight: "22px", display: "block" }
};
function takeChosenFile(input) {
  const file = input.files?.[0];
  input.value = "";
  return file;
}
var CUSTOM_PLACEHOLDER = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">\n  <circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="3"/>\n  <circle cx="12" cy="12" r="6" fill="none" stroke="#111" stroke-width="1.4"/>\n</svg>';
function choicesFor(role, t) {
  const arts = Object.keys(ART).filter((k) => ART[k].roles.includes(role)).map((k) => ({ value: k, label: t(ART[k].label) }));
  return [{ value: "preset", label: t("From preset") }, { value: "system", label: t("System default") }, ...arts, { value: "custom", label: t("Custom SVG\u2026") }];
}
function copyText(t) {
  void navigator.clipboard?.writeText(t).catch(() => {
  });
}
function downloadText(name, t) {
  try {
    const url = URL.createObjectURL(new Blob([t], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  } catch {
  }
}
function cursorImageUrl(css) {
  return css.match(/^url\("([^"]+)"\)/)?.[1];
}
function CursorPreview({ role, config }) {
  const h2 = h;
  const ui = getUi();
  const t = useT();
  const held = heldElsewhereCss(role);
  if (held !== void 0) {
    const src = cursorImageUrl(held);
    return h2(
      "div",
      { style: { ...S.previewBox, background: src ? SPLIT : ui.tokens.surface2, cursor: held }, title: t(HELD_ELSEWHERE) },
      src ? h2("img", { src, style: S.previewImg, alt: "", draggable: false }) : h2(ui.Badge, null, "OS")
    );
  }
  const c = resolveRole(role, config);
  const cursor = c.image ? `url("${svgToDataUrl(c.image)}") ${c.hotspotX ?? 0} ${c.hotspotY ?? 0}, ${c.fallback ?? "auto"}` : c.css ?? "auto";
  const content = c.image ? h2("img", { src: svgToDataUrl(c.image), style: S.previewImg, alt: "", draggable: false }) : h2(ui.Badge, null, "OS");
  return h2(
    "div",
    { style: { ...S.previewBox, background: c.image ? SPLIT : ui.tokens.surface2, cursor }, title: c.image ? t("Hover to preview the cursor") : t("System cursor: {cursor} \u2014 hover to preview", { cursor: c.css ?? "" }) },
    content
  );
}
function CustomEditor({ role, label, config, onPatch }) {
  const h2 = h;
  const ui = getUi();
  const t = useT();
  const cur = config.custom[role] ?? { svg: "", hotspotX: 12, hotspotY: 12 };
  return h2(
    ui.Stack,
    { gap: 6, style: { padding: `2px 0 6px ${ROLE_COLUMN + ROW_GAP}px` } },
    h2(ui.TextArea, { value: cur.svg, onChange: (v) => onPatch({ svg: v }), mono: true, rows: 4, placeholder: CUSTOM_PLACEHOLDER, "aria-label": t("{cursor} custom SVG", { cursor: label }), title: t("Paste a small SVG; a 24\xD724 viewBox works best. The size control scales it.") }),
    cur.svg.trim() !== "" && !isUsableSvg(cur.svg) ? h2("span", { role: "alert", className: NOTE_TEXT }, t("This SVG can't be read, so the system cursor is used.")) : null,
    h2(
      ui.Row,
      { gap: 10, wrap: true },
      h2(ui.Field, { label: t("Hotspot X") }, h2(ui.NumberInput, { value: cur.hotspotX, onChange: (n) => onPatch({ hotspotX: n }), min: 0, max: HOTSPOT_MAX, step: 1, width: "52px", "aria-label": t("{cursor} hotspot X", { cursor: label }), title: t("In the SVG's own pixels") })),
      h2(ui.Field, { label: t("Hotspot Y") }, h2(ui.NumberInput, { value: cur.hotspotY, onChange: (n) => onPatch({ hotspotY: n }), min: 0, max: HOTSPOT_MAX, step: 1, width: "52px", "aria-label": t("{cursor} hotspot Y", { cursor: label }), title: t("In the SVG's own pixels") }))
    )
  );
}
function RoleRow({ role, label, hint, config, onChoice, onScale, onFollow, onPatch }) {
  const h2 = h;
  const ui = getUi();
  const t = useT();
  const value = config.overrides[role] ?? "preset";
  const held = heldElsewhereCss(role) !== void 0;
  const isImage = !!resolveRole(role, config).image;
  const pct = Math.round(scaleFor(role, config) * 100);
  const own = hasOwnSize(config, role);
  const fromPreset = getPreset(config, config.preset)?.scales?.[role] !== void 0;
  const sizeTitle = own ? t("Set for this cursor, so Default size doesn't change it") : fromPreset ? t("Set by the preset, so Default size doesn't change it") : t("Follows Default size");
  const follow = h2(
    ui.Button,
    { variant: "ghost", size: "sm", onClick: onFollow, disabled: !own, "aria-label": fromPreset ? t("{cursor}: use the preset's size", { cursor: label }) : t("{cursor}: follow the default size", { cursor: label }), title: fromPreset ? t("Use the preset's size") : t("Follow Default size") },
    "\u21BA"
  );
  const size = held ? h2("div", { style: S.sizeNA, className: MUTED_TEXT, title: t(HELD_ELSEWHERE) }, "\u2014") : isImage ? h2("div", { style: S.pctWrap }, h2(ui.NumberInput, { value: pct, onChange: (n) => onScale(n), min: 35, max: 200, step: 5, width: SIZE_INPUT_WIDTH, "aria-label": t("{cursor} size", { cursor: label }), title: sizeTitle }), h2("span", { className: MUTED_TEXT }, "%"), follow) : h2("div", { style: S.sizeNA, className: MUTED_TEXT, title: t("Sized by the operating system") }, "\u2014");
  return h2(
    "div",
    { key: role },
    h2(
      ui.Row,
      { gap: ROW_GAP, style: { padding: "4px 0", borderBottom: `1px solid ${ui.tokens.borderSubtle}` } },
      h2("div", { style: S.roleInfo, title: hint === void 0 ? void 0 : t(hint) }, h2("span", { className: LABEL_TEXT }, label)),
      h2("div", { style: S.selectWrap, title: held ? t(HELD_ELSEWHERE) : void 0 }, h2(ui.Select, { value, onChange: onChoice, options: choicesFor(role, t), disabled: held, ariaLabel: t("{cursor} cursor", { cursor: label }) })),
      size,
      h2(CursorPreview, { role, config })
    ),
    value === "custom" && !held ? h2(CustomEditor, { role, label, config, onPatch }) : null
  );
}
function PreferencesPanel() {
  const h2 = h;
  const { useState } = React;
  const [config, setConfig] = useState(() => getConfig());
  const [mode, setMode] = useState(null);
  const [name, setName] = useState("");
  const [importText, setImportText] = useState("");
  const [msg, setMsg] = useState("");
  const [advOpen, setAdvOpen] = useState(false);
  const fileRef = React.useRef(null);
  const t = useT();
  React.useEffect(() => setConfig(reclaimCursors()), []);
  if (!hasUi()) {
    return h2("p", { style: S.fallback, className: NOTE_TEXT }, t("Custom Cursors needs a newer version of Safelight (with the shared UI kit). The cursors still apply \u2014 only this settings panel is unavailable until you update."));
  }
  const ui = getUi();
  const commit = (next) => {
    setConfig(next);
    saveConfig(next);
  };
  const closeMode = () => {
    setMode(null);
    setMsg("");
  };
  const setChoice = (role, value) => {
    const overrides = { ...config.overrides };
    if (value === "preset") delete overrides[role];
    else overrides[role] = value;
    commit({ ...config, overrides });
  };
  const setScale = (role, pct) => commit(setRoleScale(config, role, pct / 100));
  const patchCustom = (role, patch) => commit(patchCustomArt(config, role, patch));
  const setDefaultScale = (pct) => commit({ ...config, defaultScale: clampScale(pct / 100) });
  const presets = allPresets(config);
  const active = getPreset(config, config.preset);
  const dirty = isDirty(config);
  const isUser = activeIsUserPreset(config);
  const confirmName = () => {
    if (!name.trim()) return;
    commit(mode === "rename" ? renamePreset(config, config.preset, name) : saveAsPreset(config, name));
    closeMode();
  };
  const doImport = () => {
    const r = importPresets(config, importText);
    if (r.error) {
      setMsg(t(r.error));
      return;
    }
    commit(r.config);
    setImportText("");
    setMsg(t("Imported {count} presets.", { count: r.added }));
  };
  const exportText = () => {
    const own = isUser ? config.userPresets.find((p) => p.id === config.preset) : void 0;
    return own ? exportPresets([own]) : exportCurrent(config, active?.label ?? "Cursors");
  };
  const shown = hostRoles();
  const primary = ROLES.filter((r) => r.group === "primary" && shown.includes(r.role));
  const advanced = ROLES.filter((r) => r.group === "advanced" && shown.includes(r.role));
  const renderRow = (r) => h2(RoleRow, { key: r.role, role: r.role, label: t(cursorLabel(r.role)), hint: r.hint, config, onChoice: (v) => setChoice(r.role, v), onScale: (n) => setScale(r.role, n), onFollow: () => commit(followPresetSize(config, r.role)), onPatch: (p) => patchCustom(r.role, p) });
  const card = (title, ...rest) => h2(ui.Card, null, h2(ui.Section, { title }, h2(ui.Stack, { gap: 6 }, ...rest)));
  const managePanel = () => {
    if (mode === "save" || mode === "rename") {
      return card(mode === "save" ? t("Save current cursors as a preset") : t("Rename preset"), h2(ui.TextInput, { value: name, onChange: setName, placeholder: t("Preset name") }), h2(ui.Row, { gap: 6 }, h2(ui.Button, { size: "sm", variant: "primary", onClick: confirmName }, mode === "save" ? t("Save") : t("Rename")), h2(ui.Button, { size: "sm", onClick: closeMode }, t("Cancel"))));
    }
    if (mode === "delete") {
      return card(t("Delete preset"), h2("span", { className: LABEL_TEXT }, t("Delete \u201C{name}\u201D?", { name: active?.label ?? "" })), h2(ui.Row, { gap: 6 }, h2(ui.Button, { size: "sm", variant: "danger", onClick: () => {
        commit(deletePreset(config, config.preset));
        closeMode();
      } }, t("Delete")), h2(ui.Button, { size: "sm", onClick: closeMode }, t("Cancel"))));
    }
    if (mode === "export") {
      const text = exportText();
      return card(t("Export preset"), h2(ui.TextArea, { value: text, onChange: () => {
      }, mono: true, rows: 5, readOnly: true }), h2(ui.Row, { gap: 6, wrap: true }, h2(ui.Button, { size: "sm", onClick: () => copyText(text) }, t("Copy")), h2(ui.Button, { size: "sm", onClick: () => downloadText("cursor-presets.json", text) }, t("Download")), config.userPresets.length > 1 ? h2(ui.Button, { size: "sm", onClick: () => downloadText("cursor-presets.json", exportPresets(config.userPresets)) }, t("Download all")) : null, h2(ui.Button, { size: "sm", onClick: closeMode }, t("Close"))));
    }
    if (mode === "import") {
      return card(t("Import presets"), h2(ui.TextArea, { value: importText, onChange: setImportText, mono: true, rows: 4, placeholder: t("Paste exported preset JSON here\u2026") }), h2("input", { ref: fileRef, type: "file", accept: ".json,application/json", style: { display: "none" }, onChange: (e) => {
        const f = takeChosenFile(e.target);
        if (f) void f.text().then((t2) => setImportText(t2));
      } }), msg ? h2("span", { className: MUTED_TEXT }, msg) : null, h2(ui.Row, { gap: 6 }, h2(ui.Button, { size: "sm", onClick: () => fileRef.current?.click() }, t("Choose file\u2026")), h2(ui.Button, { size: "sm", variant: "primary", onClick: doImport, disabled: !importText.trim() }, t("Import")), h2(ui.Button, { size: "sm", onClick: closeMode }, t("Close"))));
    }
    return null;
  };
  return h2(
    ui.Stack,
    { gap: 10, style: { maxWidth: "560px" } },
    h2(ui.Select, { value: config.preset, onChange: (id) => {
      commit(applyPreset(config, id));
      closeMode();
    }, options: presets.map((p) => ({ value: p.id, label: p.builtin ? t(p.label) : t("{name} (saved)", { name: p.label }) })), ariaLabel: t("Preset"), title: active?.description !== void 0 ? t(active.description) : isUser ? t("Your saved preset") : void 0 }),
    h2(
      ui.Row,
      { gap: 6, wrap: true },
      h2(ui.Button, { size: "sm", onClick: () => {
        setName("");
        setMode("save");
      } }, t("Save as preset")),
      isUser && dirty ? h2(ui.Button, { size: "sm", onClick: () => commit(updateActivePreset(config)) }, t("Update")) : null,
      isUser ? h2(ui.Button, { size: "sm", onClick: () => {
        setName(active?.label ?? "");
        setMode("rename");
      } }, t("Rename")) : null,
      isUser ? h2(ui.Button, { size: "sm", variant: "danger", onClick: () => setMode("delete") }, t("Delete")) : null,
      h2(ui.Button, { size: "sm", onClick: () => setMode("export") }, t("Export")),
      h2(ui.Button, { size: "sm", onClick: () => {
        setImportText("");
        setMsg("");
        setMode("import");
      } }, t("Import")),
      dirty ? h2(ui.Badge, null, t("Modified")) : null
    ),
    managePanel(),
    h2(
      ui.Row,
      { gap: 12, align: "center", justify: "space-between" },
      h2(ui.Field, { label: t("Default size") }, h2(ui.Row, { gap: 6 }, h2(ui.NumberInput, { value: Math.round(config.defaultScale * 100), onChange: setDefaultScale, min: 35, max: 200, step: 5, width: SIZE_INPUT_WIDTH, "aria-label": t("Default size") }), h2("span", { className: MUTED_TEXT }, "%"))),
      h2(ui.Button, { size: "sm", onClick: () => commit(resetTweaks(config)), title: t("Return every cursor to the selected preset (keeps the default size)") }, t("Reset tweaks"))
    ),
    ...primary.map(renderRow),
    h2(ui.Row, { gap: 0 }, h2(ui.Button, { variant: "ghost", size: "sm", onClick: () => setAdvOpen(!advOpen), "aria-expanded": advOpen, title: t("Pan and resize use the system cursors by default") }, `${advOpen ? "\u25BE" : "\u25B8"} ${t("Pan and resize")}`)),
    advOpen ? h2(ui.Stack, { gap: 0 }, ...advanced.map(renderRow)) : null
  );
}

// src/index.ts
function activate(api2) {
  initRuntime(api2);
  reclaimCursors();
  api2.registerSettings({
    title: "Custom Cursors",
    keywords: ["cursor", "cursors", "pointer", "eyedropper", "picker", "crosshair", "icon", "theme"],
    fields: [],
    component: PreferencesPanel
  });
  api2.settings.onChange((key) => {
    if (key === CONFIG_KEY) applyCursors(getConfig());
  });
}
function deactivate() {
}
export {
  activate,
  deactivate
};
