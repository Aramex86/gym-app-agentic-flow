// scripts/design-phase.mjs — the design phase INSIDE the circle (2.5b).
// LAYER: engine (factory kit's own tooling, no product code).
// When a task carries `tasks/<stem>/design/<screen>/`, the flow, via this
// module: resolves the screens (sorted, deterministic), copies the design
// tree into the sandbox (the tree is gitignored — a fresh worktree would
// otherwise lose the images), exports real design tokens (zero-token
// parse), and runs ONE design-review hop per screen BEFORE the planner.
// An existing component map is reused at zero cost (no hop, no tokens).
// After the per-screen loop it writes ONE component card per component
// (2.5c, `scripts/component-cards.mjs`, create-if-missing) and traces
// `component_cards` — no new hop, model or CLI flag.
// Returns the map paths in screen order; flow turns them into ONE
// `DESIGN_MAPS:` context line for the planner. Multi-screen = N maps ->
// ONE planner call; never a merged hop (one screen per hop law).
// Zero npm deps, zero network (ADR-0005). The `deps` seam mirrors
// ST-22/ST-49: self-tests prove the loop with a fake spawn, no model call.

import {
  existsSync,
  readdirSync,
  statSync,
  cpSync,
  mkdirSync,
} from "node:fs";
import { join, resolve, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import * as traceMod from "./trace.mjs";
import { exportDesignTokens } from "./design-tokens.mjs";
import { writeComponentCards } from "./component-cards.mjs";

/** Screen image extensions (immediate files only) — matches screen-skeleton.mjs. */
export const IMAGE_RE = /\.(png|jpe?g|webp)$/i;

// SECTION: screen resolver -----------------------------------------------------

/**
 * Design root of a task: `tasks/<stem>/design` (`<task-path>.md` stripped).
 * @param {string} taskPath repo-relative task file path
 * @returns {string} design root path (as given, `design` appended)
 */
export function designRootFor(taskPath) {
  return join(String(taskPath).replace(/\.md$/i, ""), "design");
}

/**
 * Resolve screens of a task. `name` = screen directory basename (NOT the
 * full path), `dir` = its path (absolute when `taskPath` is absolute).
 * Returns [] when there is no design root (no design phase, zero noise)
 * and for a design root with zero subdirectories. A design root that is
 * not a directory, or a screen dir with no immediate image, is an honest
 * error that stops the circle BEFORE any paid hop.
 * @param {string} taskPath task file path
 * @returns {Array<{name: string, dir: string}>} sorted by name
 */
export function findScreens(taskPath) {
  const root = designRootFor(taskPath);
  if (!existsSync(root)) return [];
  if (!statSync(root).isDirectory())
    throw new Error(`design root is not a directory: ${root}`);
  // WHY: sorting makes N-screen order deterministic across filesystems;
  // the image-less error names the dir so the circle stops honestly —
  // never a silent skip.
  const dirs = readdirSync(root)
    .filter((e) => statSync(join(root, e)).isDirectory())
    .sort();
  const screens = [];
  for (const name of dirs) {
    const dir = join(root, name);
    const hasImage = readdirSync(dir).some(
      (f) => statSync(join(dir, f)).isFile() && IMAGE_RE.test(f),
    );
    if (!hasImage)
      throw new Error(
        `design screen has no image: ${dir} (need one of .png .jpg .jpeg .webp)`,
      );
    screens.push({ name, dir });
  }
  return screens;
}

/**
 * Build the planner context line from map paths.
 * Slash-normalized (Windows-proof), comma-separated, no spaces.
 * @param {string[]} maps map paths (worktree-relative)
 * @returns {string} `DESIGN_MAPS: a,b` or "" when there are no maps
 */
export function designMapsLine(maps) {
  if (!maps || !maps.length) return "";
  return (
    "DESIGN_MAPS: " + maps.map((m) => String(m).replace(/\\/g, "/")).join(",")
  );
}

// SECTION: sandbox copy ---------------------------------------------------------

/**
 * Copy the design tree of a task into the sandbox worktree.
 * WHY this copy is mandatory: `.gitignore` ignores `tasks/*`, so a fresh
 * worktree only gets the task `.md`; the design tree (images usually
 * untracked) would be lost without an explicit copy.
 * A no-op (false) when the design root is absent or when source and
 * destination already coincide (`--no-wt`).
 * @param {string} taskPath task file path
 * @param {string} wt sandbox worktree (or checkout with --no-wt)
 * @param {string} [sourceRoot] where the design tree lives (default cwd)
 * @returns {boolean} true when a copy happened
 */
export function copyDesignTree(taskPath, wt, sourceRoot = process.cwd()) {
  const src = resolve(sourceRoot, designRootFor(taskPath));
  if (!existsSync(src)) return false;
  const dst = resolve(wt, designRootFor(taskPath));
  if (dst === src) return false;
  mkdirSync(dirname(dst), { recursive: true });
  cpSync(src, dst, { recursive: true, force: true });
  return true;
}

// SECTION: phase orchestration ----------------------------------------------------

/**
 * Run the design phase for one task inside the circle:
 * copy tree -> resolve screens -> per screen: reuse | tokens + ONE
 * design-review hop. Trace events land in the circle's own run
 * (`design_reuse` / `design_tokens` / `design_start` / `design_end`).
 * The design-review hop inherits `PIPELINE_RUN_ID` so its hop events stay
 * in the same run; no new agent, model or CLI flag (ADR-0002/0008).
 * No Y/N gate, no merge, no commit — the design phase never writes git.
 * @param {string} taskPath task file path (repo-relative)
 * @param {string} wt sandbox worktree the phase runs in
 * @param {string} rid run id of the circle
 * @param {object} [deps] test seam: { trace, spawn, exportTokens, writeCards, exists, sourceRoot }
 * @returns {string[]} map paths (worktree-relative), screen order
 * @throws {Error} honest stop when a design review fails or a map is missing
 */
export function runDesignPhase(taskPath, wt, rid, deps = {}) {
  const trace = deps.trace || traceMod;
  const spawn = deps.spawn || spawnSync;
  const exportTokens = deps.exportTokens || exportDesignTokens;
  const writeCards = deps.writeCards || writeComponentCards;
  const exists = deps.exists || existsSync;
  const sourceRoot = deps.sourceRoot || process.cwd();

  copyDesignTree(taskPath, wt, sourceRoot);
  // absolute screen dirs -> spawn with cwd: wt cannot double-resolve
  const screens = findScreens(resolve(wt, taskPath));
  const maps = [];
  for (const screen of screens) {
    // Contract path: forward slashes even on Windows (DESIGN_MAPS + trace).
    const mapRel = `docs/design-decomposition/${screen.name}.md`;
    const mapAbs = join(wt, mapRel);
    if (exists(mapAbs)) {
      // reuse branch: an existing map costs zero tokens and zero hops —
      // the natural path when a circle re-runs on a preserved sandbox.
      trace.ev(rid, { event: "design_reuse", screen: screen.name, map: mapRel });
      maps.push(mapRel);
      continue;
    }
    // Project-level tokens are the fallback: the screen dir wins on a
    // duplicate name, the project root fills the rest (image-only screens
    // legitimately have no token source at all).
    const tok = exportTokens(screen.dir, { cwd: wt, fallbackDir: wt });
    if (tok.count > 0)
      trace.ev(rid, {
        event: "design_tokens",
        screen: screen.name,
        count: tok.count,
        file: tok.file,
      });
    trace.ev(rid, { event: "design_start", screen: screen.name, map: mapRel });
    const r = spawn(
      process.execPath,
      ["scripts/design-review.mjs", screen.dir],
      {
        cwd: wt,
        stdio: "inherit",
        env: {
          ...process.env,
          PIPELINE_RUN_ID: rid,
          PIPELINE_TRACE_BASE:
            process.env.PIPELINE_TRACE_BASE || process.cwd(),
        },
      },
    );
    const ok = r && r.status === 0 && exists(mapAbs);
    trace.ev(rid, {
      event: "design_end",
      screen: screen.name,
      map: mapRel,
      result: ok ? "PASS" : "FAIL",
    });
    if (!ok)
      throw new Error(
        `design review failed for screen "${screen.name}" (exit ${r?.status ?? "spawn"}, map ${ok ? "ok" : "missing"}) - honest stop`,
      );
    console.log(`design: ${screen.name} -> ${mapRel}`);
    if (tok.count > 0) console.log(`design tokens: ${tok.count} -> ${tok.file}`);
    maps.push(mapRel);
  }
  // SECTION: component cards (2.5c) — derived, never designed.
  // WHY: the maps are the source of truth; cards distil one stable contract
  // per component so a later task cites the card, not the whole screen map.
  if (maps.length) {
    const cards = writeCards(maps, { cwd: wt });
    trace.ev(rid, {
      event: "component_cards",
      created: cards.created.length,
      existing: cards.existing.length,
      total: cards.total,
    });
    if (cards.total)
      console.log(
        `component cards: ${cards.created.length} created, ${cards.existing.length} existing`,
      );
  }
  return maps;
}
