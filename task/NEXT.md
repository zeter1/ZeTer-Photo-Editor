# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-RGB16-ISOLATED-TOPOLOGY
PRIORITY: P1, HIGH
STATUS: IN PROGRESS / LOCAL CANDIDATE (not ACCEPTED)
BASE MAIN SHA: aa673105d11ae4782e90e8bc0ce5bf960d542643
BASE TREE: 1d643bffb0222ee42941451511f2a84c8b9fc48a
ACTIVE IMPLEMENTATION BRANCH: feat/psd-rgb16-isolated-topology-20261209
LAST VERIFIED MAIN: #451 ACCEPTED (bounded), v1.57.0 build f228e2caf3739d45
CANDIDATE: v1.58.0 build 3a5514535f5381c0
JOURNAL: [CAP-PSD-NATIVE-RGB16-ISOLATED-TOPOLOGY](cap-psd-rgb16-isolated-topology.md)
NEXT ACTION: publish exact tested candidate, verify actual latest PR head and base, Core/Independent and all artifacts, real Chromium journeys; guarded merge only if required gates pass; separate exact-main acceptance. Then investigate native clipping/mask/adjustment interactions (no advance before acceptance of topology).
BLOCKERS: Windows heavy resource gate failed, full check and Chromium NOT RUN. Adobe corpus/external compatibility and camera LibRaw oracle remain blocked; #120 DENIED, no bypass.
ROADMAP: 33 parent MUST, 0 fully ACCEPTED, 27 IN PROGRESS, 3 BLOCKED, 3 TODO. Child baseline not complete; no unsupported readiness percentage.

2026-12-09 — **#451 ACCEPTED (bounded)**, CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND, v1.57.0 build f228e2caf3739d45. Exact main aa673105d11ae4782e90e8bc0ce5bf960d542643, tree 1d643bffb0222ee42941451511f2a84c8b9fc48a equals verified integration d68cb9b142efb6f97747f31afaaae6d83afca0ec. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/451#issuecomment-7551440720); [Core](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48300692812), [Independent](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48300692862), 13/13 jobs, 1952/1952 Node, eight new browser format checks, 39 ZIPs/27,894,294 bytes/253 JSON verified with API size/SHA256/CRC, 14 summaries/42 receipts and independent file pins. All 16 root raster modes in existing two isolated group topologies only. No Adobe parity, measured peak RSS, or Windows full check.

2026-12-09 — **LOCAL CANDIDATE 1.58.0 / 3a5514535f5381c0**, CAP-PSD-NATIVE-RGB16-ISOLATED-TOPOLOGY, P1 HIGH, parent CAP-16/M3. Up to 32 non-empty isolated encoded-sRGB16 groups, depth <=8, continuous subtree intervals, transitive visibility, shared compositor; 32 MiB preview and 256 MiB native budget retained, new multi-group export preflight includes decoded sources/masks before allocation. No schema change; no clipping/adjustment/vector-mask/ICC/CMYK/HDR/pass-through extension. RED 0/3 -> GREEN 3/3, then 76/76 RGB16 tests incl. five new tests, 48 independent numerical and 96 PSD/PSB wire cases, hidden ancestor mutation rejected/restored, version 1/1, repeat build byte parity. Two new live browser journeys authored, NOT RUN; fresh exact PR/integrated and main gates pending. Windows heavy gate failed (943644 KiB free, CPU 100%). Parent CAP-16 and PSD remain IN PROGRESS.

## Historical checkpoint (superseded)

# NEXT — ZeTer Photo Editor

CURRENT TASK/ID: CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND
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
