# Changelog

## 2.1.0

- Control4 Studio joins the family: `control4` in `AppId` and `APPS` ("Control4 wall devices:
  buttons, LEDs and their automations"), and its mark, glyph and light and dark lockups in `src/assets/logos/`
  (`control4-studio` in `MARKS`): a keypad with stacked keys, the top key's LED lit.
- Each app in `APPS` carries its logo, so `Shell`, `Brand` and the app menu show every app with its
  own: the Zigbee logo for the Zigbee three, a family mark for the others. `logo` still overrides
  the current app's. `Splash` takes `app` for the same default.
- `useFamily()` also finds Control4 Studio's add-on for the app menu.

## 2.0.0

zigbee-ui becomes **home-controls-ui**: the one design codebase for every Home Controls app, not just
the Zigbee three.

- `tokens/tokens.json` is the source of truth for colour, type, spacing, radius, shadow and sizes (the
  same file the Home Controls design system shows). `npm run build` generates `src/tokens.css` and a
  new `src/tokens.ts`; `npm run check` fails when they are out of date. `tokens.css` keeps every
  variable it had, with the same values in every theme, and adds `--space-*`, `--radius-*`,
  `--shadow-*`, `--control-h*`, `--topbar-h`, `--icon` and `.t-*` type-style classes.
- New family marks in `src/assets/logos/` (Home Controls, StatusGlow: mark, glyph, light and dark
  lockups) and `src/logos.ts`. The Zigbee apps keep the Zigbee logo.
- `src/plain/`: the kit for pages without Preact. `hc.js` (theme with Home Assistant following, icons,
  confirm dialog, toasts, `ago`/`duration`) and `icons.svg`, a sprite generated from `icons.tsx`.
- `tools/sync.mjs --plain` copies just what such a page needs (tokens.css, base.css, fonts-ha.css,
  plain/, logo marks). KIT.json now records `kit: "home-controls-ui"` and the profile; a copy synced
  from zigbee-ui is replaced cleanly by the first sync from here.

## 1.2.0

- `useFamily()` finds the other Zigbee apps for the app menu through Home Assistant: Zigbee Studio
  and Zigbee Sniffer from either add-on, and the Zigbee Bridge's page from Zigbee Studio.
- `panelHref()` gives the page Home Assistant shows an add-on at (`/app/<slug>` on current versions).

## 1.1.1

- The app switcher opens another machine's page (the Zigbee Bridge) in a new tab.

## 1.1.0

- What the Zigbee Bridge's dashboard had on its own moved into the kit, so all three apps share it.
- The logo is an imported file: emitted as a file for the add-ons, inlined for the bridge's
  one-file page.

## 1.0.0

- The shared look of Zigbee Studio, Zigbee Sniffer and Zigbee Bridge: logo, layout, colours, type,
  cards, charts, dialogs and toasts.
