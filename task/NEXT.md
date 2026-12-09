# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-NON-SEPARABLE
PRIORITY: P1, HIGH
STATUS: LOCAL CANDIDATE v1.55.0, not ACCEPTED
BASE MAIN SHA: 70c7a1f0e1c5b14d6d57e662cfff5c5e1a6dd684
BASE TREE: 633480dbbfafb2d06a08f3f4aaa4bbe3bb512c7d (local equivalent 98d0e404ae5c02cd3818dce8dfeb8eb999adfbd2)
ACTIVE BRANCH: feat/psd-rgb16-independent-non-separable-20261209
ACTIVE PR: none at time of local preparation
LAST VERIFIED MAIN: #446 ACCEPTED (bounded Color Dodge/Burn), v1.54.0 build d3cac79d80278a23; exact main 70c7a1f0e1c5b14d6d57e662cfff5c5e1a6dd684 tree 633480dbbfafb2d06a08f3f4aaa4bbe3bb512c7d. Core 48249765946 + Independent 48249765777 SUCCESS, 13/13 jobs, 1948/1948 tests, 19 Chromium journeys/38 roundtrips, 16 ZIPs/14 summaries/42 receipts audited, independent native PSD16/PSB32 raw words. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/446#issuecomment-7543697257). No Adobe-authored parity or true operation peak.

2026-12-09 — P1 HIGH CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-NON-SEPARABLE / v1.55.0 LOCAL CANDIDATE. Exactly two independent root isolated encoded-sRGB16 groups; all 16 modes at either group boundary, Normal rasters only. Common mode allowlist and compositor, unchanged other guards. RED 0/1 -> GREEN 1/1; final focused + version 49/49 PASS. 112 new ordered pairs x 24 fixtures = 2688 synthetic word-oracle cases, typed preview, raw merged/editable PSD/PSB words, independent Lr16 wire parser, source immutability. Hue/Saturation source/backdrop mutation rejected and restored byte-for-byte. Actual Windows Chromium file:// 27 journeys/54 roundtrips PASS (8 new/16 roundtrips), Properties, History, ZPE, reimport. Build 2d6af54ae4a0e10d; four generated artifacts deterministic, syntax and diff PASS. Full Windows check NOT RUN (2604 MiB RAM, CPU 85%); broad browser suites NOT RUN under resource gate. Exact integrated and exact-main Core + Independent required. Parent PSD CAP and 003T remain IN PROGRESS.

REMAINING ACCEPTANCE / NEXT ACTION: verify exact local tree; publish identical candidate tree and verify fresh exact integrated Core + Independent; guarded merge only after fresh governance gate proof; separate exact-main acceptance and artifact audit. See task/cap-psd-rgb16-independent-non-separable.md. Do not mark DONE early or repeat accepted #446 without regression reason.

BLOCKERS / LIMITS: #120 previously DENIED, no bypass. No full Adobe compatibility, measured operation peak, continuous Worker absence, all-descendant exit or Worker-to-PID proof. Parent PSD CAP and 003T remain IN PROGRESS. Old open PRs require independent review, not batch merge. Prior risk triage on v1.51.0: old test-only PR patches #108, #109, #110, #111, #116 applied temporarily, respective suites passed (20/11/20/17/11), original tests restored. #119 ICC golden and #123 font generation separate maintenance scopes; no regeneration invoked.

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
