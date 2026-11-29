// Builds the kit's tokens from tokens/tokens.json, the one source of truth (the same file the
// Home Controls design system shows):
//   src/tokens.css  the CSS custom properties every app and page loads first
//   src/tokens.ts   the same values for code (charts, canvas, the bridge's firmware pages)
// node tools/build-tokens.mjs          write both; fail if tokens.json drifted (below)
// node tools/build-tokens.mjs --check  write nothing; fail if either is out of date, or tokens.json drifted
//
// Inside Home Assistant, theme.ts swaps the BASE colours for HA's own theme at run time, so every
// colour derived from them stays a color-mix() of the base variables here, never a fixed value.
// tokens.json still carries the fixed light/dark result of each mix, so the design system can show
// it; the build fails when those drift from what the mix gives.
import {existsSync, readFileSync, writeFileSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const t = JSON.parse(readFileSync(join(root, "tokens", "tokens.json"), "utf8"));
const check = process.argv.includes("--check");

/** Colours that come from Home Assistant's theme inside HA (theme.ts MAP); light/dark values here. */
const BASE = ["bg", "surface", "text", "muted", "accent", "border", "on", "ok", "warn", "bad", "info"];
/** Colours mixed from the base ones: name -> [colour, percent, onto] ("transparent" = a tint). */
const DERIVED = {
    "surface-2": ["text", 5, "surface"],
    "surface-3": ["text", 10, "surface"],
    off: ["text", 22, "surface"],
    grid: ["text", 9, "surface"],
    "accent-soft": ["accent", 16, "transparent"],
    "ok-soft": ["ok", 15, "transparent"],
    "warn-soft": ["warn", 15, "transparent"],
    "bad-soft": ["bad", 15, "transparent"],
    "info-soft": ["info", 15, "transparent"],
};
/** Old names the apps already use, kept as aliases. */
const ALIAS = {shadow: "shadow-card", radius: "radius-lg"};

const themes = t.color.themes.map((x) => x.id); // ["light", "dark"]: the first is the default
const val = (tok, th) => (typeof tok.value === "string" ? tok.value : (tok.value[th] ?? tok.value[themes[0]]));
const colors = Object.fromEntries(t.color.tokens.map((c) => [c.name, c]));
const shadows = Object.fromEntries((t.shadow?.tokens ?? []).map((c) => [c.name, c]));
for (const n of [...BASE, ...Object.keys(DERIVED)]) if (!colors[n]) throw new Error(`tokens.json: no colour "${n}"`);

// ---------------------------------------------------------------- drift check of the mixed values

const rgb = (s) => {
    let m = /^#([0-9a-f]{6})$/i.exec(s);
    if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
    m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i.exec(s);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    throw new Error(`cannot read colour ${s}`);
};
const drift = [];
for (const [name, [c, pct, onto]] of Object.entries(DERIVED)) {
    for (const th of themes) {
        const a = rgb(val(colors[c], th));
        const got = rgb(val(colors[name], th));
        const want =
            onto === "transparent"
                ? [a[0], a[1], a[2], pct / 100]
                : [0, 1, 2].map((i) => Math.round((a[i] * pct + rgb(val(colors[onto], th))[i] * (100 - pct)) / 100)).concat(1);
        if (want.some((v, i) => Math.abs(v - got[i]) > (i === 3 ? 0.01 : 1))) drift.push(`${name} (${th}): ${val(colors[name], th)}`);
    }
}

// ---------------------------------------------------------------- tokens.css

const decl = (n, v) => `  --${n}: ${v};`;
const block = (sel, lines) => (lines.length ? `${sel} {\n${lines.join("\n")}\n}\n` : "");
const indent = (s) => s.replace(/^(?=.)/gm, "  ");
const notDerived = (n) => !(n in DERIVED);
const perTheme = (th) => {
    const out = [];
    for (const c of t.color.tokens) {
        if (!notDerived(c.name)) continue;
        const v = val(c, th);
        if (th === themes[0] || v !== val(c, themes[0])) out.push(decl(c.name, v));
    }
    for (const s of Object.values(shadows)) {
        const v = val(s, th);
        if (th === themes[0] || v !== val(s, themes[0])) out.push(decl(s.name, v));
    }
    for (const [old, now] of Object.entries(ALIAS)) {
        const s = shadows[now];
        if (s && (th === themes[0] || val(s, th) !== val(s, themes[0]))) out.push(decl(old, val(s, th)));
    }
    out.push(`  color-scheme: ${th === "dark" ? "dark" : "light"};`);
    return out;
};

const fixed = [];
for (const [name, [c, pct, onto]] of Object.entries(DERIVED)) {
    fixed.push(decl(name, `color-mix(in srgb, var(--${c}) ${pct}%, ${onto === "transparent" ? "transparent" : `var(--${onto})`})`));
}
const esc = (n) => n.replace(/\./g, "\\.");
for (const fam of ["spacing", "radius", "size"]) for (const k of t[fam]?.tokens ?? []) fixed.push(decl(esc(k.name), k.value));
fixed.push(decl("radius", "var(--radius-lg)"));
fixed.push(decl("font", t.type.families.sans));
fixed.push(decl("mono", t.type.families.mono));

const dark = themes.find((x) => x === "dark");
let css = `/* Home Controls: colour, type and size tokens. GENERATED by tools/build-tokens.mjs from
   tokens/tokens.json; edit that file, then run npm run build. Defaults are Home Assistant's default
   theme; inside HA the page takes HA's own theme for the base colours instead (theme.ts). */\n\n`;
css += block(":root", perTheme(themes[0]));
if (dark) {
    css += `\n@media (prefers-color-scheme: dark) {\n${indent(block(':root:not([data-theme="light"])', perTheme(dark)))}}\n\n`;
    css += block(':root[data-theme="dark"]', perTheme(dark));
}
css += `\n/* mixed from the base colours, so they follow Home Assistant's theme too */\n` + block(":root", fixed);
css += `\n/* type styles: one class each, for pages without the kit's components */\n`;
for (const g of t.type.groups) {
    for (const s of g.styles) {
        const fam = s.family ?? g.family;
        const lines = [
            `  font-family: var(--${fam === "sans" ? "font" : fam});`,
            `  font-size: ${s.fontSize};`,
            `  line-height: ${s.lineHeight};`,
            `  font-weight: ${s.fontWeight};`,
        ];
        if (s.letterSpacing) lines.push(`  letter-spacing: ${s.letterSpacing};`);
        if (s.name === "overline") lines.push("  text-transform: uppercase;", "  color: var(--muted);");
        if (s.name === "stat-value" || s.name === "tick") lines.push("  font-variant-numeric: tabular-nums;");
        css += block(`.t-${s.name}`, lines);
    }
}

// ---------------------------------------------------------------- tokens.ts

const tsObj = (fam) => Object.fromEntries((t[fam]?.tokens ?? []).map((k) => [k.name, k.value]));
const ts = `// GENERATED by tools/build-tokens.mjs from tokens/tokens.json. Do not edit.
// In a page, read live values with cssVar(): inside Home Assistant the base colours follow HA's theme.

/** Fixed light/dark values, for places with no CSS (canvas defaults, firmware pages, tests). */
export const colors = ${JSON.stringify(Object.fromEntries(t.color.tokens.map((c) => [c.name, Object.fromEntries(themes.map((th) => [th, val(c, th)]))])), null, 2)} as const;

export const spacing = ${JSON.stringify(tsObj("spacing"), null, 2)} as const;
export const radius = ${JSON.stringify(tsObj("radius"), null, 2)} as const;
export const size = ${JSON.stringify(tsObj("size"), null, 2)} as const;
export const fonts = ${JSON.stringify(t.type.families, null, 2)} as const;

export type ColorToken = keyof typeof colors;

/** The live value of a token in this page (follows the theme and Home Assistant). */
export function cssVar(name: ColorToken | string, el: Element = document.documentElement): string {
  return getComputedStyle(el).getPropertyValue(\`--\${name}\`).trim();
}
`;

// ---------------------------------------------------------------- write / check

const outputs = {"src/tokens.css": css, "src/tokens.ts": ts};
if (check) {
    const stale = Object.entries(outputs)
        .filter(([p, s]) => !existsSync(join(root, p)) || readFileSync(join(root, p), "utf8").replace(/\r\n/g, "\n") !== s)
        .map(([p]) => p);
    if (drift.length) console.error(`tokens.json: mixed colours drifted from their mix:\n  ${drift.join("\n  ")}`);
    if (stale.length) console.error(`out of date: ${stale.join(", ")} (run npm run build)`);
    if (drift.length || stale.length) process.exit(1);
    console.log("tokens: up to date");
} else {
    for (const [p, s] of Object.entries(outputs)) writeFileSync(join(root, p), s);
    console.log(`tokens: wrote ${Object.keys(outputs).join(", ")}`);
    // CI runs the build, not --check, so a drift fails the build too (after writing, so the files show the mix)
    if (drift.length) {
        console.error(`tokens.json: mixed colours drifted from their mix:\n  ${drift.join("\n  ")}`);
        process.exit(1);
    }
}
