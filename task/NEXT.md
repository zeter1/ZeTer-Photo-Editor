# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: BUG-BROWSER-SMOKE-PROCESS-CLEANUP
PRIORITY: P1, MEDIUM (CI reliability and temporary-profile safety; tooling only)
STATUS: LOCAL CANDIDATE — not ACCEPTED; product v1.50.0 unchanged
BASE MAIN SHA: 68a1df277ad4b2bf0dd9aefea0babca96a25d835
BASE TREE: bce0daaf54ea35b0cbe78857f4ded3ca39c5af5b (local equivalent f23cd9b472903620c25561382141e3873cbda8d8)
ACTIVE PR: [#118](https://github.com/zeter1/ZeTer-Photo-Editor/pull/118) — previous head 1dc0c1b686d1983bc94dc9edddd77d6751a4a975, forward adaptation in separate local branch quality/browser-smoke-cleanup-forward-20261206
LAST VERIFIED MAIN: v1.50.0 [#440 ACCEPTED](https://github.com/zeter1/ZeTer-Photo-Editor/pull/440#issuecomment-7453064677), exact main 68a1df277ad4b2bf0dd9aefea0babca96a25d835; Build 749e01e1260e2861; 13/13 exact-head and exact-main SUCCESS. Parent PSD CAP IN PROGRESS.

CANDIDATE: shutdown confirms process exit independently of signal delivery, bounded SIGTERM/SIGKILL, owned listener/timer/handle release, retain profile on failure, preserve primary and cleanup error causes. Exact-base RED (only SIGTERM, exit listener retained); old #118 helper RED 1/2; GREEN 11/11 focused including real Windows Node child and physical profile bytes. Real Chromium file:// blocked-storage startup/settings/Learning Center/File New PASS, exit 0, no profile remaining in isolated temp parent. See [profile journal](bug-browser-smoke-process-cleanup.md).

REMAINING ACCEPTANCE / NEXT ACTION: local build PASS, four generated artifacts unchanged; verify changed blob/tree parity, forward-update existing #118 without force; review, no unresolved threads, exact-head 13/13 SUCCESS, guarded squash expected head, separate exact-main 13/13 SUCCESS, publish acceptance. Full local check and full Chromium not run under high CPU load; mandatory CI unchanged. No causal link to prior CDP timeout proven.

BLOCKERS / LIMITS: #120 Windows safe filenames BLOCKED, prior Bridgerator DENIED, no evidence of authorized removal; local RED preserved, no bypass. Adobe-authored oracle and camera DNG remain open. No full Adobe compatibility or measured 32 MiB peak claim. Independent encoded-sRGB16 groups remain limited to exactly two root isolated groups, Normal/Multiply/Screen/Overlay/Hard Light and Normal raster children; all preexisting guards retained.

NEXT FUNCTIONAL SLICE after higher priority defects and acceptance: CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-DARKEN-LIGHTEN, bounded existing two-group topology and shared compositor; word-domain oracle, negative guards, PSD/PSB, typed preview, real Chromium, exact gates.

2026-12-05 — v1.48.0 / #438 ACCEPTED, bounded nested isolated RGB16 raster blend DONE. PR head c7170c613a0c5e1ed47cf006a3a91ec22134578d; main 758caaf9988f74a58a47a9b92635fbe15f939ab4; tree f4874c4eb36f42fe132bf0da6311a35e9a023c3f; Build 773e4fd153f7bd5f. Exact-head and exact-main 13/13 SUCCESS; main Core https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098003 ; Independent https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47543098012 ; acceptance https://github.com/zeter1/ZeTer-Photo-Editor/pull/438#issuecomment-7441542810 .

See task/CAPABILITY_MATRIX.md, task/002-psd-folder-group-mask.md and docs/testing/TEST_MATRIX.md.
