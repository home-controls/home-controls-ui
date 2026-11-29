/* Home Controls for pages without Preact (ESP32 firmware pages, single-file add-on panels).
   A classic script: <script src="kit/plain/hc.js"></script> defines window.HC.
   Load kit/tokens.css and kit/base.css first; use base.css's classes (.card, .btn, .pill, ...) in
   your HTML and this file for what needs code: the theme, icons, confirm dialogs, toasts, and the
   kit's words for time. It mirrors theme.ts, dialog.tsx, toast.tsx and format.ts. */
(() => {
    var script = document.currentScript;
    var base = script && script.src ? script.src.replace(/[^/]*$/, "") : "kit/plain/";

    // ------------------------------------------------------------------ theme (as theme.ts)

    var MAP = [
        ["--bg", "--primary-background-color"],
        ["--surface", "--card-background-color"],
        ["--text", "--primary-text-color"],
        ["--muted", "--secondary-text-color"],
        ["--accent", "--primary-color"],
        ["--border", "--divider-color"],
        ["--on", "--state-light-active-color"],
        ["--ok", "--success-color"],
        ["--warn", "--warning-color"],
        ["--bad", "--error-color"],
        ["--info", "--info-color"],
    ];
    var root = document.documentElement;
    var storageKey = "";
    var choice = "auto";
    var listeners = [];

    function hostRoot() {
        try {
            return window.parent !== window ? window.parent.document.documentElement : null;
        } catch (e) {
            return null;
        } // not same-origin: not inside Home Assistant
    }

    function luminance(color) {
        var probe = document.createElement("span");
        probe.style.color = color;
        document.body.appendChild(probe);
        var m = getComputedStyle(probe).color.match(/[\d.]+/g);
        probe.remove();
        if (!m) return null;
        return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
    }

    /** Take Home Assistant's theme when the page is inside HA. True if it is. */
    function followHomeAssistant() {
        var host = hostRoot();
        if (!host) return false;
        var last = "";
        function apply() {
            var cs = getComputedStyle(host);
            var values = MAP.map((p) => cs.getPropertyValue(p[1]).trim());
            var key = values.join("|");
            if (key === last) return;
            last = key;
            MAP.forEach((p, i) => {
                values[i] ? root.style.setProperty(p[0], values[i]) : root.style.removeProperty(p[0]);
            });
            var lum = values[0] ? luminance(values[0]) : null;
            root.dataset.theme = lum !== null && lum > 0.5 ? "light" : "dark";
        }
        apply();
        setInterval(apply, 4000);
        window.addEventListener("focus", apply);
        root.dataset.embedded = "ha";
        return true;
    }

    function setTheme(t) {
        choice = t === "light" || t === "dark" ? t : "auto";
        if (choice === "auto") delete root.dataset.theme;
        else root.dataset.theme = choice;
        try {
            choice === "auto" ? localStorage.removeItem(storageKey) : localStorage.setItem(storageKey, choice);
        } catch (e) {
            /* fine */
        }
        listeners.forEach((f) => {
            f(choice);
        });
        paintThemeButtons();
    }

    function nextTheme() {
        setTheme(choice === "auto" ? "dark" : choice === "dark" ? "light" : "auto");
    }

    /** Buttons with data-hc-theme cycle Auto / Dark / Light and show the matching icon. */
    function paintThemeButtons() {
        var buttons = document.querySelectorAll("[data-hc-theme]");
        for (let i = 0; i < buttons.length; i++) {
            const b = buttons[i];
            b.title = "Theme: " + (choice === "auto" ? "follows the system" : choice) + " (click to change)";
            b.setAttribute("aria-label", "Theme");
            b.replaceChildren(icon(choice === "light" ? "sun" : choice === "dark" ? "moon" : "contrast", 18));
        }
    }

    /** Start theming: follow HA when embedded, else the remembered choice. Call once, early.
      `key` is the page's localStorage key (read it in an inline <head> script too, so there is no flash). */
    function initTheme(key) {
        storageKey = key;
        var embedded = followHomeAssistant();
        if (embedded) {
            const buttons = document.querySelectorAll("[data-hc-theme]");
            for (let i = 0; i < buttons.length; i++) buttons[i].hidden = true; // HA's theme rules
        } else {
            let saved = null;
            try {
                saved = localStorage.getItem(key);
            } catch (e) {
                /* private window: auto */
            }
            setTheme(saved);
            document.addEventListener("click", (e) => {
                if (e.target.closest && e.target.closest("[data-hc-theme]")) nextTheme();
            });
        }
        return {embedded: embedded};
    }

    // ------------------------------------------------------------------ icons (sprite from icons.tsx)

    var SVG = "http://www.w3.org/2000/svg";
    /** An icon from the kit's set, as an <svg> element. */
    function icon(name, size, title) {
        size = size || 20;
        var s = document.createElementNS(SVG, "svg");
        s.setAttribute("class", "icon");
        s.setAttribute("width", size);
        s.setAttribute("height", size);
        if (title) {
            s.setAttribute("role", "img");
            const t = document.createElementNS(SVG, "title");
            t.textContent = title;
            s.appendChild(t);
        } else s.setAttribute("aria-hidden", "true");
        var u = document.createElementNS(SVG, "use");
        u.setAttribute("href", HC.iconsUrl + "#" + name);
        s.appendChild(u);
        return s;
    }

    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    // ------------------------------------------------------------------ confirm (as dialog.tsx)

    /** An in-page confirm dialog, never the browser's own. Resolves true when confirmed.
      opts: { title, body, danger, confirmText (must be typed), confirmLabel, cancelLabel } */
    function confirmIt(opts) {
        opts = opts || {};
        return new Promise((done) => {
            var back = el("div", "palette-back dialog-back");
            var box = el("div", "dialog");
            box.setAttribute("role", "dialog");
            box.setAttribute("aria-modal", "true");
            var h = el("h2");
            if (opts.danger) h.appendChild(icon("alert"));
            h.appendChild(document.createTextNode(opts.title || "Are you sure?"));
            box.appendChild(h);
            if (opts.body) box.appendChild(el("div", "dialog-body", opts.body));
            var input = null;
            if (opts.confirmText) {
                const f = el("label", "dialog-field");
                const lead = el("span");
                lead.append("Type ", el("code", null, opts.confirmText), " to confirm");
                input = el("input");
                input.autocomplete = "off";
                f.append(lead, input);
                box.appendChild(f);
            }
            var btns = el("div", "dialog-btns");
            var cancel = el("button", "btn", opts.cancelLabel || "Cancel");
            var ok = el("button", "btn " + (opts.danger ? "danger" : "primary"), opts.confirmLabel || "OK");
            cancel.type = ok.type = "button";
            btns.append(cancel, ok);
            box.appendChild(btns);
            back.appendChild(box);
            function sync() {
                ok.disabled = !!input && input.value !== opts.confirmText;
            }
            function close(v) {
                document.removeEventListener("keydown", key);
                back.remove();
                done(v);
            }
            function key(e) {
                if (e.key === "Escape") close(false);
                if (e.key === "Enter" && !ok.disabled) close(true);
            }
            if (input) input.addEventListener("input", sync);
            sync();
            cancel.onclick = () => {
                close(false);
            };
            ok.onclick = () => {
                close(true);
            };
            back.addEventListener("pointerdown", (e) => {
                if (e.target === back) close(false);
            });
            document.addEventListener("keydown", key);
            document.body.appendChild(back);
            (input || ok).focus();
        });
    }

    // ------------------------------------------------------------------ toasts (as toast.tsx)

    var stack = null;
    /** A short message, bottom right. kind: "info" | "ok" | "warn" | "error". */
    function toast(message, kind, ms) {
        kind = kind || "info";
        if (!stack || !stack.isConnected) {
            stack = el("div", "toasts");
            stack.setAttribute("role", "status");
            document.body.appendChild(stack);
        }
        var t = el("div", "toast" + (kind === "info" ? "" : " " + kind));
        t.appendChild(icon(kind === "ok" ? "check" : kind === "info" ? "info" : "alert", 18));
        t.appendChild(el("span", null, message));
        stack.appendChild(t);
        setTimeout(
            () => {
                t.remove();
            },
            ms || (kind === "error" ? 8000 : 4000),
        );
        return t;
    }

    // ------------------------------------------------------------------ words (as format.ts)

    /** "2 h 10 min", "5 min", "40 s"; "—" for no value. */
    function duration(s) {
        if (s === null || s === undefined || isNaN(s)) return "—";
        s = Math.max(0, Math.round(s));
        var d = Math.floor(s / 86400),
            h = Math.floor((s % 86400) / 3600),
            m = Math.floor((s % 3600) / 60);
        if (d) return d + " d" + (h ? " " + h + " h" : "");
        if (h) return h + " h" + (m ? " " + m + " min" : "");
        if (m) return m + " min";
        return s + " s";
    }

    /** "just now", "5 min ago", "2 h 10 min ago" for a time in seconds since 1970; "—" for none. */
    function ago(t) {
        if (!t) return "—";
        var s = Date.now() / 1000 - t;
        return s < 45 ? "just now" : duration(s) + " ago";
    }

    var HC = {
        initTheme: initTheme,
        followHomeAssistant: followHomeAssistant,
        setTheme: setTheme,
        nextTheme: nextTheme,
        get theme() {
            return choice;
        },
        onTheme: (f) => {
            listeners.push(f);
        },
        icon: icon,
        iconsUrl: base + "icons.svg",
        confirmIt: confirmIt,
        toast: toast,
        duration: duration,
        ago: ago,
    };
    window.HC = HC;
})();
