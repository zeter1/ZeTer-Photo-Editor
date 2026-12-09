# CAP-PSD-NATIVE-RGB16-GROUP-CLIPPING-BASE

P1 HIGH · CAP-16 / M3 · MUST · ACCEPTED (bounded)

Base: accepted #453 main 6cb25faa118709f347a9f8b119db419ae0cc8d70 / tree b56d642690ff6926f367445242298514b1676a99. Local equivalent aa812b62078db884e6110643b2ebcca78e69a5dc; exact remote commit not present locally. Separate local/rgb16-group-base-20261209 worktree. Publish only against exact remote base via GitHub.

## DoR / diagnosis
- #453 exact-main accepted; native raster clipping and bounded isolated topology already supported.
- Existing native planner rejects an isolated folder as a same-parent clipping base; the Canvas8 path already handles group-base clipping. RED 0/2 before changes; not an assertion of Adobe parity or unsupported-data corruption.
- Scope: isolated group as base, contiguous raster clips with identical parent, existing 16 blend modes, encoded sRGB16 only. No schema or codec change.

## Exact-main acceptance
2026-12-09 — **#454 ACCEPTED (bounded)**, CAP-PSD-NATIVE-RGB16-GROUP-CLIPPING-BASE, P1 HIGH, CAP-16/M3. v1.60.0 / 4f0af03c12a7fe09. Exact main 22539fdd4926f85f6a431b6bd9d3e86efb7d634b, tree 3ef3480e75bad2fb00702956d1245e1c77ba3962. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/454#issuecomment-7556296872), [Core](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48335946768), [Independent](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48335946898). 13/13 jobs and exact checkout SHA, 1966/1966 Node (0 fail/cancel/skip/todo), 8/8 Chromium PSD/PSB raster/group-base checks; 39/39 fresh ZIP size/SHA-256/CRC (27,892,941 B), 253 JSON, 14 summaries/42 receipts, duplicate ledger, source/decoded pins, independent Lr16/Lr32 and merged sample planes; independent synthetic group structure/word oracle 4/4. Isolated group as base for contiguous same-parent raster clips, encoded sRGB16, 16 modes, matte, masks/opacity, hidden and zero-opacity bases; estimated 32/256 MiB budgets unchanged. No clipped-group-entry, Adobe parity, measured peak RSS or Windows full local check. Parent CAP-16 and PSD remain IN PROGRESS.

## Historical local implementation and evidence (superseded for remote status)
2026-12-09 — **LOCAL CANDIDATE 1.60.0**, CAP-PSD-NATIVE-RGB16-GROUP-CLIPPING-BASE, P1 HIGH, CAP-16/M3. Native isolated group as base for contiguous same-parent raster clips, encoded sRGB16, 16 modes, matte preservation, group mask/opacity/blend applied once, hidden/zero-opacity bases consume clips. Extra 8 B per document pixel per group base included before allocation; 32/256 MiB limits unchanged. RED 0/2 -> GREEN 2/2; mutation 0/2, restored; 3 new tests including preflight/rejection; focused RGB16 85/85; 32 numerical mode/topology and 64 PSD/PSB merged-word + editable decode cases. Chromium root/nested journeys (4 formats) authored, NOT RUN; Windows heavy gate failed (1507260 KiB free, CPU 30%). Exact PR/integrated/main acceptance pending. No clipped groups, adjustments, mixed precision, active vectors, ICC/CMYK/HDR, pass-through or transforms. See task/cap-psd-rgb16-group-clipping-base.md.

Shared native planner/composer in src/core/native-rgb16-isolated.js; group result forms a full-document RGBA16 base at (0,0). Its mask/opacity/blend are applied once at parent composition, and structural hidden bases consume subsequent clips. Preflight charges an extra full-document 8 B/pixel per group base, even for hidden bases. Fail closed for orphan, clipped group, pass-through, active vector mask, and existing unsupported combinations. Source data unchanged in numerical tests. Regression and independent numerical oracle in tests/rgb16-native-clipping.test.mjs. PSD/PSB merged words read directly; editable topology checked via production decoder (not independent structural oracle for this candidate). Browser journeys in tools/browser-rgb16-raster-clipping-smoke.mjs and existing smoke dispatcher.

## DoD / acceptance reconciliation
- Focused GREEN 85/85, mutation rejection and restored source, version consistency 1/1 and repeat build SHA256 parity PASS; v1.60.0 build 4f0af03c12a7fe09. Diff reviewed for topology/visibility, same-parent ownership and preflight bounds.
- PASS: exact integration and separate exact-main Core + Independent, all 8 raster/group-base format checks (root/nested, PSD/PSB: Properties, History, ZPE, reimport).
- PASS: fresh exact-main archives and independent raw readback, see acceptance above; pre-merge audit linked there.
- DONE: guarded merge and separate exact-main acceptance, journal reconciled. No release/tag/deploy.
- Windows full check NOT RUN due resource gate; estimated bytes are not measured peak RSS. Adobe corpus remains blocked. Parent CAP-16 and PSD remain IN PROGRESS.
