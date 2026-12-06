# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: BUG-WORKER-CONTROL-PROFILE-CLEANUP
PRIORITY: P1 (diagnostic reliability), MEDIUM
STATUS: CANDIDATE #444, not ACCEPTED
BASE MAIN SHA: 96e858b9a9e34006909c1b12c0751589065d1a96
BASE TREE: b57b20c3a6a9c6807d88612c56b903a11be0b88d (local equivalent a89f9f79fd20a1594a3d5ca9dfe37453bb0ae446)
ACTIVE BRANCH: quality/worker-control-cleanup-20261206
ACTIVE PR: [#444](https://github.com/zeter1/ZeTer-Photo-Editor/pull/444)
LAST VERIFIED MAIN: #443 ACCEPTED (bounded), v1.52.0 build ab294ddc543feeff; [Core SUCCESS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47664764620), [Independent SUCCESS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47664764630), 13/13 jobs, 1944/1944 Linux tests, 11 Chromium journeys/22 roundtrips, 16 ZIPs, 14 summaries, 42 actual receipts and bounded native binary oracle audited. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/443#issuecomment-7459676485). #442 and #289 previously ACCEPTED.

2026-12-06 — #444: main Worker-control smoke must confirm exit of its own Chromium launcher before removing the temporary profile, retain the profile if exit is unconfirmed, preserve the original error and never publish a false receipt. Reuse existing browser-smoke-process helper; no runtime, CI-policy, evidence-predicate or version change. Historical RED 0/2 -> GREEN 40/40, real Windows Worker control and CLI PASS on the old base, Windows full check 5 known Linux-only failures (not PASS); old PR Core SUCCESS. See task/bug-worker-control-profile-cleanup.md. Integrated candidate requires fresh exact-head checks.

REMAINING ACCEPTANCE / NEXT ACTION: verify integrated diff and generated parity, targeted cleanup/evidence regressions, actual new-head Core; Independent as applicable (check path filters). Fresh merge-gate proof, guarded merge, then separate actual-main applicable gates and bounded Worker evidence audit. Do not mark DONE before acceptance. No repeat of #443 accepted scope without a regression reason.

BLOCKERS / LIMITS: #120 previously DENIED, no bypass. No full Adobe compatibility, measured operation peak, continuous Worker absence, all-descendant exit or Worker-to-PID proof. Parent PSD CAP and 003T remain IN PROGRESS. Old open PRs require independent review, not batch merge. Prior risk triage on v1.51.0: old test-only PR patches #108, #109, #110, #111, #116 applied temporarily, respective suites passed (20/11/20/17/11), original tests restored. #119 ICC golden and #123 font generation separate maintenance scopes; no regeneration invoked.

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
