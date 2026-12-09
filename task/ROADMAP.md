# ROADMAP — конечный профессиональный scope ZeTer Photo Editor

Дата базовой сверки: 2026-12-09. Проверенный main `e808ba0b54cc542d04469bd37d69f6ecbd676449`, v1.56.0 / a4b6b09171c2bdc9. Источники: [постоянное ТЗ](https://docs.google.com/document/d/1ODML7YlV5dX4ddJ21hNZYhTUb4I2pkoo7U2f5JN9Sf0/edit), [матрица](CAPABILITY_MATRIX.md), [карта задач](README.md), [TEST_MATRIX](../docs/testing/TEST_MATRIX.md), [архитектурная документация](../docs/PROJECT.md), [#449 exact-main](https://github.com/zeter1/ZeTer-Photo-Editor/pull/449#issuecomment-7549138686). Статусы крупных пакетов консервативны: старые local-only записи и MERGED без проверки не засчитываются. Пакеты — конечные результаты, а не количество исторических коммитов/тестов; детализация сохраняет существующие CAP/BUG ID. Новые CAP-ROADMAP-* — стабильные ID закрывающих пакетов. Короткие зависимости в таблице означают соответствующие CAP-ROADMAP-* ID; цикл между крупными пакетами разрешается параллельными bounded slices, не требует их полного предварительного DONE.

## Scope и правила

**MUST:** все строки реестра ниже и обязательные требования ТЗ/матрицы, включая compatibility в заявленном профессиональном scope. Не переносить обязательный сценарий в SHOULD/FUTURE ради процента. Перечень пакетов — рабочая декомпозиция, требующая сверки подзадач и согласования границ форматов до окончательного baseline; отсутствие функции в кратком описании не отменяет ТЗ. Пакет закрывается только после всех своих обязательных подзадач и доказательств.

**SHOULD:** дополнительные UX-ускорения, presets/автоматизация сверх обязательного контракта, оптимизация ниже уже принятых бюджетов; отдельно оценивать пользовательскую ценность и риск. **FUTURE:** новые форматы/инструменты сверх ТЗ, GPU/AI функции без обязательного требования, расширение платформ; полная неограниченная совместимость со всеми версиями Photoshop не объявляется доказанной. Любое изменение scope фиксировать с причиной, датой, согласованием, влиянием на denominator и сохранением прежней версии.

## Десять направлений и условия перехода

| Этап | Направление | Пользовательская цель | Реализованное / доказательства | Остаток / блокеры | Оценка остатка и переход |
| --- | --- | --- | --- | --- | --- |
| 01 | Архитектура | Типизированное редактируемое состояние и восстановление | Существующие document/state/PixelBuffer/History/ZPE и regression tests; #449 подтверждает только свой History/ZPE journey. | Свести полный контракт схем/миграций/restore и exact-main evidence; не утверждать общий DONE. | M1; все 3 пакета, основа остальных. |
| 02 | Маски, adjustments, Bézier | Неразрушающее управление областями и кривыми | Matrix: bounded CAP-MASK-VD #378, CAP-ADJ-CREATE #379/#380, CAP-BEZ #125, path/mask editing #387–389; bounded evidence, не весь этап. | Остаточные UI, nested/clipping и native round-trip gates по каждой CAP. | M2; 3 пакета; часть параллельна PSD. |
| 03 | Импорт PSD | Открыть сложный PSD с редактируемой структурой и точными данными | PSD parser/import, genuine-photo derived PSD и #449 roundtrip; synthetic evidence отдельно от Adobe. | Разнообразные реальные Adobe fixtures и структурная проверка; malformed limits. | M3; 3 пакета, внешний corpus. |
| 04 | Экспорт PSD | Сохранить редактируемый PSD/PSB без скрытой потери | Shared native composer и bounded #447/#449; PSD/PSB roundtrip. | Остаточные topology/clipping/adjustment/profile/SO и внешняя совместимость. | M3; 3 пакета, зависит от 03/05/07/08. |
| 05 | Smart Objects | Редактировать вложенные и linked/embedded ресурсы | CAP-SO в матрице IN PROGRESS; полного внешнего доказательства нет. | Верифицировать nested edit/relink/preview и resource roundtrip. | M4; 3 пакета. |
| 06 | Tiled/Workers/память | Работа с большими документами с отменой и без потери состояния | 003T, Worker control и #375/#376, genuine-photo evidence; 256 MiB native cap и 32 MiB preview estimate в RGB16 planner — не peak. | Реальные peak/responsiveness, bounded streaming/lazy, cancel/failure gates. | M4; 3 пакета; параллельно 07. |
| 07 | PSB/16/32-bit/HDR | Нативная точность в редактировании, preview и экспорте | #447 и #449 ACCEPTED bounded; independent PSD16/PSB32 raw-word readback на photo-derived fixtures. | Root blends, общая topology/clipping/adjustments, HDR и настоящий PSB32 corpus. | M5; 4 пакета, 1 принят. |
| 08 | Color Management | Управляемый цвет и soft proof | CAP-ICC IN PROGRESS; существующие profile paths и ICC golden workflow; #119 maintenance не принят автоматически. | Независимые ICC/CMYK/wide-gamut/soft-proof UI/export gates. | M5; 3 пакета. |
| 09 | RAW/DNG | Камерная неразрушающая проявка | Matrix: CAP-RAW-DNG-FOUNDATION bounded #394, crop #398, stack #399 MERGED; не переносить старые local-only статусы в ACCEPTED. | Сверить актуальный main с #399 и журналами, камера/LibRaw oracle отсутствует. | M6; 3 пакета, внешний corpus. |
| 10 | Select & Mask/ретушь | Качественное выделение и восстановление реальных фотографий | CAP-REFINE/CAP-INPAINT/CAP-RET IN PROGRESS; #375/#376 cancellation bounded evidence. | Функциональные/визуальные/native gates и реальные сложные фото. | M6; 3 пакета. |

Указанные #125, #375–380, #387–389, #394, #398–399, #447 — исторические ссылки из матрицы, не новая независимая приёмка. Их проверяемые PR: https://github.com/zeter1/ZeTer-Photo-Editor/pull/125, https://github.com/zeter1/ZeTer-Photo-Editor/pull/378, https://github.com/zeter1/ZeTer-Photo-Editor/pull/379, https://github.com/zeter1/ZeTer-Photo-Editor/pull/380, https://github.com/zeter1/ZeTer-Photo-Editor/pull/389, https://github.com/zeter1/ZeTer-Photo-Editor/pull/375, https://github.com/zeter1/ZeTer-Photo-Editor/pull/376, https://github.com/zeter1/ZeTer-Photo-Editor/pull/394, https://github.com/zeter1/ZeTer-Photo-Editor/pull/398, https://github.com/zeter1/ZeTer-Photo-Editor/pull/399, https://github.com/zeter1/ZeTer-Photo-Editor/pull/447. Главный источник подзадач и предыдущих тестов — матрица и профильные журналы. Реальные отсутствия vs частичное покрытие уточнять кодом перед каждым срезом; непроверенное не выдавать за отсутствующее или готовое.

## Конечный MUST-реестр

| Этап | ID | Статус | Приоритет | Зависимости | Измеримый результат |
| --- | --- | --- | --- | --- | --- |
| 01 | CAP-ROADMAP-DOC-MODEL | IN PROGRESS | P1 | — | Типизированный документ/слои/PixelBuffer, инварианты композиции; валидные и повреждённые состояния, независимый pixel oracle, отсутствие неявной деградации. |
| 01 | CAP-ROADMAP-DOC-HISTORY | IN PROGRESS | P1 | DOC-MODEL | Транзакции, Undo/Redo, cancel и stale owner при многослойных операциях; проверка точных снимков до/после и reopen. |
| 01 | CAP-ROADMAP-DOC-PERSIST | IN PROGRESS | P1 | DOC-MODEL | ZPE round-trip, миграции поддерживаемых схем, автосохранение/восстановление, ошибки записи и повреждённые файлы без потери исходника. |
| 02 | CAP-MASK | IN PROGRESS | P1 | DOC-MODEL | Raster/vector mask, link/unlink, invert, density, feather, clipping, nesting и isolated/pass-through в заявленном scope; alpha/geometry oracle, реальные UI + History + reopen. |
| 02 | CAP-ADJ | IN PROGRESS | P1 | DOC-HISTORY, CAP-MASK | Levels/Curves/Exposure/Hue-Saturation; порядок adjustment stack, mask/clipping, управление в UI, native-пиксели, ZPE/History и применимый экспорт. |
| 02 | CAP-BEZ | IN PROGRESS | P1 | DOC-MODEL | Cubic Bézier shape/saved path/vector mask: создание, anchors/handles, insert/delete, smooth/corner, boolean, lock/stale owner; точные кривые, UI, PSD/ZPE. |
| 03 | CAP-PSD-IN | IN PROGRESS | P1 | DOC-MODEL, CAP-MASK | Профессиональный импорт raster/text/groups/nesting/masks/adjustments/paths/Smart Objects/ICC и native depth в поддерживаемом контракте; редактируемое дерево, пиксели и метаданные. |
| 03 | CAP-ROADMAP-PSD-IN-ROBUST | IN PROGRESS | P1 | CAP-PSD-IN, CAP-PSB | Malformed/truncated/unsupported PSD/PSB, лимиты до аллокаций, отсутствие частичной публикации документа и silent fallback. |
| 03 | CAP-ROADMAP-PSD-IN-ADOBE | BLOCKED | P1 | CAP-PSD-IN | Лицензированный Photoshop-authored корпус с эталонной структурой и пикселями; независимое сопоставление импорта, документировать точные ограничения. |
| 04 | CAP-PSD-OUT | IN PROGRESS | P1 | CAP-PSD-IN, CAP-BEZ, CAP-SO, CAP-16 | Editable export: структура, группы, текст, маски, adjustment/path, profile, native raster/metadata; явный отказ неподдерживаемого. |
| 04 | CAP-ROADMAP-PSD-ROUNDTRIP | IN PROGRESS | P1 | CAP-PSD-IN, CAP-PSD-OUT | Import-edit-export-import: PSD/PSB, raw words и composite, mask/alpha, metadata, History/ZPE, независимый parser, не только self-roundtrip. |
| 04 | CAP-ROADMAP-PSD-OUT-ADOBE | BLOCKED | P1 | CAP-PSD-OUT | Photoshop-authored корпус и внешнее открытие экспортированного результата в Photoshop/независимом reader, без необоснованного заявления полного Adobe parity. |
| 05 | CAP-SO | IN PROGRESS | P1 | DOC-PERSIST, CAP-PSD-IN | Embedded/linked resources: сохранение идентичности, relink/update, missing link, invalidation, сериализация и recovery. |
| 05 | CAP-ROADMAP-SO-NESTED | IN PROGRESS | P1 | CAP-SO, DOC-HISTORY | Редактирование вложенного документа, preview/update, cancel/undo/redo, bounded recursion/cycles, reopen. |
| 05 | CAP-ROADMAP-SO-ROUNDTRIP | IN PROGRESS | P1 | CAP-SO, CAP-PSD-OUT | PSD/PSB Smart Object metadata + editable content: независимая структура, link integrity и безопасная обработка неподдерживаемых ресурсов. |
| 06 | CAP-ROADMAP-TILED | IN PROGRESS | P1 | DOC-MODEL | Tiled/native raster и streaming/lazy decode в заявленных границах; tile seams, сравнение с dense oracle, bounded allocations. |
| 06 | CAP-ROADMAP-WORKER | IN PROGRESS | P1 | DOC-HISTORY, TILED | Worker cancellation/abort/error/ownership, отсутствие late commit, отзывчивость UI, exit evidence в измеряемом контракте; 003T не считать закрытым. |
| 06 | CAP-ROADMAP-MEMORY | IN PROGRESS | P1 | TILED, WORKER | Большие документы PSD/PSB/ZPE; измеренный peak и обоснованные лимиты, повторный запуск после cancel/failure, OOM без утраты данных; не путать оценки с измерением. |
| 07 | CAP-PSD-NATIVE-INDEPENDENT-ISOLATED-RGB16-RASTER-BLEND | ACCEPTED | P1 | DOC-MODEL (bounded) | Только #449: два contiguous independent isolated root RGB16 groups, 16 child raster modes, root/interposed Normal; точный main и артефакты. |
| 07 | CAP-16 | IN PROGRESS | P1 | DOC-MODEL, CAP-MASK | Остальные native Uint16 сценарии: root/interposed blend, nested/многогрупповые топологии, clipping, masks/adjustments в поддерживаемом scope; native composite и UI/export parity. |
| 07 | CAP-32 | IN PROGRESS | P1 | CAP-16, CAP-ICC | Float32 HDR, tone mapping preview отдельно от stored samples, native blends/adjustments, finite/range policy, PSB32 words, реальный внешний образец. |
| 07 | CAP-PSB | IN PROGRESS | P1 | CAP-ROADMAP-TILED, CAP-32 | Большие PSB с 64-bit lengths, native channels, streaming/lazy и безопасным отказом вне лимитов; независимый reader и real PSB corpus. |
| 08 | CAP-ICC | IN PROGRESS | P1 | DOC-MODEL, CAP-16 | ICC assign vs convert, rendering intents, profile persistence и цветовые трансформации, независимые LittleCMS/ICC эталоны. |
| 08 | CAP-ROADMAP-CMYK-GAMUT | IN PROGRESS | P1 | CAP-ICC | CMYK и wide gamut workflow, channel preservation, gamut/precision checks, управляемое преобразование, export/reopen. |
| 08 | CAP-ROADMAP-SOFT-PROOF | IN PROGRESS | P1 | CAP-ICC, CMYK-GAMUT | Soft proof по профилю, intent, gamut warning, preview не меняет исходные данные; независимые цветовые эталоны и UI. |
| 09 | CAP-ROADMAP-RAW-DECODE | IN PROGRESS | P1 | DOC-MODEL, TILED | RAW/DNG stack reconciliation: Bayer/packed/SOF3, strips/tiles, sensor crop/orientation, black/white levels, demosaic, fail-closed malformed data; проверка фактического main. |
| 09 | CAP-RAW | IN PROGRESS | P1 | RAW-DECODE, CAP-ICC | Неразрушающая проявка: exposure/WB, highlights/shadows, linear contrast, camera matrices/calibration, presets и clipping preview, исходные bytes/History/ZPE/export. |
| 09 | CAP-ROADMAP-RAW-CAMERA-ORACLE | BLOCKED | P1 | RAW-DECODE, CAP-RAW | Camera-authored RAW/DNG и независимый LibRaw/reference output, metadata/crop/orientation/color/precision; доступ к лицензированным исходникам. |
| 10 | CAP-REFINE | IN PROGRESS | P1 | CAP-MASK, DOC-HISTORY | Select & Mask/Refine Edge: волосы, полупрозрачность, feather, decontamination, preview и non-destructive mask, genuine-photo quality oracle. |
| 10 | CAP-INPAINT | IN PROGRESS | P1 | WORKER, CAP-16 | Content-Aware Fill/Heal/PatchMatch: реальное восстановление с маской, native preservation, cancel/Undo/Redo; измеримые фото-кейсы и артефакты. |
| 10 | CAP-RET | IN PROGRESS | P1 | DOC-HISTORY, CAP-16 | Профессиональные retouch/brush workflows: clone/heal и заявленные инструменты, preview/History, качественные фото-кейсы без изменения области вне маски. |
| M7 | CAP-ROADMAP-FINAL-QUALITY | TODO | P0 | 01–10 | Закрыть blocking P0/P1, комплексные e2e пользовательские сценарии, recovery, security, performance; все обязательные пакеты ACCEPTED. |
| M7 | CAP-ROADMAP-FINAL-DOCS | TODO | P1 | 01–10 | Актуальная пользовательская/техническая документация, матрица совместимости и ограничения, reproducible build instructions. |
| M7 | CAP-ROADMAP-FINAL-ACCEPT | TODO | P0 | FINAL-QUALITY, FINAL-DOCS | Воспроизводимая финальная сборка, exact-main Core/Independent и обязательные артефакты, финальный отчёт. Релиз/тег только отдельным разрешением. |

Каждый критерий дополнительно включает applicable History, save/reopen, error/cancel, независимый oracle, focused RED→GREEN/negative regression, реальные Chromium file:// journeys, exact integrated CI и exact-main audit, обновление матрицы/журнала. Для каждого пакета при переходе к реализации фиксировать конкретные тесты, supported input matrix, допустимые численные погрешности и объёмы, ссылки на точный SHA/PR, внешние fixtures. TODO означает не начата финальная проверка; IN PROGRESS — существующая частичная реализация или незакрытая доказательная база; BLOCKED — нужен внешний источник для завершения конкретного пакета. Внешние блокеры не блокируют независимые задачи.

## Вехи
- M1: 01 — документ, History, persistence/recovery.
- M2: 02 — маски, adjustments и paths.
- M3: 03–04 — профессиональный PSD import/export; внешние корпуса обязательны, взаимосвязанные 05/07/08 срезы можно выполнять заранее.
- M4: 05–06 — Smart Objects, tiled/Workers/ресурсы.
- M5: 07–08 — PSB/native depth/HDR и цвет.
- M6: 09–10 — RAW и ретушь.
- M7: финальные 3 пакета, все M1–M6 закрыты; нет blocking P0/P1, reproducible exact-main и полная документация.

## Следующая работа: CAP-PSD-NATIVE-ROOT-RGB16-RASTER-BLEND (дочерний CAP-16), P1 HIGH

Фактический анализ src/core/native-rgb16-isolated.js: общий recursive isolated compositor уже поддерживает blend; planner запрещает non-Normal root rasters при двух groups. Preview также содержит отдельный nested eligibility guard, рассчитанный на прежние режимы. Устранить ограничение для всех 16 уже поддерживаемых modes одним срезом в двух существующих топологиях (nested и independent), включая interposed root raster. Не расширять count/depth групп, clipping, ICC, CMYK, HDR, transform, adjustment/vector-mask eligibility или memory budget. Проверить src/document/psd-export-controller.js и src/core/render.js: не допустить silent Canvas8 fallback у новых eligible cases. Не менять формулы blend без отдельного дефекта.

DoR: fresh main, чистый отдельный worktree, existing caps/negative cases; доказать RED до runtime edits. DoD: независимый численный Uint16 и Lr16 wire oracle на 16 режимах/позициях/двух топологиях с полупрозрачностью, масками, hidden/opacity, ordered group boundaries; сохранение исходников, History, ZPE, экспорт PSD/PSB, reimport и typed preview. Негативы для unsupported combinations сохранить, заменив лишь ставший валидным root-mode case. Mutation check (root blend принудительно Normal) должен падать. Chromium реальный UI в обеих топологиях; generated parity; exact integrated и exact-main Core/Independent + artifact audit. 32 MiB preview estimate, 256 MiB composite cap неизменны; Windows heavy gate ≥2500 MiB / CPU ≤75%. Rollback обычным revert.

После него: bounded topology generalization (граф, contiguous intervals, ancestor masks/visibility, memory guard) либо clipping в зависимости от тестов; затем CAP-ADJ/CAP-16 native stack. Параллельно независимый аудит старых PR #108/#109/#110/#111/#116/#119/#123, #120 DENIED — не обходить; #399 exact-main/evidence reconciliation. Внешние Adobe и camera/LibRaw fixtures запросить только при достижении соответствующих gates, продолжать остальные срезы.

## Прогресс и контроль изменений

На рабочем реестре: 34 пакета MUST, 1 ACCEPTED, 27 IN PROGRESS, 3 BLOCKED, 3 TODO. Осталось 33 закрывающих пакетов, из них 3 с внешним блокером. Это не число всех отдельных исторических задач, не оценка трудоёмкости и не готовность продукта в процентах. После сверки всех обязательных подзадач и утверждения baseline считать progress = ACCEPTED/DONE обязательные пакеты / фиксированный MUST denominator × 100%, без двойного подсчёта дочерних CAP; публиковать numerator/denominator и изменение от предыдущей проходки. До этого общий процент N/A. Оценка остатка по этапам — число закрывающих пакетов; человеко-часы/сроки не оценены без DoR и профиля ресурсов. Текущий рабочий фокус M3/M5, ни одна M1–M7 целиком не подтверждена. История изменений: 2026-12-09 — начальная декомпозиция после #449 ACCEPTED; предыдущего сопоставимого denominator нет.

Definition of Done: все обязательные пакеты и подзадачи ACCEPTED/DONE, 10 направлений закрыты, нет blocking P0/P1, пройдены комплексные workflow/compatibility/security/recovery/performance проверки, документация актуальна, воспроизводимая сборка и exact-main CI с артефактами подтверждены. Остаточные ограничения явно задокументированы и не нарушают MUST. Не расширять обязательный scope бесконечно.
