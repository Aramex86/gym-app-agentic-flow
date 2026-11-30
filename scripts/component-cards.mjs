// scripts/component-cards.mjs — stable per-component contracts (2.5c).
// LAYER: engine (factory kit's own tooling, no product code). Derived from
// the component maps (`docs/design-decomposition/*.md`, `## Components`):
// the maps are the source of truth, the cards distil ONE stable contract
// per component so a later task cites
// `docs/design-decomposition/components/<kebab-name>.md` instead of the
// whole screen map. Cards are derived artifacts: created ONCE
// (create-if-missing), then human/developer-owned — a re-run never
// overwrites or deletes an existing card (byte-identical law). Zero npm
// deps, zero network (ADR-0005); the design phase imports the writer, so
// there is no CLI and no new flag (ADR-0002/0008: no new rail, model,
// hop). Tolerance law: a malformed map line is SKIPPED, never thrown —
// a broken map must not stop the circle; filesystem WRITE errors
// propagate honestly.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
// WHY: the filename law reuses the exact kebab helper of design-tokens.mjs
// (plan 2.5c: no duplication of the exported `kebab`).
import { kebab } from "./design-tokens.mjs";

// SECTION: map parsing ------------------------------------------------------

/**
 * Strip ONE fully-wrapping backtick pair (`` `x` `` -> x). A value that
 * merely starts with a backtick (`` `var(--x)` page gap ``) is kept
 * verbatim: only a wrapping pair whose interior holds no other backtick
 * is markup, anything else is prose the map wrote on purpose.
 * @param {string} s raw field value
 * @returns {string} stripped (or untouched) trimmed value
 */
function stripWrap(s) {
  const t = s.trim();
  if (t.length >= 2 && t.startsWith("`") && t.endsWith("`") && !t.slice(1, -1).includes("`"))
    return t.slice(1, -1).trim();
  return t;
}

/**
 * Parse ONE screen map's `## Components` section (tolerant parser).
 * Finds the `/^##\s+Components\s*$/i` heading, stops at the next `## `
 * heading or EOF. Entry law: `- <name> — [<status>] — <responsibility>`
 * (em dash, en dash or spaced hyphen as separators; names may be wrapped
 * in backticks). An indented `states|data|layer|tokens:` line belongs to
 * the entry above it; unknown indented lines (`note:` etc.) and orphan
 * fields are ignored. Malformed entries are skipped, never thrown.
 * @param {string} text map file content
 * @param {string} mapPath repo/worktree-relative path of the map
 * @returns {{screen: string, map: string, components: Array<{
 *   name: string, statuses: string[], responsibility: string,
 *   states: string[], data: string[], layer: string, tokens: string[] }}>}
 *   `screen` = map filename stem, `map` = forward-slash map path
 */
export function parseComponentMap(text, mapPath) {
  const map = String(mapPath).replace(/\\/g, "/");
  const screen = (map.split("/").pop() || "").replace(/\.md$/i, "").trim();
  const lines = String(text).replace(/\r\n/g, "\n").split("\n");
  const components = [];
  let start = lines.findIndex((l) => /^##\s+Components\s*$/i.test(l));
  // No `## Components` section -> zero components (not an error).
  if (start < 0) return { screen, map, components };
  let cur = null;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^##\s+/.test(line)) break;
    const entry = line.match(
      /^-\s+(.+?)\s+(?:—|–|-)\s+\[([^\]]+)\]\s+(?:—|–|-)\s+(.*)$/,
    );
    if (entry) {
      const name = stripWrap(entry[1]);
      cur = {
        name,
        statuses: [stripWrap(entry[2])].filter(Boolean),
        responsibility: entry[3].trim(),
        states: [],
        data: [],
        layer: "",
        tokens: [],
      };
      if (cur.name) components.push(cur);
      // Empty/invalid name -> the entry (and its fields) is skipped.
      else cur = null;
      continue;
    }
    const field = line.match(/^\s+-\s+(states|data|layer|tokens)\s*:\s*(.*)$/i);
    // WHY: an indented value line belongs to the CURRENT entry only —
    // orphan fields (no entry above) and unknown keys are ignored.
    if (!field || !cur) continue;
    const raw = stripWrap(field[2]);
    const key = field[1].toLowerCase();
    if (key === "states") {
      for (const s of raw.split(/[\/,]/)) if (s.trim()) cur.states.push(s.trim());
    } else if (key === "tokens") {
      for (const s of raw.split(",")) if (stripWrap(s)) cur.tokens.push(stripWrap(s));
    } else if (key === "data") {
      if (raw) cur.data.push(raw);
    } else if (key === "layer") {
      if (raw && !cur.layer) cur.layer = raw;
    }
    // Duplicate field lines append (merge dedupes, stable first-seen order).
  }
  return { screen, map, components };
}

// SECTION: merge across screens ----------------------------------------------

/**
 * Merge parsed maps by EXACT cleaned component name (case-sensitive),
 * first-seen order wins. `screens`/`maps` list every screen that names the
 * component (consumer list, map order); `statuses`/`tokens`/`states`/`data`
 * are stable first-seen unions; `responsibility`/`layer` keep the first
 * non-empty value.
 * @param {Array<{screen: string, map: string, components: Array}>} maps
 * @returns {Array<{name: string, statuses: string[], screens: string[],
 *   maps: string[], states: string[], data: string[], tokens: string[],
 *   layer: string, responsibility: string}>} merged cards
 */
export function mergeComponentCards(maps) {
  const byName = new Map();
  for (const m of maps || []) {
    for (const c of m.components) {
      if (!c.name) continue;
      let card = byName.get(c.name);
      if (!card) {
        card = {
          name: c.name,
          statuses: [],
          screens: [],
          maps: [],
          states: [],
          data: [],
          tokens: [],
          layer: "",
          responsibility: "",
        };
        byName.set(c.name, card);
      }
      const union = (arr, vals) => {
        for (const v of vals || []) if (v && !arr.includes(v)) arr.push(v);
      };
      union(card.statuses, c.statuses);
      union(card.states, c.states);
      union(card.tokens, c.tokens);
      union(card.data, c.data); // prose: whole lines, never comma-split
      card.screens.push(m.screen); // every consumer screen, in map order
      card.maps.push(m.map);
      if (!card.layer && c.layer) card.layer = c.layer;
      if (!card.responsibility && c.responsibility)
        card.responsibility = c.responsibility;
    }
  }
  return [...byName.values()];
}

// SECTION: render -------------------------------------------------------------

/**
 * One card's exact markdown (scalar/array frontmatter via JSON.stringify,
 * key order fixed). Empty States/Data/Tokens render the honest
 * `- none reported in the map` bullet; `updated` is the UTC date.
 * @param {{name: string, statuses: string[], screens: string[], maps:
 *   string[], states: string[], data: string[], tokens: string[], layer:
 *   string, responsibility: string}} card merged card
 * @param {{now?: Date}} [opts]
 * @returns {string} exact card markdown (trailing newline)
 */
export function renderComponentCard(card, { now = new Date() } = {}) {
  const yq = (s) => JSON.stringify(s == null ? "" : s);
  const bullets = (items) =>
    items && items.length ? items.map((x) => "- " + x).join("\n") : "- none reported in the map";
  const consumers = (card.screens || [])
    .map((s, i) => "- " + s + " — " + (card.maps[i] || `docs/design-decomposition/${s}.md`))
    .join("\n") || "- none reported in the map";
  return [
    "---",
    `title: ${yq(card.name)}`,
    `component: ${yq(card.name)}`,
    `status: ${JSON.stringify(card.statuses || [])}`,
    `screens: ${JSON.stringify(card.screens || [])}`,
    `layer: ${yq(card.layer || "not specified in the map")}`,
    `tokens: ${JSON.stringify(card.tokens || [])}`,
    `updated: "${now.toISOString().slice(0, 10)}"`,
    "---",
    "",
    `# ${card.name}`,
    "",
    `Responsibility: ${card.responsibility || "not specified in the map"}`,
    "",
    "## States",
    bullets(card.states),
    "",
    "## Data",
    bullets(card.data),
    "",
    "## Consumers",
    consumers,
    "",
    "## Contract",
    "Props, events and slots: not specified in the map — fill on first contract change.",
    "",
    "## Change law",
    "- Logic-only change: keep this contract; edit the component and its tests.",
    "- Contract change (props / events / slots / data): update this card and every consumer map listed above.",
  ].join("\n") + "\n";
}

// SECTION: write (create-if-missing) -------------------------------------------

/**
 * Two passes (read+parse ALL maps first, merge, then write) so a shared
 * component carries EVERY consumer. Per-file read errors are skipped —
 * the map is the source of truth and a broken map must not stop the
 * circle; filesystem write errors propagate honestly. An existing card is
 * never read/overwritten/deleted: create-if-missing, byte-identical law.
 * @param {string[]} mapPaths worktree-relative map paths, in screen order
 * @param {{cwd?: string, outDir?: string, now?: Date}} [opts]
 * @returns {{created: string[], existing: string[], total: number}} card
 *   paths with forward slashes; `total = created.length + existing.length`
 */
export function writeComponentCards(mapPaths, opts = {}) {
  const cwd = opts.cwd || process.cwd();
  const outDir = opts.outDir || "docs/design-decomposition/components";
  const now = opts.now instanceof Date ? opts.now : new Date();
  const parsed = [];
  for (const p of mapPaths || []) {
    try {
      parsed.push(parseComponentMap(readFileSync(join(cwd, p), "utf8"), p));
    } catch {} // skip: a broken/missing map must not stop the circle
  }
  const created = [];
  const existing = [];
  for (const card of mergeComponentCards(parsed)) {
    const kebabName = kebab(card.name);
    // A name whose kebab is empty is malformed — never write "".
    if (!kebabName) continue;
    const rel = join(outDir, kebabName + ".md").replace(/\\/g, "/");
    const abs = join(cwd, outDir, kebabName + ".md");
    if (existsSync(abs)) {
      existing.push(rel);
      continue;
    }
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, renderComponentCard(card, { now }));
    created.push(rel);
  }
  return { created, existing, total: created.length + existing.length };
}
