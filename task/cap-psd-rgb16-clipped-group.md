# CAP-PSD-NATIVE-RGB16-CLIPPED-GROUP

P1 HIGH · CAP-16 / M3 · MUST · CANDIDATE / pre-version exact CI GREEN; final acceptance pending

Base: accepted #454 main 22539fdd4926f85f6a431b6bd9d3e86efb7d634b, tree 3ef3480e75bad2fb00702956d1245e1c77ba3962, v1.60.0 / 4f0af03c12a7fe09. [Previous exact-tree RED evidence](https://github.com/zeter1/ZeTer-Photo-Editor/pull/454#issuecomment-7556236988). Existing ID search in task/docs found no exact duplicate; broader historical audit remains part of DoR. No runtime change or new PASS claim.

## User result / defect
A same-parent isolated group can itself be clipped to the preceding raster or isolated group base, keeping editable folder metadata and native samples across PSD/PSB import → canonical state → UI/render → History → ZPE → export → reimport. Prior synthetic controls decoded correctly, then flipping only the folder clipping byte produced silent flag loss in PSD16/PSB16; ZPE sanitizeProject also removed clipping:true (3/3 RED). Not an Adobe-authored compatibility test, not a regression attributed to #454.

## DoR
- Accepted #454; clean separate exact-tree worktree local/rgb16-clipped-group-20261209. Reproduce in tracked tests before production edits.
- Audit canonical owners: src/formats/psd.js (reconstructPsdGroups, normalizeExportGroups, makeExportGroupMarker), src/core/state.js (createLayerGroup, sanitizeGroup), PSD import/export controllers, src/core/native-rgb16-isolated.js, src/core/render.js, layer property/UI/History and project serialization consumers.
- Define same-parent raster/group bases, root/nested isolated clipping, contiguous stacks; explicitly reject orphan, unsupported pass-through, mixed depth/profile, active vectors/adjustments where unsupported. Preserve file:// and existing resource limits.
- HIGH: rollback via isolated branch/revert; no silent incorrect intermediate release. No change to release/tag/deploy or historical denied PRs.

## DoD
- Binary folder flag, canonical state, History Undo/Redo, ZPE, editable roundtrip preserved; independent record/lsct/clipping parser.
- Shared native preview/export, independent all-16-mode numerical oracle; masks/opacity/blend once, original words and base matte unchanged; hidden/zero-alpha and ordering/boundary tests; both raster/group bases, root/nested.
- Unsupported combinations explicit safe behavior, no silent precision loss; pre-allocation budget includes scratch (32 MiB preview/256 MiB composite estimate, not RSS).
- RED→GREEN + mutation; focused/negative regression, actual Chromium file:// journeys, version/generated parity, integrated Core/Independent, guarded merge and separate exact-main fresh archive audit.
- Reconcile roadmap/test matrix/journal; no broadening to ICC/CMYK/HDR/pass-through/native adjustments without separate contract.

Dependencies: #454, CAP-ROADMAP-DOC-MODEL/HISTORY/PERSIST and CAP-MASK bounded invariants; CAP-PSD-IN/OUT roundtrip cross-reference, no double count. Tests: rgb16-native-clipping, layer-groups, psd-group-raster-mask, isolated-raster-clipping, clipping-base-composite, rgb16-isolated-group-blend; browser-rgb16-raster-clipping-smoke and browser-psd-clipped-raster-smoke. Effort HIGH relative; no measured active hours or calendar estimate. External Adobe oracle applies to parent compatibility, not synthetic bounded contract.

## Evidence — 2027-01-02

2027-01-02 — **#456 CANDIDATE (bounded; exact pre-version CI GREEN)**, CAP-PSD-NATIVE-RGB16-CLIPPED-GROUP, P1 HIGH, CAP-16/M3. Exact head 0472a5416ab9d3c2dab6675e2f88bc1cc66caca2, integration checkout 7b89f1972f8d3d3fcce7988f622d51d35b52820d, base f87b2dc5f56aac3293e8036c6e29a87d4f2e05ea. [CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/53281278835), [Real-photo](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/53281278713), [Changelog](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/53281278745): 14/14 jobs; 1985/1985 Node, generated parity, eight clipped-group PSD/PSB journeys and topology/recovery markers PASS. Local three production mutations detected, restored; 64 numerical combinations and ordered mixed clipping verified. Same-parent isolated encoded-sRGB16 groups clipped to raster/group base; exact source words and matte, mask/opacity, editable state, fail-closed unsupported combinations; estimated 32/256 MiB budgets, not RSS. Candidate 1.61.0: new exact integration, guarded merge and fresh main archive audit still required; parent CAP-16/PSD remain IN PROGRESS.

- RED→GREEN: original flag/codec/state, group property and stale status regressions reproduced before production fixes.
- Topology: actual group visibility, duplicate, ungroup, move/delete/reparent, explicit native refusal, Undo/Redo and persisted native words. Mixed chain: root/nested × raster/group base; masks, offsets, hidden/zero-alpha/opacity, independent word-domain RGB and base matte.
- Mutation controls: orphan acceptance, missing scratch estimate and skipped subsequent clipped group each detected; restored exact production blob 5641b92cef795346b276038f25a5b34d558a1f8e; six owners 93/93 local PASS.
- Pending: exact versioned integrated Core/Independent, own review, required branch protection/review, guarded merge, separate exact-main workflows and fresh archive SHA-256/CRC. No release/tag/deploy.
