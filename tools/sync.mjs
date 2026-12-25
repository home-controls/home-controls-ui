// Copies the kit into an app, the only way apps take it:
//   node <home-controls-ui>/tools/sync.mjs <app>/web/src/kit          Preact apps: everything in src/ but plain/
//   node <home-controls-ui>/tools/sync.mjs <app>/data/kit --plain     pages without Preact (ESP32 data/, one-file
//                                                                     panels): tokens.css, base.css, fonts-ha.css,
//                                                                     plain/hc.js, plain/icons.svg and the
//                                                                     logo marks and glyphs (not the lockups)
// Writes KIT.json (kit, profile, version and a SHA-256 per file) and check.mjs next to the copy. The app's build
// runs check.mjs, which fails when a copied file was edited by hand: change the kit, then sync.
import {createHash} from "node:crypto";
import {copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from "node:fs";
import {dirname, join, relative, resolve, sep} from "node:path";
import {fileURLToPath} from "node:url";

const KIT = "home-controls-ui";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");
const args = process.argv.slice(2);
const plain = args.includes("--plain");
const dest = args.find((a) => !a.startsWith("--"));
if (!dest) {
    console.error("usage: node tools/sync.mjs <app>/web/src/kit [--plain]");
    process.exit(2);
}
const out = resolve(dest);
const version = readFileSync(join(root, "VERSION"), "utf8").trim();
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const rel = (p) => relative(src, p).split(sep).join("/");
// text files hash with LF line ends, so a CRLF checkout on Windows still matches
const hash = (p) => {
    let b = readFileSync(p);
    if (!/\.(png|woff2?)$/.test(p)) b = Buffer.from(b.toString("utf8").replace(/\r\n/g, "\n"));
    return createHash("sha256").update(b).digest("hex");
};

const PLAIN = ["tokens.css", "base.css", "fonts-ha.css", "plain/hc.js", "plain/icons.svg"];
const all = walk(src).map(rel).sort();
const pick = plain ? all.filter((f) => PLAIN.includes(f) || /^assets\/logos\/[\w-]+-(mark|glyph)\.svg$/.test(f)) : all.filter((f) => !f.startsWith("plain/"));
for (const f of PLAIN) if (plain && !all.includes(f)) throw new Error(`src/${f} is missing (run npm run build)`);

// files the previous sync put there that this one does not (kit changes, or zigbee-ui's old copy)
const manifest = join(out, "KIT.json");
if (existsSync(manifest)) {
    for (const f of Object.keys(JSON.parse(readFileSync(manifest, "utf8")).files)) {
        if (!pick.includes(f)) rmSync(join(out, f), {force: true});
    }
}
const files = {};
for (const f of pick) {
    mkdirSync(dirname(join(out, f)), {recursive: true});
    copyFileSync(join(src, f), join(out, f));
    files[f] = hash(join(src, f));
}
writeFileSync(manifest, JSON.stringify({kit: KIT, profile: plain ? "plain" : "app", version, files}, null, 2) + "\n");
copyFileSync(join(root, "tools", "check.mjs"), join(out, "check.mjs"));
console.log(`${KIT} ${version} (${plain ? "plain" : "app"}): ${pick.length} files -> ${out}`);
