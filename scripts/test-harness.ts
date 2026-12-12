// Dev-only test scaffolding: a fake SafelightAPI for server-rendering the panel
// outside the app. Provides stub api.ui components (the real Tailwind-styled kit
// only renders inside the app) so render tests exercise structure + labels.

import type { ChangeEvent } from "react";
import type { SafelightAPI, UIKit } from "../src/safelight";
import { FALLBACK_LABELS } from "../src/presets";

type ReactLib = typeof import("react");

export function makeStubUi(React: ReactLib): UIKit {
  const h = React.createElement;
  // Match the real kit's flex layout so headless renders represent in-app layout.
  return {
    Button: ({ variant: _v, size: _s, active: _a, full: _f, children, ...rest }) => h("button", { type: "button", ...rest }, children),
    Select: (p) =>
      h(
        "select",
        { value: p.value, title: p.title, disabled: p.disabled, "aria-label": p.ariaLabel, onChange: (e: ChangeEvent<HTMLSelectElement>) => p.onChange(e.target.value) },
        (p.options ?? []).map((o) => h("option", { key: o.value, value: o.value }, o.label)),
      ),
    TextInput: ({ value, onChange, ...rest }) => h("input", { ...rest, value, onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value) }),
    NumberInput: ({ value, onChange, width: _w, ...rest }) =>
      h("input", { ...rest, type: "number", value, onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(Number(e.target.value)) }),
    TextArea: ({ value, onChange, mono: _m, ...rest }) => h("textarea", { ...rest, value, onChange: (e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value) }),
    Toggle: (p) => h("button", { type: "button", onClick: () => p.onChange(!p.checked) }, p.label),
    SegmentedControl: (p) =>
      h("div", null, p.options.map((o) => h("button", { key: o.value, type: "button", title: o.title, onClick: () => p.onChange(o.value) }, o.label))),
    Field: (p) => h("label", null, h("span", null, p.label), p.children, p.hint),
    Section: (p) => h("section", null, h("div", null, p.title, p.right), p.children),
    Card: (p) => h("div", { "data-card": "" }, p.children),
    Badge: (p) => h("span", { "data-badge": "" }, p.children),
    ProgressBar: () => h("div"),
    LoadingDots: (p) => h("span", null, p.label),
    Skeleton: () => h("div"),
    useDelayedFlag: (active) => active,
    Stack: (p) => h("div", { style: { display: "flex", flexDirection: "column", gap: p.gap ?? 8, ...p.style } }, p.children),
    Row: (p) =>
      h("div", { style: { display: "flex", gap: p.gap ?? 8, alignItems: p.align ?? "center", justifyContent: p.justify, flexWrap: p.wrap ? "wrap" : undefined, ...p.style } }, p.children),
    tokens: {
      surface0: "var(--color-surface-0)", surface1: "var(--color-surface-1)", surface2: "var(--color-surface-2)",
      surface3: "var(--color-surface-3)", surface4: "var(--color-surface-4)",
      border: "var(--color-border)", borderSubtle: "var(--color-border-subtle)",
      textPrimary: "var(--color-text-primary)", textSecondary: "var(--color-text-secondary)", textMuted: "var(--color-text-muted)",
      accent: "var(--color-accent)", accentHover: "var(--color-accent-hover)", sliderFill: "var(--color-slider-fill)", rating: "var(--color-rating)",
      labelRed: "var(--color-label-red)", labelYellow: "var(--color-label-yellow)", labelGreen: "var(--color-label-green)",
      labelBlue: "var(--color-label-blue)", labelPurple: "var(--color-label-purple)", white: "var(--color-white)",
      fontMono: "var(--font-mono)", fontCode: "var(--font-code)",
    },
  };
}

/** Seeds the panel's open sub-panel and Advanced disclosure, which a server render
 *  can't reach by clicking. Keyed on their initial values: `mode` is the panel's
 *  only useState(null) and `advOpen` its only useState(false). */
export function seededReact(React: ReactLib, seed: { mode?: string; advOpen?: boolean }): ReactLib {
  const useState = ((init: unknown) =>
    React.useState(init === null && seed.mode !== undefined ? seed.mode : init === false && seed.advOpen ? true : init)) as ReactLib["useState"];
  return { ...React, useState };
}

/** A plural message: one text per plural category, picked by `count`. */
export type Message = string | ({ other: string } & Partial<Record<Intl.LDMLPluralRule, string>>);

/** Fills `{name}` placeholders and picks a plural form the way core does. */
function format(message: Message, values: Readonly<Record<string, string | number>> | undefined, language: string): string {
  const count = values?.count;
  const text =
    typeof message === "string"
      ? message
      : (typeof count === "number" ? message[new Intl.PluralRules(language).select(count)] : undefined) ?? message.other;
  return text.replace(/\{(\w+)\}/g, (token, name: string) => (values?.[name] === undefined ? token : String(values[name])));
}

export function makeFakeApi(
  React: ReactLib,
  config?: string,
  { language = "en", messages = {} as Record<string, Message> } = {},
) {
  const store: Record<string, unknown> = {};
  if (config) store.config = config;
  /** Every key the panel asked api.i18n for, in any language. */
  const asked = new Set<string>();
  const t = (key: string, values?: Readonly<Record<string, string | number>>): string => {
    asked.add(key);
    return format(messages[key] ?? key, values, language);
  };
  const fake = {
    react: React,
    i18n: { t, useT: () => t, language: () => language, useLanguage: () => language, onChange: () => () => {} },
    settings: {
      get: (k: string, f: unknown) => (k in store ? store[k] : f),
      set: (k: string, v: unknown) => {
        store[k] = v;
      },
      onChange: () => () => {},
    },
    registerCursor: () => {},
    registerSettings: () => {},
    preferences: { open: () => {} },
    cursors: { labels: FALLBACK_LABELS, resolve: (t: string) => t },
    ui: makeStubUi(React),
  };
  // The panel touches only the members above; the rest of SafelightAPI stays unstubbed.
  const api = fake as unknown as SafelightAPI;
  return { api, store, asked };
}
