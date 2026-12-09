# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-RASTER-BLEND
PRIORITY: P1, HIGH
STATUS: LOCAL CANDIDATE v1.56.0, not ACCEPTED
BASE MAIN SHA: 6cea3e0cc349391bbb06b7a6b3a804e3b3f5c81e
BASE TREE (local equivalent): e959ecae9427b82579073299cbb1b7ca63e1973f
ACTIVE BRANCH: feat/psd-rgb16-independent-raster-blend-20261209
ACTIVE PR: none at time of local preparation
LAST VERIFIED MAIN: #447 ACCEPTED (bounded group-boundary modes), v1.55.0 build 2d6af54ae4a0e10d; accepted main dfdb851ca73561d0032b2269edc5db1d1272be2d, Core 48266488166 and Independent 48266488025 SUCCESS, 13/13 jobs, 1949/1949 tests, 27 Chromium journeys/54 roundtrips and 16 ZIPs audited. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/447#issuecomment-7546328871). Current base #448 6cea3e0cc349391bbb06b7a6b3a804e3b3f5c81e adds CI coverage reporting; Core 48272231285 SUCCESS, no Independent push run returned.

2026-12-09 — P1 HIGH CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-RASTER-BLEND / v1.56.0 LOCAL CANDIDATE. All 16 raster modes inside either of exactly two contiguous independent root isolated encoded-sRGB16 groups; root/interposed rasters stay Normal, unchanged other guards and existing shared compositor. RED 0/1 -> GREEN 1/1; 1152 synthetic cases (16 modes x three positions x three group-mode pairs x eight fixtures), independent numerical and Lr16 wire oracle, typed preview, raw merged/editable PSD/PSB words and mask words, no source mutation. Mode-to-Normal mutation rejected and restored byte-for-byte; focused 47/47 PASS after updating obsolete topology negatives to still-invalid root blends. Four additional Chromium journeys authored, NOT RUN; Windows gate 2472 MiB / CPU 79% (requires >=2500 MiB and <=75%). Full Windows check NOT RUN, exact integrated Core + Independent required. Build a4b6b09171c2bdc9; repeat build all four generated artifacts byte-identical; final focused/version/worker cleanup suite 50/50 PASS. Fresh resource recheck 1936 MiB / CPU 68%, still below memory gate. Parent PSD CAP and 003T remain IN PROGRESS.

REMAINING ACCEPTANCE / NEXT ACTION: publish identical candidate tree as draft after local gates; fresh exact integrated Core + Independent including four additional browser journeys; audit artifacts and prove governance before guarded merge; separate exact-main acceptance and audit. See task/cap-psd-rgb16-independent-raster-blend.md.

BLOCKERS / LIMITS: #120 previously DENIED, no bypass. Windows browser/full-check resource gate not met; mandatory exact Linux CI pending. No Adobe-authored parity, measured operation peak, continuous Worker absence, all-descendant exit or Worker-to-PID proof. Build a4b6b09171c2bdc9; repeat build all four generated artifacts byte-identical; final focused/version/worker cleanup suite 50/50 PASS. Fresh resource recheck 1936 MiB / CPU 68%, still below memory gate. Parent PSD CAP and 003T remain IN PROGRESS. Old open PRs require independent review, not batch merge. Prior risk triage on v1.51.0: old test-only PR patches #108, #109, #110, #111, #116 applied temporarily, respective suites passed (20/11/20/17/11), original tests restored. #119 ICC golden and #123 font generation separate maintenance scopes; no regeneration invoked.

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
