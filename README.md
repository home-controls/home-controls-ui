# Home Controls UI

**The one design codebase for every Home Controls app.**

Zigbee Studio, Zigbee Sniffer, Stick Bridge, Control4 Studio, StatusGlow and the Home Assistant add-on panels are
separate projects, but they should feel like one family: the same tokens, the same layout, the same
buttons and charts, and the same plain words. This kit is where that look lives. Each app copies it
in, so a change here reaches all of them. (Until 2.2 this repository was `home-controls/zigbee-ui`; GitHub redirects the old name.)

![Every piece of the kit on one page](docs/screenshots/gallery.png)

| App | What it is | Takes the kit as |
| --- | --- | --- |
| Zigbee Studio | Home Assistant add-on: a fast, live page for Zigbee2MQTT | Preact (`web/src/kit/`) |
| Zigbee Sniffer | Home Assistant add-on + ESP32 firmware: listen to your Zigbee network | Preact (`web/src/kit/`) |
| Stick Bridge | ESP32-P4 firmware: your Zigbee, Thread or Z-Wave stick on Ethernet, with its own dashboard | Preact, one-file page |
| Control4 Studio | Home Assistant add-on: Control4 wall devices, their buttons, LEDs and automations | Preact (`web/src/kit/`) |
| StatusGlow | ESP32 Microsoft Teams presence light with a local web UI | plain (`data/kit/`) |
| HA Admin MCP | Home Assistant add-on panel | plain |

The Home Controls design system shows the same tokens, components and logos for
people and agents to browse. This repository is the source; the design system follows it.

## The design language

- **Tokens.** `tokens/tokens.json` is the single source of truth. `npm run build` turns it into
  `src/tokens.css` (custom properties, light and dark) and `src/tokens.ts` (the values for code).
  Never edit those two by hand: CI fails when the committed copies differ from what the build writes.
- **Colour.** `--bg --surface --text --muted --accent --border` plus the states `--ok --warn --bad
  --info` and `--on` (a light that is on). Defaults are Home Assistant's default theme. Inside HA an
  add-on takes HA's theme from the parent page (`followHomeAssistant`), so it matches whatever theme
  the user runs; elsewhere the viewer picks Auto / Dark / Light. Everything else is mixed from those
  (`--surface-2`, `--accent-soft`, ...), so it follows HA's theme too. Charts use `--series-1..3`,
  coverage maps `--heat-0..4`, each with its own dark-mode steps. One brand hue: `--accent`.
- **Type.** Roboto (from HA inside HA, `fonts-ha.css`), else the system UI font. 14 px body, 500 for
  headings and labels, tabular numbers for anything that changes. `.t-*` classes carry each type style.
- **Shapes and space.** Cards with a 12 px radius (`--radius-lg`) and a hairline border, masonry
  columns of cards, pill-shaped buttons and segmented controls, round icon buttons. Spacing steps
  `--space-0.5` (2 px) to `--space-12` (48 px); controls `--control-h` (36 px).
- **Logos.** Every app's mark follows one recipe: an `--accent` tile (radius 14 on a 64 grid), one
  white line figure, one amber `--on` detail; a 24 px line glyph for small places; a lockup of mark +
  name in Roboto 500. Files in `src/assets/logos/`, by app in `src/logos.ts`. Zigbee Studio and Zigbee
  Sniffer keep the blue Zigbee logo (`src/assets/zigbee-logo.png`, `<Logo />`); it belongs to the Connectivity Standards
  Alliance. Never redraw a mark. `APPS` in `src/shell.tsx` gives each app in the switcher its logo.
- **Layout** (`<Shell>`): logo + name on the left (a menu to the other apps when the app knows where
  they are), page tabs on top with an icon and a word (icons only when narrow; a bottom bar on a
  phone), status pills and buttons on the right, one banner line for connection trouble, then the page.
- **Read-only shows values.** While an app may only look (`readOnly`), toggles and sliders turn into
  values and quiet bars, never controls that do nothing.
- **Asking first.** `confirmIt()` / `ask()` in-page dialogs, never the browser's own. Destructive
  ones say what will happen and can require the name to be typed.
- **Words.** Plain, short, the same everywhere: "just now", "5 min ago", "2 h 10 min", `—` for no value.

## Files

| File | What |
| --- | --- |
| `tokens/tokens.json` | THE tokens: colour (light, dark), type, spacing, radius, shadow, sizes |
| `src/tokens.css` | Generated: custom properties and `.t-*` type classes |
| `src/tokens.ts` | Generated: token values for code, and `cssVar()` for live ones |
| `src/base.css` | Components: shell, tabs, pills, cards, buttons, forms, tables, dialog, toasts, charts |
| `src/zigbee.css` | Zigbee views: link quality, link costs, frames, routes, the mesh map, floor plans |
| `src/fonts-ha.css` | Roboto from Home Assistant (add-ons only) |
| `src/shell.tsx` | `Shell`, `Brand` + app switcher, `Pill`, `Splash`, `ThemeButton`, `APPS` |
| `src/ui.tsx` | `Card`, `Stat`, `Chip`, `Lqi`, `Seg`, `KV`, `Search`, `Ext`, `Toggle`, `Slider`, `readOnly` |
| `src/chart.tsx` | Hand-drawn SVG `LineChart` / `StackChart` with crosshair, tooltip and a table view |
| `src/dialog.tsx` | `ask`, `confirmIt`, `<Dialog />` |
| `src/family.ts` | `useFamily` (where the other apps are, found through Home Assistant), `panelHref` |
| `src/toast.tsx` | `toast()`, `<Toasts />` |
| `src/theme.ts` | `initTheme`, `followHomeAssistant`, `themeChoice` |
| `src/route.ts` | Hash routing: `route`, `href`, `go`, `setDefaultPage` |
| `src/format.ts` | `ago`, `clock`, `dayClock`, `duration`, `bytes`, `hex`, `nowS`, `setClockSkew` |
| `src/icons.tsx` | `Icon` (one stroke set for all apps) and `Logo` |
| `src/logos.ts` | `MARKS`: the family marks and glyphs by app |
| `src/plain/hc.js` | The kit without Preact: theme, icons, `confirmIt`, `toast`, `ago`, `duration` |
| `src/plain/icons.svg` | Generated: the icon set as an SVG sprite |

## Using it in an app

From an app's folder, with this repo checked out next to it:

```
node ../home-controls-ui/tools/sync.mjs web/src/kit            # Preact apps
node ../home-controls-ui/tools/sync.mjs data/kit --plain       # pages without Preact
```

This copies the files to the app, with `KIT.json` (kit, profile, version and a SHA-256 per file) and
`check.mjs`. The app's build runs `node <kit>/check.mjs` first, which fails if a copied file was
edited by hand: change the kit here, bump `VERSION`, then sync every app.

**Preact apps** import the CSS in this order: `kit/tokens.css`, (`kit/fonts-ha.css`), `kit/base.css`,
(`kit/zigbee.css`), then their own stylesheet.

**Plain pages** (`--plain`: `tokens.css`, `base.css`, `fonts-ha.css`, `plain/`, the logo marks and
glyphs) link the two stylesheets, write their HTML with `base.css`'s classes, and load
`kit/plain/hc.js`:

```html
<script>try { const t = localStorage.getItem("statusglow-theme"); if (t) document.documentElement.dataset.theme = t; } catch (e) {}</script>
<link rel="stylesheet" href="kit/tokens.css">
<link rel="stylesheet" href="kit/base.css">
...
<button class="icon-btn" data-hc-theme></button>
<script src="kit/plain/hc.js"></script>
<script>HC.initTheme("statusglow-theme");</script>
```

`HC.icon(name, size)` gives an icon from the sprite (served over HTTP from the same origin; a
`file://` page cannot load it), `HC.confirmIt({...})` a confirm dialog (a Promise), `HC.toast(text,
kind)` a toast, `HC.ago()` / `HC.duration()` the kit's words for time. `demo/plain.html` is a whole
page built this way.

## Changing tokens

1. Edit `tokens/tokens.json` (the lists shape the design system reads: `{"tokens":[{"name","value","usage"}]}`).
2. `npm run check` (it runs the build too), then commit the regenerated `src/tokens.css` and `src/tokens.ts`.
3. Mixed colours (`surface-2`, `-soft`, `off`, `grid`) are generated as `color-mix()` so they follow
   Home Assistant; their fixed values in `tokens.json` are for the design system and the build fails
   if they drift from the mix.
4. Bump `VERSION`, add a CHANGELOG entry, sync every app, and update the design system from
   `tokens.json`.

## Gallery

`npm ci`, then `npm run dev` and open http://localhost:5175/demo/ for every piece on one page, under
each app's name, and http://localhost:5175/demo/plain.html for a plain page. `npm run check` runs what
CI runs: Biome (`npm run lint`; `npm run format` fixes), the type check, the sync test and the build
(the generated files and the gallery). How code is written and checked: [docs/CODE_STYLE.md](docs/CODE_STYLE.md).

`tools/screenshots.py` takes the README screenshots with headless Chrome (dark, 1440 x 900, a fresh
profile per page). Point it at a simulator or a mock, never at a real home: the pictures end up public.

## How releases are made

Changes go out as release candidates first (`2.3.0-rc1`, a GitHub pre-release), on any day, and then as a release.

Releases are tagged commits that the CI has checked (lint, type check, the copy check, the generated
files and the gallery build). The apps take the kit by copying a release into their own repository, where their
builds check the copy against `KIT.json`.

## License

MIT (see `LICENSE`). Zigbee and the Zigbee logo are trademarks of the Connectivity Standards Alliance;
these projects are not affiliated with or endorsed by it.
