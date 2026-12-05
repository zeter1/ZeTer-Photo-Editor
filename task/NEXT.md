# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-GROUPS / v1.49.0
PRIORITY: P1, HIGH
STATUS: LOCAL CANDIDATE — not ACCEPTED
BASE MAIN SHA: 758caaf9988f74a58a47a9b92635fbe15f939ab4
ACTIVE PR: none at local verification; branch feat/psd-rgb16-independent-groups-20261205
LAST VERIFIED MAIN: v1.48.0 #438 ACCEPTED, exact main 13/13 SUCCESS; tree f4874c4eb36f42fe132bf0da6311a35e9a023c3f, Build 773e4fd153f7bd5f.

P1 CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-GROUPS / v1.49.0 LOCAL CANDIDATE, HIGH. Exactly two independent root isolated encoded-sRGB16 groups (Normal/Multiply/Screen; Normal rasters), with interposed root rasters, shared bounded topology planner for preview/export. No additional group count/depth or nested blend expansion. Unique IDs, parents/cycles/contiguity, visibility, opacity, masks, direct backdrop and resource caps guarded. New RED 1/2; focused GREEN 66/66; synthetic independent word-domain oracle, real Chromium file:// PSD/PSB, History, ZPE Blob save/reopen, full dedicated PSD profile exit 0 (127.88s). Windows npm run check exit 1: 1901 tests, 1886 PASS, 10 SKIP, 5 known Linux-only cgroup FAIL; no weakened gate. Build 9278c18f427f2173. Exact-head/main Linux acceptance still mandatory. 32 MiB preview estimate is not measured peak. Adobe-authored oracle BLOCKED. See task/002-psd-folder-group-mask.md and task/NEXT.md.

REMAINING ACCEPTANCE: verify local commit/tree and all changed blobs; publish only identical tree based on exact current main; review actual PR diff, all 13 exact-head checks, guarded merge, then all 13 exact-main checks before ACCEPTED/DONE. Do not duplicate PRs.

NEXT ACTION: complete publication and acceptance of this bounded candidate; re-evaluate P0/P1 and remaining topology combinations only after verification.

BLOCKERS / LIMITS: #120 Windows safe filenames remains BLOCKED: prior Bridgerator DENIED, no evidence of authorized removal; existing branch and RED test preserved, no bypass. No claim of full Adobe compatibility, no measured 32 MiB peak, no additional group count/depth, independent groups currently limited to Normal/Multiply/Screen and Normal rasters. Preserve preexisting guards. Windows Linux-only cgroup FAIL is not PASS. Adobe-authored oracle and camera DNG remain open.

2026-12-05 — v1.48.0 / #438 ACCEPTED, bounded nested isolated RGB16 raster blend DONE. PR head c7170c613a0c5e1ed47cf006a3a91ec22134578d; main 758caaf9988f74a58a47a9b92635fbe15f939ab4; tree f4874c4eb36f42fe132bf0da6311a35e9a023c3f; Build 773e4fd153f7bd5f. Exact-head and exact-main 13/13 SUCCESS; main Core https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098003 ; Independent https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098012 ; acceptance https://github.com/zeter1/ZeTer-Photo-Editor/pull/438#issuecomment-7441542810 .

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
