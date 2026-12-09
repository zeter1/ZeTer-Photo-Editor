# CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND

2026-12-09 — P1 HIGH, LOCAL CANDIDATE v1.57.0. Base exact main e808ba0b54cc542d04469bd37d69f6ecbd676449, tree 3818da2d040e57ac8fbcf876231ece97bdedd76b. Prior #449 accepted bounded child raster blends; acceptance https://github.com/zeter1/ZeTer-Photo-Editor/pull/449#issuecomment-7549138686. All 39 historical main artifacts independently downloaded, verified API size/SHA-256/ZIP CRC, parsed 253 JSON entries; no rerun of historical tests claimed.

Scope: root/interposed raster blend modes in the existing exactly-two-group independent or nested encoded-sRGB16 topology. Existing planner, compositing equations, schema, codecs, 32 MiB preview estimate and 256 MiB native composite cap remain unchanged. Preserve all earlier guards and fallback behavior outside the new bounded export request; fail closed for incompatible native root requests in two isolated folders. No arbitrary nesting, ICC/CMYK/HDR parity, transforms, clipping, adjustment or vector-mask widening. Normal-only nested preview behavior unchanged.

Evidence: RED 0/1 (preview null), GREEN 2/2; targeted suite 49/49. 960 cases = 2 topologies x 16 modes x 3 root positions x 2 group-mode pairs x 5 fixtures. Independent 16-bit word-domain oracle, typed preview where eligible, raw merged/editable Lr16 PSD/PSB words, masks, order, opacity, alpha, hidden/zero coverage, roundtrip mode/group metadata and source immutability. Seven new invalid scenarios reject before Canvas fallback. Old obsolete root blend negatives replaced with still-invalid modes. Deliberate root-mode-to-Normal mutation failed numeric oracle; source restored byte-for-byte, SHA256 40294d0132a5e78a6b60cd7b57add63514a37708005a6bc6977525a7a99efe91.

Four additional Chromium journeys authored for root raster Properties (two independent/two nested), History, ZPE, PSD/PSB and reimport. Syntax checked only; live browser pending. Windows heavy resource gate failed (914 MiB / CPU 100%; recheck 1246 MiB / CPU 55%; required >=2500 MiB and CPU <=75%). No user processes stopped. Full Windows check not run. Fresh Linux exact integrated Core/Independent, artifact audit, governance, guarded merge and separate exact-main acceptance are mandatory. Parent CAP-PSD, CAP-16 and 003T remain IN PROGRESS.

Rollback: ordinary revert of this isolated change, no schema migration.

Build: f228e2caf3739d45, canonical npm run build twice; bundle, index.html and version.json byte-identical across repeats. Bundle and browser-script syntax PASS; version consistency 1/1 PASS. Full check and browser remain pending.
