// npm test: a synced copy of the kit passes its own check.mjs, and a hand edit to the copy fails it.
import {execFileSync} from "node:child_process";
import {appendFileSync, mkdtempSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = mkdtempSync(join(tmpdir(), "kit-sync-"));
const app = join(dir, "src", "kit");
const node = (...args) => execFileSync(process.execPath, args, {stdio: "inherit"});
try {
    node(join(root, "tools", "sync.mjs"), app);
    node(join(app, "check.mjs"));
    appendFileSync(join(app, "base.css"), "/* edited by hand */\n");
    let caught = false;
    try {
        execFileSync(process.execPath, [join(app, "check.mjs")], {stdio: "pipe"});
    } catch {
        caught = true;
    }
    if (!caught) {
        console.error("check.mjs missed a hand edit to the synced copy");
        process.exitCode = 1;
    } else {
        console.log("a synced copy passes its check, and a hand edit fails it");
    }
} finally {
    rmSync(dir, {recursive: true, force: true});
}
