// Shared runtime state: the host api + React, plus the config read/write/apply
// helpers used by both the entry point and the preferences UI.

import type { Attributes, ElementType, FunctionComponent, JSX, ReactElement, ReactNode } from "react";
import type { SafelightAPI } from "./safelight";
import { parseConfig, resolveAll, managedRoles, FALLBACK_LABELS, type Config, type CursorContribution } from "./presets";
import { svgToDataUrl, type CursorRole } from "./cursors";

// Assigned once in activate(), before any cursor is applied or any UI renders.
let apiRef: SafelightAPI | undefined;
export let React: typeof import("react");

/** Single settings key holding the whole config as JSON. */
export const CONFIG_KEY = "config";

// Core keeps a cursor token with the first extension that registers it and
// ignores the rest, so a token Crop & Straighten registered first stays its own.
// Each is kept with the cursor it showed when ours was ignored: while it still
// shows that, edits skip it, since every ignored registration logs a warning.
// A holder that draws core's own art looks the same after it lets go, so only
// reclaimCursors, at activation and when the Preferences tab opens, retries it.
const heldElsewhere = new Map<CursorRole, string>();

export function initRuntime(_api: SafelightAPI): void {
  apiRef = _api;
  React = _api.react;
  heldElsewhere.clear();
}

function api(): SafelightAPI {
  if (!apiRef) throw new Error("Custom Cursors: api used before activate()");
  return apiRef;
}

/** Element factory for the `h(...)` call style (no JSX syntax, so no transform).
 *  Children go after the props, so a component's required `children` is left out
 *  of the props object. */
export function h<K extends keyof JSX.IntrinsicElements>(type: K, props?: JSX.IntrinsicElements[K] | null, ...children: ReactNode[]): ReactElement;
export function h<P>(type: FunctionComponent<P> | ((props: P) => ReactNode), props?: (Attributes & Omit<P, "children">) | null, ...children: ReactNode[]): ReactElement;
export function h(type: ElementType, props?: object | null, ...children: ReactNode[]): ReactElement {
  return React.createElement(type, props, ...children);
}

/** Looks text up in the extension's translations, keyed by the English. */
export type Translate = SafelightAPI["i18n"]["t"];

/** The translator for the language in use; re-renders when it changes. */
export function useT(): Translate {
  return api().i18n.useT();
}

/** A cursor's display name, sourced from the core (api.cursors.labels) so it
 *  matches the rest of the app; falls back to our own copy on older app builds. */
export function cursorLabel(role: CursorRole): string {
  // Hosts older than the cursor-labels API have no api.cursors.
  return apiRef?.cursors?.labels?.[role] ?? FALLBACK_LABELS[role] ?? role;
}

/** The cursor roles this host has tokens for. */
export function hostRoles(): CursorRole[] {
  return managedRoles(apiRef?.cursors?.labels);
}

/** Whether the host ships the shared UI kit. Cursor application works without it;
 *  only the Preferences panel needs it. */
export function hasUi(): boolean {
  // Hosts older than the shared UI kit have no api.ui.
  return !!apiRef?.ui;
}

/** The shared UI kit (Button, Select, Field, …). Only call once hasUi() is true. */
export function getUi(): SafelightAPI["ui"] {
  const ui = api().ui;
  if (!ui) throw new Error("Custom Cursors requires a newer Safelight build (api.ui).");
  return ui;
}

export function getConfig(): Config {
  return parseConfig(api().settings.get<string>(CONFIG_KEY, ""));
}

export function saveConfig(config: Config): void {
  api().settings.set(CONFIG_KEY, JSON.stringify(config));
  // Apply right away so the change is instant; the settings.onChange subscription
  // in index.ts also re-applies (e.g. when edited from another window).
  applyCursors(config);
}

/** (Re)register every managed cursor token for the given config. Registering all
 *  of them — including the ones that resolve to a native CSS keyword — keeps the
 *  registry fully determined, so switching presets cleanly replaces prior art. */
export function applyCursors(config: Config, retryHeld = false): void {
  const host = api();
  // Hosts older than the cursor-labels API have no api.cursors to read back from.
  const resolve = host.cursors?.resolve;
  for (const contribution of resolveAll(config, hostRoles())) {
    const role = contribution.id as CursorRole;
    if (!retryHeld && resolve && heldElsewhere.get(role) === resolve(role)) continue;
    host.registerCursor(contribution);
    if (!resolve) continue;
    const live = resolve(role);
    if (shows(live, contribution)) heldElsewhere.delete(role);
    else heldElsewhere.set(role, live);
  }
}

/** Apply the saved config, retrying tokens another extension held, and return
 *  it. */
export function reclaimCursors(): Config {
  const config = getConfig();
  applyCursors(config, true);
  return config;
}

function shows(live: string, c: CursorContribution): boolean {
  if (c.css !== undefined) return live === c.css;
  if (c.image === undefined) return false;
  const image = c.image.trim();
  return live.includes(svgToDataUrl(image)) || live.includes(image);
}

/** The CSS cursor another extension shows for a token we couldn't register, or
 *  undefined when the token shows ours. */
export function heldElsewhereCss(role: CursorRole): string | undefined {
  return heldElsewhere.get(role);
}
