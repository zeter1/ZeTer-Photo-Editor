# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND
PRIORITY: P1, HIGH
STATUS: TODO / DoR identified; no runtime candidate yet
BASE MAIN SHA: e808ba0b54cc542d04469bd37d69f6ecbd676449
BASE TREE: 3818da2d040e57ac8fbcf876231ece97bdedd76b
ACTIVE IMPLEMENTATION BRANCH/PR: none
LAST VERIFIED MAIN: #449 ACCEPTED (bounded), v1.56.0 build a4b6b09171c2bdc9

2026-12-09 — **#449 ACCEPTED (bounded)**, CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-RASTER-BLEND, v1.56.0 build a4b6b09171c2bdc9. Exact main `e808ba0b54cc542d04469bd37d69f6ecbd676449`, tree `3818da2d040e57ac8fbcf876231ece97bdedd76b` equals verified integrated tree (3d0a3a69a8f748fe32252bfaf940bb81f0dba4f8). [Exact-main acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/449#issuecomment-7549138686); [Core 48284295964](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48284295964), [Independent 48284295872](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48284295872), 13/13 jobs, 1950/1950 tests, 1152 oracle cases, 31 real Chromium file:// journeys/62 PSD/PSB roundtrips. All 39 fresh ZIPs checked against API/upload SHA-256, size and CRC; 14 genuine-photo summary and 42 receipt hashes verified, independent binary word readback, Worker control and coverage reviewed. Scope: all 16 raster modes inside either of exactly two contiguous independent root isolated encoded-sRGB16 groups; root/interposed rasters remain Normal. Parent PSD CAP and 003T remain IN PROGRESS. No new Windows full check, Adobe-authored parity, measured operation peak, continuous Worker absence or Worker-to-PID proof.

NEXT ACTION: establish fresh base and resource gates; create isolated worktree; author RED independent word/wire tests for all common root/interposed raster modes in the two existing group topologies. Inspect nativeRgb16IsolatedGroup, prepareNativeRgb16GroupPreview and export eligibility together. Then minimal shared-path implementation, mutation/focused tests, actual UI/History/ZPE/PSD/PSB journeys and guarded PR workflow. See [ROADMAP](ROADMAP.md) for precise scope/DoD. No new group count/depth, clipping, ICC/CMYK/HDR, vector-mask, transform or adjustment eligibility; unchanged memory caps.

BLOCKERS / LIMITS: Windows heavy gate >=2500 MiB free and <=75% CPU; latest observed free 1338416 KiB, below threshold; full local check NOT RUN. #120 previously DENIED, no bypass. Other old open PRs #108/#109/#110/#111/#116/#119/#123 need independent review, not batch merge. Prior v1.51.0 test-only patch triage #108/#109/#110/#111/#116 20/11/20/17/11 passed and restored; #119 ICC golden and #123 font generation separate maintenance. Adobe-authored / camera oracle and true peak remain open. No runtime edits made by roadmap reconciliation.

Sources: [ROADMAP](ROADMAP.md), [CAPABILITY_MATRIX](CAPABILITY_MATRIX.md), [#449 journal](cap-psd-rgb16-independent-raster-blend.md), [TEST_MATRIX](../docs/testing/TEST_MATRIX.md).
