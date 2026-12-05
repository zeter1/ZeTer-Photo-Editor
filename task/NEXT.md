# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-CONTRAST
PRIORITY: P1, HIGH
STATUS: LOCAL CANDIDATE 1.50.0 — not ACCEPTED
BASE MAIN SHA: 0af91a2d7ffa493480b738d0544cab6a5b1c89c6
BASE TREE: 2fa8d380b78948d510a3db7df737fa4cc3373581 (local equivalent 2b0ee8822f073d14e2b00b7bed45d412bba68009)
LOCAL BRANCH: feat/psd-rgb16-independent-contrast-20261205
LAST VERIFIED MAIN: v1.49.0 #117 ACCEPTED, exact head da6354f30f511291baca508e4eeac490bf95524d, main 0af91a2d7ffa493480b738d0544cab6a5b1c89c6, Build 9278c18f427f2173, exact-head and exact-main 13/13 SUCCESS. Acceptance https://github.com/zeter1/ZeTer-Photo-Editor/pull/117#issuecomment-7442586874 ; Core https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47549709582 ; Independent https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47549709571 .

CANDIDATE: add Overlay/Hard Light to existing independent-group allowlist only, shared native compositor. Exactly two root isolated encoded-sRGB16 groups, Normal rasters; no extra count/depth/modes. RED 0/1 -> GREEN 41/41 focused; 16 new mode pairs x 4 fixtures = 64 oracle cases and 4 added negative checks. Genuine Chromium file:// targeted three mode pairs / six PSD/PSB journeys PASS. Windows npm run check (after version-marker correction) 1916 total / 1901 PASS / 10 SKIP / 5 known Linux-only FAIL (exit 1). Candidate Build 749e01e1260e2861; bundle 99209e5836d7b5703894316c33fe867a71c1726c; worker unchanged 5a435a33d092b5f3179a0cc0f0bdbd91a3d53275.

LOCAL FULL BROWSER: npm run test:browser exit 0, 98.18 s (CPU 5% before launch); npm run test:browser:psd-clipped-raster exit 0, 82.30 s, all prior and new native cases. The previous #117 local CDP timeout did not recur here; no proven root cause. Initial 1.50.0 check also failed version marker consistency; fixed the CHANGELOG heading and reran, only five known Linux-only failures remain.

NEXT ACTION: verify reproducible build and local commit/tree, publish candidate through GitHub with identical blobs/tree, review and gate exact-head/exact-main 13/13 before ACCEPTED. #118 cleanup issue still present in browser-smoke finally; not proven cause of Windows timeout. No weakening gates.

BLOCKERS / LIMITS: #120 Windows safe filenames BLOCKED, prior Bridgerator DENIED, no evidence of authorized removal; local RED preserved, no bypass. Previous #117 repeat full browser Windows CDP timeout, CPU 93-99%, cause not proven; exact-main CI green and previous local browser pass. No claim of full Adobe compatibility, no measured 32 MiB peak, no additional group count/depth; independent groups limited to Normal/Multiply/Screen/Overlay/Hard Light and Normal rasters. Preserve preexisting guards. Adobe-authored oracle and camera DNG remain open.

2026-12-05 — v1.48.0 / #438 ACCEPTED, bounded nested isolated RGB16 raster blend DONE. PR head c7170c613a0c5e1ed47cf006a3a91ec22134578d; main 758caaf9988f74a58a47a9b92635fbe15f939ab4; tree f4874c4eb36f42fe132bf0da6311a35e9a023c3f; Build 773e4fd153f7bd5f. Exact-head and exact-main 13/13 SUCCESS; main Core https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098003 ; Independent https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098012 ; acceptance https://github.com/zeter1/ZeTer-Photo-Editor/pull/438#issuecomment-7441542810 .

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
