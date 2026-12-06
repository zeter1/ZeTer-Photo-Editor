# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-DIFFERENCE-EXCLUSION
PRIORITY: P1, HIGH
STATUS: LOCAL CANDIDATE v1.52.0, not ACCEPTED
BASE MAIN SHA: c5ca8abbc2def02394716bde0ed126a1e293bd86
BASE TREE: 923247d0b7f34e72186661c2bcaf8e3d68eeded6 (local equivalent 4bcefe5deba37b405e5ee3f7cbd0d83aee7d3497)
ACTIVE BRANCH: feat/psd-rgb16-independent-difference-exclusion-20261206
ACTIVE PR: not created at this checkpoint
LAST VERIFIED MAIN: #442 ACCEPTED (bounded), v1.51.0 build ed19557b502e5204, exact main/tree above; [Core SUCCESS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47656280943), [Independent SUCCESS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47656280933), 13/13 jobs; all 16 ZIPs, 14 summaries, 42 actual receipts and bounded native binary oracle audited. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/442#issuecomment-7458738522). #289 previously ACCEPTED / #441 MERGED; no replay needed.

2026-12-06 — P1 CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-DIFFERENCE-EXCLUSION / v1.52.0 LOCAL CANDIDATE. Exactly two independent root isolated encoded-sRGB16 groups; nine modes at either boundary, Normal rasters only. Existing native compositor; no widened guards. RED 0/1 (native export refusal) -> GREEN 43/43; final focused + version checks 44/44 PASS. 32 new ordered mode pairs × eight fixtures = 256 synthetic word-oracle cases, typed preview, exact raw merged/editable PSD/PSB words, independent Lr16 wire parser and source immutability. Difference/Exclusion formula swaps both rejected; originals restored. Four additional actual Chromium journeys authored (11 journeys / 22 roundtrips total), NOT RUN on this candidate: Windows RAM/CPU resource gate blocked twice (2580 MiB/100%, 2299 MiB/100%). Full Windows npm check NOT RUN under load. Build ab294ddc543feeff. Exact-head and exact-main Linux Core + Independent pending; no Adobe-authored oracle or measured memory peak. Parent CAP IN PROGRESS.

REMAINING ACCEPTANCE / NEXT ACTION: verify resource gate immediately before each Chromium launch; run targeted independent groups (11 journeys / 22 roundtrips), dedicated PSD smoke, general file:// smoke and full check when safe. Exact PR-head Core + Independent, guarded merge and separate exact-main Core + Independent + artifact audit. Do not mark DONE before acceptance.

BLOCKERS / LIMITS: #120 previously DENIED, no bypass. Adobe-authored oracle unavailable. No widened geometry, number of groups, nested topology, non-Normal raster children or memory budget. 32 MiB preview estimate not measured peak. Old open PRs require independent review, not batch merge. Prior risk triage on v1.51.0: old test-only PR patches #108, #109, #110, #111, #116 applied temporarily, respective suites passed (20/11/20/17/11), original tests restored. #119 ICC golden and #123 font generation separate maintenance scopes; no regeneration invoked. No confirmed higher-priority functional regression.

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
