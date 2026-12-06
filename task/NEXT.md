# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-DARKEN-LIGHTEN
PRIORITY: P1, HIGH
STATUS: LOCAL CANDIDATE v1.51.0, not ACCEPTED
BASE MAIN SHA: e85d2820669508773d612d053a5cd44ef1585bf2
BASE TREE: b5da1a2b5fcdb283701aaea963497b343e56471d (local equivalent 5d6d2ec3ffec9eaa5cf54b72aa9d0964ca8477f2)
ACTIVE BRANCH: feat/psd-rgb16-independent-darken-lighten-20261206
ACTIVE PR: not created at this checkpoint
LAST VERIFIED MAIN: #289 ACCEPTED / #441 MERGED: exact main e85d2820669508773d612d053a5cd44ef1585bf2, tree b5da1a2b5fcdb283701aaea963497b343e56471d, v1.50.0 Build 749e01e1260e2861; [Core SUCCESS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47649936141), [Independent SUCCESS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47650604353), 13/13 jobs. Issue closed; scoped lifecycle/receipt v2 and cleanup accepted, not universal CDP census.

2026-12-06 — P1 CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-DARKEN-LIGHTEN / v1.51.0 LOCAL CANDIDATE. Exactly two independent root isolated encoded-sRGB16 groups; seven modes at either boundary, Normal rasters only. Shared native planner/compositor; unchanged topology/precision/ICC/geometry/resource guards. RED 0/1 -> GREEN 42/42 focused; 24 new ordered pairs x eight fixtures = 192 synthetic word-oracle cases, PSD/PSB raw merged words, editable words and typed preview, source immutability, independent Lr16 wire parser (native editable samples, group keys/section boundaries, mask words, lengths, opacity, visibility). Five intentional mutations rejected (min/max in each direction, order, squared opacity, RGB8 quantization), originals restored byte-for-byte. Actual Windows Chromium file:// targeted seven journeys / 14 roundtrips PASS, including four new journeys / eight roundtrips editing either group, Properties/Undo/Redo/ZPE save/reopen/export/reimport. Build ed19557b502e5204. Exact-head and exact-main Linux Core + Independent pending; no Adobe-authored oracle or measured memory peak. Parent CAP IN PROGRESS.

REMAINING ACCEPTANCE / NEXT ACTION: local verification complete; exact PR-head Core + Independent, guarded merge and separate exact-main Core + Independent. Do not mark DONE before acceptance.

BLOCKERS / LIMITS: #120 previously DENIED, no bypass. Adobe-authored oracle unavailable. No widened geometry, number of groups, nested topology, non-Normal raster children or memory budget. 32 MiB preview estimate not measured peak. Old open PRs require independent review, not batch merge. Risk triage: old test-only PR patches #108, #109, #110, #111, #116 applied temporarily to current candidate, all respective suites passed (20/11/20/17/11), original tests restored. #119 ICC golden and #123 font generation are separate maintenance scopes; no regeneration invoked. #120 remains blocked. No confirmed higher-priority functional regression.

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.

Local evidence: final npm check Windows 1928 PASS / 10 SKIP / 5 known Linux-only cgroup FAIL (1943 total, exit 1); targeted Chromium 14/14 PSD/PSB, full PSD smoke exit 0 (84.91 s), general file:// smoke exit 0 (105.93 s). Four generated artifacts byte-identical after rebuild. Initial check also had a version consistency failure (fixed) and transient ENOTEMPTY (not reproduced in two reruns). No merge before independent exact-head checks and exact-main acceptance.
