# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: BUG-BUILD-ARTIFACT-PUBLICATION / existing PR #117
PRIORITY: P1, HIGH (build integrity)
STATUS: LOCAL CANDIDATE — not ACCEPTED
BASE MAIN SHA: c4e37e60c4fa8132f455194037fda7015eedbe95
ACTIVE PR: https://github.com/zeter1/ZeTer-Photo-Editor/pull/117 ; previous head 40a5bb902a9847ad897a43a07448beb48489e5f7; local branch quality/build-artifact-rollback-forward-20261205
LAST VERIFIED MAIN: v1.49.0 #439 ACCEPTED; exact main 13/13 SUCCESS; tree 0aec341215684d7bcf7c4bc8b691eb34fec8230b, Build 9278c18f427f2173. Acceptance https://github.com/zeter1/ZeTer-Photo-Editor/pull/439#issuecomment-7442092655 ; Core https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47546565278 ; Independent https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47546565276 .

REMAINING ACCEPTANCE: verify local candidate commit/tree, adapt existing #117 via normal fast-forward update preserving history, verify actual diff and all changed blobs. Exact-head and exact-main 13/13 gates mandatory. No merge on FAIL or unknown gate. See task/bug-build-artifact-publication.md. Current evidence: integration RED 0/1 -> GREEN 1/1; focused 20/20; Windows npm check 1915 total / 1900 PASS / 10 SKIP / 5 known Linux-only FAIL (exit 1); real Chromium file:// full browser PASS 107.88s; unchanged all four generated artifacts. Build-only, no version bump. Single writer; not crash-atomic.

NEXT ACTION: publish verified candidate to existing #117, review and complete acceptance. Re-evaluate P0/P1 after acceptance. Next independent native slice option: two independent root isolated encoded-sRGB16 groups Overlay/Hard Light (same topology and Normal raster children; common compositor, independent word oracle, negative guards, real browser History/ZPE/PSD/PSB); no simultaneous expansion of depth/count.

BLOCKERS / LIMITS: #120 Windows safe filenames BLOCKED, prior Bridgerator DENIED, no evidence of authorized removal; local RED preserved, no bypass. No claim of full Adobe compatibility, no measured 32 MiB peak, no additional group count/depth; independent groups limited to Normal/Multiply/Screen and Normal rasters. Preserve preexisting guards. Windows Linux-only cgroup FAIL is not PASS. Adobe-authored oracle and camera DNG remain open.

2026-12-05 — v1.48.0 / #438 ACCEPTED, bounded nested isolated RGB16 raster blend DONE. PR head c7170c613a0c5e1ed47cf006a3a91ec22134578d; main 758caaf9988f74a58a47a9b92635fbe15f939ab4; tree f4874c4eb36f42fe132bf0da6311a35e9a023c3f; Build 773e4fd153f7bd5f. Exact-head and exact-main 13/13 SUCCESS; main Core https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098003 ; Independent https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098012 ; acceptance https://github.com/zeter1/ZeTer-Photo-Editor/pull/438#issuecomment-7441542810 .

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
