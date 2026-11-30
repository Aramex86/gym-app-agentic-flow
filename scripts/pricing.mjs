// scripts/pricing.mjs — rail #1 cost ESTIMATE for non-Anthropic models.
// WHY: the `claude` CLI prices every hop by its own Anthropic table. For
// Ollama Cloud models (glm/deepseek/kimi) that table is the wrong tariff, so
// its total_cost_usd is an over/under-estimate, never an invoice. Tokens are
// real; this module turns them into a transparent local estimate from
// pricing.json (USD per 1M tokens, source in the file).
// Anthropic claude-* models return null: the CLI knows their price, trust it.
// Zero deps, no network; a missing/broken pricing.json = honest null.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// SECTION: table load -------------------------------------------------------
let cached = null;
let cachedPath = '';

/** Load {model: {input, cached_input, output}} from <root>/pricing.json. */
export function loadPricing(root = process.cwd()) {
  const p = join(root, 'pricing.json');
  if (cached && cachedPath === p) return cached;
  let table = null;
  if (existsSync(p)) {
    try {
      const raw = JSON.parse(readFileSync(p, 'utf8'));
      if (raw && raw.models && typeof raw.models === 'object') table = raw.models;
    } catch { table = null; }
  }
  cached = table;
  cachedPath = p;
  return table;
}

/** Normalize an Ollama model id: `glm-5.3-flash:cloud` -> `glm-5.3-flash`. */
export function normalizeModel(model) {
  return String(model || '').trim().toLowerCase()
    .replace(/^ollama\//, '')
    .replace(/:cloud$/, '');
}

/** True when the CLI itself is the authoritative price source. */
export function isAnthropic(model) {
  return /^claude[-.]?/i.test(String(model || '').trim());
}

// SECTION: estimate ---------------------------------------------------------
/**
 * Estimate USD for one hop from real token counts.
 * Returns { usd, model, rate } or null (Anthropic / unknown model / no table).
 * Rounding: 6 decimals — enough for a single hop, no fake precision.
 */
export function estimateCost(model, usage = {}, root = process.cwd()) {
  if (isAnthropic(model)) return null;
  const table = loadPricing(root);
  if (!table) return null;
  const key = normalizeModel(model);
  const rate = table[key] || table[String(model || '').trim()];
  if (!rate) return null;
  const inTok = Number(usage.input_tokens) || 0;
  const cache = Number(usage.cache_read) || 0;
  const outTok = Number(usage.output_tokens) || 0;
  const usd = (inTok * Number(rate.input || 0) +
    cache * Number(rate.cached_input || 0) +
    outTok * Number(rate.output || 0)) / 1e6;
  return { usd: Math.round(usd * 1e6) / 1e6, model: key, rate };
}
