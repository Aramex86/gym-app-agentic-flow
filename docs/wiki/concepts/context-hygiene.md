---
title: Context hygiene
created: 2026-11-27
updated: 2026-11-27
type: concept
tags: [sandbox, howto, adr]
sources: [scripts/context-hygiene.mjs, factory-roadmap.md]
---

# Context hygiene

Honest scope: the engine only gates text **it** feeds into a prompt (`ctx` and `-i` file), never CLI-internal tool results.

- `offloadContent(text, {maxTokens: 20000})` → head + `OFFLOAD` marker + tail + path; full body written to `<run>/artifacts/context-<role>-<label>.txt`
- `windowUsage({input_tokens, cache_read})` → `used`, `pct`, `warn` at ≥90% of `PIPELINE_CONTEXT_WINDOW` (default 200k)
- `chars/4` is the documented token proxy

**Real case:** a researcher hop used 30,194 input + 163,840 cache = ~194k of a 200k window — a warning would have fired.

See [[hop]], [[tool-journal]], [[eval]].
