# BUG-BROWSER-SMOKE-PROCESS-CLEANUP — #118

P1, MEDIUM; IN PROGRESS, tooling only, application v1.50.0. Base main `68a1df277ad4b2bf0dd9aefea0babca96a25d835`, tree `bce0daaf54ea35b0cbe78857f4ded3ca39c5af5b`; local base `f23cd9b472903620c25561382141e3873cbda8d8`. Existing [PR #118](https://github.com/zeter1/ZeTer-Photo-Editor/pull/118), previous head `1dc0c1b686d1983bc94dc9edddd77d6751a4a975`; no duplicate PR.

## Contract and root cause

Node ChildProcess.killed reports signal delivery, not exit. Exact base RED (06.12.2026), controlled fake through exact original cleanup block: signals=["SIGTERM"], killed=true, exitCode=null, signalCode=null, exitListeners=1; assertion expected SIGKILL failed. Old #118 helper separately RED 1/2: its force deadline resolved even without exit confirmation. This is not a proven cause of previous CDP timeouts.

## Implementation and safety

`tools/browser-smoke-process.mjs`: independent exit confirmation, default 2 s graceful plus 2 s forced deadline, no profile deletion on unconfirmed exit or hard signal error, remove only owned listeners/timer, release owned stderr/child handles on failed shutdown, preserve cause chain and both primary/cleanup failures. A false signal return racing a subsequently confirmed exit is benign. `tools/browser-smoke.mjs`: all smoke branches share this cleanup, startup ChildProcess error preserved, full success message only after cleanup. No broad PID kill, no process-tree termination claim, no production/runtime or dependencies changed. Revert ordinary PR if required.

## Local evidence (06.12.2026)

- Node v24.13.0 Windows, `node --test tests/browser-smoke-process.test.mjs tests/browser-smoke-config.test.mjs`: 11/11 PASS, exit 0. Real owned Node child exits before physical profile removal; on Windows SIGTERM is OS termination, Linux ignored-TERM live escalation is required in CI. Fake scenarios cover unconfirmed exit, synchronous exit, existing signal, actual signal errors/false, physical marker bytes, primary+cleanup error and handle release.
- Syntax checks of both tooling files PASS; git diff --check PASS.
- Actual Chromium `ZPE_BLOCKED_STORAGE_BROWSER_ONLY=1 node tools/browser-smoke.mjs`, isolated TEMP/TMP parent: blocked localStorage, startup, settings, Learning Center, File New, protocol file:, exit 0, 2.35 s, zero remaining owned profiles. No intentionally stubborn real Chromium or descendant-process proof.
- Full local check and full Chromium NOT RUN: observed CPU 91–100%, RAM initially 93% with 1147 MiB free, later 3439 MiB free. No gates weakened. Exact-head and exact-main CI required.
- Prior [v1.50.0 acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/440#issuecomment-7453064677) is separate; no claim of full Adobe compatibility or measured preview peak.
- #120 remains BLOCKED after prior DENIED; no bypass.

## Remaining

Local build PASS (749e01e1260e2861), four generated artifacts unchanged. Remaining: changed blob/tree parity, forward update existing #118, engineering review, review threads and 13/13 exact-head checks, guarded squash, 13/13 exact-main checks, acceptance comment and readback. Do not mark DONE until completed.
