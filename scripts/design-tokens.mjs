// scripts/design-tokens.mjs — real design-token export from a screen dir.
// LAYER: engine (factory kit's own tooling, no product code).
// Reads IMMEDIATE files of one screen dir (`*.css` -> `DESIGN.md` fenced
// blocks -> `tokens.json`), keeps the FIRST value for a duplicate token
// name, and writes `docs/design-decomposition/<screen>-tokens.css` as one
// `:root` block. Zero npm deps, zero network (ADR-0005); the parse is
// regex/JSON only, so exporting tokens costs zero model tokens.
// Junk tolerance: an unreadable/invalid source is SKIPPED, never thrown —
// the screen image stays the source of truth and must not kill the circle.
// No vendor grammar: adapters are by FILE TYPE only.
// Usage: node scripts/design-tokens.mjs <screen-dir>

import {
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
  mkdirSync,
  existsSync,
} from "node:fs";
import { join, basename, dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// SECTION: declaration scanning ---------------------------------------------

/**
 * Top-level tokens.json keys that start a token path; anything else is junk.
 * @type {RegExp}
 */
export const TOKEN_GROUPS =
  /^(color|colors|space|spacing|size|sizes|radius|radii|typography|font|fonts)$/i;

/**
 * kebab-case a identifier-ish string ("fontSize" -> "font-size").
 * WHY token paths are kebab'd: the exported file is CSS, and CSS custom
 * properties are written `--kebab-name`.
 * @param {string} s
 * @returns {string}
 */
export const kebab = (s) =>
  String(s)
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

/**
 * Extract CSS custom-property declarations from text.
 * Block comments are stripped first; names keep the `--` prefix and
 * are NOT re-kebabed (CSS is verbatim). Empty values are skipped.
 * @param {string} text css content
 * @returns {Array<{name: string, value: string}>}
 */
export function extractCssVars(text) {
  const clean = String(text).replace(/\/\*[\s\S]*?\*\//g, " ");
  const out = [];
  for (const m of clean.matchAll(
    /--([A-Za-z0-9_-]+)\s*:\s*([^;{}]+?)\s*;/g,
  )) {
    const value = m[2].trim();
    if (!value) continue;
    out.push({ name: "--" + m[1], value });
  }
  return out;
}

/**
 * Extract the bodies of fenced ``` blocks. Prose OUTSIDE fences is never
 * scanned, so a sentence like `--not-a-token: nope;` in DESIGN.md prose
 * must not leak into the token set.
 * @param {string} text markdown content
 * @returns {string[]} fence bodies
 */
export function extractMdFences(text) {
  const bodies = [];
  for (const m of String(text).matchAll(/```[^\n]*\n([\s\S]*?)```/g))
    bodies.push(m[1]);
  return bodies;
}

// SECTION: tokens.json flattening --------------------------------------------

/**
 * Flatten a tokens.json-style object to `--kebab-path: value` rows.
 * Only TOKEN_GROUPS top-level keys start a path (other keys are junk).
 * Rules: `$`-prefixed keys are skipped except `$value`; arrays, booleans
 * and null are skipped; numbers become String(n). An object with a
 * `value` / `$value` key is a WRAPPER: the wrapper is not a name segment —
 * a scalar is emitted at the current path, an object recurses with the
 * SAME path (supports composite typography objects).
 * @param {object} obj parsed tokens.json
 * @returns {Array<{name: string, value: string}>}
 */
export function flattenJsonTokens(obj) {
  const out = [];
  const name = (segs) => "--" + segs.map(kebab).filter(Boolean).join("-");
  const walk = (node, segs) => {
    if (node === null || node === undefined || typeof node === "boolean")
      return;
    if (Array.isArray(node)) return;
    if (typeof node === "number") {
      out.push({ name: name(segs), value: String(node) });
      return;
    }
    if (typeof node === "string") {
      out.push({ name: name(segs), value: node });
      return;
    }
    if (typeof node !== "object") return;
    // WHY: `value`/$value is a wrapper, not a name segment (plan A8)
    const wrapper = node.value !== undefined ? node.value : node.$value;
    if (wrapper !== undefined) {
      walk(wrapper, segs);
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith("$")) continue;
      walk(child, segs.concat(key));
    }
  };
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return out;
  for (const [key, child] of Object.entries(obj)) {
    if (!TOKEN_GROUPS.test(key)) continue;
    walk(child, [key]);
  }
  return out;
}

/**
 * Collect tokens of ONE directory. Immediate files only, stable source
 * order: `*.css` sorted by filename, then `DESIGN.md` (fences only), then
 * `tokens.json`. Duplicate names keep the FIRST value. Any read/parse
 * failure is skipped (junk must not kill the circle).
 * @param {string} dir absolute or cwd-relative directory
 * @returns {Array<{name: string, value: string}>}
 */
function collectFromDir(dir) {
  const out = [];
  const seen = new Set();
  const add = (rows) => {
    for (const t of rows)
      if (t.name && !seen.has(t.name)) {
        seen.add(t.name);
        out.push({ name: t.name, value: t.value });
      }
  };
  if (!existsSync(dir)) return out;
  const files = readdirSync(dir).filter((f) => {
    try { return statSync(join(dir, f)).isFile(); } catch { return false; }
  });
  const css = files.filter((f) => /\.css$/i.test(f)).sort();
  const md = files.find((f) => /^design\.md$/i.test(f));
  const json = files.find((f) => /^tokens\.json$/i.test(f));
  for (const f of css) {
    try { add(extractCssVars(readFileSync(join(dir, f), "utf8"))); } catch {}
  }
  if (md) {
    try {
      for (const body of extractMdFences(readFileSync(join(dir, md), "utf8")))
        add(extractCssVars(body));
    } catch {}
  }
  if (json) {
    try { add(flattenJsonTokens(JSON.parse(readFileSync(join(dir, json), "utf8")))); } catch {}
  }
  return out;
}

// Project-level token files are a SHORT allowlist, never every root .css:
// a project's app stylesheet is not a design-token source. Screen tokens
// always win (local override) — the fallback only fills the gaps.
export const PROJECT_TOKEN_FILES = Object.freeze([
  "tokens.css", "design-tokens.css", "DESIGN.md", "tokens.json",
]);

/**
 * Collect screen tokens, then project-level fallback tokens.
 * First value wins: a screen token overrides the project token with the
 * same name. No token source anywhere -> [] (caller writes no file).
 * @param {string} screenDir screen directory
 * @param {{fallbackDir?: string}} [opts]
 * @returns {Array<{name: string, value: string}>}
 */
export function collectTokens(screenDir, { fallbackDir } = {}) {
  const out = collectFromDir(screenDir);
  const seen = new Set(out.map((t) => t.name));
  if (!fallbackDir || !existsSync(fallbackDir)) return out;
  for (const f of PROJECT_TOKEN_FILES) {
    const p = join(fallbackDir, f);
    if (!existsSync(p)) continue;
    let rows = [];
    try {
      if (/\.css$/i.test(f)) rows = extractCssVars(readFileSync(p, "utf8"));
      else if (/^design\.md$/i.test(f)) {
        for (const body of extractMdFences(readFileSync(p, "utf8")))
          rows = rows.concat(extractCssVars(body));
      } else if (/^tokens\.json$/i.test(f)) {
        rows = flattenJsonTokens(JSON.parse(readFileSync(p, "utf8")));
      }
    } catch { rows = []; }
    for (const t of rows) if (t.name && !seen.has(t.name)) {
      seen.add(t.name);
      out.push({ name: t.name, value: t.value });
    }
  }
  return out;
}

// SECTION: render + write -----------------------------------------------------

/**
 * Render tokens as ONE `:root` block. Empty input renders "" (no file is
 * written downstream). Values stay verbatim — no color normalization.
 * @param {Array<{name: string, value: string}>} tokens
 * @returns {string}
 */
export function renderTokenCss(tokens) {
  if (!tokens || !tokens.length) return "";
  return (
    ":root {\n" +
    tokens.map((t) => `  ${t.name}: ${t.value};`).join("\n") +
    "\n}\n"
  );
}

/**
 * Export tokens for ONE screen dir into
 * `<outDir>/<screen>-tokens.css` (relative to `cwd`).
 * Returns { file: null, count: 0 } when there is no token — no file is
 * written and an existing tokens file is left untouched (never delete a
 * possible human artifact).
 * @param {string} screenDir screen directory
 * @param {{cwd?: string, outDir?: string, fallbackDir?: string}} [opts]
 * @returns {{file: string|null, count: number}}
 */
export function exportDesignTokens(
  screenDir,
  { cwd = process.cwd(), outDir = "docs/design-decomposition", fallbackDir } = {},
) {
  const tokens = collectTokens(screenDir, { fallbackDir });
  if (!tokens.length) return { file: null, count: 0 };
  const screen = basename(resolve(screenDir));
  const rel = join(outDir, screen + "-tokens.css");
  const abs = join(cwd, rel);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, renderTokenCss(tokens));
  return { file: rel.replace(/\\/g, "/"), count: tokens.length };
}

// SECTION: CLI -----------------------------------------------------------------
// `node scripts/design-tokens.mjs <screen-dir>` — guarded so importing the
// module never triggers side effects.
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const dir = process.argv[2];
  if (!dir || !existsSync(dir)) {
    console.error("usage: node scripts/design-tokens.mjs <screen-dir>");
    process.exit(3);
  }
  const r = exportDesignTokens(dir);
  console.log(
    r.count > 0
      ? `design tokens: ${r.count} -> ${r.file}`
      : "design tokens: none (no file)",
  );
}
