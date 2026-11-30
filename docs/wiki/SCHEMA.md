# Wiki Schema — Agentic Factory

## Domain
The factory kit itself: its processes, roles, laws, decisions, failures and fixes.
This wiki is for the human (Veaceslav) to find a fact in seconds and add one in a minute.

## Conventions
- File names: lowercase, hyphens, no spaces (`closed-class-failure.md`).
- Every page starts with YAML frontmatter (title, created, updated, type, tags, sources).
- Use wikilinks (`[[page-name]]`) to link pages; every page has ≥2 outbound links.
- Bump `updated` when editing; add every new page to `index.md`; append every action to `log.md`.
- Keep a page readable in 30 seconds; split past ~200 lines.
- Facts need a source: a repo path, an ADR, or a trace event. No invented numbers.

## Frontmatter
```yaml
---
title: Page Title
created: YYYY-MM-DD
updated: YYYY-MM-DD
type: entity | concept | comparison | query | summary
tags: [from taxonomy]
sources: [paths or ADR ids]
confidence: high | medium | low   # optional
---
```

## Tag taxonomy
- **process**: flow, hop, gate, verdict, resume, cleanup, eval
- **roles**: researcher, planner, developer, tester, committer, doctor, adlc
- **architecture**: rail, sandbox, trace, passport, tool-wall, ui, c4
- **laws**: adr, budget, honesty, zero-dep, secrets, closed-class
- **history**: bug, fix, review, decision, lesson
- **meta**: howto, faq, glossary

## Page thresholds
Create a page when a concept is central to one source or appears in 2+ sources.
No pages for passing mentions. Archive superseded pages to `_archive/`.

## Quick add (human)
1. Create `concepts/<slug>.md` (or `entities/`) with frontmatter + links.
2. Add one line under the right section in `index.md`.
3. Append `## [YYYY-MM-DD] create | <title>` to `log.md`.
That is all — no build step, no database. VS Code / Obsidian both work.
