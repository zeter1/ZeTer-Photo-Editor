# NEXT - ZeTer Photo Editor

> **CURRENT TASK/ID:** Stage 17a / CAP-PSD-ISOLATED-GROUP-BLEND-MODES / Normal-only native RGB16 isolated group v1.47.47.
> **PRIORITY:** P1 HIGH native precision.
> **STATUS:** IN PROGRESS — forward integration candidate; fresh exact PR-head and main gates required.
> **LAST VERIFIED MAIN:** [#428](https://github.com/zeter1/ZeTer-Photo-Editor/pull/428) ACCEPTED: `d44ce78d1f19939cd4ed2ae2d966b6b62af23e56`, tree `fbc8787b6050ef14c87128abd8a1c277d9c8e0bc`; [head core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/45409378639), [head independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/45409378752), [main core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47501039655), [main independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47501039601).
> **BASE MAIN SHA:** d44ce78d1f19939cd4ed2ae2d966b6b62af23e56
> **ACTIVE CANDIDATE:** `fix/psd-rgb16-normal-only-20261205`; local original `93e3f21c13674b688696b66d86af0441e28d41db`. All root entries of local parent match accepted main except task history; all nine non-task changed blobs match the locally rebuilt and tested candidate exactly. Preserve main task history.
> **IMPLEMENTATION:** Normal-only native eligible isolated group no longer requires a special blend trigger to keep exact RGB16 PSD/PSB merged composite. Straight alpha, prepared mask and group opacity applied once. Existing explicit fallback and mandatory fail-closed paths unchanged.
> **EVIDENCE:** 2026-12-05 Windows Node v24.13.0 fresh build 5dcfd7485de2c0cd, clean diff, 26/26 focused native group + PSD export controller + version PASS. Fresh Chromium file:// targeted all group modes, exact native merged and editable PSD/PSB words, UI import/export, History, ZPE PASS exit 0. Earlier full dedicated Chromium PASS; historical Windows full check FAIL (5 Linux-only proc/cgroup); fresh full check NOT RUN. Synthetic oracle, not Adobe-authored. New head CI not yet accepted.
> **NEXT ACTION:** Verify actual published PR head, exact core and independent CI, diff/review/protection/conflicts, guarded merge then exact-main CI. Never merge red/pending.
> **NEXT IMPLEMENTATION ACTION:** Integrate existing v1.47.48 bounded two-level Normal candidate `ab2cbe452dd462c8cc3516c4745c0526ab091be8` only after v1.47.47 acceptance; then existing v1.47.49 nested Multiply/Screen `03f0444769ce99f4479bfb029e5c5374e7581206` after v1.47.48 acceptance. Both observed local, not published; do not duplicate.
> **BLOCKERS:** Adobe-authored clipping/knockout oracle; genuine camera DNG/LibRaw; nested/pass-through/clipping/adjustments/ICC/Float32/CMYK outside this bounded native contract.

## Short queue

1. P1 v1.47.47 exact-head/main acceptance.
2. P1 CAP-PSD-NATIVE-NESTED-ISOLATED-RGB16 v1.47.48 existing local candidate.
3. P1 v1.47.49 nested Multiply/Screen existing local candidate.
4. P1 CAP-RAW-CAMERA-ORACLE (external reference blocked).
5. P2 Stage 6 Tiled Worker, Stage 8 ICC, Stage 2 vector masks.

[Stage 17a journal](002-psd-folder-group-mask.md) | [Capability matrix](CAPABILITY_MATRIX.md) | [task map](README.md).
