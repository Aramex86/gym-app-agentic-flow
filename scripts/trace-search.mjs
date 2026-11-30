// scripts/trace-search.mjs — natural-language search over trace JSONL.
// Zero deps, zero models, zero embeddings: a deterministic phrase parser maps
// a human query to explicit filters (outcome kind, gate, role, status, time,
// free text), then scans `.pipeline/runs/*/trace.jsonl`. The parsed filters
// are printed first, so the answer is auditable: no hidden "smart" matching.
// Usage:
//   node scripts/trace-search.mjs "denied plan gate last 7 days"
//   node scripts/trace-search.mjs "reviewer failed" --json
// Env: PIPELINE_TRACE_BASE (defaults to cwd) — same base law as trace.mjs.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// SECTION: vocabulary -------------------------------------------------------
export const OUTCOME_KINDS = Object.freeze(['gate_denied', 'pr_merged', 'reverted', 'adopted']);
export const ROLES = Object.freeze(['design-reviewer', 'planner', 'developer', 'tester', 'reviewer', 'committer']);
export const GATES = Object.freeze(['plan', 'diff', 'commit']);

// Stopwords are query glue, never free-text needles. Keeping them out stops
// "runs that were denied" from requiring the literal word "runs".
const STOP = new Set(('a an the and or of to in on for with from that this these those ' +
  'run runs circle circles where when which who what show me find list all any ' +
  'was were is are be been being had has have did does do done that there their ' +
  'last days day today yesterday recent recently').split(' '));

// SECTION: query parser -----------------------------------------------------
/** Parse a natural-language query into explicit, auditable filters. */
export function parseQuery(raw, now = Date.now()) {
  const q = String(raw || '').toLowerCase().trim();
  const f = { kinds: [], roles: [], gates: [], results: [], verdicts: [], since: null, text: [] };
  if (!q) return f;

  // Time window: today / yesterday / last N days / N days.
  const day = 24 * 60 * 60 * 1000;
  const dm = q.match(/\b(?:last\s+)?(\d{1,3})\s+days?\b/);
  if (dm) f.since = now - Number(dm[1]) * day;
  else if (/\byesterday\b/.test(q)) f.since = now - 2 * day;
  else if (/\btoday\b/.test(q)) f.since = new Date(now).setHours(0, 0, 0, 0);

  // Outcome vocabulary (the agent-lake result layer).
  const add = (arr, v) => { if (!arr.includes(v)) arr.push(v); };
  if (/\b(denied|deny|denial|rejected|said no|gate n)\b/.test(q)) add(f.kinds, 'gate_denied');
  if (/\b(merged|merge)\b/.test(q)) add(f.kinds, 'pr_merged');
  if (/\b(reverted|revert|rollback|rolled back)\b/.test(q)) add(f.kinds, 'reverted');
  if (/\b(adopted|reused|reuse)\b/.test(q)) add(f.kinds, 'adopted');

  for (const r of ROLES) if (new RegExp(`\\b${r.replace('-', '\\-')}\\b`).test(q)) add(f.roles, r);
  for (const g of GATES) if (new RegExp(`\\b${g}\\b`).test(q)) add(f.gates, g);

  if (/\b(failed|failure|error|errors|red|broken|nonzero|non-zero)\b/.test(q)) add(f.results, 'failed');
  if (/\b(pass|passed|green|ok)\b/.test(q)) add(f.verdicts, 'PASS');

  // Free text: leftover meaningful tokens, deduped, all must appear (AND).
  // Vocabulary words already became filters — they must not also become
  // needles (else "reviewer failed" would require the literal word "failed").
  const VOCAB = new Set(['gate', 'gates', 'denied', 'deny', 'denial', 'rejected',
    'merged', 'merge', 'reverted', 'revert', 'rollback', 'adopted', 'reused', 'reuse',
    'failed', 'failure', 'error', 'errors', 'red', 'broken', 'nonzero', 'non-zero',
    'pass', 'passed', 'green', 'ok']);
  const leftovers = q.replace(/[^a-z0-9_\- ]+/g, ' ').split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP.has(w) && !VOCAB.has(w) &&
      !ROLES.includes(w) && !GATES.includes(w) && !/^\d+$/.test(w));
  for (const w of leftovers) add(f.text, w);
  return f;
}

/** Human-readable filter line (also used by --json for auditability). */
export function describeFilters(f) {
  const bits = [];
  if (f.kinds.length) bits.push('outcome=' + f.kinds.join('|'));
  if (f.gates.length) bits.push('gate=' + f.gates.join('|'));
  if (f.roles.length) bits.push('role=' + f.roles.join('|'));
  if (f.results.length) bits.push('result=' + f.results.join('|'));
  if (f.verdicts.length) bits.push('verdict=' + f.verdicts.join('|'));
  if (f.since) bits.push('since=' + new Date(f.since).toISOString());
  if (f.text.length) bits.push('text=' + f.text.join('+'));
  return bits.length ? bits.join(' ') : '(no filters: every event matches)';
}

// SECTION: event matching ---------------------------------------------------
function eventTs(ev, rid) {
  const t = Date.parse(ev.ts || '');
  if (!Number.isNaN(t)) return t;
  // Fallback: run ids start with YYYY-MM-DDTHH-MM-SS.
  const m = String(rid).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})/);
  return m ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z`) : 0;
}
const isFailed = (ev) => (ev.event === 'hop_end' && Number(ev.exit) !== 0) ||
  ev.event === 'hop_failed' || ev.event === 'hop_api_error' ||
  ev.event === 'verdict_verifier_broken';

/** True when the event satisfies EVERY non-empty filter category. */
export function eventMatches(ev, f, rid = '') {
  if (f.since && eventTs(ev, rid) < f.since) return false;

  if (f.kinds.length) {
    if (ev.event !== 'outcome' || !f.kinds.includes(ev.kind)) return false;
  }
  if (f.roles.length && !f.roles.includes(ev.role)) return false;
  if (f.gates.length) {
    const gateHit = f.gates.includes(ev.gate) ||
      (ev.event === 'outcome' && ev.kind === 'gate_denied' && f.gates.includes(ev.detail));
    if (!gateHit) return false;
  }
  if (f.results.includes('failed') && !isFailed(ev)) return false;
  if (f.verdicts.length) {
    const v = ev.result || ev.verdict;
    if (!f.verdicts.includes(v)) return false;
  }
  if (f.text.length) {
    const hay = JSON.stringify(ev).toLowerCase();
    if (!f.text.every((w) => hay.includes(w))) return false;
  }
  return true;
}

// SECTION: search -----------------------------------------------------------
function baseDir(opts = {}) {
  return opts.base || process.env.PIPELINE_TRACE_BASE || process.cwd();
}
function readEvents(file) {
  const out = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { const o = JSON.parse(line); if (o && typeof o === 'object') out.push(o); } catch { /* tolerant */ }
  }
  return out;
}

/** Scan every run under the trace base; returns matching runs + events. */
export function searchTraces(raw, opts = {}) {
  const now = opts.now || Date.now();
  const f = parseQuery(raw, now);
  const dir = join(baseDir(opts), '.pipeline', 'runs');
  const ids = existsSync(dir) ? readdirSync(dir).filter((d) => existsSync(join(dir, d, 'trace.jsonl'))).sort() : [];
  const matches = [];
  let scanned = 0;
  for (const rid of ids) {
    const events = readEvents(join(dir, rid, 'trace.jsonl'));
    scanned += events.length;
    const hit = events.filter((ev) => eventMatches(ev, f, rid));
    if (!hit.length) continue;
    const sep = rid.indexOf('__');
    matches.push({ run: rid, name: sep >= 0 ? rid.slice(sep + 2) : rid, events: hit });
  }
  return { query: String(raw || ''), filters: f, described: describeFilters(f), scanned, matches };
}

/** One-line event summary for the human output. */
export function eventLine(ev) {
  const bits = [ev.event];
  if (ev.role) bits.push(ev.role);
  if (ev.kind) bits.push(ev.kind);
  if (ev.gate) bits.push('gate=' + ev.gate);
  if (ev.detail) bits.push('detail=' + ev.detail);
  if (ev.result) bits.push('result=' + ev.result);
  if (ev.verdict) bits.push('verdict=' + ev.verdict);
  if (ev.exit != null) bits.push('exit=' + ev.exit);
  return bits.join(' ');
}

// SECTION: CLI --------------------------------------------------------------
const argv1 = String(process.argv[1] || '').replace(/\\/g, '/');
const isMain = argv1.endsWith('trace-search.mjs');
if (isMain) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const query = args.filter((a) => a !== '--json').join(' ').trim();
  if (!query) {
    console.error('usage: node scripts/trace-search.mjs "query" [--json]');
    process.exit(3);
  }
  const res = searchTraces(query);
  if (json) {
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.log(`query: ${res.query}`);
    console.log(`filters: ${res.described}`);
    const total = res.matches.reduce((n, m) => n + m.events.length, 0);
    console.log(`${res.matches.length} run(s), ${total} match(es), scanned ${res.scanned} event(s)`);
    for (const m of res.matches) {
      console.log(`- ${m.run}`);
      for (const ev of m.events) console.log(`    ${eventLine(ev)}`);
    }
    if (!res.matches.length) console.log('  no matches — widen the query or check the trace base');
  }
}
