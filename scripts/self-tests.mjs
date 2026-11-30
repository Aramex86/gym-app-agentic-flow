#!/usr/bin/env node
// self-tests.mjs - the engine examines itself. Phase-4 item #1 (board law).
// NO model calls, NO network, NO git needed: every exhibit tests the REAL
// engine source (behavioral where the code is extractable, source-law
// assertions where the code is wired into a spawn tree only a live circle
// can reach). Runs anywhere node runs, in seconds.
//
// Usage: node scripts/self-tests.mjs [ST-1] [...]
// Exit:  0 all green · 1 any red · PENDING exhibits never count as red.
import { readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = dirname(dirname(fileURLToPath(import.meta.url)));
const AUTODIAG = await import(new URL(`file://${join(KIT, 'scripts', 'auto-diag.mjs').replace(/\\/g, '/')}`));
const src = (p) => {
  const s = readFileSync(join(KIT, p), 'utf8').replace(/\r\n/g, '\n'); // CRLF-immune: win git autocrlf must not red the exhibits
  if (!s) throw new Error(`empty source: ${p}`);
  return s;
};
/** slice source BETWEEN two unique-ish markers, including both ends */
const snap = (text, from, to) => {
  const a = text.indexOf(from);
  if (a < 0) throw new Error(`anchor not found: ${from.slice(0, 40)}`);
  const b = text.indexOf(to, a + from.length);
  if (b < 0) throw new Error(`end anchor not found: ${to.slice(0, 40)}`);
  return text.slice(a, b + to.length);
};
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };

// WHY: sandbox hygiene (not a law change) — a leaked PIPELINE_TRACE_BASE from
// the surrounding shell shadows the cwd-based fixtures (ST-20's tui --once
// frame) and doctor's real-run probe; on a clean machine this delete is a
// no-op, since every exhibit that needs a base sets its own.
delete process.env.PIPELINE_TRACE_BASE;

const results = [];
async function exhibit(id, title, fn, opts = {}) {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ id, title, ok: true, ms: Date.now() - t0, pending: false });
  } catch (e) {
    const msg = e?.message || String(e);
    const skip = msg.startsWith('SKIP');
    const pending = !!opts.pending;
    results.push({ id, title, ok: false, ms: Date.now() - t0, pending, skip, err: msg + (e.stack ? '\n  ' + String(e.stack).split('\n').slice(1, 5).join('\n  ') : '') });
  }
}

// ------------------------------------------------------------------
// ST-1 VERDICT WINDOW - flow.mjs verdict(): whole-file, top-down,
// own-line only (<=48 chars), first hit wins; 5-line head word-search
// fallback; default FAIL (honest stop). Regression root: 17.11 escape bug.
// ------------------------------------------------------------------
await exhibit('ST-1', 'verdict window (flow own-line law)', () => {
  const s = src('scripts/flow.mjs');
  const fn = snap(s, 'const verdict = (file, cwd) => {', 'return (head.match(/\\b(PASS|FAIL)\\b/i)?.[1] || "FAIL").toUpperCase();\n};');
  const verdict = new Function('readFileSync', `${fn}; return verdict;`)(
    (_f, _e) => CONTENT,
  );
  let CONTENT;
  const call = (lines) => { CONTENT = lines.join('\n'); return verdict('docs/plans/x-report.md'); };

  // a) top-down: first own-line hit wins (FAIL before PASS)
  assert(call(['FAIL - nope', 'PASS - all green']) === 'FAIL', 'a: top-down first-hit lost');
  // b) narrative sentence (>48) containing FAIL is NOT a verdict
  assert(call(['l'.repeat(80) + ' FAIL', 'PASS - all gates green']) === 'PASS', 'b: long line leaked into verdict');
  // c) fallback: word-search only in the first 5 lines
  assert(call(['Verdict: PASS', '', '', '', '', 'PASS - line6']) === 'PASS', 'c: fallback missed head word');
  // d) fallback does NOT scan beyond head: own-line absent (PASS too deep
  //    inside a >48 narrative) -> honest FAIL
  assert(call(['', '', '', '', '', 'x'.repeat(60) + ' PASS deep']) === 'FAIL', 'd: fallback scanned past head');
  // e) unreadable/empty report = FAIL (honest stop law)
  assert(call([]) === 'FAIL', 'e: empty report not FAIL');
  // f) short own-line tail allowed: "PASS - all gates green"
  assert(call(['PASS - all gates green']) === 'PASS', 'f: short tail rejected');
  // g) narrative FAIL within the head, no own-line verdict anywhere -> FAIL
  assert(call(['ok', 'x'.repeat(60) + ' FAIL', 'nothing here']) === 'FAIL', 'g: narrative FAIL ignored by fallback');
  // h) \b boundary: "PASSED 3 gates" is NOT an own-line verdict (word-boundary law:
  //    the 17.11 escape bug made \b eat itself -> "PASSED..." would flip the verdict)
  assert(call(['PASSED 3 gates', 'FAIL - real bug']) === 'FAIL', 'h: PASSED-prefix line hijacked verdict');
});

// ------------------------------------------------------------------
// ST-2 DOOR STDOUT CONTRACT - notion-door ends stdout with exactly
// `door resolved: <path>`; flow.mjs parses that pipe: strip prefix,
// keep only lines starting tasks/, LAST one wins (pop).
// ------------------------------------------------------------------
await exhibit('ST-2', 'door stdout contract (pipe both sides)', () => {
  const door = src('scripts/notion-door.mjs');
  // exactly one console.log writer of the contract line (docstring mentions excluded)
  assert((door.match(/console\.log\(`door resolved:/g) || []).length === 1, 'door: contract writer not unique');
  // ...and it is the LAST console.log of main (after any status moves)
  const lastLog = door.lastIndexOf('console.log');
  assert(door.slice(lastLog).startsWith("console.log(`door resolved:"), 'door: resolved line not last stdout');
  assert(door.indexOf('console.log(`door resolved:') > door.indexOf('door: dry'), 'door: contract before dry branch?');

  // flow side: parse logic exercised as extracted code, both call sites
  const flow = src('scripts/flow.mjs');
  const parse = (block) => new Function('r', `let task=''; ${block}; return task;`);
  const fakeR = (lines) => ({ stdout: { toString: () => lines.join('\n') } });
  const expect = (block, lines, want) => {
    const got = parse(block)(fakeR(lines));
    assert((got ?? '') === want, `parse produced ${JSON.stringify(got)} want ${JSON.stringify(want)}`);
  };
  const b1 = snap(flow, 'const out = r.stdout', 'task = out.pop();');
  const b2start = flow.indexOf('const outn = r.stdout');
  const b2 = flow.slice(b2start, flow.indexOf('task = outn.pop();', b2start) + 'task = outn.pop();'.length);
  assert(b2.includes('outn.pop()'), 'next-mode block missing (flow --next parse not found)');
  for (const [tag, block] of [['id-mode', b1], ['next-mode', b2]]) {
    expect(block, ['door: card = "X" (To Do)', 'door resolved: tasks/a.md'], 'tasks/a.md');
    // junk noise must not become the task; only tasks/ lines pass
    expect(block, ['door resolved: tasks/a.md', 'door: noise tasks/wrong', 'door resolved: tasks/b.md'], 'tasks/b.md');
    // empty parse -> empty task -> usage stop (honest)
    expect(block, ['door: card = "X"'], '');
  }
  // stale-residue guard: pop() semantics = LAST resolved, not first
  assert(b2.length > 0, 'next-mode block missing');
});

// ------------------------------------------------------------------
// ST-3 .mcp.json -> SANDBOX - MCP config is untracked: flow copies it
// into a fresh worktree (never silent-loss), WITHOUT overwriting an
// existing one, and only when the source exists.
// ------------------------------------------------------------------
await exhibit('ST-3', '.mcp.json copied into sandbox (no overwrite)', () => {
  const flow = src('scripts/flow.mjs');
  const block = snap(flow, '// MCP: .mcp.json is untracked', 'console.log("mcp config copied into sandbox");');
  assert(block.includes('existsSync(mcpSrc)'), 'guard: must check source exists');
  assert(block.includes("if (!existsSync(dstM))") , 'no-overwrite law missing (existing sandbox config must win)');
  assert(block.includes('copyFileSync(mcpSrc, dstM)'), 'copy action missing');
  assert(block.includes('console.log("mcp config copied into sandbox")'), 'no copy evidence line');
});

// ------------------------------------------------------------------
// ST-4 TOOL WALL - git mutations denied for EVERY role on BOTH rails;
// tester keeps its Write right (report) while the wall stands.
// ------------------------------------------------------------------
await exhibit('ST-4', 'tool wall (git mutations denied) + tester Write right', () => {
  const run = src('scripts/run-agent.mjs');
  for (const verb of ['commit', 'push', 'merge', 'checkout', 'reset', 'rebase'])
    assert(run.includes(`Bash(git ${verb}:*)`) || run.includes(`'shell(git ${verb}:*)'`),
      `claude DENY lacks git ${verb}`);
  for (const verb of ['commit', 'push', 'merge'])
    assert(run.includes(`'shell(git ${verb}:*)'`), `rail #2 DENY lacks git ${verb}`);
  // tester right: contract frontmatter grants Write (report writing)
  const tester = src('agents/tester.md');
  const toolsLine = tester.split('\n').find((l) => l.startsWith('tools:'));
  assert(!!toolsLine && /\bWrite\b/.test(toolsLine), 'tester.md frontmatter lost the Write right');
  // committer is mechanical: the TOOL runs git, never the hop (flow side)
  const flow = src('scripts/flow.mjs');
  const csFlat = snap(flow, 'async function committerStep', 'FINISH (human)').replace(/\s/g, '');
  assert(csFlat.includes('spawnSync("git"'), 'TOOL must hold the git spawn');
  assert(csFlat.includes('"commit","-m",msg'), 'TOOL commit lost');
  assert(csFlat.includes('hop(["committer","-i",report]'), 'committer hop missing (proposal only)');
});

// ------------------------------------------------------------------
// ST-5 ARTIFACT CONTRACT - run-agent derives the expected artifact per
// role (planner -plan / tester -report with -plan stripped / committer
// -commit) and the machine gate exits 2 when it is missing after a hop.
// ------------------------------------------------------------------
await exhibit('ST-5', 'artifact contract + machine gate (missing = exit 2)', () => {
  const run = src('scripts/run-agent.mjs');
  assert(run.includes("role === 'planner' && baseName ? `docs/plans/${baseName}-plan.md`"), 'planner autoOut lost');
  assert(run.includes("role === 'tester'  && baseName ? `docs/plans/${baseName}-report.md`"), 'tester autoOut lost');
  assert(run.includes(".replace(/-plan$/, '')"), '-plan strip lost (tester would get -plan-report)');
  assert(run.includes('exit(2, `machine gate: expected artifact missing: ${out}`)'), 'machine gate no longer exits 2');
  // mkdir law: artifact dir pre-created before the hop spawns
  assert(run.includes('mkdirSync(path.dirname(path.join(process.cwd(), out)'), 'mkdir law lost');
});

// ------------------------------------------------------------------
// ST-6 RAILS - model resolution (ADR-0008): frontmatter is the rail-#1
// FACT and MUST lose to the copilot table on rail #2 (first combat
// incident 17.11: unknown glm id on rail #2).
// ------------------------------------------------------------------
await exhibit('ST-6', 'rail routing: frontmatter loses to copilot table', () => {
  const run = src('scripts/run-agent.mjs');
  const sel = snap(run, 'const model = process.env.RUN_MODEL', 'rail: ${cliEarly})`);');
  assert(sel.includes("cliEarly === 'copilot' ? null : contractModel(role)"), 'frontmatter must NOT resolve on rail #2 (ADR-0008 rail-2 rule)');
  assert(sel.includes('table[role]'), 'rail table lost');
  // both rails reachable: PIPELINE_CLI switch exists (default = claude, ADR-0002)
  assert(run.includes('if (!process.env.PIPELINE_CLI) process.env.PIPELINE_CLI = \'claude\''), 'claude-default rail switch lost (ADR-0002)');
});

// ------------------------------------------------------------------
// ST-7 DOCS/PLANS COPY-TO-MAIN LAW - artifact copy back to main after
// merge. QUEUED (board 4.6): the law is not implemented yet. The
// exhibit is honest PENDING: it turns green the day flow.mjs learns
// copy-to-main (TDD style - red now, green when built).
// ------------------------------------------------------------------
await exhibit('ST-7', 'copy-to-main law: artifacts survive worktree removal', () => {
  const flow = src('scripts/flow.mjs');
  assert(flow.includes('copy-to-main'), 'law not implemented in flow.mjs');
  const block = snap(flow, 'COPY-TO-MAIN LAW', 'copied to the main checkout');
  assert(block.includes('String(cwd) !== process.cwd()'), 'copy must fire only out of the sandbox');
  assert(block.includes('copyFileSync'), 'the TOOL must do the copy (agents never move artifacts)');
  assert(block.includes('readdirSync(plansSrc)'), 'full docs/plans copy, not cherry-pick');
});

// ------------------------------------------------------------------
// ST-8 IDENTITY LAW - repo-local user.name/email set BEFORE committer
// (enterprise rails hijack authorship, 17.11: amend --reset-author
// caught the hijack). Documented in README-INSTALL, NOT enforced by
// the engine yet -> honest PENDING; green the day flow.mjs asserts
// git config user identity before the committer Y.
// ------------------------------------------------------------------
await exhibit('ST-8', 'identity law: committer pinned to repo identity', () => {
  const flow = src('scripts/flow.mjs');
  const block = snap(flow, 'IDENTITY LAW', 'git commit failed');
  assert(block.includes('user.name') && block.includes('user.email'), 'identity lookup lost');
  assert(block.includes('-c') && block.includes('user.name=${identName}'), 'commit must PIN identity via -c (hijack-proof)');
  assert(block.includes('IDENTITY LAW: set repo git config'), 'honest missing-identity stop lost');
  // the commit itself is spawned by the TOOL, never by an agent hop
  const flat = block.replace(/\s/g, '');
  assert(flat.includes('spawnSync("git"'), 'TOOL must hold the identity-pinned commit');
  assert(flat.includes('"-c",`user.name=${identName}`') && flat.includes('"-c",`user.email=${identMail}`'), '-c pinning lost');
});

// ------------------------------------------------------------------
// BEHAVIORAL SANDBOX HELPERS - real run-agent, fake CLI binary.
// Works where PATH-stub executables work (Linux/macOS); on Windows
// spawn without shell cannot run a fake .cmd -> honest SKIP there.
// ------------------------------------------------------------------
import { mkdtempSync, writeFileSync as wf, existsSync as ex, mkdirSync as mkdirSync2, chmodSync, readdirSync, copyFileSync as copyFile, rmSync } from 'node:fs';
import { spawn, spawnSync as ss } from 'node:child_process';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const SKIP = process.platform === 'win32';

const makeSandbox = (cliName, stub) => {
  const root = mkdtempSync(join(tmpdir(), 'factory-st-'));
  const bin = join(root, 'bin');
  mkdirSync2(bin);
  wf(join(bin, cliName), stub, { mode: 0o755 });
  chmodSync(join(bin, cliName), 0o755);
  // the run-agent tree: scripts + agents (contract frontmatter is read live)
  for (const d of ['scripts', 'agents']) {
    mkdirSync2(join(root, d));
    for (const f of readdirSync(join(KIT, d)))
      if (f.endsWith('.mjs') || f.endsWith('.md')) copyFile(join(KIT, d, f), join(root, d, f));
  }
  mkdirSync2(join(root, 'tasks'));
  return root;
};
const runAgent = async (root, extraEnv = {}, args = ['tester', '-i', 'tasks/x.md'], cwd = root) => {
  const env = {
    ...process.env,
    PATH: join(root, 'bin') + ':' + process.env.PATH,
    PIPELINE_CLI: 'copilot',
    RUN_MODEL: 'stub-model',
    STUB_ARTIFACT: '1',
    ...extraEnv,
  };
  const child = spawn(process.execPath, [join(root, 'scripts', 'run-agent.mjs'), ...args], { cwd, env });
  const stdout = [], stderr = [];
  child.stdout.on('data', (d) => stdout.push(d.toString()));
  child.stderr.on('data', (d) => stderr.push(d.toString()));
  const code = await new Promise((res) => child.on('exit', res));
  return { code, out: stdout.join('') + '\n[stderr]\n' + stderr.join(''), child };
};

const COPILOT_STUB = `#!/bin/sh
# records argv, proves stdin EOF state, optional delay, writes the artifact
printf '%s\n' "$@" > "$STUB_DIR/argv.txt"
n=\$(dd if=/dev/stdin count=1 2>/dev/null | wc -c || echo err)
printf '%s' "\$n" > "\$STUB_DIR/eof.txt"
if [ -n "\$STUB_DELAY" ]; then sleep "\$STUB_DELAY"; fi
if [ -n "\$STUB_ARTIFACT" ]; then
  mkdir -p docs/plans
  printf 'PASS - stub artifact\n' > docs/plans/x-report.md
fi
exit 0`;

const spawnStubEnv = (root) => {
  const dir = join(root, 'stub-ctl');
  mkdirSync2(dir);
  return {
    dir,
    env: { STUB_DIR: dir },
    argvTxt: () => readFileSync(join(dir, 'argv.txt'), 'utf8'),
    eofTxt: () => (ex(join(dir, 'eof.txt')) ? readFileSync(join(dir, 'eof.txt'), 'utf8') : null),
  };
};

// ------------------------------------------------------------------
// ST-9 RAIL #2 TRANSPORT - direct spawn (no cmd.exe wrapper), argv
// prompt joins -p (multiline survives), stdin reaches EOF instantly,
// honest 30k guard BEFORE any spawn. Combat roots 17.11: cmd multiline
// argv hang + stdin without EOF blocked forever.
// ------------------------------------------------------------------
await exhibit('ST-9', 'rail #2 transport: direct spawn, argv multiline, EOF, 30k guard', async () => {
  if (SKIP) throw new Error('SKIP (win32): fake CLI stub needs POSIX spawn - verified on POSIX runs');
  const root = makeSandbox('copilot', COPILOT_STUB);
  const sdb = spawnStubEnv(root);
  wf(join(root, 'tasks', 'x.md'), 'MULTILINE_BODY_TEST\nsecond line of the task\n');
  const r = await runAgent(root, sdb.env);
  assert(r.code === 0, `run-agent exited ${r.code}: ${r.out.slice(-400)}`);
  assert(r.out.includes('artifact ok'), 'artifact gate did not pass on stub run');
  const argvTxt = sdb.argvTxt();
  assert(argvTxt.includes('-p') && argvTxt.includes('MULTILINE_BODY_TEST') && argvTxt.includes('second line'),
    'multiline prompt LOST in argv transport');
  assert(sdb.eofTxt() === '0', `stdin did not EOF immediately (stub read ${sdb.eofTxt()} bytes)`);
  // 30k honest guard: fires BEFORE spawn (no stub evidence), exit 3
  const big = 'z'.repeat(31000);
  wf(join(root, 'tasks', 'x.md'), big);
  const r2 = await runAgent(root, { ...sdb.env }, ['tester', '-i', 'tasks/x.md']);
  assert(r2.code === 3 && r2.out.includes('prompt too long'), '30k guard missing or silent truncation risk');
});

// ------------------------------------------------------------------
// ST-10 KILL-SWITCH - .pipeline-stop in repo root kills the live hop
// within seconds, exit 130, and the switch file is cleaned up.
// ------------------------------------------------------------------
await exhibit('ST-10', 'kill-switch: .pipeline-stop kills hop (exit 130)', async () => {
  if (SKIP) throw new Error('SKIP (win32): behavioral kill test needs POSIX stub');
  const root = makeSandbox('copilot', COPILOT_STUB);
  const sdb = spawnStubEnv(root);
  wf(join(root, 'tasks', 'x.md'), 'kill me\n');
  const env = { ...process.env, ...sdb.env, PATH: join(root, 'bin') + ':' + process.env.PATH, PIPELINE_CLI: 'copilot', RUN_MODEL: 'stub-model', STUB_DELAY: '25' };
  const child = spawn(process.execPath, [join(root, 'scripts', 'run-agent.mjs'), 'tester', '-i', 'tasks/x.md'], { cwd: root, env });
  const t0 = Date.now();
  await new Promise((r) => setTimeout(r, 1500)); // let the hop go live
  wf(join(root, '.pipeline-stop'), 'stop');
  const code = await new Promise((res) => child.on('exit', res));
  const took = Date.now() - t0;
  assert(code === 130, `kill-switch exit ${code}, want 130`);
  assert(took < 6000, `kill too slow: ${took}ms`);
  assert(!ex(join(root, '.pipeline-stop')), 'switch file not cleaned up');
});

// ------------------------------------------------------------------
// ST-11 HOP TIMEOUT - PIPELINE_HOP_TIMEOUT(seconds) bounds every hop,
// exit 124: an orphan can never burn again (the minimax incident law).
// ------------------------------------------------------------------
await exhibit('ST-11', 'hop timeout bounds live hop (exit 124)', async () => {
  if (SKIP) throw new Error('SKIP (win32): behavioral timeout test needs POSIX stub');
  const root = makeSandbox('copilot', COPILOT_STUB);
  const sdb = spawnStubEnv(root);
  wf(join(root, 'tasks', 'x.md'), 'too slow\n');
  const t0 = Date.now();
  const r = await runAgent(root, { ...sdb.env, STUB_DELAY: '20', PIPELINE_HOP_TIMEOUT: '1' });
  const took = Date.now() - t0;
  assert(r.code === 124, `timeout exit ${r.code}, want 124`);
  assert(r.out.includes('HOP TIMEOUT'), 'honest message lost');
  assert(took < 8000, `timeout enforcement too slow: ${took}ms`);
});

// ------------------------------------------------------------------
// ST-12 STALE WORKTREE - eval never trusts a reused sandbox: unregister
// + force-remove the worktree AND the zombie dir on disk before the run
// (combat: junction-without-.bin and dirty history drag). If the dir
// survives -> honest stop naming the cure (close editors).
// ------------------------------------------------------------------
await exhibit('ST-12', 'stale sandbox: zombie worktree removed, honest stop if held', () => {
  const ev = src('scripts/eval.mjs');
  assert(ev.includes("['worktree', 'prune']"), 'worktree prune lost');
  assert(ev.includes("'remove', '--force', '--force'"), 'double-force unregister lost');
  assert(ev.includes('rmSync(') && ev.includes('recursive: true, force: true'), 'zombie-dir removal lost');
  assert(ev.includes('EVAL WARN') && ev.includes('removed stale sandbox dir'), 'no evidence lines for the removal');
  assert(ev.includes('cannot delete stale sandbox dir - close editors holding it'), 'honest hold-stop lost');
});

// ------------------------------------------------------------------
// ST-13 QUIP BANK - second slot under the spinner: rotates ~7s, lives
// only while the hop is alive, NEVER displaces the tail/timer line.
// ------------------------------------------------------------------
await exhibit('ST-13', 'quip bank: same-line slot, ~7s rotation, no cursor juggling', () => {
  const run = src('scripts/run-agent.mjs');
  assert(run.includes('const QUIPS') && run.includes('untangling spaghetti'), 'quip bank lost');
  for (const role of ['planner', 'developer', 'tester', 'committer'])
    assert(run.includes(`${role}:`), `bank empty for ${role}`);
  assert(run.includes('/ 7000'), '7s rotation law lost');
  assert(run.includes('quip: "${quip}"'), 'quip segment lost');
  // anti-jump law: single-line render, no 1A cursor dance (19.11 win32 artifact)
  assert(!run.includes('\x1b[1A'), 'two-line cursor return RETURNED (jump artifact)');
  // data law: tail + timer keep their own segment; tail trims to width
  assert(run.includes('last: ') && run.includes('/ 400) % frames.length'), 'spinner/tail law drifted');
  assert(run.includes('tailBudget'), 'width-aware tail trim lost');
});

// ------------------------------------------------------------------
// ST-15 ECOSYSTEMS REGISTRY - detectors are DATA; detection reads facts
// only; anything unfindable goes to unknown[] (never guessed).
// ------------------------------------------------------------------
await exhibit('ST-15', 'ecosystems registry: facts only, unknown law, data-not-ladders', async () => {
  const ecosystems = src('scripts/ecosystems.js');
  assert(ecosystems.includes('export const DETECTORS'), 'registry export lost');
  assert(!/===\s*'(?:node|npm|java)'\s*\)/.test(ecosystems), 'detector ladder inside engine (registry must be data)');
  const { DETECTORS, detect } = await import(pathToFileURL(join(KIT, 'scripts', 'ecosystems.js')).href);
  assert(Object.keys(DETECTORS).includes('node'), 'node entry missing from registry');
  // fixture A: npm repo with lint+test, no build script
  const fa = mkdtempSync(join(tmpdir(), 'eco-a-'));
  wf(join(fa, 'package.json'), JSON.stringify({ scripts: { lint: 'eslint .', test: 'vitest run' } }));
  wf(join(fa, 'package-lock.json'), '{}');
  const a = detect(fa, { existsSync: ex, readFileSync: readFileSync, join });
  assert(a.ecosystem === 'node' && a.package_manager === 'npm', 'fixture A: pm misdetected');
  assert(a.install === 'npm ci', 'npm install template lost');
  assert(a.lint === 'npm run lint' && a.test === 'npm run test', 'script commands lost');
  assert((a.unknown || []).includes('build'), 'missing build script must land in unknown[]');
  assert((a.unknown || []).includes('typecheck'), 'missing typecheck script must land in unknown[]');
  // fixture B: pnpm repo
  const fb = mkdtempSync(join(tmpdir(), 'eco-b-'));
  wf(join(fb, 'package.json'), JSON.stringify({ scripts: { build: 'vite build' } }));
  wf(join(fb, 'pnpm-lock.yaml'), 'lockfileVersion: 6.0\n');
  const b = detect(fb, { existsSync: ex, readFileSync: readFileSync, join });
  assert(b.package_manager === 'pnpm' && b.install.includes('pnpm'), 'pnpm detection/template lost');
  // fixture C: no match at all -> null (honest), never a guess
  const fc = mkdtempSync(join(tmpdir(), 'eco-c-'));
  assert(detect(fc, { existsSync: ex, readFileSync: readFileSync, join }) === null, 'no-match must be null, not a guess');
});

// ------------------------------------------------------------------
// ST-16 RESEARCHER CONTRACT - read-only role, single artifact, exact
// finish line; facts come from the detector, never from the model.
// ------------------------------------------------------------------
await exhibit('ST-16', 'researcher contract: read-only + one artifact + finish line', () => {
  const md = src('agents/researcher.md');
  const toolsLine = md.split('\n').find((l) => l.startsWith('tools:'));
  assert(!!toolsLine, 'researcher.md: no tools line');
  assert(toolsLine.includes('Bash(node scripts:*)'), 'researcher must run the detector CLI only');
  assert(!/Bash\((?!node)/.test(toolsLine), 'researcher has non-node Bash rights (read-only law broken)');
  assert((md.match(/^output:\s*docs\/factory-profile\.md$/m) || []).length === 1, 'output path not pinned');
  const writes = (md.match(/factory-profile\.md/g) || []).length;
  assert(writes >= 3, 'artifact path mentions lost');
  assert(!/git (commit|push|merge)/.test(md), 'researcher must not touch git mutations');
  assert(md.includes('NEVER'), 'no-guessing law not stated in the contract');
  assert(md.includes('profile written: docs/factory-profile.md'), 'finish line lost');
});

// ------------------------------------------------------------------
// ST-14 PROFILE GATE - the factory refuses to start without a passport:
// honest exit BEFORE any hop/spawn/cost, with the exact rescue command.
// ------------------------------------------------------------------
await exhibit('ST-14', 'profile gate: no passport = honest stop before hops', async () => {
  const flow = src('scripts/flow.mjs');
  assert(flow.includes('PROFILE GATE'), 'gate missing in flow.mjs (law not built or renamed)');
  // behavioral: real flow, no profile -> stop with hint, zero worktrees
  if (process.platform === 'win32') throw new Error('SKIP (win32): behavioral flow gate verified on POSIX runs');
  const root = mkdtempSync(join(tmpdir(), 'gate-smoke-'));
  for (const d of ['scripts', 'agents']) {
    mkdirSync2(join(root, d));
    for (const f of readdirSync(join(KIT, d)))
      if (/\.(mjs|md|js)$/.test(f)) copyFile(join(KIT, d, f), join(root, d, f));
  }
  mkdirSync2(join(root, 'tasks'));
  wf(join(root, 'tasks', 'x.md'), 't\n');
  const run = () => {
    const r = ss(process.execPath, ['scripts/flow.mjs', 'tasks/x.md'], { cwd: root, encoding: 'utf8' });
    return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
  };
  let r = run();
  assert(r.code === 1 && r.out.includes('PROFILE GATE') && r.out.includes('run-agent.mjs researcher'), `no-profile stop wrong: ${r.out.slice(-200)}`);
  assert(!ex(join(root, 'work')), 'gate must fire BEFORE sandbox creation (no work dir)');
  // passport present -> gate passes (flow proceeds to its next law, NOT the gate)
  mkdirSync2(join(root, 'docs'));
  wf(join(root, 'docs', 'factory-profile.md'), '---\nschema: 1\n---\n# passport\n');
  r = run();
  assert(!r.out.includes('PROFILE GATE'), 'gate fired WITH valid passport (blocked wrongly)');
});

// ------------------------------------------------------------------
// ST-17 PM FROM PASSPORT - package manager and commands come from the
// passport, not from habit; no passport = pnpm defaults (backward compat).
// ------------------------------------------------------------------
await exhibit('ST-17', 'passport-driven PM: npm world works, absence = pnpm default', async () => {
  assert(src('scripts/profile.mjs').includes('export function getProfile'), 'profile module missing');
  const { getProfile } = await import(pathToFileURL(join(KIT, 'scripts', 'profile.mjs')).href);
  const fsT = { readFileSync, existsSync: ex, join };
  // fixture: npm passport present
  const fa = mkdtempSync(join(tmpdir(), 'pm-a-'));
  mkdirSync2(join(fa, 'docs'));
  wf(join(fa, 'docs', 'factory-profile.md'), '---\nschema: 1\npackage_manager: npm\ninstall: npm ci\nlint: npm run lint\ntest: npm run test\ntypecheck: npm run typecheck\nbuild: npm run build\nlockfile: package-lock.json\n---\n# x\n');
  const a = getProfile(fa, fsT);
  assert(a.package_manager === 'npm' && a.install === 'npm ci', 'passport npm fields lost');
  assert(a.lint === 'npm run lint' && a._source === 'profile', 'passport commands/flag lost');
  // fixture: no passport -> pnpm defaults (backward compat law)
  const fb = mkdtempSync(join(tmpdir(), 'pm-b-'));
  const b = getProfile(fb, fsT);
  assert(b.package_manager === 'pnpm' && b.install.includes('pnpm install'), 'pnpm defaults lost');
  assert(b.lint === 'pnpm lint' && b._source === 'default', 'default flag lost');
  // engine wiring: the 5 consumers now read the profile (source law)
  const flow = src('scripts/flow.mjs');
  assert(flow.includes('getProfile') && !flow.includes('spawnSync(\n    "pnpm",'), 'flow install still hardcoded pnpm');
  assert(flow.includes('passport copied into sandbox'), 'sandbox passport-copy law lost (silent pnpm default inside hops)');
  assert(src('scripts/eval.mjs').includes('getProfile'), 'eval not passport-driven');
  assert(src('scripts/trace.mjs').includes('getProfile'), 'GATE_RE not passport-driven');
  assert(src('scripts/check-agents-md.mjs').includes('getProfile'), 'lockfile law not passport-driven');
  const run = src('scripts/run-agent.mjs');
  assert(run.includes('getProfile') && run.includes('rewriteTools'), 'allowedTools not passport-driven');
});

// ------------------------------------------------------------------
// ST-18 PYTHON WORLD: uv/poetry/pip facts from lockfiles, tool-section
// command facts only, honest unknown for the rest (JobCopilot crash test).
// ------------------------------------------------------------------
await exhibit('ST-18', 'python detect: uv/poetry/pip lockfile facts, tool-section commands, honest unknown', async () => {
  const reg = await import(pathToFileURL(join(KIT, 'scripts', 'ecosystems.js')).href);
  const fsT = { readFileSync, existsSync: ex, join };
  // uv world (JobCopilot shape): uv.lock + pyproject with uv_build, no py tools
  const fa = mkdtempSync(join(tmpdir(), 'py-a-'));
  wf(join(fa, 'pyproject.toml'), '[project]\nname = "x"\n[build-system]\nrequires = ["uv_build>=0.12.11,<0.13.0"]\n');
  wf(join(fa, 'uv.lock'), '');
  const a = reg.detect(fa, fsT);
  assert(a && a.ecosystem === 'python' && a.package_manager === 'uv', 'uv world missed');
  assert(a.install === 'uv sync --frozen' && a.build === 'uv build', 'uv install/build facts lost');
  assert(a.unknown.includes('lint') && a.unknown.includes('test'), 'honest unknown lost for absent tool sections');
  // poetry + pytest/mypy sections
  const fb = mkdtempSync(join(tmpdir(), 'py-b-'));
  wf(join(fb, 'pyproject.toml'), '[tool.poetry]\n[tool.pytest.ini_options]\n[tool.mypy]\n');
  wf(join(fb, 'poetry.lock'), '');
  const b = reg.detect(fb, fsT);
  assert(b.package_manager === 'poetry' && b.test === 'pytest' && b.typecheck === 'mypy', 'poetry/tool facts lost');
  assert(b.unknown.includes('build'), 'build honesty lost');
  // bare requirements.txt = pip, commands all unknown
  const fc = mkdtempSync(join(tmpdir(), 'py-c-'));
  wf(join(fc, 'requirements.txt'), 'langgraph>=1.2.11\n');
  const c = reg.detect(fc, fsT);
  assert(c.package_manager === 'pip' && c.install === 'pip install -r requirements.txt', 'pip fallback lost');
  // unknown world: no manifest at all -> detect null / package manager never guessed
  const fd = mkdtempSync(join(tmpdir(), 'py-d-'));
  assert(reg.detect(fd, fsT) === null, 'empty world must be null');
});

// ------------------------------------------------------------------
// ST-19 UV FAMILY RUN-PREFIX: `uv run pytest` style invocations are
// covered by allowedTools (the 19.11 tester approval-stop in JobCopilot).
// ------------------------------------------------------------------
await exhibit('ST-19', 'uv/poetry run-prefix tools: Bash(pytest:*),Bash(uv run pytest:*)', async () => {
  const run = src('scripts/run-agent.mjs');
  assert(run.includes('runPrefix') && run.includes('Bash(${bin} run ${word}:*)'), 'run-prefix law lost');
  assert(run.includes('/^(uv|poetry|pip)$/.test(bin)'), 'uv-family list lost');
  assert(run.includes("!/^pnpm|^UNKNOWN/i.test"), 'pnpm/UNKNOWN leak guard lost');
  // identity of the pnpm world: no run-prefix mutation when pm is pnpm
  assert(run.includes("package_manager === 'pnpm'") , 'pnpm identity guard lost');
});

// ------------------------------------------------------------------
// ST-20 TUI V1 LAWS: pure ANSI, zero npm-deps, no full-screen, verdict
// history own-line, budget cap env-driven (default unset), --selfcheck surface,
// non-TTY stdout degraded to one plain frame (harness-safe).
// ------------------------------------------------------------------
await exhibit('ST-20', 'tui v1 laws: no-deps, no-fullscreen, verdict own-line, budget footer', async () => {
  const s = src('scripts/tui.mjs');
  assert(!/from '(?!node:)/.test(s), 'zero-npm-deps law: non-node import found');
  const ansi = s.match(/\\x1b\[[0-9]*[A-Za-z]/g) || [];
  assert(!ansi.includes('\\x1b[2J') && !s.includes("\\x1b[H"), 'no full-screen (no clear-screen/home): law lost');
  assert(s.includes('.slice(-3)') && s.includes('verdict →'), 'verdict history own-line lost');
  assert(s.includes('cap unset') && s.includes('PIPELINE_BUDGET_USD') && s.includes('usd'), 'budget footer (env-driven, no default num) lost');
  assert(s.includes('isTTY') && s.includes('--once'), 'non-TTY plain frame guard lost');
  // live selfcheck against a synthetic fixture (deterministic, no models)
  const base = mkdtempSync(join(tmpdir(), 'st20-'));
  mkdirSync2(join(base, '.pipeline', 'runs', 'stx'), { recursive: true });
  wf(join(base, '.pipeline', 'runs', 'stx', 'trace.jsonl'),
    '{"ts":"2026-11-20T10:00:32Z","event":"verdict","result":"PASS"}\n' +
    '{"ts":"2026-11-20T10:00:30Z","event":"hop_usage","cost_usd":1.1439}\n');
  const r = ss(process.execPath, [join(KIT, 'scripts', 'tui.mjs'), '--selfcheck', '--base', base], { encoding: 'utf8', cwd: base });
  assert(r.status === 0, `tui --selfcheck failed: ${r.stdout || ''} ${r.stderr || ''}`);
  assert((r.stdout || '').includes('cap unset'), 'law broken: default cap must be unset, only PIPELINE_BUDGET_USD sets it');
  // cap is env-configurable, not welded to a number
  const r7 = ss(process.execPath, [join(KIT, 'scripts', 'tui.mjs'), '--selfcheck', '--base', base],
    { encoding: 'utf8', cwd: base, env: { ...process.env, PIPELINE_BUDGET_USD: '7' } });
  assert((r7.stdout || '').includes('/ $7'), 'budget cap env override lost');
  const frame = ss(process.execPath, [join(KIT, 'scripts', 'tui.mjs'), '--once'], { encoding: 'utf8', cwd: base });
  assert(frame.stdout.includes('$1.14'), `ledger missed cost: ${frame.stdout}`);
  assert(frame.stdout.includes('verdict → PASS'), 'verdict line missing in plain frame');
});

// ------------------------------------------------------------------
// ST-21 ADR + GLOSSARY (2.9): decisions live in files, not chat.
// Glossary referenced (never re-explained) by AGENTS.md + planner;
// planner reads map-first (glossary → ADR index → repo map);
// committer files SETTLED → new ADR after Y; ADRs superseded-only.
// ------------------------------------------------------------------
await exhibit('ST-21', 'adr+glossary laws: single source, map-first planner, committer files SETTLED->ADR', async () => {
  const ad = src('docs/adr/README.md');
  const ad1 = src('docs/adr/0001-adopt-adr-process-and-glossary.md');
  const gl = src('docs/context/glossary.md');
  const pl = src('agents/planner.md');
  const cm = src('agents/committer.md');
  const ag = src('AGENTS.md');
  // index + law: superseded-only, template, accepted ADR-0001 exists
  assert(ad.includes('supersede') && ad.includes('NEVER edited') || ad.includes('NEVER edited after acceptance'), 'ADR immutability law lost');
  assert(ex(join(KIT, 'docs', 'adr', '0000-template.md')) && ex(join(KIT, 'docs', 'adr', '0001-adopt-adr-process-and-glossary.md')), 'seed ADRs missing');
  assert(ad1.includes('accepted'), 'ADR-0001 not accepted');
  // glossary is the single source: AGENTS.md references, does not re-explain
  assert(gl.includes('circle') && gl.includes('verdict') && gl.includes('premium'), 'glossary terms lost');
  assert(ag.includes('docs/context/glossary.md') && ag.includes('docs/adr/README.md'), 'AGENTS.md does not reference artifacts');
  assert(!/gate[^s]* — checkpoints? in the flow/.test(ag.slice(0, 2000)), 'AGENTS.md re-explains terminology (must reference)');
  // planner: map-first order glossary → ADR index → repo map
  const readFirst = pl.indexOf('READ FIRST');
  const a = pl.indexOf('glossary.md'), b = pl.indexOf('adr/README.md'), c = pl.indexOf('repo-map.md');
  assert(readFirst === 2 || readFirst > 0, 'planner READ FIRST block missing');
  assert(a < b && b < c, 'planner first-read order broken (glossary -> ADR -> map)');
  // committer: SETTLED -> new ADR file + index + ADD LIST; no-edit law
  assert(cm.includes('SETTLED') && cm.includes('<next>-<slug>.md') && cm.includes('ADD LIST'), 'committer ADR filing step lost');
  assert(cm.includes('superseding pairs only'), 'committer supersede-only law lost');
});

// SECTION: verifyVerdict extraction seam -------------------------------------
// WHY: ST-22/ST-49 must execute the REAL function body, not a paraphrase.
// The slice ends at the first column-0 "}" (the function's closing brace),
// so every brace added inside verifyVerdict must stay indented.
const extractVerifyVerdict = (source) => {
  const a = source.indexOf("function verifyVerdict");
  const b = source.indexOf("\n}", a) + 2;
  return source.slice(a, b) + "\nverifyVerdict;";
};

// ------------------------------------------------------------------
// ST-22 MACHINE-VERIFIED VERDICT (dual review 23.11, R3): a tester
// PASS is a model CLAIM - flow re-runs the passport's known gates and
// demotes the verdict on any red exit. Behavioral: real shells.
// ------------------------------------------------------------------
await exhibit('ST-22', 'verdict verification: engine re-runs passport gates, red demotes PASS', async () => {
  const s = src('scripts/flow.mjs');
  assert(s.includes('verifyVerdict') && s.includes('verdict_verification'), 'verification law lost');
  assert(s.includes('PIPELINE_VERIFY_GATES !== "0"'), 'opt-out must be logged, not silent');
  // safe: `fn` is extracted from the kit's OWN engine source (same trust
  // root as ST-1's new-Function slice pattern) - no external input reaches
    // the body string. Shared seam with ST-49 (extractVerifyVerdict above).
  const fn = extractVerifyVerdict(s);
  const mk = (testCmd, lintCmd) => {
    const d = mkdtempSync(join(tmpdir(), 'st22-'));
    mkdirSync2(join(d, 'docs'), { recursive: true });
    wf(join(d, 'docs', 'factory-profile.md'),
      `---\ntest: ${testCmd}\nlint: ${lintCmd}\nbuild: ${testCmd}\ntypecheck: unknown\n---\n`);
    return d;
  };
  const getProfileMod = await import(pathToFileURL(join(KIT, 'scripts', 'profile.mjs')).href);
  // ST-22 must exercise the REAL targeted path, not hide a ReferenceError in
  // verifyVerdict's catch (combat 26.11: "targeted skipped: changedTests is
  // not defined" x3 while ST stayed green = a dishonest exhibit).
  const changedTestsMod = await import(pathToFileURL(join(KIT, 'scripts', 'changed-tests.mjs')).href);
  const deps = {
    getProfile: (root) => getProfileMod.getProfile(root),
    spawnSync: ss,
    trace: { ev: () => {} },
    changedTests: changedTestsMod,
  };
  const mkFn = new Function('getProfile', 'spawnSync', 'trace', 'changedTests', 'process', 'exit', fn.replace('function verifyVerdict', 'var verifyVerdict = function verifyVerdict') + ';\nreturn verifyVerdict;');
  const vv = mkFn(deps.getProfile, deps.spawnSync, deps.trace, deps.changedTests, process, (code, msg) => { throw new Error(`exit(${code}): ${msg || ''}`); });
  // a) green gates -> ok
  const ok = vv(mk('node -e "process.exit(0)"', 'node -e "process.exit(0)"'), 'r1');
  assert(ok.ok && ok.results.length === 3, `green fixture failed: ${JSON.stringify(ok.results)}`);
  // b) red test gate -> demoted, honest result carries the failure
  const bad = vv(mk('node -e "process.exit(3)"', 'node -e "process.exit(0)"'), 'r2');
  assert(bad.ok === false && bad.failed.gate === 'test' && bad.failed.exit === 3,
    `red fixture not caught: ${JSON.stringify(bad)}`);
  // c) unknown-only passport -> empty, claim accepted but logged as empty
  const emp = vv(mk('unknown', 'unknown'), 'r3');
  assert(emp.empty && !emp.ok, 'unknown-only passport must be empty-and-logged');
});

// ------------------------------------------------------------------
// ST-23 BUDGET LEDGER & CIRCUIT BREAKER (ADR-0004, queue item 4):
// cap unset = UNLIMITED (law); guard() fires only with a cap; cost
// telemetry incomplete = honest stop, never fake enforcement.
// ------------------------------------------------------------------
await exhibit('ST-23', 'budget: cap unset=unlimited, ledger sums months, guard stops with receipt', async () => {
  const s = src('scripts/flow.mjs');
  assert(s.includes('budgetGuard') && s.includes('PIPELINE_BUDGET_USD') || s.includes('budget.mjs'), 'circuit breaker not wired into flow');
  const bm = await import(pathToFileURL(join(KIT, 'scripts', 'budget.mjs')).href);
  const capWas = process.env.PIPELINE_BUDGET_USD;
  delete process.env.PIPELINE_BUDGET_USD; // isolate: a shell-exported cap must not leak into the law assert
  assert(!bm.guard(), 'law broken: unlimited budget must not stop hops');
  const trace = (dir, run, lines) => {
    mkdirSync2(join(dir, '.pipeline', 'runs', run), { recursive: true });
    wf(join(dir, '.pipeline', 'runs', run, 'trace.jsonl'), lines.join('\n') + '\n');
  };
  const m = new Date().toISOString().slice(0, 7);
  // fixture 1: fully costed runs -> the breaker can enforce honestly
  const d = mkdtempSync(join(tmpdir(), 'st23-'));
  trace(d, 'a', [
    `{"ts":"${m}-01T10:00:00Z","event":"hop_usage","cost_usd":0.80}`,
    `{"ts":"${m}-01T10:05:00Z","event":"verdict","result":"PASS"}`,
  ]);
  trace(d, 'b', [
    `{"ts":"${m}-02T10:00:00Z","event":"hop_usage","cost_usd":0.30}`,
  ]);
  process.env.PIPELINE_TRACE_BASE = d;
  process.env.PIPELINE_BUDGET_USD = '1';
  const sh = bm.sheet();
  assert(Math.abs(sh.totals.usd - 1.10) < 1e-9 && sh.totals.runs === 2, `ledger sums failed: ${JSON.stringify(sh)}`);
  assert(!sh.totals.costUnknown, 'costed runs must not be flagged incomplete');
  const g = bm.guard();
  assert(g && g.includes('$1.10') && g.includes('honest stop'), `guard did not trip: ${g}`);
  // fixture 2: incomplete cost telemetry -> the cap refuses to enforce silently
  const d2 = mkdtempSync(join(tmpdir(), 'st23b-'));
  trace(d2, 'x', [
    `{"ts":"${m}-02T10:00:00Z","event":"hop_usage","cost_usd":0.30}`,
    `{"ts":"${m}-02T10:04:00Z","event":"hop_usage","cost_usd":null}`,
  ]);
  process.env.PIPELINE_TRACE_BASE = d2;
  process.env.PIPELINE_BUDGET_USD = '100';
  const g2 = bm.guard();
  assert(g2 && g2.includes('n/a'), `missing telemetry must stop honestly: ${g2}`);
  if (capWas !== undefined) process.env.PIPELINE_BUDGET_USD = capWas;
  delete process.env.PIPELINE_TRACE_BASE;
});

// ST-25 TARGETED-TEST LAW (master, 24.11): verdict re-run tests the changed
// files, not the world. Pure exhibits: mapping + honest fallback.
await exhibit('ST-25', 'targeted tests: changed src -> test paths, structural/fallback honest', async () => {
  const ct = await import(pathToFileURL(join(KIT, 'scripts', 'changed-tests.mjs')).href);
  const r1 = ct.mapToTests(['src/a/b.tsx', 'docs/x.md']);
  assert(r1.tests.includes('src/a/b.test.tsx'), 'vitest convention mapped');
  assert(r1.tests.includes('src/a/__tests__/b.test.tsx'), '__tests__ sibling mapped');
  const r2 = ct.mapToTests(['tests/test_b.py'].concat(['src/b.py']));
  assert(r2.tests.includes('tests/test_b.py'), 'changed pytest file included directly');
  const g1 = ct.targetedGate({ 'test-targeted': 'npx vitest run $FILES' }, r1.tests, false);
  assert(g1 && g1.includes('"src/a/b.test.tsx"') && g1.startsWith('npx vitest run'), 'targeted cmd built with $FILES');
  assert(ct.targetedGate({ test: 'pnpm test' }, r1.tests, false) === null, 'no template -> honest full-gate fallback');
  assert(ct.targetedGate({ 'test-targeted': 'npx vitest run $FILES' }, [], false) === null, 'no changes -> no targeted cmd');
  assert(ct.mapToTests(['pnpm-lock.yaml']).structural === true, 'lockfile = structural (full gate wins)');
});

// ST-27 AUTO-ADLC (queue #2): trace → issues loop — clustering, knowledge
// gaps FIRST, closed-failure auto-exhibit candidates. CLI behavior only.
await exhibit('ST-27', 'adlc: clusters failures, surfaces knowledge gaps, proposes exhibit for the closed class', async () => {
  const d = mkdtempSync(join(tmpdir(), 'st27-'));
  const tb = join(d, 'tb');
  const mkr = (rid, body) => {
    const p = join(d, 'tb', '.pipeline', 'runs', rid); // lives in the TRACE base (round-10 §6 fixture)
    mkdirSync2(p, { recursive: true });
    wf(join(p, 'trace.jsonl'), body);
  };
  mkr('2026-11-24T10-00-00__run-a', '{"event":"hop_end","role":"developer","exit":1,"note":"timeout"}\n{"event":"circle_end","verdict":"FAIL"}\n');
  mkr('2026-11-24T11-00-00__run-b', '{"event":"knowledge_gap","role":"planner","what":"tests mapping unknown"}\n{"event":"circle_end","verdict":"PASS"}\n');
  mkr('2026-11-25T09-00-00__run-c', '{"event":"hop_end","role":"developer","exit":0}\n{"event":"circle_end","verdict":"PASS"}\n'); // real shape: passing hops carry no note (round-8 review R7-9)
  const ss = (await import('node:child_process')).spawnSync;
  const r = ss(process.execPath, [join(KIT, 'scripts', 'adlc.mjs')], { cwd: d, stdio: 'pipe', timeout: 30000, env: { ...process.env, PIPELINE_TRACE_BASE: tb } });
  const md = readFileSync(join(tb, '.pipeline', 'adlc-issues.md'), 'utf8');
  assert(r.status === 0, `adlc exits 0, got ${r.status}`);
  assert(md.includes('## Knowledge gaps') && md.includes('tests mapping unknown'), 'knowledge gaps surface FIRST (board 21.11)');
  assert(md.includes('developer|exit=1|timeout'), 'failure clustered on REAL event fields (role|exit+note, round-7 A1)');
  assert(md.includes('ST-suggest'), 'closed class -> auto-exhibit candidate (later run exercised the role, A3)');
  // round-10 §6: with PIPELINE_TRACE_BASE != cwd the report lands in the TRACE base
  mkdirSync2(tb, { recursive: true });
  const r2 = ss(process.execPath, [join(KIT, 'scripts', 'adlc.mjs'), '--json'], { cwd: d, stdio: 'pipe', timeout: 30000, env: { ...process.env, PIPELINE_TRACE_BASE: tb } });
  assert(ex(join(tb, '.pipeline', 'adlc-issues.md')), 'adlc writes into the TRACE base, not cwd (one-base invariant)');
  const j = JSON.parse(r2.stdout.toString());
  assert(j.clusters.length === 1 && j.gaps.length === 1 && j.closed.length === 1, `--json findings honest: ${JSON.stringify(j)}`);
  assert(j.clusters[0].includes('timeout') && j.closed[0].includes('timeout'), '--json carries signatures, not only counts (A7)');
});
// ST-26 DOCTOR AGENT (board item №1, phase 4): read-only diagnosis from
// traces + stale sandbox + drift pointer; ONE artifact, no models, no fixes.
await exhibit('ST-26', 'doctor: hop failures, N-gate, merged/stale sandbox split, single report, --fail-on-error', async () => {
  const d = mkdtempSync(join(tmpdir(), 'st26-'));
  const runs = join(d, '.pipeline', 'runs', '2026-11-25T08-00-00__map-x');
  mkdirSync2(join(d, 'work', 'eval-stale'), { recursive: true });
  mkdirSync2(runs, { recursive: true });
  wf(join(runs, 'trace.jsonl'),
    '{"event":"hop_end","role":"developer","model":"glm","exit":1,"duration_ms":91000}\n' +
    '{"event":"hop_failed","role":"developer","exit":1}\n' + // D2: duplicate source - must NOT double-report
    '{"event":"gate","gate":"plan","result":"N"}\n' +
    'not-json-on-purpose\n');
  // real git repo so the merged/unmerged staleness check is honest
  const ss = (await import('node:child_process')).spawnSync;
  const gi = (a) => ss('git', a, { cwd: d, stdio: 'pipe' });
  gi(['init', '-b', 'develop']); gi(['config', 'user.email', 't@t']); gi(['config', 'user.name', 't']);
  wf(join(d, 'f.txt'), 'x'); gi(['add', '.']); gi(['commit', '-q', '-m', 'init']);
  gi(['branch', 'feat/eval-stale']); // branch == develop HEAD: the "merged sandbox" case
  const r = ss(process.execPath, [join(KIT, 'scripts', 'doctor.mjs')], { cwd: d, stdio: 'pipe', timeout: 30000 });
  const out = r.stdout.toString();
  assert(r.status === 0, `doctor exits honestly, got ${r.status}: ${r.stderr?.toString()}`);
  const failCount = (out.match(/hop failure/g) || []).length;
  assert(failCount === 1, `hop failure counted ONCE (D2 dedupe), got ${failCount}`);
  assert(out.includes('plan'), 'human N-gate recorded as info');
  assert(out.includes('eval-stale') && out.includes('--cleanup eval-stale'), 'merged-or-stale sandbox hinted at --cleanup');
  assert(out.includes('corrupted'), 'corrupted-line tolerance reports, does not drop the run');
  assert(ex(join(d, '.pipeline', 'diagnosis-report.md')), 'ONE artifact: diagnosis-report.md written');
  // CI contract: --fail-on-error exits 1 with an error present
  const r2 = ss(process.execPath, [join(KIT, 'scripts', 'doctor.mjs'), '--fail-on-error'], { cwd: d, stdio: 'pipe', timeout: 30000 });
  assert(r2.status === 1, `--fail-on-error must exit 1 over an error, got ${r2.status}`);
  // and the empty path stays honest-quiet
  const d2 = mkdtempSync(join(tmpdir(), 'st26-'));
  const r3 = ss(process.execPath, [join(KIT, 'scripts', 'doctor.mjs')], { cwd: d2, stdio: 'pipe', timeout: 30000 });
  assert(r3.status === 0 && r3.stdout.toString().includes('nothing abnormal'), 'no runs = honest quiet, exit 0');
  // round-9 §1: the exact case the round-8 ReferenceError broke — --fail-on-error on a CLEAN dir exits 0
  const r4 = ss(process.execPath, [join(KIT, 'scripts', 'doctor.mjs'), '--fail-on-error'], { cwd: d2, stdio: 'pipe', timeout: 30000 });
  assert(r4.status === 0, `--fail-on-error on clean dir exits 0 (round-8 bug guard), got ${r4.status}`);
});

// ST-28 HOSPITAL AUTOMATION (master, 25.11): doctor due once/date-limited,
// adlc due on every 5th circle. Pure-function exhibits.
await exhibit('ST-28', 'auto-diag: doctor due-when-unstamped, adlc due on %5, stamp works', async () => {
    // uses the AUTODIAG module (imported at the file top)
  const d = mkdtempSync(join(tmpdir(), 'st28-'));
  const marker = join(d, '.doctor-last');
  assert(AUTODIAG.doctorDue(marker, '2026-11-25'), 'no stamp -> doctor due');
  AUTODIAG.stampDoctor(marker, '2026-11-25');
  assert(!AUTODIAG.doctorDue(marker, '2026-11-25'), 'same-day stamp -> not due');
  assert(AUTODIAG.doctorDue(marker, '2026-11-26'), 'new day -> due again');
  assert(!AUTODIAG.adlcDue(0) && !AUTODIAG.adlcDue(4), 'under 5 circles -> not due');
  assert(AUTODIAG.adlcDue(5) && !AUTODIAG.adlcDue(7), 'due on exactly the 5th, not between');
  assert(AUTODIAG.adlcDue(10) && !AUTODIAG.adlcDue(12), 'every 5th, adlcDue(5 * n) only');
  // behavioral: maybeRunAutoDiag spawn paths (round-10 §9 fix) — REAL root, real broken base
  const savedBase = process.env.PIPELINE_TRACE_BASE;
  delete process.env.PIPELINE_TRACE_BASE;
  const w = mkdtempSync(join(tmpdir(), 'st28w-'));
  // (a) CLEAN: root = KIT -> the REAL scripts/doctor.mjs resolves, but the
  // TRACE BASE IS ISOLATED — otherwise this exhibit stamps the REAL
  // .pipeline/.doctor-last and steals the doctor's once-a-day exam from the
  // first circle (combat 27.11: "doctor doesn't start before first circle").
  const cleanBase = join(w, 'clean');
  mkdirSync(cleanBase, { recursive: true });
  process.env.PIPELINE_TRACE_BASE = cleanBase;
  const realMarker = join(KIT, '.pipeline', '.doctor-last');
  const markerBefore = ex(realMarker) ? readFileSync(realMarker, 'utf8') : null;
  const line1 = AUTODIAG.maybeRunAutoDiag({ root: KIT, phase: 'pre' });
  const markerKit = join(cleanBase, '.pipeline', '.doctor-last');
  assert(ex(markerKit) && readFileSync(markerKit, 'utf8').trim() === AUTODIAG.todayStamp(), `clean doctor stamps today (line: ${line1})`);
  const markerAfter = ex(realMarker) ? readFileSync(realMarker, 'utf8') : null;
  assert(markerAfter === markerBefore, 'self-tests must NOT touch the real doctor marker (the first circle owns it)');
  const line2 = AUTODIAG.maybeRunAutoDiag({ root: KIT, phase: 'pre' });
  assert(line2 === '', 'same-day stamp -> doctor not re-spawned');
  // (b) BROKEN: PIPELINE_TRACE_BASE = an ACTUAL FILE -> readdirSync ENOTDIR -> doctor exit 1
  const trap = join(w, 'tbfile');
  wf(trap, 'x');
  process.env.PIPELINE_TRACE_BASE = trap;
  const line3 = AUTODIAG.maybeRunAutoDiag({ root: KIT, phase: 'pre' });
  assert(line3.includes('FAILED') && line3.includes('exit=1'), `broken base surfaces FAILED + exit: ${line3}`);
  if (savedBase === undefined) delete process.env.PIPELINE_TRACE_BASE;
  else process.env.PIPELINE_TRACE_BASE = savedBase;
}); 
// ------------------------------------------------------------------
// ST-29 GATE-INPUT LAW (born from the 25.11 combat crash, $2.95): the
// interactive Y-gates flow through `input` (node:process stdin) — the
// import MUST exist or the circle dies at the FIRST gate after paying.
await exhibit('ST-29', 'flow imports stdin for the Y-gate ask() — never dies after a paid hop', () => {
  const s = src('scripts/flow.mjs');
  assert(s.includes('stdin as input'), 'stdin import present (Y-gate stdin bridge)');
  assert(/import \{ stdin as input, stdout as output \} from ['"]node:process['"]/.test(s), 'the import line is the process-stdin one');
  assert(s.includes('input.readableEnded'), 'ask() guards EOF via input.readableEnded');
});

// ST-30 CLI PREFLIGHT LAW (master 25.11, built 26.11): no rail CLI = a
// one-line honest stop BEFORE the first token. Silent auto-install denied.
await exhibit('ST-30', 'CLI preflight: no rail CLI stops with install command before any hop', async () => {
  const pf = await import(pathToFileURL(join(KIT, 'scripts', 'cli-preflight.mjs')).href);
  const missing = pf.checkRailCli('claude', { bin: 'definitely-not-a-cli-xyz-' + Date.now() });
  assert(missing && /MISSING CLI/.test(missing), 'missing rail must produce the honest line');
  assert(/npm i -g/.test(missing), 'the line must name the install command');
  const present = pf.checkRailCli(process.execPath.replace(/\\/g, '/'), {});
  // node --version is not a rail; the missing case above is the law. Assert
  // real claude presence only where installed (no false green on CI):
  if (process.env.PIPELINE_CLI_TEST_PRESENT === '1') {
    const cli = process.env.PIPELINE_CLI || 'claude';
    assert(pf.checkRailCli(cli) === null, `installed ${cli} must pass preflight`);
  }
  const flow = src('scripts/flow.mjs');
  const agent = src('scripts/run-agent.mjs');
  assert(flow.includes('checkRailCli(') && flow.includes('__railPreflighted'), 'flow checks before the first hop, once');
  assert(agent.includes('missingCliMessage('), 'direct hop ENOENT is translated');
  assert(!flow.includes('npm i -g claude') && !agent.includes('execSync'), 'no silent auto-install');
});

// ST-31 DESIGN REVIEW HOP (master 26.11): source-agnostic screen map BEFORE
// the planner — cheap skeleton (zero tokens), one screen, one artifact.
await exhibit('ST-31', 'design review: source-agnostic skeleton + one-screen role + map artifact', async () => {
  const sk = src('scripts/screen-skeleton.mjs');
  const role = src('agents/design-reviewer.md');
  const drv = src('scripts/design-review.mjs');
  assert(!/stitch|figma/i.test(sk), 'skeleton parser must be vendor-agnostic (by file type)');
  assert(/NO IMAGE/.test(sk) && /\.\(png\|jpe\?g\|webp\)/.test(sk), 'image is required source of truth');
  assert(/<!--/.test(sk) && /12000/.test(sk), 'zones extracted via markup comments, hard cap present');
  assert(/ONE SCREEN PER HOP/.test(role), 'one screen per hop law');
  assert(/\[Reuse \| New \| Variant\]/.test(role), 'component map classification');
  assert(/docs\/design-decomposition/.test(role) && /KNOWLEDGE GAP/.test(role), 'one artifact + honest gaps');
  assert(drv.includes('screen-skeleton.mjs') && drv.includes('design-reviewer'), 'driver wires digest -> hop');
  const tbl = src('agents-pipeline.yaml');
  assert(/design-reviewer:/.test(tbl), 'model table has the role');
});

// ST-32 COMMITTER / PRE-DELETED PATHS (combat 27.11): a human `git rm` at
// the diff gate must not break the committer's git add (pathspec gone).
await exhibit('ST-32', 'committer tolerates human-prestaged deletions (no pathspec crash)', () => {
  const f = src('scripts/flow.mjs');
  assert(f.includes('--diff-filter=D'), 'staged deletions are detected from git');
  assert(f.includes('already staged deletion'), 'the skip is explicit and visible');
  assert(f.includes('is missing and not a staged deletion'), 'missing-but-unstaged files still hard-stop');
  assert(!/git\", \[\"add\", \.\.\.add\]/.test(f), 'blind git add ...add removed');
});

// ST-33 SANDBOX-EXCLUDE LAW (master 24.11, build 27.11): work/<x> sandboxes
// must not enter the test assembly. Passport records it, drift-check verifies.
await exhibit('ST-33', 'sandbox-exclude: passport hyphen key readable + test config excludes work/**', async () => {
  const { getProfile } = await import(pathToFileURL(join(KIT, 'scripts', 'profile.mjs')).href);
  const { checkSandboxExclude } = await import(pathToFileURL(join(KIT, 'scripts', 'sandbox-exclude.mjs')).href);
  const fsT = { readFileSync, existsSync: ex, join };
  // (a) passport hyphen keys are readable (was a KNOWLEDGE GAP on Numbers)
  const a = mkdtempSync(join(tmpdir(), 'sxe-a-'));
  mkdirSync2(join(a, 'docs'));
  wf(join(a, 'docs', 'factory-profile.md'), '---\nschema: 1\ntest-exclude: work/**\ntest-targeted: npx vitest run $FILES\nui-libs: recharts\n---\n');
  const pa = getProfile(a, fsT);
  assert(pa['test-exclude'] === 'work/**', 'hyphenated passport key test-exclude was dropped');
  assert(pa['test-targeted'] === 'npx vitest run $FILES' && pa['ui-libs'] === 'recharts', 'other hyphen keys still dropped');
  // (b) fresh project, no sandboxes -> honest pass
  const b = mkdtempSync(join(tmpdir(), 'sxe-b-'));
  const rb = checkSandboxExclude(b, fsT);
  assert(rb.ok, 'no work/ dir must pass');
  // (c) work/ exists, no exclusion -> failure with the exact law hint
  const c = mkdtempSync(join(tmpdir(), 'sxe-c-'));
  mkdirSync2(join(c, 'work'));
  const rc = checkSandboxExclude(c, fsT);
  assert(!rc.ok && /work\/\*\*/.test(rc.note), 'unexcluded sandbox must fail honestly');
  // (d) config excludes work/** + passport declares it -> pass
  const d = mkdtempSync(join(tmpdir(), 'sxe-d-'));
  mkdirSync2(join(d, 'work')); mkdirSync2(join(d, 'docs'));
  wf(join(d, 'vite.config.ts'), 'export default { test: { exclude: ["work/**"] } };');
  wf(join(d, 'docs', 'factory-profile.md'), '---\ntest-exclude: work/**\n---\n');
  const rd = checkSandboxExclude(d, fsT);
  assert(rd.ok, `excluded sandbox must pass: ${rd.note}`);
  // (e) drift-check + AGENTS.md two-way binding
  assert(src('scripts/check-agents-md.mjs').includes('sandbox-exclude'), 'drift check not wired');
  assert(/<!--check:\s*sandbox-exclude\s*-->/.test(src('AGENTS.md')), 'AGENTS.md marker missing');
});

// ST-34 TARGETED TESTER HOP (master 27.11): the TESTER itself must run only
// the tests mapped from the developer's changed files, not the full suite.
await exhibit('ST-34', 'targeted tester: hop receives changed-file gate, full suite stays nightly', async () => {
  const { buildTestGate } = await import(pathToFileURL(join(KIT, 'scripts', 'test-gate.mjs')).href);
  const profile = { test: 'pnpm test', 'test-targeted': 'pnpm vitest run $FILES' };
  // (a) one changed source file -> targeted command with its mapped tests
  const a = buildTestGate(profile, ['src/shared/ui/atoms/ComboChart.tsx']);
  assert(a.cmd && /vitest run/.test(a.cmd) && /ComboChart.test/.test(a.cmd), 'changed file must produce a targeted command');
  assert(a.targeted === true, 'gate must be marked targeted (trace fact)');
  // (b) structural change -> honest full-gate fallback
  const b = buildTestGate(profile, ['package.json']);
  assert(!b.cmd && !b.targeted, 'structural change falls back to full gate');
  // (c) no template -> honest full-gate fallback, never a fake command
  const c = buildTestGate({ test: 'pnpm test' }, ['src/a.ts']);
  assert(!c.cmd && !c.targeted, 'no template = full gate');
  // (d) flow wires the command into the TESTER hop; contract honours it
  assert(src('scripts/flow.mjs').includes('PIPELINE_TEST_CMD'), 'flow does not pass the gate to the tester hop');
  assert(src('agents/tester.md').includes('PIPELINE_TEST_CMD'), 'tester contract ignores the gate');
  assert(/Bash\(pnpm vitest:\*\)/.test(src('agents/tester.md')), 'tester tool wall blocks the targeted runner');
});

// ST-36 EVAL:RUN-ALL (master 27.11, Phase-4 easy #1): one command, one
// honest verdict. Tests cross ONLY the agreed seam: runAll(runner, checks)
// and the CLI with an injected runner adapter. No internals touched.
await exhibit('ST-36', 'eval-all: one CLI, honest aggregate verdict (skip is not a failure)', async () => {
  const { runAll } = await import(pathToFileURL(join(KIT, 'scripts', 'eval-all.mjs')).href);
  const checks = [
    { id: 'self-tests', args: ['scripts/self-tests.mjs'] },
    { id: 'doctor', args: ['scripts/doctor.mjs', '--fail-on-error'] },
    { id: 'adlc', args: ['scripts/adlc.mjs'] },
    { id: 'golden', args: ['scripts/eval.mjs', 'evals/golden-x.md'], skip: true },
  ];
  const greenRunner = () => ({ status: 0, stdout: 'ok\n', stderr: '' });
  // (a) all executable checks green + one declared skip -> ok, exit 0
  const a = runAll(greenRunner, checks);
  assert(a.ok === true && a.exit === 0, 'all green must yield ok=true and exit 0');
  assert(a.checks.find((c) => c.id === 'golden').status === 'skip', 'declared skip must stay a skip');
  assert(/eval-all:/.test(a.summary), 'summary must be one honest line');
  // (b) any non-zero check -> fail, exit 1, the failing check NAMED
  const redRunner = (cmd, args) => args.some((a) => a.endsWith('doctor.mjs'))
    ? { status: 1, stdout: '', stderr: 'drift detected' }
    : { status: 0, stdout: 'ok\n', stderr: '' };
  const b = runAll(redRunner, checks);
  assert(b.ok === false && b.exit === 1, 'a red check must fail the aggregate');
  assert(/doctor/.test(b.summary), 'summary must name the failing check');
  // (c) CLI with an injected runner adapter — the real external seam
  const dir = mkdtempSync(join(tmpdir(), 'evalall-'));
  wf(join(dir, 'green.mjs'), 'export default function(){ return { status: 0, stdout: "ok", stderr: "" }; }\n');
  wf(join(dir, 'red.mjs'), 'export default function(){ return { status: 1, stdout: "", stderr: "boom" }; }\n');
  const cli = (file) => ss(process.execPath, ['scripts/eval-all.mjs', '--runner', join(dir, file)], { cwd: KIT, encoding: 'utf8' });
  const cg = cli('green.mjs');
  assert(cg.status === 0 && /eval-all:/.test(cg.stdout), `CLI green: ${cg.status} ${cg.stdout}`);
  const cr = cli('red.mjs');
  assert(cr.status === 1 && /FAIL/.test(cr.stdout + cr.stderr), `CLI red: ${cr.status} ${cr.stdout}${cr.stderr}`);
});

// ST-37 CLOSED-CLASS HOP FAILURE (master 27.11): a failed hop whose circle
// later succeeded through resume/PASS is INFO, not ERROR. Tests cross ONLY
// the agreed seam: classifyHopFailure(failure, runs), literal runs, no FS.
await exhibit('ST-37', 'doctor: closed hop failures become info; open ones stay error', async () => {
  const { classifyHopFailure } = await import(pathToFileURL(join(KIT, 'scripts', 'closed-failures.mjs')).href);
  const failed = { rid: '2026-11-25T14-15-00__biometrics', name: 'biometrics', role: 'developer', exit: 1 };
  // (a) same name, LATER run, same role green -> closed -> info
  const closedRuns = [
    { rid: failed.rid, name: 'biometrics', events: [{ event: 'hop_end', role: 'developer', exit: 1 }] },
    { rid: '2026-11-25T16-00-00__resume-biometrics', name: 'resume-biometrics', events: [{ event: 'hop_end', role: 'developer', exit: 0 }] },
  ];
  const a = classifyHopFailure(failed, closedRuns);
  assert(a.sev === 'info', 'a later successful resume must close the failure (info)');
  assert(/closed/i.test(a.note), 'the closing proof must be named');
  // (b) no later success -> still error
  const openRuns = [{ rid: failed.rid, name: 'biometrics', events: [{ event: 'hop_end', role: 'developer', exit: 1 }] }];
  const b = classifyHopFailure(failed, openRuns);
  assert(b.sev === 'error', 'an unclosed hop failure must stay error');
  // (c) earlier success does NOT close it (time direction matters)
  const earlierRuns = [
    { rid: '2026-11-25T13-00-00__biometrics', name: 'biometrics', events: [{ event: 'hop_end', role: 'developer', exit: 0 }] },
    ...openRuns,
  ];
  const c = classifyHopFailure(failed, earlierRuns);
  assert(c.sev === 'error', 'an earlier success cannot close a later failure');
});

// ST-38 TOOL AUDIT JOURNAL (master 27.11, Phase-4 2.8): post-hop transcript
// -> rows of tool calls (allowed/error) at the agreed pure seam. No FS in
// the function; CLI uses a literal transcript adapter.
await exhibit('ST-38', 'tool-journal: tool_use/denied rows from transcript, non-tool rows ignored', async () => {
  const { auditTools, journalFromTranscript } = await import(pathToFileURL(join(KIT, 'scripts', 'tool-journal.mjs')).href);
  const literal = [
    { type: 'queue-operation', operation: 'enqueue' },
    { type: 'assistant', message: { content: [{ type: 'tool_use', id: 'u1', name: 'Bash', input: { command: 'pnpm lint' } }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'u1', is_error: true, content: 'permission denied' }] } },
    { type: 'assistant', message: { content: [{ type: 'tool_use', id: 'u2', name: 'Read', input: { file_path: 'src/a.ts' } }] } },
  ];
  const a = auditTools(literal, { role: 'tester' });
  assert(a.rows.length === 3, 'two tool_use + one is_error = three rows; non-tool rows ignored');
  assert(a.rows[0].kind === 'allowed' && a.rows[0].tool === 'Bash', 'tool_use -> allowed row with tool name');
  assert(a.rows[1].kind === 'error' && a.rows[1].tool_use_id === 'u1', 'tool_result is_error -> linked error row');
  assert(a.summary.allowed === 2 && a.summary.errors === 1, 'summary counts are honest');
  assert(!/pnpm lint/.test(JSON.stringify(a.rows[1])), 'no leaked raw input into error row');
  // CLI adapter: literal JSONL -> output file
  const dir = mkdtempSync(join(tmpdir(), 'toolj-'));
  const inp = join(dir, 'transcript.jsonl');
  const out = join(dir, 'tools.jsonl');
  wf(inp, literal.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const cli = ss(process.execPath, ['scripts/tool-journal.mjs', inp, out], { cwd: KIT, encoding: 'utf8' });
  assert(cli.status === 0, `tool-journal CLI failed: ${cli.stderr}`);
  const lines = readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  assert(lines.length === 3, 'CLI wrote all three rows to tools.jsonl');
  // wiring: run-agent calls the journal when a transcript exists
  assert(src('scripts/run-agent.mjs').includes('tool-journal'), 'run-agent does not produce the journal');
});

// ST-39 TOOLS_USED PROPERTY (master 27.11): trace hop_end carries the
// tools the agent really called in that hop. Pure seam: toolsUsed(rows).
await exhibit('ST-39', 'trace: hop_end carries tools_used from the journal', async () => {
  const { toolsUsed } = await import(pathToFileURL(join(KIT, 'scripts', 'tool-journal.mjs')).href);
  const rows = [
    { kind: 'allowed', tool: 'Bash' },
    { kind: 'allowed', tool: 'Read' },
    { kind: 'error', tool: 'Bash' },
    { kind: 'allowed', tool: 'Read' },
  ];
  assert(JSON.stringify(toolsUsed(rows)) === JSON.stringify(['Bash','Read']), 'unique sorted tool names, errors included');
  assert(src('scripts/run-agent.mjs').includes('tools_used'), 'run-agent does not emit tools_used on hop_end');
  assert(src('scripts/trace.mjs').includes('tools_used'), 'trace show does not render tools_used');
});

// ST-40 CONTEXT HYGIENE OFFLOAD (master 27.11, Phase-4 2.6): big external
// context -> head+tail+path, so the model never swallows 20K tokens of input
// at once. Pure seam: offloadContent(text, opts).
await exhibit('ST-40', 'context hygiene: >20K context offloaded to file, small stays inline', async () => {
  const { offloadContent, estimateTokens } = await import(pathToFileURL(join(KIT, 'scripts', 'context-hygiene.mjs')).href);
  assert(estimateTokens('a'.repeat(4000)) === 1000, 'honest chars/4 token estimate');
  const small = offloadContent('short context', { maxTokens: 20 });
  assert(!small.offloaded && small.text === 'short context', 'small content stays inline');
  const body = 'HEAD_MARK ' + 'x'.repeat(120000) + ' TAIL_MARK';
  const big = offloadContent(body, { maxTokens: 20, label: 'task' });
  assert(big.offloaded, 'big content offloaded');
  assert(big.text.includes('HEAD_MARK') && big.text.includes('TAIL_MARK'), 'head+tail kept');
  assert(big.text.includes('task') && /OFFLOAD/.test(big.text), 'label and OFFLOAD marker present');
  assert(big.text.length < body.length / 100, 'returned text is a digest, not the full body');
  assert(big.fullChars === body.length, 'original size reported honestly');
  assert(src('scripts/run-agent.mjs').includes('offloadContent'), 'run-agent does not apply the offload gate');
});

// ST-41 WINDOW TELEMETRY (master 27.11): hop context-window use is measured
// honestly and warns BEFORE a death. Pure seam: windowUsage(usage).
await exhibit('ST-41', 'window telemetry: input+cache counted, pct honest, warn threshold', async () => {
  const { windowUsage } = await import(pathToFileURL(join(KIT, 'scripts', 'context-hygiene.mjs')).href);
  const a = windowUsage({ input_tokens: 30194, cache_read: 163840 }, { window: 200000 });
  assert(a.used === 194034, 'input + cache_read counted, not just input');
  assert(Math.abs(a.pct - 0.97017) < 0.001, 'pct of window is honest');
  assert(a.warn === true, 'near-full window warns before the hop dies');
  const b = windowUsage({ input_tokens: 1000, cache_read: 0 }, { window: 200000 });
  assert(b.warn === false && b.pct < 0.01, 'small usage does not warn');
  assert(src('scripts/run-agent.mjs').includes('window_usage'), 'run-agent does not emit window telemetry');
});

// ST-42 / ST-43 UI CONSOLE (Stage 1 Observe, ADR-0009/0010). scripts/ui.mjs
// is a zero-dep single-file HTTP server with fully inlined HTML/CSS/JS.
// ST-42 proves the source laws + the honest empty state; ST-43 proves live
// trace -> hops/ledger/stats + the ONE write the console owns: the human
// gate answer file (.pipeline/gates/<run>.answer, byte-exact 'Y\n').
// ADR-0010 forbids agents running the console interactively — these exhibits
// spawn it on an EPHEMERAL port (UI_PORT=0) and kill it in finally.
// Placement: both exhibits sit BEFORE the summary block so the tally counts them.
// ------------------------------------------------------------------
const httpl = await import('node:http');
// startUi: spawn ui.mjs on an ephemeral port in the given base; resolves when
// the honest listen line prints the ACTUAL bound port.
const startUi = (base, env = {}) => new Promise((resolve, reject) => {
  const p = spawn(process.execPath, [join(KIT, 'scripts', 'ui.mjs')], {
    cwd: base,
    env: { ...process.env, UI_PORT: '0', PIPELINE_TRACE_BASE: base, PIPELINE_BUDGET_USD: '', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let out = '';
  const timer = setTimeout(() => { p.kill(); reject(new Error('ui start timeout: ' + out)); }, 5000);
  p.stdout.on('data', (d) => {
    out += d.toString();
    const m = out.match(/http:\/\/127\.0\.0\.1:(\d+)/);
    if (m) { clearTimeout(timer); resolve({ p, port: Number(m[1]), out }); }
  });
  p.on('exit', (code) => { clearTimeout(timer); reject(new Error('ui exited ' + code + ': ' + out)); });
});
// httpGet / httpPost: tiny zero-dep probe returning {status, headers, body}.
const httpGet = (port, path) => new Promise((resolve, reject) => {
  const req = httpl.request({ host: '127.0.0.1', port, path, method: 'GET' }, (res) => {
    let b = '';
    res.on('data', (d) => { b += d.toString(); });
    res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: b }));
  });
  req.on('error', reject);
  req.end();
});
const httpPost = (port, path, body) => new Promise((resolve, reject) => {
  const data = JSON.stringify(body);
  const req = httpl.request({ host: '127.0.0.1', port, path, method: 'POST',
    headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } }, (res) => {
    let b = '';
    res.on('data', (d) => { b += d.toString(); });
    res.on('end', () => resolve({ status: res.statusCode, body: b }));
  });
  req.on('error', reject);
  req.write(data);
  req.end();
});

await exhibit('ST-42', 'ui console: embedded HTML, zero-dep server, honest empty state', async () => {
  if (process.platform === 'win32') throw new Error('SKIP (win32): ephemeral-port spawn verified on POSIX runs');
  // source laws: zero npm deps, one file, embedded doc, no external assets
  const s = src('scripts/ui.mjs');
  assert(!/from\s+'(?!node:)/.test(s), 'zero-dep law: a non-node import reached ui.mjs');
  assert(!/require\s*\(/.test(s), 'zero-dep law: require() in ui.mjs');
  assert(s.includes('<!doctype html>'), 'embedded HTML lost');
  assert(!/<script[^>]+src=/.test(s), 'external <script src> found');
  assert(!/<link[^>]+href=/.test(s), 'external <link href> found');
  assert(!/@import\s+url\(/.test(s), '@import url() found');
  assert(s.includes('process.env.UI_PORT') && s.includes('1921') && s.includes('127.0.0.1') && s.includes('EADDRINUSE'), 'port/loopback/EADDRINUSE laws lost');
  // boot on an ephemeral port in an EMPTY base
  const base = mkdtempSync(join(tmpdir(), 'ui30-'));
  const h = await startUi(base);
  try {
    const home = await httpGet(h.port, '/');
    assert(home.status === 200, 'GET / not 200, got ' + home.status);
    assert(String(home.headers['content-type']).includes('text/html'), 'content-type not text/html');
    for (const piece of ['<!doctype html', 'id="hop-list"', 'id="trace-lines"', 'id="btn-approve"', 'AUTO-SCROLL'])
      assert(home.body.includes(piece), 'embedded doc missing ' + piece);
    // honest empty state: no .pipeline anywhere
    const st = JSON.parse((await httpGet(h.port, '/api/state')).body);
    assert(st.run === null, 'no-run state must be null, got ' + JSON.stringify(st.run));
    assert(st.budget.value === 'unlimited' && st.budget.delta === 'NO CAP', 'unset cap must be unlimited (ADR-0004)');
    assert(st.stats.runsToday === 0, 'empty base must count 0 runs today');
    const emptyRoles = st.hops.map((x) => x.role).join(',');
    assert(st.hops.length === 5 && emptyRoles === 'planner,developer,tester,reviewer,committer' &&
      st.hops.every((x) => x.status === 'queued'),
      '5 honest queued hop slots (reviewer included) expected, got ' + emptyRoles);
    const tr = JSON.parse((await httpGet(h.port, '/api/trace')).body);
    assert(tr.run === null && tr.lines.length === 0 && tr.total === 0, 'trace empty state not honest');
    assert((await httpGet(h.port, '/api/report?name=nope')).status === 400, 'unknown report name must 400');
    assert((await httpGet(h.port, '/nope')).status === 404, 'unknown path must 404');
  } finally {
    h.p.kill('SIGTERM');
  }
});

await exhibit('ST-43', 'ui console: live trace + hop timeline + gate answer file', async () => {
  if (process.platform === 'win32') throw new Error('SKIP (win32): ephemeral-port spawn verified on POSIX runs');
  // fixture: one run, 6 real-shape events, timestamps pinned to NOW (UTC
  // day/month must match or today/monthCost would honestly be 0)
  const base = mkdtempSync(join(tmpdir(), 'ui31-'));
  const rid = '2026-11-27T18-00-00__ui-console-st';
  const now = Date.now();
  const evs = [
    { event: 'circle_start', name: 'x' },
    { event: 'hop_start', role: 'planner', model: 'kimi', cwd: base, branch: 'feat/x' },
    { event: 'hop_end', role: 'planner', model: 'kimi', exit: 0, duration_ms: 1200, artifact: 'docs/plans/x-plan.md' },
    { event: 'hop_usage', role: 'planner', model: 'kimi', msgs: 3, input_tokens: 100, output_tokens: 50, cache_read: 0, cost_usd: 0.25, source: 'stdout' },
    { event: 'gate', gate: 'plan', result: 'Y' },
    { event: 'verdict', result: 'PASS' },
  ].map((e, i) => JSON.stringify({ ts: new Date(now + i * 1000).toISOString(), ...e }));
  mkdirSync2(join(base, '.pipeline', 'runs', rid, 'logs'), { recursive: true });
  wf(join(base, '.pipeline', 'runs', rid, 'trace.jsonl'), evs.join('\n') + '\n');
  wf(join(base, '.pipeline', 'runs', rid, 'logs', 'planner-tail.log'), 'tail line\n');
  wf(join(base, '.pipeline', 'diagnosis-report.md'), 'diagnosis fixture\n');
  const h = await startUi(base);
  try {
    // 1) state: run, planner hop complete+tail+tools, others queued, ledger
    const st = JSON.parse((await httpGet(h.port, '/api/state')).body);
    assert(st.run === rid, 'latest run must win, got ' + st.run);
    const planner = st.hops[0];
    assert(planner.role === 'planner' && planner.status === 'complete' && planner.model === 'kimi', 'planner slot wrong: ' + JSON.stringify(planner));
    assert(planner.durationMs === 1200 && planner.artifact === 'docs/plans/x-plan.md', 'planner duration/artifact lost');
    assert(planner.tail && planner.tail.includes('tail line'), 'planner tail log lost');
    assert(Array.isArray(planner.tools) && planner.tools.length > 0, 'allowed tools (capability, from agents/<role>.md) lost');
    for (const hp of st.hops.slice(1)) assert(hp.status === 'queued', 'non-started role must be queued, got ' + hp.status);
    assert(st.stats.runsToday === 1 && st.stats.errors === 0, 'daily stats wrong: ' + JSON.stringify(st.stats));
    assert(st.monthCost.usd === 0.25, 'month cost must sum hop_usage, got ' + st.monthCost.usd);
    assert(st.budget.value === 'unlimited', 'unset cap must stay unlimited');
    // 2) trace pagination
    const tr = JSON.parse((await httpGet(h.port, '/api/trace')).body);
    assert(tr.total === 6 && tr.next === 6 && tr.lines.length === 6 && tr.lines[0].event === 'circle_start', 'trace shape wrong: ' + JSON.stringify({ total: tr.total, next: tr.next }));
    const tr2 = JSON.parse((await httpGet(h.port, '/api/trace?since=4')).body);
    assert(tr2.lines.length === 2 && tr2.lines[0].event === 'gate', '?since=4 must slice to the last 2 events');
    // 3) the ONE write: gate answer file, byte-exact
    const g = await httpPost(h.port, '/api/gate', { answer: 'Y' });
    assert(g.status === 200, 'gate POST must 200, got ' + g.status + ' ' + g.body);
    const ansPath = join(base, '.pipeline', 'gates', rid + '.answer');
    assert(ex(ansPath) && readFileSync(ansPath, 'utf8') === 'Y\n', 'answer file must exist and read exactly Y+newline');
    const st2 = JSON.parse((await httpGet(h.port, '/api/state')).body);
    assert(st2.gate.answer === 'Y' && st2.gate.answerPath === '.pipeline/gates/' + rid + '.answer', 'gate answer not surfaced back');
    // 4) walls: bad answer 400, traversal 400 (and nothing written), unknown run 404
    assert((await httpPost(h.port, '/api/gate', { answer: 'X' })).status === 400, 'answer must be exactly Y or N');
    assert((await httpPost(h.port, '/api/gate', { run: '../../etc', answer: 'Y' })).status === 400, 'path traversal must 400');
    assert((await httpPost(h.port, '/api/gate', { run: 'nope', answer: 'Y' })).status === 404, 'unknown run must 404');
    const gatesNow = readdirSync(join(base, '.pipeline', 'gates'));
    assert(gatesNow.length === 1 && gatesNow[0] === rid + '.answer', 'traversal attempt must not create any answer file');
    // 5) report drawer
    const rp = JSON.parse((await httpGet(h.port, '/api/report?name=diagnosis')).body);
    assert(rp.exists === true && rp.text.includes('diagnosis fixture'), 'diagnosis report not served');
  } finally {
    h.p.kill('SIGTERM');
  }
});

// ------------------------------------------------------------------
// ST-48 JOURNAL PATH (B1, 27.11): the run directory has ONE resolver,
// trace.runDir(id); the tool journal lands at
// <base>/.pipeline/runs/<rid>/tools.jsonl even from a foreign cwd, and
// run-agent never re-joins the trace base by hand.
// ------------------------------------------------------------------
await exhibit('ST-48', 'journal path: runDir is the only resolver, tools.jsonl lands in <base>/.pipeline/runs/<rid>', async () => {
  const traceMod = await import(pathToFileURL(join(KIT, 'scripts', 'trace.mjs')).href);
  const { appendJournal } = await import(pathToFileURL(join(KIT, 'scripts', 'tool-journal.mjs')).href);
  const baseWas = process.env.PIPELINE_TRACE_BASE;
  const base = mkdtempSync(join(tmpdir(), 'st48-'));
  process.env.PIPELINE_TRACE_BASE = base;
  let rid = null;
  try {
    // resolver law: one shape, <base>/.pipeline/runs/<rid>
    const expected = join(base, '.pipeline', 'runs', 'RID');
    assert(traceMod.runDir('RID') === expected, `runDir must be <base>/.pipeline/runs/<id>, got ${traceMod.runDir('RID')}`);
    // behavioural: journal lands in the resolved dir, any cwd
    rid = 'st48-journal';
    mkdirSync2(traceMod.runDir(rid), { recursive: true });
    const n = appendJournal(traceMod.runDir(rid), [{ kind: 'allowed', tool: 'Read' }]);
    assert(n === 1, 'appendJournal must return the row count');
    const jp = join(base, '.pipeline', 'runs', rid, 'tools.jsonl');
    assert(ex(jp), `tools.jsonl not at <base>/.pipeline/runs/<rid>: ${jp}`);
    assert(readFileSync(jp, 'utf8').includes('"tool":"Read"'), 'journal row lost');
    // "from any cwd": a brand-new node process, foreign cwd, same env var
    const other = mkdtempSync(join(tmpdir(), 'st48-cwd-'));
    const code = `import("${pathToFileURL(join(KIT, 'scripts', 'trace.mjs')).href}").then(m=>console.log(m.runDir("RID")))`;
    const r = ss(process.execPath, ['--input-type=module', '-e', code],
      { cwd: other, env: { ...process.env, PIPELINE_TRACE_BASE: base }, encoding: 'utf8' });
    assert(r.status === 0, `foreign-cwd resolver failed: ${r.stderr}`);
    assert(r.stdout.trim() === expected, `foreign cwd must resolve the same dir, got ${r.stdout.trim()}`);
    rmSync(other, { recursive: true, force: true });
    // source law: run-agent resolves through the seam, never hand-joins
    const ra = src('scripts/run-agent.mjs');
    assert(ra.includes('appendJournal(runDir(RID)'), 'run-agent does not write the journal through trace.runDir');
    assert(!/appendJournal\(\s*path\.join\(/.test(ra), 'run-agent still hand-joins the base for the journal');
  } finally {
    if (baseWas === undefined) delete process.env.PIPELINE_TRACE_BASE;
    else process.env.PIPELINE_TRACE_BASE = baseWas;
    if (rid) rmSync(join(base, '.pipeline'), { recursive: true, force: true });
    rmSync(base, { recursive: true, force: true });
  }
  assert(!ex(base), 'temp trace base must be removed in finally');
});

// ------------------------------------------------------------------
// ST-49 TARGETED VERDICT PATH (B2, 27.11): the targeted gate is really
// selected for changed code, and a BROKEN verifier is a hard stop
// (exit 2), never a silent "targeted skipped" that still PASSes.
// ------------------------------------------------------------------
await exhibit('ST-49', 'targeted verdict: changed file -> targeted test cmd; broken verifier -> exit 2 hard stop', async () => {
  const s = src('scripts/flow.mjs');
  assert(s.includes('verdict_verifier_broken'), 'broken-verifier trace event lost');
  const fn = extractVerifyVerdict(s);
  const getProfileMod = await import(pathToFileURL(join(KIT, 'scripts', 'profile.mjs')).href);
  const changedTestsMod = await import(pathToFileURL(join(KIT, 'scripts', 'changed-tests.mjs')).href);
  // passport fixture: full `test` would exit 9 (must NOT run); the targeted
  // template exits 0 on the mapped files; other gates are green.
  const d = mkdtempSync(join(tmpdir(), 'st49-'));
  mkdirSync2(join(d, 'docs'), { recursive: true });
  wf(join(d, 'docs', 'factory-profile.md'), `---\n` +
    `test: node -e "process.exit(9)"\n` +
    `test-targeted: node -e "process.exit(0)" $FILES\n` +
    `lint: node -e "process.exit(0)"\n` +
    `typecheck: node -e "process.exit(0)"\n` +
    `build: node -e "process.exit(0)"\n` +
    `---\n`);
  // recording spawnSync: deterministic git answers (fork point develop,
  // merged diff src/a.ts, no untracked files), every non-git call recorded.
  let calls = [];
  const recorder = (cmd, args = [], opts = {}) => {
    if (cmd === 'git') {
      const a = args.join(' ');
      if (a.startsWith('rev-parse')) return { status: 0, stdout: Buffer.from('develop\n') };
      if (a.startsWith('merge-base')) return { status: 0, stdout: Buffer.from('mb123\n') };
      if (a.startsWith('diff')) return { status: 0, stdout: Buffer.from('src/a.ts\n') };
      return { status: 0, stdout: Buffer.from(''), stderr: Buffer.from('') };
    }
    calls.push(String(cmd));
    return { status: 0, stdout: Buffer.from(''), stderr: Buffer.from('') };
  };
  const mkFn = (changedTestsDep) => new Function('getProfile', 'spawnSync', 'trace', 'changedTests', 'process', 'exit',
    fn.replace('function verifyVerdict', 'var verifyVerdict = function verifyVerdict') + ';\nreturn verifyVerdict;')(
    (root) => getProfileMod.getProfile(root), recorder, { ev: () => {} },
    changedTestsDep, process, (code, msg) => { throw new Error(`exit(${code}): ${msg || ''}`); });
  // a) targeted selection: the mapped test file runs, the full suite does not
  const v = mkFn(changedTestsMod)(d, 'r49');
  const t = v.results.find((r) => r.gate === 'test');
  assert(t && t.cmd.includes('src/a.test.ts'), `targeted test not selected: ${JSON.stringify(v.results)}`);
  assert(!t.cmd.includes('process.exit(9)'), 'the FULL suite replaced the targeted run - silent skip');
  assert(v.ok === true, `targeted run must stay green: ${JSON.stringify(v.results)}`);
  assert(calls.some((c) => c.includes('src/a.test.ts')), 'the targeted command was never executed');
  assert(!JSON.stringify(v).includes('changedTests is not defined'), 'unbound-module text leaked into the verdict');
  // b) broken module -> hard stop (exit 2), never a PASS with a skip note
  let broken = null;
  try { mkFn({})(d, 'r49b'); }
  catch (e) { broken = e.message || String(e); }
  assert(broken, 'a broken verifier must throw (exit 2), not return a verdict');
  assert(broken.includes('exit(2)'), `broken verifier must exit(2), got: ${broken}`);
  assert(broken.includes('VERDICT VERIFIER BROKEN'), `hard-stop banner lost: ${broken}`);
  // c) the hard-stop path leaves its trace receipt
  const seen = [];
  try {
    new Function('getProfile', 'spawnSync', 'trace', 'changedTests', 'process', 'exit',
      fn.replace('function verifyVerdict', 'var verifyVerdict = function verifyVerdict') + ';\nreturn verifyVerdict;')(
      (root) => getProfileMod.getProfile(root), recorder, { ev: (rid2, e) => seen.push(e.event) },
      {}, process, () => { throw new Error('STOP'); })(d, 'r49c');
  } catch { /* exit thrown - expected */ }
  assert(seen.includes('verdict_verifier_broken'), 'verdict_verifier_broken trace event not emitted on the broken path');
  rmSync(d, { recursive: true, force: true });
});

// ------------------------------------------------------------------
// ST-50 ISOLATED VERIFICATION BASE + TAG LAW (B3, 27.11): verification
// debris is minted only under an isolated PIPELINE_TRACE_BASE (removed in
// finally), a one-character run tag is refused at the source, and the
// production .pipeline/runs gains nothing.
// ------------------------------------------------------------------
await exhibit('ST-50', 'trace base law: 1-char tag refused, runs isolated under PIPELINE_TRACE_BASE, prod base untouched', async () => {
  if (SKIP) throw new Error('SKIP (win32): run-agent spawn verified on POSIX runs');
  const traceMod = await import(pathToFileURL(join(KIT, 'scripts', 'trace.mjs')).href);
  const baseWas = process.env.PIPELINE_TRACE_BASE;
  const baseA = mkdtempSync(join(tmpdir(), 'st50a-'));
  const baseB = mkdtempSync(join(tmpdir(), 'st50b-'));
  const kitRuns = join(KIT, '.pipeline', 'runs');
  const kitRunsBefore = ex(kitRuns) ? readdirSync(kitRuns).length : 0;
  process.env.PIPELINE_TRACE_BASE = baseA;
  try {
    // a) tag law: a one-character tag is debris, refused before anything is created
    let threw = null;
    try { traceMod.newRun('x'); } catch (e) { threw = e.message || String(e); }
    assert(threw && /too short|run tag/i.test(threw), `1-char tag must be refused, got: ${threw}`);
    assert(!ex(join(baseA, '.pipeline')), 'a refused tag must not create anything');
    // b) a real run minted under the temp base writes ONLY there
    const rid = traceMod.newRun('st50-verify');
    assert(ex(join(baseA, '.pipeline', 'runs', rid, 'trace.jsonl')), `run trace not under the temp base: ${rid}`);
    assert(!ex(join(kitRuns, rid)), 'production .pipeline/runs must not gain the isolated run');
    // c) behavioural isolation: a direct hop run is minted under ITS base
    const root = makeSandbox('copilot', COPILOT_STUB);
    const ctl = spawnStubEnv(root);
    try {
      // WHY: blank the enclosing engine's PIPELINE_RUN_ID - an inherited
      // resume id would suppress the direct hop's own newRun() and break
      // the isolation law we are exhibiting.
      const r = await runAgent(root, { ...ctl.env, PIPELINE_TRACE_BASE: baseB, PIPELINE_RUN_ID: '' });
      assert(r.code === 0, `direct hop failed: ${r.out}`);
      const runsB = readdirSync(join(baseB, '.pipeline', 'runs')).filter((n) => n.endsWith('__direct-tester'));
      assert(runsB.length === 1, `one direct-tester run expected under baseB, got: ${JSON.stringify(runsB)}`);
      assert(ex(join(baseB, '.pipeline', 'runs', runsB[0], 'trace.jsonl')), 'direct run trace.jsonl lost');
      // a trace-base run must be minted under the base, never the hop cwd
      const hopCwdRuns = !ex(join(root, '.pipeline', 'runs')) ? [] : readdirSync(join(root, '.pipeline', 'runs'));
      assert(hopCwdRuns.every((n) => !n.endsWith('__direct-tester')), 'run leaked into the hop cwd');
    } finally {
      rmSync(root, { recursive: true, force: true });
      process.env.PIPELINE_TRACE_BASE = baseA;
    }
    // d) the kit's own production base gained nothing
    assert(!ex(kitRuns) ? kitRunsBefore === 0 : readdirSync(kitRuns).length === kitRunsBefore,
      'the kit production .pipeline/runs gained runs during this exhibit');
  } finally {
    if (baseWas === undefined) delete process.env.PIPELINE_TRACE_BASE;
    else process.env.PIPELINE_TRACE_BASE = baseWas;
    rmSync(baseA, { recursive: true, force: true });
    rmSync(baseB, { recursive: true, force: true });
  }
  assert(!ex(baseA) && !ex(baseB), 'both temp trace bases must be removed in finally');
});

// ------------------------------------------------------------------
// ST-54 OUTCOME EVENTS (2.5b.1): the trace learns the RESULT of a circle.
// Append-only writes, honest read-back, the human CLI seam, and the
// flow law: every gate N emits gate_denied from the SAME writer.
// ------------------------------------------------------------------
await exhibit('ST-54', 'outcome events: append-only write + read back; every gate N emits gate_denied', async () => {
  const traceMod = await import(pathToFileURL(join(KIT, 'scripts', 'trace.mjs')).href);
  const baseWas = process.env.PIPELINE_TRACE_BASE;
  const base = mkdtempSync(join(tmpdir(), 'st54-' + Date.now()));
  const kitRuns = join(KIT, '.pipeline', 'runs');
  const kitRunsBefore = ex(kitRuns) ? readdirSync(kitRuns).length : 0;
  process.env.PIPELINE_TRACE_BASE = base;
  let other = null;
  try {
    const rid = traceMod.newRun('st54-outcome');
    const tracePath = join(base, '.pipeline', 'runs', rid, 'trace.jsonl');
    // a) append-only: prior bytes are a prefix of the new bytes
    const before = readFileSync(tracePath, 'utf8');
    traceMod.outcome(rid, 'gate_denied', 'plan');
    const after = readFileSync(tracePath, 'utf8');
    assert(after.startsWith(before), 'outcome write must be append-only (prior bytes untouched)');
    // b) read-back: shape of the last row
    const rows0 = traceMod.outcomes(rid);
    const last = rows0[rows0.length - 1];
    assert(last.event === 'outcome' && last.kind === 'gate_denied' && last.run === rid && last.detail === 'plan',
      `read-back shape wrong: ${JSON.stringify(last)}`);
    assert(!Number.isNaN(Date.parse(last.ts)), `ts must parse: ${last.ts}`);
    // c) all kinds, in file order
    for (const k of traceMod.OUTCOME_KINDS) traceMod.outcome(rid, k, 'k:' + k);
    const kinds = traceMod.outcomes(rid).map((r) => r.kind);
    assert(JSON.stringify(kinds) === JSON.stringify(['gate_denied', 'gate_denied', 'pr_merged', 'reverted', 'adopted']),
      `kind order wrong: ${JSON.stringify(kinds)}`);
    // d) unknown kind throws AND writes nothing
    const snapBytes = readFileSync(tracePath, 'utf8');
    let threw = null;
    try { traceMod.outcome(rid, 'nope', 'x'); } catch (e) { threw = e.message || String(e); }
    assert(threw && /unknown kind/.test(threw), `unknown kind must throw before writing, got: ${threw}`);
    assert(readFileSync(tracePath, 'utf8') === snapBytes, 'a refused kind must write nothing');
    // e) human CLI seam from a foreign cwd, same trace base
    other = mkdtempSync(join(tmpdir(), 'st54cwd-' + Date.now()));
    const cli = (args) => ss(process.execPath, [join(KIT, 'scripts', 'trace.mjs'), ...args],
      { cwd: other, encoding: 'utf8', env: { ...process.env, PIPELINE_TRACE_BASE: base } });
    const rOk = cli(['outcome', 'pr_merged', rid, 'PR #123']);
    assert(rOk.status === 0 && rOk.stdout.includes(`outcome recorded: pr_merged -> ${rid}`), `CLI seam failed: ${rOk.stdout}${rOk.stderr}`);
    assert(traceMod.outcomes(rid).slice(-1)[0].detail === 'PR #123', 'CLI detail not read back');
    assert(cli(['outcome', 'not-a-kind', rid]).status !== 0, 'CLI unknown kind must exit non-zero');
    const typo = 'st54-typo-run';
    const rTypo = cli(['outcome', 'pr_merged', typo]);
    assert(rTypo.status !== 0, 'CLI unknown run must exit non-zero');
    assert(!ex(join(base, '.pipeline', 'runs', typo)), 'CLI must not mint .pipeline/runs/<typo> (A9)');
    // f) SOURCE LAW: one raw gate writer in flow.mjs, gateOutcome wired everywhere
    const flow = src('scripts/flow.mjs');
    assert((flow.match(/event: "gate"/g) || []).length === 1, 'flow has more than ONE raw gate writer (drift: a gate forgot the outcome)');
    assert(/event: "gate", gate, result: answer/.test(flow), 'the one gate write does not live in gateOutcome');
    assert(flow.includes('trace.outcome(rid, "gate_denied", gate)'), 'gateOutcome does not emit gate_denied');
    assert((flow.match(/gateOutcome\(/g) || []).length >= 5, 'gateOutcome definition + >= 4 call sites lost');
    // g) behavioural: Y = gate event only; N = gate + gate_denied outcome
    const fn = snap(flow, 'function gateOutcome(rid, gate, answer) {', '\n}');
    const seen = [];
    const gateOutcome = new Function('trace', `${fn}; return gateOutcome;`)({
      ev: (id, e) => seen.push(e),
      outcome: (id, kind, detail) => seen.push({ event: 'outcome', kind, run: id, detail }),
    });
    gateOutcome('r', 'plan', 'Y');
    assert(seen.length === 1 && seen[0].event === 'gate' && seen[0].result === 'Y', 'Y must emit ONLY the gate event');
    seen.length = 0;
    assert(gateOutcome('r', 'commit', 'N') === 'N', 'gateOutcome must return the answer');
    assert(seen.length === 2 && seen[0].event === 'gate' &&
      seen[1].event === 'outcome' && seen[1].kind === 'gate_denied' && seen[1].detail === 'commit',
      `N must emit gate + gate_denied, got: ${JSON.stringify(seen)}`);
  } finally {
    if (baseWas === undefined) delete process.env.PIPELINE_TRACE_BASE;
    else process.env.PIPELINE_TRACE_BASE = baseWas;
    rmSync(base, { recursive: true, force: true });
    if (other) rmSync(other, { recursive: true, force: true });
  }
  assert(!ex(base), 'st54 temp base removed in finally');
  assert(!ex(kitRuns) ? kitRunsBefore === 0 : readdirSync(kitRuns).length === kitRunsBefore,
    'the kit production .pipeline/runs gained runs during this exhibit');
});

// ------------------------------------------------------------------
// ST-55 REVIEWER GATE (2.5b.1): cross-model pre-PR review. Honest limit:
// this suite makes NO model calls, so "a fixture PR with a missing banner
// + magic constant gets P2" is proven as (a) the contract MANDATES those
// P2 checks, (b) a P2-bearing CHANGES review blocks while a P3-bearing
// APPROVED does not, and (c) the model differs from the developer's.
// ------------------------------------------------------------------
await exhibit('ST-55', 'reviewer gate: P2 blocks, P3 does not, rework bound 2, model != developer', async () => {
  const flow = src('scripts/flow.mjs');
  // a) parser: real extracted code, same anti-narrative law as verdict()
  const verBlock = snap(flow, 'const REVIEW_VERDICT_RE = ', "return own ? own.match(REVIEW_VERDICT_RE)[1] : null;\n};");
  const reviewVerdict = new Function(`${verBlock}; return reviewVerdict;`)();
  assert(reviewVerdict('VERDICT: APPROVED\n\nP3: rename x') === 'APPROVED', 'parser: VERDICT: APPROVED lost');
  assert(reviewVerdict('VERDICT: CHANGES\n\nP2: magic constant 30') === 'CHANGES', 'parser: VERDICT: CHANGES lost');
  assert(reviewVerdict('APPROVED') === 'APPROVED', 'parser: bare APPROVED must be accepted');
  assert(reviewVerdict('The review of this diff says CHANGES ' + 'x'.repeat(30)) === null,
    'parser: a long narrative containing CHANGES must NOT be a verdict');
  assert(reviewVerdict('') === null, 'parser: empty review must be unreadable (null)');
  // b) decision table + the bound
  const dec = snap(flow, 'const reviewDecision = (v, round) =>', ': "stop";');
  const reviewDecision = new Function('MAX_REWORK_ROUNDS', `${dec}; return reviewDecision;`)(2);
  assert(reviewDecision('APPROVED', 0) === 'commit', 'decision: APPROVED must commit');
  assert(reviewDecision('CHANGES', 0) === 'rework', 'decision: first CHANGES must rework');
  assert(reviewDecision('CHANGES', 1) === 'rework', 'decision: second CHANGES must rework');
  assert(reviewDecision('CHANGES', 2) === 'escalate', 'decision: 3rd CHANGES must escalate to the human (honest stop)');
  assert(reviewDecision(null, 0) === 'stop', 'decision: unreadable = stop, never APPROVED, never rework');
  assert(flow.includes('const MAX_REWORK_ROUNDS = 2;'), 'rework bound law drifted');
  // c) cross-model law (ADR-0008): reviewer != developer on BOTH sources
  const tbl = src('agents-pipeline.yaml');
  const tblModel = (role) => (tbl.match(new RegExp(`^\\s*${role}:\\s*(\\S+)`, 'm')) || [])[1];
  const rv = src('agents/reviewer.md');
  assert((rv.match(/^model:\s*(\S+)/m) || [])[1] === 'deepseek-v4.1-flash', 'reviewer frontmatter model lost');
  assert(tblModel('reviewer') === 'deepseek-v4.1-flash', 'pipeline yaml reviewer model lost');
  assert(tblModel('developer') === 'glm-5.3-flash', 'pipeline yaml developer model drifted');
  assert(tblModel('reviewer') !== tblModel('developer'), 'cross-model law broken in the table');
  // d) contract laws: sections, tool wall (no Edit, no mutating git), diff reading
  const toolsLine = rv.split('\n').find((l) => l.startsWith('tools:'));
  assert(!!toolsLine && toolsLine.includes('Read') && toolsLine.includes('Write'), 'reviewer tools line lost Read/Write (one artifact needs Write)');
  assert(!/Edit/.test(toolsLine), 'reviewer tool wall must NOT contain Edit');
  assert(!/Bash\(git (commit|push|merge|checkout|reset|rebase|stash)/.test(toolsLine), 'mutating git tool in the reviewer wall');
  for (const phrase of ['VERDICT', 'P1', 'P2', 'P3', 'compliance', 'file:line', 'read-only', 'banner', 'magic constant', 'git diff HEAD', 'untracked'])
    assert(rv.toLowerCase().includes(phrase.toLowerCase()), `reviewer contract lost: ${phrase}`);
  assert(rv.includes('review written: docs/plans/X-review.md'), 'reviewer finish line lost');
  // e) ordering law: reviewLoop sits before EVERY committerStep, nowhere after
  assert(snap(flow, 'console.log("PASS.");', 'await committerStep(name, report, wt, rid);').includes('await reviewLoop('),
    'reviewLoop missing before the main committerStep');
  const sites = [...flow.matchAll(/await committerStep\(/g)].map((m) => m.index);
  assert(sites.length === 4, `expected 4 committerStep call sites, got ${sites.length}`);
  for (const i of sites)
    assert(flow.slice(Math.max(0, i - 1600), i).includes('await reviewLoop('),
      `committerStep at char ${i} runs without a reviewLoop before it (contour hole)`);
});

// ------------------------------------------------------------------
// ST-56 DESIGN PHASE (2.5b): sorted multi-screen resolver + copy/reuse/
// one-hop/DESIGN_MAPS laws. The `deps` seam (mirrors ST-22/ST-49) lets the
// orchestration loop run with a FAKE spawn — no model call, no network.
// ------------------------------------------------------------------
await exhibit('ST-56', 'design phase: sorted multi-screen resolver + copy/reuse/one-hop/DESIGN_MAPS laws', async () => {
  const dp = await import(pathToFileURL(join(KIT, 'scripts', 'design-phase.mjs')).href);
  const d = mkdtempSync(join(tmpdir(), 'st56-'));
  try {
    // fixture: creation order b,a,c proves sorting is not creation order;
    // .JPG proves extensions are case-insensitive; nesting/root file never
    // becomes a screen.
    mkdirSync2(join(d, 'tasks', 'demo', 'design', 'b'), { recursive: true });
    wf(join(d, 'tasks', 'demo', 'design', 'b', 'screen.png'), 'x');
    mkdirSync2(join(d, 'tasks', 'demo', 'design', 'a', 'nested'), { recursive: true });
    wf(join(d, 'tasks', 'demo', 'design', 'a', 'screen.webp'), 'x');
    wf(join(d, 'tasks', 'demo', 'design', 'a', 'nested', 'x.png'), 'x');
    mkdirSync2(join(d, 'tasks', 'demo', 'design', 'c'), { recursive: true });
    wf(join(d, 'tasks', 'demo', 'design', 'c', 'screen.JPG'), 'x');
    wf(join(d, 'tasks', 'demo', 'design', 'readme.txt'), 'x');
    // a) sorted multi-screen: names sorted, dirs end with design/<name>
    const screens = dp.findScreens(join(d, 'tasks', 'demo.md'));
    assert(JSON.stringify(screens.map((s) => s.name)) === '["a","b","c"]',
      `screens must sort by name: ${JSON.stringify(screens)}`);
    for (const s of screens)
      assert(/design\/[abc]$/.test(s.dir.replace(/\\/g, '/')),
        `screen dir must end with design/<name>: ${s.dir}`);
    // b) no design root -> [] (no design phase, zero noise, no error)
    assert(JSON.stringify(dp.findScreens(join(d, 'tasks', 'none.md'))) === '[]',
      'missing design root must be []');
    // c) image-less screen dir -> honest throw naming the dir
    mkdirSync2(join(d, 'tasks', 'bad', 'design', 'home'), { recursive: true });
    wf(join(d, 'tasks', 'bad', 'design', 'home', 'notes.txt'), 'x');
    let threw = null;
    try { dp.findScreens(join(d, 'tasks', 'bad.md')); }
    catch (e) { threw = e.message || String(e); }
    assert(threw && threw.includes(join(d, 'tasks', 'bad', 'design', 'home')),
      `image-less dir must throw naming the dir: ${threw}`);
    // d) the DESIGN_MAPS planner line
    assert(dp.designMapsLine([]) === '', 'empty maps must yield ""');
    assert(dp.designMapsLine(['docs/design-decomposition/a.md', 'docs/design-decomposition/b.md']) ===
      'DESIGN_MAPS: docs/design-decomposition/a.md,docs/design-decomposition/b.md', 'DESIGN_MAPS join law lost');
    assert(dp.designMapsLine(['docs\\win\\a.md']) === 'DESIGN_MAPS: docs/win/a.md',
      'backslash path not normalized to /');
    // e) orchestration via the deps seam: fake spawn writes the map, status 0
    const events = [];
    let calls = [];
    const traceFake = { ev: (rid, e) => events.push(e) };
    const mkSpawn = (status) => (cmd, args) => {
      calls.push(args);
      if (status === 0) {
        // the real hop writes docs/design-decomposition/<screen>.md (the
        // artifact gate flow checks with exists) — the fake does the same
        mkdirSync2(join(d, 'docs', 'design-decomposition'), { recursive: true });
        wf(join(d, 'docs', 'design-decomposition', args[1].split(/[\\/]/).pop() + '.md'), 'map');
      }
      return { status };
    };
    const mkDeps = (status) => ({
      trace: traceFake,
      spawn: mkSpawn(status),
      exportTokens: () => ({ file: null, count: 0 }),
      sourceRoot: d, // same root skips the physical copy
    });
    const maps1 = dp.runDesignPhase('tasks/demo.md', d, 'r56', mkDeps(0));
    assert(JSON.stringify(maps1) === JSON.stringify([
      'docs/design-decomposition/a.md', 'docs/design-decomposition/b.md', 'docs/design-decomposition/c.md',
    ]), `maps must be the map paths in screen order: ${JSON.stringify(maps1)}`);
    assert(calls.length === 3, `one spawn per screen expected, got ${calls.length}`);
    assert(calls.map((a) => a[1].split(/[\\/]/).pop()).join(',') === 'a,b,c',
      `hop order must be sorted: ${JSON.stringify(calls)}`);
    for (const args of calls) {
      assert(args.length === 2 && args[0] === 'scripts/design-review.mjs',
        `ONE screen dir per hop, through design-review.mjs: ${JSON.stringify(args)}`);
    }
    const starts = events.filter((e) => e.event === 'design_start');
    const ends = events.filter((e) => e.event === 'design_end');
    assert(starts.length === 3 && ends.length === 3,
      `design_start/design_end per screen: ${JSON.stringify(events)}`);
    for (const e of starts)
      assert(e.screen && e.map.endsWith(e.screen + '.md'),
        `start event must carry screen + map: ${JSON.stringify(e)}`);
    for (const e of ends)
      assert(e.result === 'PASS', `green run must end PASS: ${JSON.stringify(e)}`);
    assert(!events.some((e) => e.event === 'design_tokens'),
      'token count 0 must not emit design_tokens');
    assert(!events.some((e) => e.event === 'design_reuse'), 'fresh run must not reuse');
    // f) second run (maps exist): zero paid hops, design_reuse, no design_start
    events.length = 0; calls = [];
    const maps2 = dp.runDesignPhase('tasks/demo.md', d, 'r56', mkDeps(0));
    assert(calls.length === 0, `reuse must pay ZERO design hops, got ${calls.length}`);
    assert(JSON.stringify(maps2) === JSON.stringify(maps1), 'reuse must keep the same maps');
    assert(events.filter((e) => e.event === 'design_reuse').length === 3,
      `design_reuse per screen: ${JSON.stringify(events)}`);
    assert(!events.some((e) => e.event === 'design_start' || e.event === 'design_end'),
      'reuse must not start/end any hop');
    // g) a failing screenshot hop -> honest stop naming the screen
    rmSync(join(d, 'docs', 'design-decomposition'), { recursive: true, force: true });
    let threw2 = null;
    try { dp.runDesignPhase('tasks/demo.md', d, 'r56', mkDeps(1)); }
    catch (e) { threw2 = e.message || String(e); }
    assert(threw2 && threw2.includes('honest stop') && threw2.includes('"a"'),
      `failed design review must honest-stop naming the screen: ${threw2}`);
    // h) source laws: design-phase.mjs
    const dpSrc = src('scripts/design-phase.mjs');
    assert(dpSrc.includes('exportDesignTokens'), 'design-phase does not import exportDesignTokens');
    assert(dpSrc.includes('cpSync('), 'the design-tree copy must use built-in cpSync');
    for (const evName of ['design_reuse', 'design_start', 'design_end', 'design_tokens'])
      assert(dpSrc.includes(`"${evName}"`), `trace event ${evName} lost`);
    assert(dpSrc.includes('for (const screen of screens)'), 'the per-screen loop law drifted');
    assert(dpSrc.includes('["scripts/design-review.mjs", screen.dir]'),
      'the hop must spawn ONE screen dir through design-review.mjs');
    // i) source laws: flow.mjs wiring
    const flow = src('scripts/flow.mjs');
    assert(flow.includes('runDesignPhase') && flow.includes('designMapsLine'),
      'flow does not wire the design phase');
    assert(flow.indexOf('preflightRail();') < flow.indexOf('runDesignPhase('),
      'the design hop must run AFTER the CLI preflight');
    const hopBody = snap(flow, 'function hop(args, cwd, rid) {', 'return r.status ?? 1;\n}');
    assert(hopBody.includes('preflightRail();'), 'hop() must use the shared preflight');
    assert(flow.includes('...(designLine ? [designLine] : [])'),
      'the planner call must include the DESIGN_MAPS line when non-empty');
    assert(!flow.includes('design-review.mjs'),
      'flow must not spawn design-review.mjs directly (single seam: design-phase)');
    // j) zero-dep + no-vendor law on BOTH new modules
    for (const [nm, s] of [['design-phase.mjs', dpSrc], ['design-tokens.mjs', src('scripts/design-tokens.mjs')]]) {
      for (const m of s.matchAll(/from\s+["']([^"']+)["']/g))
        assert(/^node:|^\.\//.test(m[1]), `${nm}: non-node, non-local import: ${m[1]}`);
      assert(!/fetch|http|axios/.test(s), `${nm}: network call found`);
      assert(!/stitch|figma/i.test(s), `${nm}: vendor name found`);
    }
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

// ------------------------------------------------------------------
// ST-57 DESIGN TOKENS (2.5b): fixture -> exact :root lines, first-wins
// dedupe across sources, prose/junk never leak, empty screen exports
// nothing. Zero model calls; the CLI smoke is the only child spawn.
// ------------------------------------------------------------------
await exhibit('ST-57', 'design tokens: exact :root lines, first-wins dedupe, junk ignored, no file when empty', async () => {
  const dt = await import(pathToFileURL(join(KIT, 'scripts', 'design-tokens.mjs')).href);
  const d = mkdtempSync(join(tmpdir(), 'st57-'));
  try {
    const screen = join(d, 'screen');
    mkdirSync2(screen, { recursive: true });
    wf(join(screen, 'a.css'), ':root { --z-last: 1px; --dup: first; }');
    wf(join(screen, 'b.css'), '/* c */ --dup: second; --b: 2;');
    wf(join(screen, 'DESIGN.md'),
      'prose: --not-a-token: nope;\n\n```css\n--from-md: #FFF;\n```\n');
    wf(join(screen, 'tokens.json'),
      '{"color":{"primary":{"value":"#123456"},"brand":"#abc"},"space":{"sm":"4px"},"junk":{"x":"nope"},"meta":{"flag":true}}');
    wf(join(screen, 'screen.png'), '');
    // a) collection: stable source order (css sorted -> DESIGN.md fences ->
    // tokens.json), first value wins, prose and junk/meta keys absent
    const tokens = dt.collectTokens(screen);
    assert(tokens.map((t) => t.name + ':' + t.value).join(', ') ===
      '--z-last:1px, --dup:first, --b:2, --from-md:#FFF, --color-primary:#123456, --color-brand:#abc, --space-sm:4px',
      `token set wrong: ${tokens.map((t) => t.name + ':' + t.value).join(', ')}`);
    // b) render: exactly one :root block, verbatim values, trailing newline
    const want = ':root {\n  --z-last: 1px;\n  --dup: first;\n  --b: 2;\n' +
      '  --from-md: #FFF;\n  --color-primary: #123456;\n  --color-brand: #abc;\n' +
      '  --space-sm: 4px;\n}\n';
    assert(dt.renderTokenCss(tokens) === want,
      `rendered css wrong: ${JSON.stringify(dt.renderTokenCss(tokens))}`);
    // c) export: file written, byte-equal to the rendered block
    const r = dt.exportDesignTokens(screen, { cwd: d });
    assert(JSON.stringify(r) === '{"file":"docs/design-decomposition/screen-tokens.css","count":7}',
      `export result wrong: ${JSON.stringify(r)}`);
    assert(readFileSync(join(d, 'docs', 'design-decomposition', 'screen-tokens.css'), 'utf8') === want,
      'the written file must equal the rendered block');
    // d) empty screen: no tokens -> no file, count 0, no design_tokens event downstream
    const empty = join(d, 'empty');
    mkdirSync2(empty, { recursive: true });
    wf(join(empty, 'screen.png'), '');
    assert(JSON.stringify(dt.collectTokens(empty)) === '[]', 'image-only screen must collect no tokens');
    assert(dt.renderTokenCss([]) === '', 'empty render must be ""');
    assert(JSON.stringify(dt.exportDesignTokens(empty, { cwd: d })) === '{"file":null,"count":0}',
      'empty export must be { file: null, count: 0 }');
    assert(!ex(join(d, 'docs', 'design-decomposition', 'empty-tokens.css')),
      'empty export must not write a file');
    // e) junk tolerance: broken tokens.json + a good css -> no throw, good survives
    const broken = join(d, 'broken');
    mkdirSync2(broken, { recursive: true });
    wf(join(broken, 'tokens.json'), '{bad');
    wf(join(broken, 'x.css'), ':root { --ok: 1; }');
    const rb = dt.collectTokens(broken);
    assert(JSON.stringify(rb) === JSON.stringify([{ name: '--ok', value: '1' }]),
      `junk tolerance broken: ${JSON.stringify(rb)}`);
    // f) CLI smoke (guarded run): exits 0 with a screen dir, exit 3 without
    const rCli = ss(process.execPath, [join(KIT, 'scripts', 'design-tokens.mjs'), screen],
      { cwd: d, encoding: 'utf8' });
    assert(rCli.status === 0, `tokens CLI failed: ${rCli.status} ${(rCli.stderr || '').slice(-200)}`);
    const rCli3 = ss(process.execPath, [join(KIT, 'scripts', 'design-tokens.mjs')],
      { cwd: d, encoding: 'utf8' });
    assert(rCli3.status === 3, `missing arg must exit 3, got ${rCli3.status}`);
    // g) zero-dep + no-vendor law
    const s2 = src('scripts/design-tokens.mjs');
    for (const m of s2.matchAll(/from\s+["']([^"']+)["']/g))
      assert(/^node:|^\.\//.test(m[1]), `design-tokens: non-node, non-local import: ${m[1]}`);
    assert(!/fetch|http|axios/.test(s2), 'design-tokens: network call found');
    assert(!/stitch|figma/i.test(s2), 'design-tokens: vendor name found');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

// ------------------------------------------------------------------
// ST-58 COMPONENT CARDS (2.5c): screen maps -> ONE stable card per
// component (create-if-missing, never overwrite a human edit). Zero
// model calls; the design-phase integration runs the deps seam with a
// THROWING spawn (reuse path must pay no hop).
// ------------------------------------------------------------------
await exhibit('ST-58', 'component cards: exact card, merge, create-if-missing, malformed skip', async () => {
  const cc = await import(pathToFileURL(join(KIT, 'scripts', 'component-cards.mjs')).href);
  const d = mkdtempSync(join(tmpdir(), 'st58-'));
  try {
    const NOW = new Date('2026-11-30T00:00:00Z');
    const mapDir = join(d, 'docs', 'design-decomposition');
    mkdirSync2(mapDir, { recursive: true });
    // a) exact card bytes: one fully-specified component (+ junk tolerance:
    //    the unknown `note` field is ignored, backtick name is stripped)
    wf(join(mapDir, 'a.md'),
      '# Screen map: a\n\n## Components\n' +
      '- `KpiCard` — [New] — icon + label, main value + unit.\n' +
      '  - states: idle / loading / empty\n' +
      '  - data: KPI values from `@entities/session-log`\n' +
      '  - layer: `src/features/progress-metrics/ui`\n' +
      '  - tokens: `var(--sp-sm)`, `var(--r-card)`\n' +
      '  - note: unknown field, must be ignored\n');
    const r = cc.writeComponentCards(['docs/design-decomposition/a.md'], { cwd: d, now: NOW });
    assert(JSON.stringify(r) === '{"created":["docs/design-decomposition/components/kpi-card.md"],"existing":[],"total":1}',
      `write result wrong: ${JSON.stringify(r)}`);
    const wantKpi = [
      '---',
      'title: "KpiCard"',
      'component: "KpiCard"',
      'status: ["New"]',
      'screens: ["a"]',
      'layer: "src/features/progress-metrics/ui"',
      'tokens: ["var(--sp-sm)","var(--r-card)"]',
      'updated: "2026-11-30"',
      '---',
      '',
      '# KpiCard',
      '',
      'Responsibility: icon + label, main value + unit.',
      '',
      '## States',
      '- idle',
      '- loading',
      '- empty',
      '',
      '## Data',
      '- KPI values from `@entities/session-log`',
      '',
      '## Consumers',
      '- a — docs/design-decomposition/a.md',
      '',
      '## Contract',
      'Props, events and slots: not specified in the map — fill on first contract change.',
      '',
      '## Change law',
      '- Logic-only change: keep this contract; edit the component and its tests.',
      '- Contract change (props / events / slots / data): update this card and every consumer map listed above.',
    ].join('\n') + '\n';
    assert(readFileSync(join(d, 'docs', 'design-decomposition', 'components', 'kpi-card.md'), 'utf8') === wantKpi,
      `the card must equal the template byte-for-byte:\n${readFileSync(join(d, 'docs', 'design-decomposition', 'components', 'kpi-card.md'), 'utf8')}`);
    // b) kebab filename: `KPI Card` -> components/kpi-card.md (fresh cwd so
    //    case a's kpi-card.md cannot shadow the kebab proof)
    const db = join(d, 'b-tree');
    mkdirSync2(join(db, 'docs', 'design-decomposition'), { recursive: true });
    wf(join(db, 'docs', 'design-decomposition', 'b.md'), '## Components\n- `KPI Card` — [New] — x\n');
    const rb = cc.writeComponentCards(['docs/design-decomposition/b.md'], { cwd: db, now: NOW });
    assert(rb.created.join(',') === 'docs/design-decomposition/components/kpi-card.md',
      `kebab filename wrong: ${JSON.stringify(rb)}`);
    // c) multi-screen merge: same component on two maps -> statuses/tokens/
    //    states first-seen unions, responsibility/layer from first non-empty,
    //    BOTH consumer lines, data as whole prose lines
    wf(join(mapDir, 's1.md'),
      '## Components\n- `Comp` — [New] — responsive two-row card.\n' +
      '  - states: idle / loading\n  - tokens: `var(--a)`, `var(--b)`\n' +
      '  - data: line one\n  - layer: `src/feat/ui`\n');
    wf(join(mapDir, 's2.md'),
      '## Components\n- `Comp` — [Variant] — resp two.\n' +
      '  - states: idle, error\n  - tokens: `var(--b)`, `var(--c)`\n  - data: line two\n');
    const rc = cc.writeComponentCards(
      ['docs/design-decomposition/s1.md', 'docs/design-decomposition/s2.md'], { cwd: d, now: NOW });
    assert(rc.created.join(',') === 'docs/design-decomposition/components/comp.md',
      `merge result wrong: ${JSON.stringify(rc)}`);
    const comp = readFileSync(join(d, 'docs', 'design-decomposition', 'components', 'comp.md'), 'utf8');
    for (const w of [
      'status: ["New","Variant"]',
      'screens: ["s1","s2"]',
      'layer: "src/feat/ui"',
      'tokens: ["var(--a)","var(--b)","var(--c)"]',
      'Responsibility: responsive two-row card.',
      '## States\n- idle\n- loading\n- error',
      '## Data\n- line one\n- line two',
      '- s1 — docs/design-decomposition/s1.md',
      '- s2 — docs/design-decomposition/s2.md',
    ])
      assert(comp.includes(w), `merge card lost ${JSON.stringify(w)}`);
    // d) create-if-missing: re-run creates nothing; a HUMAN EDIT survives
    const r2 = cc.writeComponentCards(['docs/design-decomposition/s1.md', 'docs/design-decomposition/s2.md'], { cwd: d, now: NOW });
    assert(r2.created.length === 0 && r2.existing.join(',') === 'docs/design-decomposition/components/comp.md',
      `second run must create nothing: ${JSON.stringify(r2)}`);
    const compAbs = join(d, 'docs', 'design-decomposition', 'components', 'comp.md');
    wf(compAbs, 'HUMAN EDIT\n');
    const r3 = cc.writeComponentCards(['docs/design-decomposition/s1.md', 'docs/design-decomposition/s2.md'], { cwd: d, now: NOW });
    assert(r3.created.length === 0 && readFileSync(compAbs, 'utf8') === 'HUMAN EDIT\n',
      `existing card must never be overwritten: ${JSON.stringify(r3)}`);
    // e) malformed maps skipped: garbage bullets + orphan fields -> no
    //    entries; a map without `## Components` -> zero components; no throw
    const de = join(d, 'e-tree');
    mkdirSync2(join(de, 'docs', 'design-decomposition'), { recursive: true });
    wf(join(de, 'docs', 'design-decomposition', 'bad.md'),
      '## Components\n- garbage line without status\n  - states: orphan\n  - tokens: `var(--q)`\n  - note: hi\n');
    wf(join(de, 'docs', 'design-decomposition', 'none.md'), '# Screen map\n\n## Zones\nnothing\n');
    const re = cc.writeComponentCards(
      ['docs/design-decomposition/bad.md', 'docs/design-decomposition/none.md'], { cwd: de, now: NOW });
    assert(JSON.stringify(re) === '{"created":[],"existing":[],"total":0}',
      `malformed maps must yield total 0: ${JSON.stringify(re)}`);
    assert(!ex(join(de, 'docs', 'design-decomposition', 'components')),
      'no valid component -> no components/ dir');
    // f) empty/missing maps dir -> total 0, no dir created, no throw
    const df = join(d, 'f-tree');
    mkdirSync2(df, { recursive: true });
    assert(JSON.stringify(cc.writeComponentCards([], { cwd: df, now: NOW })) === '{"created":[],"existing":[],"total":0}',
      'no maps -> total 0');
    assert(JSON.stringify(cc.writeComponentCards(['docs/design-decomposition/missing.md'], { cwd: df, now: NOW })) === '{"created":[],"existing":[],"total":0}',
      'missing map file -> total 0 (read error skipped)');
    assert(!ex(join(df, 'docs')), 'missing design root must not create the out dir');
    // g) design-phase integration + source laws: pre-existing map (reuse
    //    path) with two components -> ONE component_cards event, spawn never
    const dg = join(d, 'g-tree');
    mkdirSync2(join(dg, 'tasks', 'demo', 'design', 'a'), { recursive: true });
    wf(join(dg, 'tasks', 'demo', 'design', 'a', 'screen.png'), 'x');
    mkdirSync2(join(dg, 'docs', 'design-decomposition'), { recursive: true });
    wf(join(dg, 'docs', 'design-decomposition', 'a.md'),
      '## Components\n' +
      '- `TelemetryBar` — [New] — flex row of status + control.\n' +
      '  - states: idle\n  - layer: `src/features/progress/ui`\n  - tokens: `var(--sp-sm)`, `var(--sp-md)`\n' +
      '- `StatusIndicator` — [Reuse] — dot + label.\n' +
      '  - states: online / offline\n  - data: status from `@entities/composer`\n' +
      '  - layer: `src/shared/ui/atoms`\n  - tokens: `var(--accent-teal)`\n');
    const events = [];
    const dp = await import(pathToFileURL(join(KIT, 'scripts', 'design-phase.mjs')).href);
    dp.runDesignPhase('tasks/demo.md', dg, 'r58', {
      trace: { ev: (rid, e) => events.push(e) },
      // WHY: the map already exists -> design_reuse; a paid hop here is a law break
      spawn: () => { throw new Error('design hop must not be paid on the reuse path'); },
      sourceRoot: dg,
    });
    const ev = events.find((e) => e.event === 'component_cards');
    assert(ev && ev.created === 2 && ev.existing === 0 && ev.total === 2,
      `component_cards event wrong: ${JSON.stringify(events)}`);
    assert(ex(join(dg, 'docs', 'design-decomposition', 'components', 'telemetry-bar.md')) &&
      ex(join(dg, 'docs', 'design-decomposition', 'components', 'status-indicator.md')),
      `both cards must be written: ${JSON.stringify(dp)}`);
    // zero-dep + no-vendor law on the new module
    const s3 = src('scripts/component-cards.mjs');
    for (const m of s3.matchAll(/from\s+["']([^"']+)["']/g))
      assert(/^node:|^\.\//.test(m[1]), `component-cards: non-node, non-local import: ${m[1]}`);
    assert(!/fetch|http|axios/.test(s3), 'component-cards: network call found');
    assert(!/stitch|figma/i.test(s3), 'component-cards: vendor name found');
    const dpSrc = src('scripts/design-phase.mjs');
    assert(dpSrc.includes('writeComponentCards'), 'design-phase does not import the card writer');
    assert(dpSrc.includes('"component_cards"'), 'design-phase does not trace component_cards');
    // h) source law: create-if-missing never regressed into overwrite
    assert(s3.includes('existsSync(') && s3.includes('writeFileSync(') &&
      s3.indexOf('existsSync(') < s3.indexOf('writeFileSync('),
      'the writer must check existsSync BEFORE writeFileSync (create-if-missing)');
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});


// ------------------------------------------------------------------
// ST-60 TRACE SEARCH (2.5b.1): natural language -> explicit filters -> JSONL
// scan. No model, no embeddings: the parsed filters are printed and the
// exhibit asserts the exact mapping + the matching run.
// ------------------------------------------------------------------
await exhibit('ST-60', 'trace search: NL query -> audited filters; outcomes/roles/status match', async () => {
  const ts = await import(pathToFileURL(join(KIT, 'scripts', 'trace-search.mjs')).href);
  const now = Date.parse('2026-11-30T12:00:00Z');
  const f1 = ts.parseQuery('denied plan gate last 7 days', now);
  assert(f1.kinds.includes('gate_denied') && f1.gates.includes('plan'), 'denied plan gate mapping lost: ' + JSON.stringify(f1));
  assert(f1.since && Math.round((now - f1.since) / 86400000) === 7, 'last 7 days window wrong');
  const f2 = ts.parseQuery('reviewer failed', now);
  assert(f2.roles.includes('reviewer') && f2.results.includes('failed'), 'role+failed mapping lost');
  assert(f2.text.length === 0, 'vocabulary words must not become free-text needles: ' + JSON.stringify(f2.text));
  const f3 = ts.parseQuery('merged yesterday', now);
  assert(f3.kinds.includes('pr_merged') && f3.since, 'merged yesterday mapping lost');

  const d = mkdtempSync(join(tmpdir(), 'st60-'));
  const base = join(d, 'tb');
  const mkr = (rid, rows) => {
    const p = join(base, '.pipeline', 'runs', rid);
    mkdirSync2(p, { recursive: true });
    wf(join(p, 'trace.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  };
  mkr('2026-11-30T10-00-00__denied-run', [
    { event: 'outcome', kind: 'gate_denied', detail: 'plan' },
    { event: 'hop_end', role: 'reviewer', exit: 1 },
  ]);
  mkr('2026-11-30T11-00-00__merged-run', [
    { event: 'outcome', kind: 'pr_merged', detail: 'PR #1' },
    { event: 'verdict', result: 'PASS' },
  ]);
  mkr('2026-11-30T12-00-00__revert-run', [
    { event: 'outcome', kind: 'reverted', detail: 'rollback' },
    { event: 'hop_end', role: 'developer', exit: 0 },
  ]);
  const by = (q) => ts.searchTraces(q, { base, now });
  const denied = by('denied plan gate');
  assert(denied.matches.length === 1 && denied.matches[0].name === 'denied-run', 'denied search missed: ' + JSON.stringify(denied.matches));
  assert(denied.matches[0].events.some((e) => e.kind === 'gate_denied'), 'outcome event not returned');
  const failed = by('reviewer failed');
  assert(failed.matches.length === 1 && failed.matches[0].name === 'denied-run', 'reviewer failed missed');
  const reverted = by('reverted');
  assert(reverted.matches.length === 1 && reverted.matches[0].name === 'revert-run', 'reverted missed');
  const merged = by('merged');
  assert(merged.matches.length === 1 && merged.matches[0].name === 'merged-run', 'merged missed');
  assert(by('no-such-phrase-anywhere').matches.length === 0, 'empty result must stay empty');
  const srcTs = src('scripts/trace-search.mjs');
  assert(/export function parseQuery/.test(srcTs) && /export function searchTraces/.test(srcTs), 'search seam lost');
  for (const m of srcTs.matchAll(/from\s+["']([^"']+)["']/g))
    assert(/^node:|^\.\//.test(m[1]), `trace-search: non-local import: ${m[1]}`);
  assert(!/\bfetch\s*\(|\baxios\b|\bopenai\b/i.test(srcTs), 'trace search must stay local/deterministic');
  rmSync(d, { recursive: true, force: true });
});

// ------------------------------------------------------------------
// ST-61 ADLC OUTCOMES (2.5b.1): the result layer joins the issue loop.
// Pure clusterer + one CLI run proving the report and --json carry outcomes.
// ------------------------------------------------------------------
await exhibit('ST-61', 'adlc: outcome clusters (kind+detail), report section, JSON keys', async () => {
  const adlc = await import(pathToFileURL(join(KIT, 'scripts', 'adlc.mjs')).href);
  const timeline = [
    { rid: 'r1', outcomes: [{ kind: 'gate_denied', detail: 'plan' }] },
    { rid: 'r2', outcomes: [{ kind: 'gate_denied', detail: 'plan' }, { kind: 'pr_merged', detail: '' }] },
    { rid: 'r3', outcomes: [{ kind: 'reverted', detail: 'rollback' }] },
  ];
  const cl = adlc.outcomeClusters(timeline);
  assert(cl.get('gate_denied|plan').runs.size === 2, 'gate_denied plan must cluster 2 runs');
  assert(cl.get('pr_merged|').runs.size === 1 && cl.get('reverted|rollback').runs.size === 1, 'kind+detail keys lost');

  const d = mkdtempSync(join(tmpdir(), 'st61-'));
  const tb = join(d, 'tb');
  const mkr = (rid, rows) => {
    const p = join(tb, '.pipeline', 'runs', rid);
    mkdirSync2(p, { recursive: true });
    wf(join(p, 'trace.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  };
  mkr('2026-11-30T10-00-00__a', [{ event: 'outcome', kind: 'gate_denied', detail: 'plan' }]);
  mkr('2026-11-30T11-00-00__b', [{ event: 'outcome', kind: 'pr_merged', detail: 'PR #9' }]);
  const ss = (await import('node:child_process')).spawnSync;
  const r = ss(process.execPath, [join(KIT, 'scripts', 'adlc.mjs'), '--json'], {
    cwd: d, stdio: 'pipe', timeout: 30000, env: { ...process.env, PIPELINE_TRACE_BASE: tb },
  });
  assert(r.status === 0, 'adlc --json exit ' + r.status);
  const j = JSON.parse(r.stdout.toString());
  assert(j.outcomes.includes('gate_denied|plan') && j.outcomes.includes('pr_merged|PR #9'),
    '--json outcomes missing: ' + JSON.stringify(j.outcomes));
  const md = readFileSync(join(tb, '.pipeline', 'adlc-issues.md'), 'utf8');
  assert(md.includes('## Outcome clusters') && md.includes('gate_denied|plan'),
    'report outcome section missing');
  const srcAdlc = src('scripts/adlc.mjs');
  assert(srcAdlc.includes('event === "outcome"') && srcAdlc.includes('outcomeClusters'),
    'adlc no longer reads outcomes');
  rmSync(d, { recursive: true, force: true });
});


// ------------------------------------------------------------------
// ST-59 UI ROLES (2.5c): the timeline is derived from the pipeline table
// + trace hop_start order, never a hardcoded four-role list. A design-review
// hop appears before planner; reviewer sits between tester and committer.
// ------------------------------------------------------------------
await exhibit('ST-59', 'ui console: dynamic roles (design-reviewer + reviewer), no hardcoded ROLES', async () => {
  if (process.platform === 'win32') throw new Error('SKIP (win32): ephemeral-port spawn verified on POSIX runs');
  const s = src('scripts/ui.mjs');
  assert(!/const ROLES\s*=\s*\[/.test(s), 'ui.mjs still hardcodes ROLES');
  assert(s.includes('function pipelineRoles(') && s.includes('function rolesFor('), 'dynamic role resolver lost');
  const base = mkdtempSync(join(tmpdir(), 'ui32-'));
  const rid = '2026-11-30T12-00-00__ui-roles-st';
  const now = Date.now();
  const order = ['design-reviewer', 'planner', 'developer', 'tester', 'reviewer', 'committer'];
  const evs = [{ event: 'circle_start', name: 'x' }];
  for (const role of order) {
    const model = role === 'developer' ? 'glm' : 'deepseek';
    evs.push({ event: 'hop_start', role, model, cwd: base, branch: 'feat/x' });
    evs.push({ event: 'hop_end', role, model, exit: 0, duration_ms: 1000 });
  }
  mkdirSync2(join(base, '.pipeline', 'runs', rid), { recursive: true });
  wf(join(base, '.pipeline', 'runs', rid, 'trace.jsonl'),
    evs.map((e, i) => JSON.stringify({ ts: new Date(now + i * 1000).toISOString(), ...e })).join('\n') + '\n');
  const h = await startUi(base);
  try {
    const st = JSON.parse((await httpGet(h.port, '/api/state')).body);
    const got = st.hops.map((x) => x.role).join(',');
    assert(got === order.join(','), 'role order wrong: ' + got);
    assert(st.hops.length === 6, 'expected 6 hops, got ' + st.hops.length);
    assert(st.hops[0].role === 'design-reviewer' && st.hops[0].status === 'complete',
      'design-review phase hop lost');
    assert(st.hops[4].role === 'reviewer' && st.hops[5].role === 'committer',
      'reviewer must sit between tester and committer');
  } finally {
    h.p.kill('SIGTERM');
    rmSync(base, { recursive: true, force: true });
  }
});


// ------------------------------------------------------------------
// ST-62 PROJECT TOKENS + IMAGE-ONLY (2.5c corner cases): tokens are optional.
// Screen tokens win over project-level fallback; no source anywhere -> no
// file, and the design contract marks tokens as proposals.
// ------------------------------------------------------------------
await exhibit('ST-62', 'design tokens: project-level fallback, screen override, image-only marker', async () => {
  const dt = await import(pathToFileURL(join(KIT, 'scripts', 'design-tokens.mjs')).href);
  const d = mkdtempSync(join(tmpdir(), 'st62-'));
  const proj = join(d, 'proj');
  const screen = join(proj, 'tasks', 'x', 'design', 'home');
  mkdirSync2(screen, { recursive: true });
  wf(join(screen, 'screen.png'), '');
  wf(join(screen, 'index.css'), ':root { --color-bg: #123; --screen-only: 1; }\n');
  wf(join(proj, 'tokens.css'), ':root { --color-bg: #000; --space-4: 16px; --dup: project; }\n');
  wf(join(proj, 'DESIGN.md'), '```css\n:root { --dup: project-md; --font-sans: Inter; }\n```\n');

  const rows = dt.collectTokens(screen, { fallbackDir: proj });
  const byName = Object.fromEntries(rows.map((t) => [t.name, t.value]));
  assert(byName['--color-bg'] === '#123', 'screen token must override project token: ' + JSON.stringify(byName));
  assert(byName['--screen-only'] === '1', 'screen-only token lost');
  assert(byName['--space-4'] === '16px' && byName['--font-sans'] === 'Inter', 'project fallback tokens lost');
  assert(byName['--dup'] === 'project', 'first project source must win on duplicate (tokens.css before DESIGN.md)');
  const exHome = dt.exportDesignTokens(screen, { cwd: proj, fallbackDir: proj });
  assert(exHome.count === 5 && exHome.file === 'docs/design-decomposition/home-tokens.css',
    'export with fallback wrong: ' + JSON.stringify(exHome));
  const css = readFileSync(join(proj, exHome.file), 'utf8');
  assert(css.includes('--color-bg: #123;') && !css.includes('#000'), 'exported css must carry the screen override');

  // project-only screen: image + no local token files -> fallback fills it
  const blank = join(proj, 'tasks', 'x', 'design', 'blank');
  mkdirSync2(blank, { recursive: true });
  wf(join(blank, 'screen.png'), '');
  const exBlank = dt.exportDesignTokens(blank, { cwd: proj, fallbackDir: proj });
  assert(exBlank.count > 0 && ex(join(proj, exBlank.file)), 'project-only tokens must export for an image-only screen');

  // no token source anywhere: no file, no invented palette
  const empty = join(d, 'empty', 'design', 'blank');
  mkdirSync2(empty, { recursive: true });
  wf(join(empty, 'screen.png'), '');
  assert(dt.collectTokens(empty, { fallbackDir: join(d, 'no-project') }).length === 0,
    'no token source must yield zero tokens');
  const exEmpty = dt.exportDesignTokens(empty, { cwd: d, fallbackDir: join(d, 'no-project') });
  assert(exEmpty.count === 0 && exEmpty.file === null, 'image-only screen must write no token file');
  assert(!ex(join(d, 'docs', 'design-decomposition', 'blank-tokens.css')), 'no empty token artifact');

  // wiring + contract laws
  assert(src('scripts/design-phase.mjs').includes('fallbackDir: wt'), 'design phase lost the project fallback');
  assert(src('agents/design-reviewer.md').includes('tokens: proposed (no token source found)'),
    'image-only marker lost from the design contract');
  for (const m of src('scripts/design-tokens.mjs').matchAll(/from\s+[\"']([^\"']+)[\"']/g))
    assert(/^node:|^\.\//.test(m[1]), `design-tokens: non-local import: ${m[1]}`);
  rmSync(d, { recursive: true, force: true });
});


// ------------------------------------------------------------------
// ST-63 COPILOT REVIEWER RAIL (2.5b.1 gap): the premium table lists every
// circle role, including reviewer/design-reviewer, and reviewer != developer.
// Source-only: no Copilot CLI is spawned by the suite.
// ------------------------------------------------------------------
await exhibit('ST-63', 'copilot rail: reviewer + design-reviewer resolved, cross-model vs developer', async () => {
  const yml = src('agents-pipeline.copilot.yaml');
  const roles = {};
  let inRoles = false;
  for (const line of yml.split('\n')) {
    const t = line.replace(/\s+#.*$/, '').trim();
    if (t === 'roles:') { inRoles = true; continue; }
    if (t.endsWith(':')) { inRoles = false; continue; }
    if (!inRoles || !t.includes(':')) continue;
    const [k, v] = t.split(':').map((x) => x.trim());
    if (k && v) roles[k] = v;
  }
  for (const role of ['planner', 'design-reviewer', 'developer', 'tester', 'reviewer', 'committer']) {
    assert(roles[role], `copilot table lost role ${role}`);
    assert(!/[#\s]/.test(roles[role]), `inline comment leaked into model for ${role}: ${roles[role]}`);
  }
  assert(roles.reviewer !== roles.developer, 'copilot reviewer must differ from the developer model');
  const ra = src('scripts/run-agent.mjs');
  assert(/'design-reviewer':/.test(ra) && /\breviewer:/.test(ra), 'COPILOT_DEFAULTS lost reviewer/design-reviewer');
  assert(ra.includes("cliEarly === 'copilot' ? null : contractModel(role)"), 'copilot table must win over contract model');
  assert(!/fetch|axios/.test(yml), 'copilot table must stay a local file');
});


// ------------------------------------------------------------------
// ST-64 COPILOT MCP TRANSPORT (rail #2): --additional-mcp-config needs the
// `@path` form. A bare path is parsed as JSON and dies before the hop.
// ------------------------------------------------------------------
await exhibit('ST-64', 'copilot rail: MCP config passed as @path, never a bare path', async () => {
  const ra = src('scripts/run-agent.mjs');
  assert(ra.includes("['--additional-mcp-config', '@' + mcpConfigPath]"),
    'rail #2 MCP flag must use the @path form');
  assert(!/\['--additional-mcp-config',\s*mcpConfigPath\]/.test(ra), 'bare MCP path form returned');
});


// ------------------------------------------------------------------
// ST-65 COPILOT BILLING HONESTY (rail #2): premium requests are never
// relabeled as USD. cost_usd stays null; hop_rail2_cost carries premium.
// ------------------------------------------------------------------
await exhibit('ST-65', 'copilot rail: premium requests never reported as USD cost', async () => {
  const ra = src('scripts/run-agent.mjs');
  assert(!/cost_usd:\s*j\.totalPremiumRequestCost/.test(ra),
    'premium count must not be written as cost_usd');
  assert(/hop_rail2_cost[^\n]*premium_requests:\s*j\.totalPremiumRequestCost/.test(ra),
    'premium_requests must stay on hop_rail2_cost');
  assert(/Number\(j\.totalNanoAiu\)/.test(ra) && /nanoAiu\s*\/\s*1e11/.test(ra),
    'rail #2 USD estimate must derive from totalNanoAiu/1e11');
  assert(/premium_requests:\s*j\.totalPremiumRequestCost/.test(ra), 'premium count stays its own field');
  assert(ra.includes("' · premium×'") && ra.includes("' · $'"), 'rail #2 line must print USD + premium×N');
});


// ------------------------------------------------------------------
// ST-66 RAIL #1 PRICING (cost honesty): Ollama models are priced from the
// local table (USD/1M tokens), not from the CLI's Anthropic tariff.
// ------------------------------------------------------------------
await exhibit('ST-66', 'pricing: glm/deepseek/kimi from local table; claude trusts CLI; unknown null', async () => {
  const pr = await import(pathToFileURL(join(KIT, 'scripts', 'pricing.mjs')).href);
  const one = { input_tokens: 1e6, output_tokens: 1e6, cache_read: 1e6 };
  assert(Math.abs(pr.estimateCost('glm-5.3-flash', one, KIT).usd - 0.68) < 1e-9,
    'glm-5.3-flash estimate wrong');
  assert(Math.abs(pr.estimateCost('deepseek-v4.1-flash', one, KIT).usd - 1.506) < 1e-9,
    'deepseek-v4.1-flash estimate wrong');
  assert(Math.abs(pr.estimateCost('kimi-k3.1-pro', one, KIT).usd - 12.2) < 1e-9,
    'kimi-k3.1-pro estimate wrong');
  assert(pr.estimateCost('glm-5.3-flash:cloud', one, KIT).usd === 0.68, ':cloud suffix must normalize');
  assert(pr.estimateCost('claude-opus-5.5', one, KIT) === null, 'claude-* must trust the CLI price');
  assert(pr.estimateCost('no-such-model', one, KIT) === null, 'unknown model must be honest null');
  const ra = src('scripts/run-agent.mjs');
  assert(ra.includes('estimateCost(model, used, root)') && ra.includes("cost_source = 'table'"),
    'run-agent does not override rail #1 CLI cost with the local table');
  assert(ra.includes("' · ~$'"), 'rail #1 table estimate must print ~$');
});


// ------------------------------------------------------------------
const green = results.filter((r) => r.ok);
const red = results.filter((r) => !r.ok && !r.pending && !r.skip);
const pend = results.filter((r) => !r.ok && r.pending);
const skip = results.filter((r) => r.skip);
const ms = results.reduce((a, r) => a + r.ms, 0);
console.log('\n# Self-tests (engine examines itself, no models)');
const bar = '='.repeat(62);
console.log(bar);
for (const r of results) {
  const mark = r.ok ? '\u2705' : (r.pending ? '\u23f3' : (r.skip ? '\u23ed' : '\u274c'));
  console.log(` ${mark} ${r.id}  ${r.title}  (${r.ms}ms)`);
  if (!r.ok) console.log(`     ${r.err}`);
}
console.log(bar);
console.log(` green: ${green.length}/${results.length}${pend.length ? `  pending: ${pend.length}` : ''}${skip.length ? `  skip: ${skip.length}` : ''}${red.length ? `  RED: ${red.length}` : ''}  · ${(ms / 1000).toFixed(2)}s total`);
if (red.length) {
  console.log(' DRIFT against the laws - engine code moved, exhibits caught it.');
  process.exit(1);
}
