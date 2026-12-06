# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-SOFT-LIGHT
PRIORITY: P1, HIGH
STATUS: LOCAL CANDIDATE v1.53.0, not ACCEPTED
BASE MAIN SHA: 1ca89cc8bc8d738d9ae40cfb60cf29cd9b5a872a
BASE TREE: dcfa382dd30ee81c2c92a1be3c68bbb5c833022c (local equivalent c8db6f2382954e72a9e03b272d0af44771b71b48)
ACTIVE BRANCH: feat/psd-rgb16-independent-soft-light-20261206
ACTIVE PR: none at time of local preparation
LAST VERIFIED MAIN: #444 ACCEPTED (bounded diagnostic reliability), v1.52.0 build ab294ddc543feeff; exact main 1ca89cc8bc8d738d9ae40cfb60cf29cd9b5a872a tree dcfa382dd30ee81c2c92a1be3c68bbb5c833022c. Core 47673552452 SUCCESS 12/12, 1946/1946, 11 Chromium journeys/22 roundtrips, real Worker control + CLI and bounded exact-main Worker ZIP audit PASS. Independent not triggered/not applicable (zero matching paths). [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/444#issuecomment-7460904457). No continuous absence, process-tree exit, real OS unconfirmed exit, peak or Worker-to-PID proof.

2026-12-06 — P1 CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-SOFT-LIGHT / v1.53.0 LOCAL CANDIDATE. Exactly two independent root isolated encoded-sRGB16 groups; ten modes at either boundary, Normal rasters only. Existing shared compositor; unchanged guards. RED 0/1 -> GREEN 46/46 focused incl. cleanup regression. 19 new ordered pairs × 12 fixtures = 228 synthetic word-oracle cases, typed preview, exact raw merged/editable PSD/PSB words, independent Lr16 wire parser, source immutability. Intentional cubic-to-sqrt mutation rejected; original restored. Four additional actual Chromium journeys authored (15 / 30 roundtrips total); Windows resource gate BLOCKED (1095 MiB / CPU 83%); browser/full check NOT RUN. Build 8c3a25d96cb678dc; final focused + version 47/47 PASS. Exact-head/main CI pending. No Adobe-authored oracle or measured memory peak. Parent CAP IN PROGRESS.

REMAINING ACCEPTANCE / NEXT ACTION: verify build/version parity; resource-gated real Chromium file:// and full check as applicable; publish candidate with identical tree and verify fresh exact-head Core + Independent; guarded merge only after fresh gate proof; separate exact-main acceptance and artifact audit. See task/cap-psd-rgb16-independent-soft-light.md. Do not mark DONE early. No repeat of #444 or #443 without regression reason.

BLOCKERS / LIMITS: #120 previously DENIED, no bypass. No full Adobe compatibility, measured operation peak, continuous Worker absence, all-descendant exit or Worker-to-PID proof. Parent PSD CAP and 003T remain IN PROGRESS. Old open PRs require independent review, not batch merge. Prior risk triage on v1.51.0: old test-only PR patches #108, #109, #110, #111, #116 applied temporarily, respective suites passed (20/11/20/17/11), original tests restored. #119 ICC golden and #123 font generation separate maintenance scopes; no regeneration invoked.

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
