# NEXT - ZeTer Photo Editor

> **CURRENT TASK/ID:** P0 BUG-STARTUP-BLOCKED-STORAGE / v1.47.50.
> **PRIORITY:** P0 startup availability.
> **STATUS:** IN PROGRESS — existing PR #122 forward integration; not accepted until exact PR-head and main gates pass.
> **BASE MAIN SHA:** 596dfe04db1f2563e57258dd89361335279f00d3
> **LAST VERIFIED MAIN:** [#431](https://github.com/zeter1/ZeTer-Photo-Editor/pull/431) ACCEPTED: main `596dfe04db1f2563e57258dd89361335279f00d3`, tree `aab4f964a5e16b0e8338661f7c187ed839e924b7` identical to exact verified head `d8c93585cd5b6e08d7f4d24396296a640f2f48bd`; [head core PASS after one rerun](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47506561337), [head independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47506561299), [main core PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47508594330), [main independent PASS](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47508594322). The first verify attempt failed on unchanged Chromium Worker target absence; isolated real Windows control passed; exact-head rerun and exact-main passed without changing the gate. Flake root cause not conclusively established.
> **ACTIVE PR:** [#122](https://github.com/zeter1/ZeTer-Photo-Editor/pull/122), branch `fix/learning-center-blocked-storage-20261008`, old head `e5b3a9d27f0994f27f9adfae0b47ba35ee762344`; forward reconciliation preserves old head as merge ancestor, no force push.
> **IMPLEMENTATION:** P0 BUG-STARTUP-BLOCKED-STORAGE / v1.47.50: blocked `window.localStorage` getter throws SecurityError before startup; reproduced 0/3 new tests and actual Chromium file:// bootstrap failure. Shared `src/core/local-storage.js` safe accessor, explicit storage injection to settings/SAM/Learning Center, protected defaults in all three consumers; existing explicit storage semantics retained. Without storage settings remain temporary; persistent storage is not promised. `tools/build-bundle.mjs` includes helper; new real Chromium blocked-getter test opens settings, changes mode, reopens, opens Learning Center, creates 37x29 document. CI adds this smoke without removing gates.
> **EVIDENCE:** Local original `ed0a92ab7cff3bff5130dcf60b0d47759437b500`, build `1990d9fbe4227005`; 18/18 parent non-task root entries match accepted main, all 16 changed non-task Git blob SHAs match. Fresh targeted 64/64 PASS; Chromium file:// scenario PASS on local candidate; full Windows check FAIL (1884 total / 1869 PASS / 10 SKIP / 5 known Linux-only proc/cgroup FAIL). Clean local commit; no new dependencies. Exact PR-head Linux core and independent CI and subsequent exact-main gates required.
> **REMAINING ACCEPTANCE / NEXT ACTION:** Read back actual PR head/base, compare exact tree and diff, confirm review/protection, all core and independent checks; guarded squash merge only if gates PASS; separate exact-main acceptance. If CI fails diagnose, do not bypass or weaken.
> **NEXT IMPLEMENTATION ACTION:** P1 CAP-PSD-NATIVE-NESTED-ISOLATED-RGB16-OVERLAY-HARDLIGHT, proposed v1.47.51: inspect source/queue/local and remote candidates; extend bounded two-level native RGB16 isolated groups with Overlay/Hard Light on either group, independent partial-alpha/mask word oracle, exact PSD/PSB raw words and editable hierarchy, real file:// UI/History/ZPE, fail closed unsupported topology. Do not duplicate existing work.
> **BLOCKERS:** Adobe-authored clipping/knockout oracle; genuine camera DNG/LibRaw; >2 levels, nested other modes/pass-through/clipping/adjustments/ICC/Float32/CMYK outside v1.47.49 bounded path.

## Short queue

1. P0 #122 v1.47.50 exact-head/main acceptance.
2. P1 bounded two-level native RGB16 Overlay/Hard Light (verify no existing candidate first).
3. P1 CAP-RAW-CAMERA-ORACLE (external reference blocked).
4. P2 Stage 6 Tiled Worker, Stage 8 ICC, Stage 2 vector masks.

[Stage 17a journal](002-psd-folder-group-mask.md) | [Capability matrix](CAPABILITY_MATRIX.md) | [task map](README.md).
