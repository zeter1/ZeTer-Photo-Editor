# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: BUG-CDP-WORKER-TARGET-CENSUS / [#289](https://github.com/zeter1/ZeTer-Photo-Editor/issues/289)
PRIORITY: P1, MEDIUM (CI evidence integrity and reliability; test tooling only)
STATUS: IN PROGRESS — diagnostic candidate only; not a fix, not ACCEPTED
BASE MAIN SHA: 2bff1f94dd92ffa1b6678c930418cf91d68f15da
BASE TREE: 197769643e576feeb6c5f49380b15e17bc5790eb (local equivalent 14a44d8542b138901939ed7aec6492dd25ffc2d2)
ACTIVE PR: diagnostic branch quality/worker-target-diagnostics-20261206; any draft publication is for Linux evidence only, not a merge candidate.
LAST VERIFIED MAIN: v1.50.0 [#118 ACCEPTED](https://github.com/zeter1/ZeTer-Photo-Editor/pull/118#issuecomment-7453514420), Build 749e01e1260e2861; parent PSD CAP IN PROGRESS.

DIAGNOSTIC: historical Linux [attempt 1](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39264221302/job/118099472181) confirms held-target timeout, without identity snapshot; [prior Windows evidence](https://github.com/zeter1/ZeTer-Photo-Editor/issues/289#issuecomment-7453505353) confirms earlier short-context timeout and unrelated service_worker census churn. The new local diagnostic correlates unique harness-created blob script URLs only in memory, logs opaque target IDs/types/context flags, validates the entire returned CDP list including the controller page, and records missing/ambiguous matches and sticky candidate IDs. The acceptance predicates, verifier schema, timeout, independent acknowledgements and gap semantics are unchanged. Focused 14/14 PASS (2 new synthetic diagnostic tests); build and generated-artifact parity PASS. No new real run yet: Windows resource gate prevented launch.

REMAINING ACCEPTANCE / NEXT ACTION: repeat real Chromium file:// with sanitized identity snapshots on Windows and Linux; distinguish controlled dedicated target still listed vs unrelated census churn. Use actual candidate-ID evidence and independently acknowledged execution, not a count or guessed PID. If identity cannot be established, leave unknown and fail closed. Only after distinguishing failure mechanism, implement minimal fix and independent RED/GREEN plus sticky-ID, unrelated-target, duplicate/missing snapshot and forged-artifact negatives; repeat real Chromium, full Linux CI, exact-head and exact-main 13/13, guarded squash only after gates. No relation to #118 proven; do not claim Chromium descendant exit.

BLOCKERS / LIMITS: #120 Windows safe filenames BLOCKED (previous Bridgerator DENIED; no authorized removal); local RED preserved, no bypass. Adobe-authored oracle and camera DNG remain open. No full Adobe compatibility or measured 32 MiB peak claim. Independent encoded-sRGB16 groups remain limited to exactly two root isolated groups, Normal/Multiply/Screen/Overlay/Hard Light and Normal raster children; all preexisting guards retained.

NEXT FUNCTIONAL SLICE after higher priority defects: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-DARKEN-LIGHTEN, proposed v1.51.0, bounded existing two-group topology and shared compositor; word-domain oracle, negative guards, PSD/PSB, typed preview, real Chromium, exact gates.

2026-12-05 — v1.48.0 / #438 ACCEPTED, bounded nested isolated RGB16 raster blend DONE. PR head c7170c613a0c5e1ed47cf006a3a91ec22134578d; main 758caaf9988f74a58a47a9b92635fbe15f939ab4; tree f4874c4eb36f42fe132bf0da6311a35e9a023c3f; Build 773e4fd153f7bd5f. Exact-head and exact-main 13/13 SUCCESS; main Core https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098003 ; Independent https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098012 ; acceptance https://github.com/zeter1/ZeTer-Photo-Editor/pull/438#issuecomment-7441542810 .

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
