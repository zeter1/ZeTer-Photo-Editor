# NEXT - ZeTer Photo Editor

> **CURRENT TASK/ID:** P1 BUG-LASSO-LARGE-BOUNDS / v1.47.52.
> **PRIORITY:** P1 reproducible selection crash.
> **STATUS:** IN PROGRESS — existing PR #121 reconciled on accepted main; no acceptance before exact-head and separate main gates.
> **BASE MAIN SHA:** `40ae2d341c08e9eb52d6e2d8b833e6555fec815c`
> **LAST VERIFIED MAIN:** [#432](https://github.com/zeter1/ZeTer-Photo-Editor/pull/432) ACCEPTED: exact main `40ae2d341c08e9eb52d6e2d8b833e6555fec815c`, tree `a356ff6bfe4793b1931ab4c997a214a5833057c2` identical to verified head `ddb444f562c476ef6ad9d8db42f998bb78450716`; [head core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47510652658), [head independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47510652595), [main core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47511795935), [main independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47511795940); 13/13 checks on each. Bounded nested encoded-sRGB16 Overlay/Hard Light accepted; parent CAP IN PROGRESS (not Adobe parity).
> **ACTIVE PR:** [#121](https://github.com/zeter1/ZeTer-Photo-Editor/pull/121), branch `fix/large-selection-bounds-20261008`; original head `dbcbcc6d7af7ba01e9bc07756e14d8660282134a` preserved as ancestor.
> **IMPLEMENTATION:** P1 BUG-LASSO-LARGE-BOUNDS v1.47.52: old PR #121 forward-reconciled, old head preserved as parent, no force push. `selectionBounds` iterates finite x/y extrema without argument spreading or temporary coordinate arrays, O(n) time/O(1) auxiliary memory for bounds; preserves sparse holes, signed zero, independent finite-axis filtering, all input vertices and rect/ellipse behavior. No document model, pixel, format or History contract changes. Existing candidate `987d9ab2ea494c8659e65b34991d1b7fe563d684` reused, added controller release/cancellation test; old version markers and obsolete documentation superseded by current task records. Ordinary revert.
> **EVIDENCE:** Exact local tested commit `34f59fb33947add5e9db9402bd1b69ca574a036d`, base `4a4293e066413cf1e802c11acb1b3867fcb48308` matches 18/18 non-task root entries of main; nine changed non-task Git blob SHAs identical. Fresh RED geometry 5/6 and gesture controller 6/7 (`RangeError` at selectionBounds for 200001 points) -> GREEN 13/13; expanded selection+version 112/112 PASS (Node v24.13.0). Deterministic generated build `96dbd1aaffa4ea53`, syntax and diff check PASS. Full real Chromium file:// `npm run test:browser` PASS exit 0 (147.03s). Full Windows `npm run check` FAIL: 1888 total / 1873 PASS / 10 SKIP / 5 known Linux-only proc/cgroup FAIL; no weakened gate. Large gesture test directly populated controller-owned drag buffer, not 200k physical pointer events; targeted live large-gesture probe denied by local bridge, NOT VERIFIED; no bypass. Fresh Linux exact-head and exact-main acceptance required.
> **NEXT ACTION:** Read back actual PR/base/head, review complete compare and tree, branch rules and reviews; require all 13 exact-head checks and both workflows, then guarded squash with expected head and separate exact-main acceptance. If checks fail diagnose without weakening gates.
> **NEXT IMPLEMENTATION ACTION:** After #121 acceptance, P1 bounded two-level native RGB16 Darken/Lighten on either isolated group, verify existing local/remote candidate first. Independent word-domain mask/partial-alpha/extrema oracle, native merged PSD/PSB words and editable hierarchy, real file:// UI/History/ZPE, fail closed unsupported topology. Prioritize a verified P0/P1 blocker if present.
> **BLOCKERS:** Large real pointer gesture NOT VERIFIED; Adobe-authored clipping/knockout oracle; genuine camera DNG/LibRaw; >2 levels, other nested blend modes, pass-through/clipping/adjustments/ICC/Float32/CMYK outside v1.47.51 scope.

## Short queue

1. P1 #121 v1.47.52 exact-head and main acceptance.
2. P1 native RGB16 nested Darken/Lighten (check local/remote candidates; no duplicates).
3. P1 CAP-RAW-CAMERA-ORACLE (external reference blocked).
4. P2 Stage 6 Tiled Worker, Stage 8 ICC, Stage 2 vector masks.

[Lasso journal](bug-lasso-large-bounds.md) | [Stage 17a journal](002-psd-folder-group-mask.md) | [Capability matrix](CAPABILITY_MATRIX.md) | [task map](README.md).
