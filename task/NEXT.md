# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-DODGE-BURN
PRIORITY: P1, HIGH
STATUS: LOCAL CANDIDATE v1.54.0, not ACCEPTED
BASE MAIN SHA: f2c22351439cff8b1a54cf2380994630fb1c5ada
BASE TREE: 621c80eddbbff3d0da708632efac595ec7dd9c10 (local equivalent cf607dd4559b209e2bc1d274ec7c82fb33e3bb35)
ACTIVE BRANCH: feat/psd-rgb16-independent-dodge-burn-20261206
ACTIVE PR: none at time of local preparation
LAST VERIFIED MAIN: #445 ACCEPTED (bounded Soft Light), v1.53.0 build 8c3a25d96cb678dc; exact main f2c22351439cff8b1a54cf2380994630fb1c5ada tree 621c80eddbbff3d0da708632efac595ec7dd9c10. Core 47676838755 + Independent 47676838742 SUCCESS, 13/13 jobs, 1947/1947 tests, 15 Chromium journeys/30 roundtrips, 16 ZIPs/14 summaries/42 receipts audited, independent native PSD16/PSB32 raw words. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/445#issuecomment-7461448783). No Adobe-authored parity or true operation peak.

2026-12-06 — P1 HIGH CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-DODGE-BURN / v1.54.0 LOCAL CANDIDATE. Exactly two independent root isolated encoded-sRGB16 groups; twelve modes at either boundary, Normal rasters only. Existing shared compositor; unchanged other guards. RED 0/1 -> GREEN 47/47 focused; final with version 48/48 PASS. 44 new ordered pairs x 16 fixtures = 704 synthetic word-oracle cases, typed preview, exact raw merged/editable PSD/PSB words, independent Lr16 wire parser, source immutability. Both backdrop endpoint mutations rejected and restored byte-for-byte. Four additional Chromium journeys authored (19/38 total), NOT RUN. Windows resource gate BLOCKED (1663 MiB / CPU 97%); full check NOT RUN. Build d3cac79d80278a23, deterministic rebuild, syntax PASS. Not published, no exact-head/main CI. Parent CAP and 003T remain IN PROGRESS.

REMAINING ACCEPTANCE / NEXT ACTION: verify exact local tree; publish identical candidate tree and verify fresh exact-head Core + Independent; resource-gated Windows browser/full check as applicable; guarded merge only after fresh gate proof; separate exact-main acceptance and artifact audit. See task/cap-psd-rgb16-independent-dodge-burn.md. Do not mark DONE early or repeat accepted #445 without regression reason.

BLOCKERS / LIMITS: #120 previously DENIED, no bypass. No full Adobe compatibility, measured operation peak, continuous Worker absence, all-descendant exit or Worker-to-PID proof. Parent PSD CAP and 003T remain IN PROGRESS. Old open PRs require independent review, not batch merge. Prior risk triage on v1.51.0: old test-only PR patches #108, #109, #110, #111, #116 applied temporarily, respective suites passed (20/11/20/17/11), original tests restored. #119 ICC golden and #123 font generation separate maintenance scopes; no regeneration invoked.

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
