# CAP-PSD-NATIVE-RGB16-CLIPPED-GROUP

P1 HIGH · CAP-16 / M3 · MUST · IN PROGRESS / DIAGNOSED (not candidate)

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
