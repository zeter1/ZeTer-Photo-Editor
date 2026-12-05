# NEXT - ZeTer Photo Editor

> **CURRENT TASK/ID:** Stage 17a / CAP-PSD-NATIVE-NESTED-ISOLATED-RGB16 / bounded two-level Normal v1.47.48.
> **PRIORITY:** P1 HIGH native precision.
> **STATUS:** IN PROGRESS — forward integration candidate; fresh exact PR-head and main gates required.
> **LAST VERIFIED MAIN:** [#429](https://github.com/zeter1/ZeTer-Photo-Editor/pull/429) ACCEPTED: `0fb1878ba598638ae3f8a4516a193d56bde924e4`, tree `adb6746bb278c49f1691aa20f0c0ee2180d55a34` identical to tested head `06d836a96c10126a1ec3541db4563277f341c3a5`; [core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47503729266), [independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47503729276).
> **BASE MAIN SHA:** 0fb1878ba598638ae3f8a4516a193d56bde924e4
> **ACTIVE CANDIDATE:** `feat/psd-rgb16-nested-normal-20261205`; local original `ab2cbe452dd462c8cc3516c4745c0526ab091be8`, tree `a011d438178d81478f02d3f6dd311bec75d2a267`. All 18 non-task root entries of original parent match accepted main; nine changed non-task blobs match the tested local implementation exactly. Preserve main task history.
> **IMPLEMENTATION:** exactly two nested Normal isolated folders with contiguous subtree and inner intervals, native encoded sRGB16 Normal raster layers, straight alpha, masks and opacity once per boundary, bounded surface/mask bytes, editable native PSD/PSB hierarchy. Unsupported cases retain explicit fallback or mandatory fail-closed paths.
> **EVIDENCE:** 2026-12-05 Node v24.13.0 focused tests 32/32 PASS; build 0726af98c0fd84c6, generated parity/syntax/diff PASS. Fresh full dedicated Chromium file:// `node tools/browser-psd-clipped-raster-run.mjs` exit 0 (83.56s): nested PSD and PSB exact merged/editable words, actual UI/History/ZPE PASS. Prior RED 0/1 -> GREEN 24/24, expanded 65/65. Historical Windows full check FAIL 1879 total / 1864 PASS / 10 SKIP / 5 Linux-only proc/cgroup FAIL; fresh full check NOT RUN. Synthetic oracle, not Adobe-authored parity. Fresh candidate Linux CI required.
> **NEXT ACTION:** Verify actual published PR head, exact core and independent CI, diff/review/protection/conflicts, guarded merge and separate exact-main acceptance. Never merge red/pending.
> **NEXT IMPLEMENTATION ACTION:** Existing v1.47.49 nested Multiply/Screen candidate `03f0444769ce99f4479bfb029e5c5374e7581206` (local, previously dedicated Chromium PASS, focused 26/26, expanded 67/67; full Windows 5 Linux-only FAIL). Integrate after v1.47.48 acceptance, do not duplicate.
> **BLOCKERS:** Adobe-authored clipping/knockout oracle; genuine camera DNG/LibRaw; >2 levels, nested non-Normal/pass-through/clipping/adjustments/ICC/Float32/CMYK outside v1.47.48 bounded path.

## Short queue

1. P1 v1.47.48 exact-head/main acceptance.
2. P1 CAP-PSD-NATIVE-NESTED-ISOLATED-RGB16-MULTIPLY-SCREEN v1.47.49 existing local candidate integration/acceptance.
3. P1 CAP-RAW-CAMERA-ORACLE (external reference blocked).
4. P2 Stage 6 Tiled Worker, Stage 8 ICC, Stage 2 vector masks.

[Stage 17a journal](002-psd-folder-group-mask.md) | [Capability matrix](CAPABILITY_MATRIX.md) | [task map](README.md).
