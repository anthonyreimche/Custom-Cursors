# Custom Cursors

Custom cursor icons for [Safelight](https://github.com/anthonyreimche/Safelight).

Safelight's default cursors are good, but everyone's muscle memory is different.
This extension lets you pick a cursor preset, or override any single cursor (or all
of them) with a named icon or your own SVG, from its Preferences tab.

It restyles the cursors Safelight draws on the Develop canvas: the colour /
white-balance **picker**, **zoom in / out**, the **crosshair** (precise mode and
crop drawing), the crop **move** cursor and, on Safelight versions that have it,
the crop **rotate** cursor. Pan and the crop resize arrows stay
on the native OS cursors by default — every platform already renders a crisp hand
and resize arrows at any display scaling — but you can override those too.

## Presets

The extension ships a single built-in **Default** preset (a target-ring picker,
magnifier zoom, crosshair and move). Beyond that, **you make your own**: save the
current cursors as a named preset, rename / update / delete it, and
**import / export** presets as JSON to share or back up. (The built-in Default is
read-only; your saved presets aren't.)

All cursor art is original; the extension doesn't imitate other editors' cursors.

## Per-cursor overrides

Under the preset picker, each cursor has its own dropdown:

- **From preset** — follow whatever the chosen preset uses (the default).
- **System default** — the native OS cursor for that role. The picker and Rotate
  have no native cursor, so they get a target ring and a rotate arc much like
  Safelight's own, drawn at the cursor's size.
- A **named icon** — any art that suits that cursor (the picker offers the
  eyedropper, add/subtract droppers, loupe, crosshair and target).
- **Custom SVG…** — paste your own SVG and set its hotspot (the active click
  point, in the SVG's own pixel coordinates). Give it a white halo under a dark
  core so it stays visible on any photo.

Each cursor also has a **size** (a percentage of the 24px art). There's a global
**Default size** (60% by default, so cursors sit at a small native scale
rather than oversized), and any single cursor can override it. A cursor with a
size of its own keeps it when Default size changes; its ↺ button puts it back on
the preset's size or Default size. Native pan/resize
cursors are sized by the OS, so they show a dash in place of a size control.

Changes apply instantly. Safelight lets only one extension draw a given cursor:
if another extension took one first (Crop & Straighten draws its own Rotate
cursor), that row is greyed out and its preview shows the cursor in use. Once
that extension is turned off, Custom Cursors takes the cursor back the next time
this tab opens or Safelight starts. "Reset tweaks" returns every cursor to the selected
preset, including a saved preset's own custom SVGs and sizes, and keeps the
default size.

## Languages

From 1.1.0, on Safelight 3.2.11 or newer, Preferences ▸ Custom Cursors follows Safelight's language: English, French, German, Simplified Chinese and Traditional Chinese. The translations are in `locales/`, keyed by the English text. Your saved and exported presets keep the names you gave them.

## How it works

Safelight resolves canvas cursors through named **tokens** (`pick`, `zoom-in`,
`pan`, `crop-move`, …) via its cursor store. This extension re-registers those
token ids with its own images through `api.registerCursor`, so the new cursors
appear everywhere the core uses them — no core hooks required. The whole config
lives in one persisted setting and is re-applied on load and on change.

The cursor **names** shown in the Preferences tab come from the core
(`api.cursors.labels`), so they always match the app's own wording — the
extension supplies the icon, not the name.

When the extension is disabled or uninstalled, Safelight restores its built-in
defaults for every token that was overridden.

## Build

```sh
npm install
npm run build      # bundles to dist/index.js (committed; the store fetches as-is)
npm run typecheck  # tsc, no emit
npm run smoke      # server-renders the Preferences panel across all presets
npm run check      # asserts the preset CRUD / import-export / scale logic
npm run contact    # writes contact.html — a visual sheet of every cursor + hotspot
npm run render-prefs # writes prefs.html — the Preferences tab with a theme shim
npm test           # vitest + check + smoke
npm run verify     # typecheck + test + build
```

React is provided by the host at runtime via `api.react`, so it is never bundled.

## Develop / test in the app

With the Developer Tools extension installed, use Extensions ▸ Dev ▸ Choose
folder… and point it at this folder, then ↻ Reload the row after each
`npm run build`. The tab appears in Preferences, under the Extensions heading of
the sidebar, as Custom Cursors.

## Licence

MIT — see [LICENSE](LICENSE).
