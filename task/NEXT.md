# NEXT - ZeTer Photo Editor

> **CURRENT TASK/ID:** P1 CAP-PSD-NATIVE-NESTED-ISOLATED-RGB16-OVERLAY-HARDLIGHT / v1.47.51.
> **PRIORITY:** P1 native precision.
> **STATUS:** IN PROGRESS — existing local implementation forward-ported; exact remote head and separate main acceptance required.
> **BASE MAIN SHA:** `0d20429aac63c23b5989b9301c109b1f205aff4f`
> **LAST VERIFIED MAIN:** [#122](https://github.com/zeter1/ZeTer-Photo-Editor/pull/122) ACCEPTED: exact main `0d20429aac63c23b5989b9301c109b1f205aff4f`, tree `c576868747dfb59ea19a2a454c448a7a9a0cccaa` identical to verified head `e62a39f321c890d9e9de12bc52d426cdf422f321`; [head core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47509318189), [head independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47509318172), [main core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47509871049), [main independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47509871051), 13/13 checks on each. Startup no longer fails on blocked localStorage; settings temporary when denied.
> **ACTIVE CANDIDATE:** [branch](https://github.com/zeter1/ZeTer-Photo-Editor/tree/feat/psd-rgb16-nested-contrast-20261205), based on accepted main; parent CAP IN PROGRESS.
> **IMPLEMENTATION:** Exactly two contiguous isolated encoded-sRGB16 groups, Normal/Multiply/Screen/Overlay/Hard Light on either, Normal native raster children only. Existing shared typed compositor, Overlay backdrop pivot and Hard Light source pivot, straight alpha, group mask and opacity once, bounded memory, editable hierarchy. Unsupported modes/topologies/precision continue explicit fallback or fail closed where native precision is mandatory. No new dependency; ordinary revert.
> **EVIDENCE:** Existing local implementation `4a4293e066413cf1e802c11acb1b3867fcb48308` (parent `ed0a92ab7cff3bff5130dcf60b0d47759437b500`): 18/18 non-task parent root entries match accepted main, all nine changed non-task Git blob SHAs match. Build `84b49f27123b1dce` reproduced with clean generated diff; fresh Windows Node v24.13.0 27/27 focused PASS; real dedicated Chromium file:// group-modes-only PASS exit 0 including nested Overlay and Hard Light PSD and PSB, actual inner/outer Properties, History, ZPE, native merged/editable words. Fresh npm run check FAIL: 1885 total / 1870 PASS / 10 SKIP / 5 known Linux-only proc/cgroup FAIL; no gate weakened. Historical RED 26/27 -> GREEN; independent word-domain synthetic 16 mode pairs x 3 alpha/mask/pivot fixtures, not Adobe-authored. Fresh Linux exact-head and exact-main gates required.
> **NEXT ACTION:** Read back actual PR/base/head, compare tree and complete diff, review/protection, all exact-head checks and independent CI; guarded squash only after gates PASS, then separate exact-main acceptance. If checks fail diagnose, do not bypass or weaken.
> **NEXT IMPLEMENTATION ACTION:** After acceptance inspect existing P1 #121 long-lasso forward candidate and current source, prioritize reproducible user-facing crash before expanding nested native blend modes (Darken/Lighten next if no blocking defect); do not duplicate already implemented work. RAW camera oracle remains blocked.
> **BLOCKERS:** Adobe-authored clipping/knockout oracle; genuine camera DNG/LibRaw; >2 levels, other nested blend modes, pass-through/clipping/adjustments/ICC/Float32/CMYK outside bounded scope.

## Short queue

1. P1 v1.47.51 exact-head and main acceptance.
2. P1 #121 long-lasso bounds crash: inspect and reconcile existing forward candidate on accepted main; no duplicate implementation.
3. P1 bounded nested native RGB16 Darken/Lighten (check prior candidates first).
4. P1 CAP-RAW-CAMERA-ORACLE (external reference blocked).
5. P2 Stage 6 Tiled Worker, Stage 8 ICC, Stage 2 vector masks.

[Stage 17a journal](002-psd-folder-group-mask.md) | [Capability matrix](CAPABILITY_MATRIX.md) | [task map](README.md).
