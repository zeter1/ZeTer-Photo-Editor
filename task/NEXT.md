# NEXT - ZeTer Photo Editor

> **CURRENT TASK/ID:** Stage 17a / CAP-PSD-NATIVE-NESTED-ISOLATED-RGB16-MULTIPLY-SCREEN v1.47.49.
> **PRIORITY:** P1 HIGH native precision.
> **STATUS:** IN PROGRESS — forward integration candidate; exact PR-head and main gates required.
> **LAST VERIFIED MAIN:** [#430](https://github.com/zeter1/ZeTer-Photo-Editor/pull/430) ACCEPTED: main `b9bf8d478b9d085de7a2b6557c1dd0f25c7f6475`, tree `a5854a1eb20339e7a8d113dda48ab15732d18a9c` identical to exact PR head `141e8892559aad873efd9b44599ef5db0d0b757d`; [head core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47504461823), [head independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47504461857), [main core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47505106006), [main independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47505106053).
> **BASE MAIN SHA:** b9bf8d478b9d085de7a2b6557c1dd0f25c7f6475
> **ACTIVE CANDIDATE:** `feat/psd-rgb16-nested-multiply-screen-20261205`; local original `03f0444769ce99f4479bfb029e5c5374e7581206`. All 18 original parent non-task root entries match accepted main; all nine changed non-task Git blobs matched exactly on upload. Preserve main task history.
> **IMPLEMENTATION:** Exactly two contiguous isolated encoded-sRGB16 folders with Normal/Multiply/Screen on either group and Normal native raster layers; composite each finished surface against its immediate parent, straight alpha, prepared masks and opacity once per boundary, bounded memory and editable native PSD/PSB hierarchy. Unsupported modes/topology retain explicit fallback or fail closed where native precision is mandatory. No new dependency; ordinary revert.
> **EVIDENCE:** Original local candidate `03f0444769ce99f4479bfb029e5c5374e7581206`: historical RED 25/26 -> GREEN 26/26, expanded 67/67; fresh Windows Node v24.13.0 focused 34/34 PASS, deterministic build `34cf4c94acd5c1c2`, clean generated diff; fresh Chromium file:// nested outer Screen and Multiply both PSD/PSB exact merged/editable words, UI, History, ZPE scenarios PASS (full dedicated suite still running at readback). Eight non-Normal outer/inner pairs tested by independent synthetic word-domain oracle, not Adobe-authored; inner mixed modes not separately UI-tested. Historical Windows full check FAIL 1881 total / 1866 PASS / 10 SKIP / 5 known Linux-only proc/cgroup FAIL; fresh full check not yet completed. Exact candidate Linux CI required.
> **NEXT ACTION:** Verify actual published PR head/base, diff, review, branch protection, exact core and independent CI; guarded merge only if all required gates pass; separate exact-main acceptance.
> **NEXT IMPLEMENTATION ACTION:** After acceptance, inspect actual source and matrix for bounded two-level native RGB16 Overlay/Hard Light groups (P1); independent partial-alpha/mask word oracle, exact PSD/PSB editable hierarchy, real file:// UI/History/ZPE, fail closed unsupported topology. Do not duplicate any existing candidate.
> **BLOCKERS:** Adobe-authored clipping/knockout oracle; genuine camera DNG/LibRaw; >2 levels, nested other modes/pass-through/clipping/adjustments/ICC/Float32/CMYK outside this bounded path.

## Short queue

1. P1 v1.47.49 exact-head/main acceptance.
2. P1 bounded two-level native RGB16 Overlay/Hard Light (verify no existing candidate first).
3. P1 CAP-RAW-CAMERA-ORACLE (external reference blocked).
4. P2 Stage 6 Tiled Worker, Stage 8 ICC, Stage 2 vector masks.

[Stage 17a journal](002-psd-folder-group-mask.md) | [Capability matrix](CAPABILITY_MATRIX.md) | [task map](README.md).
