# ROADMAP — child inventory (working, not frozen)

2026-12-09. Preserve the 33 parent MUST packages and original CAP/BUG IDs. Child denominator is not complete; no readiness percentage or calendar prediction. Existing acceptance is bounded, not inferred from commits or test counts.

| Parent | Child / acceptance evidence | State | Remaining contract / DoD |
| --- | --- | --- | --- |
| CAP-16 | #449 native roundtrip / History/ZPE slice | ACCEPTED bounded | Preserve verified source, merged samples, editable structure within its existing scope. |
| CAP-16 | CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND #451 | ACCEPTED bounded | Existing isolated topologies, 16 root raster modes. |
| CAP-16 | CAP-PSD-NATIVE-RGB16-ISOLATED-TOPOLOGY #452 | ACCEPTED bounded | 32 groups, depth 8, contiguous intervals, 16 modes. |
| CAP-16 | CAP-PSD-NATIVE-RGB16-CLIPPING #453 | ACCEPTED bounded | Same-parent raster base; exact main evidence linked in journal. |
| CAP-16 | CAP-PSD-NATIVE-RGB16-GROUP-CLIPPING-BASE #454 | ACCEPTED bounded | [Exact-main acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/454#issuecomment-7556296872); isolated group base for contiguous raster clips. |
| CAP-16 | CAP-PSD-NATIVE-RGB16-CLIPPED-GROUP | CANDIDATE / pre-version CI GREEN; final acceptance pending | [Journal](cap-psd-rgb16-clipped-group.md); binary/model/render/History/ZPE/export; P1 HIGH. |

## Next decomposition checks (provisional; not additional frozen denominator)
- CAP-16: audit native editing precision and supported source/mask/profile combinations; adjustment ordering/masks/clipping; clipped-group and pass-through semantics; large document boundaries. Cross-reference CAP-ADJ/CAP-MASK/CAP-ICC/CAP-PSB to avoid double counting. Establish one measurable user result and independent oracle per accepted child.
- CAP-ROADMAP-DOC-MODEL: inventory schema and topology invariants, invalid documents, ownership and composite precision.
- CAP-ROADMAP-DOC-HISTORY: inventory transaction rollback, cancellation, stale owner, cross-tab ownership and exact snapshots.
- CAP-ROADMAP-DOC-PERSIST: inventory supported migrations, corruption handling, autosave/recovery and ZPE reopen.
- Remaining parent packages: decompose against TZ + capability matrix + code and exact evidence, retaining existing IDs. Record actual measured active work and waiting time per child before forecasting. DoR requires dependencies and oracle; DoD requires tested contract, exact-main evidence, current documentation, and no open must-fix issue.

## M1 inventory staging — not frozen

| Parent | Existing owners / tests to reconcile | Next evidence task |
| --- | --- | --- |
| CAP-ROADMAP-DOC-MODEL | state.js, pixel-buffer.js, render.js, new-document-controller.js; layer-groups, pixel-buffer, new-document-composition/controller tests | Trace schema/topology, typed sample invariants and invalid data against TZ and exact-main historical evidence. |
| CAP-ROADMAP-DOC-HISTORY | history.js, history-navigation-controller.js, history-panel-controller.js; history-restoration-failure, history-retention-contract, async-document-context, document-tabs | Reconcile exact snapshots, rollback, retention, stale owner and cross-tab authority; no inferred acceptance. |
| CAP-ROADMAP-DOC-PERSIST | io.js, recovery.js, local-storage.js, project-controller.js, recovery-controller.js; project-controller, recovery-v110, workspace-recovery-controller, browser-recovery-startup | Reconcile ZPE migration, atomic open/save, recovery isolation and malformed inputs. |

Working dependency path: DOC-MODEL/HISTORY/PERSIST invariants → masks and native depth/PSD contracts → typed editing/format and resource gates → color/RAW and retouch → final quality/docs/acceptance. Parent cycles require bounded slices; this is not a measured critical path. External Adobe import/export and camera oracle gates remain separate. Next estimation task: identify remaining child contracts and evidence per M1 package, then record three-point active effort, CI waiting separately, dependencies and external availability. No calendar estimate until denominator and effort data support it.
