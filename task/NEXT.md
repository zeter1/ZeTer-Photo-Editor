# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-RGB16-CLIPPING
PRIORITY: P1, HIGH
STATUS: IN PROGRESS / LOCAL CANDIDATE (not ACCEPTED)
BASE MAIN SHA: b5ad22c844177ccc59ea3794a3df628431781bb4
BASE TREE: f0bab04f39edc75b5914d8d1627839d5113ff3b1
ACTIVE IMPLEMENTATION BRANCH: local/rgb16-clipping-20261209
ACTIVE PR: none at local checkpoint
HEAD SHA: see local branch; exact remote head after publication
LAST VERIFIED MAIN: #452 ACCEPTED (bounded), v1.58.0 build 3a5514535f5381c0
CANDIDATE: v1.59.0 build 9a04543a6905c91a
JOURNAL: [CAP-PSD-NATIVE-RGB16-CLIPPING](cap-psd-rgb16-clipping.md)
REMAINING ACCEPTANCE: actual Chromium file:// journeys, PR/integration Core + Independent, artifact verification, review and governance, guarded merge and separate exact-main acceptance.
NEXT IMPLEMENTATION ACTION: publish verified local candidate against exact main; check exact PR head/base, run mandatory gates, fix failures before merge.
BLOCKERS: Windows heavy resource gate failed, full check and Chromium NOT RUN. Adobe corpus/external compatibility and camera LibRaw oracle remain blocked; #120 DENIED, no bypass.
ROADMAP: 33 parent MUST, 0 fully ACCEPTED, 27 IN PROGRESS, 3 BLOCKED, 3 TODO. Child baseline not complete; no unsupported readiness percentage.

2026-12-09 — **#452 ACCEPTED (bounded)**, CAP-PSD-NATIVE-RGB16-ISOLATED-TOPOLOGY, v1.58.0 build 3a5514535f5381c0. Exact main b5ad22c844177ccc59ea3794a3df628431781bb4, tree f0bab04f39edc75b5914d8d1627839d5113ff3b1, equals local 8fc3d46466c27a6dc1818b1c328b57dcc65d8460, PR head 556bd5b00f4b44e0460e1f0724e51a2ed0c891fd and integration b733bf0311599e359dc049eb33c2380716cb7ad3. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/452#issuecomment-7552715691), [Core](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48309951422), [Independent](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48309951165), push attempt 1, checkout SHA verified in all 13/13 jobs, 1957/1957 Node, 4 new Chromium format checks PASS. Fresh exact-main 39/39 ZIPs, 27,892,821 B, SHA-256/size/CRC, 253 JSON entries, 14 summaries/42 receipts, duplicate ledger, file and decoded source pins, independent Lr16/Lr32 and merged raw samples verified. Bounded isolated 32 groups/8 depth/all 16 modes; no clipping/adjustment/vector-mask/ICC/CMYK/HDR/pass-through extension. No measured peak RSS/Adobe parity/Windows full check. CAP-16 and PSD remain IN PROGRESS.

2026-12-09 — **LOCAL CANDIDATE 1.59.0 / 9a04543a6905c91a**, CAP-PSD-NATIVE-RGB16-CLIPPING, P1 HIGH, CAP-16/M3; BUG-PSD-NATIVE-RGB16-CLIPPING-MATTE. Same-parent contiguous native raster clipping, flat and bounded isolated topology; base matte stays unchanged, all 16 modes reused, ordered clips, masks/opacity, hidden bases/ancestors and integer offsets. No group-as-base, native adjustment, mixed precision, vector, ICC/CMYK/HDR, pass-through or transforms. RED 0/2 -> GREEN 2/2; 6 new tests, 16-mode independent numerical oracle, 32 independent Lr16/merged PSD/PSB cases, mutation rejected (3 failures), restored. Focused 127/127; two new Chromium journeys (4 formats) authored, NOT RUN; Windows heavy gate failed (1046288 KiB free, CPU 43%). Exact PR/integrated/main checks pending. [Journal](cap-psd-rgb16-clipping.md).


2026-12-09 — **#451 ACCEPTED (bounded)**, CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND, v1.57.0 build f228e2caf3739d45. Exact main aa673105d11ae4782e90e8bc0ce5bf960d542643, tree 1d643bffb0222ee42941451511f2a84c8b9fc48a equals verified integration d68cb9b142efb6f97747f31afaaae6d83afca0ec. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/451#issuecomment-7551440720); [Core](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48300692812), [Independent](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48300692862), 13/13 jobs, 1952/1952 Node, eight new browser format checks, 39 ZIPs/27,894,294 bytes/253 JSON verified with API size/SHA256/CRC, 14 summaries/42 receipts and independent file pins. All 16 root raster modes in existing two isolated group topologies only. No Adobe parity, measured peak RSS, or Windows full check.

2026-12-09 — **LOCAL CANDIDATE 1.58.0 / 3a5514535f5381c0**, CAP-PSD-NATIVE-RGB16-ISOLATED-TOPOLOGY, P1 HIGH, parent CAP-16/M3. Up to 32 non-empty isolated encoded-sRGB16 groups, depth <=8, continuous subtree intervals, transitive visibility, shared compositor; 32 MiB preview and 256 MiB native budget retained, new multi-group export preflight includes decoded sources/masks before allocation. No schema change; no clipping/adjustment/vector-mask/ICC/CMYK/HDR/pass-through extension. RED 0/3 -> GREEN 3/3, then 76/76 RGB16 tests incl. five new tests, 48 independent numerical and 96 PSD/PSB wire cases, hidden ancestor mutation rejected/restored, version 1/1, repeat build byte parity. Two new live browser journeys authored, NOT RUN; fresh exact PR/integrated and main gates pending. Windows heavy gate failed (943644 KiB free, CPU 100%). Parent CAP-16 and PSD remain IN PROGRESS.

## Historical checkpoint (superseded)

# NEXT — ZeTer Photo Editor

HISTORICAL TASK/ID: CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND
PRIORITY: P1, HIGH
STATUS: DRAFT CANDIDATE #451, old-base CI verified; new-base CI/acceptance pending
BASE MAIN SHA: 52b395528d4689e61a4aaf4182ecb4d32b3137cc
BASE TREE: dc3f93e9a1d2d88594eedf669ce4f38bdedb121b
ACTIVE IMPLEMENTATION BRANCH/PR: feat/psd-rgb16-root-raster-blend-20261209 / #451
LAST VERIFIED MAIN: #449 ACCEPTED (bounded), v1.56.0 build a4b6b09171c2bdc9

2026-12-09 — **#449 ACCEPTED (bounded)**, CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-RASTER-BLEND, v1.56.0 build a4b6b09171c2bdc9. Exact main `e808ba0b54cc542d04469bd37d69f6ecbd676449`, tree `3818da2d040e57ac8fbcf876231ece97bdedd76b` equals verified integrated tree (3d0a3a69a8f748fe32252bfaf940bb81f0dba4f8). [Exact-main acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/449#issuecomment-7549138686); [Core 48284295964](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48284295964), [Independent 48284295872](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48284295872), 13/13 jobs, 1950/1950 tests, 1152 oracle cases, 31 real Chromium file:// journeys/62 PSD/PSB roundtrips. All 39 fresh ZIPs checked against API/upload SHA-256, size and CRC; 14 genuine-photo summary and 42 receipt hashes verified, independent binary word readback, Worker control and coverage reviewed. Scope: all 16 raster modes inside either of exactly two contiguous independent root isolated encoded-sRGB16 groups; root/interposed rasters remain Normal. Parent PSD CAP and 003T remain IN PROGRESS. No new Windows full check, Adobe-authored parity, measured operation peak, continuous Worker absence or Worker-to-PID proof.

2026-12-09 - **#451 PREVIOUS INTEGRATION VERIFIED / new-base CI pending**. Previous base e808ba0b54cc542d04469bd37d69f6ecbd676449, head 2c8defb6797e86493ac79758b0b9ce2bf5d1bb5c, integration e0b86d9fc31d8e89a5162690d512689452e44ad4, tree 467c528e9ea63e926959d7614244a714d7853356, v1.57.0 build f228e2caf3739d45. Core [48296032075](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48296032075) and Independent [48296032092](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48296032092) SUCCESS: 13/13 jobs, 1952/1952 tests, all four new Chromium journeys in PSD and PSB PASS (Properties, History, ZPE, merged/editable words, reimport). All 39 ZIPs downloaded, API SHA-256/size/CRC and 253 JSON parses passed; not independent re-execution. #450 docs-only merged at 52b395528d4689e61a4aaf4182ecb4d32b3137cc; tree dc3f93e9a1d2d88594eedf669ce4f38bdedb121b equals tested integration; separate [main Core 48298986913](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48298986913) pending at this checkpoint. The #451 branch is synchronized with that base; fresh PR Core and Independent required. Current head: see [PR #451](https://github.com/zeter1/ZeTer-Photo-Editor/pull/451). NOT MERGED / NOT ACCEPTED. Prior local evidence below remains historical.

2026-12-09 — **#451 HISTORICAL INITIAL CANDIDATE**, CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND, v1.57.0 build f228e2caf3739d45, head `52c93ebb79eecd263ffc1ba939fca3737a59b057`, tree `5f7d7aecd1de6bc700d6ad784a0e858bfe508569`. [PR #451](https://github.com/zeter1/ZeTer-Photo-Editor/pull/451), [journal](https://github.com/zeter1/ZeTer-Photo-Editor/blob/52c93ebb79eecd263ffc1ba939fca3737a59b057/task/cap-psd-rgb16-root-raster-blend.md). RED 0/1 -> GREEN 2/2; 49/49 focused, 960 numerical/Lr16 cases, mutation rejected, version 1/1, repeat build parity for bundle/index/version. Four additional Chromium journeys authored, not run locally; Windows heavy gate failed. Not ACCEPTED, main unchanged. First incomplete action: obtain exact integrated Core/Independent and verify artifacts, governance, guarded merge and separate exact-main acceptance.

NEXT ACTION: verify #450 exact-main Core; verify fresh #451 integrated Core/Independent on the synchronized base, artifact contents, governance and exact head/base. Then guarded merge and separate exact-main acceptance. No wider topology or native precision eligibility implied.

BLOCKERS / LIMITS: Windows heavy gate >=2500 MiB free and <=75% CPU; latest observed free 1268816 KiB, below threshold; full local check NOT RUN. #120 previously DENIED, no bypass. Other old open PRs #108/#109/#110/#111/#116/#119/#123 need independent review, not batch merge. Prior v1.51.0 test-only patch triage #108/#109/#110/#111/#116 20/11/20/17/11 passed and restored; #119 ICC golden and #123 font generation separate maintenance. Adobe-authored / camera oracle and true peak remain open. No runtime edits made by roadmap reconciliation.

Sources: [ROADMAP](ROADMAP.md), [CAPABILITY_MATRIX](CAPABILITY_MATRIX.md), [#449 journal](cap-psd-rgb16-independent-raster-blend.md), [TEST_MATRIX](../docs/testing/TEST_MATRIX.md).
