// The "Custom Cursors" Preferences tab.
//
// Built on the shared api.ui kit and kept compact: a dropdown preset picker with
// save / rename / update / delete / import / export, a global default size, one
// tight row per cursor (art + size + preview + custom-SVG), and a collapsed
// "advanced" group for the system pan/resize cursors.

import type { CSSProperties, ChangeEvent, ReactNode } from "react";
import * as rt from "./runtime";
import {
  ROLES,
  allPresets,
  getPreset,
  applyPreset,
  saveAsPreset,
  updateActivePreset,
  renamePreset,
  deletePreset,
  isDirty,
  activeIsUserPreset,
  exportPresets,
  exportCurrent,
  importPresets,
  resolveRole,
  scaleFor,
  setRoleScale,
  hasOwnSize,
  followPresetSize,
  clampScale,
  resetTweaks,
  patchCustomArt,
  isUsableSvg,
  HOTSPOT_MAX,
  type Config,
  type Choice,
  type CustomPatch,
} from "./presets";
import { ART, svgToDataUrl, type CursorRole } from "./cursors";

const SPLIT = "linear-gradient(90deg,#dcdcdc 0 50%,#262626 50% 100%)";

// Core's own small-text classes (core's Tailwind build generates them), which
// html.sl-larger-text raises with the rest of the app. ui.Text needs 3.2.9.
const LABEL_TEXT = "text-[11px] text-text-primary";
const MUTED_TEXT = "text-[11px] text-text-muted";
const NOTE_TEXT = "text-[11px] text-text-secondary";

// Wide enough for "200" at Larger text with the spinner showing.
const SIZE_INPUT_WIDTH = "60px";

const ROLE_COLUMN = 100;
const ROW_GAP = 6;
// The size field, its "%" and the ↺ that drops a cursor's own size.
const SIZE_COLUMN = 98;

const HELD_ELSEWHERE = "Another extension is drawing this cursor, so this setting has no effect while it's on.";

const S: Record<string, CSSProperties> = {
  fallback: { margin: 0 },
  roleInfo: { width: `${ROLE_COLUMN}px`, flexShrink: 0 },
  selectWrap: { flex: 1, minWidth: 0 },
  pctWrap: { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "2px", width: `${SIZE_COLUMN}px`, flexShrink: 0 },
  sizeNA: { width: `${SIZE_COLUMN}px`, flexShrink: 0, textAlign: "right", paddingRight: "4px" },
  previewBox: { width: "34px", height: "26px", flexShrink: 0, borderRadius: "4px", border: "1px solid var(--color-border)", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" },
  previewImg: { maxWidth: "30px", maxHeight: "22px", display: "block" },
};

/** The file a hidden file input holds, emptying the input so choosing the same
 *  file again still fires a change. */
export function takeChosenFile<F>(input: { files: ArrayLike<F> | null; value: string }): F | undefined {
  const file = input.files?.[0];
  input.value = "";
  return file;
}

type Mode = "save" | "rename" | "delete" | "export" | "import";

const CUSTOM_PLACEHOLDER =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">\n  <circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="3"/>\n  <circle cx="12" cy="12" r="6" fill="none" stroke="#111" stroke-width="1.4"/>\n</svg>';

function choicesFor(role: CursorRole, t: rt.Translate): { value: string; label: string }[] {
  const arts = Object.keys(ART)
    .filter((k) => ART[k].roles.includes(role))
    .map((k) => ({ value: k, label: t(ART[k].label) }));
  return [{ value: "preset", label: t("From preset") }, { value: "system", label: t("System default") }, ...arts, { value: "custom", label: t("Custom SVG…") }];
}

function copyText(t: string): void {
  void navigator.clipboard?.writeText(t).catch(() => {});
}

function downloadText(name: string, t: string): void {
  try {
    const url = URL.createObjectURL(new Blob([t], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    /* download unavailable */
  }
}

/** The image a CSS `cursor` value draws, if it draws one. */
function cursorImageUrl(css: string): string | undefined {
  return css.match(/^url\("([^"]+)"\)/)?.[1];
}

function CursorPreview({ role, config }: { role: CursorRole; config: Config }) {
  const h = rt.h;
  const ui = rt.getUi();
  const t = rt.useT();
  const held = rt.heldElsewhereCss(role);
  if (held !== undefined) {
    const src = cursorImageUrl(held);
    return h(
      "div",
      { style: { ...S.previewBox, background: src ? SPLIT : ui.tokens.surface2, cursor: held }, title: t(HELD_ELSEWHERE) },
      src ? h("img", { src, style: S.previewImg, alt: "", draggable: false }) : h(ui.Badge, null, "OS"),
    );
  }
  const c = resolveRole(role, config);
  // Set the box's own cursor to the resolved cursor, so hovering the preview
  // shows the REAL thing at its real size — the only honest size preview.
  const cursor = c.image
    ? `url("${svgToDataUrl(c.image)}") ${c.hotspotX ?? 0} ${c.hotspotY ?? 0}, ${c.fallback ?? "auto"}`
    : c.css ?? "auto";
  const content = c.image
    ? h("img", { src: svgToDataUrl(c.image), style: S.previewImg, alt: "", draggable: false })
    : h(ui.Badge, null, "OS");
  return h(
    "div",
    { style: { ...S.previewBox, background: c.image ? SPLIT : ui.tokens.surface2, cursor }, title: c.image ? t("Hover to preview the cursor") : t("System cursor: {cursor} — hover to preview", { cursor: c.css ?? "" }) },
    content,
  );
}

function CustomEditor({ role, label, config, onPatch }: { role: CursorRole; label: string; config: Config; onPatch: (p: CustomPatch) => void }) {
  const h = rt.h;
  const ui = rt.getUi();
  const t = rt.useT();
  const cur = config.custom[role] ?? { svg: "", hotspotX: 12, hotspotY: 12 };
  return h(
    ui.Stack,
    { gap: 6, style: { padding: `2px 0 6px ${ROLE_COLUMN + ROW_GAP}px` } },
    h(ui.TextArea, { value: cur.svg, onChange: (v: string) => onPatch({ svg: v }), mono: true, rows: 4, placeholder: CUSTOM_PLACEHOLDER, "aria-label": t("{cursor} custom SVG", { cursor: label }), title: t("Paste a small SVG; a 24×24 viewBox works best. The size control scales it.") }),
    cur.svg.trim() !== "" && !isUsableSvg(cur.svg) ? h("span", { role: "alert", className: NOTE_TEXT }, t("This SVG can't be read, so the system cursor is used.")) : null,
    h(
      ui.Row,
      { gap: 10, wrap: true },
      h(ui.Field, { label: t("Hotspot X") }, h(ui.NumberInput, { value: cur.hotspotX, onChange: (n: number) => onPatch({ hotspotX: n }), min: 0, max: HOTSPOT_MAX, step: 1, width: "52px", "aria-label": t("{cursor} hotspot X", { cursor: label }), title: t("In the SVG's own pixels") })),
      h(ui.Field, { label: t("Hotspot Y") }, h(ui.NumberInput, { value: cur.hotspotY, onChange: (n: number) => onPatch({ hotspotY: n }), min: 0, max: HOTSPOT_MAX, step: 1, width: "52px", "aria-label": t("{cursor} hotspot Y", { cursor: label }), title: t("In the SVG's own pixels") })),
    ),
  );
}

function RoleRow({ role, label, hint, config, onChoice, onScale, onFollow, onPatch }: {
  role: CursorRole;
  label: string;
  hint?: string;
  config: Config;
  onChoice: (value: string) => void;
  onScale: (pct: number) => void;
  onFollow: () => void;
  onPatch: (p: CustomPatch) => void;
}) {
  const h = rt.h;
  const ui = rt.getUi();
  const t = rt.useT();
  const value = config.overrides[role] ?? "preset";
  const held = rt.heldElsewhereCss(role) !== undefined;
  const isImage = !!resolveRole(role, config).image;
  const pct = Math.round(scaleFor(role, config) * 100);
  const own = hasOwnSize(config, role);
  const fromPreset = getPreset(config, config.preset)?.scales?.[role] !== undefined;
  const sizeTitle = own
    ? t("Set for this cursor, so Default size doesn't change it")
    : fromPreset
      ? t("Set by the preset, so Default size doesn't change it")
      : t("Follows Default size");
  const follow = h(
    ui.Button,
    { variant: "ghost", size: "sm", onClick: onFollow, disabled: !own, "aria-label": fromPreset ? t("{cursor}: use the preset's size", { cursor: label }) : t("{cursor}: follow the default size", { cursor: label }), title: fromPreset ? t("Use the preset's size") : t("Follow Default size") },
    "↺",
  );
  // Image cursors are sizable; system (CSS) cursors are sized by the OS.
  const size = held
    ? h("div", { style: S.sizeNA, className: MUTED_TEXT, title: t(HELD_ELSEWHERE) }, "—")
    : isImage
      ? h("div", { style: S.pctWrap }, h(ui.NumberInput, { value: pct, onChange: (n: number) => onScale(n), min: 35, max: 200, step: 5, width: SIZE_INPUT_WIDTH, "aria-label": t("{cursor} size", { cursor: label }), title: sizeTitle }), h("span", { className: MUTED_TEXT }, "%"), follow)
      : h("div", { style: S.sizeNA, className: MUTED_TEXT, title: t("Sized by the operating system") }, "—");
  return h(
    "div",
    { key: role },
    h(
      ui.Row,
      { gap: ROW_GAP, style: { padding: "4px 0", borderBottom: `1px solid ${ui.tokens.borderSubtle}` } },
      h("div", { style: S.roleInfo, title: hint === undefined ? undefined : t(hint) }, h("span", { className: LABEL_TEXT }, label)),
      h("div", { style: S.selectWrap, title: held ? t(HELD_ELSEWHERE) : undefined }, h(ui.Select, { value, onChange: onChoice, options: choicesFor(role, t), disabled: held, ariaLabel: t("{cursor} cursor", { cursor: label }) })),
      size,
      h(CursorPreview, { role, config }),
    ),
    value === "custom" && !held ? h(CustomEditor, { role, label, config, onPatch }) : null,
  );
}

export function PreferencesPanel() {
  const h = rt.h;
  const { useState } = rt.React;
  const [config, setConfig] = useState(() => rt.getConfig());
  const [mode, setMode] = useState<Mode | null>(null);
  const [name, setName] = useState("");
  const [importText, setImportText] = useState("");
  const [msg, setMsg] = useState("");
  const [advOpen, setAdvOpen] = useState(false);
  const fileRef = rt.React.useRef<HTMLInputElement | null>(null);
  const t = rt.useT();
  // A token another extension held may have been let go since the last edit.
  rt.React.useEffect(() => setConfig(rt.reclaimCursors()), []);

  if (!rt.hasUi()) {
    return h("p", { style: S.fallback, className: NOTE_TEXT }, t("Custom Cursors needs a newer version of Safelight (with the shared UI kit). The cursors still apply — only this settings panel is unavailable until you update."));
  }
  const ui = rt.getUi();

  const commit = (next: Config) => {
    setConfig(next);
    rt.saveConfig(next);
  };
  const closeMode = () => {
    setMode(null);
    setMsg("");
  };
  const setChoice = (role: CursorRole, value: string) => {
    const overrides = { ...config.overrides };
    if (value === "preset") delete overrides[role];
    else overrides[role] = value as Choice;
    commit({ ...config, overrides });
  };
  const setScale = (role: CursorRole, pct: number) => commit(setRoleScale(config, role, pct / 100));
  const patchCustom = (role: CursorRole, patch: CustomPatch) => commit(patchCustomArt(config, role, patch));
  const setDefaultScale = (pct: number) => commit({ ...config, defaultScale: clampScale(pct / 100) });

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
    if (r.error) { setMsg(t(r.error)); return; }
    commit(r.config);
    setImportText("");
    setMsg(t("Imported {count} presets.", { count: r.added }));
  };
  const exportText = () => {
    const own = isUser ? config.userPresets.find((p) => p.id === config.preset) : undefined;
    return own ? exportPresets([own]) : exportCurrent(config, active?.label ?? "Cursors");
  };

  const shown = rt.hostRoles();
  const primary = ROLES.filter((r) => r.group === "primary" && shown.includes(r.role));
  const advanced = ROLES.filter((r) => r.group === "advanced" && shown.includes(r.role));
  const renderRow = (r: { role: CursorRole; hint?: string }) =>
    h(RoleRow, { key: r.role, role: r.role, label: t(rt.cursorLabel(r.role)), hint: r.hint, config, onChoice: (v: string) => setChoice(r.role, v), onScale: (n: number) => setScale(r.role, n), onFollow: () => commit(followPresetSize(config, r.role)), onPatch: (p: CustomPatch) => patchCustom(r.role, p) });

  const card = (title: string, ...rest: ReactNode[]) => h(ui.Card, null, h(ui.Section, { title }, h(ui.Stack, { gap: 6 }, ...rest)));
  const managePanel = () => {
    if (mode === "save" || mode === "rename") {
      return card(mode === "save" ? t("Save current cursors as a preset") : t("Rename preset"), h(ui.TextInput, { value: name, onChange: setName, placeholder: t("Preset name") }), h(ui.Row, { gap: 6 }, h(ui.Button, { size: "sm", variant: "primary", onClick: confirmName }, mode === "save" ? t("Save") : t("Rename")), h(ui.Button, { size: "sm", onClick: closeMode }, t("Cancel"))));
    }
    if (mode === "delete") {
      return card(t("Delete preset"), h("span", { className: LABEL_TEXT }, t("Delete “{name}”?", { name: active?.label ?? "" })), h(ui.Row, { gap: 6 }, h(ui.Button, { size: "sm", variant: "danger", onClick: () => { commit(deletePreset(config, config.preset)); closeMode(); } }, t("Delete")), h(ui.Button, { size: "sm", onClick: closeMode }, t("Cancel"))));
    }
    if (mode === "export") {
      const text = exportText();
      return card(t("Export preset"), h(ui.TextArea, { value: text, onChange: () => {}, mono: true, rows: 5, readOnly: true }), h(ui.Row, { gap: 6, wrap: true }, h(ui.Button, { size: "sm", onClick: () => copyText(text) }, t("Copy")), h(ui.Button, { size: "sm", onClick: () => downloadText("cursor-presets.json", text) }, t("Download")), config.userPresets.length > 1 ? h(ui.Button, { size: "sm", onClick: () => downloadText("cursor-presets.json", exportPresets(config.userPresets)) }, t("Download all")) : null, h(ui.Button, { size: "sm", onClick: closeMode }, t("Close"))));
    }
    if (mode === "import") {
      return card(t("Import presets"), h(ui.TextArea, { value: importText, onChange: setImportText, mono: true, rows: 4, placeholder: t("Paste exported preset JSON here…") }), h("input", { ref: fileRef, type: "file", accept: ".json,application/json", style: { display: "none" }, onChange: (e: ChangeEvent<HTMLInputElement>) => { const f = takeChosenFile(e.target); if (f) void f.text().then((t: string) => setImportText(t)); } }), msg ? h("span", { className: MUTED_TEXT }, msg) : null, h(ui.Row, { gap: 6 }, h(ui.Button, { size: "sm", onClick: () => fileRef.current?.click() }, t("Choose file…")), h(ui.Button, { size: "sm", variant: "primary", onClick: doImport, disabled: !importText.trim() }, t("Import")), h(ui.Button, { size: "sm", onClick: closeMode }, t("Close"))));
    }
    return null;
  };

  return h(
    ui.Stack,
    { gap: 10, style: { maxWidth: "560px" } },
    h(ui.Select, { value: config.preset, onChange: (id: string) => { commit(applyPreset(config, id)); closeMode(); }, options: presets.map((p) => ({ value: p.id, label: p.builtin ? t(p.label) : t("{name} (saved)", { name: p.label }) })), ariaLabel: t("Preset"), title: active?.description !== undefined ? t(active.description) : isUser ? t("Your saved preset") : undefined }),
    h(
      ui.Row,
      { gap: 6, wrap: true },
      h(ui.Button, { size: "sm", onClick: () => { setName(""); setMode("save"); } }, t("Save as preset")),
      isUser && dirty ? h(ui.Button, { size: "sm", onClick: () => commit(updateActivePreset(config)) }, t("Update")) : null,
      isUser ? h(ui.Button, { size: "sm", onClick: () => { setName(active?.label ?? ""); setMode("rename"); } }, t("Rename")) : null,
      isUser ? h(ui.Button, { size: "sm", variant: "danger", onClick: () => setMode("delete") }, t("Delete")) : null,
      h(ui.Button, { size: "sm", onClick: () => setMode("export") }, t("Export")),
      h(ui.Button, { size: "sm", onClick: () => { setImportText(""); setMsg(""); setMode("import"); } }, t("Import")),
      dirty ? h(ui.Badge, null, t("Modified")) : null,
    ),
    managePanel(),

    h(
      ui.Row,
      { gap: 12, align: "center", justify: "space-between" },
      h(ui.Field, { label: t("Default size") }, h(ui.Row, { gap: 6 }, h(ui.NumberInput, { value: Math.round(config.defaultScale * 100), onChange: setDefaultScale, min: 35, max: 200, step: 5, width: SIZE_INPUT_WIDTH, "aria-label": t("Default size") }), h("span", { className: MUTED_TEXT }, "%"))),
      h(ui.Button, { size: "sm", onClick: () => commit(resetTweaks(config)), title: t("Return every cursor to the selected preset (keeps the default size)") }, t("Reset tweaks")),
    ),

    ...primary.map(renderRow),
    h(ui.Row, { gap: 0 }, h(ui.Button, { variant: "ghost", size: "sm", onClick: () => setAdvOpen(!advOpen), "aria-expanded": advOpen, title: t("Pan and resize use the system cursors by default") }, `${advOpen ? "▾" : "▸"} ${t("Pan and resize")}`)),
    advOpen ? h(ui.Stack, { gap: 0 }, ...advanced.map(renderRow)) : null,
  );
}
