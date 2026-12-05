# NEXT - ZeTer Photo Editor

> **CURRENT TASK/ID:** CAP-PSD-NATIVE-NESTED-ISOLATED-RGB16-RASTER-BLEND / v1.48.0.
> **PRIORITY:** P1 native precision; HIGH risk.
> **STATUS:** IN PROGRESS - local focused + full dedicated Chromium PASS; Windows full check has five known Linux-only FAIL; required Linux gates outstanding.
> **BASE MAIN SHA:** `4a5a5514208973ff639053344421aeccf2bcbd6e`
> **ACTIVE PR:** none at local preparation; branch `feat/psd-rgb16-nested-raster-blend-20261205`.
> **LAST VERIFIED MAIN:** v1.47.57 #437 ACCEPTED, exact main `4a5a5514208973ff639053344421aeccf2bcbd6e`, head `5d666c2f70d565d5e88896cbeaa1bc4d3539d207`, tree `2da39f5e0c2b49c653b31ec841f0e2cfbf99be79`. [Main core](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47539841690) and [independent](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/47539841712) SUCCESS, 13/13.
> **IMPLEMENTATION:** Same shared native compositor; all 16 raster modes inside either isolated group, immediate backdrop, existing mask/opacity/straight alpha and bounded typed preview. Root rasters Normal, existing unsupported guards unchanged. No dependencies; ordinary revert. MINOR version for substantial new native format capability.
> **EVIDENCE:** RED 0/1 -> GREEN 1/1; focused 85/85; synthetic independent word oracle 564 cases, PSD/PSB/typed preview, structure/words/no mutation; real Chromium file:// two journeys / four PSD/PSB roundtrips, UI Properties, History, ZPE PASS. Full Windows npm check exit 1: 1898 tests / 1883 PASS / 10 SKIP / 5 known Linux-only proc/cgroup FAIL; no weakened gates. Full dedicated real Chromium PSD browser profile PASS exit 0 (139.43 s). Build 773e4fd153f7bd5f; bundle blob c8715a2feb281a7be3a91bd8edc1bf65bb714fd9; worker blob 5a435a33d092b5f3179a0cc0f0bdbd91a3d53275. Syntax/diff PASS.
> **REMAINING ACCEPTANCE:** exact candidate commit/blobs/tree, PR, 13 required Linux exact-head checks and separate exact-main checks after guarded merge.
> **NEXT IMPLEMENTATION ACTION:** after ACCEPTED, re-evaluate P0/P1 and test bounded deeper isolated group topology or multiple independent groups, without weakening guards.
> **BLOCKERS:** Adobe-authored oracle; genuine camera DNG/LibRaw; large real pointer gesture NOT VERIFIED; >2 levels, multiple independent groups, pass-through/clipping/adjustments/ICC/Float32/CMYK outside bounded scope; conservative 32 MiB preview estimate not measured peak.

## Short queue

1. P1 current raster blend candidate acceptance.
2. P1 CAP-RAW-CAMERA-ORACLE (external reference blocked).
3. P1 evaluate deeper isolated groups and multiple independent groups, precise native preview gaps.
4. P2 Stage 6 Tiled Worker, Stage 8 ICC, Stage 2 vector masks.

[Lasso journal](bug-lasso-large-bounds.md) | [Stage 17a journal](002-psd-folder-group-mask.md) | [Capability matrix](CAPABILITY_MATRIX.md) | [task map](README.md).
