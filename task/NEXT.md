# NEXT - ZeTer Photo Editor

> **CURRENT TASK/ID:** P1 CAP-PSD-NATIVE-NESTED-ISOLATED-RGB16-NON-SEPARABLE / v1.47.57.
> **PRIORITY:** P1 native precision.
> **STATUS:** IN PROGRESS - local focused tests passed; predecessor #436 ACCEPTED.
> **BASE MAIN SHA:** `0bb5d5a5dbf940e3c7d571df89db68e4f201430a`
> **LAST VERIFIED MAIN:** 2026-12-05 — [#436](https://github.com/zeter1/ZeTer-Photo-Editor/pull/436) ACCEPTED: exact head `1c8933ab2ce270ec58712a16ee8a3a814e43ab23`, [head core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47536272567), [head independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47536272480), 13/13. Guarded squash main tree `3d37a227bc8d6bd6bcf7c7f5a9c42c3849217691` identical to exact head/local tree. Separate exact-main [core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47537190855), [independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47537190842), 13/13. v1.47.56 accepted.
> **IMPLEMENTATION:** Two contiguous isolated encoded-sRGB16 groups support all 16 modes on both boundaries, Normal native raster children only. Word-domain rational luminance/chroma projection fixes exact half-word rounding in the existing shared compositor. Bounded typed preview now supports non-separable modes, skips inactive masks, rejects invalid visible mask buffers and falls back for damaged image masks. Existing memory/topology/precision guards unchanged.
> **EVIDENCE:** Local RED 32/33 -> GREEN 34/34; separate inactive-mask RED -> GREEN; expanded focused 102/102. Synthetic independent word-domain oracle 112 ordered pairs x 12 fixtures = 1344, each PSD/PSB plus typed preview, native words, editable hierarchy and no source mutation. Build `8790710c11869764`. Actual Chromium file:// group-modes-only 24 journeys / 48 PSD/PSB roundtrips PASS; full Windows check exit 1: 1896 tests / 1881 PASS / 10 SKIP / 5 known Linux-only proc/cgroup FAIL, no new failures; repeat build identical. Full real Chromium PSD browser profile PASS exit 0. Exact GitHub acceptance pending. Not Adobe-authored. Worktree ZeTer-Photo-Editor-rgb16-nested-non-separable-20261205.
> **NEXT ACTION:** Commit and verify exact blobs/tree of locally verified candidate; Linux exact-head acceptance mandatory. Publish candidate on current main base, review diff/rules and all 13 exact-head jobs; guarded squash only after gates, then separate exact-main acceptance.
> **NEXT IMPLEMENTATION ACTION:** After ACCEPTED, re-evaluate remaining P0/P1 blockers and bounded native topology/precision gaps from capability matrix; preserve unsupported guards.
> **BLOCKERS:** Large real pointer gesture NOT VERIFIED; Adobe-authored PSD oracle; genuine camera DNG/LibRaw; >2 levels, pass-through/clipping/adjustments/ICC/Float32/CMYK outside bounded scope; precise preview outside bounded path not verified.

## Short queue

1. P1 v1.47.57 local browser/full check and exact PR/main acceptance.
2. P1 CAP-RAW-CAMERA-ORACLE (external reference blocked).
3. Re-evaluate remaining P1 bounded native PSD precision gaps.
4. P2 Stage 6 Tiled Worker, Stage 8 ICC, Stage 2 vector masks.

[Lasso journal](bug-lasso-large-bounds.md) | [Stage 17a journal](002-psd-folder-group-mask.md) | [Capability matrix](CAPABILITY_MATRIX.md) | [task map](README.md).
