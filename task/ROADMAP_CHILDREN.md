# ROADMAP — child inventory (working, not frozen)

2026-12-09. Preserve the 33 parent MUST packages and original CAP/BUG IDs. Child denominator is not complete; no readiness percentage or calendar prediction. Existing acceptance is bounded, not inferred from commits or test counts.

| Parent | Child / acceptance evidence | State | Remaining contract / DoD |
| --- | --- | --- | --- |
| CAP-16 | #449 native roundtrip / History/ZPE slice | ACCEPTED bounded | Preserve verified source, merged samples, editable structure within its existing scope. |
| CAP-16 | CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND #451 | ACCEPTED bounded | Existing isolated topologies, 16 root raster modes. |
| CAP-16 | CAP-PSD-NATIVE-RGB16-ISOLATED-TOPOLOGY #452 | ACCEPTED bounded | 32 groups, depth 8, contiguous intervals, 16 modes. |
| CAP-16 | CAP-PSD-NATIVE-RGB16-CLIPPING #453 | ACCEPTED bounded | Same-parent raster base; exact main evidence linked in journal. |
| CAP-16 | CAP-PSD-NATIVE-RGB16-GROUP-CLIPPING-BASE | LOCAL CANDIDATE | See journal for DoR/DoD. No acceptance before exact main. |

## Next decomposition checks (provisional; not additional frozen denominator)
- CAP-16: audit native editing precision and supported source/mask/profile combinations; adjustment ordering/masks/clipping; clipped-group and pass-through semantics; large document boundaries. Cross-reference CAP-ADJ/CAP-MASK/CAP-ICC/CAP-PSB to avoid double counting. Establish one measurable user result and independent oracle per accepted child.
- CAP-ROADMAP-DOC-MODEL: inventory schema and topology invariants, invalid documents, ownership and composite precision.
- CAP-ROADMAP-DOC-HISTORY: inventory transaction rollback, cancellation, stale owner, cross-tab ownership and exact snapshots.
- CAP-ROADMAP-DOC-PERSIST: inventory supported migrations, corruption handling, autosave/recovery and ZPE reopen.
- Remaining parent packages: decompose against TZ + capability matrix + code and exact evidence, retaining existing IDs. Record actual measured active work and waiting time per child before forecasting. DoR requires dependencies and oracle; DoD requires tested contract, exact-main evidence, current documentation, and no open must-fix issue.
