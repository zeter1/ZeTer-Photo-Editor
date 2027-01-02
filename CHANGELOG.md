## 1.61.0 — текущая версия: обтравочные изолированные группы RGB16 (2027-01-02)

<!-- changelog-entry:v1 -->

**Причина:** Прежняя потеря флага обтравки изолированной группы в PSD/PSB и ZPE нарушала редактируемую структуру документа.

**Изменение и польза:** Изолированная группа теперь может обтравливаться растровым слоем или другой изолированной группой того же родителя с сохранением нативной точности.

**Подробности:** Поддерживаемая обтравочная группа смешивается целиком, сохраняются маска, непрозрачность и альфа-канал базы.

**Проверки:** Официальный CI исходного кандидата прошёл; окончательная проверка версии и main остаётся отдельным этапом.

- Добавлено: нативное смешивание обтравочной группы целиком с сохранением альфа-канала базы, исходных 16-битных слов, масок, непрозрачности и порядка элементов; 16 режимов наложения в поддерживаемом контракте.
- Исправлено: редактируемый флаг обтравки, свойства группы, History, сохранение ZPE и повторный импорт PSD/PSB; устаревшие и недоступные кадры не выдаются за актуальный предпросмотр.
- Проверено: [официальный CI исходного кандидата](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/53281278835), 1985/1985 тестов Node.js, 14/14 заданий трёх workflows, восемь сценариев PSD/PSB в Chromium и восстановление после неподдерживаемой топологии; локально обнаружены три намеренные мутации производственного кода и исходные байты восстановлены.
- Ограничения проверки: расчётные бюджеты 32/256 MiB не являются измерением пикового RSS. Не расширены ICC/CMYK/HDR, Pass Through, нативные корректирующие слои и текст; универсальная совместимость Adobe не заявлена. Финальная интеграция версии и проверка main/архива ведутся в [#456](https://github.com/zeter1/ZeTer-Photo-Editor/pull/456).

## 1.60.0 — предыдущая версия: изолированная RGB16-группа как база обтравки (2026-12-09; завершена 2027-01-02)

<!-- changelog-entry:v1 -->

**Причина:** Зафиксировано завершение предыдущей версии при подготовке версии 1.61.0.

**Изменение и польза:** Сохранена история ограниченного контракта изолированной группы как базы растровой обтравки.

**Подробности:** Исторические сведения о нативном смешивании и пределах поддержки приведены ниже.

**Проверки:** Результаты прежней приёмки #454 сохранены без изменения.

**Причина и результат:** В 16-битном документе изолированная группа может служить основой обтравки соседних растровых слоёв того же родителя. Предпросмотр и PSD/PSB используют нативные данные, а структура группы сохраняется. Ограничения памяти и непроверенная совместимость с Adobe остаются важны.

<!-- changelog-contract:v1 -->

Единственный журнал проекта. Старые сведения описывают свою версию. [Правила будущих записей](docs/development/CHANGELOG_GUIDE.md) · [Первоначальный текст](https://github.com/zeter1/ZeTer-Photo-Editor/blob/3f8f750f997834c5e2985758d23462d37dfbd6a0/CHANGELOG.md).

**Крупные этапы развития:** Ранние версии развивали редактор слоёв, трансформацию и аварийное автосохранение. Затем появились маски, Smart Objects, Smart Filters, цветовые профили, CMYK, корректирующие слои, Content-Aware Fill и дальнейшая поддержка высокобитных данных и PSD/PSB. Последние версии уточняют нативное смешивание RGB16 и обтравочные слои. Ограничения каждого этапа и статусы приёмки сохранены ниже.

- Изолированная группа служит базой обтравки непрерывных растровых слоёв одного родителя; нативные предпросмотр и экспорт, маска группы и метаданные сохранены. Прежние расчётные бюджеты памяти 32/256 MiB не изменены.
- Приёмка #454 завершена в ограниченном scope: 1966/1966 Node, 13/13 CI jobs, 8/8 Chromium PSD/PSB, 39/39 свежих архивов; [доказательства exact-main](https://github.com/zeter1/ZeTer-Photo-Editor/pull/454#issuecomment-7556296872). Локально 85/85 профильных тестов и RED/GREEN/mutation; полный тяжёлый Windows check не запускался. Clipped group entry остаётся отдельным дефектом; внешняя Adobe-совместимость и измеренный peak RSS не подтверждены.
- Prior v1.59.0 accepted bounded: 2026-12-09 — **#453 ACCEPTED (bounded)**, CAP-PSD-NATIVE-RGB16-CLIPPING, v1.59.0 / 9a04543a6905c91a. Exact main 6cb25faa118709f347a9f8b119db419ae0cc8d70, tree b56d642690ff6926f367445242298514b1676a99. [Acceptance](https://github.com/zeter1/ZeTer-Photo-Editor/pull/453#issuecomment-7554757124), [Core](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48324082266), [Independent](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/48324081964). Exact push attempt 1: 13/13 jobs and checkout SHA, 1963/1963 Node, 4/4 new Chromium format checks, 39/39 fresh ZIP size/SHA256/CRC (27,892,730 B), 253 JSON, 14 summaries/42 receipts, duplicate ledger, source pins, independent Lr16/Lr32 and merged sample hashes PASS. Raster clipping only; no Adobe parity, measured peak RSS or Windows full check. CAP-16 and PSD remain IN PROGRESS.

## 1.59.0 — предыдущая версия: нативная обтравка растров RGB16 (2026-12-09)

**Причина и результат:** При использовании обтравочных слоёв изображение не должно выходить за прозрачные границы базы и изменять её непрозрачность. Исправление касается заявленной растровой RGB16-конфигурации; дополнительные типы слоёв не следует считать поддержанными.

- Исправлено: обтравочные растровые слои в encoded-sRGB16 больше не увеличивают alpha базового слоя и не рисуют за его пределами. Общий typed композитор preview и PSD/PSB; contiguous raster stack одного родителя, 16 поддерживаемых blend modes, маски/opacity, скрытая база и вложенные isolated groups. Исходные Uint16 и editable clipping metadata сохраняются.
- Неподдерживаемые native комбинации (orphan, группа как clipping base, adjustment, vector mask, ICC/CMYK/HDR, pass-through, transform/filter/style) не включены в новый контракт; оценка working bytes включает clipping scratch. Лимиты 32/256 MiB сохранены.
- Кандидат: RED 0/2 → GREEN 2/2; 127/127 профильных тестов, 16 режимов и 32 независимые PSD/PSB raw-channel проверки, mutation gate. Реальные Chromium journeys и exact CI — обязательные pending gates.

## 1.58.0 — предыдущая версия: обобщённая топология изолированных RGB16-групп (2026-12-09)

**Причина и результат:** Поддержаны более сложные вложенные изолированные группы в RGB16 — до 32 групп и восьми уровней. Это расширяет допустимую структуру редактируемого PSD/PSB без увеличения бюджетов памяти.

- Добавлено: до 32 непустых изолированных encoded-sRGB16 групп и до восьми уровней вложенности; все 16 поддерживаемых режимов на границах групп и растров, в том числе смешанные деревья. Общий native preview / PSD/PSB compositor; валидируются граф, ID, непрерывные интервалы, видимость предков и оценка памяти до декодирования. Лимиты 32 MiB preview и 256 MiB native composite не повышены.
- Проверено локально: 48 новых численных сочетаний, 96 PSD/PSB проверок Lr16 и merged words, скрытые предки, границы количества/глубины и отказ до аллокаций. Полная Adobe-совместимость и измеренный peak RSS не подтверждены. Chromium и exact CI — обязательные gates кандидата.

## 1.57.0 — предыдущая версия: корневые растры в двух изолированных RGB16-группах (2026-12-09)

**Причина и результат:** Растры в корне документа могут использовать поддержанные режимы наложения до, между и после групп. Предпросмотр и экспорт используют общий расчёт.

- Добавлено: все 16 поддерживаемых режимов наложения корневых растров до, между и после двух независимых изолированных encoded-sRGB16 групп либо вне двух вложенных групп. Нативный предпросмотр и редактируемый PSD/PSB используют общий композитор; остальные ограничения сохранены.
- Проверено локально: 960 сочетаний с независимым численным и бинарным оракулом, профильные тесты 49/49; неподдерживаемые сочетания в новом контракте не переходят в Canvas8 при экспорте. Полная совместимость с Adobe не подтверждена.

## 1.56.0 — предыдущая версия: режимы растровых слоёв в двух независимых RGB16-группах (2026-12-09)

**Причина и результат:** Внутри двух независимых RGB16-групп доступны все 16 поддерживаемых режимов растровых слоёв; внешние растры в этом этапе остаются Normal.

- Добавлено: все 16 поддерживаемых режимов наложения растровых слоёв внутри каждой из двух независимых корневых изолированных encoded-sRGB16 групп; нативный предпросмотр и редактируемый PSD/PSB. Корневые растры вне групп остаются Normal.
- Проверено: 1152 синтетических сочетания, независимый оракул 16-битных слов и сырые каналы PSD/PSB, маски, прозрачность, порядок и неизменность источников. Профильный набор 47/47. Полная совместимость с Adobe не подтверждена.

## 1.55.0 — предыдущая версия: Hue, Saturation, Color и Luminosity в двух независимых RGB16-группах (2026-12-09)

**Причина и результат:** Завершён набор поддерживаемых режимов смешивания на границах двух независимых групп — Hue, Saturation, Color и Luminosity добавлены к предыдущим.

- Добавлено: точный нативный предпросмотр и редактируемый PSD/PSB для четырёх оставшихся режимов на обеих границах двух независимых корневых изолированных encoded-sRGB16 групп. Все 16 режимов групп используют общий композитор; растровые слои остаются Normal, прежние ограничения сохранены.
- Профильные проверки: 112 новых упорядоченных сочетаний на 24 синтетических наборах, независимый оракул 16-битных слов, сырые объединённые и редактируемые каналы PSD/PSB, маски, прозрачность, порядок и округление. Полная совместимость с Adobe не подтверждена.

### 2026-12-09T12:07:00+03:00 - Отчёт о покрытии тестами в CI

- GitHub Actions сохраняет `zeter-coverage` для Node-проверок исходных модулей `src/`. В метрику входят исходные файлы JavaScript. Проверки в Chromium выполняются отдельно.

## 1.54.0 — предыдущая версия: Color Dodge и Color Burn в двух независимых RGB16-группах (2026-12-06)

**Причина и результат:** Расширена обработка режимов Color Dodge и Color Burn в двух независимых RGB16-группах при сохранении нативного предпросмотра и редактируемого экспорта.

- Добавлено: точный нативный предпросмотр и редактируемый PSD/PSB для Color Dodge и Color Burn на обеих границах двух независимых корневых изолированных encoded-sRGB16 групп; прежние ограничения и Normal растры сохранены.
- Профильные проверки: 44 новых упорядоченных сочетания на 16 синтетических наборах, независимый оракул 16-битных слов, проверка граничных значений и редактируемых каналов PSD/PSB. Реальные браузерные проверки и CI подлежат отдельной приёмке; Adobe-authored oracle не подтверждён.

## 1.53.0 — предыдущая версия: Soft Light в двух независимых RGB16-группах (2026-12-06)

**Причина и результат:** Режим Soft Light в двух изолированных группах получил нативную обработку RGB16; остальные границы прежнего контракта сохранены.

- Добавлено: точный нативный предпросмотр и редактируемый PSD/PSB для Soft Light на обеих границах двух независимых корневых изолированных encoded-sRGB16 групп; прежние ограничения и Normal растры сохранены.
- Профильные проверки: 19 новых упорядоченных сочетаний на 12 синтетических наборах, независимый оракул 16-битных слов, проверка редактируемых каналов PSD/PSB. Реальные браузерные проверки и CI подлежат отдельной приёмке; Adobe-authored oracle не подтверждён.

## 1.52.0 — предыдущая версия: Difference и Exclusion в двух независимых RGB16-группах (2026-12-06)

**Причина и результат:** Режимы Difference и Exclusion добавлены в нативную обработку двух групп; отдельно улучшена безопасность завершения тестового Chromium.

- Исправлено: основной Worker-control smoke подтверждает выход собственного launcher Chromium перед удалением временного профиля, сохраняет профиль при неподтверждённом выходе и не теряет первичную ошибку при сбое cleanup; production/runtime и версия приложения не изменены.
- Добавлено: точный нативный предпросмотр и редактируемый PSD/PSB для Difference и Exclusion на обеих границах двух независимых корневых изолированных encoded-sRGB16 групп; прежние ограничения и Normal растры сохранены.
- Проверено: 32 новых упорядоченных сочетания режимов на восьми синтетических наборах, независимый оракул нативных слов и проверка редактируемых каналов PSD/PSB. Adobe-authored oracle не подтверждён.

## 1.51.0 — предыдущая версия: Darken и Lighten в двух независимых RGB16-группах (2026-12-06)

**Причина и результат:** Режимы Darken и Lighten используют точный расчёт 16-битных данных в поддерживаемых группах, сохраняя маски и порядок слоёв.

- Добавлено: точный нативный предпросмотр и редактируемый PSD/PSB для Darken и Lighten на обеих границах двух независимых корневых изолированных encoded-sRGB16 групп. Сохранены Normal растры, порядок, straight alpha, opacity, маски и прежние ограничения.
- Проверки: 24 новых упорядоченных сочетания режимов на восьми синтетических наборах; независимый математический оракул, точные 16-битные слова и реальный Chromium file://. Внешний Adobe-authored oracle не подтверждён.

## 1.50.0 — предыдущая версия: Overlay и Hard Light в двух независимых RGB16-группах (2026-12-05)

**Причина и результат:** Добавлены Overlay и Hard Light в поддерживаемую структуру RGB16; исправления тестового завершения Chromium не изменяют функцию редактора.

- 2026-12-06 — Исправлено: browser smoke подтверждает выход собственного процесса Chromium после SIGTERM/SIGKILL, сохраняет временный профиль при неподтверждённом завершении и не теряет первичную ошибку при сбое cleanup. Добавлены регрессионные тесты; production/runtime и версия приложения не изменены.
- Добавлено: точный нативный предпросмотр и редактируемый PSD/PSB для Overlay и Hard Light на границах двух независимых корневых изолированных encoded-sRGB16 групп. Сохраняются Normal растры, порядок корневых слоёв, alpha, opacity, маски и прежние ограничения. Adobe-authored oracle не подтверждён.

## 1.49.0 — предыдущая версия: две независимые изолированные RGB16-группы (2026-12-05)

**Причина и результат:** Поддержаны две независимые изолированные группы Normal, Multiply и Screen с редактируемым PSD/PSB; проверяется порядок слоёв и идентификаторы.

- Добавлено: точный нативный предпросмотр и экспорт PSD/PSB для двух независимых изолированных encoded-sRGB16 групп Normal, Multiply и Screen с Normal растровыми слоями. Учитываются корневые слои между группами, opacity, straight alpha и растровые маски; сохраняются исходные слова и редактируемая структура.
- Изменено: общий ограниченный планировщик непрерывных поддеревьев проверяет уникальность ID и родительские связи до композиции; порядок определяется слоями, а не порядком объявлений групп. Прежняя вложенная топология, лимиты и явные отказы сохраняются.

## 1.48.0 — предыдущая версия: нативные режимы растровых слоёв во вложенных RGB16-группах (2026-12-05)

**Причина и результат:** Внутри вложенных групп поддержаны все 16 заявленных режимов растровых слоёв. Исходные 16-битные слова и редактируемая структура сохраняются.

- Добавлено: все 16 поддерживаемых режимов смешивания растровых слоёв внутри двух вложенных изолированных encoded-sRGB16 групп при нативном экспорте PSD/PSB. Сохраняются редактируемая структура, исходные 16-битные слова, opacity, straight alpha и растровые маски.
- Исправлено: ограниченный экранный предпросмотр использует общий нативный композитор также при ненормальном режиме дочернего растрового слоя. Корневые растровые слои вне групп остаются Normal; прежние ограничения геометрии, ресурсов, профилей и неподдерживаемых сочетаний сохранены.

## 1.47.57 — предыдущая версия: вложенные RGB16 Color, Hue, Saturation и Luminosity (2026-12-05)

- Добавлено: все четыре non-separable режима на обоих уровнях изолированных encoded-sRGB16 групп PSD/PSB, с нативным merged composite, редактируемой иерархией, alpha, opacity и масками. Для поддерживаемого малого документа общий нативный композитор используется и в экранном предпросмотре.
- Исправлено: округление точных половин RGB16 при non-separable смешивании; расчёт цветовой проекции в пространстве исходных 16-битных значений.
- Исправлено: нативный экранный путь не декодирует маски скрытых или полностью прозрачных слоёв/групп; повреждённые видимые маски исключают точный предпросмотр с возвратом к существующему рендереру. Остальные ограничения сохранены.

## 1.47.56 — предыдущая версия: вложенные RGB16 Color Dodge и Color Burn (2026-12-05)

- Добавлено: Color Dodge и Color Burn на обоих уровнях изолированных RGB16-групп PSD/PSB, с сохранением native merged composite, масок, opacity и редактируемой структуры. Корректный приоритет крайних значений backdrop, без деления на ноль. Остальные ограничения сохранены.
- Исправлено: в поддерживаемом малом RGB16-документе с двумя изолированными группами Dodge/Burn смешивание выполняется до преобразования в экранный RGBA8. Общий композитор используется экспортом и предпросмотром; для остальных состояний сохраняется существующий экранный путь.

## 1.47.55 — предыдущая версия: вложенные RGB16 Soft Light (2026-12-05)

- Добавлено: Soft Light на обоих уровнях изолированных RGB16-групп PSD/PSB, с нативной точностью, масками, opacity и редактируемой иерархией. Остальные ограничения сохранены.

## 1.47.54 — предыдущая версия: вложенные RGB16 Difference и Exclusion (2026-12-05)

- Добавлено: PSD/PSB RGB16 Difference/Exclusion на обоих уровнях изолированных групп; native merged composite, editable hierarchy, alpha, opacity, masks. Без расширения остальных ограничений.

## 1.47.53 — предыдущая версия: вложенные RGB16 Darken и Lighten (2026-12-05)

- Добавлено: две вложенные изолированные RGB16-группы с Darken или Lighten на любом уровне сохраняют нативный 16-битный merged composite и редактируемую PSD/PSB-иерархию. Поканальные min/max применяются к готовой поверхности группы относительно непосредственного родителя, с alpha, маской и opacity один раз на каждой границе. Остальные ограничения сохранены.

## 1.47.52 — предыдущая версия: большие контуры лассо (2026-12-05)

- Исправлено: свободное и многоугольное лассо с большим числом вершин больше не вызывает переполнение стека при расчёте границ. Итеративный расчёт сохраняет все вершины, прежнюю обработку конечных координат и точный прямоугольник; дополнительных массивов координат нет. Регрессионный тест завершения жеста и отмены следующего выделения использует 200 001 вершину.

## 1.47.51 — предыдущая версия: вложенные RGB16 Overlay и Hard Light (2026-12-05)

- Добавлено: две вложенные изолированные группы с режимами Normal, Multiply, Screen, Overlay или Hard Light на любом уровне и нативными RGB16 Normal-слоями сохраняют точный merged composite, alpha, маски и редактируемую PSD/PSB-иерархию. Overlay использует порог фона, Hard Light — порог источника. Прежние ограничения геометрии, цветового пространства, памяти и явного отказа сохранены.

## 1.47.50 — предыдущая версия: запуск при запрещённом localStorage (2026-12-05)

- Исправлено: запрет доступа к свойству localStorage больше не блокирует запуск редактора. Общий защищённый getter используется настройками, каталогом моделей и Центром обучения; явно переданное хранилище сохраняет прежний контракт. Без доступного хранилища настройки действуют до закрытия страницы, постоянное сохранение не обещается.

## 1.47.49 — предыдущая версия: Native RGB16 nested Multiply/Screen (2026-12-05)

- Две вложенные изолированные группы Normal/Multiply/Screen с native RGB16 Normal raster-слоями сохраняют точный merged composite, alpha, маски и редактируемую PSD/PSB иерархию; неподдерживаемые сочетания отклоняются или явно используют прежний fallback.

## 1.47.48 — предыдущая версия: Native RGB16 nested Normal (2026-11-24)

- Две вложенные изолированные Normal-группы с нативными RGB16 raster-слоями сохраняют точный merged composite и редактируемую иерархию PSD/PSB. Маски и opacity применяются один раз на границе каждой группы; неподдерживаемые сочетания сохраняют прежние явные предупреждения/отказ.
## 1.47.47 — предыдущая версия: Native RGB16 isolated Normal-only (2026-11-24)

- Обычные изолированные RGB16 raster-группы с поддерживаемой геометрией сохраняют native merged composite PSD/PSB без необходимости специальных blend modes. Остальные комбинации сохраняют прежнюю политику явных предупреждений/отказа.

## 1.47.46 — Native RGB16 isolated Color Dodge/Burn (2026-11-24)

- Исправлены граничные значения Color Dodge/Burn; нативный RGB16 экспорт изолированных групп PSD/PSB без Canvas8 fallback.

## 1.47.45 — предыдущая версия: Native RGB16 isolated Darken/Lighten/Difference/Exclusion/Soft Light (2026-11-24)

- Native PSD/PSB export of a bounded RGB16 isolated raster folder with five additional separable blend modes; exact composite and editable native samples, alpha and prepared mask, explicit rejection of unsupported combinations.

## 1.47.44 — предыдущая версия: Native RGB16 isolated Overlay/Hard Light (2026-11-24)

- Native PSD/PSB export of isolated RGB16 Overlay and Hard Light folders using the shared typed compositor; distinct backdrop/source branch, straight alpha, opacity, prepared mask, editable native channels and fail-closed unsupported combinations.

## 1.47.43 — предыдущая версия: Native RGB16 isolated Multiply/Screen (2026-11-24)

- Native PSD/PSB export of a single isolated sRGB16 raster folder using Multiply or Screen; exact straight-alpha composite, editable layer and folder channels, fail-closed unsupported native topology.

## 1.47.42 — предыдущая версия: Recovery snapshot preparation (2026-11-24)

- Preserve the previous recovery record when snapshot preparation throws; contain immediate and debounced failures, notify once, and prevent late writes from re-enabling retry. Transient IndexedDB retry remains bounded. Issue #115 / PR #124.

## 1.47.41 — предыдущая версия: Native RGB16 isolated group blend modes (2026-11-24)

- Native PSD/PSB export of a bounded isolated RGB16 group using Color, Hue, Saturation or Luminosity against the parent backdrop. Native layer words and editable folder metadata retained. Unsupported topology and precision remain fail-closed.

## 1.47.40 — предыдущая версия: Native RGB16 isolated group (2026-11-24)

- Нативная композиция одной изолированной группы Normal с непрерывным набором растровых sRGB16-слоёв и режимами Color/Hue/Saturation/Luminosity, непрозрачностью и растровой маской группы. Редактируемый PSD/PSB без Canvas8 fallback. Остальные топологии остаются вне контракта.

## 1.47.39 — предыдущая версия: Native RGB16 Luminosity (2026-11-24)

- Native encoded sRGB16 Luminosity for flat raster layers, exact native PSD/PSB composite and editable layer words, alpha, opacity and raster mask. All four non-separable modes coexist; unsupported topology and precision remain fail-closed.

## 1.47.38 — предыдущая версия: Native RGB16 Saturation (2026-11-24)

- Нативный режим Saturation для плоских растровых sRGB16: перенос насыщенности источника с сохранением оттенка и яркости фона, маски, прозрачность, непрозрачность и ограничение цветового охвата. Редактируемый экспорт PSD/PSB без понижения глубины. Color/Hue совместимы; неподдерживаемые сочетания отклоняются.

## 1.47.37 — предыдущая версия: Native RGB16 Hue (2026-11-24)

- Нативное наложение Hue для плоских растровых sRGB16-документов: перенос оттенка источника с сохранением яркости и насыщенности фона, ограничение цветового охвата, прозрачность, непрозрачность и маска. Сочетание с Color поддерживается. Экспорт сохраняет точные 16-битные каналы и редактируемые слои PSD/PSB; неподдерживаемые варианты отклоняются без Canvas8 fallback.
- RED 1/4 → GREEN 6/6; 18/18 целевых тестов, 200 браузерных round-trip сценариев PASS. Windows full check FAIL (5 Linux-only cgroup/proc tests); Linux CI pending. Синтетический oracle, не Adobe-authored.

## 1.47.36 — предыдущая версия: Native RGB16 Color (2026-11-24)

- Native encoded sRGB16 Color for flat raster documents: SetLum, gamut clipping, opacity and raster mask, native PSD/PSB merged and editable layer words. Unsupported groups, adjustments, clipping, vector masks, Float32, CMYK and ICC remain fail-closed.
- Local RED 1/4 → GREEN; focused 59/59 including version; build `1316667161393a2e`; targeted Chromium file:// PSD and PSB exact native merged/layer words, actual Color dropdown, History Undo/Redo, .zpe save/reopen PASS. Full dedicated Chromium 198 native editable export/reimport paths PASS (65.05 s). Synthetic, not Adobe-authored. Full Windows check NOT RUN in this pass; fresh remote gates required.

## 1.47.35 — предыдущая версия: Luminosity (2026-11-24)

- RGB8 Luminosity for raster/group clipping stacks and adjustments; editable native PSD/PSB `lum `; fail-closed native RGB16/32 and CMYK export.
- Local RED→GREEN, focused 17/17, version 1/1, targeted real Chromium file:// 12 editable native roundtrips, mask, History and ZPE PASS; full suite NOT RUN; remote gates pending.

## 1.47.34 — предыдущая версия: Saturation blend mode (2026-11-24)

- RGB8 non-separable Saturation for raster, groups, clipping and adjustments; native PSD/PSB `sat ` mapping and fail-closed native high-depth/CMYK export.
- Local focused Node 14/14, version consistency 1/1 and full dedicated Chromium 184 editable native roundtrips PASS; exact remote gates pending.

## 1.47.33 — предыдущая версия: Hue (2026-11-24)

- RGB8 Hue: цветовой тон источника, насыщенность и яркость фона; реальные слои, папки, clipping и корректировки; редактируемый PSD/PSB `hue `.
- Нативный RGB16/32 и CMYK экспорт с Hue отклоняется без потери исходных данных.
- RED→GREEN 3/3, focused 11/11, Windows Chromium file:// 172 native roundtrips PASS; Windows full check FAIL (5 Linux-only); Linux PR CI NOT RUN.

## 1.47.32 — предыдущая версия: Color blend mode (2026-11-24)

- RGB8 non-separable Color for raster, folders and adjustments; native PSD/PSB `colr` mapping, editable masks and clipping.
- Explicit rejection of unsupported native RGB16/32/CMYK Color export; preserve source ZPE.
- Correct isolated Normal folder clipping stack precision without widening pixel tolerance; direct Color/Normal UI and Undo/Redo PASS.
- Local 35/35 focused Node PASS before final precision fix; final Color 4/4 and full dedicated Chromium 160 editable native roundtrips PASS; Linux CI: initial verify failed on version marker; fixed, fresh gates required.

## 1.47.31 — предыдущая версия: Color Dodge / Color Burn clipping bases (2026-11-24)

- Correct raster and isolated folder Color Dodge / Color Burn clipping source stacks before backdrop blending.
- Windows Chromium file://: 12 synthetic RGBA cases, 24 native editable PSD/PSB UI roundtrips, masks, History and .zpe PASS; Linux CI pending.

## 1.47.30 — предыдущая версия: Soft Light clipping bases (2026-11-24)

- Correct Soft Light raster and isolated folder clipping stacks before parent blending; preserve the source matte.
- Chromium file://: 6 synthetic scalar RGBA cases, 12 native editable PSD/PSB UI roundtrips, mask/opacity, History and .zpe.

- Integrated the tiled Difference/Exclusion precision correction; full dedicated Chromium regression PASS on build 6f5ed8c3df7ce0ce.

## 1.47.29 — предыдущая версия: Difference/Exclusion clipping bases (2026-11-24)

- Correct backend-dependent intermediate rounding for Difference/Exclusion clipping stacks with a tiled RGBA blend; keep the original browser oracle tolerance and source alpha.
- Correct Difference/Exclusion raster and isolated folder clipping stacks before parent blending; preserve source matte.
- Chromium file://: 12 new raster/folder x blend x alpha cases, 24 new native editable PSD/PSB UI roundtrips, independent scalar RGBA +/-2, mask/opacity, History and .zpe. Synthetic, not Adobe-authored.

## 1.47.28 — предыдущая версия: Darken/Lighten clipping bases (2026-11-24)

- Correct Darken/Lighten raster and isolated folder source-stack composition before blending with the parent backdrop.
- 12 new Chromium file:// cases, 24 new / 88 total editable native PSD/PSB UI roundtrips, independent min/max RGBA, masks/opacity, History and .zpe. Synthetic, not Adobe-authored.

## 1.47.27 — предыдущая версия: Overlay/Hard Light clipping bases (2026-11-24)

- Correct raster and isolated folder Overlay/Hard Light clipping bases before the parent blend, retaining the source alpha matte.
- Chromium file://: 12 new cases with mixed-color backdrop and alpha 0/128/255; 24 new / 64 total editable native PSD/PSB roundtrips, independent scalar RGBA +/-2, History and .zpe. Synthetic reference, not Adobe-authored.

## 1.47.26 — предыдущая версия: isolated Multiply/Screen folder clipping base (2026-11-24)

- Composite the isolated folder's masked, opacity-adjusted source with consecutive clipped raster/Levels/Invert before blending once against the parent backdrop.
- Add six real Chromium file:// synthetic RGBA cases (Multiply/Screen folder, backdrop alpha 0/128/255, partial folder mask and opacity), native editable PSD/PSB export/import, Group Properties, Undo/Redo and .zpe.
- Stage 17a remains IN PROGRESS; independent Photoshop-authored parity is not claimed.

## 1.47.25 — предыдущая версия: clipping-base Multiply/Screen (2026-11-24)

- Correct compositing: a Multiply/Screen base with contiguous clipped layers is rendered on its own alpha matte, corrected cumulatively, then blended once with the actual backdrop. The source-over path is unchanged.
- Chromium file://: six new nested masked-group cases (Multiply/Screen base x transparent/translucent/opaque background), clipped Screen raster, Levels and Invert; independent premultiplied RGBA oracle, Group Properties, History Undo/Redo and .zpe reopen. 12 new native editable PSD/PSB roundtrips, 28 total; no flatten. Synthetic reference, not Adobe-authored parity.
- Parent Stage 17a remains IN PROGRESS; remote acceptance and licensed Adobe-authored oracle remain separate.

## 1.47.24 — предыдущая версия: editable Posterize/Threshold PSD/PSB (2026-11-24)

- Native export: ZPE-created Posterize and Threshold now emit editable Photoshop `8BIM/post` and `8BIM/thrs` blocks (big-endian unsigned 16-bit parameter, two reserved zero bytes) instead of forcing the composite-preview fallback. Imported adjustment rewrite and style/filter guards are unchanged.
- Cumulative clipped Levels → Invert verified on transparent and opaque blue backdrops, both Multiply and Screen, partial raster and group masks. Added four native Posterize/Threshold PSD/PSB roundtrips in the masked Multiply → Levels chain; independent scalar RGBA oracle, native layer order and parameters, Group Properties, History Undo/Redo and .zpe reopen.
- Local RED 2 → GREEN 2, focused Node 26/26, dedicated Chromium file:// 16 native roundtrip paths PASS. Synthetic fixtures, not Adobe-authored pixel parity; PR-head and exact-main gates remain separate.
- Next: complete PR-head/independent CI, then the next bounded Stage 17a gap: non-source-over clipping-base blend semantics, with a licensed independent Adobe pixel golden still BLOCKED. [Journal](task/002-psd-folder-group-mask.md).

## 1.47.23 — предыдущая версия: PSD/PSB native clipped Invert UI roundtrip (Stage 17a, 2026-11-23)

- UI fix (Paths): intrinsic-height «Контуры» card no longer clips the second Subpath operation select behind History; long Saved Paths list scrolls independently and short viewports use outer sidebar scrolling. Real Chromium file:// RED 253px content in 232px box → GREEN at 1280×768, 960×490, 900×700, 720×500, plus 12 saved paths. Dedicated browser CI gate and existing Pen/Path workflows maintained.

- Fix real loss of editability: freshly created clipped `Invert` previously forced PSD/PSB export into a flattened composite-preview fallback that hid source layers. Export native editable zero-byte Photoshop `nvrt` block directly, retaining nested masked folder, clipped raster and clipped adjustment layers.
- Real headless Chromium `file://` Export modal → downloaded Photoshop binary → File input → Group Properties/Undo-Redo → `.zpe` save/reopen: PSD and PSB × Multiply and Screen; independent per-overlay raster mask partial alpha and group mask 100/50/0%, exact translucent RGBA maintained. New focused Node regression for `nvrt` and native PSD/PSB codec. Existing `test:browser:psd-clipped-raster` CI step now exercises the real native UI roundtrip.
- Remaining: licensed Photoshop-authored independent golden, advanced knockout and richer cumulative Levels→Invert UI export chain; Stage17a remains IN PROGRESS. [Stage journal](task/002-psd-folder-group-mask.md).

## 1.47.22 — предыдущая версия: Stage 17a clipped raster + adjustment chain (2026-11-23)

- Fixed raster clipping stack semantics: a clipped Multiply/Screen overlay now changes the source RGB consumed by following clipped adjustments; the base alpha and translucent lower backdrop stay unchanged instead of inflating opacity or adjusting stale colors.
- Reproduced RED in a missing compositing export, then GREEN exact pixel math for Multiply, partial-opacity Screen, masked zero-alpha, and cumulative raster → Invert. Native PSD/PSB codec checks retain nested group masks, editable clipped raster modes, and adjustment records (synthetic fixtures, not Photoshop-authored).
- Real Chromium file:// 4×2 nested Pass Through/group mask alpha 100/50/0%: Multiply → Invert [170,170,255,192] / [102,102,255,160] / [0,0,255,128], Screen 50% → Invert [0,170,170,192] / [0,102,204,160] / [0,0,255,128]. Group Properties, Undo/Redo, .zpe save/reopen PASS for both. Dedicated browser CI gate.
- **Still open:** independently Photoshop-authored PSD/PSB pixel oracle, complex knockout, native browser PSD/PSB export/import UI proof for this exact combined fixture, clipped overlay with partial raster-mask coverage.

## 1.47.21 — текущая версия: clipped adjustment inside nested masked Pass Through on translucent backdrop (Stage 17a, 2026-11-23)

- Fix: a clipped adjustment no longer processes already-flattened parent backdrop. It adjusts its own raster clipping base, then transfers the premultiplied RGB delta without changing destination alpha; overlapping translucent base/background retain their independent colors. Adjustment opacity, raster/vector masks and blend math retain existing controls.
- Real production Chromium `file://`: nested pass-through folder, clipped Invert over 50%-alpha raster, blue 50%-alpha backdrop, group mask 100/50/0% → exact RGBA [0,170,255,192] / [0,102,255,160] / [0,0,255,128]. Real Group Properties toggle, Undo/Redo, native .zpe Save/reopen PASS. New Node RGBA/negative and PSD/PSB nested editable codec regressions. Existing Photoshop-authored adjustment fixture suites remain active.
- Linux PR verification exposed a real follow-up regression: subsequent clipped adjustment layers did not see the previous adjusted clipping base. Now the local base's cumulative color is updated without changing its alpha; existing Levels → Curves browser stack PASS. Isolated 50%-opacity folder over opaque gray now correctly gives exact gray 64 (not the former twice-attenuated 96). The adjusted regression oracle is explicitly pinned in the test. Dedicated translucent Photoshop nesting smoke is now part of core CI.
- **Boundary:** clipped raster overlays *between* adjustment layers, non-source-over base blend, knockout and licensed Photoshop-authored pixel oracle are NOT accepted. Parent Stage 17a IN PROGRESS. [Journal](task/002-psd-folder-group-mask.md).

## 1.47.20 — предыдущая версия: masked Pass Through folder backdrop-aware composition (Stage 17a, 2026-11-23)

- Raster mask on a Pass Through folder now attenuates the **difference** between the actual parent backdrop and the group-rendered composite (including inner multiply/adjustments), rather than compositing a pre-isolated source-over group. Group opacity is included; tile-sized premultiplied RGBA interpolation avoids full-frame transient ImageData and alpha inflation.
- Real Chromium file:// RED→GREEN exact [0,0,0,255] / [0,0,127,255] / [0,0,255,255] over blue with a red Multiply child. Group Properties disable/enable, History Undo/Redo, native .zpe save and reopen PASS. Existing native PSD/PSB folder masks preserved without flatten.
- **Bounded increment:** synthetic browser oracle, not licensed Photoshop-authored parity. Knockout, complex nested clipping and full Adobe pixel parity remain IN PROGRESS. [Stage17a journal](task/002-psd-folder-group-mask.md).

## 1.47.19 — текущая версия: native Photoshop folder raster group mask (Stage 17a, 2026-11-23)

- Native folder divider (-2) raster mask import/export in PSD/PSB, nested groups, disabled flag, mask bounds/default alpha; mask is preserved separately from editable child layer masks, not flattened.
- Document group.mask with .zpe persistence; isolated Canvas group compositing; Group Properties mask enable/disable, one History/Undo/Redo action, import including embedded PSD.
- RED 3/3 -> GREEN; nested PSD/PSB fixtures 5/5; production Chromium file:// pixel [255,127,127,255] inside and [255,255,255,255] outside plus UI/History/.zpe reopen. Synthetic oracle, **not Photoshop-authored**; masked pass-through background-aware parity still incomplete.
- Stage17a remains IN PROGRESS. [Технический журнал](task/002-psd-folder-group-mask.md).

## 1.47.18 — текущая версия (Stage 17a, PSD/PSB raster clipping, 2026-11-23)

- Canvas compositor: обычный растровый clipping больше не игнорирует alpha нижележащего base. Отдельная masked offscreen поверхность накладывается с исходным blend mode на parent backdrop, не стирая нижние слои; orphan clipping fail-closed.
- Raster Properties: живой переключатель clipping с exact owner/lock/no-op guards, сохранением через History Undo/Redo, .zpe и native PSD/PSB layer clipping bit.
- RED→GREEN node tests; Chromium file:// проверяет exact RGBA isolated multiply .5 с masked base, UI toggle, Undo/Redo, .zpe save/reopen; PSD/PSB codec structural round-trip отдельно. Синтетический oracle **не** заявлен как Photoshop-authored pixel parity.
- Статус: bounded increment реализован, parent CAP-PSD-ISOLATED-GROUP-COMPOSITE-PARITY остаётся IN PROGRESS; native Photoshop group raster mask и независимый Adobe-authored reference требуют отдельного прохода.

## 1.47.17 — предыдущая версия (RAW-стек, #399 MERGED)

### 2026-11-23 — интеграция локального RAW-стека и сохранение документации main
- Цветовая матрица PR #397 и DefaultCrop PR #398 уже приняты в main; этот кандидат переносит 37 локальных коммитов, не дублируя их реализации.
- Сохранены контактный раздел README из main (включая dkoles.com) и строгая загрузка контрольного Wikimedia JPEG из #398. Записи ниже «локально / НЕ main» описывают исторический статус до этого PR; Linux CI и внешняя камера требуют отдельной приёмки.

### Stage 9 / CAP-RAW-DNG-LINEAR-CONTRAST
- RAW Properties: реальная scene-linear luminance S-кривая контраста −1..+1 после camera calibration/exposure/Highlights/Shadows и до sRGB transfer, без подмены CSS и без изменений native DNG. Монотонность, black/midgray/white fixed, RGB ratio preservation; UI re-develop, History Undo/Redo, .zpe save/reopen и переносимые пресеты schema 1 с legacy default 0 и strict rejection неверных полей.
- RED→GREEN 4 новых сценария, **15/15** focused Node PASS; реальный Chromium file:// сырой DNG input / contrast Properties / exact PNG pixels / History Undo/Redo / .zpe reopen PASS. Windows full check **1787 / 1772 PASS / 10 SKIP / 5 FAIL** (только прежние Linux-only cgroup/proc; общий результат FAIL). Полный Windows Chromium `npm run test:browser` v1.47.17 PASS exit 0 с PSD16/PSB32/Worker/IndexedDB и RAW regression. Не опубликовано в GitHub PR/main, PR-head Linux NOT RUN, camera-authored LibRaw oracle BLOCKED. [Журнал](task/002-raw-dng-linear-contrast.md).

## 1.47.16 — предыдущая локальная версия (локальный кандидат 2026-11-23, НЕ main)

### Stage 9 / CAP-RAW-DNG-PRESET-EXPORT-IMPORT
- Реальный RAW Properties экспортирует именную библиотеку проявки как ограниченный JSON (schema 1), импортирует файл через browser File input после подтверждения, объединяет имена без удаления остальных; отмена и неверный файл ничего не меняют. Strict whitelist параметров, версий и полей, лимит 16, контроль дубликатов, конечных чисел, диапазонов и размера до атомарной записи. Ни DNG bytes, ни слой, ни пиксели в JSON не записываются; сам перенос пресетов не создаёт History, применение использует прежний History/Undo/Redo/.zpe.
- RED: отсутствующие exports в dng-presets-transfer.test.mjs; GREEN: 6/6 combined unit PASS. Настоящий Chromium file:// RAW smoke PASS для Blob JSON → удаление → негативный файл → импорт и применение с точными RGBA/History oracle; финальный Windows `npm run check` 1783 / 1768 PASS / 10 SKIP / 5 FAIL (те же Linux-only `/proc`/cgroup), version-consistency PASS; полный Chromium `npm run test:browser` PASS exit 0, включая PSD/PSB и Worker/IndexedDB. Код локальный stacked после #398, НЕ GitHub main/PR. Независимый camera-authored LibRaw oracle BLOCKED.

## 1.47.15 — предыдущая локальная версия (2026-11-23, НЕ main)

### Stage 9 / CAP-RAW-DNG-DEVELOP-PRESETS
- В Properties RAW появились сохраняемые по имени пресеты Exposure, WB R/B, Highlights/Shadows и режима демозаики. Локальная библиотека `localStorage` содержит только числовые настройки, не DNG bytes; JSON versioned schema, конечные значения, clamp [-5,5]/[0.25,4]/[-1,1], режимы строго whitelisted, лимит 16 имен, graceful failure при недоступном storage. Применение делается существующим camera RAW re-develop с одним History commit, Undo/Redo и .zpe native source round-trip.
- Node `tests/dng-presets.test.mjs` **3/3 PASS**, вместе с `tests/dng-tonal-controls.test.mjs` **8/8 PASS**; настоящий Chromium `file://` RAW smoke **PASS** (save/select/apply, точный RGBA oracle, Undo/Redo, .zpe reopen, локальная delete, RAW/PNG/PSD/PSB регрессия). Независимого camera-authored LibRaw pixel oracle нет. Локальный код stacked поверх #398, пока НЕ PR/main; Linux core/independent CI NOT RUN. Windows `npm run check` **FAIL**: 1780 total / 1765 PASS / 10 SKIP / 5 Linux-only `/proc`/cgroup FAIL; version consistency PASS; **полный Windows Chromium `npm run test:browser` PASS exit 0** (PSD16/PSB32 native Worker/IndexedDB).

## 1.47.14 — предыдущая локальная версия (локальный кандидат 2026-11-23, НЕ main)

### Stage 9 / CAP-RAW-DNG-DISPLAY-CLIPPING-LARGE
- Убрано ограничение 8 Мп для экранной диагностики финального RAW RGB: кадры большего размера читаются и маркируются отдельными тайлами с пределом **262144 пикселя / 1 МиБ RGBA** на один readback. Между тайлами управление возвращается Chromium, устаревшая обработка отменяется при новом renderVersion; проверяются типы/размеры и корректность суммарных счётчиков. RAW bytes, renderBuffer, History, .zpe и экспорт не меняются.
- Новые Node RED 3/6 → GREEN **6/6**, все RAW Node **115/115 PASS**, реальный Chromium file:// на **синтетическом 3001×3001 (9 Мп) preview**: пурпурный/голубой маркер, точные пиксели, on/off без History PASS. Это НЕ camera-authored DNG и не независимая LibRaw проверка.

### Stage 2 / CAP-POINTER-CAPTURE-LATE-EVENT
- Исправлена реальная гонка в `src/interaction/pointer-lifecycle-router.js`: поздний `lostpointercapture` старого жеста при уже захваченном том же `pointerId` больше не отменяет новый жест. Новая детерминированная проверка `tests/pointer-lifecycle-router.test.mjs` **RED 9/10 → GREEN 10/10**, совместные pointer+brush+clipping **26/26 PASS**. Внешний Chromium broad smoke остаётся требующим повторной стабилизации: единичный успешный проход и повторные failures на том же раннем сценарии не эквивалентны стабильному PASS.

### P2 / CAP-RAW-DNG-BRUSH-SMOKE-ISOLATION
- Локализована CDP-причина флаки `red object brush preview`: клики по toolbar/Properties меняют геометрию overlay, но smoke использовал старые screen x/y, поэтому рисовал красный buffer в соседней document точке. Координаты теперь рассчитываются **заново по фактическому DOM rect overlay** для каждого mousePressed/moved/released; pixel/History assertions не ослаблены. Добавлен быстрый реальный Chromium `npm run test:browser:brush` (старая геометрия 3/6 FAIL, новая **6/6 с трассировкой + 6/6 чистых PASS**). Full browser до исправления геометрии был флаки; **финальный полный Chromium `npm run test:browser` PASS exit 0** на v1.47.14. `npm run test:browser:raw-dng` PASS, RAW Node 115/115 PASS, targeted pointer/brush/clipping 26/26 PASS, version consistency 1/1 PASS. **Полный Windows `npm run check` FAIL:** 1777 total, 1762 PASS, 10 SKIP, 5 Linux-only `/proc`/cgroup FAIL. Linux PR-head CI локального кода NOT RUN.
- Существующие локальные RAW возможности остаются ещё НЕ в GitHub main/PR: обязательная очередь #397 → #398 → объединённый стек, ревью и exact-head Linux CI; внешний camera pixel oracle BLOCKED. [Журнал](task/002-raw-dng-large-display-clipping.md).

## 1.47.13 — предыдущая локальная версия (2026-11-23, НЕ main)

### Stage 9 / CAP-RAW-DNG-DISPLAY-CLIPPING
- Добавлена настоящая **экранная** индикация клиппинга RAW-превью: переключатель в Properties, пурпурная метка при ≥254 хотя бы в одном канале итогового 8-bit RGB и голубая метка при ≤1 во всех каналах, счётчики пикселей. Прозрачная/полупрозрачная кромка (alpha < 128) не учитывается; ограничение 8 Мп защищает память.
- Подсветка применяется **после** `renderDocument` только к видимому `#editorCanvas`: `renderBuffer`, `layer.dataUrl`, исходный DNG, Undo/Redo, `.zpe`, PNG/PSD/PSB экспорт не меняются. Отсутствие внешнего camera-authored/LibRaw oracle не выдаётся за sensor clipping или восстановление светов.
- Новые 3 unit-теста `tests/dng-clipping-warning.test.mjs` сначала RED (нет модуля), затем GREEN; RAW 112/112 Node PASS, version consistency 1/1 PASS, `npm run build` и `node --check` PASS. Настоящий Chromium `file://`: exposure +5 → подсветка Canvas → History неизменна → сохранённый `.zpe` и PNG export содержат исходный растр → выключение возвращает пиксели — PASS в полном RAW browser smoke. Windows full `npm run check` **FAIL** 1773 tests / 1758 PASS / 10 SKIP / 5 Linux-only `/proc`/cgroup FAIL; широкий `npm run test:browser` **FAIL** на ранее существовавшем `red object brush preview` timeout. PR-head Linux core/real-photo для новой локальной версии NOT RUN.
- Исходная интеграционная очередь #397 → #398 → `35bead7` остаётся открытой; этот срез живёт в локальной ветке `feat/raw-display-clipping-20261123` поверх локального `9becf71`. [Журнал](task/002-raw-dng-display-clipping.md).

## 1.47.12 — предыдущая локальная версия (2026-11-20)

### Stage 9 / CAP-RAW-DNG-STACK-RECONCILIATION — локальный integration merge (без новой версии)
- Уже реализованный и отдельно протестированный RAW stack до v1.47.12 объединён с точным head stacked PR #398 (`05c48eb`) в новом локальном merge-коммите `35bead7` (второй родитель `0e7eba9`). Ветка сохранена отдельно; никакого повторного декодера, GitHub merge или заявлений об интеграции в main. Код/RAW UI/Undo/Redo/.zpe/сборка образуют единое тестируемое дерево.
- Повторно проверено на объединённом дереве: `npm run build` PASS; RAW Node **109/109 PASS**; Chromium `file://` RAW import, пиксели, History, .zpe reopen, PNG/PSD/PSB raster regression PASS. Windows `npm run check` **FAIL**: 1755 PASS/10 SKIP/5 Linux-only `/proc`/cgroup FAIL; широкий `npm run test:browser` **FAIL** на `red object brush preview` timeout — воспроизведён также на неизменённом #398 baseline (причина UNKNOWN). Для нового кода Linux PR-head CI NOT RUN, #397/#398 всё ещё OPEN. [Журнал](task/002-raw-dng-stack-integration.md).

### Stage 9 / CAP-RAW-DNG-CHROMA-DEMOSAIC
- В RAW Properties добавлен третий **опциональный** режим Bayer `edge-aware-rgb`: направленное восстановление G и интерполяция цветоразностных R−G / B−G вместо независимого размытия R/B. Вычисления выполняются по исходным CFA координатам до DefaultCrop/Scale/Orientation, Camera→sRGB и экспозиции, на периферии сохраняется bilinear fallback. Исходный DNG не изменяется.
- Старые bilinear и `edge-aware-green` остаются пиксельно совместимыми; режим сохраняется в native `.zpe`, поддерживает History/Undo/Redo/reset, валидация enum fail-closed. Исправлена логика выбранного значения bilinear в RAW Inspector для третьего режима.
- Новые `tests/dng-edge-aware-chroma.test.mjs`: 2 RED→GREEN, оба TIFF endian, 4 Bayer CFA фазы, точные RGB pixels на границе яркости с постоянным chroma, неизменность source и `.zpe` сохранение. Расширена настоящая Chromium `file://` проверка выбора режима, полного RGBA, Undo/Redo и повторного открытия проекта. Не заявляются camera-authored / LibRaw pixel parity и GPU/производительность. [Журнал](task/002-raw-dng-chroma-demosaic.md).

## 1.47.11 — предыдущая локальная версия (2026-11-20)

### Stage 9 / CAP-RAW-DNG-EDGE-GREEN
- Добавлен настоящий опциональный режим «Направленная интерполяция зелёного» в RAW Properties. Градиент и коррекция по исходным Bayer-отсчётам выбирают горизонтальное/вертикальное направление для зелёного в красных/синих узлах до fractional DefaultCrop, ColorMatrix, Exposure и sRGB; на границах сенсора — прежний bilinear fallback. Это не полная современная демозаика и не Adobe/LibRaw parity.
- Legacy bilinear остался по умолчанию; выбранный режим меняет real pixel preview, проходит Undo/Redo, сброс и `.zpe` save/reopen, исходные DNG bytes не изменяются. Неподдерживаемый режим отклоняется; старые `.zpe` остаются работоспособными.
- Новая RED→GREEN регрессия `tests/dng-edge-aware-green.test.mjs`, настоящий Chromium `file://` FileInput/pixel oracle/History/.zpe через `tools/browser-raw-demosaic-check.mjs` и старый RAW browser suite PASS. Linux CI и camera-authored/independent oracle для этого локального кода NOT RUN; #397/#398 ещё не интегрированы. [Журнал](task/002-raw-dng-edge-green.md).

## 1.47.10 — предыдущая локальная версия (2026-11-20)

### Stage 9 / CAP-RAW-DNG-BASELINE-EXPOSURE-OFFSET
- Реально поддержан встроенный DNG профильный `BaselineExposureOffset` (TIFF 51109, signed SRATIONAL[1], II/MM): в линейной проявке применяется сумма `BaselineExposure + BaselineExposureOffset + user Exposure` до Highlights/Shadows и sRGB.
- Прямой импорт через FileInput и RAW Properties показывают отдельно авторское camera EV и профильную поправку; без изменения исходного DNG, с RAW History/Undo/Redo, исходными байтами, корректным `.zpe` reopen/legacy fallback.
- Неверные type/count, zero denominator, pointer, EV за ±16 и конфликтующие дубликаты IFD0/CFA отклоняются явно. Функция ограничена встроенными метаданными DNG: выбор стороннего .dcp/ExtraCameraProfiles и camera-authored LibRaw pixel parity не заявляются.
- Локальная реализация поверх v1.47.9; зависимые #397/#398 ещё OPEN, удалённая публикация/merge не выполнены. Подробная проверка и границы: [журнал](task/002-raw-dng-baseline-exposure-offset.md).

## 1.47.9 — предыдущая локальная версия (локальный кандидат, 2026-11-20)

### Stage 9 / CAP-RAW-DNG-ASSHOT-WHITE-XY
- Импорт DNG с TIFF 50729 AsShotWhiteXY `RATIONAL[2]` вместо AsShotNeutral: CIE xy → XYZ(Y=1) → согласованная `AnalogBalance * CameraCalibration * ColorMatrix` camera-neutral, затем ForwardMatrix/Bradford в linear sRGB. Dual-illuminant interpolation по цветовой температуре остаётся приближением; нет claims о camera-authored colour parity.
- Отклоняются неверные тип/count/zero denominator/xy вне цветового треугольника/недопустимые pointers, одновременное AsShotNeutral+AsShotWhiteXY и отсутствие ColorMatrix при xy. II/MM поддержаны; оригинал DNG не изменяется.
- RAW Properties показывает источник WB, `.zpe` v1/v2 хранит проверенный `whiteBalanceSource` и исходные байты, старые проекты принимают legacy fallback. Реальный Chrome `file://`: FileInput, RGBA pixel oracle, History Undo/Redo, exposure и `.zpe` сохранение/reopen; regression SOF3/packed/ForwardMatrix/PNG/PSD/PSB.
- Локальная ветка `feat/raw-dng-asshot-white-xy-20261120`; Windows full `npm run check` 1761 tests / 1746 PASS / 10 SKIP / 5 Linux-only cgroup FAIL (overall FAIL); GitHub PR/CI для этой версии NOT RUN. Данные — synthetic TIFF, licensed camera DNG + внешний LibRaw oracle BLOCKED.

## 1.47.8 — предыдущая локальная версия (2026-11-20)

### Stage 9 / CAP-RAW-DNG-BASELINE-EXPOSURE
- Поддержан реальный DNG TIFF BaselineExposure (50730, signed SRATIONAL[1], II/MM) из IFD0/CFA, с проверкой конфликтов, корректной компенсацией в linear RGB до tonal/sRGB. Ручная RAW экспозиция остаётся относительной к camera baseline, Reset не удаляет поправку камеры.
- RAW Properties показывает camera EV; `.zpe` содержит whitelisted baseline provenance и исходные DNG bytes без изменений, старые проекты получают 0 EV. Тег с неверными типами/count/denominator/range отклоняется без неявного fallback.
- Тесты: [tests/dng-baseline-exposure.test.mjs](tests/dng-baseline-exposure.test.mjs), импорт, реальный Chromium `file://` RAW input/пиксели/History/.zpe. Функция локальная, не опубликована; ни camera-authored/LibRaw oracle, ни удалённый PR-head Linux CI для неё пока не подтверждены.

## 1.47.7 — предыдущая локальная версия (2026-11-20)

### Stage 9 / CAP-RAW-DNG-TONAL-CONTROLS-PORT
- Портированы Highlights/Shadows из ранее готовой локальной ветки в актуальную RAW цепочку: scene-linear яркостные кривые после ForwardMatrix/ColorMatrix и EV, до sRGB. RAW Properties, reset, History Undo/Redo и неизменные DNG-байты с .zpe provenance.
- До правки тест RED (нет экспорта), после 50/50 focused Node PASS и реальный Chromium file:// pixel oracle/History/Undo/Redo/.zpe reopen PASS, включая предыдущие packed/SOF3/BlackLevel/ForwardMatrix regressions и PNG/PSD/PSB rendered raster.
- Windows full check FAIL (5 Linux-only /proc/cgroup), удалённый Linux CI/PR/merge для v1.47.7 NOT RUN. Camera-authored LibRaw and Adobe parity не подтверждены. [Журнал](task/002-raw-dng-tonal-controls-port.md).

## 1.47.6 — предыдущая локальная версия (2026-11-20)

> Stage 9 / CAP-RAW-DNG-FORWARD-MATRIX-PORT: перенесена существующая локальная реализация 8bfcd0e поверх Packed Bayer/BlackLevelDelta/SOF3; **не опубликовано в GitHub**.

- Реальные DNG ForwardMatrix1/2 (SRATIONAL 3×3) теперь используются для camera RGB → XYZ D50 → linear sRGB; поддержаны AnalogBalance, CameraCalibration1/2 и UTF-8 CameraCalibrationSignature/ProfileCalibrationSignature (совпадение signatures). Для DNG без ForwardMatrix сохраняется старый ColorMatrix путь и явно некалиброванный fallback.
- Сохранена sensor-space цепочка LinearizationTable → BlackLevelRepeatDim + signed BlackLevelDelta → demosaic/DefaultCrop/Scale → WB/экспозиция → цвет; поддерживаются packed TIFF 10/12/14-bit и JPEG lossless SOF3 mixed SOS, Orientation 1–8. Неверные/вырожденные профили и TIFF metadata отклоняются до импорта.
- RAW Properties различает ForwardMatrix; оригинальные байты DNG и маркер colorPipeline `forward-d50-v1` хранятся в `.zpe`, History Undo/Redo повторно проявляет исходный RAW. PNG/PSD/PSB сохраняют только проявленные raster pixels.
- 55/55 адресных Node PASS, build PASS, реальный Chromium file:// FileInput/ForwardMatrix pixels/History/.zpe PASS. Полный Windows `npm run check` FAIL (1733 PASS / 10 SKIP / 5 Linux-only cgroup FAIL), remote CI NOT RUN; [журнал](task/002-raw-dng-forward-matrix-port.md). Нет independent camera-authored/LibRaw pixel oracle; Dual-illuminant CCT остаётся приближением.

## 1.47.5 — предыдущая версия (локальный кандидат, 2026-11-20)

> CAP-RAW-DNG-PACKED-BAYER-PORT: перенос ранее реализованного packed Bayer в новейшую локальную RAW-цепочку. Код НЕ опубликован в GitHub; PR #397/#398 открыты.

- Распаковка несжатых DNG TIFF Bayer 10/12/14-bit с FillOrder=1, II/MM TIFF, byte-aligned scanlines, отдельными strips и полными padded tiles; исходные RAW bytes остаются неизменными.
- В новых DNG одновременно работают LinearizationTable, сенсорные BlackLevelRepeatDim и signed BlackLevelDeltaH/V, ColorMatrix, DefaultCrop/DefaultScale, Orientation, WB и Exposure. В инспекторе указывается родная разрядность, .zpe хранит bits и compression, History Undo/Redo повторно проявляет исходный Bayer.
- Проверка формата fail-closed: неизвестный FillOrder/type/count, нестандартная глубина, усечённые и избыточные uncompressed блоки. JPEG SOF3 и существующие DNG потоки сохраняются.
- Synthetic 16-bit oracle / Chrome file:// acceptance не заменяют licensed camera-authored DNG / независимый LibRaw reference. Linux CI для этого локального кода NOT RUN.

## 1.47.4 — предыдущая локальная версия (локальный кандидат, 2026-11-20)

> Stage 9 / CAP-RAW-DNG-BLACKLEVEL-DELTA: локальная реализация на базе v1.47.3. CI и merge нового кода на GitHub не выполнялись.

- Реальная обработка BlackLevelDeltaH/V `SRATIONAL`: знаковые смещения по столбцам и строкам ActiveArea, до demosaic и после LinearizationTable, с BlackLevelRepeatDim и WhiteLevel normalization; sensor-space фаза не меняется от DefaultCrop, DefaultScale и Orientation.
- TIFF fail-closed: неверный тип/count, unsafe IFD offset, нулевой знаменатель, effective black вне [0,white); исходный DNG не меняется. `.zpe` сохраняет флаги provenance, Properties отображает H/V, Exposure/History/Undo/Redo перепроявляют исходный RAW.
- Camera-authored DNG и независимый LibRaw/RawTherapee pixel oracle всё ещё отсутствуют. GitHub #397 и #398 остаются открытыми, локальная RAW chain не опубликована.

## 1.47.3 — предыдущая локальная версия (2026-11-20)

> Stage 9 / CAP-RAW-DNG-BLACKLEVEL-REPEAT: код **только локально** в ветке `feat/raw-dng-blacklevel-repeat-20261120`, поверх непубликованной RAW цепочки. GitHub PR-head Linux CI / merge / exact-main для этого кода НЕ выполнялись.

- **Реальное изменение:** DNG BlackLevelRepeatDim (SHORT[2]) и BlackLevel (SHORT/LONG/RATIONAL) с повторяющейся сеткой до 8×8 вычитаются в исходных sensor x/y перед Bayer demosaic, применением ActiveArea/DefaultCrop/DefaultScale/Orientation и sRGB transfer. Сохраняются scalar и 2×2 старые файлы, 8/16-bit LinearizationTable output-domain, ColorMatrix / exposure.
- **Данные/UI:** исходный DNG неизменен; `blackRepeatDim` сохраняется в .zpe snapshot/reopen, RAW Properties показывает сенсорную сетку; повторная проявка, History/Undo/Redo работают. PSD/PSB/PNG остаются экспортом проявленных растровых пикселей, не editable RAW.
- **Безопасность:** fail-closed неправильные TIFF type/count, вне диапазона сетка, несовпадение count, zero denominator, уровни ≥ WhiteLevel и неподдерживаемые BlackLevelDeltaH/V; зависимых от координат поправок Delta пока нет.
- **Проверка:** 5 новых Node RED→GREEN, focused DNG suite 42/42 PASS, реальный Chrome `file://` RAW FileInput→RGBA→Properties→.zpe save/reopen→exposure/History/Undo/Redo PASS, прежний JPEG SOF3, PNG/PSD/PSB raster regression PASS. Full Windows npm run check: Linux-only /proc/cgroup failures (общий статус FAIL; см. [журнал](task/002-raw-dng-blacklevel-repeat.md)).
- **Не заявлено:** camera-authored DNG / LibRaw/RawTherapee независимый pixel oracle, произвольные JPEG slices, ICC/HDR, Linux PR-head CI. [Очередь](task/NEXT.md).

## 1.47.2 — предыдущая локальная версия (2026-11-20)

> Stage 9 / CAP-RAW-DNG-JPEG-MIXED-SCANS: код только в локальной ветке, НЕ в main/PR. GitHub Linux PR-head/independent real-photo CI NOT RUN; #397/#398 остаются OPEN.

- **Реализация:** lossless JPEG SOF3 с непересекающимися SOS-группами по одному или двум из четырёх CFA компонентов, включая 1+2+1. Каждый scan декодируется в frame component ID с собственными Huffman DC selectors, predictor, Pt и restart interval DRI/RSTn, без потери Bayer порядка. Full interleaved остаётся отдельным допустимым режимом; неизвестные/повторные/неполные SOS, неверные RST и лишние данные отклоняются.
- **Интеграция:** TIFF II/MM strips/padded tiles, исходный compressed DNG в .zpe, RAW Exposure и History Undo/Redo, real Chromium `file://` FileInput/пиксели/.zpe reopen. PNG/PSD/PSB экспорт по-прежнему использует проявленный растровый RGB, без фальшивого PSD RAW layer.
- **Доказательства:** новые Node 3/4 RED (production не принимал 1+2+1) → 4/4 GREEN, 16/16 смешанных и соседних SOF3 тестов PASS; npm run build и настоящий Chrome file:// RAW E2E PASS. Общий Windows npm run check: 5 неприменимых Linux /proc/cgroup падений; ограничения и точные результаты — [журнал](task/002-raw-dng-jpeg-mixed-scans.md).
- **Не заявлено:** external camera-authored DNG/LibRaw pixel parity, JPEG slices/subsampling, CI/merge.

## 1.47.1 — предыдущая локальная версия (2026-11-20)

> Stage 9 / CAP-RAW-DNG-JPEG-PARTIAL-SCANS: **только локальная ветка**, НЕ в main, GitHub PR/CI новой версии NOT RUN. Зависимости #397 и #398 остаются OPEN. Нет внешнего camera-authored DNG/LibRaw эталона.

- **Реализация:** JPEG lossless SOF3 DNG Compression=7 декодирует две независимые SOS-группы по 2 из 4 CFA-компонентов, учитывая произвольный порядок component IDs и отдельные Huffman selectors, predictor 1–7, point transform и DRI/RSTn, без смешивания Bayer samples.
- **Границы:** двойные либо одиночные SOS-группы принимаются только как однородное разбиение всех frame-компонентов; неизвестные, повторённые, пропущенные, повреждённые и смешанные группы отклоняются. Неподдерживаемые 1+2+1, JPEG slices, subsampling и внешний camera accuracy не заявлены.
- **Проверка:** новые RED→GREEN Node negative/positive/II-MM TIFF strip+tile/precision tests; реальный Chromium `file://` FileInput 2+2 JPEG CFA, PNG-layer RGBA vs Node decode, неизменный compressed RAW в `.zpe`, reopen, exposure/History Undo/Redo и прежний PNG/PSD/PSB rendered-raster regression PASS. Точный итог Windows check/CI см. [журнал](task/002-raw-dng-jpeg-partial-scans.md).

## 1.47.0 — предыдущая локальная версия (2026-11-20)

**Причина и результат:** Эта запись относится к локальному формальному этапу RAW/DNG, а не к опубликованной и полностью принятой поддержке камерных файлов; статусы проверок указаны в оригинальной записи.

> Stage 9 / CAP-RAW-DNG-JPEG-MULTISCAN. Новый форматный срез **только локальный**, цепочка #397/#398 по-прежнему OPEN; проверки Linux CI exact PR-head и merged-main этой версии NOT RUN. Полная camera-authored DNG/LibRaw pixel parity BLOCKED.

- **Добавлено:** декодирование нескольких неинтерливинговых SOS-сканов JPEG lossless SOF3 (1 скан на 1 компонент из 2/4), независимо от порядка component IDs; отдельное восстановление predictor/Huffman для каждого компонента без повреждения CFA sensor pixels. Сохранены restart interval DRI/RSTn, point transform, TIFF strips/tiles и исходные DNG bytes.
- **Безопасность:** fail-closed для пропущенных, повторных, неизвестных, смешанных SOS и повреждённых Huffman selectors/EOI; поддержка намеренно ограничена полным interleaved scan либо полным набором одиночных component scans (без произвольных частичных групп/срезов).
- **Проверка:** RED→GREEN новые Node regression tests, точные sample-пиксели против несжатых Bayer fixtures; Chromium `file://` multi-SOS tiled DNG импорт, RGBA oracle, .zpe save/reopen, exposure/History/Undo/Redo и ранее принятый PNG/PSD/PSB rendered-raster путь PASS. Windows полный `npm run check` отдельно: Linux-only cgroup/proc-тесты остаются ожидаемым ограничением, GitHub CI для нового кода пока NOT RUN.
- **Следующий срез:** составные частично interleaved SOS (например, 2+2), после независимой валидации JPEG-порядка MCU; sliced camera DNG и LibRaw oracle — отдельно.

## 1.46.26 — предыдущая локальная версия (2026-11-19)

> Stage 9 / CAP-RAW-DNG-JPEG-RESTART-TILED. Код **не в main**; Linux PR-head/independent/exact-main CI новой версии NOT RUN. Full Windows check НЕ PASS.

- Реализован JPEG lossless SOF3 restart: DRI interval, строгие маркеры RST0–RST7, битовое выравнивание/проверка padding, сброс предиктора первого MCU каждого интервала; повреждённые/некорректные DRI/RST отклоняются.
- Добавлена безопасная TIFF tiled CFA раскладка Compression=7 (tags 322–325), полное декодирование tile и корректное сшивание неполных краёв с исходной Bayer фазой; strip/uncompressed путь сохранён. Новые RED→GREEN unit, вместе 54/54 focused RAW PASS.
- Реальный Chromium `file://` импорт tiled 4-компонентного SOF3 с restart, pixel oracle vs Node, `.zpe` native bytes/reopen, exposure/History Undo/Redo и прежний PNG/PSD/PSB rendered raster regression PASS. Windows full `npm run check`: **1700 PASS/10 SKIP/5 Linux-only /proc/cgroup FAIL**; общий check FAIL. Камерный RAW/LibRaw independent oracle BLOCKED, TIFF/JPEG slices/multi-scan не заявлены. [Журнал](task/002-raw-dng-jpeg-restart-tiled.md).

## 1.46.25 — предыдущая локальная версия

> Stage 9, bounded CAP-RAW-DNG-JPEG-MULTICOMPONENT — исходный compressed DNG не изменяется; Linux PR-head/exact-main для этого среза NOT RUN.

- Реализован декодер DNG SOF3 TIFF Compression=7 с 2/4 чередующимися по строке компонентами CFA, отдельными Huffman DC tables и состоянием предикторов; строгая валидация SOF3/SOS/неподдерживаемых JPEG layouts вместо неверной картинки. Сохранены прежние 1-компонентные SOF3 и uncompressed DNG.
- Реальный Chromium `file://` FileInput 4-channel SOF3 → полноцветный RGBA пиксельный oracle, сохранение/открытие `.zpe` с байтово неизменным RAW, exposure/History/Undo/Redo и предыдущие PNG/PSD/PSB raster export regression PASS. RED 3 новых теста → GREEN, focused RAW 46/46 Node PASS. Реальный camera-authored reference DNG/LibRaw пока BLOCKED, restart/slices/tiles NOT SUPPORTED. [Журнал](task/002-raw-dng-jpeg-multicomponent.md).

## 1.46.24 — предыдущая локальная версия

> Stage 9, локальный кандидат **НЕ в main**; Linux PR-head/exact-main CI этого среза НЕ запускались.

### 2026-11-19 — CAP-RAW-DNG-LOSSLESS-JPEG-SOF3

- Добавлен реальный bounded SOF3 Huffman decoder и импорт одноканальных Compression=7 DNG CFA strips 8/10/12/14/16-bit; II/MM, предикторы 1–7 и point transform. Неподдержанные restart, sliced и multi-component JPEG отвергаются явно.
- Декомпрессия выполняется **до** LinearizationTable/BlackLevel, Bayer CFA, DefaultCrop/Scale и ColorMatrix; исходный DNG сохраняется, `.zpe` пишет `compression: 7`, UI Properties сообщает режим, WB/exposure и History Undo/Redo сохранены. PSD/PSB/PNG экспорты — только проявленные raster-пиксели.
- Исправлена обязательная синхронизация нового модуля с собственным browser-bundler для `file://`: диагностированный RED `decodeDngLosslessJpeg is not defined` → GREEN. Focused RAW Node **43/43 PASS**, реальный Chrome `file://` FileInput/pixel oracle/.zpe reopen/exposure/Undo/Redo/PNG/PSD/PSB regression PASS; Windows full `npm run check`: **1689 PASS / 10 SKIP / 5 FAIL** (5 Linux-only `/proc`/cgroup tests). Synthetic fixtures не подтверждают camera-authored/LibRaw parity; новый PR-head CI NOT RUN, #397/#398 OPEN. [Журнал](task/002-raw-dng-lossless-jpeg.md).

## 1.46.23 — предыдущая версия

> Локальная версия-кандидат, НЕ в main; GitHub PR-head CI NOT RUN.

### 2026-11-19 — CAP-RAW-DNG-LINEARIZATION (реальная проявка DNG SHORT LUT)

- Добавлен разбор DNG LinearizationTable (50712, SHORT[2..256] для 8-bit, [2..65536] для 16-bit), включая inline SHORT[2], II/MM, короткие LUT с clamp индекса. Невалидные типы, count/границы TIFF отвергаются, вместо молчаливой неверной картинки.
- Значения Bayer по исходным кодам проходят LUT до BlackLevel/WhiteLevel, демозаики, fractional DefaultCrop/DefaultScale и ColorMatrix/sRGB. Исходные DNG bytes, .zpe provenance и редактируемая RAW-проявка сохранены; Properties сообщает об активной таблице.
- RED 3/3 → GREEN 36/36 RAW Node focused, включая 65 536-элементную 16-bit таблицу, ненулевой BlackLevel и дополнительную RED→GREEN регрессию: 8-bit CFA → 16-bit LUT WhiteLevel=40000/BlackLevel=2000 (II/MM); без LUT 8-битное ограничение сохраняется. Chrome file:// native input → actual layer pixels/Inspector/.zpe save/reopen/LUT Undo+Redo PNG pixel oracle PASS. Windows full check: 1681 PASS / 10 SKIP / 5 Linux-only cgroup/proc FAIL (общий Windows check не PASS). Synthetic TIFF не camera-authored pixel oracle. PR-head Linux CI NOT RUN; #397/#398 всё ещё OPEN.
- Compression=7, packed RAW, ForwardMatrix, ICC и camera-authored LibRaw/RawTherapee accuracy не приняты.

## 1.46.22 — предыдущая версия

> CAP-RAW-DNG-DEFAULT-SCALE: локальный кандидат, не в main; PR-head CI NOT RUN.

- DNG DefaultScale RATIONAL[2] теперь реально задаёт выходные размеры пиксельного кадра после DefaultCrop, до Orientation. Билинейная выборка исходного Bayer в линейном camera RGB, затем ColorMatrix/экспозиция и sRGB OETF; non-square pixel aspect не игнорируется.
- Ограничены входные коэффициенты масштабирования (1/8…8), размеры осей/количество выходных пикселей, неверный TIFF тип/арность, нулевой знаменатель; ошибочные DNG отвергаются без неверного preview.
- Properties показывает масштаб, `.zpe` хранит исходные RAW bytes + нормализованный scale provenance (старые документы получают 1×1), re-develop WB/exposure и History Undo/Redo не теряются. PSD/PSB содержат только проявленную raster-картинку.
- Три новых RED→GREEN набора RAW unit, endianness II/MM, horizontal upscale, vertical downsample, Orientation 6, линейный channel oracle и ошибки; **29/29 focused Node PASS**, `npm run build` PASS, реальный Chrome `file://` импорт→RGBA→UI→.zpe→Undo/Redo→PNG/PSD/PSB PASS. Windows full `npm run check`: 1675 PASS / 10 SKIP / 5 Linux-only `/proc`/cgroup FAIL; generated bundle/version markers PASS; Linux PR-head CI и external camera-authored LibRaw golden **NOT RUN**.
- Ветка `feat/raw-next-20261116` основана на опубликованном SHA #398 `05c48eb`, а тот — на #397 `bf6dd662`; до слияния двух предшественников нельзя выдавать новый код за main. [Журнал](task/002-raw-dng-default-scale.md).

## 1.46.21 — предыдущая версия

> Кандидат локальной ветки, пока не принят в `main`.

### 2026-11-16 — CAP-RAW-DNG-DEFAULT-CROP (ограниченный реальный RAW-срез)

- Декодер TIFF/DNG теперь использует DefaultCropOrigin [H,V] относительно ActiveArea и DefaultCropSize (SHORT/LONG/RATIONAL), сохраняя правильную абсолютную CFA-фазу сенсора, затем применяет Orientation 1–8.
- Дробный origin/size ресэмплируется в линейном пространстве камеры до ColorMatrix/sRGB transfer; выходная пиксельная сетка округляется один раз по каждой оси. Целочисленные crops используют быстрый путь без интерполяции. Sensor native bytes остаются неизменными.
- Отвергаются недопустимые теги, нулевые знаменатели, выход за ActiveArea и неподдерживаемый неединичный DefaultScale — без молчаливого изменения геометрии. Properties показывает исходные размеры сенсора и размеры проявленного кадра.
- Дополнительно закрыт fail-open для неизвестного TIFF-типа или oversized count у DefaultScale/DefaultCropOrigin/DefaultCropSize: шесть негативных случаев RED→GREEN без молчаливого fallback.
- LOCAL: Windows full `npm run check` — **1672 PASS / 10 SKIP / 5 FAIL** (пять Linux-only cgroup/proc тестов); 26/26 focused Node PASS; настоящий Chromium file:// импорт/пиксели fractional crop+ColorMatrix+Orientation, UI, Undo/Redo, .zpe save/reopen, существующий экспорт PNG/PSD/PSB PASS. Linux CI нового кода пока NOT RUN; независимый camera-authored DNG/LibRaw oracle отсутствует.
- Ограничения: DNG без JPEG/packed compression, полный DefaultScale/BestQualityScale, ICC/ForwardMatrix и профессиональная camera color parity остаются будущими задачами.

## 1.46.20 — предыдущая версия

### 2026-11-16 — CAP-RAW-DNG-CAMERA-COLOR (bounded matrix pipeline)

- Реальное преобразование 3-channel Bayer в линейный sRGB через DNG ColorMatrix1/2 (SRATIONAL[9]), инверсию XYZ D50 ↔ camera, Bradford white adaptation, D50 → D65 и sRGB encoding; двухисточниковый интерполированный вариант приближённый. Применение к pixels ДО гаммы, экспозиция/WB в исходном pipeline.
- TIFF II/MM и IFD validation: отбрасываем вырожденные, повреждённые, нечисловые и неверно типизированные ColorMatrix, отсутствующие CalibrationIlluminant/AsShotNeutral, unsupported AnalogBalance/ForwardMatrix/CameraCalibration. Для старых DNG без матрицы остаётся маркированный некалиброванный preview (не заявляется camera-accurate).
- Свойства слоя явно показывают режим цвета; `.zpe` сохраняет исходные DNG-байты, параметры проявки и whitelisted colorPipeline provenance, Undo/Redo сохраняет pixels и source; PSD/PSB содержит проявленный raster, не native RAW.
- Локальная проверка: 18/18 focused Node PASS, Chrome Chromium `file://` с фактическим ColorMatrix pixel oracle, exposure/WB, Undo/Redo, .zpe reopen и PNG/PSD/PSB self-round-trip PASS. Linux PR-head и exact-main CI — отдельно, до публикации НЕ ПРОВЕРЕНЫ для этого кода.
- Ограничения: только uncompressed Bayer 8/16-bit CFA; нет camera-authored reference и независимого LibRaw/RawTherapee pixel oracle, нет ICC/ForwardMatrix/DefaultCrop, DNG compression и полного camera-grade цветоуправления.

## 1.46.19 — предыдущая версия

### 2026-11-16 — CAP-RAW-DNG-ACTIVE-ORIENTATION

- Пиксельная обработка `ActiveArea` и TIFF `Orientation` 1–8 в ограниченном Bayer DNG: CFA demosaic по абсолютным сенсорным координатам, затем crop/rotate/mirror, корректные выходные размеры.
- Неизменные DNG-байты и сенсорные размеры остаются в `.zpe`; ориентированная растровая проявка отдельно поддерживает WB/exposure, History Undo/Redo и повторное редактирование без слома размерностей.
- Node 11/11 PASS; реальный Chromium `file://` FileInput → oriented Bayer preview pixel oracle → .zpe/source preservation → exposure re-develop PASS, существующий PNG/PSD/PSB workflow PASS. GitHub Linux CI для новой ветки проверяется отдельно; синтетический fixture не подтверждает camera color fidelity.
- Ограничение: пока без внешнего camera-authored reference, ColorMatrix/ICC/DefaultCrop, compressed DNG и полного RAW pipe.

## 1.46.18 — предыдущая версия

### 2026-11-16 — Stage 9 / CAP-RAW-DNG-FOUNDATION

- Первый настоящий локальный browser `file://` импорт ограниченного TIFF/DNG Bayer RAW: 8/16-bit несжатые strips, II/MM, 2×2 RGGB/BGGR/GRBG/GBRG, DNGVersion/AsShotNeutral/BlackLevel/WhiteLevel; явный отказ для сжатия, packed и неподдерживаемых CFA.
- Неразрушающая проявка экспозиции (±5 EV) и коэффициентов R/B WB, исходные DNG-байты сохраняются отдельно от отображаемого PNG-превью в raster layer и `.zpe`; изменение через свойства с Undo/Redo и защитой от чужой вкладки.
- Node decoder/import/persistence regressions и реальный Windows Chromium `file://`: import → RGBA → WB/exposure → History Undo/Redo → `.zpe` save/reopen → экспорт PNG/PSD/PSB (самопроверка) PASS. Это не подтверждение цветовой точности камеры/Adobe compatibility.
- Текущее ограничение: Bayer bilinear, приблизительный sRGB preview без ColorMatrix/ICC; нет lossless-JPEG-compressed DNG, alternate active area, camera-calibrated colors, highlights/shadows. Для профессиональной цветовой точности нужен внешний RAW corpus и опорный decoder.
- PR/head Linux CI и exact-main — проверить отдельно после публикации; отсутствие независимых camera-authored DNG не объявлять завершённым полным Stage 9.

## 1.46.17 — предыдущая версия

### 2026-11-16 — CAP-BEZ-PATH-NODE-EDIT: Pen insert/delete для Shape Path и Saved Paths

- **Ctrl+click** по существующему сегменту Shape Path или Saved Path создаёт редактируемый узел; **Ctrl+Alt+click** по anchor удаляет. Applied Vector Mask остаётся отдельным ранее принятым контрактом.
- Hit-test работает в document coordinates с преобразованием Shape и точно разбивает cubic по De Casteljau, включая замкнутую последнюю дугу; линейные сегменты остаются линейными. Для открытого path нет closing segment; минимум 2 (open) / 3 (closed); максимум 1000 узлов.
- Stale document, selected layer, group lock, shape path arrays, saved path ID/object, subpath/points/node identity и original segment endpoints блокируют запись без History. Каждый реальный edit — один Undo/Redo commit.
- Node 42/42 focused PASS, реальный Chrome `file://` Pen Shape/Saved Path Ctrl-pointer, RGBA, History/Undo/Redo, .zpe save/reopen, native PSD/PSB 5-node Saved Path self-round-trip **PASS**; полный Chrome `npm run test:browser` PASS. Windows `npm run check` 1646 PASS / 10 SKIP / 5 FAIL (Linux-only `/proc/cgroup`), не считать Windows full PASS.
- Версия 1.46.17; [PR #392 OPEN](https://github.com/zeter1/ZeTer-Photo-Editor/pull/392), Linux PR-head core/real-photo и review/merge/exact-main CI отдельно; внешний Photoshop-authored GUI/corpus NOT VERIFIED.

## 1.46.16 — 2026-11-15

### 2026-11-15 — CAP-BEZ-MASK-NODE-INSERT-DELETE: прямое добавление и удаление узлов векторной маски

- **Ctrl+click** по видимому сегменту применённой Vector Mask в режиме Pen вставляет узел; **Ctrl+Alt+click** по anchor удаляет, не разрушая замкнутый трёхузловой контур. Статусная подсказка отображает сочетания.
- Вставка разбивает настоящий cubic Bézier методом De Casteljau без изменения математической формы, включая замыкающий сегмент. Удаление сохраняет кубические ручки соседних точек и native editable shape; точную форму двух кубиков после удаления одной точкой гарантировать невозможно.
- Запись атомарно запрещена при изменении документа, выбранного слоя, исходного mask/subpath/points, замене концов сегмента, inherited group lock; History создаётся только при действительной правке.
- **49/49 focused Node PASS**, реальный Chrome file:// на nested Levels+Curves: Ctrl-insert/delete, Undo/Redo, .zpe reopen, PSD+PSB UI export/import editable mask/adjustment PASS. Строгое побитовое равенство RGBA после математически точного split — НЕ PASS: Chrome антиалиасинг изменил 3 канальных значения (max 8/255) на границе контура. External Adobe-authored Photoshop GUI NOT VERIFIED.
- PR-head/exact-main CI этой версии необходимо проверять отдельно, Windows Linux-only /proc/cgroup не объявлять PASS.

## 1.46.15 — 2026-11-15

### 2026-11-15 — CAP-BEZ-MASK-ADJUSTMENT-DIRECT-EDIT: защищённое Pen-редактирование маски внутри корректирующей группы

- Исправлено: временный drag anchor/handle применённой Vector Mask не оставляет вне History изменённые координаты при блокировке родительской группы, смене документа, выбранного слоя или группы. Откат допускается только для того же слоя, маски, подпути и узла, если геометрия по-прежнему совпадает с собственным предпросмотром — чужие правки и заменённые объекты не перезаписываются.
- Добавлено: реальный Chrome `file://` тест вложенной группы с Levels + Curves, clipping, двумя независимыми Vector Masks. Через Layer → Pen перетаскиваются anchor Levels и handle Curves; проверяется RGB/RGBA композит нижних слоёв, History Undo/Redo, `.zpe` save/reopen и нативный PSD/PSB экспорт/импорт со сохранением редактируемых корректировок и масок.
- Node RED→GREEN: собственный preview оставался после inherited group lock / stale document; новые регрессии проверяют также смену целевого слоя/группы и concurrent node write. Chrome и Node проходят локально; сведения о Linux PR-head и exact-main публикуются после проверки реальных Actions.
- Ограничение: ZeTer self-round-trip не доказывает работу в Adobe Photoshop, внешнего Adobe-authored Saved Path/Vector Mask corpus пока нет.

## 1.46.14 — 2026-11-15

### 2026-11-15 — CAP-BEZ-PATH-DRAG-VECTOR-MASK / OP-MASK: редактирование применённой маски

- В меню «Слой» и контекстном меню слоя появилась операция смены Add/Subtract/Intersect/Exclude у выбранного подпути уже применённой Vector Mask, без пересоздания маски и без изменения независимого Saved Path. Данные остаются в редактируемых узлах/ручках; изменение альфы сразу видно на холсте, History фиксирует только настоящую правку.
- Модальное действие проверяет текущий документ, выбранный слой, исходный объект маски и подпути, group lock и invalid/no-op; запоздалый submit не меняет чужой документ.
- Расширен реальный Chrome `file://` Pen/Mask тест: прямое перетаскивание anchor уже применённой маски → RGBA edge pixel → Undo/Redo → `.zpe`; смена операции через меню слоя → RGBA center pixel → Undo/Redo → `.zpe` и нативные PSD/PSB geometry/operation. Unit-тесты RED→GREEN.
- Adobe-authored PSD/PSB и Photoshop GUI **не** проверялись; внешний round-trip не заявлен.

## 1.46.13 — 2026-11-15

### 2026-11-15 — CAP-BEZ-PATH-OP-EDIT: изменяем operation существующего подпути Saved Path

- Панель Paths позволяет выбрать конкретный уже нарисованный Bézier subpath и сменить его операцию Add/Subtract/Intersect/Exclude без изменения узлов и ручек. Повторное Paths → маска пересчитывает реальную альфу; изменение сохраняется в History и нативных PSD/PSB ресурсах, а также в .zpe.
- Контроллер проверяет точное совпадение документа, Saved Path и подпути при запоздалом UI-событии, отбрасывает invalid/no-op. В Chrome file:// подтверждены пиксели Subtract → Add → Subtract, Undo/Redo, .zpe reopen, PSD+PSB UI export/import; Node 14/14 focused PASS, полный Windows Chrome browser smoke PASS; Windows `npm run check` 1615 PASS / 10 SKIP / 5 Linux-only FAIL. Это self-round-trip, не Photoshop-authored parity.
- Дополнительный production RED→GREEN в том же локальном срезе: короткие Bézier handles перехватывали hit-testing даже в точке anchor; теперь выбирается ближайший control, при равенстве — anchor. 2 новых/обновлённых Node assertions изначально FAIL; после patch 29/29 focused PASS, build PASS. Настоящий Chrome pointer Shift+handle + anchor drag подтверждает координаты обеих ручек в .zpe и native PSD/PSB UI round-trip, сохраняя реальную маску alpha и Undo/Redo. Полный Windows Chrome `npm run test:browser` PASS, exit 0 (115.28 s).
- Работа выполнена в локальной зависимой ветке поверх PR #387, ещё не опубликована на GitHub. Linux PR-head CI, review и merge — NOT VERIFIED до публикации.

## 1.46.12 — 2026-11-15

### 2026-11-15 — CAP-BEZ-PEN-NEW: Saved Path создаётся прямо в Paths, без исходного контура

- В панели Paths доступна «Новый»: создаёт пустой Saved Path с уникальным PSD resource ID 2000..2997, одним History commit и переключением в Pen editing. Существующий «Сохранить контур» для выбранной фигуры/маски/выделения не изменён.
- Исправлен жизненный цикл пустого Saved Path: `path-control-surface` больше не сбрасывает его edit target до первого рисования; после удаления/замены несуществующая цель остаётся защищена.
- Пустой path нельзя применять к Vector Mask; после замкнутого Pen subpath становится доступен настоящий Apply. ID-limit 998 и lock safeguards сохранены.
- RED→GREEN Node regression + настоящий Chrome `file://` от UI New → Pen add/subtract → mask alpha → Undo/Redo → `.zpe` save/reopen → PSD/PSB native editable geometry, UI import/export. Это внутренний round-trip, не Photoshop-authored parity. Linux CI указать по фактическому SHA после публикации.

## 1.46.11 — 2026-11-11

### 2026-11-11 — CAP-BEZ-MASK-PEN-SUBPATH: Pen boolean подконтура Saved Path

- В режиме редактирования Saved Path инструмент Pen теперь добавляет новые замкнутые кубические подконтура вместо прежнего запрета. Панель инструмента содержит реальные операции Add / Subtract / Intersect / Exclude; geometry anchors/handles остаётся в документе и PSD/PSB, история корректно фиксирует операцию.
- Chrome `file://`: реальные клики Pen/Paths/Apply → вычитание площади Vector Mask на обычном Shape, измерение пикселей alpha, Undo/Redo, сохранение + повторное открытие `.zpe`, экспорт/импорт через диалог PSD и PSB, native Saved Path boolean readback — PASS. Это self-round-trip, не Photoshop-authored interoperability.
- RED→GREEN: две Node-регрессии, после фикса вместе с существующими Paths 11/11 PASS; Windows `npm run check` 1608 PASS / 10 SKIP / 5 Linux-only `/proc/cgroup` FAIL. Полный `npm run test:browser` Chrome file:// PASS. Новый код в Linux PR-head CI ещё требует отдельного подтверждения. CAP-BEZ/PSD parent IN PROGRESS.

## 1.46.10 — 2026-11-11

### 2026-11-11 — CAP-BEZ-MASK-ADJ-APPLY: Saved Path как Vector Mask корректирующего слоя

- В панели Paths теперь можно применить сохранённый контур к разблокированному Levels/Curves adjustment layer: исправлен недоступный UI action; защита заблокированных слоёв сохранена.
- Реальный Chrome `file://`: Paths row + Apply, History Undo/Redo, raster/vector intersection и alpha, настоящий UI export/import PSD **и** PSB, native Saved Path + editable adjustment/vector metadata, повторное открытие `.zpe`; RED (disabled) → GREEN. Не является Adobe Photoshop GUI parity.
- Node regression покрывает adjustment и raster layers, блокировки; задача родительской полной Pen/anchors/boolean/PSD UI parity остаётся IN PROGRESS.

## 1.46.9 — 2026-11-08

### 2026-11-08 — CAP-BEZ-PSD-PATH-LIMIT: запрет тихой потери Saved Paths

- Исправлено: writer PSD/PSB отклоняет вход с более чем 998 Saved Paths (`PSD_EXPORT_PATH_RESOURCE_LIMIT`) вместо незаметной записи только первых 998; диапазон ресурсов Photoshop 2000..2997 сохранён.
- RED→GREEN: 999 путей теперь приводят к явной ошибке в обоих форматах; 998 путей успешно проходят настоящий encode/decode с сохранением имён; проверка 50 существующих PSD/Paths/Vector Masks тестов PASS. Chrome `file://` full browser smoke PASS (115.52 s); Windows full `npm run check`: 1605 PASS / 10 SKIP / 5 Linux-only `/proc/cgroup` FAIL. GitHub CI ожидает публикации ветки. [Журнал](task/002-bez-path-resource-integrity.md).

## 1.46.8 — 2026-11-07

### 2026-11-07 — Исправлен PSD/PSB экспорт растровых масок корректирующих слоёв

- Исправлено: растровые маски native Levels/Curves сохраняются в координатах и размере всего документа, а не сжимаются до геометрии `1×1` корректирующего слоя; обычные маски растровых/фигурных слоёв сохраняют прежнюю трансформацию.
- Добавлено: настоящий Chrome `file://` E2E экспорт/импорт PSD и PSB через UI, editable Levels/Curves, RGB-кривая, History/Undo/Redo и отдельный grouped/clipped Levels с пересечением raster/vector masks и бинарной проверкой channel alpha.
- Проверено: локальный `npm run test:browser:adjustment-psd-ui` PASS после воспроизведённого RED; полный `npm run test:browser` PASS (Chrome file://, 103.31 s), предыдущие adjustment-create/adjustment-stack PASS, 18/18 focused Node PASS. Полный Windows `npm run check`: 1603 PASS, 10 SKIP, 5 FAIL в Linux-only `/proc/cgroup` тестах; внешний Adobe Photoshop GUI не проверен.

## 1.46.7 — 2026-11-07

### 2026-11-07 — CAP-ADJ-PSD-NEW: нативный экспорт созданных Levels/Curves

- **Реализовано:** новые Levels/Curves без импортированных Photoshop metadata сохраняются как редактируемые `levl` v2 / `curv` point v1 native adjustment layers в PSD/PSB, вместо flatten с `Composite Preview`. Сохраняются Master/RGB параметры, Curves points, clipping и порядок слоёв. Imported Photoshop records продолжают rewrite исходного блока.
- **Проверено локально:** RED→GREEN, 18/18 focused Node, native PSD+PSB encode/decode readback, `npm run build`, generated bundle/index/version parity и `git diff --check`. Сценарий настоящего Adobe Photoshop GUI, полный browser UI export/reopen, PR CI и exact-main CI проверяются отдельно.
- **Граница:** остальные новые adjustment kinds без подтверждённого native writer остаются на честном fallback. Synthetic/self-readback — не доказательство внешней Photoshop совместимости. [Журнал](task/002-adjustment-psd-new.md).

## 1.46.6 — 2026-11-07

### 2026-11-07 — CAP-ADJ-STACK: безопасный clipping корректирующих слоёв и групп

- **Исправлено:** Levels/Curves с включённым clipping больше не изменяют весь композит, когда их базовый слой скрыт, имеет нулевую прозрачность или отсутствует. Отсутствие базы означает отсутствие коррекции, а не отсутствие clipping.
- **Добавлено:** clipping к вложенной pass-through/isolated группе ограничивается её собственной альфа-маской, включая opacity группы; фон родительского композита не считается частью базовой маски.
- **Проверено:** RED→GREEN в настоящем Chrome `file://`; Levels → channel Curves, растровая + векторная маски, реальный Properties, Undo/Redo и сохранение/повторное открытие `.zpe`. Фокусные Node 46/46 PASS, полный Windows Chrome `file://` PASS; общий Windows `npm run check` FAIL на 5 Linux-only `/proc/cgroup` fixtures (1601 PASS, 10 SKIP); удалённые GitHub проверки требуют отдельного exact-head результата.
- **Ограничения:** Photoshop-authored editable Levels/Curves PSD/PSB и полный UI/CI gate не выдаются за завершённые. [Журнал CAP-ADJ-STACK](task/002-adjustment-stack.md).

## 1.46.5 — 2026-11-07

### 2026-11-07 — CAP-ADJ-CURVES: интерактивные точки кривой (локальный кандидат, не релиз)

- В инспекторе Curves для Master и RGB появились SVG-графики: клик добавляет точку, перетаскивание меняет её, Alt+клик удаляет внутреннюю; числовой формат сохранён. RGB-графики свёрнуты по умолчанию. Изменения используют существующую редактируемую adjustment model и одну History-запись на законченный жест, без изменения исходных слоёв.
- В настоящем Chromium file:// автоматизированы CDP pointer click+drag, проверка изменений реальных RGB пикселей, Undo/Redo, Ctrl+S .zpe Blob и reopen. Local 47/47 combined focused tests и оба адресных Chrome smoke PASS на итоговой сборке; полный Windows Chrome `npm run test:browser` ранее PASS (108.43s), до последнего точечного исправления endpoint X. **Не main/PR, без remote CI.**

### 2026-11-07 — CAP-ADJ Colorize: управление тонированием Hue/Saturation (локальный кандидат)

- Инспектор получил действующий Colorize switch: нормализованная модель Hue/Saturation, реальная цветовая коррекция пикселей, одно изменение History на commit, no-op/stale/lock guards. Добавлены unit RED→GREEN и живой Chrome file:// с пиксельным цветовым oracle, Undo/Redo, Ctrl+S Blob и reopen `.zpe`.
- Combined focused 51/51 PASS, адресные Chrome adjustment/vector-mask smoke и полный настоящий Chrome `file://` smoke PASS (111.46s). Изменение только в локальной `feat/adjustment-layer-after-vector-mask-20261107`, не опубликовано, нет PR-head CI для этого кода. Текущий открытый PR #378 не менялся. PSD/PSB editable compatibility не заявлена.

### 2026-11-07 — CAP-MASK-VD: неразрушающая плотность и растушёвка векторной маски (1.46.5)

- Векторная маска получила сохраняемые density [0..1] и feather [0..250 px] с совместимыми defaults в старых .zpe. Оба compositor-пути используют тот же alpha helper, что и растровые маски, без растрирования геометрии; замена контура сохраняет controls.
- В меню «Слой» и контекстном меню слоя добавлен диалог параметров. Commit — одна запись History; no-op не добавляет запись; отложенный submit не применяет данные к закрытому/заменённому/заблокированному объекту. Сводка масок показывает значения.
- Фокусные unit: 25/25 PASS, реальный Chromium file://: pixel alpha (density/feather), меню, History, Undo/Redo, реальный Ctrl+S Blob и reopen .zpe PASS. PSD/PSB editable metadata и Photoshop-authored compatibility пока НЕ приняты; full Windows check может падать на Linux-only /proc/cgroup tests. PR-head CI и exact-main CI требуют отдельного подтверждения.

### 2026-11-07 — CAP-ADJ-CREATE: выбор редактируемой корректировки при создании (локальный кандидат, не релиз)

- Вместо пустой модели `adjustment:null` меню «Новый корректирующий слой» теперь предлагает восемь действительных видов обработки. Новый слой сразу имеет редактируемую модель, корректный исходный документ, одну запись History, сохраняется в `.zpe` и не изменяет растровый источник.
- Локально 26/26 focused Node PASS, real Chrome `file://` Levels Gamma pixel composite/Undo/Redo/Ctrl+S `.zpe` Blob/reopen PASS. CI-шаг подготовлен, но **не запускался удалённо**, push/PR/merge **не выполнялись**. Версия пока не повышалась; требуется интеграция после открытого PR #378. Журнал: [task/002-adjustment-layer-creation.md](task/002-adjustment-layer-creation.md).

### 2026-11-07 — Chromium file:// E2E Bézier Alt+Shift, Undo и .zpe reopen (существующий PR #125)

- В CI добавлен отдельный npm run test:browser:pen-smooth: фактический Alt+Shift mouse по Shape anchor в Chrome, повторный no-op, Undo/Redo, Ctrl+S исходного .zpe Blob с проверкой ручек, reopen того же .zpe и Alt→corner. Локально PASS, 37/37 path unit PASS, build/diff PASS. Runtime-код/форматы не изменены, новая PR-head CI ещё NOT RUN; Vector Mask/Saved Paths direct UI E2E и Adobe PSD/PSB parity остаются открытыми.

### 2026-11-04 — Alt+Shift сглаживание существующих Bézier-узлов (PR #125 current-main candidate)

- Команда Alt+Shift+click преобразует существующий corner anchor в smooth с касательными ручками по хорде соседей; открытые концы используют одну ручку, closed subpaths — циклических соседей. Поддерживаются Shape, Vector Mask, Saved Paths; один History checkpoint, lock/stale/no-op проверки, старый Alt+click в corner сохраняется. Нет изменения `.zpe`/PSD/PSB schemas.
- Перенесено из ранее существовавшего открытого [PR #125](https://github.com/zeter1/ZeTer-Photo-Editor/pull/125) на merged main `2d02391`. Целевые path command/surface/gesture регрессии 37/37 PASS, build `383e86be13a7efb7`, diff check PASS; общий Windows `npm test` FAIL на пяти Linux-only `/proc`/cgroup tests; отдельный последовательный genuine Chrome `file://` smoke PASS (exit 0, 103.12s). Exact PR-head CI pending.

### 2026-11-04 — Pen click-first-anchor close, PR #126 MERGED (`2d02391`)

- Реальный Pen draft после трёх узлов замыкается кликом по начальной точке в радиусе `6 / zoom`, с preview кубического замыкающего сегмента, без дублированного узла. Команда сохраняет Shape layer и одну запись History; прежние double-click/Enter/checkbox сценарии сохраняются. Форматы `.zpe`/PSD/PSB не меняются.
- Функциональные тесты Pen+архитектуры 17/17 PASS; build и diff check PASS. Полный Windows npm test имеет пять Linux-only /proc/cgroup failures; Первый полный Chrome `file://` smoke дал DevTools timeout при параллельном запуске тестов; отдельный последовательный `npm run test:browser` **PASS (exit 0, 109.87s)**. Прямой E2E клик Pen и PR-head CI ещё ожидаются. Работа на базе merged main `a0e9fe4`; старый конфликтующий PR #126 будет обновлён, новый PR не создаётся.

### 2026-11-04 — dual-native real UI History A/B and IndexedDB original-bit oracle (PR #377 merged)

- Two DISTINCT 1025×1025 native RGB16 and CMYKA32 Float32 projects are now imported into two genuine file:// tabs in each generic/pooled History run. Identical user Add Raster Layer, Undo, Redo, Save and IndexedDB v2 reload/restore are compared; exact tile Data URLs and coordinates verified throughout including special Float32 words, not merely FNV hashes.
- Controlled Chrome bootstrap toggles ONLY History pooling; ordinary startup remains pooled. Dedicated Chrome 65² and 1025² runs PASS in both modes; full Windows browser smoke PASS (exit 0). Paired UI Worker cancellation/close and edited-native-byte parity remain IN PROGRESS. Stage 6/10 NOT DONE.
- [PR #376](https://github.com/zeter1/ZeTer-Photo-Editor/pull/376) visible cancellation merged `744bcb1`; exact PR-head Linux core 12/12 + independent real-photo SUCCESS. Merged-main real-photo SUCCESS; core first attempt failed only DevTools start on one job before test, targeted rerun requested. New candidate CI not run until publication.

### 2026-11-04 — visible Content-Aware Fill cancellation (candidate 003X/6c-9)

- Real UI now shows an indeterminate in-progress panel with an accessible **Отменить заливку** button while native 16/32-bit Worker or RGBA8 Fill owns the persist lease; Escape still works. The button revokes the same operation safely, without fabricating percentages. A cancelled/older operation cannot close the next operation's panel.
- Three new RED→GREEN tests for start/cancel/completion, stale-owner successor and invalid-owner rejection. Paired native/RGBA8 15/15 PASS; Windows `npm run check` 1583 PASS / 10 SKIP / 5 Linux-only `/proc`/cgroup FAIL (**overall FAIL**). Real Chrome `file://` smoke PASS (exit 0), including actual tiled RGB16 UI Worker Fill panel hidden→shown→hidden and existing pixel/Undo/Redo checks; additional genuine Chrome `file://` PSD16 mid-kernel **real button click** PASS: terminated one live Worker after pixel write, immediately hid the panel, retained native bytes/no Undo, and succeeded on next Fill; independent Float32 tab-switch cases remain green. Paired 1025² generic/pooled IDB is still open. PR-head CI must be recorded only after publication. No `.zpe`, PSD/PSB or native pixel format changes.

### 2026-11-04 — PR #375 merged: cancellable native/RGBA8 Content-Aware Fill

- [PR #375](https://github.com/zeter1/ZeTer-Photo-Editor/pull/375), final head `754b9a4`: [Linux core #41818060991](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41818060991) SUCCESS 12/12, independent [real-photo #41818061101](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41818061101) SUCCESS, merged into main [`7b2a0cd`](https://github.com/zeter1/ZeTer-Photo-Editor/commit/7b2a0cd581ceab8f5f15ab7c87d928576e010036). Exact-main CI is a distinct gate, not inherited from PR-head. User-visible cancellation, late async PNG rejection and buffer ownership regressions are bounded DONE; larger paired two-tab generic/pooled History + UI Worker/IDB remains 003X/6c-9 IN PROGRESS. No format changes.

### 2026-11-04 — stale PNG rejection after tab switch cleans up exact RGBA8 canvas

- Fix a second asynchronous failure path: after switching tabs, `persistPaintLayer` can reject while Content-Aware Fill is stale, skipping the exception cleanup and retaining cancelled pixels in the raster cache. Release only the failed operation's canvas before the stale return, never the new owner's canvas; no Undo/dataUrl publication and no format changes.
- Dedicated delayed-error/tab-switch regression RED 7/8 → GREEN 8/8; native RGB16/CMYKA32 Float32 + RGBA8 focused 12/12 PASS. Windows check 1580 PASS / 10 SKIP / 5 known Linux-only /proc/cgroup FAIL (overall FAIL); Chrome `file://` smoke exit 0. Generated build `ad655b3dffd19fca`. New-head Linux PR CI and exact-main remain separate.

### 2026-11-04 — owner-safe Content-Aware Fill raster cache cleanup after PNG failure

- On rejected RGBA8 PNG persistence, release only the canvas owned by the failed fill instead of clearing a newer cached canvas from another edit; keep layer URL and Undo unchanged and allow the next edit.
- Two RED→GREEN regressions; native+RGBA8 focused 11/11 PASS. Windows full `npm run check` 1579 PASS, 10 SKIP, 5 known Linux-only /proc/cgroup FAIL (overall FAIL); Chrome `file://` smoke exit 0. Generated bundle rebuilt, format unchanged. Existing #375 core/real-photo SUCCESS applies to prior remote head `061e767`, not this local candidate.
### 2026-11-04 — discard cancelled RGBA8 inpaint canvas without evicting newer raster edits

- Fix retained brushCanvas after Escape while async PNG encoding is pending: discard only the exact owner/layer/canvas, so the next paint/fill cannot reuse a cancelled preview and a late old completion cannot evict the new canvas.
- RED 1/3 → GREEN 9/9 related cancellation tests (including real raster cache identity); Windows `npm run check`: 1577 PASS / 10 SKIP / 5 Linux-only FAIL; Chrome `file://` smoke PASS (exit 0); `git diff --check` PASS. PR-head CI and merge need new SHA verification.

### 2026-11-04 — RGBA8 Content-Aware Fill cancellation and late canvas publication guard

- Extend PR #375 cancellation semantics to ordinary 8-bit RGBA Canvas layers. Yield during the deterministic inpaint kernel, retain a private ImageData until still-current, check exact document/layer/source and forward the existing continuation guard through async PNG persistence.
- RED 2/3 → GREEN 3/3 for cancellation during scan and delayed save; combined high-depth/8-bit regression 7/7 PASS. Windows `npm run check` 1590 total / 1575 PASS / 10 SKIP / 5 pre-existing Linux-only cgroup FAIL; real Chrome `file://` smoke exit 0. No format or pixel-output change; prior-head PR CI SUCCESS applies only to `7b771d3`.
- Stage 6/10 and 003X/6c-9 remain IN PROGRESS; real pooled-vs-generic UI A/B and new-head PR/exact-main gates are separate.

### 2026-11-04 — candidate: cancellable contiguous RGB16/CMYKA32 Content-Aware Fill

- Replaced synchronous flat native 16/32-bit Content-Aware computation with cooperative kernel checkpoints on a private buffer; cancel, tab switch, layer/source replacement invalidate the old result before publication. Forward the same owner guard through asynchronous high-depth preview serialization to prevent late native source mutation and phantom Undo.
- RED regression 2/4 before patch → GREEN 4/4, focused related 25/25 PASS; successful RGB16/CMYKA32 Float32 uses byte-exact synchronous oracle including sNaN, -0 and alpha. Local Windows npm check 1572 PASS/10 SKIP/5 preexisting Linux-only /proc/cgroup FAIL. Browser regression, Linux PR-head CI and merge must be verified separately. No .zpe schema changes.
- Parent 003X/6c-9 remains IN PROGRESS for same-action full UI baseline/pooled A/B and bounded Worker/IDB acceptance.

### 2026-11-04 — merged real native Chrome Worker bit oracle (003X/6c-9 remains open)

- PR [#373](https://github.com/zeter1/ZeTer-Photo-Editor/pull/373) final head e05763e: [PR core CI #41792886405](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41792886405) SUCCESS 12/12; squash main [7e37b2f](https://github.com/zeter1/ZeTer-Photo-Editor/commit/7e37b2feb67ff8de66816f8af5a39a2f5d416122), [exact-main CI #41795185119](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41795185119) SUCCESS 12/12 on first attempt. Separate real-photo workflow not triggered by file filters; no success claim. No production behavior or format changes.
- Full P1 003X/6c-9 remains IN PROGRESS: real UI same-action baseline/pooled Worker cancel/stale/close + IndexedDB, defensible OS memory peak and Worker PID remain to prove; Adobe-authored PSB32 provenance separately blocked. See task/NEXT.md.

### 2026-11-04 — strengthen genuine Chrome native Worker byte oracle (003X/6c-9 IN PROGRESS)

- Extend the existing opt-in `file://` Worker profile: reject output if any non-selected tile URL changes, or if any native byte outside the selected pixel's color samples changes; alpha, Float32 signaling-NaN and signed-zero payloads remain byte exact. Confirm a color byte changed; verify returned tile geometry and count.
- Actual Windows Chrome: 65×65 RGB16/CMYKA32 Float32 2/2 Worker PASS, 1025×1025 2/2 Worker PASS (24 untouched tiles each); paired baseline/pooled History runs also 4/4 per size. Focused Node 10/10 PASS and full browser smoke exit 0. Compact evidence: `task/evidence/003x6c9-native-worker-byte-oracle-20261104.json`.
- No production source, bundle or .zpe schema change. Prior PR #373 head f53613b Linux core CI SUCCESS 12/12; new PR head, independent real-photo CI, merge and exact-main acceptance remain separate and pending. Stage 6 / 003X/6c-9 still IN PROGRESS.

### 2026-11-04 — real native Chrome Worker on full RGB16 / CMYKA32 History fixtures (003X/6c-9 still open)

- Opt-in `ZPE_PROFILE_WORKER=1` executes full original-file native v2 `.zpe` source in a real Chromium `file://` Blob Worker; first Worker terminated after dispatch, independent successor must fill exactly one pixel and one tile without changing input native URLs. 65×65 pilot 2/2 and 1025×1025 full-size RGB16/CMYKA32 Float32 2/2 PASS. Paired History one-repetition 4/4 PASS.
- New `tools/browser-history-native-worker-smoke.mjs` and optional phase CDP/Windows memory observations in `tools/profile-history-sharing-chrome.mjs`. Raw evidence `task/evidence/003x6c9-native-worker-chrome.json` and `003x6c9-native-worker-pilot.json`. No production source, bundle, schema or dependencies altered.
- Windows PID **private committed bytes** and CDP main-renderer heap are NOT Worker PID attribution, RSS or true operation peak; immediate `terminate()` is NOT kernel cancellation; direct protocol is NOT full app UI worker. Full 003X/6c-9 IN PROGRESS; main UI generic/pooled comparison and Worker cancel/stale/close + IDB integration remain open. New PR-head/merged-main CI not yet established for this increment.

### 2026-11-03 — actual two-tab Chrome UI/IndexedDB recovery under large pooled History (003X/6c-9, acceptance remains open)

- Extended `tools/profile-history-sharing-chrome.mjs` with opt-in `ZPE_PROFILE_UI=1` + safe separate `ZPE_PROFILE_OUTPUT`. New `tools/browser-history-ui-recovery-smoke.mjs` acts through real editor `#projectInput`, Add Raster Layer, Undo, Redo, Save Project download Blob, two tab controls, real IndexedDB v2 and reload/Restore dialog; no mock HistoryStack, no changes to production or generated bundle. Saved native tile Data URL hashes checked after each UI action, in both persisted documents and after reload.
- Fresh Chrome `file://` 1025×1025 RGB16 and CMYKA32 Float32: baseline/pooled History 8/8 PASS, two full-size **pooled UI + IndexedDB recovery** cases 2/2 PASS; separate 65×65 pilot 2/2 PASS. Evidence in `task/evidence/003x6c9-real-ui-idb.json` and `003x6c9-ui-idb-pilot.json`. 2 actual UI tabs × 2 History entries, while standalone profiler still covers 2 logical History sessions × 4 positions; do NOT conflate the counts. Source is ZeTer-generated synthetic v2 .zpe, not Adobe-authored PSB32.
- Exact prior merged-main PR #371 SHA `e611144` Linux core [#41676849547](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41676849547) 12/12 SUCCESS attempt 2; attempt 1 Chrome was missing from one runner before test. This entry does not establish new PR-head or new exact-main CI.
- Remaining within 003X/6c-9: real generic-vs-pooled **UI** A/B under identical actions; live Content-Aware Fill Worker transient CPU/process/PID and peak/memory with cancel/stale/close combined with large two-tab recovery, complete GC/latency envelopes, Adobe provenance separately BLOCKED. Windows private commit != OS RSS; CDP JS heap != Worker or whole application RAM. Status 003X/6c-9 and parent Stage6 IN PROGRESS.

### 2026-11-03 — actual Chrome file:// pooled History A/B profiler (003X/6c-9, acceptance pending)

- New `tools/profile-history-sharing-chrome.mjs` runs fresh-process native Chrome `file://` A/B on production `.zpe` snapshots and `HistoryStack`, two sessions with four Undo positions, RGB16/CMYKA32 Float32 1025×1025 and two order-alternated repeats. Native Data URL identity, Undo/Redo/jump and positions verified; 8/8 browser cases passed. Raw per-phase JS heap/GC round-trip and Windows CDP-PID private committed memory stored in `task/evidence/003x6c9-chrome-history-ab.json`.
- Chrome after-GC retained JS heap baseline/pooled: RGB16 86.85/1.45 MiB, CMYKA32 215.10/1.45 MiB; Windows aggregate private commit RGB16 409.88–411.13/346.06–351.50 MiB, CMYKA32 531.04–537.23/374.55–376.36 MiB. Private committed bytes are not physical RSS/peak or a general memory bound. Pooled push and reconstruction cost CPU; no production code changed.
- Actual editor UI import, Worker transient/PID, IndexedDB recovery, GC tracing, peak and Adobe-authored PSB32 proof remain open. Task 003X/6c-9 IN PROGRESS; PR/CI/merge and exact-main gates are separate.

### 2026-11-03 — verified exact-main 003X/6c-9 bounded History reconstruction fix

- PR [#369](https://github.com/zeter1/ZeTer-Photo-Editor/pull/369) final head 4788a1a: [Linux core #41655989709](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41655989709) SUCCESS 12/12, separate [real-photo #41655989741](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41655989741) SUCCESS; squash-merged [main 0599d98](https://github.com/zeter1/ZeTer-Photo-Editor/commit/0599d98d466b1a25200ad8c8c8bc02caf933f929). Exact-main [core #41657250015](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41657250015) SUCCESS 12/12 on attempt2 (attempt1 startup-only Chrome DevTools timeout) and independent [real-photo #41657249944](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41657249944) SUCCESS. 003X/6c-9 remains open for full Chrome A/B RAM/GC/Worker session profile. No claim of full RAM/RSS bound.

### 2026-11-03 — 003X/6c-9 ограниченное исправление слито; браузерный A/B остаётся

- [PR #369](https://github.com/zeter1/ZeTer-Photo-Editor/pull/369), final head 4788a1a: [core #41655989709](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41655989709) SUCCESS 12/12 + independent [real-photo #41655989741](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41655989741) SUCCESS; merged as [main 0599d98](https://github.com/zeter1/ZeTer-Photo-Editor/commit/0599d98d466b1a25200ad8c8c8bc02caf933f929). Exact-main [core #41657250015](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41657250015) and [real-photo #41657249944](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41657249944) pending at checkpoint.
- Large Node RGB16/CMYKA32 Float32 pooled History native URL reconstruction accelerated without dropping Undo or changing exact v1/v2 JSON. Do not confuse Node main-isolate heapUsed with whole Chrome RAM/RSS. Real fresh Chrome file:// paired baseline/pooled memory+latency+GC and separate Worker/session restore test still open, hence parent 003X/6c-9 IN PROGRESS. [Task](task/003x6c9-history-sharing-profile.md).

### 2026-11-03 — кандидат 003X/6c-9: быстрый декодер pooled History native URLs

- После реального профилирования 1025×1025 RGB16/CMYKA32 Float32 в src/core/history.js native ASCII URL реконструируются через TextDecoder, fallback сохраняет прежний код. Ненативные UTF-16 фрагменты (включая lone surrogates), данные .zpe v1/v2, Undo/Redo и логические бюджеты остаются неизменными.
- Два повтора Node профиля: RGB16 pooled reconstruction mean 305.88→5.03 ms, CMYKA32 Float32 740.39→11.68 ms; main isolate heapUsed post-GC и физическая RAM — разные метрики. Node Worker complete/cancel/stale/session-close, focused 10/10 PASS, Chrome file:// smoke PASS, Windows all tests 1568 PASS/10 SKIP/5 Linux-only fixture FAIL. Полный Chrome baseline/pooled A/B и CI ещё НЕ подтверждены.
- Подробности и raw before/after reports: [003X/6c-9](task/003x6c9-history-sharing-profile.md), task/evidence/003x6c9-node-profile-before.json и task/evidence/003x6c9-node-profile.json. Stage 6 IN PROGRESS, 002B/2c Adobe-authored PSB32 BLOCKED.

### 2026-11-03 — verified acceptance 003X/6c-8 (PR #367 merged; exact-main CI green)

- Final PR-head `860be41`: Linux [core 12/12](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41635098512) and [real-photo](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41635098522) SUCCESS; merged as [main `e6486e9`](https://github.com/zeter1/ZeTer-Photo-Editor/commit/e6486e92875b8417f5d6cce4ce9961806bcaa3cf). Exact-main [core 12/12](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41635993808) and [real-photo](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41635993793) SUCCESS.
- Shared immutable native URL owners preserve all Undo slots and exact snapshot JSON. Three RGB16/CMYKA32 Float32 snapshots: logical native URL chars 418056/1040568, unique pooled native URL bytes 139352/346856. Not whole-app heap/RSS or Worker reduction. [Task](task/003x6c8-history-snapshot-sharing.md). Next 003X/6c-9 memory and latency profiling; Stage 6 remains IN PROGRESS.

### 2026-11-03 — candidate 003X/6c-8: immutable native URLs shared across History

- Pool byte-exact identical v1/v2 URL payloads across string snapshots, without losing Undo points; preserve public entry.snapshot string and caller writes. Source app/session opt in; external HistoryStack remains backward-compatible by default.
- Ref-counted cleanup on branch, eviction, reset and clear; collision-safe equality; failed allocation atomic. Legacy limits charge original logical JSON size, not pooled bytes.
- Three snapshot counts RGB16 logical 418,056 versus unique pooled 139,352 ASCII URL bytes; CMYKA32 Float32 logical 1,040,568 versus pooled 346,856. No claim of heap/RSS/Worker savings.
- Local 4/4 focused PASS; Windows 1,560 PASS / 10 SKIP / 5 Linux-specific fixture FAIL; real Chrome file:// PASS; build 33644886f38cd40f; PR/CI/merge pending.

### 2026-11-03 — 003X/6c-7: bounded acceptance опционального лимита native URL в History (PR #365 слит)

- [PR #365](https://github.com/zeter1/ZeTer-Photo-Editor/pull/365) прошёл Linux core [#41623127166](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41623127166) **12/12** и независимый [real-photo #41623127060](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41623127060) **SUCCESS**; squash-merged [main f44d35b](https://github.com/zeter1/ZeTer-Photo-Editor/commit/f44d35b7cb22364c23e8702de0e1a447a2943312). На точном merged-main: [core #41623966381](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41623966381) **12/12** и отдельный [real-photo #41623966385](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41623966385) **SUCCESS**. Локальные 10/10 focused и настоящий Chrome `file://` PASS, deterministic build `ca5e3daaeb698e28`; Windows full check 1557 PASS / 10 SKIP / 5 известных Linux-only /proc/cgroup fixture FAIL.
- Добавлен явный `maxRetainedNativeDataUrlChars`: нативные URL внутри иммутабельных History JSON считаются по символам; при opt-in удаляются старые Undo entries, но текущий snapshot остаётся. По умолчанию прежнее поведение и формат `.zpe` не изменены. RGB16/CMYKA32 Float32 3 snapshots **418 056/1 040 568 → 278 704/693 712** URL-символов после opt-in eviction. Это **не** измеренный предел JS heap/RSS, Worker и не deduplication. [Task](task/003x6c7-history-snapshot-ownership.md); далее [003X/6c-8](task/003x6c8-history-snapshot-sharing.md). Parent 003X/Stage 6 остаётся IN PROGRESS.

### 2026-11-03 — Кандидат 003X/6c-7: опциональный бюджет native URL в истории (PR/CI/merge ещё не приняты)

- `HistoryStack` поддерживает явный `maxRetainedNativeDataUrlChars` для суммарных native v1/v2 Data URL во всех retained snapshot JSON. Новая функция измеряет символы без Base64-декодирования и копирования огромных строк. При превышении старые Undo entries вытесняются; один текущий snapshot всегда остаётся. При настройке по умолчанию поведение не меняется.
- RGB16/CMYKA32 Float32, 131×99 tile32: 3 снимка 418 056/1 040 568 URL-символов, при лимите на 2 снимка остаются 278 704/693 712; это **не измеренная экономия RAM/RSS**, а явное сокращение числа удерживаемых Undo entries. Реальные данные `.zpe` и PSD/PSB codec не изменены. Локально red-before 0/3, green focused 10/10; настоящий Chrome file:// PASS, build `ca5e3daaeb698e28`; Windows full check 1557 PASS / 10 SKIP / 5 Linux-only cgroup-fixture FAIL. [Подробности](task/003x6c7-history-snapshot-ownership.md). Следующий инкремент — [003X/6c-8](task/003x6c8-history-snapshot-sharing.md) дедупликация immutable URLs без потери Undo.
### 2026-11-03 — 003X/6c-6: ограничение native URL на входе Worker (подтверждено; PR #363 слит в main)

- В tiled Content-Aware Fill добавлен строго опциональный `maxWorkerInputDataUrlChars`: все URL тайлов учитываются до обхода выделения и отправки в Worker. При превышении лимита — атомарный отказ; по умолчанию поведение не меняется.
- Для RGB16 и CMYKA32 Float32 (включая sNaN/-0 и alpha) измерены входной structuredClone и независимый History JSON owner; это символы строк, не RAM/RSS. Регрессии проверяют отказ, повторную попытку, точные байты .zpe v1/v2, Undo/Redo, отмену и stale session.

- [PR #363](https://github.com/zeter1/ZeTer-Photo-Editor/pull/363): Linux final-head [core #41613692664](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41613692664) 12/12 и [real-photo #41613692798](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41613692798) SUCCESS; слит в [main d68880c](https://github.com/zeter1/ZeTer-Photo-Editor/commit/d68880c09a3566c230b9b56c15cb3a877270d0ab), exact-main [core #41614822281](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41614822281) 12/12 и [real-photo #41614822175](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41614822175) SUCCESS. Следующая задача — 003X/6c-7 History snapshot ownership; Stage 6 остаётся в работе.

### 2026-11-03 — 003X/6c-5: сокращён обратный native Worker payload (PR / CI ещё в процессе)

- Реальный tiled Content-Aware Fill Worker при запросе `compactResult` возвращает только изменённые тайлы вместо повторной отправки полного v2 source; основной поток собирает результат из неизменённых исходных тайлов и повторно проводит существующую строгую bit-exact проверку.
- Обратная совместимость старого Worker protocol для не opt-in вызовов, сохранены `.zpe` v1/v2 и Undo/Redo. Новые регрессии покрывают RGB16, CMYKA32 Float32 (sNaN, -0, alpha), sparse/edge/dense tiles, реальные Node Worker threads, отмену и malformed payload. Тестовые символы JSON ≠ измеренный расход RAM.

### 2026-11-03 — 003X/6c-4: принята оптимизация декодированных native-буферов

- [PR #359](https://github.com/zeter1/ZeTer-Photo-Editor/pull/359) влит в [main 2bea78b](https://github.com/zeter1/ZeTer-Photo-Editor/commit/2bea78bc8e1e0d0d10e276ff4287b1fa7ddcb3dc): без второй полноразмерной аллокации при декодировании выровненных RGB16/CMYKA32 Float32 тайлов и v1.
- Финальная проверка PR-head: Linux core [#41598105567](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41598105567) SUCCESS 12/12 и independent real-photo [#41598105550](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41598105550) SUCCESS. На точном merged-main core [#41598920812](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41598920812) SUCCESS 12/12 и separate real-photo [#41598920785](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/41598920785) SUCCESS.
- Parent 003X/Stage 6 остаётся IN PROGRESS; следующий шаг 003X/6c-5 — независимый учёт History и Worker. Нет доказанного общего предела RAM/RSS, Photoshop-authored PSB32 002B/2c BLOCKED.

### 2026-11-03 — Кандидат 003X/6c-4: устранение повторной аллокации native-плоскости при декодировании

- Декодер `.zpe` v1/v2 на little-endian повторно использует собственный точный байтовый буфер в `Uint16Array` или `Float32Array` без второй полной аллокации и копии. Для unaligned/big-endian сохранена прежняя безопасная ветка, 8-bit не изменён. Полный global RSS/heap/History/Worker не ограничен.
- Реальная instrumented baseline: одна лишняя полная копия 103752 байт RGB16 или 259380 байт CMYKA32 Float32 на 131×99 v1; для v2 — отдельная копия на каждый тайл. Новые native-битовые тесты (sNaN/-0/alpha) и отказ/отмена/повтор, .zpe и dense/edge/sparse проверены; 11/11 focused PASS.
- Windows `npm run check`: 1548 PASS, 10 SKIP, пять прежних Linux-only cgroup fixture FAIL; реальный Chrome `file://` PASS, bundle hash `57156beeb6c99262`. Linux PR-head / real-photo / exact-main проверки и merge — отдельно, пока PENDING.

### 2026-11-03 — Кандидат 003X/6c-3: порционное декодирование нативных Data URL

- `dataUrlToBytes` больше не выделяет полный Base64-фрагмент через regexp и не передаёт весь нативный источник в `atob`: сначала проверяет заголовок, размер и корректность Base64, затем декодирует чанки по 32 КиБ символов (до 24 КиБ бинарной строки на вызов).
- Сохранены `.zpe` v1/v2, RGB16 и CMYKA32 Float32 биты альфа-канала, NaN и отрицательного нуля, края тайлов, ограничения размера и возможность повторной загрузки после ошибки. Добавлены тесты на отказы и границы чанков.
- Windows: профильные тесты 15/15 PASS, `npm run check`: 1545 PASS, 10 SKIP, пять Linux-only cgroup тестов FAIL; PR/Linux/реальный браузер и exact-main проверяются отдельно. Общий предел использования RAM не заявляется.
### 2026-11-03 — Кандидат 003X/6c-2: один финальный join при кодировании native Data URL

- В `bytesToDataUrl` теперь соединяются префикс Data URL и Base64-чанки одним `join`, без отдельной промежуточной склейки полного Base64 с последующей подстановкой в URL. Форматы .zpe/PSD/PSB и лимиты по умолчанию не менялись.
- Независимый регрессионный тест зафиксировал прежние полные промежуточные Base64-строки (RGB16: 138 336 символов, CMYKA32 Float32: 345 840) и проверяет native-биты, NaN/-0, краевые тайлы, сохранение и повторное открытие, поздний сбой кодировщика и предварительный лимит. Это наблюдение по длине строк, не обещание уменьшения пика RSS.
- Локальные профильные тесты 11/11 успешны; Windows `npm run check`: 1541 PASS, 10 SKIP, пять Linux-only cgroup тестов FAIL. PR/Linux CI/слияние и exact-main проверяются отдельно.

### 2026-11-02 — Кандидат 003X/6c: предварительный лимит строк native Data URL

- Для исходных высокоточных PixelBuffer добавлен необязательный параметр `maxDataUrlChars`: до кодирования рассчитываются все символы Data URL, включая Base64 и префиксы тайлов. Отказ по лимиту происходит до выделения новых сырых байтов тайлов и запуска кодера.
- Форматы проектов .zpe v1/v2, PSD/PSB и поведение по умолчанию не изменены. Добавлены регрессионные проверки RGB16/CMYKA32 Float32, альфа-канала, NaN-битов, границ тайлов и точного повторного открытия.
- Это ограничение числа символов сериализованных URL, а не предел общего использования RAM. Сборка синхронизирована; проверка PR CI, слияние и exact-main ещё не подтверждены.

### 2026-10-31T15:38:25+03:00 — Новый домен сайта

- Изменено: действующие ссылки сайта и онлайн-приложений переведены на https://dkoles.com/ с сохранением путей страниц.

### 2026-10-26 — Кандидат 003X/5: ограничение промежуточного Base64-кодирования native-тайлов

- `bytesToDataUrl` кодирует блоками по 24 КиБ, без дополнительной полной бинарной строки перед Base64; данные остаются совместимы побайтово.
- Вытеснение грязных тайлов из кэша сначала подготавливает весь список, а затем применяет изменения, не оставляя частичных вытеснений при ошибке кодера.
- Три теста кодирования и точного RGB16/CMYKA32 round-trip прошли локально. Итоговые CI, выпуск и слияние не подтверждены; 003X/5 остаётся IN PROGRESS.

### 2026-10-22 — 003W/2b-2h принята: восстановление после ошибочного File Open PSD16/PSB32

- [PR #317 слит](https://github.com/zeter1/ZeTer-Photo-Editor/pull/317) в [main 09a6639f](https://github.com/zeter1/ZeTer-Photo-Editor/commit/09a6639fd1708d32dc4b65c201ccbc755a63aa69). [CI PR-head #39818707919 (attempt 2)](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39818707919), [PR real-photo #39818706912](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39818706912), [exact-main CI #39819777597](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39819777597), [exact-main real-photo #39819777848](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39819777848) — SUCCESS.
- Обе независимые real `file://` PSD16/PSB32 проверки подтверждают отказ декодера во время плотного native Worker без преждевременной отмены, сохранность исходного документа и исправный повторный импорт и Fill с точным Undo/Redo; исправлен `alert`-контекст браузерного интерфейса.
- Измерения operation-only CPU/RSS и Worker→PID не заявлены, независимое Photoshop-authored PSB32 происхождение не установлено. Следующая проходка [003W/2b-2i](task/003w2b2i-failed-import-worker-completion.md); весь Stage 003 остаётся OPEN.

### 2026-10-22 — Проверка восстановления после повреждённого PSD/PSB во время native Worker (003W/2b-2h)

- Добавлен отдельный браузерный сценарий `file://`: повреждённый PSD16/PSB32 открывается через File → Open во время реальной плотной Content-Aware Fill, проверяется сохранение Worker и старого документа, затем явная отмена Escape и побайтовое сохранение старого native source.
- После сбоя проверяются успешный импорт другого правильного native PSD/PSB, повторная плотная обработка через настоящий Worker, неизменность alpha/области вне выделения и Undo/Redo; отдельные строго проверяемые JSON-отчёты и CI.
- Исправлена production-ошибка открытия повреждённого PSD/PSB: системный диалог импорта вызывается с правильным контекстом `window`, поэтому исходная ошибка декодера больше не подменяется сообщением `Illegal invocation`; обновлены детерминированный file:// bundle и метаданные сборки. Версия не менялась.
- Первый прогон PR CI #39817238849 обнаружил дефект тестовой фикстуры и гонку наблюдения статуса Worker; исправления внесены. Финальный PR-head CI, слияние и exact-main пока не подтверждены; Photoshop-authored PSB32 и operation-only RAM/CPU остаются открытыми.

### 2026-10-19 — External independent RGB32 PSB candidate gates (002B/2b)

- CI candidate: pinned real `psd-tools` PSB v2 RGB32 100×150 / 5×5 and paired PSD32, SHA-256/size/header validation, `decodePsd` native Float32 layer completeness and PSD/PSB parity, negative Node checks. External fixture authorship by Adobe Photoshop has **not** been independently established; no production/format/version changes. PR and CI initially pending.

# История изменений

## 1.46.5 — текущая версия

### 2026-10-22 — Начато раздельное измерение времени заморозки выделения (003W/3)

- Добавлены opt-in monotonic timestamps начала/окончания UI-сканирования выделения, начала Worker.run и реальной отправки postMessage через браузерный наблюдатель. Исключения наблюдателя не меняют результат, лимит 2 млн пикселей или отмену.
- Добавлены native RGB16/RGB32 unit-регрессии и строгая валидация браузерных отчётов времени PSD16/PSB32. Существующие настоящие Chromium PSD16/PSB32 near-cap сценарии теперь фиксируют отдельный timing JSON и проверяют обе формы через CI, но новые результаты, сравнение нескольких прогонов и exact-main ещё не подтверждены; статус IN PROGRESS.
- Wall-time, timer samples и heap не объявляются CPU временем, RAM peak или Worker→PID. Пользовательская версия приложения без изменений.


### 2026-10-22 — Начата независимая проверка плотного Content-Aware Worker (003W/2b-2b)

- Добавлено: отдельный реальный Chromium `file://` сценарий PSD16/PSB32 для почти двух миллионов выбранных пикселей с проверкой точных native-байтов, alpha и Undo/Redo через сохранённый .zpe.
- Улучшено: тестовый оракул сравнения native-тайлов использует битовую маску выбора вместо крупного `Set`; появились плотная регрессия и отрицательные тесты достоверности JSON-отчёта, а также изолированная CI-задача.
- Ограничения проверки: локальный запуск недоступен; реальное завершение плотного Worker, PR CI, слияние и exact-main CI до результатов GitHub Actions не подтверждены. Это не изменяет production/runtime и версию приложения.


### 2026-10-19 — Добавлена браузерная проверка точности Photoshop PSD16/PSD32 (002B/2a)

- Добавлена тестовая проверка реального открытия трёх SHA-pinned внешних Photoshop PSD через публичный Chromium `file://` интерфейс и сохранения .zpe через меню: полное сравнение native 16/32-bit raster SHA-256 с независимым чтением исходных PSD, поддержка обоих форматов сериализации v1 и v2.
- Добавлены отрицательные тесты достоверности проверки; CI использует ранее скачанный и проверенный корпус. Пользовательская логика, bundle и номер версии не менялись. PSB32, корректность композиции Photoshop layers/adjustments и цветовые профили остаются открытыми.

### 2026-10-19 — Ограничена структура внешнего PSD/PSB перед native профилированием (002A)

- Исправлено: CLI-аудитор внешних high-depth PSD/PSB после SHA-256 проверяет, что длины top-level color-mode, image-resources и layer/mask sections не выходят за файл; PSB 64-bit значения читаются точно через BigInt без больших выделений памяти.
- Добавлено: проверки допустимого merged-image compression marker и непустого payload; диагностическое поле `imageCompression`, отрицательные PSD16/PSB32 тесты и положительный сценарий переходов по секциям.
- Ограничения: тестовые fixtures синтетические; это только предварительная проверка envelopes, а не полный PSD/PSB decode, Adobe-authorship, лицензии или reference-rendering. Production/runtime и версия приложения не менялись. CI-проверки фиксируются отдельно в `task/002-psd-compatibility-corpus.md`.

### 2026-10-18 — Запрещена публикация повреждённых native Worker результатов (037C-3b-3/1)

- Исправлено: Content-Aware Fill теперь отвергает изменение alpha-канала даже у выбранных native RGB/CMYK пикселей и не допускает NaN/Infinity в изменённых Float32 цветовых каналах. Конечные HDR-сэмплы выше 1 по-прежнему разрешены.
- Исправлено: смешанный ответ Worker `unavailable` вместе с native payload больше не запускает тихий CPU fallback; это ошибка протокола.
- Добавлено: отрицательные регрессии CMYKA32 alpha/NaN/Infinity и RGB16/CMYKA32 maxBytes-before-dispatch, а также повторное успешное выполнение после отказа; пересобран browser bundle и cache manifest.
- Ограничения: реальная Chromium `file://` проверка injected malformed/photo PSD16+PSB32 и UI memory-cap остаётся задачей [037C-3b-3/2](task/037c3b-3-native-result-memory-cap.md), затем финальная 037C-3c; Photoshop-authored goldens, глобальный tiled budget, ICC/CMYK/RAW и весь Photoshop roadmap открыты.

## 1.46.3 — 2026-10-18

- Escape в редакторе отменяет ожидающую Content-Aware Fill, не сбрасывая выделение; другие Escape-жесты и открытые модальные окна сохраняют прежнее поведение.
- Поколение команды проверяется до записи high-depth тайлов/preview, включая отмену после успешного ответа Worker, но до завершения async preview.
- Регрессии отмены, перезапуска, позднего результата и гонки preview; настоящая фото-Chromium приёмка остаётся незакрытой задачей 037C-3b-2b/3.\n- Подтверждён test-only Chromium `file://` gate 037C-3b-2b/3a: pinned photo-derived PSD16/PSB32 и 8288 ROI, публичный Escape после native first-write, byte-exact Save Project/History до и после искусственного late-result; strict offline receipts/негативные тесты. [PR #256](https://github.com/zeter1/ZeTer-Photo-Editor/pull/256) → [main 3bb9b50](https://github.com/zeter1/ZeTer-Photo-Editor/commit/3bb9b509a0c4c9d641592563865137e4735414d3); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39120399943), [PR genuine-photo success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39120399916), [exact-main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39120673676), [exact-main genuine-photo success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39120673650). Production и версия не менялись; completed Worker/preview race и полная 037C ещё OPEN. [План](task/037c3b-2b-3a-photo-escape-mid-kernel.md).


## 1.46.2 — 2026-10-18

### 2026-10-18 — Исправлено закрытие документа при ожидающем native Content-Aware Fill (037C-3b-2b/2)

- Исправлено: `closeDocumentTab` отзывает незавершённую native Content-Aware Fill до удаления активной сессии, освобождая raster persistence lease, и затем продолжает обычную проверку неотменяемых операций. Отказ пользователя от закрытия не отменяет заливку.
- Добавлено: регрессионные Node-проверки жизненного цикла close/cancel/dirty-confirm/inactive tab/non-cancellable edit; отдельный Chromium `file://` photo gate для PSD16/PSB32 после подтверждённой реальной записи пикселя внутри Worker, публичный крестик вкладки и проверка проигнорированного синтетического позднего ответа.
- Проверено: generated bundle/version parity, Node unit tests, Chromium `file://`, `git diff --check`, genuine-photo PSD16/PSB32 post-write close в [PR #253](https://github.com/zeter1/ZeTer-Photo-Editor/pull/253); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39116653877), [PR photo success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39116653964). PR слит в [main 4117247](https://github.com/zeter1/ZeTer-Photo-Editor/commit/411724794082df2f34f5d066fd3cd55828b1646d); [exact-main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39116891608), [exact-main photo CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39116891506).
- Ограничение: оригинал после закрытия не существует для повторного byte-exact сравнения; сохранение оставшейся вкладки и её History проверяются через публичный Save Project. Photoshop-authored parity, memory peak и полная 037C остаются OPEN. [План](task/037c3b-2b-2-photo-close-mid-kernel.md).

## 1.46.1 — 2026-10-18

### 2026-10-18 — Проверена отмена real-photo Worker после записи пикселя внутри native ядра (037C-3b-2b/1)

- Добавлено: отдельная opt-in test-only Chromium `file://` проверка двух independently pinned photo-derived PSD16/PSB32, где реальный native Worker записывает как минимум один пиксель, затем удерживается тестовым kernel probe до публичного переключения вкладки и принудительного `terminate()`.
- Проверено: через публичный File → Save Project полные native tiles и две History не меняются; искусственный поздний ответ после отмены игнорируется. Strict JSON verifier отклоняет поддельный pre-kernel/metadata/no-publication receipt. Production Worker, bundle, runtime и версия не изменены.
- Проверено: [PR #252](https://github.com/zeter1/ZeTer-Photo-Editor/pull/252) → [15721fe](https://github.com/zeter1/ZeTer-Photo-Editor/commit/15721fe5e87b6ab63aa67d5d5de25575badf7670), [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39113284685), [PR genuine-photo CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39113284680), [exact-main photo CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39113526445), [exact-main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39113593888).
- Ограничения: этот gate доказывает начало native вычисления до отмены, а не завершение всего ядра; поздний ответ инъецирован искусственно. `close`, explicit cancel, stale-generation/real late-completion и memory-cap, Photoshop-authored PSD/ICC/RAW/Stage 003 остаются OPEN. [Остаток](task/037c3b-2b-real-photo-mid-kernel.md).

### 2026-10-18 — Проверена отмена real-photo native Worker на переключении вкладки (037C-3b-2a)

- Добавлено: opt-in test-only Chromium `file://` сценарий с настоящими frozen PSD16/PSB32: публичное переключение вкладки после handshake и перехвата native job (8288 ROI), остановка Worker и инъекция позднего сообщения.
- Проверено: сохранённые через публичный Save Project native tiles byte-exact неизменны, History двух вкладок не содержит старую заливку; отдельные fail-closed JSON receipts и unit-test отрицательные случаи.
- Проверено: [PR CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39111656278), [PR photo CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39111656280), [точный main CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39111881316), [точный main photo CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/39111881348) — success; [PR #251](https://github.com/zeter1/ZeTer-Photo-Editor/pull/251) слит как [1d4d376](https://github.com/zeter1/ZeTer-Photo-Editor/commit/1d4d37664905f7bd3d25523d18d7c251e11fb4fb).
- Ограничения проверки: отправка Worker намеренно задержана **перед** выполнением ядра. Это не реальный mid-kernel photo cancel и не доказательство memory cap/Adobe parity. Production/runtime и версия 1.46.1 без изменений. [Следующая задача](task/037c3b-2a-real-photo-switch-late.md).

### 2026-10-15 — Зафиксированы независимые real-photo byte pins и двойная CI-проверка (037B2b-2i)

- Добавлено: постоянный reviewed manifest с SHA-256 оригинального CC0 JPEG, RGBA8 и четырёх native RGB16/Float32 clean/damaged references, независимо пересчитанных по реальным пикселям.
- Добавлено: отдельная test-only Python/Pillow проверка исходного MPO frame 0, EXIF Orientation=1, EXIF Photo ColorSpace=sRGB, отсутствия embedded ICC, точного RGBA8 и native LE words без JS-кодека.
- Изменено: `real-photo-intake` GitHub Actions отклоняет изменённый исходник/decoder/native pin по двум независимым проверкам и публикует read-only JSON evidence; генерация кандидата больше не считается достаточной.
- Проверено: локальная независимая сверка exact main photo artifact #11990253339, Pillow/OpenCV 0 расхождений по RGB, 6 совпавших SHA-256, connected ROI 8288. [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38771493344), [PR real-photo intake success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38771494329), [точный main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38771946582), [main real-photo intake success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38771945835); [PR #243](https://github.com/zeter1/ZeTer-Photo-Editor/pull/243) слит в [531b384c](https://github.com/zeter1/ZeTer-Photo-Editor/commit/531b384c23e4137ed39bad5c94204dead2d03a29).
- Ограничения проверки: профиль не встроен (режим assumed-sRGB согласно EXIF), 16/32-bit derived from 8-bit, не проверены Adobe parity, настоящий browser photo benchmark, ICC-калибровка и реальная память Worker. Production/runtime и версия 1.46.1 без изменений. [Задачи](task/037b2b-2i-reviewed-real-photo-pins.md).

### 2026-10-15 — Получен подлинный CC0 original и проверены native fixture candidate SHA-256 (037B2b-2h)

- Исправлено: test-only JPEG admission допускает 434-байтовый MPO trailer **только** у SHA-1-pinned Commons original с фиксированным размером/позицией EOI; произвольные дополнительные байты отклоняются. Pillow-декодер читает primary frame 0 у подлинного MPO, не изменяя запрет на неподтверждённые источники.
- Добавлено: отдельный GitHub Actions PR/manual/main workflow для HTTPS/JPEG/SHA-1 acquisition → Pillow 12.0.0 RGBA8 → независимая Python SHA-256 сверка → временный artifact с JSON и оригинальными байтами, плюс offline регрессии на поддельный JPEG trailer.
- Проверено: [реальный CI intake success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38767164287), artifact `11989382184`; source SHA-256 candidate `dd01cf047c9b2b7a635e29c68a52c5585d7b346f4f99713f79968ea1ea4348b8`, RGBA8 candidate `d1aa01e37ee9944099db871be53f9d30fd00bdd12ead94ba4e09f1dd765b1641`. Независимый локальный OpenCV 4.13.0/контейнер Pillow 12.3.0 подтвердил 0 отличий RGB и тот же RGBA8 хеш после скачивания artifact. [Подробный handoff](task/037b2b-2h-github-real-photo-intake.md).
- Ограничения проверки: оригинальный MPO имеет EXIF Orientation=1 без встроенного ICC, цвет рассматривается как assumed sRGB согласно карточке Commons; внешнее долговечное pinned review и Photoshop/Chromium photo benchmark ещё не выполнены. [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38767842768), [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38768459017) и [main genuine CC0 intake success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38768459211); [PR #242](https://github.com/zeter1/ZeTer-Photo-Editor/pull/242) слит в `75da6c86`.  Production/runtime и версия не менялись.

### 2026-10-15 — Целостность записи оригинального CC0 JPEG при сбое I/O (037B2b-2g)

- Исправлено: test-only загрузчик JPEG использует эксклюзивную запись со сбросом на диск и откатом собственного нового inode при partial write/fsync failure; не удаляет чужой заменивший файл.
- Добавлено: 5 offline-регрессий на точность байтов, существующий путь/symlink, обрыв записи, ошибку синхронизации и подмену имени во время отката.
- Проверено: локально 5/5 Node; [PR #241](https://github.com/zeter1/ZeTer-Photo-Editor/pull/241) → [61247d0](https://github.com/zeter1/ZeTer-Photo-Editor/commit/61247d0ee49f706ef9308ac953ec7b1da16e487d); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38759811494) (attempt 2) — 1288 Node, сборка, настоящий Chromium file://, JSON/профили, diff hygiene. Первая попытка имела DevTools launch timeout; на второй smoke успешен. [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38760636543) для 8ca8378 — все 18 шагов. Подлинный CC0 JPEG не получен; независимые ICC/EXIF/лицензия и качество не подтверждены. Production/runtime и номер версии не менялись.

### 2026-10-15 — Откат неполной пары RGBA8/JSON при ошибке Pillow-декодирования (037B2b-2f)

- Исправлено: test-only декодер удаляет собственные новые RGBA8 и JSON при исключении публикации; удерживает дескрипторы до конца отката и проверяет идентичность файлов (device/inode), чтобы не удалить чужую замену.
- Исправлено: CLI не разыменовывает конечную символьную ссылку при выборе нового выходного файла; занятый путь и dangling symlink отвергаются.
- Добавлено: регрессии partial JSON write, late collision, inode replacement, исходно занятого результата и dangling symlink.
- Проверено: [PR #240](https://github.com/zeter1/ZeTer-Photo-Editor/pull/240) слит в [b807ff9](https://github.com/zeter1/ZeTer-Photo-Editor/commit/b807ff9e7333564133f7ad81d53b68aa5fde3c88); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38756842339) — сборка/Node/Pillow, Chromium `file://`, diff hygiene. Exact-main CI проверяется отдельно. Подлинный JPEG и внешняя Photoshop-проверка отсутствуют; production runtime и версия не менялись.

### 2026-10-15 — Независимое стороннее чтение native PSD16/PSB32 (037B2b-3h)

- Добавлено: test-only `tools/verify-real-photo-psd-external.py` с закреплённым `psd-tools==1.19.0`; отдельно проверяются исходные 16/32-битные RGBA-слова одного слоя и merged composite без 8-bit preview, с обязательными native/file SHA-256.
- Добавлено: отрицательные Node-тесты на неверные хеши, размеры, формат и переподписанный повреждённый merged-канал; CI устанавливает сторонний decoder и требует успешной проверки.
- Проверено: [PR #238](https://github.com/zeter1/ZeTer-Photo-Editor/pull/238) → [3571c03](https://github.com/zeter1/ZeTer-Photo-Editor/commit/3571c030e2728ced97d652c7521570b7bc83b72a); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38742025006) — сборка/Node, настоящий Chromium `file://`, JSON, профили, diff hygiene. [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38742595798) для коммита [b3923e6](https://github.com/zeter1/ZeTer-Photo-Editor/commit/b3923e6a15ce7fd5af7379bfa1de9ca8526bea70).
- Ограничения проверки: только синтетический суррогат; подлинный CC0 JPEG, независимая ICC/EXIF review, PSD/PSB real-photo parity, Adobe-authored goldens и Chromium photo benchmark ещё открыты. Production и версия 1.46.1 не менялись.

### 2026-10-15 — Ужесточена JS-проверка метаданных слоя сохранённых PSD16/PSB32 (037B2b-3g)

- Добавлено: test-only бинарная проверка native one-layer envelope до `decodePsd`, включая флаги, маску, режим смешивания, Pascal/Unicode имена и дополнительные tagged blocks.
- Добавлено: отрицательные проверки PSD16 и PSB32 для metadata-only подмены с новым file SHA-256 при сохранённых native RGBA пикселях.
- Проверено: [PR #237](https://github.com/zeter1/ZeTer-Photo-Editor/pull/237) → [7522747](https://github.com/zeter1/ZeTer-Photo-Editor/commit/75227473498a79b411b71eb8407b6e87202025d3); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38737045824) и [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38737509166) — сборка, Node, Chromium `file://`, JSON-профили и diff hygiene.
- Ограничения: настоящий CC0 фотоисточник, сторонняя Adobe/PSD проверка и Chromium real-photo benchmark по-прежнему открыты. Production/runtime и версия 1.46.1 не изменены.

### 2026-10-15 — Усилена JS-проверка сохранённых PSD16/PSB32 на скрытые Color Mode/ICC (037B2b-3f)

- Исправлено: test-only `verifyPhotoDefectDocument` и `verifyPhotoDefectArtifactSet` не допускают непустые секции Color Mode Data или Image Resources; native RGBA word hashes сами по себе не гарантируют одинаковой цветовой интерпретации.
- Добавлено: отрицательные тесты двух форматов с внедрением Color Mode/8BIM ICC resource и переподписью file SHA-256 при неизменённых native пикселях.
- Проверено: [PR #236](https://github.com/zeter1/ZeTer-Photo-Editor/pull/236) → [51e87e2](https://github.com/zeter1/ZeTer-Photo-Editor/commit/51e87e2e47c29c54406c50d1f662125188d5b54c); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38731725562) и [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38732120517). Сборка, Node и Chromium `file://`, JSON/профили, diff hygiene.
- Ограничения: без нового настоящего JPEG/ICC review, Photoshop goldens, Chromium photo quality и без изменений production runtime/версии.

### 2026-10-15 — Защита pinned PSD16/PSB32 от скрытых цветовых ресурсов (037B2b-3e)

- Исправлено: test-only Python/std-lib native reader проверяет пустоту Color Mode Data и Image Resources для строго определённых однослойных ZeTer PSD16/PSB32; ICC-подмена не должна считаться эквивалентной при тех же RGBA hashes.
- Добавлено: отрицательные PSD16/PSB32 тесты с дополнительным color-mode payload и 8BIM/1039 ICC resource, без изменений native layer/merged pixels.
- Проверено: [PR #235](https://github.com/zeter1/ZeTer-Photo-Editor/pull/235) → [ce2e029](https://github.com/zeter1/ZeTer-Photo-Editor/commit/ce2e02931c08f58c6dae70dfa5bc669a041d5e85); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38729586823) и [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38730012860). Полная сборка/Node/Python, Chromium `file://`, JSON-профили, diff hygiene.
- Ограничения: это не внешний PSD/PSB decoder, не реальный JPEG/ICC review и не Photoshop goldens. Production runtime и версия 1.46.1 без изменений.

### 2026-10-15 — Независимая Python-проверка сохранённых native PSD16/PSB32 (проходка 037B2b-3c)

- Добавлено: test-only Python/std-lib разбор сохранённого PSD16/PSB32 с отдельной проверкой полного native RGBA слоя и merged-композита относительно независимо закреплённого SHA-256, без вызова ZeTer JavaScript-кодека.
- Добавлено: отрицательные Node-регрессии на подмену layer/merged bytes, неверные hashes, размеры, формат, сжатие и повреждение длины файла; строгое ограничение размера входа.
- Проверено: [PR #233](https://github.com/zeter1/ZeTer-Photo-Editor/pull/233) → [7cc4459](https://github.com/zeter1/ZeTer-Photo-Editor/commit/7cc4459b787f66a2590ae82d2ab4edb76f685867); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38724278629), [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38724736301) — полная сборка/Node/Python, Chromium `file://`, JSON/profiles, diff hygiene.
- Ограничения: синтетический источник; это не полноценный внешний Photoshop decoder, не реальная фотография, не ICC/EXIF review и не браузерное измерение качества. Production runtime и версия 1.46.1 не изменены.

### 2026-10-15 — Ужесточена проверка EXIF исходного JPEG перед офлайн-декодированием

- Исправлено: test-only декодер Pillow теперь самостоятельно читает исходный EXIF APP1/TIFF IFD0 Orientation и отклоняет расхождение с `Image.getexif()` до записи RGBA8 и JSON evidence.
- Добавлено: bounded-разбор little/big endian TIFF, проверка дублирующихся APP1/Orientation, повреждённых IFD0, неверных типов и значений; отдельные негативные тесты с синтетическими JPEG.
- Проверено: [PR #232](https://github.com/zeter1/ZeTer-Photo-Editor/pull/232) → [`6d58f6b`](https://github.com/zeter1/ZeTer-Photo-Editor/commit/6d58f6b8eb5280d5ece6b5f88415146319b1139e); [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38708933494), [точный main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38709327930) — сборка, Node/Python, Chromium `file://`, JSON/profiles, diff hygiene.
- Ограничения проверки: эта проходка не получает настоящие CC0 байты и не подтверждает ICC/color fidelity, Adobe-совместимость либо Chromium photo quality. Production runtime и версия 1.46.1 не изменены.

### 2026-10-15 — Подготовлено офлайн-декодирование реального JPEG с EXIF и ICC для проверки Content-Aware Fill

- Добавлено: test-only Python/Pillow декодирование строго документированного CC0 JPEG в непрозрачный RGBA8 с проверкой исходного SHA-1, размеров, EXIF orientation и явной embedded ICC → sRGB конверсией через ImageCms; метаданные decoder/LCMS и кандидатные SHA-256 выводятся отдельно, не объявляются независимо закреплёнными.
- Проверено: синтетические EXIF/ICC, мутация исходного SHA-1, защита от перезаписи, неверная геометрия; [PR #229 CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38700917933) — сборка, Node/Python tests (Pillow 12.0.0), Chromium `file://`, JSON artifacts, профили и diff hygiene.
- Документация: следующая задача 037B2b-2b — настоящие JPEG-байты и независимая ICC/EXIF/asset/decoded/native hash-рецензия; далее PSD16/PSB32 и Chromium 037C.
- Ограничения проверки: в репозитории пока нет genuine JPEG или reviewed pins; внешняя Photoshop-совместимость, true 16/32-bit исходник и photo quality не доказаны. Production runtime и версия 1.46.1 не менялись.


### 2026-10-14 — Добавлен строгий входной контроль JPEG для будущего real-photo benchmark

- Добавлено: test-only `tools/real-photo-source-integrity.mjs` с JPEG SOF/scan header geometry, сверкой исторического SHA-1 источника и fail-closed pinned SHA-256 исходных JPEG bytes. Локальный CLI печатает SHA-256 только после предварительных структурных проверок.
- Добавлено: независимая проверка SHA-256 декодированных RGBA8 пикселей с геометрией и opacity; negative matrix в `tests/real-photo-source-integrity.test.mjs`.
- Документация: в `task/037`, `task/NEXT.md` и `tests/fixtures/real-photo/README.md` оставлены точные условия для 037B2/037C.
- Проверено: [PR #224](https://github.com/zeter1/ZeTer-Photo-Editor/pull/224) → [8fa7b12](https://github.com/zeter1/ZeTer-Photo-Editor/commit/8fa7b12719a07ac92fd5af533c799a91fa0696c0), [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38593642014). Полный `npm run check`, Chromium `file://`, JSON artifacts, профили и diff hygiene — success. Exact-code main CI после handoff ожидается.
- Ограничения проверки: JPEG энтропия/ICC/EXIF и реальная фотография этим scanner не проверяются. Source asset SHA-256 ещё не pinned, native reference/PSD/PSB и Chromium real-photo benchmark не созданы. Production runtime и версия не менялись.


### 2026-10-14 — Подготовлен независимый попиксельный native эталон качества для реальной фотографии

- Добавлено: test-only `tools/real-photo-native-quality.mjs` с отдельным per-pixel known-clean reference для Uint16/Float32, контроль SHA-256 канонических native LE words и MAE/RMSE без 8-битного Canvas.
- Проверяется: неизменность alpha/outside-selection на уровне native words, независимость reference/snapshots, корректность frozen selection и защита от недостоверных данных; отдельные негативные unit-тесты.
- Документация: CC0 кандидат реальной фотографии и невыполненные подготовительные шаги в `task/037` и `tests/fixtures/real-photo/`.
- Проверено: локально 5/5 `node --test tests/real-photo-native-quality.test.mjs`; [PR #223](https://github.com/zeter1/ZeTer-Photo-Editor/pull/223) → [27a6adb](https://github.com/zeter1/ZeTer-Photo-Editor/commit/27a6adb830797d3258bc640ffe09dd89c3ef92b8), [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38586323259), [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38586743806). `npm run check`, Chromium `file://` smoke, profiles/artifacts, generated parity, diff hygiene — success. Это не браузерный benchmark на фотографии.
- Ограничения проверки: оригинальные байты фотографии и SHA-256 ещё не закреплены; реальное Chromium/Photoshop сравнение не проводилось; production runtime и версия 1.46.1 не менялись. 037 и P0 002 открыты.

### 2026-10-14 — Устранена гонка модального окна восстановления в Chromium smoke

- Исправлено: после последовательных `Page.reload` UI-тест ждёт завершения асинхронного IndexedDB recovery scan по `data-app-ready=true` вместо фиксированных 400 мс. Реальную recovery-modal обрабатывает штатной кнопкой «Начать новый проект» и закрывает только соответствующий draft «Новый документ».
- Добавлено: реальный `file://` Chromium smoke с тремя перезагрузками, задержкой IndexedDB success callback на 550 мс, проверкой восстановления и удалением только тестового ключа; отдельные Node-регрессии задержанного/пустого скана, ошибки bootstrap и посторонней модалки.
- Проверено: [PR #219](https://github.com/zeter1/ZeTer-Photo-Editor/pull/219) → squash `66f41e6`, [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38563696598) и [точный main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38564063538). `npm run check`, generated parity, настоящий Chromium `file://`, JSON/profiles и diff hygiene — success.
- Ограничения: только тестовый harness, production recovery/controller, пиксельное ядро редактора и версия `1.46.1` не менялись; [002](task/002-psd-compatibility-corpus.md) и [003](task/003-tiled-content-aware.md) остаются открытыми.

### 2026-10-14 — Измерено native качество на сложном связанном выделении

- Добавлено: отдельный тестовый oracle для оценки MAE/RMSE и максимальной абсолютной ошибки RGB16 и CMYKA Float32 относительно известного чистого фона на 8288 выбранных пикселях двух островов, соединённых диагональным коридором. Оценка делается по исходным native каналам без 8-битного предпросмотра или повторного использования inpaint-алгоритма.
- Изменено: `tools/profile-complex-roi.mjs` теперь фиксирует baseline/repaired quality и требует улучшения, сохраняя проверку точного результата настоящего Node Worker. Запрещены скрытая правка невыделенных пикселей/alpha, некорректные индексы и нечисловые значения; добавлены новые регрессионные тесты.
- Проверено: [PR #218](https://github.com/zeter1/ZeTer-Photo-Editor/pull/218), [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38545340603), squash `8208ab9`.
- Ограничения: изменения только в диагностике/tests/task; пользовательский runtime и версия `1.46.1` не менялись. Это синтетический Node reference, не Chromium wide ROI, не Adobe-authored golden и не peak RSS измерение.

### 2026-10-14 — Добавлен браузерный эталон качества native Content-Aware Fill на синтетическом дефекте

- В действующем Chromium `file://` сценарии PSD16/PSB32 теперь измеряется ошибка восстановления заданного дефекта 5×5 относительно известного чистого фона: native Uint16/Float32 MAE и RMSE по сохранённым тайлам, а не 8-битному Canvas preview.
- Для первой Fill, Redo, отмены посреди Worker-ядра, повтора Fill, Undo и финального Redo фиксируются и сверяются метрики; вложенные quality values валидируются при создании JSON-артефакта и независимом CI-чтении. Добавлены тесты повреждённых native-байтов, перекрытых тайлов, nonfinite Float32 и ложных CI scores.
- Проверено: [PR #217](https://github.com/zeter1/ZeTer-Photo-Editor/pull/217) → squash `685d178`, [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38542625807) и [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38543002186).
- Ограничения: тестовый harness, **без** изменения пользовательского runtime и номера приложения. Эталон создан ZeTer и касается только постоянного фона, не Photoshop-authored PSD/PSB, естественной текстуры или настоящего operation-wide пика памяти.


### 2026-10-14 — Усилена проверка точности 16/32-битного заполнения в Chromium

- Добавлен тестовый oracle для послойного сравнения native-байтов всех изменённых тайлов с фактическими frozen индексами выделения, переданными реальному Worker. Невыделенные пиксели нельзя незаметно менять даже внутри изменённого тайла.
- Браузерный `file://` сценарий PSD16/PSB32 проверяет Fill/Redo, прерванную операцию, повторную Fill и Undo/Redo на точность native words. Добавлены отрицательные unit-регрессии на повреждения данных и геометрии тайлов.
- Проверено: [PR #216](https://github.com/zeter1/ZeTer-Photo-Editor/pull/216), [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38538156947) и [точный main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38538532002), squash `f3d1336`.
- Ограничение: тестовый harness, без изменения production runtime и без повышения версии приложения; контроль допустимой области записи не подтверждает Photoshop-качество восстановления и не заменяет внешний high-depth corpus.

### 2026-10-14 — Проверка длительности браузерных диагностических сценариев

- Исправлено: проверка тестового Chromium PSD16/PSB32 отчёта сверяет все итоговые `durationsMs` с наблюдаемыми отметками milestone; неверный JSON не может выдавать произвольную длительность отмены, повтора, Preview или Undo/Redo.
- Добавлены регрессии подменённых значений, неверных типов, недостающих/лишних длительностей и нулевых интервалов. Отсутствующая пара событий обязана иметь `null`.
- Проверено: [PR #214](https://github.com/zeter1/ZeTer-Photo-Editor/pull/214), [PR CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38531032892) и [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38531246576) для squash `98ea308`; Node tests, browser `file://` PSD16/PSB32, JSON verifier, профили и diff hygiene — success.
- Ограничения: изменение затрагивает только тестовую диагностику, не production runtime. Измерения времени ядра Worker, Worker→PID и точного operation RAM peak не заявляются; внешние Photoshop-authored PSD/PSB остаются отдельной незавершённой задачей.

### 2026-10-14 — Уточнены пропуски наблюдения CDP Worker targets

- Исправлено: тестовый browser Worker census больше не выдаёт последний успешный `Target.getTargets` за подтверждённую видимость на финише при последующих отказах. После пропущенного снимка переходы появления/пропажи targets остаются неизвестными, а не ошибочно вычисляются между несоседними снимками.
- Добавлено: `snapshotCoverage` для Worker target IDs, отдельные флаги успешных Target polls и безопасный `invalid-phase` fallback, не прерывающий независимый мониторинг PID/`/proc` и renderer heap; четыре новые Node-регрессии.
- Проверено: `npm run check`, generated parity, настоящий Chromium `file://` PSD16/PSB32, JSON artifacts, профили и diff hygiene — [PR #212 CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38527401333) и [exact-code main CI success](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38527667389) после squash `88ede195`.
- Ограничения: изменения только в тестовой диагностике; ни Worker→PID mapping, ни exit, ни настоящий operation-wide RAM peak не доказаны. Независимые Adobe Photoshop high-depth golden по-прежнему требуются.


### 2026-10-14 — Уточнена наблюдаемость PID при browser Worker cancel→retry

- Исправлено: тестовый Chromium memory-профайлер больше не принимает прежнюю Linux PID+starttime видимость за факт последнего снимка, если финальный `/proc` недоступен; неопределённое состояние явно равно `null`.
- Добавлено: независимый per-snapshot coverage для CDP PID membership и Linux identity, в том числе разрывы, пропущенные milestone и соседние подтверждённые переходы. PID churn не вычисляется сквозь неизвестный интервал.
- Проверено: unit-регрессии, `npm run check`, реальный Chromium `file://` PSD16/PSB32, JSON и профили в [PR CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38525012524) и [exact-code main CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38525286762) — success. Это не делает RSS настоящим operation peak и не привязывает Worker к PID.


### 2026-10-11 — Ограничено общее число обходов больших выделений при Content-Aware Fill

- Исправлено: oversized ROI planner считает общий бюджет до 4 194 304 посещений/probes для повторных tile/stripe и bounded runs plans; при исчерпании выдаёт безопасный RangeError до чтения тайлов и без публикации результата.
- Сохранено: native RGB16/CMYKA32 точность, исходные private tile payloads, отмена кооперативной задачи и независимость Node Worker. Обычный single-ROI путь не затронут.
- Проверки: новые adversarial sync/cooperative/Worker тесты и существующий набор native parity; CI и релизный gate отслеживаются в `task/023-planner-total-budget.md`.
- Ограничения: это лимит счётных операций, не гарантия wall-clock времени или true browser peak RSS. Сложные выделения могут теперь отвергаться раньше; Adobe Photoshop high-depth corpus и общие Stage 002/003 остаются открытыми.

## 1.46.0 — предыдущая версия (2026-10-11)

**Причина и результат:** Добавлены проверки памяти Chromium для оценки ресурсоёмких сценариев. Измерение конкретного процесса не означает гарантию потребления памяти на всех документах.

### 2026-10-11 — Диагностика памяти Chromium RSS в тестовом сценарии

- Добавлено: информационные Linux `/proc/PID/status` VmRSS и VmHWM для CDP-списка процессов при реальном `file://` Content-Aware Fill/Undo/Redo; метрики отделены от renderer JS heap и CDP privateMemory.
- Проверка: unit-тесты отказа при неполных/исчезнувших PID, правильных значений и сохранения доступных CDP метрик. CI/merge отслеживаются в `task/019-browser-linux-rss.md`.
- Ограничения: sampled aggregate RSS и per-PID HWM — не атомарный peak всей операции, не GPU и не отдельный Worker. Production source и версия приложения не меняются.


### 2026-10-11 — Регрессии большого PSB32 и отмены ожидающего Worker (тестовая проходка 009)

- Добавлена синтетическая 1025×1025 PSB32 Float32 фикстура и Node-проверка точности little-endian каналов после декодирования и адаптивного tiled v2.
- Дополнен сценарий Chromium `file://`: импорт PSB32 через UI, Save Project, Content-Aware Fill в реальном Worker, canvas preview, Undo/Redo; отдельная гонка отмены задержанного ответа после реальной обработки Worker и блокировки слоя, без второго commit и изменения native samples.
- Ограничения: синтетический ZeTer writer — не независимый Adobe golden, delayed reply — не CPU-bound kernel cancellation, CDP samples — не peak RAM. Выполнение CI/merge отслеживается в `task/009-large-psb32-worker-cancellation.md`.


### 2026-10-11T15:05:24+03:00 — Переключатель языка только в начале README

- Исправлено: в русском и английском README оставлен один переключатель языка перед заголовком; повтор из контактов удалён.
- Сохранено: все контакты и остальной текст README, код и поведение приложения.
- Проверено: точное сравнение с исходным текстом после удаления повтора и переноса верхнего переключателя; `git diff --check`.

### 2026-10-11 — Разреженные native Content-Aware выделения на более чем 256 тайлах

- Реализовано: ранее искусственный предел 256 занятых tiles заменён безопасным per-cell fragment plan для больших разреженных выделений, с контролем числа tiles источника и суммарного `maxLayerPixels` перед чтением.
- Сохранено: глобальный запрет selected donors, native byte precision, атомарная запись и cancellation; group-merge исторического алгоритма остаётся только для не более 256 cells.
- Регрессии: 512 occupied cells, RGB16 sync/cooperative/Node Worker, Float32 CMYKA, budget rejection, отмена и неизменность входа. [PR #186](https://github.com/zeter1/ZeTer-Photo-Editor/pull/186), [точный main CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38136526958).
- Не закрыто: плотные connected ROI, production Photoshop PSD16/PSB32 golden и browser peak RAM; общая Stage 003 продолжается.

### 2026-10-11T14:07:44+03:00 — Все контакты разработчика в README

- Добавлено: Facebook, VK, Instagram, TenChat, X, Threads, OK и Telegram-группа «обо мне, проекты и чат».
- Документация: русский README и отдельный английский README_EN.md; адреса видны целиком; сохранены Email, личный Telegram и LinkedIn.

### 2026-10-11 — Широкие связные области Content-Aware Fill

- Добавлено: при превышении бюджета общего прямоугольника широкие разреженные связные выделения разбиваются на ограниченные native ROI по занятым tiles; общий бюджет площади остаётся жёстким.
- Исправлено: все пиксели исходного выделения исключены из доноров и PatchMatch-контекста соседних областей, даже если предыдущий фрагмент уже обработан.
- Сохранено: точность RGB16/Float32 CMYK, неизменность исходных tiles, атомарная публикация и отмена в cooperative fallback.
- Регрессии: связная диагональ через tiles, exact sync / Node Worker / cooperative parity, исчерпание бюджета и отмена.
- Ограничения проверки: разбивка не гарантирует успех всех широких выделений; при превышении суммарного ROI лимита выполняется безопасный отказ (порог 256 для разреженных tiles снят последующей проходкой). Adobe-authored corpus, browser peak RAM и полная Photoshop-совместимость остаются открытыми.

## 1.45.10 — предыдущая версия (2026-10-11)

### 2026-10-11 — Диагностика точности native Content-Aware Worker (инструменты и тесты)

- Добавлено: самостоятельное профилирование synthetic RGB16 и CMYKA Float32 с реальным Node Worker, immutable native tile bytes и точной синхронной сверкой.
- Проверяется: одноразовая фиксация выделения, ровно один изменённый пиксель, JSON-время и process-wide memory snapshots, изолированные процессы, тестирование CLI; CI печатает 8 MiB baseline.
- Ограничение: это не лицензированные Photoshop-authored PSD/PSB, не браузерный `file://` Undo/Redo или пиковой памяти Worker; поддержка широких связных ROI всё ещё не завершена.

### 2026-10-11T12:14:05+03:00 — Понятный вход в проект для пользователей и разработчиков

- Изменено: в README добавлены назначение, скачивание исходников, первые шаги, требования и ссылки на техническую документацию.
- Уточнено: локальный запуск, установка AI-моделей, сохранение проектов и ограничения сложных Photoshop-документов.

### 2026-10-11 — ZeTer 1.45.10: проверка целостности ответа tiled Worker

- Исправлено: результат отдельного Content-Aware Worker проверяется до создания high-depth preview и публикации истории. Неверные счётчики, геометрия tile, модель, глубина, alpha metadata и изменения donor tiles вне выделения отклоняются без повторной заливки.
- Добавлено: негативные регрессии для некорректных сообщений Worker и подтверждение неизменности исходного CMYKA Float32 source.
- Ограничения проверки: контроль не доказывает пиксельную корректность внутри выбранного tile; широкий связный ROI, внешний лицензированный Adobe PSD16/PSB32 corpus и полноценный браузерный profiling ещё не завершены.

## 1.45.9 — предыдущая версия

### 2026-10-11 — ZeTer 1.45.9: защита асинхронного tiled-превью от устаревшего источника

- Native tiled mutations проверяют exact identity highDepthSource во время построения RGBA8 preview и после PNG-кодирования; более старая операция не перезаписывает новый source того же слоя.
- Отмена из caller continuation или замена source прерывает преобразование тайлов до PNG-кодирования. Три регрессии покрывают обе фазы и отмену.
- Stage 003 и 002 остаются открыты: широкий связный ROI, независимый лицензированный Photoshop PSD16/PSB32 corpus и реальные браузерные memory/Undo проверки.

## 1.45.8 — предыдущая версия

### 2026-10-11 — ZeTer 1.45.8: прерываемое RGBA8-превью native tiled слоёв

- Исправлено: построение RGBA8-превью после tiled high-depth/CMYK обработки отдаёт управление между парами тайлов, не удерживая главный поток до завершения всех tile conversions.
- Безопасность: для Content-Aware Fill отмена или потеря владельца во время преобразования отбрасывает приватный canvas и не публикует частичный PNG, source или историю.
- Добавлено: детерминированные тесты RGB16 / Float32 CMYKA, порядка обработки тайлов, отмены, смены документа и успешной публикации.
- Ограничения проверки: PNG-кодирование по-прежнему синхронно в браузере; очень широкие connected ROI, лицензированный Photoshop PSD16/PSB32 corpus и реальный браузерный RAM/Undo профиль остаются в очереди.


### 2026-10-11 — ZeTer 1.45.7: отменяемая запись native tiled ROI

- Исправлено: native Content-Aware fallback отдаёт управление при записи большого ROI; изменения остаются приватными до commit. Отмена не меняет уже загруженные tiles, dirty flags и preview.
- Совместимость: синхронный Worker/Node и cooperative fallback используют общий алгоритм и сохраняют native RGB16 / Float32 CMYKA samples.
- Добавлено: регрессии прямого working set и отмены внутри ROI write.
- Ограничения: wide connected ROI, chunked RGBA8 preview, независимые Photoshop-authored PSD16/PSB32 и реальные Chromium file:// memory/Undo замеры остаются открытыми.

### 2026-10-11 — Stage 003: прерываемое чтение native tiled ROI

- Добавлено: общий row-copy iterator для синхронного `readRegion` и отменяемого `readRegionCooperative`. При недоступном Worker main-thread fallback отдаёт управление через каждые 32 768 пикселей большого ROI и отбрасывает частный буфер при отмене без изменения исходных tiles.
- Добавлено: регрессии RGB16 и Float32 CMYKA на byte-exact sync/cooperative parity и отмену в середине чтения, плюс проверка отмены внутри inpaint kernel после read checkpoints.
- Ограничения: `writeRegion`, oversized connected ROI, chunked RGBA8 preview и независимый лицензированный Photoshop-authored PSD/PSB corpus с browser memory/Undo всё ещё открыты.
- Проверено: [PR #177](https://github.com/zeter1/ZeTer-Photo-Editor/pull/177) слит в `main` (`bff5a5ac609733a32e93513672bd21c6064b8fa1`); [PR CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38122773381) и [exact main push CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38122815550) — **success**.


### 2026-10-11 — Диагностический профиль native tiled readRegion/writeRegion

- Добавлено: автономный Node-профилировщик `tools/profile-tiled-region-io.mjs` с отдельными процессами RGB16 и CMYKA Float32 и замерами фаз `readRegion`, `writeRegion`, `serialize`, текущей памяти и общего process high-water RSS.
- Добавлено: регрессия `tests/tiled-region-io-profile.test.mjs` проверяет точность samples в ROI на границах tiles, единичное изменение, исходные неизменные payloads и запрет некорректных CLI-параметров.
- Проверено: [PR #176](https://github.com/zeter1/ZeTer-Photo-Editor/pull/176) слит (squash `b56ad540e5f7876230db0fa47bc532583a960aea`), [точный `main` push CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38122037274) завершился **success**: Node tests, generated-bundle parity, Chromium `file://` smoke и diff hygiene.
- Ограничения проверки: метрики информационные; синтетические native tiles и Node не заменяют реальные Adobe PSD16/PSB32, Chromium `file://`, Worker memory или прерываемые tiled операции. Runtime/версия 1.45.6 не меняются.

### 2026-10-11 — ZeTer 1.45.6: прерываемая сериализация native Content-Aware tiles

- Исправлено: при недоступном браузерном Worker cooperative fallback теперь делает checkpoint между группами изменённых high-depth/CMYK tiles на этапе кодирования перед окончательной публикацией. Отмена отбрасывает даже уже подготовленные приватные tile payloads и возвращает исходный документ без частичной записи.
- Совместимость: синхронный Node/Worker путь использует тот же порядок сериализации, unchanged tiles сохраняются byte-for-byte, новые regression tests проверяют Uint16 parity, alpha promotion и отмену при многотайловой сериализации.
- Проверено: [PR #175](https://github.com/zeter1/ZeTer-Photo-Editor/pull/175) (squash `11aec98b5958dacbca97d7e7ca47096fc2301823`), [PR CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38121282434) и [exact main push CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38121334792) — **success**. Node tests, generated artifacts, browser `file://` smoke, informational profiles и diff hygiene прошли.
- Ограничения: decode/writeRegion, широкий связный ROI и полный RGBA8 preview ещё выполняются синхронно. Независимые Photoshop-authored PSD16/PSB32 и реальный браузерный memory benchmark остаются открытыми.


### 2026-10-11 — ZeTer 1.45.5: cooperative cancellation inside one Content-Aware ROI

- Main-thread high-depth fallback now yields while its private native inpaint kernel scans pixels, fills boundary pixels, and refines PatchMatch (not merely between tiled ROIs); synchronous Worker and fallback reuse the same deterministic algorithm.
- A cancelled single ROI cannot publish partially changed tiles. Added regression tests for Uint16 byte-exact parity and Float32 CMYKA cancellation after entering a large ROI.
- Rebuilt browser bundle, file:// Worker supplier, HTML build stamp, and version manifest. [PR #174](https://github.com/zeter1/ZeTer-Photo-Editor/pull/174) and exact [main CI](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38120614660) passed; long connected ROI, RGBA8 preview, independent Photoshop-authored PSD16/PSB32 and memory benchmarks remain open.


### 2026-10-10 — Проверка high-depth PSD/PSB в native tiled Worker

- Добавлено: тест для RGB16 PSD и HDR Float32 PSB, которые проходят бинарный round-trip, native tiled serialization и вычисления настоящим Node Worker. Результат сравнивается с эталонным frozen-index вычислением; проверяется сохранение точных samples, исходных tiles и неизменённых доноров.
- Изменения ограничены тестами и инженерной очередью: production runtime, generated bundle и версия 1.45.1 не меняются.
- Ограничения: входные файлы сгенерированы собственным writer, поэтому остаются необходимыми независимые Photoshop-authored 16/32-bit fixtures, Chromium `file://` UI и реальный memory/latency профиль.

> Канонические правила ведения журнала: [docs/development/CHANGELOG_GUIDE.md](docs/development/CHANGELOG_GUIDE.md).
>
> Изменения, уже слитые в `main`, считаются актуальным опубликованным состоянием репозитория и записываются в раздел текущей версии. Раздел `Unreleased` для уже интегрированных изменений не используется. Это правило не означает автоматический deploy внешнего сайта — deployment проверяется отдельно.

## 1.45.7 — предыдущая версия

## 1.45.6 — предыдущая версия

## 1.45.5 — предыдущая версия

### 2026-10-10 — Прерываемая заливка при недоступном Worker

- Исправлено: при `{ unavailable:true }` от браузерного Worker UI использует cooperative fallback на заранее зафиксированном выделении вместо полностью синхронного пути. Отмена до первой ROI и между непересекающимися ROI не публикует частичные tiles.
- Добавлено: регрессии отмены Float32 CMYKA, точного совпадения Uint16 RGB, проверки неизменности исходного source и отклонения повторных frozen indices.
- Ограничения: один ROI и полный preview остаются синхронными; независимые Photoshop-authored PSD16/PSB32, browser `file://` memory и длинные connected ROI ещё требуют работы.

## 1.45.3 — предыдущая версия

### 2026-10-10 — Прерывание tiled Content-Aware Fill между ROI

- Main-thread fallback отдаёт управление после каждого непересекающегося ROI и перед сериализацией одиночной области, сохраняя исходные tiles при отмене. Синхронный и detached Worker варианты используют то же детерминированное ядро.
- Добавлены регрессии exact Uint16 parity и отмены без публикации частичных данных. Вычисление внутри одного ROI всё ещё синхронно. P0 независимых Photoshop-authored PSD/PSB fixture и browser memory validation остаётся открытым.

## 1.45.2 — предыдущая версия

### 2026-10-10 — Усилена проверка пиксельной точности high-depth Worker

- Добавлено: инструмент `profile-external-high-depth-psd-psb.mjs` сравнивает все native tile payloads и метаданные Worker с синхронным frozen-index результатом. Любая разница блокирует успешный отчёт; в JSON появились `workerParity`, `oracleMs` и `memory.afterOracle`.
- Добавлено в регрессии: отказ при подмене счётчиков, битовой глубины и одного тайла; синтетический PSD16 и PSB32 используют реальный Node Worker. Изменения ограничены тестовым tooling/документацией, без изменения production runtime и версии 1.45.2.
- Ограничения проверки: синхронный oracle использует то же ядро ZeTer и не заменяет независимый Photoshop golden; отсутствуют лицензированные высокобитные Photoshop fixtures и browser `file://` profile. Замеры памяти — snapshots, не пик RSS.

### 2026-10-10 — Добавлена проверка внешнего PSD16/PSB32 через native Worker

- Добавлено: CLI после SHA-256 preflight повторно закрепляет PSD/PSB bytes, проверяет настоящий decode в Uint16/Float32, tiled serialization и результат отдельного Node Worker. JSON включает измеренное время и снимки памяти.
- Добавлено: регрессии на явно синтетических PSD16/PSB32, подмену SHA/глубины и командный интерфейс. Production runtime, generated bundles и версия 1.45.2 не меняются.
- Ограничения: необходимы лицензированные независимо Photoshop-authored 16/32-bit файлы и Chromium `file://` проверка с preview/Undo. Выборочные RSS-снимки не являются peak памятью.


### 2026-10-10 — Закреплён открытый файл при аудите внешних PSD/PSB

- Исправлено: независимый high-depth preflight проверяет и хеширует тот же открытый file descriptor, отклоняя замену pathname или symlink и закрывая дескриптор также при ошибках.
- Добавлены регрессии для symlink с правильным SHA-256 и повторной успешной проверки после повреждения данных. Производственный код редактора, generated bundles и версия 1.45.2 не меняются.
- Ограничения: по-прежнему нет подтверждённых Photoshop-authored PSD16/PSB32 и реального Chromium end-to-end memory профиля.

### 2026-10-10 — Ограничена память аудита внешних высокобитных PSD/PSB

- Исправлено: инструмент проверки SHA-256 для внешнего PSD16/PSB32 corpus читает файл блоками до 64 KiB вместо полной загрузки файла размером до 512 MiB. Он также проверяет общее количество фактически прочитанных байт и сохраняет независимую проверку заголовка и SHA-256.
- Добавлено: регрессия для многоблочных PSD/PSB header-only mocks, включая подмену последнего байта. Редактор, версия и generated assets не меняются.
- Ограничения: без реальных независимых Photoshop-authored 16/32-bit fixtures и браузерного memory/Worker прогона утверждать полную совместимость нельзя.


### 2026-10-10 — Точные границы halo для соседних tiled выделений

- Исправлено: при oversized Content-Aware Fill группировка соседних занятых tiles использует прямоугольники реально выделенных пикселей, а не весь tile. Независимые области с непересекающимися donor halo обрабатываются в безопасных bounded ROI вместо ложного отказа по общему bounding rectangle.
- Проверяется: Uint16 cross-tile regression, parity frozen Worker indices / synchronous selection, неизменные исходные tile payloads, только действительно изменённые tiles и запрет разбиения при пересекающихся halo.
- Ограничения: связанные и очень широкие области, суммарный ROI budget, main-thread fallback cancellation и независимые high-depth Photoshop PSD/PSB остаются открытыми в task/003.

## 1.45.1 — закрыта 2026-10-10

### 2026-10-10 — Проверка независимых PSD/PSB через реальный tiled Worker

- Добавлена сквозная Node-регрессия для внешних 8-bit CMYK PSD и RGB PSB: decode → native tiled source → однократный снимок выделения → настоящий detached Worker → сравнение с native frozen-index kernel.
- Проверяется отсутствие повторного чтения выделения и мутаций входных tile payloads, завершение Worker и заполнение выбранного пикселя. Это тестовый подэтап без production/runtime изменения и повышения версии.
- Ограничения: не проверяет `file://` Chromium, Undo/Redo, peak RAM или реальные 16/32-bit Photoshop-authored файлы.


### 2026-10-10 — Упорядочены измерения памяти в Chromium

- Исправлено: периодические CDP-выборки, промежуточные контрольные точки и финальное измерение браузерного профилировщика теперь выполняются последовательно, поэтому задержанные ответы не переставляют записи местами и не меняют смысл финального замера.
- Добавлены регрессии на одновременный poll/marker/stop и возобновление замеров после ошибки одной контрольной точки. Никаких новых требований к доступности метрик Chromium, порогов памяти/времени и изменений пользовательского редактора; версия и generated bundle не меняются.


### 2026-10-10 — Расширены измерения памяти Chromium в browser smoke

- Добавлено: информационная попытка прочитать CDP `SystemInfo.getProcessInfo` через отдельное browser-level соединение и собрать точные значения `privateMemory` для полного списка доступных процессов. В JSON профиля сохраняются baseline, sampled maximum, end, число процессов и явная причина недоступности метрик; неполные выборки отвергаются.
- Проверка: unit-регрессии на фактические числовые счётчики, частичную выдачу и недоступный CDP-метод. Main renderer JS heap sampling остаётся рабочим независимо от наличия process metric.
- Интерпретация: это **сэмплированная сумма private memory Chromium**, не независимая память Worker, процессный RSS/high-water и не реальный пик. Не добавлены CI RAM/latency thresholds. Production/runtime, версия и generated bundle не меняются.


### 2026-10-10 — Добавлены контрольные browser-измерения памяти 16-bit tiled-заливки

- Добавлено: `tools/browser-renderer-heap-sampler.mjs` собирает через Chromium DevTools Protocol периодические численные значения renderer `JSHeapUsedSize` с baseline, sampled maximum и контрольными точками.
- Проверка: существующий `file://` Chromium smoke теперь печатает информационный JSON профиль после реальной 16-bit tiled .zpe UI-команды с Worker, preview и Undo/Redo. Три unit-теста покрывают корректность sampled maximum, отказ при отсутствующих метриках и освобождение таймера после ошибки.
- Ограничения проверки: нет CI-порогов latency/RAM; выборочный максимум JS heap **не является** peak RSS/Worker/native/GPU memory; benchmark внешних 16/32-bit PSD/PSB ещё предстоит. Пользовательский runtime, версия и generated bundle не меняются.

### 2026-10-10 — Прерывание устаревшей tiled Content-Aware Fill в активном Worker

- Исправлено: браузерный Worker теперь периодически проверяет актуальность исходного документа, слоя, блокировки и high-depth source. Если владелец устарел, активное вычисление прерывается через `terminate()` без ожидания нового сообщения от занятого потока.
- Добавлено: детерминированные регрессии на устаревание после dispatch и до `ready`, очистку таймеров при успешном завершении, ошибке и ручной отмене, а также синхронное срабатывание тестового планировщика.
- Совместимость: неизменны данные PSD/PSB, precision, fallback, истории и native `.zpe`; проверка выполняется только во время активного Worker. Полная отмена синхронного main-thread fallback и профили реальных high-depth PSD/PSB остаются в Stage 003.

## 1.45.0 — закрыта 2026-10-10

**Причина и результат:** Контентная заливка Content-Aware Fill для 16-битных слоёв проверялась сквозным сценарием в Chromium.

### 2026-10-10 — Сквозная проверка 16-bit tiled Content-Aware Fill в Chromium

- Добавлена browser-регрессия реальной пользовательской команды для импортированного `.zpe`: marquee → меню Edit → native 16-bit tiled Worker → history → undo/redo. Проверяется реальный Worker dispatch и отсутствие повторной history-публикации.
- Только тестовая инфраструктура; код пользовательского runtime, версия и generated bundle не меняются. Остаток Stage 003 — профили больших реальных PSD/PSB, широкие ROI и дополнительные отмены.

### 2026-10-10 — Tiled Content-Aware Fill запускает вычисления в browser Worker

- Добавлено: команда tiled native Content-Aware Fill фиксирует выделение один раз с yield между блоками и передаёт frozen indices в существующий file:// Blob Worker.
- Исправлено: при недоступном Worker повторно не опрашивается геометрия выделения — fallback потребляет тот же snapshot. При смене документа, слоя, source или lock результат не публикуется.
- Сохранено: no-op для пустого/полного выделения, bounded ROI/precision, исходные tiles и единичная history-публикация. Ошибки Worker compute не скрываются fallback'ом.
- Проверка: `tests/tiled-inpaint-ui-dispatch.test.mjs` и штатный CI; численный browser RAM/latency benchmark и отмена во время синхронного preview остаются открытыми.

## 1.44.3 — закрыта 2026-10-10

### 2026-10-10 — Подготовлен адаптер ленивой загрузки браузерного Worker (Stage 003)

- Новый `src/core/tiled-inpaint-browser-worker.js` загружает generated classic supplier по требованию при `file://` и HTTP, запускает Blob Worker, освобождает Blob URL и защищает стартующие задачи от supersession.
- Состояния `cancelled` (устаревший владелец) и `unavailable` (недоступен Worker, скрипт или CSP) различаются. Ошибки вычислений Worker не маскируются fallback'ом. Добавлены детерминированные тесты загрузки, отмены и отказов.
- На этом этапе адаптер не подключён к UI Content-Aware Fill; пользовательское поведение и версия не меняются.

### 2026-10-10 — Ускорен изолированный Worker Content-Aware Fill (Stage 003)

- Устранён повторный полный обход source pixels в detached Worker: новое API потребляет заранее зафиксированные индексы выделения, сохраняет bounded bitmap validation и передаёт их прямо в общий ROI kernel.
- Добавлены регрессии для разрозненных CMYKA выделений, перестановки индексов, некорректных индексов, immutable source и zero selection. Синхронизированы генераторы браузерного bundle/Worker.
- В основной UI Worker пока не подключён; доступный пользователю функционал и версия приложения не изменились.


### 2026-10-10 — Подготовлен самодостаточный браузерный Worker для tiled Content-Aware Fill

- Добавлено: детерминированная сборка отдельного classic Worker из канонического вычислительного ядра и протокола. Полученный source supplier можно загрузить как обычный скрипт из `file://` и выполнить через Blob Worker без импорта файлов из потока.
- Добавлено: regression на соответствие generated source исходникам и на CMYKA parity/error recovery; browser smoke исполняет реальную заливку в Blob Worker, открыв сам редактор по `file://`.
- Ограничения: Worker пока используется только в тестовом сценарии, пользовательская заливка не переключена на него. Нет fallback, exact-owner UI cancellation и подтверждённого улучшения RAM/latency. Версия не повышается, потому что пользовательское поведение не менялось.

### 2026-10-10 — Снижена служебная память выбора пикселей в изолированном Worker

- Изменено: замороженные индексы выделения на стороне протокола tiled Content-Aware Fill проверяются с битовой маской вместо `Set` из чисел. Дополнительный bitmap не превышает 2 MiB при лимите источника 48 MiB; некорректная геометрия отклоняется до выделения маски.
- Проверено тестами: порядок индексов, переходы через границу байта, ошибки дубликатов/диапазона, cross-tile parity и неизменность входного источника.
- Ограничения: изолированный Worker пока не подключён к UI, повторный полный scan в общем tiled kernel остаётся. Пользовательское поведение и версия приложения не изменяются.

### 2026-10-10 — Защита Worker-клиента tiled заливки от зависания при ошибке сообщений

- Исправлено: `messageerror` при недоступном для десериализации Worker-ответе теперь завершает ожидающее задание ошибкой, прекращает вычисление через `terminate()` и очищает подписки у браузерных и Node-подобных Worker.
- Исправлено: частично пригодный Worker, возвращённый ошибочной фабрикой, освобождается перед отказом; ошибка асинхронного `terminate()` не становится необработанным отклонением Promise.
- Добавлены регрессии на ошибки до `ready` и после dispatch, late reply, повторный запуск задания и отсутствие утечек. Изолированный Worker пока не используется UI/`file://`; пользовательское поведение и версия приложения не меняются.


### 2026-10-10 — Исправлена повторная активация завершённого Worker-задания

- Исправлено: синхронный `ready` → ответ, `error` или исключение во время подписки больше не оставляют Worker «активным» после завершения и не сохраняют лишние обработчики.
- Проверено: регрессии на reentrant browser-shaped события, очистку подписок, `terminate()` и возможность запуска следующего задания. UI/runtime-путь `file://` не менялся; номер версии остаётся 1.44.3.


### 2026-10-10 — Управление жизненным циклом изолированного Worker-задания tiled Content-Aware Fill

- Добавлен независимый от UI клиент Worker-протокола: новое задание отменяет предыдущее через `terminate()`; ответ принимается только для актуального задания и владельца, устаревший ответ не публикуется.
- Проверены ошибки, неверные ответы, отмена до запуска, восстановление после ошибки, совместимость событий Node Worker и browser-подобного Worker, а также пиксельная эквивалентность Float32 CMYKA.
- Это инфраструктурная проходка без подключения к браузерному `file://` runtime, изменения пользовательского поведения или версии. Реальная интеграция в редактор, memory budget и широкий ROI ещё открыты.


### 2026-10-10 — Подготовлен исполняемый Worker-протокол для tiled заливки

- Добавлено: изолированный Node `worker_threads` entrypoint для вычисления tiled Content-Aware Fill по зафиксированному списку индексов выделения, с использованием существующего неизменённого ядра.
- Регрессии: сравнение результата Worker и синхронного расчёта на разрозненных Float32 CMYKA-областях, проверка ошибочных индексов и неизменности исходных tiles.
- Ограничения проверки: production/UI и canonical `file://` bundle не меняются; browser Worker и прерывание внутри вычислительного ядра остаются открытыми. Версия остаётся 1.44.3.

### 2026-10-10 — Проверка tiled Content-Aware Fill после реального PSD/PSB decode

- Тесты/CI: добавлен информационный изолированный профилировщик внешних pinned PSD CMYK и layered PSB файлов для стадий decode, преобразования native PixelBuffer в tiles и bounded Content-Aware Fill; source bytes сверяются с независимыми manifest SHA-256.
- Регрессии: PSD sync/cooperative pixel parity, однократное вычисление selection predicate, PSB cancellation до декодирования ROI tiles, иммутабельность source payload и отсутствие изменений за пределами выбранного пикселя.
- Границы: upstream файлы небольшие и 8-bit; тест не подтверждает peak RAM больших 16/32-bit PSD/PSB, browser preview и Worker-kernel cancellation. Production/runtime не менялся; версия остаётся 1.44.3.


### 2026-10-10 — Кооперативное сканирование tiled Content-Aware Fill

- Улучшено: при native tiled Content-Aware Fill сканирование замороженного выделения отдаёт управление интерфейсу между блоками по 32 768 пикселей; после каждого yield заново проверяется исходный документ, слой, блокировка и identity исходного high-depth source. Устаревшая операция завершается без preview, history и записи.
- Сохранено: синхронный API для профилировщика/тестов, однократное вычисление geometry predicate, исходные доноры, лимиты ROI и атомарная публикация изменённых tiles.
- Тесты: сравнение синхронных и асинхронных пикселей CMYKA Float32, проверка количества вызовов predicate, отмена до decode и смена документа во время yield.
- Граница: собственно inpaint/ROI kernel пока синхронный и не выполняется в Worker; сканирование лишь более отзывчиво и отменяемо. Полностью interruptible worker и большие связанные выделения остаются открытыми.

## 1.44.2 — 2026-10-10

### 2026-10-10 — Инструмент измерения tiled Content-Aware Fill

- Добавлено: отдельный JSON-профилировщик 8/24/48 MiB synthetic CMYKA Float32 tiled источников с измерением времени подготовки/операции и process-wide high-water RSS; в CI информационный отчёт и минимальная регрессия для проверяемости инструмента.
- Совместимость: production logic, file:// bundle и версия 1.44.2 не изменены.
- Ограничения: baseline не является измерением самого PSD/PSB декодирования, пиков RAM лишь самого inpaint или responsiveness UI; [PR CI на Linux x64 / Node 24](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38051881786) зафиксировал 113.92/133.50/186.92 мс и process-wide high-water RSS 188/328/427 MiB для 8/24/48 MiB соответственно; [main push CI green](https://github.com/zeter1/ZeTer-Photo-Editor/actions/runs/38052035982), exact merge `11932992f3213447b8cae9c183eaf80cb2ec6f06`.


### 2026-10-10 — Далёкие островки Content-Aware Fill в tiled слоях

- Добавлено: halo-disjoint ROI для удалённых выделенных островков, когда общий bounding rectangle превышает 8 МП. Сумма площадей всех ROI всё ещё ограничена прежним лимитом 8 МП.
- Сохранено: однократное frozen selection, исходные immutable доноры, RGB/CMYK 8/16/32-bit precision, неизменность untouched tiles и единая guarded history-публикация.
- Защита: cap 256 занятых tiles, консервативное объединение halo с пересечениями и полный отказ без частичной публикации при недостатке доноров или превышении бюджета.
- Проверка: добавлены регрессии на Float32 CMYKA, суммарный лимит и близкие halos; выполнение CI проверяется отдельно.
- Осталось: профилирование peak RAM/latency, worker/cancellation и широкие связные области.

## 1.44.1 — 2026-10-10

### 2026-10-10 — Согласованная маска выделения при tiled Content-Aware Fill

- Исправлено: для tiled high-depth Content-Aware Fill геометрия выделения вычисляется ровно один раз для каждого пикселя. Внутренняя заливка использует сохранённую ROI-маску, поэтому повторные вызовы нестабильного предиката не могут поменять выбранную область во время одного действия.
- Сохранено: лимиты ROI/выделения, доноры исходного источника, неизменность нетронутых tiles, отсутствие публикации при превышении лимита.
- Добавлено: регрессии однократного обращения к предикату, отсутствия грязных посторонних tiles и безопасного отказа.
- Ограничения проверки: worker/cancellation и независимая обработка широких/разрозненных областей в эту проходку не входят; CI проверяется отдельно.

## 1.44.0 — 2026-10-10

**Причина и результат:** Локальная контентная заливка распространяется на высокобитные слои, хранящиеся по плиткам. Точные ограничения приведены в записи.

### 2026-10-10 — Локальная tiled Content-Aware Fill для high-depth слоёв

- Добавлено: выделение на tiled v2 RGB/CMYK native source обрабатывается в единой bounded ROI с 24 px donor halo, без полной материализации high-depth PixelBuffer; рабочая область может пересекать границы tiles.
- Сохранено: исходные доноры остаются неизменяемыми, native 8/16/32-bit precision, атомарная публикация только изменённых tiles после повторной проверки документа/слоя/source, один Undo entry.
- Защита: прежние границы 8 МП рабочего региона и 2 МП выделения; разбросанные/большие выделения за лимитом корректно отклоняются без частичного сохранения.
- Добавлено: независимые регрессии для Float32 CMYKA, cross-tile halo, нетронутых payloads, no-donor/limits/aborted masks и command owner guard.
- Ограничения: это ROI-путь, а не глобально эквивалентный Adobe Content-Aware результат; для больших/disconnected областей может потребоваться worker/streaming algorithm. Full RGBA8 compositor preview по-прежнему создаётся.

## 1.43.4 — 2026-10-10

### 2026-10-10 — Независимая проверка бинарных масок и маркеров групп PSD/PSB

- Добавлено: отдельный тестовый парсер исходных PSD/PSB layer records, флагов видимости и масок, marker `lsct`, clipping и PackBits-каналов `-2`; пиксели трёх масок сверяются с явно заданными эталонами, без повторного декодирования кодеком ZPE.
- Документация: уточнены границы внутреннего byte-oracle в `task/002-psd-compatibility-corpus.md`, fixture provenance и test matrix.
- Ограничения проверки: независимость от decoder не означает проверку Photoshop renderer или подтверждение pixel-perfect совместимости; production-код и версия 1.43.4 не меняются. Проверку CI записать после фактического завершения.

### 2026-10-10 — Внешний эталон merged preview PSD/PSB (только тесты)

- Добавлено: независимое чтение PackBits/RLE merged preview из закреплённых сторонних PSD/PSB fixtures (прозрачный Photoshop Shape Layer, PSB-группы и Adjustment Layer с маской). Пиксели сверяются с PSD decoder через отдельную in-memory копию файла без layer-section, не через ZPE writer.
- Проверки: source SHA-256, фиксированный RGBA checksum, пиксельные samples и полное byte-level сравнение каналов RGB/A, включая 4-байтовую PSD и 8-байтовую PSB длину секции.
- Ограничения: это oracle для embedded composite, не независимый renderer Adobe Photoshop, не pixel-perfect проверка ZPE layer compositing. Production-код и SemVer 1.43.4 не изменяются.

### 2026-10-10 — Регрессия вложенных PSD/PSB групп с масками и adjustment metadata

- Добавлено: детерминированный generated PSD/PSB corpus для вложенных групп, raster masks, clipping и неизменности исходных Photoshop adjustment blocks после повторного экспорта.
- Документация: зафиксированы fixture provenance, пределы внутреннего round-trip и незакрытый этап независимой Photoshop compatibility проверки в `task/002-psd-compatibility-corpus.md`.
- Совместимость: production/runtime код и версия 1.43.4 не изменяются; результаты CI/браузерных проверок фиксируются после выполнения, не предполагаются заранее.

### 2026-10-10 — Корректная контент-заливка CMYK и прозрачных границ

- Исправлено: у CMYK PixelBuffer без alpha в подборе текстуры теперь учитывается четвёртый канал K.
- Исправлено: граничная Content-Aware Fill учитывает straight alpha при смешивании доноров, не перенося скрытые цвета полностью прозрачного пикселя.
- Добавлено: регрессионные сценарии RGBA8, Float32 CMYKA и Uint16 CMYK4 по одному алгоритмическому контракту.
- Документация: описана модель каналов и добавлена приоритизированная очередь `task/`.

## 1.43.3 — 2026-10-10

### 2026-10-08 — Защита отложенной геометрии масштабирования холста

- Добавлено: регрессионный тест, проверяющий, что pointer-anchored zoom корректирует прокрутку по обновлённому положению overlay и текущему zoom непосредственно в animation frame, даже если оба изменились после wheel-события.
- Документация: уточнён временной контракт и сценарий в `docs/architecture/VIEWPORT_NAVIGATION.md` и `docs/testing/TEST_MATRIX.md`.
- Совместимость: production/runtime и версия 1.43.3 не изменяются.

### 2026-10-08 — Восстановление pointer capture после ошибки начала жеста

- Исправлено: общий Pointer Events router освобождает pointer capture и сбрасывает активный указатель после синхронной ошибки или отклонённого Promise от `onPointerDown`.
- Исправлено: поздняя ошибка старого `pointerdown` не может завершить более новый жест, в том числе при повторном использовании того же `pointerId`.
- Добавлено: три регрессионных сценария на sync/async отказ и защиту нового захвата от ошибки старого.
- Документация: уточнены контракт и тестовая матрица для failed-start в `docs/architecture/BOUNDARIES.md` и `docs/testing/TEST_MATRIX.md`.

## 1.43.2 — 2026-10-08

### 2026-10-08 — Проверены красные подсказки SAM при удалении фона

- Добавлено: отдельные поведенческие регрессии выбора маски SAM по положительной и отрицательной подсказкам даже при более высокой оценке неверной маски.
- Добавлено: проверка сохранения явно исключённого отверстия размером 3×3 model pixels, отсутствия изменения RGB/исходного слоя и отказа при противоречивых результатах.
- Документация: сценарий и границы автоматической проверки отмечены в `docs/testing/TEST_MATRIX.md`.
- Совместимость: production/runtime и версия 1.43.2 не изменяются.

### 2026-10-08 — Регрессии сохранности истории при ограничениях памяти

- Добавлено: изолированные тесты вытеснения старых снимков по бюджету памяти и числу записей, корректности курсора и Undo/Redo после создания новой ветки истории.
- Добавлено: проверка Clear History после Undo — остаётся именно выбранный снимок, а дальнейшее редактирование формирует новую корректную историю.
- Совместимость: production-код и номер версии 1.43.2 не менялись.


### 2026-10-08 — Безопасная история при ошибке восстановления снимка

- Исправлено: Undo, Redo и переход по истории откатывают курсор HistoryStack при ошибке декодирования снимка, чтобы указатель истории не расходился с фактически открытым документом.
- Добавлено: регрессионные тесты на каждый из трёх сценариев, отсутствие частичной публикации и успешный повтор после устранения ошибки.
- Ограничения: восстановление курсора гарантировано для штатного HistoryStack; ошибки после успешного восстановления снимка, в том числе во время публикации документа, не охватываются этим изменением.

## 1.43.1 — 2026-10-08

### 2026-10-08 — Проверка восстановления IndexedDB autosave в настоящем браузере

- Добавлено: browser smoke под `file://` с настоящим IndexedDB и контролируемым abort одной readwrite-транзакции; проверяются сохранность прошлого снимка, отсутствие преждевременных повторов и восстановление после cooldown.
- Добавлено: проверка persistence через reload, изоляции другого window key и однократного предупреждения.
- Ограничения: проверяется transaction abort, а не реальное исчерпание квоты; использованы production-модули с тестовыми портами сессии, без UI-ввода пользователя.

### 2026-10-08 — Возобновление автосохранения после временной ошибки IndexedDB

- Исправлено: после отказа записи autosave новое dirty-событие может повторить сохранение через 30 секунд без фонового цикла повторов и лишних предупреждений.
- Безопасность: после ошибки чтения recovery при запуске, в том числе во время параллельной неудачной записи, автоматическая запись по непрочитанному ключу остаётся запрещена; чужие window keys не изменяются.
- Добавлено: детерминированные регрессии на отказ/восстановление, сохранение актуального dirty-состояния, ограничение частоты повторов и защиту от перезаписи непрочитанного recovery.
- Проверено: PR #102 — CI #37723058640 успешно; слияние `6e1a41cff7769cf59144437bc7f5e5239c14291e` — push CI `main` #37723137867 успешно; `npm run check`, generated bundle parity, `npm run test:browser` (`file://`) и `git diff --check`.
- Ограничения проверки: контролируемые ошибки IndexedDB воспроизводились через storage-port; настоящий transient отказ браузерной IndexedDB/квоты под `file://` отдельно не моделировался.

## 1.43.0 — 2026-10-08

**Причина и результат:** Проверялся отказ автоматического восстановления после сохранения Smart Object; цель — не восстановить неверное состояние документа.

### 2026-10-08 — Проверен отказ автовосстановления после Save Smart Object

- Добавлено: интеграционная регрессия связывает Smart Object Save и настоящий recovery controller: изменение родителя и history, сериализацию нескольких dirty-вкладок, асинхронный отказ IndexedDB-подобного storage и отдельное предупреждение.
- Проверено по коду: rejection при записи recovery после успешного commit локально обрабатывается владельцем восстановления; Save не выдаёт уже применённую правку за откат. Production/runtime не менялся.
- Документация: уточнена точка commit и границы post-commit failure model в `docs/architecture/SMART_OBJECT_LIFECYCLE.md`.
- Ограничения проверки: ошибки повреждённого/неподдерживаемого document state и process-level OOM не покрываются; настоящее исчерпание IndexedDB quota не воспроизводилось.

### 2026-10-07 — Восстановлен обязательный цикл обновления версий

- Исправлено: накопившиеся после релиза 1.42.0 пользовательские изменения перенесены в новый текущий release line 1.43.0 вместо дальнейшего накопления под старым номером.
- Изменено: `package.json` остаётся каноническим источником версии, а canonical build теперь синхронизирует `application-version` в `index.html` и `version.json`; окно «О программе» получает тот же номер через этот meta-тег.
- Добавлено: version consistency regression проверяет согласованность `package.json`, `README.md`, `index.html`, `version.json`, `CHANGELOG.md` и runtime-маркера, используемого окном «О программе».
- Документация: закреплён SemVer contract — PATCH для обратно совместимых исправлений, MINOR для новых обратно совместимых пользовательских возможностей, MAJOR для намеренно несовместимых изменений; production/runtime change с изменением пользовательского поведения должен включать bump в том же логическом change.

### 2026-10-07 — Зафиксирована модель ошибок Photoshop Smart Object publication

- Проверено: финальные production helpers `publishEmbeddedSourceRewrite()` и `updateTargetAfterRewrite()` для уже подготовленного rewrite и канонического mutable JSON-state выполняют только синхронные присваивания и детерминированный fingerprint math; реалистичный recoverable throw после начала этой publication-зоны не подтверждён.
- Добавлено: focused regression в `tests/psd-smart-object-resource.test.mjs`, который защищает synchronous `undefined`, отсутствие throw и фактическое обновление linked resource/target baseline для поддерживаемого состояния.
- Документация: в `docs/architecture/SMART_OBJECT_LIFECYCLE.md` зафиксирован prepare-before-publish contract: codec/I/O/async/fallible работу нельзя переносить после первой destructive publication без явной all-or-none transaction/rollback.
- Проверено: PR #98 — CI #490 успешно; merge `9820aa30fded07049bff4c03afd7a71b980215ea` — main push CI #491 успешно; follow-up handoff commit `2f06ec9c0fd9d02b64cef94d6c50638353f15963` — main CI #492 успешно.
- Ограничения проверки: production runtime не изменялся; exotic `Proxy`/frozen host state и process-level failures вроде OOM не входят в поддерживаемый document-state contract этой проверки.


### 2026-10-07 — Уточнены структура и правила CHANGELOG

- Документация: обычный текст и заголовки новых записей ведутся на русском языке; технические термины, имена API, форматов, команд и кодовых сущностей можно оставлять на английском.
- Изменено: уже слитые в `main` изменения больше не помещаются в `Unreleased`; пока версия в `package.json` не меняется, они добавляются в верхний раздел текущей версии.
- Исправлено: записи текущей версии приведены к единой иерархии, чтобы отдельные даты не выглядели самостоятельными релизами.

### 2026-10-07T20:09:52+03:00 — Проверено изменение состава общего Smart Object во время Save

- Добавлено: детерминированные async-регрессии подтверждают, что linked sibling, удалённый во время preview, не изменяется; linked sibling, добавленный во время preview, входит в финальную публикацию; Photoshop sibling, добавленный во время native rewrite preparation, входит в финальный live target set.
- Контракт: shared/native Save обязан заново вычислять membership источника после reorderable await. Текущий production-код уже соблюдает этот контракт, поэтому проходка усилила regression coverage и документацию без изменения application logic.

### 2026-10-07T19:23:00+03:00 — Атомарная проверка блокировок общего Smart Object Save

- Исправлено: Save содержимого связанного ZPE/Photoshop Smart Object теперь проверяет canonical effective lock у каждого live target, а не только у representative. Locked sibling или locked ancestor group отменяет общий Save целиком до resource/layer/history/dirty/recovery публикаций; частичное обновление общего source запрещено.
- Добавлено: deterministic regressions для pre-existing locked linked sibling, late ancestor lock во время preview и Photoshop sibling lock во время native rewrite preparation. Preflight выполняется до Save generation claim; post-await проверки сохраняют silent superseded semantics.

### 2026-10-07T18:26:29+03:00 — Курсор кисти удаления фона за пределами изображения

- За пределами изображения у кисти удаления фона появляется обычная стрелка курсора, в том числе во время штриха с захваченным указателем. При возвращении на изображение стрелка скрывается, круг кисти и рисование пересекающейся частью сохраняются.
- Проверено: npm run check — 997/997; изолированный Chrome на фотографии Mustang — 18 сценариев, включая вычисленный native cursor снаружи/внутри при наведении и capture, видимую дугу кисти, края, отмену/повтор и неизменность фото. Без page errors.

### 2026-10-07T18:18:35+03:00 — Undo/Redo и рисование кистью удаления фона у границ

- Кисть удаления фона: Ctrl+Z отменяет последний зелёный/красный штрих, восстанавливая перекрытые метки; Ctrl+Y/Ctrl+Shift+Z повторяет. Кнопки и меню используют ту же историю. Отмена активного штриха освобождает capture; история ограничена 32 состояниями/32 МиБ, сбрасывается после обработки, смены владельца и очистки.
- Центр кисти может выходить за изображение: видимая пересекающая часть круга сохраняется, штрих можно начать снаружи у любого края/угла. Поле размера больше не перехватывает Ctrl+Z после начала штриха.
- Название слоя убрано с фотографии на холсте; рамка/контрольные точки и имя в панели слоёв сохранены.
- Проверено: npm run check — 997/997; независимые проверки — 43/43 плюс настоящие Undo/Redo wrappers; изолированный Chrome на фотографии Mustang — 17 сценариев (перекрытия, активная отмена, края/угол, byte identity фото, обычная document Undo), без page errors.
- Первые FAIL сохранены: устаревшие ожидания badge/fixtures и оставшийся фокус поля размера; исправлены по evidence. Проверка дуги сначала ошибочно требовала RGB=255, затем уточнена по прозрачности и скриншоту. Качество самой нейросети в этой правке не менялось.


### 2026-10-07T17:47:07+03:00 — Улучшенное удаление фона SAM 2.1 и уточнение кистью

- Изменено: вместо выбора слабой SlimSAM в инструменте оставлена только SAM 2.1 Hiera Tiny (~97 МБ с ORT), отдельная установка/отмена/удаление и карточка; LaMa остаётся отдельной моделью удаления объектов. Старый выбор SlimSAM игнорируется, её старый кэш автоматически не очищается.
- Добавлено: зелёные подсказки объекта и красные исключения фона (Alt), сохранение назначения штриха до его завершения, мягкость края 0–3 исходных пикселя; RGB и прежняя alpha сохраняются, прозрачность не повышается.
- Исправлено: подсказки выбираются глубоко внутри закраски, а не на её случайных краях. Несколько внутренних точек охватывают целый объект; малые явные отдельные подсказки не теряются рядом с большой областью. Убираются мелкие пятна и внутренние проколы, сохраняются крупные отверстия/отдельные части и красные исключения. Модель/параметры захватываются до await, текущий слой и Undo/Redo защищены прежними owners.
- Добавлено: pinned SAM2 external-data byte/hash contracts и локальный worker; новый catalog зарегистрирован в file:// сборщике. Загрузка только при явной установке; inference не обращается к сети.
- Проверено: npm run check 989/989; независимый focused verifier 24/24 и canonical bundle/index/version parity. Реальный CPU Chrome, пять фото (Mustang, пикап, собака, пакет среди других, левый кот) с приблизительными/уточняющими штрихами: все заданные точки нужных частей сохранены, фоновые точки прозрачны, RGB неизменен, alpha не повышена. Реальный file:// UI: установка/отмена/очистка partial cache, зелёный/красный preview без записи фото, отмена обработки, unchanged другой слой, exact PNG Undo/Redo, offline восстановление кэша и фото, удаление модели без изменения фото/LaMa. Remote bytes заранее скачаны и SHA-проверены, UI tests воспроизводят их локально.
- Ограничения проверки: первые single-door/неполные подсказки дали неполный объект; уточнения проверены отдельно, первые результаты сохранены. В ранних UI-автопрогонах первый зелёный штрих пропадал; причина UNKNOWN. С точной трассировкой последний полный сценарий прошёл без внештатного сброса; это не доказывает отсутствие нестабильности. Pixel ground-truth, тонкая шерсть/стекло, WebGPU и произвольные фото не проверены. Исправления по недоказанной причине не добавлялись. Сайт не публиковался.

### 2026-10-07T16:49:49+03:00 — Раздельные карточки нейросетей в настройках

- Изменено: SlimSAM для удаления фона и LaMa для удаления объектов оформлены отдельными карточками с рамками, промежутком, заголовком и названием/размером модели. Описание, состояние и действия установки/удаления находятся внутри собственной карточки; существующие обработчики и ID сохранены.
- Проверено: npm run check — 980/980; Chrome file:// browser smoke — PASS. Визуально проверены 1440×1100, 1024×768 и 640×800: отдельные рамки, промежуток, принадлежность кнопок и отсутствие горизонтального переполнения; вкладки/закрытие работают, page errors отсутствуют. Перед заменой сохранена резервная копия.

### 2026-10-07T16:43:01+03:00 — Кисть удаления фона по приблизительной подсказке

- Добавлено: отдельная «Кисть удаления фона» (Shift+E). Приблизительные штрихи дают SlimSAM положительные подсказки; нейросеть сама находит границы и сохраняет весь объект вне закрашенной области. «Удалить фон» меняет alpha только выбранного RGB8 растрового слоя; отдельный слой, transform и исходная прозрачность сохраняются. Один Undo/Redo; отмена, сброс, stale/lock guards и отказ для native high-depth/CMYK без конвертации.
- Добавлено: отдельная проверенная установка SlimSAM (~39 МБ со средой выполнения), кнопки в подсказке/постоянном уведомлении/параметрах инструмента и настройках; проценты/МБ, отмена, готовность и удаление модели. Кэш отделён от LaMa и проектов, удаляются только пять принадлежащих модели файлов. Во время обработки нет сетевых запросов с фото.
- Изменено: существующие владельцы маски, verified downloader, cache и worker lifecycle переиспользованы через узкие параметры; поведение удаления объектов сохранено. Добавлен канонический контракт AI_BACKGROUND_REMOVAL и инструкция в README.
- Проверено: npm run check — 980/980; штатный Chrome file:// smoke — PASS; независимые focused tests — 48/48 плюс native composition — 15/15. Реальная установка → отмена/повтор → CPU SlimSAM → отмена/повтор → удаление фона на публичном фото: целая машина, крыша и колёса вне штрихов, прозрачный фон, полностью непрозрачные RGB неизменны; другой слой byte-identical, Undo/Redo exact PNG, удаление модели сохраняет результат, внешние запросы только GET артефактов, page errors отсутствуют. Desktop 1440×900 и 1024×768 проверены визуально. WebGPU, offline restart и качество на произвольных фото не проверены. Перед обновлением сохранена резервная копия; сайт не публиковался.

### 2026-10-07T16:15:30+03:00 — Состояние нейросети в подсказке и удаление модели

- Изменено: описание инструмента читается по текущему состоянию модели: после установки текст и кнопка установки исчезают, после удаления возвращаются. Настройки показывают состояние установленной модели без предложения установить её повторно.
- Добавлено: «Удалить нейросеть» в настройках: очищает ровно четыре файла модели, включая частичный кэш отменённой установки, и память текущей страницы. Фото, проекты, история, настройки и посторонние записи не очищаются. Сбой транзакции сохраняет готовую модель; обработка/установка и удаление взаимно исключены. Другие вкладки могут сохранять свою модель; ограничение указано в настройках.
- Проверено: npm run check — 965/965; независимая focused проверка — 31/31. Реальный Chrome file://: установка → подсказка без установки → удаление → подсказка установки → перезагрузка без модели → повторная установка; native IndexedDB sentinel, фото/история/настройки сохранены. Во время реального CPU inference удаление модели заблокировано, после завершения доступно без переоткрытия настроек; page errors отсутствуют. Перед обновлением сохранена резервная копия. Сайт не публиковался.

### 2026-10-07T15:55:37+03:00 — Заметная установка модели и прогресс удаления

- Добавлено: инструкция и кликабельная установка нейросети в описании инструмента; большое контрастное уведомление справа внизу с установкой и закрытием. Уведомление не исчезает через 3 секунды; уходит при установке, закрытии или смене инструмента. Кнопки сразу открывают «Нейросети» и запускают установку, без второго нажатия.
- Добавлено: панель удаления с полосой обработки, реальными этапами подготовки/восстановления/сохранения, прошедшим временем и отменой. Первый запуск без выдуманного процента/ETA, следующие показывают примерный остаток по измеренному успешному вычислению этого режима. Таймер снимается при завершении; поздние сообщения отменённого worker игнорируются.
- Проверено: npm run check — 958/958; реальные Chrome pointer/keyboard сценарии в 1440×900 и 1024×768: запуск установки из обеих кнопок, отмена/повтор, CPU-прогресс, измеренная оценка следующего запуска, отмена с сохранением пикселей, без page errors. Независимая focused проверка — 26/26 и отдельный late-message probe PASS. Копия исходников перед обновлением сохранена; сайт не публиковался.

### 2026-10-07T15:34:33+03:00 — Нейросетевое удаление объектов и настройки

- Изменено: отдельный инструмент удаления объектов использует LaMa прямо в браузере вместо слабой заливки соседними пикселями. Маска и фото остаются на устройстве; RGB изменяется только в закрашенной области, alpha сохраняется. Одна запись Undo/Redo; реальная отмена worker, защита исходного документа/слоя после ожидания. Native high-depth/CMYK источник отклоняется без конвертации.
- Добавлено: «Настройки» справа от «Помощь», вкладки «Нейросети», «Обработка», «Рабочее пространство». Явная установка модели (~85 МБ), прогресс процент/МБ, отмена; cache-only запуск, проверенный SHA256 кэш отдельно от проектов. Уведомление и кнопка установки при выборе инструмента без модели. Автоматическое ускорение/CPU, привязка, начальный размер кисти.
- Проверено: pure tests и сборка — 954/954; browser smoke — PASS. Реальный Chrome file://: установка/отмена/повтор, отмена удаления с неизменным фото, удаление машины с outside-mask и Undo/Redo, повторное открытие offline, CPU inference на птице/разметке, вкладки клавиатурой; запросы только GET артефактов без фото. Независимая focused проверка — 23/23 PASS. Первый worker failure (opaque-origin module Blob) исправлен созданием module URL внутри worker; тестовые таймауты recovery/dirty-confirm отделены от результата inference. Развёрнутый сайт не обновлялся.

### 2026-10-07T14:35:10+03:00 — Отдельная кисть удаления объектов

- Добавлено: новый инструмент «Удаление объектов» (Shift+J), накопительная полупрозрачная маска, появляющиеся сверху «Удалить объект» и «Сбросить»; Escape отменяет штрих или сбрасывает готовую область.
- Изменено: применение замороженной маски через существующую локальную Content-Aware Fill на выбранном незаблокированном растровом слое; одна операция Undo/Redo, без замены обычного выделения и без потери native RGB/CMYK precision. Маска учитывает transform слоя и защищена от stale document/layer и повторного Apply.
- Проверено: npm run check — 940/940; npm run test:browser — PASS с pixel/Undo/Redo регрессией. Дополнительный Chrome-сценарий проверил маску и удаление при повороте 33°, scaleX 1.4 / scaleY 0.8, окна 1440×900 и 1024×768; независимая focused проверка — PASS.

### 2026-10-02 — Revalidate Smart Object Save lock after async preparation

- Исправлено: pending Smart Object content Save now revalidates the parent's **live effective lock** after preview rendering, so locking the layer or an ancestor group while Save is in flight cancels before Photoshop preparation or persisted writes.
- Photoshop safety: after native embedded-resource preparation Save re-resolves source authority and checks effective lock again before resource publication, target metadata/preview/content mutation, history, dirty/recovery/cache/tab or success feedback.
- Authority ordering: superseded generations stay silent; live lock is checked only after exact/source-aware parent identity is re-established, so same-ID replacements and shared/native identity semantics remain independent.
- Тесты/документация/сборка: deterministic deferred regressions cover both preview-time and Photoshop-rewrite-time lock races; a dedicated Smart Object lifecycle spec and canonical file:// generated artifacts are synchronized.

### 2026-10-02 — Bind unshared Smart Object Save to the exact parent layer

- Исправлено: pending content Save for an ordinary unshared Smart Object can no longer publish into a different Smart Object object that replaces the parent slot with the same layer ID while preview preparation is awaiting.
- Authority model: post-await Save checks now share one source-aware predicate — exact object identity for ordinary unshared Smart Objects, linked-source identity for ZPE linked instances, and Photoshop source identity for native Smart Objects.
- Publication safety: stale same-ID replacement cancels before preview/content mutation, history, dirty/recovery/cache/tab or success feedback.
- Тесты/документация/сборка: deterministic replacement regression and AI-facing authority routing are synchronized with the canonical file:// browser artifacts.

### 2026-10-02 — Contain Smart Object Save preparation failures

- Исправлено: Smart Object content Save now catches synchronous target/embedded-document preparation failures inside the controller instead of leaking a rejected Promise through fire-and-forget save callers.
- Publication safety: failed preparation leaves parent/content documents, history, dirty/recovery/cache state and previews untouched while preserving the existing error/status/toast diagnostics.
- Authority ordering: Save claims its monotonic generation only after shared/native target discovery and embedded-document restoration succeed, so a newer failed preparation cannot revoke an older already-authorized Save.
- Тесты/документация/сборка: deterministic regressions cover canonical restore failure and older-authorized/newer-target-discovery failure; AI-facing boundary/codemap/test routing and canonical file:// generated artifacts are synchronized.

### 2026-10-01 — Contain Smart Object conversion preparation failures

- Исправлено: accepted **Convert to Smart Object** commands now catch synchronous preparation failures (including source-bounds 48 MP safety rejection) inside the controller instead of leaking a rejected Promise through fire-and-forget menu callers.
- Publication safety: failed preparation leaves the source layer, selection and history untouched while preserving the existing diagnostic error/status/toast path; the canvas safety limit is unchanged.
- Authority ordering: Convert claims its monotonic generation only after snapshot/bounds validation, embedded-document construction and clone normalization succeed, so a newer failed preparation cannot revoke an older already-authorized conversion.
- Тесты/документация/сборка: deterministic regressions cover direct canvas-budget failure and older-authorized/newer-failed overlap; AI-facing boundary/codemap/test routing and canonical file:// generated artifacts are synchronized.

### 2026-10-01 — Make overlapping Smart Object conversions latest-authorized-wins

- Исправлено: overlapping **Convert to Smart Object** commands now let only the newest conversion that passed target/type/lock/nesting/source-bounds preflight publish after asynchronous preview rendering.
- Authority model: Convert owns a monotonic generation separate from Smart Object Save; exact document/session/source-slot/object-state checks remain independent, and a blocked/rejected newer Convert does not revoke an already-authorized older conversion.
- UI/error safety: superseded preview successes and failures return silently before stale cancellation feedback, mutation, history, status/toast or error logging, so older work cannot overwrite a newer conversion result.
- Тесты/документация: deterministic deferred regressions cover both completion orders, superseded preview failure, rejected-newer preservation and ordinary exact-state cancellation; AI-facing routing now documents the separate Convert/Save generations.

### 2026-10-01 — Make overlapping Smart Object content saves latest-authorized-wins

- Исправлено: two overlapping Smart Object content saves against the same unchanged child/parent state now let only the newest command that passed pending/parent/lock preflight publish.
- Authority model: `src/document/smart-object-controller.js` now combines a controller-local monotonic Save generation with the existing exact content-session/snapshot and parent/layer/shared-source guards; a blocked newer Save does not revoke an older authorized continuation.
- Photoshop safety: generation is revalidated after preview preparation and native embedded-resource rewrite, so superseded prepared `liFD` work cannot publish resources, targets, history, dirty/recovery/cache/UI state; superseded failures are silent.
- Тесты/документация: deterministic deferred regressions cover both completion orders, superseded preview failure, rejected-newer preservation and Photoshop rewrite overlap; AI-facing boundaries and test routing now document the dual-authority contract.

### 2026-10-01 — Make overlapping native .zpe opens latest-authorized-wins

- Исправлено: two overlapping native project opens against the same document/session/history/change epoch now publish only the newest command that actually passed pending-edit and replacement preflight.
- Authority model: `src/document/project-controller.js` now combines a controller-local monotonic open generation with the existing exact document/session/history/change-serial ticket; blocked newer attempts do not cancel an already-authorized older open.
- UI/error safety: superseded reads and superseded read failures exit silently before parse/sanitize or feedback publication, so an older command cannot replace a newer project or overwrite its success/stale/error UI and logs.
- Тесты/документация: deterministic deferred regressions cover both completion orders, superseded failure, rejected-newer preservation and exact success side-effect order; the native IO spec and AI routing now document the dual-authority rule.

### 2026-10-01 — Make overlapping PSD/PSB imports latest-authorized-wins

- Исправлено: when two PSD/PSB opens overlap against the same document/session/history/change epoch, only the newest import that successfully passed replacement/file preflight may continue to publication.
- Authority model: the PSD import controller now owns a monotonic command generation in addition to the existing exact document/session/history/change-serial ticket; the two guards protect independent command-intent and editor-state races.
- UI/error safety: superseded work exits silently after file read, decode and later raster/embedded preparation awaits, so an older completion or failure cannot replace the newer document or overwrite its status/toast/alert/error reporting.
- Тесты/документация: deterministic deferred regressions cover both completion orders, a superseded decode failure and a rejected newer replacement decision that must not cancel the already-authorized import; AI-facing architecture and test routing now document the dual-authority contract.

### 2026-10-01 — Harden New Document replacement authority

- Исправлено: the delayed **File → New / Ctrl+N** dialog now binds its discard authorization to the exact originating document/session instead of allowing a later submit to act on whichever tab is active.
- Dirty-state safety: clean→dirty transitions and additional edits in an already-dirty document advance the monotonic change epoch and require a fresh discard confirmation; an unchanged dirty epoch that was already confirmed is not prompted twice.
- Transaction safety: stale-owner, rejected re-confirmation, pending-edit and factory-failure paths publish no replacement history/document/dirty/recovery/viewport state; successful creation keeps the existing factory-first publication order.
- Тесты/документация: focused regressions cover late dirty epochs, same-document/different-session staleness, owner replacement, no-double-confirm and exact success ordering; AI-facing boundaries and the test matrix now route future changes to the temporal-authority contract.

### 2026-10-01 — Harden Saved Path rename ownership

- Исправлено: Rename Saved Path now binds the delayed modal intent to the exact originating document instead of re-reading the active tab by numeric index at submit time, preventing a stale dialog from renaming another document's path.
- Target integrity: valid Photoshop path resource IDs are used to survive list reordering, but mutation additionally requires the exact original path object; removed or same-ID replacement targets fail closed, while sanitized ID-less paths use exact object identity as the fallback.
- History safety: stale, empty, same-name, removed and replaced targets publish no `Переименовать контур` history entry; a real same-owner rename still trims/caps the name and commits exactly once.
- Тесты/документация/сборка: focused PathsController regressions cover normal rename, tab switch, reorder, same-ID replacement and ID-less fallback; AI ownership maps and test routing document delayed modal callbacks as origin-bound commands.


### 2026-10-01 — Extract History panel renderer

- Refactor: History-list DOM rendering moved from `src/main.js` into `src/ui/history-panel-controller.js`; the composition root now supplies only the live history getter and canonical jump command.
- Session correctness: every panel render resolves the current mutable per-tab HistoryStack, so switching document sessions cannot leave rows bound to a stack captured when the controller was created.
- Исправлено: the Clear History button no longer calls the removed `updateHistory()` helper; it clears the current stack and routes through the single `updateAll()` refresh path, avoiding a runtime `ReferenceError`.
- Behavior/tests/build/docs: exact row order, marker/class/title/native disabled semantics, click delegation, bottom scroll, empty state, live rebinding, Clear History callback closure and classic `file://` bundle order are regression-guarded; AI ownership maps and the test matrix now point to the narrow renderer.


### 2026-09-29 — Tiled native retouch regions and lazy Clone/Heal snapshots

- Memory/runtime: native v2 Clone/Heal/Blur/Smudge/Dodge/Burn now reuse the stroke-scoped tile working set instead of materializing the full 16/32-bit RGB/CMYK plane before editing.
- Neighborhood correctness: the working set exposes bounded region reads/writes; Blur reads kernel halo across tile boundaries, Smudge reads the union of destination/source footprints, and only pixels that actually change mark tiles dirty.
- Clone/Heal semantics: stroke start creates a separate lazy read-only tile working set from the original serialized source. Source tiles are decoded on demand, so later dab samples remain immutable without a mandatory full-plane clone.
- Dodge/Burn/Blur coverage keeps global pixel coordinates across moving regions, preserving overlap behavior independently of tile boundaries.
- Тесты/документация: regressions cover region dirty identity, lazy tiled Dodge, cross-tile Blur, Clone snapshot routing and retouch gesture opt-in; TILED_RASTER/AGENTS/PROJECT/CODEMAP/README were updated for Stage 17d.

### 2026-09-29 — Tiled interactive Brush/Eraser working set

- Memory/runtime: interactive native Brush/Eraser on `zpe-pixel-buffer-source-v2` no longer materialize the full 16/32-bit RGB/CMYK plane at stroke start; a stroke-scoped working set lazily decodes only intersecting tiles and keeps dirty/preview-dirty tile sets.
- Preview: the existing full RGBA8 display canvas is initialized tile-by-tile, then only dirty tiles are tone-mapped/repainted during the stroke; layer filters remain preview-only and are not baked into the persisted canonical preview.
- Precision: untouched tile payloads stay byte-identical; Eraser promotes RGB→RGBA / CMYK→CMYKA tile-by-tile and serializes untouched alpha-promoted tiles sequentially instead of holding a second full source plane.
- Ownership: exact document/layer paint guards and async publication remain unchanged; retouch/flood/inpaint still use the documented contiguous compatibility boundary.
- Тесты/документация: new regressions cover lazy tile loading, selective persistence, alpha promotion and native Brush routing; TILED_RASTER/AGENTS/README document the Stage 17c boundary.


### 2026-09-29 — Tile-local high-depth raster mutations

- Precision/memory: `zpe-pixel-buffer-source-v2` получил bounded tile mutation visitor — Line и selection clear меняют native RGB/CMYK 16/32-bit samples по одному tile, не материализуя полный high-depth plane; untouched tile payloads сохраняются byte-for-byte.
- Alpha/safety: clear может повысить RGB→RGBA / CMYK→CMYKA по tile с предварительной проверкой document byte budget; invalid grid/visitor result fail-closed до publication.
- Transactions: current-layer и merged visible-layer clear сохраняют exact-owner/all-or-nothing guards; high-depth no-op больше не проваливается в Canvas8 и не теряет precision.
- Compatibility: общий high-depth fallback reserialize теперь adaptive v1/v2, поэтому крупный source после поддержанной contiguous операции сохраняет tiled persistence.
- Тесты/документация: regressions покрывают selective tile rewrite, alpha promotion, command routing и merged no-op; `TILED_RASTER.md` фиксирует оставшиеся boundaries.


### 2026-09-29 — Tiled high-depth raster source foundation

- Memory architecture: добавлен backward-compatible `zpe-pixel-buffer-source-v2` — strict row-major tiled container для native RGB/CMYK 8/16/32-bit samples; adaptive PSD/PSB import переводит sources от 8 MiB на 256×256 tiles, сохраняя существующий 48 MiB precision budget.
- Render path: RGB v2 preview декодирует и tone-map-ит по одному tile без второго full high-depth plane; staging использует `OffscreenCanvas`, когда он доступен, с Canvas fallback.
- Compatibility/safety: legacy v1 читается без миграции; mutable contiguous consumers материализуют v2 через прежний API. Sanitizer fail-closed проверяет grid order/geometry/byte budgets и ограничивает tile count.
- Тесты/документация: regressions фиксируют RGB16/CMYK Float32 exact round-trip, edge tiles, adaptive policy, visitor semantics и malformed-grid rejection; docs честно фиксируют оставшиеся non-tiled boundaries.


### 2026-09-29 — Native high-depth Select & Mask output

- Precision: explicit `Новый растровый слой + маска` no longer downgrades or refuses native PixelBuffer sources; RGB/CMYK 16-bit and Float32 edge-color cleanup now runs directly on native color samples while source alpha remains exact.
- Safety: async publication keeps the exact originating `highDepthSource` identity, serializes the duplicate only after revalidation, and refuses publication before mutation when the shared 48 MiB PixelBuffer budget cannot hold both source and non-destructive output.
- Preview/runtime: the output layer receives a regenerated display preview through the canonical raster persistence bridge while the native serialized source remains authoritative.
- Тесты/документация: RGB16 and CMYK Float32 regressions cover native color cleanup/alpha preservation, controller tests cover native output routing, and the mask architecture/test matrix document the new precision contract.


### 2026-09-29 — Select & Mask edge-color decontamination

- Refinement: Select & Mask can now decontaminate partially selected edge colors from nearby confident foreground samples, while keeping mask alpha and source alpha semantics separate and deterministic.
- Output safety: mask-only remains the default non-destructive path; pixel decontamination requires explicit `Новый растровый слой + маска`, which keeps the original source hidden instead of overwriting it and publishes one guarded history transaction.
- Precision/performance: full-resolution raster output is capped at 12 MP with bounded edge/color work budgets, and native PixelBuffer RGB/CMYK sources are refused rather than silently downgraded to RGBA8.
- Тесты/документация: pure color-cleanup regressions, controller publication/precision guards, Stage 9e source contracts and the raster-mask architecture guide cover the new path.


### 2026-09-29 — Texture-aware Content-Aware Fill

- Quality: Content-Aware Fill now refines smaller completed holes with deterministic PatchMatch-style neighbour propagation and bounded pseudo-random donor search, so repeated textures can be reconstructed from real source samples instead of ending at a boundary-weighted blur.
- Precision: the same refinement works directly on typed RGB/CMYK 8/16/32-bit samples; candidate donor centers and source-patch samples must stay outside the frozen original selection, and the winning donor copies the full native sample including alpha.
- Safety/performance: the existing 8 MP layer and 2 MP fill gates remain; PatchMatch refinement is capped at 250k selected pixels and larger fills deliberately keep the deterministic boundary-synthesis fallback.
- Тесты/документация: regressions cover deterministic stripe-texture recovery and the explicit fallback path; a dedicated architecture contract documents ownership, precision, budgets and the fact that this is a bounded PatchMatch-style implementation rather than Adobe's proprietary or ML fill.


### 2026-09-29 — Independent raster mask link/unlink transforms

- Masks: raster masks now persist an explicit linked/unlinked relationship plus a compact relative affine transform; Layer and context menus can toggle linkage without rewriting mask pixels.
- Transform safety: when a mask is unlinked, nudge/align/fit and interactive Move/Resize/Rotate compensate the mask from the command/gesture baseline, keeping mask coverage fixed in document space; cancel restores both layer and mask exactly.
- Rendering/PSD: runtime composition and PSD/PSB export consume the same relative transform, while relinking preserves the current offset and only changes future transform behavior.
- Compatibility/tests/docs: old projects default to linked identity masks; affine values are bounded/sanitized; new regressions cover transform invariance, cancellation, controller ownership, menu wiring and generated file:// artifacts.

### 2026-09-29 — Professional raster layer-mask controls

- Masks: raster layer masks now persist explicit invert, density and feather controls; Layer/context menus expose properties, invert and enable/disable commands without rewriting the source bitmap.
- Rendering: one bounded alpha transform owns feather → invert → density semantics for Canvas8 and high-depth display paths, while show-all masks remain compact and exact.
- PSD/PSB: mask controls are baked into exported mask alpha for visual compatibility, including explicit show-all masks when runtime controls require a real mask channel.
- Safety/tests/docs: property dialogs bind to the exact mask object, Select & Mask revalidates the exact prior mask before async replacement, stale/replaced/locked targets publish no history, and new schema/math/controller/export regressions plus a dedicated AI-facing mask contract document the boundary.

### 2026-09-29 — Content-Aware Fill foundation

- Feature: в меню «Правка» добавлена контент-заливка активного выделения на текущем растровом слое; алгоритм идёт от границы выделения внутрь и использует только неизменяемые donor-пиксели вне hole, поэтому synthesized samples не размазываются рекурсивно.
- Precision: один model-agnostic core работает с Uint8/Uint16/Float32 samples; native 16/32-bit RGB и CMYK редактируются через PixelBuffer и существующий exact-owner high-depth persistence без скрытого RGBA8 fallback.
- Safety: команда фиксирует selection snapshot до async Canvas preparation, повторно проверяет exact document/layer перед публикацией, подавляет history/status при stale persistence и ограничивает рабочий слой 8 МП, а hole — 2 МП для предсказуемой памяти.
- Тесты/документация/сборка: добавлены pure inpaint regressions, Canvas8/high-depth command tests, bundle-order guard и AI-facing ownership maps; file:// bundle/cache manifest регенерированы.

### 2026-09-29 — Extract history navigation owner

- Refactor: Undo / Redo / jump-to-history runtime transactions move from `src/main.js` into `src/workspace/history-navigation-controller.js`; History panel DOM and menu/keyboard/button routing remain composition concerns.
- Session safety: every command resolves the current mutable per-session HistoryStack at invocation time instead of capturing a stack during controller composition, while pending edits still block before any stack mutation.
- Behavior preservation: Undo/Redo keep selection → raster cleanup, Jump keeps raster → crop → selection cleanup, and all successful navigation preserves restore → `updateAll()` → dirty → exact status ordering; semantic no-ops publish nothing.
- Тесты/документация/сборка: direct owner regressions cover fail-fast bridges, blocked/no-op paths, exact publication ordering and live history rebinding; composition guards lock routing and file:// bundle order, with AI maps/test matrix updated to the canonical owner.

### 2026-09-29 — Extract New Document lifecycle owner

- Refactor: File → New / Ctrl+N dirty-confirm, exact modal schema and replacement transaction move from `src/main.js` into `src/document/new-document-controller.js`; the composition root now only wires explicit ports and routes menu/keyboard/recovery actions.
- Shared policy: PSD/PSB and native `.zpe` open flows reuse the same extracted document-replacement confirmation policy instead of depending on a composition-root helper.
- Atomicity: canonical `createDocument` validation runs before any publication; success preserves fresh `HistoryStack(80)` → document/session replacement → clean state → immediate recovery → fit-to-view order, while validation failures keep the modal open with zero partial replacement.
- Тесты/документация/сборка: direct owner tests cover preflight, exact confirmation/schema, submit recheck, ordered publication and failure rollback; a source/bundle guard locks composition routing and classic-script evaluation order; AI maps/test matrix now point to the canonical lifecycle owner.

### 2026-09-29 — Extract Document Background dialog orchestration owner

- Refactor: Image → Document Background modal schema/options, exact open-time owner capture and stale-result presentation move from `src/main.js` into directly tested `src/ui/document-background-controller.js`; the composition root now only wires explicit ports and routes the Image menu action.
- Owner safety: delayed Apply keeps the exact originating document while the dynamic “Основной цвет” option is sampled once per dialog open through an explicit primary-color port, so tab switches cannot redirect a late command.
- Behavior preservation: transparent/white/black/current-primary options, `Применить`, existing no-pending-guard policy, REJECTED status and normal COMMITTED/NOOP modal-close semantics remain unchanged; persisted no-op/history policy stays in `src/document/background-command-controller.js`.
- Тесты/документация/сборка: direct UI-owner regressions cover bridge validation, schema, dynamic sampling, captured-owner routing and all command outcomes; architecture guards enforce the split and classic bundle dependency order, with AI maps/test matrix updated to the canonical owners.

### 2026-09-29 — Extract document resize dialog orchestration owner

- Refactor: Image Size / Canvas Size modal schema, all nine anchor labels, repeated pending-edit guard and command-result presentation move from `src/main.js` into `src/ui/document-resize-controller.js`; the composition root now only wires the UI owner to the persisted command owner and routes menu actions.
- Owner safety: each dialog still captures the exact originating document at open and submits that owner to `src/document/resize-command-controller.js`, so tab replacement cannot redirect a delayed resize into another document.
- Behavior preservation: INVALID and REJECTED keep the modal open with the existing status/toast messages, while COMMITTED and semantic NOOP keep the generic modal controller's normal close behavior without duplicate history or UI publication.
- Тесты/документация/сборка: direct UI-controller regressions cover schema/guards/owner capture/outcome routing; architecture guards enforce the split and classic file:// bundle dependency order; AI maps and the test matrix point to the new canonical owner.

### 2026-09-29 — Extract document export orchestration owner

- Refactor: Export modal/command orchestration moves from `src/main.js` into `src/document/export-controller.js`; `main.js` now only composes the owner and routes menu/quick-export actions.
- Async safety: the controller repeats the pending-edit guard on submit, freezes exactly one detached document snapshot before the first async export boundary, and never publishes a partial download on render/preparation/codec failure.
- Format boundaries: PNG/JPEG/WebP quality + filename routing, PSD/PSB codec selection, ICC extraction cap and writer resource limits are covered directly while PSD document preparation remains in `src/document/psd-export-controller.js` and binary layout in `src/formats/psd.js`.
- Test/docs hygiene: VM/source-oracle tests no longer depend on the removed Export block as a text delimiter; direct controller coverage, architecture guards, `DOCUMENT_EXPORT.md` and AI/test routing document the canonical boundary.

### 2026-09-29 — Extract native project IO owner

- Refactor: native `.zpe` open/save orchestration moves from `src/main.js` into `src/document/project-controller.js`; incoming-file classification, schema, recovery storage and Smart Object persistence stay with their existing owners.
- Async safety: direct tests pin preflight → exact document/session/history/change-serial snapshot → read/parse/sanitize → revalidation → one publication; stale/pending/invalid outcomes publish no partial project state.
- Save semantics: regular `.zpe` download keeps immediate recovery without falsely marking the document clean; Smart Object content tabs still delegate to their owner.
- AI/build hygiene: source-eval project-open tests are replaced by direct owner tests, recovery assertions target the canonical owner, and a narrow project-IO spec documents the boundary.

### 2026-09-28 — Learning Center guided mastery loop

- Learning method: каждый урок теперь идёт по циклу «понять → сделать → проверить → закрепить»: ментальная модель и правило выбора, практический чек-лист на реальном холсте, проверка знаний с объяснениями и самопроверка мастерства.
- Progress gate: урок нельзя случайно зачесть одним кликом — завершение открывается только после практики, самопроверки и мини-теста; ранее пройденные v1-уроки мигрируют в v2 без потери прогресса.
- UX: добавлены прогресс по уровням «База / Уверенно / Продвинуто», метрики практики и проверок, состояния «В процессе / Готов / Освоен» и действие «Закрыть Центр и практиковаться».
- Regression/build/docs: unit- и file:// smoke-тесты закрепляют migration/readiness/checklists/quiz/persistence; AI-facing карта обновлена, browser bundle и cache manifest регенерированы.

### 2026-09-28 — Learning Center mastery curriculum

- Learning UX: короткая статическая памятка заменена отдельным 10-урочным маршрутом «База → Уверенно → Продвинуто» с целями, практикой на реальном холсте, критериями мастерства, типичными ошибками, шпаргалкой и итоговым проектом.
- Progress: пользователь вручную отмечает реально пройденные этапы; прогресс/последний урок сохраняются только локально в браузере и восстанавливаются после закрытия Центра.
- Accessibility/responsive: Центр получил отдельную широкую адаптивную оболочку, нативные кнопки навигации, progressbar, видимый focus, Escape, focus loop для info-dialog и reduced-motion fallback.
- Architecture/tests: учебный контент и state вынесены из `src/main.js` в `src/ui/learning-center-controller.js`; добавлены unit/source guards и file:// browser-smoke для открытия, прогресса, persistence, Escape и возврата focus.

### 2026-09-28 — In-app Learning Center

- UX: в меню «Помощь» добавлен «Центр обучения» перед справкой по горячим клавишам; «О программе» отделено визуальным разделителем.
- Onboarding: новый встроенный экран даёт пятиминутный маршрут от открытия изображения и навигации до слоёв, базовых инструментов, сохранения проекта и экспорта.
- Safety/learning: центр отдельно напоминает сохранять редактируемый `.zpe`, предлагает короткое практическое упражнение и направляет к полной справке по горячим клавишам.
- Regression/build: тест закрепляет wiring меню и ключевой учебный контент; file:// bundle и cache manifest должны быть перегенерированы вместе с исходником.

### 2026-09-28 — Extract canvas viewport navigation owner

- Refactor: zoom clamp/no-op policy, active-session zoom synchronization, canvas/overlay refresh, pointer-anchored correction and fit-to-view orchestration move from `src/main.js` into `src/workspace/viewport-controller.js`; keyboard/menu/wheel dispatch and pan gestures stay in the runtime composition root.
- Behavior preservation: the canonical 10%–1600% range, `1e-6` no-op threshold, one-shot `requestAnimationFrame` anchoring seam, 90 px fit padding, fit scroll reset and per-tab zoom persistence are covered by direct deterministic tests.
- AI/build hygiene: architecture/source guards point to the new owner, a narrow viewport specification documents ownership and temporal behavior, and the generated `file://` bundle loads the owner before `src/main.js`.

### 2026-09-28 — Split Selection Clipboard async owners

- Refactor: Selection Copy/Cut rendering, frozen intent capture, OS Clipboard write and latest-command continuation move into `src/selection/clipboard-copy-cut-controller.js`; `src/selection/clipboard-controller.js` becomes the stable facade and keeps Paste/native-paste/fallback lifecycle.
- Ownership hygiene: `clipboardCommandGeneration` and `pasteGeneration` now live in separate canonical owners while the public API consumed by `src/main.js` remains unchanged; destructive raster/history policy stays behind existing mutation ports.
- Regression/build/docs: source-contract tests are retargeted to the canonical owner, structural guards prevent generation domains from recombining, the file:// build graph loads the new owner before the facade, and `SELECTION_CLIPBOARD.md` records the reusable async contract.

### 2026-09-28 — Latest-owner overlapping Selection Clipboard commands

- Concurrency safety: each copy/cut invocation gets a controller-local monotonically increasing generation; a newer command supersedes older same-document/same-layer work after async render or OS Clipboard boundaries.
- Mutation/history safety: superseded Cuts cannot enter a later destructive merged/current-layer clear; an optional continuation predicate is propagated through merged preparation and Canvas8/native high-depth persistence, so ownership lost during an internal await aborts before pixel/history publication; post-clear completion then revalidates generation + exact context before transient UI or success publication.
- UI/error ownership: stale generations cannot clear a newer selection, force Move, or overwrite newer success/error status/toast; rejected stale Clipboard promises are observable in diagnostics without taking UI ownership back.
- Regression/docs: deterministic deferred-Promise coverage pins newer-first/older-first overlap ordering, selected-layer overlap, Copy→Cut/Cut→Copy semantics and stale rejection suppression; AI-facing boundary/test docs now record the separate copy/cut generation contract.

### 2026-09-28 — Origin-bound async Selection Clipboard copy/cut

- Correctness: copy/cut freezes exact originating document/session, full cloned selection geometry, copy mode and selected-layer identity before rendering or Clipboard awaits; copied PNG and later Cut consume the same intent.
- Async safety: context is revalidated before OS Clipboard write and before destructive continuation; same-ID document/layer replacements cannot receive a late clear or history publication.
- UI ownership: stale completion cannot clear a newer selection or force a newer tool; normal non-stale completion still clears the marquee and switches to Move.
- Regression/docs: deterministic deferred-Promise tests cover selection replacement, same-bounds geometry, stale targets, ordering and Clipboard failures; lower destructive ports accept caller-owned frozen context without weakening exact publication guards.


### 2026-09-27 — Frozen selection semantics for merged raster batches

- Correctness: merged multi-layer selection clearing now captures one cloned full selection-shape snapshot before target discovery and async preparation, so later targets cannot silently switch to a newer marquee/lasso/polygon/magnetic selection while the batch is pending.
- Precision/path consistency: target intersection, native 16/32-bit RGB/CMYK selection predicates and Canvas8 clipping consume the same captured geometry; clearing or replacing the live selection during an await no longer turns a later target into a full-layer or differently shaped clear.
- State ownership: the batch never restores or overwrites a newer live selection; the existing exact document/session/target-set/effective-lock all-or-none publication gate remains unchanged.
- Regression/docs: deterministic snapshot handoff tests and source guards pin the immutable-input contract, and the raster persistence/boundary/AI-routing docs now distinguish frozen preparation inputs from exact publication authority.


### 2026-09-27 — Atomic exact-target merged selection clearing

- Correctness: merged multi-layer selection clearing now validates the complete exact source-layer set after async raster/high-depth preparation; same-ID replacements and removed targets cannot receive or authorize a late prepared result.
- Transaction safety: effective locks are rechecked immediately before publication and any stale target rejects the whole batch before the first persisted write, so prepared high-depth mutations, rasterized replacements and history publish all-or-none.
- Regression/docs: deterministic stale-target, removal, late-lock, high-depth and preparation-failure tests plus an architecture guard reject the previous ID-only publication seam; the canonical raster-persistence spec now documents the reusable multi-target contract.


### 2026-09-27 — Exact-owner native high-depth raster persistence

- Correctness: native 16/32-bit RGB and CMYK paint caches now bind to the exact originating document and exact raster-layer objects; same-ID replacement documents/layers cannot inherit a stale typed working buffer or preview override.
- Async safety: current-layer high-depth publication now follows capture → prepare/serialize → await PNG preview → exact owner/target revalidation → atomic metadata publication; paint gestures additionally revalidate the exact captured working buffer before commit.
- Caller/history hygiene: native brush/eraser/retouch gestures plus high-depth line/fill/current-layer clear carry captured owner/target authority into persistence; stale results publish no layer write, Undo entry or success status, while encoding failures remain observable and clear unsaved native gesture state.
- Regression/docs: direct tests cover cache identity, normal native publication, active/same-ID document replacement, same-ID layer replacement, generic command stale publication and serialization failure; architecture/source guards and `RASTER_PERSISTENCE.md` now document the shared Canvas8/native ownership pattern.

### 2026-09-27 — Owner-bound Canvas8 raster persistence

- Correctness: reusable Canvas8 paint buffers now bind to the exact originating document and exact raster-layer objects instead of only a reusable layer ID; same-ID document/layer replacements cannot inherit a stale buffer or late PNG publication.
- Async safety: `ensureRasterBuffer(owner, layer)` prepares async raster materialization in a local candidate and publishes shared buffer state only after revalidation; `persistPaintLayer(owner, layer)` revalidates exact owner, target and captured Canvas immediately after PNG encoding and before the first persisted write.
- Caller ownership: fill/line/selection-clear commands and Canvas8 paint gestures hand exact document/layer authority to the raster owner; paint drag movement no longer re-resolves a same-ID layer from mutable current-document state, and clone-source preparation aborts if its owner changes while preparing the raster buffer.
- Regression/docs: controller tests cover exact cache identity, normal publication, same-ID document/layer replacement and serialization failure; command/gesture tests prove owner handoff and stale history/success suppression; `RASTER_PERSISTENCE.md` records the reusable Canvas8 contract for future AI/Codex passes.


### 2026-09-27 — Canonical persisted Gradient command controller

- Refactor: persisted Gradient Canvas preparation, PNG serialization, Raster-layer creation and history publication move out of the large `src/main.js` composition root into `src/painting/gradient-command-controller.js`; visual Gradient preview stays in `src/main.js`.
- Exact-owner reliability: Gradient drag now captures the originating document object. The command validates that exact owner before consuming live selection state and again immediately after async PNG serialization, so tab switches and same-ID document replacements cannot redirect a late Gradient into another document.
- Behavior/transaction hygiene: linear/radial geometry, colors + white fallback, opacity, selection clipping, shared `paintPersisting` exclusion, Raster schema, Russian statuses/toast and the single `Добавить градиент` history label are preserved; the busy guard is released in `finally` for success/error/stale outcomes.
- Regression/docs/build: direct delayed-serialization tests cover stale/same-ID replacement, busy/error cleanup and Canvas semantics; pointer source harness + architecture guards are retargeted; `GRADIENT_COMMAND.md` records the reusable capture → prepare → await → revalidate → publish pattern, and the canonical file:// build graph includes the new owner.

### 2026-09-27 — Canonical transient Crop gesture / overlay controller

- Refactor: transient Crop gesture ownership, normalized draft rectangle, final-release geometry, 10×10 pointer acceptance gate, per-document session-safe draft snapshot/restore and crop overlay/grid move out of the large `src/main.js` composition root into `src/interaction/crop-gesture-controller.js`.
- Exact-owner/session safety: active Crop gestures capture the originating document object, stale/replaced owners cannot yield a persisted crop intent, and session restore revives only immutable rectangle presentation data — never active pointer ownership.
- Ownership hygiene: persisted canvas/layer geometry and the single `Кадрирование` history publication remain in `src/document/crop-command-controller.js`; Crop-to-Selection keeps its separate 1×1 gate; generic pointer capture remains in `pointer-lifecycle-router.js`.
- Regression/docs/build: direct controller tests cover reverse drags, immutability, stale/undersized releases, cancellation and exact overlay metrics; VM pointer harnesses and architecture guards are retargeted; `CROP_INTERACTION.md` records the reusable split and AI documentation rules now require targeted specs/patterns when a stable contract would otherwise need rediscovery.

### 2026-09-27 — Canonical selected-layer transform surface controller

- Refactor: read-only selected-layer Move / Resize / Rotate discovery, control hit-testing, frame/handle/name-badge drawing, rotated resize cursors and topmost Move targeting move out of the large `src/main.js` composition root into `src/interaction/layer-transform-surface-controller.js`.
- Behavior preservation: frame visibility/lock accents, non-Move corner dots, Move resize/rotate controls, zoom-aware `10 / zoom` hit tolerances, canvas-clamped rotation handle, reverse z-order target discovery, recursive group locks and the exact `Слой` fallback remain unchanged.
- Ownership hygiene: pointer-down now consumes semantic rotate/resize/move intents from the read-only surface while actual transform mutation, Smart Snap, history/no-op/finalization and rollback remain in `layer-transform-gesture-controller.js`; discrete nudge/center/align/fit remains in `layers/transform-command-controller.js`.
- Regression/docs/build: direct surface tests cover drawing, lock/visibility, geometry, cursor precedence, topmost targeting, text-preview display routing and read-only state preservation; source/architecture guards route future agents to the canonical owner and the file:// build graph includes the new module.


### 2026-09-27 — Canonical new Pen path publication command controller

- Refactor: final persisted publication of a brand-new Pen draft moves out of the large `src/main.js` composition root into `src/interaction/pen-path-command-controller.js`; bounds/localization, Shape-path construction, exact-owner publication and the single `Добавить Bézier-контур` history entry now have one focused owner.
- Behavior preservation: drafts are still consumed before publication; fewer than two points and geometry below the existing one-pixel extent remain zero-history no-ops, handle coordinates still participate in bounds, nodes localize to layer space with smooth/corner normalization, and name/path-closed/fill/stroke/stroke-width/opacity values retain the existing Pen mapping.
- Exact-owner safety: publication verifies the originating document before planning and again immediately before the first persisted write, so stale/replaced owners cannot receive a new path or history entry.
- Regression/docs/build: direct command tests cover bridge validation, too-short/degenerate/invalid no-ops, handle-inclusive localization/style mapping, open/closed paths and stale pre-write replacement; architecture/source guards keep publication logic out of `main.js`, AI routing docs point to the new owner, and the canonical file:// bundle graph includes it.

### 2026-09-27 — Canonical new Pen draft gesture controller

- Refactor: transient creation of a brand-new Pen path moves out of the large `src/main.js` composition root into `src/interaction/pen-draft-gesture-controller.js`: draft points/hover, double-click finish intent, per-point handle gesture, release status classification and cancel/reset/consume state now have one explicit owner.
- Behavior preservation: the close threshold remains `4 / zoom`; handle movement remains `1 / zoom`; new nodes start cornered with null handles; normal drag mirrors `handleIn` and marks smooth, Alt-drag keeps an independent `handleOut` with corner semantics; the three existing Russian release statuses and minimum-two-points warning are preserved.
- Correctness/safety: `pointerup` now applies its final coordinate before classifying the new handle, closing the gap where a release without a final `pointermove` could leave geometry at the previous point; draft gestures bind exact draft+node identity so reset/replacement cannot redirect a stale cancel or update into a replacement draft.
- Boundary/history hygiene: drafting owns no persisted layer mutation or history; `src/main.js` still owns bounds/localization and final Shape + `Добавить Bézier-контур` publication, while pointercancel/Escape delegate exact transient-node rollback and tool/document/session resets delegate the controller reset seam.
- Regression/docs/build: direct controller tests cover finish intent, thresholds, smooth/Alt modes, immutable snapshots, final release, cancellation, stale identity and invalid input; architecture/source guards prevent `penDraft`/`pen-handle` state from returning to `main.js`; AGENTS/CODEMAP/BOUNDARIES/AI workflow/test matrix route future agents directly to the canonical owner.

### 2026-09-27 — Canonical existing Bézier corner command controller

- Refactor: the one-shot Alt-click existing-anchor → corner mutation/history policy moves out of `src/main.js` into `src/interaction/path-control-command-controller.js`; the composition root now only distinguishes a handled command from drag fallback.
- Exact-owner safety: the command revalidates the active document, resolves the exact live Shape / Vector Mask / Saved Path target through the read-only surface owner, rechecks recursive layer locks immediately before mutation, and rejects stale/replaced/missing targets without redirected writes or history.
- Behavior preservation: real conversions still clear both handles, set `kind='corner'` and publish the three established source-specific history labels; already-corner/no-handles anchors remain a semantic no-op with exact status `Bézier-узел уже угловой` and no history entry.
- Regression/docs/build: direct command tests cover all three sources, ignored handle/non-Alt intent, no-op, stale/owner/recursive-lock rejection; surface identity coverage and architecture/source guards prevent mutation policy drifting back into `src/main.js`, AI routing docs now distinguish surface → one-shot command → gesture → new Pen draft, and the canonical bundle graph includes the new owner.

### 2026-09-27 — Canonical existing Bézier path-control surface controller

- Refactor: read-only discovery/projection/hit-testing/path tracing/control drawing/cursor feedback for existing Shape paths, Vector Masks and Saved Paths moves from the large `src/main.js` composition root into `src/interaction/path-control-surface-controller.js`; pointer/tool dispatch, Alt-click corner conversion and new `penDraft` / `pen-handle` creation remain outside.
- Behavior preservation: Saved Path edit mode keeps precedence and invalid-index cleanup; matching selected Vector Masks and Shape paths retain visibility rules; recursively locked controls remain visible with the locked style but are excluded from hit/edit targeting; handles still beat anchors and the hit radius remains `8 / zoom`.
- Overlay/cursor hygiene: layer-backed controls still use canonical layer→document projection, Saved Paths stay in document coordinates, vector/saved outlines retain dashed source styling, control metrics remain zoom-stable, and Canvas state is paired with `save()` / `restore()` while cursor feedback runs only for idle Pen interaction.
- Regression/docs/build: direct surface tests cover target precedence, invalid edit cleanup, visibility/lock policy, projection/hit priority/radius, open/closed cubic tracing, source styles/metrics and cursor guards; legacy source tests and architecture/AI maps are retargeted, and the canonical file:// build graph includes the new owner.

### 2026-09-27 — Canonical existing Bézier path-control gesture controller

- Refactor: dragging existing Shape-path, Vector Mask and Saved Path anchors/handles moves from direct mutation/history logic in `src/main.js` into `src/interaction/path-control-gesture-controller.js`; hit-testing, control drawing/status, Alt-click corner conversion and new `penDraft` / `pen-handle` creation remain in the composition root.
- Exact-owner safety: each gesture captures the originating document plus exact layer/path/subpath/node identities, uses stable Saved Path resource IDs when available, re-resolves those identities on update/finalize/cancel, and honors recursive effective layer locks so stale/same-ID replacement targets cannot receive redirected writes.
- Correctness fix: the `1 / zoom` drag threshold is now a mutation boundary as well as a history boundary — sub-threshold previews are restored to the captured baseline, closing the previous case where a micro-move could persist without an Undo entry. Returning to baseline likewise publishes zero history, while a real edit preserves the six established anchor/handle labels.
- Gesture semantics/reliability: layer-backed coordinates still localize through `documentPointToLayerPixel`; anchor moves translate both handles, Shift+anchor starts `handleOut`, smooth handles mirror until Alt breaks symmetry, final pointer-release geometry is applied even without a last `pointermove`, and pointercancel/Escape share the same exact-target rollback primitive.
- Regression/docs/build: direct controller tests cover Shape/Vector Mask/Saved Path edits, stable Saved Path identity, modifiers, threshold/no-op, final release, stale/replaced/missing/locked targets and rollback; legacy source tests and architecture guards are retargeted to the canonical owner, AI routing/docs are updated, and the generated file:// bundle graph includes the module.

### 2026-09-27 — Canonical interactive layer transform gesture controller

- Refactor: selected-layer Move / Resize / Rotate drag transactions move from direct geometry/history mutation in `src/main.js` into `src/interaction/layer-transform-gesture-controller.js`; generic Pointer Events capture remains in `pointer-lifecycle-router.js`, while hit-testing/cursor/tool dispatch stay in the composition root.
- Exact-owner safety: each gesture captures originating document + stable layer ID + object identity, re-resolves that exact target on update/finalize/cancel, honors recursive effective locks, and rejects stale/missing/same-ID replacement targets without redirecting writes or history.
- Gesture semantics: Shift axis lock, Smart Snap + Ctrl bypass, zoom-stable snap threshold, Resize Shift/Alt modifiers, minimum handle size and Rotate Shift 15° snapping keep their existing canonical geometry helpers; final release coordinates are applied even when no last `pointermove` arrives.
- History/cancel hygiene: real transforms publish exactly one preserved history label; return-to-baseline and unchanged Resize/Rotate finishes publish zero Undo; pointercancel/lost-capture/Escape share controller rollback so baseline restoration cannot target another document/layer.
- Regression/docs/build: direct transaction tests cover live preview, modifiers, snapping, final release, no-op, stale/replaced/missing/locked targets and cancel rollback; old source-slice tests now assert delegation, architecture/AI maps point to the canonical owner, and the generated file:// bundle includes the module.

### 2026-09-27 — Canonical document Crop command controller

- Refactor: persisted Crop geometry mutation/history moves from `src/main.js` into `src/document/crop-command-controller.js`; pointer gesture/overlay/cancel state and Crop-to-Selection UI gates stay with their existing interaction owners.
- Atomicity/safety: Crop now validates finite positive input, preserves legacy rounding, proves canvas safety, stages every final layer position against `MAX_LAYER_POSITION`, and revalidates the exact originating document immediately before the first persisted write.
- History hygiene: a full-document crop is a persisted semantic no-op with zero Undo/dirty publication while still completing the existing transient crop/selection/brush cleanup and viewport fit once; real crops publish exactly one preserved `Кадрирование` entry.
- Regression/docs/build: direct controller coverage adds stale/replacement/pre-write guards, invalid geometry and overflow atomicity; pointer/source guards and AI-routing docs point to the canonical owner, and the file:// build graph includes it.

### 2026-09-27 — Canonical document background command controller

- Refactor: persisted Image → «Фон документа…» mutation/history policy moves from the delayed modal callback in `src/main.js` into `src/document/background-command-controller.js`; modal markup/options/status and persisted schema/rendering remain with their existing owners.
- Stale-document fix: the dialog captures its originating document and Apply revalidates exact object identity immediately before mutation, so switching tabs or replacing the active document cannot redirect a stale background change.
- History hygiene: applying the already-selected background is now a semantic no-op with zero Undo/dirty/recovery publication; a real change publishes exactly one preserved `Фон документа` history entry.
- Regression/docs/build: direct controller tests cover bridge requirements, supported values, no-op, stale/replacement ownership and pre-write revalidation; architecture/AI-routing docs and the canonical file:// build graph point to the new owner.


### 2026-09-27 — Canonical document resize command controller

- Refactor: persisted Image Size and Canvas Size mutation/validation/history policy moves from delayed modal callbacks in `src/main.js` into `src/document/resize-command-controller.js`; modal markup, pending-edit UI guard and status presentation remain in the composition root.
- Stale-document fix: each dialog captures its originating document and Apply revalidates that exact owner immediately before mutation, so switching tabs while a resize modal is open cannot resize the newly active document.
- Atomicity/history: Image Size stages `checkedCanvasSize` + `imageResizeTransforms`; Canvas Size stages all nine-anchor shifts + `MAX_LAYER_POSITION` validation before writing. Invalid/no-op/stale paths leave document, transient selection/crop state and history untouched; real commands publish once.
- Тесты/документация/сборка: the VM/source-slicing resize test is replaced by direct controller regressions; architecture/AI-routing docs and the canonical file:// build graph point to the new owner.


### 2026-09-27 — Canonical discrete layer transform command controller

- Refactor: synchronous selected-layer nudge, center, canvas alignment and fit-to-canvas commands move from direct geometry mutation in `src/main.js` into `src/layers/transform-command-controller.js`; pointer Move/Resize/Rotate gestures and Properties live preview stay unchanged.
- Correctness/history: every command re-resolves the exact active layer ID, honors recursive effective locks, rejects non-transformable Adjustment layers, validates finite deltas/modes, and suppresses zero/already-centered/aligned/fitted Undo entries while preserving existing history labels for real mutations.
- Geometry: center/align/fit reuse canonical `layerFrame`, `frameBounds` and `alignLayerToCanvas` behavior, including rotated/scaled layers, instead of introducing parallel frame math.
- Regression/docs/build: direct controller and architecture/source-contract coverage pin behavior and ownership; AI routing/test docs and the canonical file:// bundle graph include the new owner.


### 2026-09-27 — Canonical Adjustment Layer command controller

- Refactor: persisted Adjustment Layer scalar/Levels, Curves and clipping commands move from `src/main.js` into `src/layers/adjustment-command-controller.js`; Properties markup and display formatting remain in the composition root.
- Stale-state/lock safety: callbacks now carry the originating document + stable layer ID, re-resolve the exact target, honor recursive effective locks, and stale/missing/locked paths publish neither mutation nor history.
- History/validation hygiene: canonical same-value updates and unchanged clipping create zero Undo entries; real commands publish exactly once without the former pre-`commit()` `markDirty(true)` duplication; invalid numeric/Levels/Curves input leaves persisted state unchanged.
- Regression/docs/build: direct controller tests cover scalar/Levels/Curves/clipping, lock/stale/missing/no-op and PSD metadata preservation; architecture/AI-routing docs and the canonical file:// build graph point to the new owner.


### 2026-09-27 — Canonical Layer Filter reset commands

- Refactor: Image-menu commands «Сбросить цветокоррекцию» and «Сбросить все фильтры слоя» now delegate to `src/layers/property-command-controller.js` instead of mutating `layer.filters` directly in the composition root.
- History/state hygiene: discrete resets re-resolve the exact active layer, honor recursive effective locks, suppress already-default Undo entries and clear matching live-preview baselines so a later range `change` cannot publish stale history.
- Canonicalization: reset publication runs through `sanitizeFilters`; Color Correction resets only configured color keys while preserving valid non-color effects, and full reset restores the complete canonical default shape including removal of unknown persisted filter keys.
- Regression/docs/build: direct controller tests cover no-op, lock/stale/missing targets, malformed persisted filters, non-color preservation and preview-baseline cleanup; architecture/AI-routing docs pin the controller as the single reset owner and the generated browser artifacts are refreshed through the canonical build.

### 2026-09-27 — Canonical Color Correction dialog controller

- Refactor: Color Correction modal construction, draft/live-preview transaction and finalization moved from `src/main.js` into `src/ui/color-correction-controller.js`; the composition root now only wires the owner and routes the Image-menu action.
- Stale-state fix: every preview/Apply revalidates the originating document plus stable layer ID and object identity, so tab switches or a removed/replaced target cannot mutate a coincidental layer or publish history into another session.
- Transaction safety: effective lock changes block Apply, stale/locked close paths restore the exact originating transient preview when the target survives, Reset is one history-free preview publication, repeated identical input is a no-op and real Apply commits at most once.
- Lifecycle/tests/docs/build: Cancel/Escape/backdrop share one idempotent finalizer with focus restoration; direct controller regressions cover clamps, no-op/history, stale target/document/lock and cleanup; architecture/AI-routing docs and the canonical file:// bundle graph point to the new owner.

### 2026-09-27 — Canonical Layer Properties command controller

- Refactor: generic Layer Properties / Color & Effects / persistent opacity+blend / HDR display-preview mutation and history policy moved from `src/main.js` into `src/layers/property-command-controller.js`; Properties markup remains in the composition root.
- Stale-state fix: rendered property/HDR controls now publish through the originating document + stable layer ID and re-resolve the exact live target before mutation, so callbacks retained across a tab switch cannot mutate an old layer while committing into the new session.
- History hygiene: filters, layer opacity, blend mode, generic properties and HDR preview suppress same-value commits; range `input` keeps an original baseline so the final `change` still produces exactly one Undo after live preview, while returning to the baseline produces no synthetic history.
- Validation: recursive effective locks, numeric/text enum normalization, transform clamps, raster canvas-size safety, filter/HDR sanitization and custom-font publication now share one narrow transaction owner.
- Regression/docs/build: direct controller tests cover exact-owner/lock/no-op/live-preview/HDR behavior; HDR and architecture source guards target the new owner; AI routing docs and the canonical browser build graph include the new module.


### 2026-09-27 — Canonical Layer/Group command controller

- Refactor: primitive layer/group semantic commands shared by the Layers panel, menus, buttons and keyboard routes moved from duplicated `src/main.js` callbacks into `src/layers/command-controller.js`; `src/main.js` is now composition/wiring plus feature-heavy menu ownership.
- Correctness: layer/group lock policy now consistently uses recursive effective ancestor locks, fixing the selected-layer path that previously checked only the immediate group.
- Stale-state safety: rename/group-properties modal Apply re-resolves the exact originating document/entity before mutation, so tab switches or removed targets publish neither stale writes nor history.
- History hygiene: failed and no-op reorder/move/property commands do not commit; group deletion keeps existing core behavior that reparents contents one level upward.
- Regression/docs/build: direct command-controller tests cover nested locks, pending delete, stale modals, no-op history, group preservation and layer/group moves; architecture/source contracts and AI maps point to the new canonical owner, and the generated browser bundle includes the new source.

### 2026-09-27 — Открытие recovery-проекта двойным левым кликом

- Исправлено: быстрый двойной клик по карточке автосохранённого проекта теперь обрабатывается только основной (левой) кнопкой мыши; двойной правый клик больше не запускает восстановление.
- Cleanup: detector переименован из right-click-specific в нейтральный `createRapidDoubleClickTracker`, а recovery action теперь помечается `primary-double-click`.
- Regression coverage: unit/source-contract тесты фиксируют primary-button contract и запрещают возврат `button === 2`/secondary-double-click поведения.
- Cache busting: runtime-изменение создало новый build ID `c36bc347c1d8ccfa`, поэтому HTTP/HTTPS-публикация получит исправленный bundle через существующий механизм автообновления.

### 2026-09-26 — Instagram в окне «О программе»

- About UI: карточка разработчика дополнена ссылкой `Instagram: @zeter1992` на `https://www.instagram.com/zeter1992/` с безопасным открытием в новой вкладке.
- Regression coverage: тест контактов разработчика теперь фиксирует email, Telegram, GitHub, Facebook и Instagram.
- Cache-busting proof: runtime-изменение создало новый build ID `8820a951ecb14661`, поэтому после корректной выкладки HTTP/HTTPS-версия должна получить обновлённый bundle без `Ctrl+F5`.

### 2026-09-26 — Facebook в окне «О программе»

- About UI: карточка разработчика дополнена ссылкой `Facebook: @zeter1` на `https://www.facebook.com/zeter1` с безопасным открытием в новой вкладке.
- Regression coverage: тест контактов разработчика теперь фиксирует email, Telegram, GitHub и Facebook.
- Cache-busting proof: изменение runtime породило новый build ID `7d62ac5cdc7f5524`, поэтому опубликованная HTTP/HTTPS-версия должна автоматически запросить обновлённый bundle без `Ctrl+F5`.

### 2026-09-26 — Автообновление web-сборки без Ctrl+F5

- Runtime bootstrap: HTTP/HTTPS-запуск перед стартом приложения получает `version.json` через `cache: no-store` + уникальный query и сравнивает server build ID с build ID текущего `index.html`.
- Cache busting: при новом build страница один раз открывается с `zpe_build=<build-id>`, после чего `src/styles.css` и `src/app.bundle.js` загружаются с тем же versioned query; защита от повторного reload не допускает цикла, если хостинг игнорирует query для HTML.
- Local compatibility: `file://` по-прежнему не требует HTTP-сервера и запускает bundle напрямую без сетевой проверки.
- Build/CI: `tools/build-bundle.mjs` теперь детерминированно вычисляет 64-bit build ID из HTML/CSS/bundle, обновляет `application-build` и генерирует `version.json`; CI проверяет все generated browser artifacts, а regression-тест фиксирует manifest/reload/file contracts.
- Deployment hygiene: README документирует выкладку `version.json` последним, чтобы ручное обновление на статическом хостинге не публиковало новый build marker раньше файлов приложения.

### 2026-09-26 — GitHub в окне «О программе»

- About UI: карточка разработчика дополнена ссылкой `GitHub: @zeter1` на профиль `https://github.com/zeter1`; ссылка открывается в новой вкладке с `noopener noreferrer`.
- Regression coverage: добавлен source-level тест, фиксирующий email, Telegram и GitHub-ссылки в окне «О программе».

### 2026-09-26 — Быстрый вход и переименование recovery-проектов

- Recovery UI: удалена кнопка «Позже»; Escape больше не скрывает менеджер неявно — пользователь выбирает явное действие.
- Быстрый вход: два быстрых клика правой кнопкой мыши по одной карточке (порог 360 мс) сразу восстанавливают выбранный проект; стандартное контекстное меню на карточках подавляется.
- Переименование: добавлена кнопка «Переименовать проект»; новое имя записывается и в метаданные recovery-записи, и в JSON-снимок активного документа, при этом исходное время автосохранения сохраняется.
- Regression coverage: добавлены тесты rapid-right-click detector, rename transaction и сохранения savedAt.

### 2026-09-26 — Менеджер автосохранённых проектов

- UX: стартовое окно восстановления теперь показывает список всех доступных локальных автокопий с активным названием проекта, временем сохранения, количеством документов, содержимым вкладок и принадлежностью текущему/другому окну редактора.
- Действия: добавлены «Загрузить проект», «Начать новый проект», «Удалить проект», «Позже» и «Восстановить выбранный»; удаление требует явного подтверждения, а загрузка использует существующий безопасный file-picker проекта.
- Надёжность: отказ от восстановления/переход к новому или дисковому проекту резервирует новый recovery-key, поэтому показанная автокопия не перезаписывается текущим окном; программный cross-window delete по умолчанию по-прежнему запрещён и допускается только после явного подтверждения из менеджера.
- Доступность/тесты: список использует нативные radio/button controls, видимый focus и замкнутую Tab-навигацию модального окна; regression-тесты покрывают сортировку/выбор recovery-записей, защиту foreign delete, подтверждённое удаление и запуск нового проекта.

### 2026-09-26 — Layers panel/tree controller extraction

- Refactor: recursive Layers tree rendering, row accessibility/focus, thumbnails/mask hints and panel-local layer/group drag/drop lifecycle moved out of the remaining `src/main.js` composition root into `src/ui/layers-panel-controller.js`.
- Reliability: rendered-row callbacks and drag identity are now bound to the exact originating document, so a tab switch cannot let stale DOM mutate the newly active document; all drop/drag-end/destroy paths clear local drag identity and decorations.
- Lock correctness: relative layer reorder now rejects a locked target layer as well as a locked source/ancestor, preventing a drop from publishing order history through a protected target.
- Boundaries/tests/docs: layer/group schema and mutation primitives remain in `src/core/state.js`, feature-heavy context-menu/history semantics remain runtime ports, direct fake-DOM regressions cover hierarchy/focus/DnD/stale ownership, and AI routing docs point to the canonical panel owner.

### 2026-09-26 — Selection Vector Mask controller extraction

- Refactor: selection-driven Vector Mask geometry, boolean subpath publication, 128-contour guard and selected-mask edit/toggle/invert/remove commands moved from the large `src/main.js` into `src/selection/vector-mask-controller.js`.
- Pen boundary fix: entering Vector Mask edit now clears a competing Saved Path edit target before publishing the exact Vector Mask layer ID, and the old duplicate `vectorMaskEditLayerId` assignment around `setTool('pen')` is replaced by one explicit runtime edit port.
- Boundaries: Pen anchor/handle geometry and edit state remain in `src/main.js`; Saved Paths remain in `src/ui/paths-controller.js`; PSD/PSB vector-mask import/export conversion and codec ownership remain outside the new selection controller.
- Тесты/документация: direct regressions cover rect/ellipse/path conversion, 72-point bridge usage, anchor/handle localization, boolean operations, re-enable/128-limit/guard paths and edit/lifecycle semantics; source guards and AI maps prevent the command cluster drifting back into the composition root.

### 2026-09-26 — Selection raster-mask / Select & Mask controller extraction

- Refactor: selection → raster layer-mask generation, Select & Mask option normalization, edge-aware preparation, non-destructive preview lifecycle and add/remove/final Apply transactions moved from the large `src/main.js` into `src/selection/mask-controller.js`.
- Reliability fix: final refined Apply and add-from-selection now follow prepare → exact document/layer/lock revalidation → publish, so a tab switch, selected-layer change or lock change during awaited preparation creates neither a stale mask nor a history entry.
- Preview safety: async preview preparation is bound to the originating document/layer and a per-modal generation token; stale/closed work cannot attach listeners or repaint another modal, and cleanup cancels queued animation work.
- Boundaries/tests: Smart Filter reuses the canonical `selectionMaskDataUrl()` bridge while retaining its own mutation transaction; direct controller regressions cover dimensions, safety bounds, valid publication, document/layer/lock races and preview cleanup, while legacy Select & Mask source contracts now target the canonical owner.

### 2026-09-26 — Shared Text typography/font settings controller extraction

- Refactor: shared Text typography/font UI policy moved from the large `src/main.js` into `src/ui/text-settings-controller.js`: option sets, local-font discovery/private registry, custom-font validation/read cache, modal fields and form normalization.
- Behavior preservation: `queryLocalFonts()` fallback/permission messages, Russian locale sorting + 1,000-font bound, stored-font fallback options, WOFF/WOFF2/TTF/OTF 5 MB validation, embedded `fontData`/`fontLabel` retention and typography clamps remain explicit controller contracts.
- Properties safety: manual system fonts and custom font files now use the same canonical owner as Text add/edit; async custom-font publication still revalidates the originating document, exact selected layer and lock state before mutation/history commit.
- Тесты/документация: direct controller regressions cover local-font capability/error paths, de-duplication/sort/cap/select preservation, bounded manual registry, custom-font cache retry semantics, precedence/normalization and source ownership; AI maps distinguish Text transaction ownership from Text settings/font policy.

### 2026-09-26 — Text edit / live-preview controller extraction

- Refactor: Text-tool add/edit modal transaction, visible-text hit routing, transient draft ownership, async live-preview generation and preview-canvas synchronization moved from the large `src/main.js` into `src/ui/text-edit-controller.js`.
- Reliability: async preview is explicitly latest-wins and revalidates the originating document + exact edit-layer identity after awaited font/settings resolution; final Edit Apply also revalidates the exact selected layer and lock state before mutation.
- Boundaries: generic `src/ui/modal-controller.js` no longer receives Text-specific preview/close callbacks; reusable per-modal `onMount`/`onClose` lifecycle keeps feature state in its owner while shared text font/form helpers remain outside until their own bounded extraction.
- Тесты/документация: direct controller regressions cover latest-wins/stale/closed preview, exact-selection Apply, locked-target rejection, Add semantics, preview-canvas DPR/zoom alignment and source ownership; AI routing docs and generated file:// bundle graph now point to the canonical Text owner.

### 2026-09-26 — Layer Blending / Layer Styles controller extraction

- Refactor: Blending Options / Layer Styles dialog construction, draft/live-preview transaction, preview-canvas crop/sync and modal lifecycle moved from the large `src/main.js` into `src/ui/layer-blending-controller.js`.
- Reliability: stale document/layer Apply and lock-after-preview now roll transient draft values back to the exact originating layer instead of leaving preview state behind; Cancel/Preview-off remain history-free and real Apply still commits exactly `Параметры наложения слоя`.
- Module hygiene: the controller imports `makeModalDraggable()` explicitly, removing a hidden dependency that previously worked only because the generated file:// bundle flattened module scopes.
- Тесты/документация: direct session regressions cover preview/rollback/no-op/real Apply/stale-owner/lock guards, preview-canvas tests now import the canonical owner instead of VM-slicing `main.js`, and AI routing docs identify the new boundary.

### 2026-09-26 — Smart Filter UI/controller extraction

- Refactor: Smart Filter stack/mask markup, reorder/toggle/remove/clear commands, mask transactions, properties-panel bindings and add/edit modal lifecycle moved from the large `src/main.js` into `src/ui/smart-filter-controller.js`.
- Boundaries: Smart Filter schema, sanitization and the canonical `MAX_SMART_FILTERS` limit remain in `src/core/state.js`; ordered pixel filtering and mask composition remain in `src/core/render.js`; the shared selection-mask rasterizer remains a narrow runtime port because layer masks also use it.
- Reliability: selection-mask creation preserves prepare-before-publish ownership checks, so switching documents while rasterization awaits cannot mutate or commit into the wrong document. Live density/feather preview still renders without history until the final change event.
- Тесты/документация: direct controller regressions cover stack commands, lock guards, last-filter mask cleanup, mask lifecycle, stale-document async cancellation, clamp/live-preview semantics and the canonical stack limit; architecture routing docs now point fresh AI/Codex sessions directly to the Smart Filter owner.


### 2026-09-26 — Photoshop Smart Object resource owner extraction

- Refactor: embedded Photoshop Smart Object PNG/PSD/PSB payload serialization, bounded `liFD` linked-resource rewrite preparation/publication and native baseline metadata refresh moved from the large `src/main.js` into `src/document/psd-smart-object-resource.js`.
- Boundaries: generic content/session lifecycle and stale-tab revalidation remain in `smart-object-controller.js`; document-to-writer preparation remains in `psd-export-controller.js`; low-level PSD/PSB encoding and linked-record byte surgery remain in `src/formats/psd.js`.
- Reliability: resource rewrite keeps prepare-before-publish semantics, so parent linked blocks and target metadata are not mutated until the generic controller has revalidated the originating content tab and parent identity after async preparation. Existing 40 MiB asset, 4 MiB ICC, 128 MiB linked-block, 12 MP and 200-layer safety bounds are preserved.
- Тесты/документация: direct regressions cover PNG/PSD/PSB serialization selection, unsafe eligibility/fallback paths, real-fixture `liFD` preparation without parent mutation, explicit publication and identity-preserving baseline refresh; AI routing and architecture ownership docs now point directly to the resource owner.


### 2026-09-26 — Smart Object content lifecycle controller extraction

- Refactor: generic Smart Object convert/open/save/link/unlink orchestration, nesting/source-bounds rules, shared-source propagation and content-tab lifecycle moved from the large `src/main.js` into `src/document/smart-object-controller.js`.
- Boundaries: stable core state/geometry dependencies stay direct; browser preview rendering, workspace/session publication and Photoshop embedded-resource rewrite are narrow ports. PSD/PSB/PNG embedded serialization and linked-resource byte rewrite remain outside the generic controller.
- Bug fixes: linked Smart Object open status now counts instances against the parent document after the content tab is loaded, and async content save now revalidates the originating content tab/document after preview generation and after Photoshop embedded-resource preparation, preventing stale snapshots or native resource blocks from publishing after a tab switch.
- Тесты/документация: direct controller regressions cover linked-copy/unlink, conversion stale guards, parent-owner instance counts, shared-source save propagation, stale-tab cancellation and Photoshop rewrite port isolation; AI routing/boundary/test-matrix docs now point to the canonical lifecycle owner.


### 2026-09-26 — PSD import semantics owner extraction

- Refactor: Photoshop import-specific Text, solid Shape, Adjustment and Smart Object metadata mapping plus editable embedded-asset decoding moved from the large `src/main.js` into `src/document/psd-import-semantics.js`.
- Architecture: `src/document/psd-import-controller.js` remains the transaction/publish owner; binary codec stays in `src/formats/psd.js`. Shared vector-mask localization, opaque Photoshop resource conversion and Smart Object fingerprint helpers deliberately remain outside the new module and enter as explicit ports instead of creating duplicate owners or an import→export-plan dependency.
- Behavior preservation: TySh/EngineData baselines, shape eligibility/style metadata, adjustment normalization/channel bounds, Smart Object fingerprints and embedded PNG/JPEG/WebP/GIF/BMP/PSD/PSB editable-content fallbacks keep their existing import contracts.
- Тесты/документация: direct semantics regressions cover supported/unsupported shape mapping, immutable metadata baselines, Smart Object identity, raster embedded assets, failure fallback and bounded nested-PSD decode; architecture/source contracts and AI navigation now follow the canonical owner.


### 2026-09-26 — Photoshop native export metadata-plan boundary

- Refactor: Text/TySh, solid Shape, Adjustment and Smart Object native-export eligibility/rewrite planning moved from the large `src/main.js` into `src/document/psd-native-metadata-plans.js`; `psd-export-controller` now imports that canonical owner directly instead of receiving six runtime semantic callbacks.
- Boundaries: persisted opaque-block decoding and Smart Object baseline fingerprints are centralized with the planner; shared layer-local→document point math moved to `src/core/geometry.js`. PSD/PSB container parsing/writing and descriptor rewrite primitives remain in `src/formats/psd.js`.
- Reliability: all previous native eligibility guards, bounded metadata budgets, TySh single-run rule, Shape geometry/style checks, Adjustment fallback rules and Smart Object stale-metadata invalidation are preserved; unsupported cases still produce explicit raster/composite fallback reasons.
- Tests: added direct real-fixture regressions for supported/unsupported Text, Shape and Adjustment plans plus Smart Object identity invalidation; architecture/source contracts prevent the plan cluster drifting back into `src/main.js`.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow and TEST_MATRIX now route Photoshop export compatibility work to the new owner; canonical `file://` bundle graph includes it.

### 2026-09-26 — PSD/PSB import-mapping controller extraction

- Refactor: PSD/PSB file guard, codec orchestration, decoded layer/group/path mapping, native high-depth/CMYK preservation, ICC preview policy, bounded source budgeting, stale document/session guard and final publish coordination moved from the large `src/main.js` into `src/document/psd-import-controller.js`.
- Boundaries: `src/formats/psd.js` remains the binary decoder/writer; generic incoming-file routing stays in `src/document/import-controller.js`; export preparation remains in `src/document/psd-export-controller.js`. Existing Photoshop import-semantic helpers are temporary explicit ports rather than silently moving unrelated export planning.
- Reliability: the original validate → decode/prepare → revalidate originating document/session/history/change-serial → publish sequence is preserved, including the 512 MB file guard, 48 MP codec bound and bounded native PixelBuffer persistence budget.
- Tests: added direct controller regressions for RGB16 precision/group/path mapping, stale-tab cancellation and pre-decode oversize rejection; source contracts now follow the canonical import owner instead of assuming implementation lives in `src/main.js`.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow and TEST_MATRIX route PSD import work directly to the new controller; canonical `file://` bundle graph includes it.


### 2026-09-26 — PSD/PSB export-preparation controller extraction

- Refactor: bounded document→PSD/PSB writer preparation moved from the large `src/main.js` into `src/document/psd-export-controller.js`: export bounds, group ancestry, native high-depth/CMYK eligibility, prepared raster/native payloads, merged composite choice and bounded warnings.
- Boundaries: binary PSD/PSB parsing/writing and Photoshop block rewrite remain in `src/formats/psd.js`; import mapping and existing Text/Shape/Adjustment/Smart Object semantic plans stay outside this pass and enter the controller through explicit ports.
- Precision/reliability: native 16/32-bit RGB and 8/16/32-bit CMYK paths, 48 MP temporary-buffer guard, bounded typed-composite memory, raster fallbacks and Photoshop metadata passthrough contracts are preserved without algorithm rewrites.
- Tests: added direct `tests/psd-export-controller.test.mjs` for a no-Canvas native 16-bit path and the 48 MP safety bound; legacy PSD export source contracts now target the canonical owner and architecture tests forbid the helper cluster drifting back into `src/main.js`.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow and TEST_MATRIX route export-preparation work directly to the new owner; canonical `file://` bundle graph includes the controller.


### 2026-09-26 — Color-management UI controller extraction

- Refactor: document-level CMYK/ICC policy/profile actions, preview/edit transform caches, async native-CMYK preview rebuild and properties-panel bindings moved from the large `src/main.js` into `src/ui/color-management-controller.js`; runtime keeps only narrow painting/PSD-preview bridges.
- Reliability: stale document switches during async preview generation roll policy/profile state back without publishing prepared pixels, and both transform caches are invalidated after rollback/failure.
- Tests: added direct controller regressions for cache reuse/invalidation, stale-document rollback, proof-profile transactions and DOM error/disabled-state behavior; architecture guard prevents cache/action ownership drifting back into `src/main.js`.
- Architecture/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES and TEST_MATRIX now route UI orchestration to the controller while preserving ICC math in `src/core/color-management.js` and PSD/PSB bytes in `src/formats/psd.js`.
- Build: canonical `file://` source graph includes the new controller; generated `src/app.bundle.js` is rebuilt from canonical modules before CI.

### 2026-09-26 — Saved Paths controller extraction

- Refactor: selected saved-path index, Photoshop-compatible resource allocation, CRUD, panel rendering, keyboard/context-menu wiring и apply-as-vector-mask orchestration вынесены из большого `src/main.js` в `src/ui/paths-controller.js`.
- Boundaries: Pen direct-edit geometry/transient `documentPathEditIndex` остаются runtime-owned, а PSD/PSB binary codec остаётся в `src/formats/psd.js`; новый controller получает зависимости через grouped narrow ports.
- Tests: добавлены прямые controller regressions для ID range/998 limit, CRUD, adjustment/lock guards, accessible list/keyboard/context-menu behavior; session test дополнительно доказывает восстановление selected path per document.
- Architecture/AI: ownership maps, AI routing и test matrix обновлены; architecture guard запрещает возвращать Saved Paths CRUD/render state в `src/main.js`.
- Build: canonical file:// bundle graph включает `src/ui/paths-controller.js`; generated `src/app.bundle.js` синхронизирован из source modules.

### 2026-09-26 — Workspace layout controller extraction

- Refactor: persistent collapse state правой панели и canvas-mode visibility/viewport-centering вынесены из большого `src/main.js` в `src/ui/workspace-layout-controller.js`; runtime теперь только подключает DOM/runtime ports.
- Reliability: storage parsing/persistence остаются fail-soft, legacy `propertySections: ["color-effects"]` мигрирует в panel id `effects`, а переключение canvas mode сохраняет тот же canvas point в центре viewport.
- Tests: добавлены прямые controller regressions для migration, malformed storage, accessibility/persistence, click wiring и viewport-centering; architecture guard запрещает возврат layout state/functions в `src/main.js`.
- CI follow-up: legacy `workspace-navigation-v17` source-contract теперь проверяет canvas-mode implementation в каноническом `workspace-layout-controller.js`, а `src/main.js` — только как wiring boundary; это убирает stale slice по удалённой функции.
- Browser: `file://` smoke теперь реально сворачивает panel, проверяет localStorage после reload и переключает canvas mode клавишей Tab.
- Docs/AI: карты владельцев обновлены, а `task/` добавлен как versioned bounded queue для следующих небольших AI/Codex проходок; одна задача = один Markdown-файл, завершённая задача удаляется только после merge + green CI.
- Build: canonical source graph включает workspace layout controller; generated `src/app.bundle.js` синхронизирован из source modules.

### 2026-09-26 — Workspace recovery controller extraction

- Refactor: window recovery/autosave orchestration вынесена из большого `src/main.js` в `src/workspace/recovery-controller.js`: reload-stable window key, debounce/generation cancellation, serialized save/discard queue, dirty-tab snapshot collection и startup restore policy.
- Architecture: IndexedDB/record implementation остаётся в `src/core/recovery.js`; новый workspace controller получает storage/project/session/runtime/UI через явные grouped ports, а `src/main.js` остаётся composition root без собственного recovery state.
- Reliability: controller теперь сам запрещает удаление recovery entry другого окна и через restore UI, и через публичный `discardRecovery(key)`; unreadable sibling snapshots по-прежнему сохраняются при восстановлении валидных документов.
- Tests: добавлен прямой `tests/workspace-recovery-controller.test.mjs` для debounce, serialized discard, malformed siblings, key rotation, multi-window ownership и storage failure; legacy recovery tests больше не исполняют приватные куски `main.js` через VM slicing.
- CI follow-up: `tests/raster-save-boundary.test.mjs` больше не использует удалённый recovery helper как slice-marker для pending-edit guard; boundary теперь заканчивается на соседнем `setDoc`, поэтому тест не захватывает остальной runtime после extraction.
- Browser-smoke follow-up: восстановлены соседние `smartSnapEnabled` / `smartGuides`, случайно попавшие в механический recovery state range; `workspace-navigation-v17` теперь отдельно фиксирует наличие этого runtime state после будущих workspace extractions.
- Docs/AI: обновлены AGENTS/PROJECT/CODEMAP/BOUNDARIES/AI workflow/test matrix и добавлен `docs/development/QUALITY_PLAYBOOK.md` с evidence-first refactor/debug/review/test-oracle правилами и актуальными source checkpoints.
- Build: canonical `file://` bundle graph включает workspace recovery controller; generated bundle остаётся производным artifact.

### 2026-09-26 — Pointer lifecycle router extraction

- Refactor: generic overlay `pointerdown → pointermove → pointerup/pointercancel` ownership вынесен из большого `src/main.js` в новый `src/interaction/pointer-lifecycle-router.js`; tool-specific move/transform/paint/path/selection/crop dispatch остаётся в runtime orchestrator.
- Reliability: router владеет одним active pointer, явно управляет capture/release, игнорирует чужие active-gesture events и переводит неожиданный `lostpointercapture` в тот же cancellation path, чтобы жест не оставался «залипшим».
- Async safety: paint preparation по-прежнему проверяет жив ли исходный pointer через `pointerLifecycle.isActivePointer(pointerId)`, поэтому поздний async begin не стартует штрих после release/cancel.
- Tests: добавлены direct lifecycle regressions для capture, foreign-pointer filtering, cancel/lost-capture, external release и cleanup при rejected release callback; release-position regressions переведены с DOM-listener source slicing на tool-domain handler. CI follow-up также перевёл legacy source-contract/VM tests с `activePrimaryPointerId` на публичный pointer-lifecycle bridge.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow и test matrix получили отдельный interaction owner, чтобы pointer lifecycle находился без чтения всего `src/main.js`.
- Build: canonical `file://` bundle graph включает interaction router; generated `src/app.bundle.js` остаётся производным artifact.

### 2026-09-26 — Selection gesture controller extraction

- Refactor: transient selection interaction вынесен из большого `src/main.js` в новый `src/selection/gesture-controller.js`: rectangle/ellipse/free-lasso marquee lifecycle, polygon draft, magnetic edge snapping/draft и их overlay rendering.
- Architecture: `src/main.js` сохраняет только global pointer/keyboard capture/routing и canonical selection shape/session bridge; controller получает geometry/runtime/UI через явные grouped ports и не устанавливает DOM listeners.
- Reliability: document/session reset теперь очищает и polygon, и magnetic draft через единый controller reset; раньше session switch явно сбрасывал polygon draft, но magnetic draft мог пережить смену вкладки.
- Tests: добавлен прямой `tests/selection-gesture-controller.test.mjs`; source-contract тесты selection/magnetic routing переведены на нового канонического владельца, а global pointer-release regressions остаются на runtime boundary.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow и test matrix направляют selection gesture задачи сразу в `src/selection/gesture-controller.js`, чтобы следующий ChatGPT/Codex не перечитывал большой runtime.
- Build: canonical `file://` bundle graph включает новый controller; generated `src/app.bundle.js` должен оставаться точной сборкой source modules.

### 2026-09-26 — Selection raster mutation controller extraction

- Refactor: destructive merged-selection clearing and selected-layer rasterization вынесены из большого `src/main.js` в новый `src/selection/raster-mutation-controller.js`.
- Architecture: Clipboard orchestration остаётся в `selection/clipboard-controller.js`; current-layer fill/line/clear — в `painting/command-controller.js`; новый controller владеет heterogeneous multi-layer clearing, non-raster pixel-edit rasterization и guarded publication.
- Reliability: merged clear сохраняет prepare-all-before-mutate semantics и теперь повторно проверяет originating document/session перед публикацией async результатов, поэтому поздняя операция не переезжает в другую вкладку.
- Precision: native 16/32-bit RGB/CMYK selection clear по-прежнему проходит через typed PixelBuffer mutation и публикацию `painting/controller.js`, без принудительного Canvas8 fallback.
- Tests: добавлены direct controller regressions для visible/locked/adjustment filtering, non-raster replacement, tab-switch cancellation и high-depth clear; async rasterization tests теперь вызывают реальный controller вместо VM-slicing `main.js`.
- Regression follow-up: high-depth persistence/preview/render source-contract tests переведены с прежнего расположения mutation-кода в `src/main.js` на нового канонического владельца `src/selection/raster-mutation-controller.js` после CI #177.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow и test matrix направляют merged-cut/rasterization задачи прямо к новому владельцу.
- Build: canonical bundle graph включает новый selection controller; generated `src/app.bundle.js` синхронизируется только из source modules.

### 2026-09-26 — Raster command controller extraction

- Refactor: fill, raster-line и очистка пикселей текущего raster layer внутри активного выделения вынесены из большого `src/main.js` в новый `src/painting/command-controller.js`.
- Architecture: новый controller получает document/target/selection/tool/transaction/UI через grouped ports, использует общий `paintPersisting` guard из runtime и не становится владельцем global pointer events, selection/history state или multi-layer Clipboard cut.
- Precision: сохранены оба destructive paths — Canvas8 и native 16/32-bit RGB/CMYK PixelBuffer — включая selection predicate, CMYK ink conversion, high-depth mutation publication и async raster persistence.
- Reliability: line/fill/clear по-прежнему блокируют пересекающиеся raster operations; отдельный regression закрепляет раннюю установку pending-edit guard до async raster decode.
- Tests: добавлен direct `tests/painting-command-controller.test.mjs`; selection/fill/line, high-depth, raster-save-boundary и architecture contracts переведены на нового владельца.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow и test matrix теперь направляют one-shot raster commands сразу в `src/painting/command-controller.js`, а merged multi-layer cut явно оставляют в selection/runtime boundary.
- Build: `tools/build-bundle.mjs` включает command controller в canonical source graph; generated `src/app.bundle.js` синхронизирован с новым модулем.

### 2026-09-26 — Painting gesture controller extraction

- Refactor: lifecycle одного brush/eraser/retouch stroke вынесен из большого `src/main.js` в новый `src/painting/gesture-controller.js`: выбор raster target, native high-depth/CMYK vs Canvas8 path, `begin → move → end`, preview scheduling и финальная persistence/commit coordination.
- Architecture: глобальный pointer capture/routing, `currentTool`, selection/history ownership и общий `paintPersisting` guard остаются в runtime; controller получает их через небольшие grouped ports и не превращается в новый глобальный state owner.
- Retouch integration: clone/heal/smudge/blur/dodge/burn mechanics остаются в `src/retouch/controller.js`, а shared raster buffers/persistence — в `src/painting/controller.js`; gesture controller только связывает эти owners в пределах одного штриха.
- Reliability: сохранён async pointer-release guard — если pointer исчез во время подготовки raster buffer, поздний `begin` не запускает штрих; preview scheduling по-прежнему видит live paint-drag до первого кадра.
- Tests: добавлен direct `tests/painting-gesture-controller.test.mjs`; brush-performance и architecture contracts теперь проверяют нового владельца gesture lifecycle и запрещают возвращать `ensurePaintLayer/beginPaint/paintTo/endPaint` в `src/main.js`.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow и test matrix указывают точный owner для paint gestures, чтобы ChatGPT/Codex не искали stroke lifecycle по всему runtime.
- Build: `tools/build-bundle.mjs` включает новый controller в canonical source graph; generated `src/app.bundle.js` синхронизируется с исходниками.

### 2026-09-26 — Painting / raster edit state controller extraction

- Refactor: добавлен канонический `src/painting/controller.js` — единый владелец reusable Canvas8 paint buffer/context/layer id, native 16/32-bit/CMYK working buffer, high-depth mutation/persistence и paint-preview frame lifecycle.
- Architecture: `src/main.js` больше не хранит `brushCanvas/brushCtx/brushLayerId`, high-depth paint state и preview queue; runtime оставляет только gesture/transaction orchestration и обращается к painting controller через узкий API.
- Retouch integration: `src/retouch/controller.js` получает shared raster/high-depth state через painting-controller bridge, сохраняя private clone/heal/smudge/blur/dodge/burn scratch ownership отдельно.
- Reliability: document/session reset, undo/redo, resize/crop/rasterize/import и destructive raster paths сбрасывают канонический paint state через controller вместо разрозненных присваиваний в runtime.
- Tests: добавлен direct `tests/painting-controller.test.mjs`; architecture, brush-performance, high-depth, async document, resize, selection и retouch source-contract regressions переведены на нового владельца.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES, AI workflow и test matrix теперь направляют raster-edit задачи сразу в `src/painting/controller.js`, чтобы ChatGPT/Codex не перечитывали большой `src/main.js`.
- Build: `tools/build-bundle.mjs` включает painting controller в канонический source graph; `src/app.bundle.js` пересобран из обновлённых source chunks.


### 2026-09-26 — Retouch controller extraction

- Refactor: Canvas8 и native high-depth/CMYK mechanics для clone/heal/smudge/blur/dodge/burn вынесены из `src/main.js` в `src/retouch/controller.js`.
- Architecture: controller владеет только retouch source/scratch/per-stroke snapshot state; document/history/pointer lifecycle и generic brush/fill/line transactions остаются в runtime orchestrator, а pixel math — в `src/core/pixels.js` и `src/core/pixel-buffer.js`.
- Precision: high-depth и CMYK retouch по-прежнему маршрутизируется напрямую в typed-buffer primitives без Canvas8-квантизации.
- Tests: добавлен direct controller regression для Canvas8 tone, native high-depth tone и clone snapshot/reset semantics; architecture/source contracts переведены на нового владельца.
- Docs/AI: AGENTS, PROJECT, CODEMAP, BOUNDARIES и AI workflow получили отдельный retouch owner, чтобы такие задачи находились без чтения большого `src/main.js`.

### 2026-09-26 — Document import controller extraction

- Refactor: file classification, multi-image import и drag/drop/file-input routing вынесены из `src/main.js` в `src/document/import-controller.js`.
- Reliability: controller сохраняет decode/validate-all-before-mutate semantics и повторно проверяет исходные document/session перед первым изменением, поэтому поздний decode не импортирует слой в другую вкладку.
- Architecture: PSD/PSB parsing и project open/save остаются отдельными callbacks; import controller не поглощает format/persistence ownership.
- Tests: async document-context regressions теперь вызывают реальный import controller API; reliability contract читает нового владельца import transaction.
- Docs/AI: PROJECT, CODEMAP, BOUNDARIES и AGENTS получили отдельную document-import boundary, чтобы file/import задачи находились без поиска по `src/main.js`.


### 2026-09-26 — Selection clipboard controller extraction

- Refactor: copy/cut/paste lifecycle выделения вынесен из `src/main.js` в `src/selection/clipboard-controller.js`: PNG preparation, merged/selected copy modes, Clipboard API, native paste и Ctrl+V fallback state.
- Architecture: controller не владеет document/layer mutation; очистка выбранного или всех видимых слоёв остаётся явным callback boundary в `src/main.js`, сохраняя lock/high-depth/Undo semantics.
- Async safety: paste generation/timer state теперь локален controller-у, а direct/fallback paste сохраняют guard по исходному document/session при переключении вкладок.
- Regression: async clipboard tests вызывают реальный controller API вместо source slicing; architecture gate запрещает возвращать clipboard state/functions в `src/main.js`.
- Исправлено: global keyboard handler больше не читает приватный `openMenuKey` после menu-controller extraction; используется публичный `menuController.isOpen()`, и architecture test запрещает утечку внутреннего menu state.
- Docs/AI: PROJECT, CODEMAP, BOUNDARIES и AGENTS получили отдельную selection boundary, чтобы задачи copy/cut/paste находились без чтения большого runtime orchestrator.


### 2026-09-26 — Modal/dialog controller extraction

- Refactor: generic modal shell вынесен из `src/main.js` в `src/ui/modal-controller.js`: form fields, numeric normalization, async submit lifecycle, focus restore, backdrop/Escape close и draggable text-modal behavior.
- Architecture: info/recovery dialogs также перенесены в UI controller; text preview и editor mutations остаются callback-ами в `src/main.js`, поэтому controller не владеет document state.
- Tests: modal number/drag tests теперь импортируют канонические helpers напрямую вместо source slicing из большого orchestrator; reliability/recovery contracts читают нового владельца.
- Build: `tools/build-bundle.mjs` и generated `src/app.bundle.js` включают новый controller для сохранения прямого `file://` запуска.
- Docs/AI: PROJECT, CODEMAP и AGENTS указывают точную границу modal/dialog задач, сокращая необходимость искать generic UI plumbing в `src/main.js`.


### 2026-09-26 — Menu/context-menu controller extraction

- Refactor: generic lifecycle верхнего меню и context-menu вынесен из `src/main.js` в `src/ui/menu-controller.js`: DOM rendering, enabled-state evaluation, popup positioning, focus restoration, keyboard navigation и outside-click close.
- Architecture: доменные списки команд и editor mutations остаются в `src/main.js`; новый controller получает их через `getItems`/callbacks и не становится вторым source of truth.
- Reliability: async menu actions по-прежнему закрывают popup перед выполнением и выводят ошибку через toast; real `file://` browser smoke продолжает открывать Layer menu и проверять enabled/disabled state.
- Build/tests: bundle graph и architecture regression обновлены на нового канонического владельца menu mechanics.
- Docs/AI: PROJECT, CODEMAP и AGENTS дополнены точной точкой входа для menu/context-menu задач; также очищена повреждённая дублированная строка предыдущей toolbar-записи changelog.


### 2026-09-26 — Toolbar/tooltips controller extraction

- Refactor: toolbar drag/drop, persisted order, exact grid drop-slot и rich tooltip lifecycle вынесены из `src/main.js` в `src/ui/toolbar-controller.js`.
- Architecture: controller владеет только UI-механикой панели; `currentTool` и выбор активного инструмента остаются в `src/main.js`, а чистая grid/order математика остаётся в `src/ui/tool-layout.js`.
- Browser contract: существующий real `file://` smoke продолжает проверять drag в межколоночный gap, DOM order, localStorage и восстановление после reload.
- Docs/tests: architecture/source contracts и AI code map обновлены на нового канонического владельца toolbar lifecycle.
- Regression follow-up: architecture gate теперь проверяет корректную цепочку `main.js → toolbar-controller.js → tool-layout.js`, а не требует старую прямую зависимость `main.js → tool-layout.js`.
- Diagnostics: `tools/browser-smoke.mjs` теперь отдельно распознаёт `appReady="error"` и печатает fatal bootstrap message + browser errors вместо неинформативного timeout.
- Diagnostics follow-up: smoke также останавливается на первом top-level `Runtime.exceptionThrown`, даже если bundle упал до вызова `bootstrap()`.
- Исправлено: toolbar wiring снова использует `$$('.tool')` (querySelectorAll helper); предыдущий scripted replacement интерпретировал `$` как replacement token и случайно оставил одиночный `$`, что ломало bootstrap до запуска editor runtime.

### 2026-09-26 — Workspace/session controller extraction

- Refactor: lifecycle вкладок и document sessions вынесен из `src/main.js` в `src/workspace/session-controller.js`: создание/переключение/закрытие/переименование/дублирование вкладок, per-tab history/zoom/dirty/selection state и smart-object parent/child close guard.
- Architecture: `src/main.js` теперь только связывает controller с live editor state через явные getters/callbacks; document model остаётся в `src/core/state.js`, поэтому новый controller не становится вторым source of truth.
- Tests: добавлен отдельный unit regression для session sync, уникальных имён новых вкладок и Smart Object parent guard; существующий document-tabs contract переведён на нового владельца.
- Docs/AI: AGENTS, PROJECT и CODEMAP указывают `src/workspace/session-controller.js` как каноническую точку для задач по вкладкам/сессиям.
- Regression follow-up: VM/source-contract проверки inactive rename/duplicate и per-document path state переведены со старого `src/main.js` на реальный `createDocumentSessionController`, чтобы тестировать нового владельца поведения, а не прежнее расположение функций.
- Regression follow-up 2: pending-edit tab-switch test теперь вызывает реальный session controller, а recovery contract ищет immediate recovery у нового владельца close-tab lifecycle; старые text-slice зависимости от `main.js` удалены.

### 2026-09-26T00:07:00+03:00 — Архитектурный рефакторинг и AI-friendly карта проекта

- Refactor: чистая UI-конфигурация вынесена из большого `src/main.js` в `src/ui/tool-config.js`; toolbar layout получил канонический путь `src/ui/tool-layout.js`.
- Architecture: PSD/PSB boundary перенесён в канонический `src/formats/psd.js`; старые `src/adapters/psd.js` и `src/core/tool-layout.js` оставлены только как маленькие compatibility shims, чтобы не ломать внешние/старые импорты.
- Build: `tools/build-bundle.mjs` собирает bundle только из канонических модулей; `src/app.bundle.js` синхронизирован с новым source graph.
- Tests: PSD regression-suite читает канонический format module; добавлен architecture regression, который защищает новые границы и не даёт случайно вернуть implementation в legacy paths.
- Docs/AI: `docs/PROJECT.md` превращён в короткую точку входа, подробная прежняя инженерная летопись сохранена в `docs/reference/PROJECT_HISTORY.md`; добавлены code map, boundaries, AI workflow и test matrix для быстрого поиска нужной части проекта с меньшим контекстом.
- Regression follow-up: source-contract тесты теперь проверяют вынесенные UI-константы в `src/ui/tool-config.js`, а legacy shims содержат валидные re-export модули с нормальными переводами строк.


### 2026-09-25T23:11:00+03:00 — Исправлено точное размещение инструментов при перетаскивании

- Исправлено: drop больше не зависит от попадания именно по кнопке инструмента; пустые промежутки и свободные ячейки двухколоночной панели теперь вычисляются как реальные позиции сетки.
- UX: во время перетаскивания показывается отдельная пунктирная ячейка назначения, поэтому заранее видно точное место, куда встанет инструмент.
- Persistence: инструмент вставляется именно в выбранный индекс, после чего новый порядок сразу сохраняется и восстанавливается после перезагрузки.
- Regression: browser smoke теперь синтетически перетаскивает последний инструмент прямо в пустой зазор между первой и второй ячейками, проверяет фактический DOM-порядок, localStorage и восстановление после reload.
- CI follow-up: сохранён прежний source-contract двухколоночной `.toolbar`-декларации, а `position: relative` вынесен отдельным правилом для drop-marker; существующий layout regression снова проверяет тот же UI-инвариант без ложного падения.
- Browser-smoke follow-up: тест gap-drop теперь посылает dragover/drop прямо в контейнер панели с координатой внутри реального межколоночного зазора; это проверяет slot-mapping без зависимости от browser hit-testing SVG/кнопок.
- Browser-smoke viewport: перед двухколоночным gap-drop regression явно устанавливается desktop viewport 1280×900; CI больше не попадает в адаптивный одноколоночный режим при ширине headless-окна 800 px.


### 2026-09-25T22:55:00+03:00 — Настраиваемый порядок инструментов

- UI: любую кнопку инструмента на левой панели теперь можно перетащить в произвольное место среди остальных инструментов; во время drag-and-drop видны состояние перетаскивания и цель вставки.
- Persistence: пользовательский порядок сохраняется в `localStorage` и автоматически восстанавливается при следующих запусках/перезагрузках редактора; неизвестные старые ID отбрасываются, а новые инструменты безопасно добавляются в список.
- Reliability: добавлен чистый helper нормализации/перемещения порядка, unit-regressions и реальный `file://` browser smoke, который проверяет восстановление порядка после reload.


### 2026-09-25T22:34:00+03:00 — Исправлена потеря Photoshop blend modes при PSD/PSB round-trip

- Исправлено: PSD/PSB `sLit`, `hLit`, `diff` и `smud` больше не деградируют в Normal; они сохраняются как Soft Light, Hard Light, Difference и Exclusion при импорте и экспорте.
- Renderer/UI: новые режимы доступны слоям и группам; adjustment layers используют alpha-safe формулы Soft Light / Hard Light / Difference / Exclusion без изменения destination alpha.
- High-depth/CMYK: typed compositors понимают тот же расширенный набор режимов вместо тихого fallback в `source-over`.
- Regression: добавлены PSD+PSB key round-trip, project-sanitizer, 8-bit adjustment и typed RGB/CMYK pixel-level проверки; `src/app.bundle.js` синхронизирован с исходниками.

### 2026-09-25T22:19:00+03:00 — Исправлен Photoshop Hue/Saturation Colorize round-trip

- Исправлено: PSD/PSB `hue2`/`hue ` с включённым Colorize теперь импортируют активную тройку Colorization Hue/Saturation/Lightness вместо неактивных master-полей.
- Renderer: Colorize saturation использует Photoshop-диапазон 0–100; значение 0 больше не превращается ошибочно в 50% насыщенности.
- Native writeback: `rewritePsdAdjustmentBlocks()` синхронизирует Colorize flag и патчит правильные offsets — colorization при Colorize и master при обычном Hue/Saturation, сохраняя неактивную тройку byte-for-byte.
- Regression: добавлены pixel-level Colorize checks и PSD+PSB round-trip через реальный pinned Hue/Saturation fixture.

### 2026-09-25T22:09:00+03:00 — Исправлена прозрачность корректирующих слоёв и checker preview

- Исправлено: корректирующие слои больше не повышают alpha полупрозрачных пикселей при повторном `source-over`; opacity, raster/vector mask и clipping теперь задают только степень цветового эффекта, а исходная alpha сохраняется.
- Blend semantics: alpha-safe compositor поддерживает текущие режимы `source-over`, Multiply, Screen, Overlay, Darken, Lighten, Color Dodge и Color Burn.
- Исправлено: checkerboard прозрачности теперь композится позади уже отрендеренного документа и больше не попадает под adjustment layers или blend operations.
- Regression: добавлены pixel-level проверки semi-transparent alpha/mask coverage и source-contract проверки checker/render boundary; browser bundle пересобирается штатным генератором.

### 2026-09-25T21:57:51+03:00 — Исправлена проверка проекта после клонирования на Windows

- Исправлено: текстовые файлы проекта сохраняют LF при checkout даже с `core.autocrlf=true`; для `start.bat` сохранён CRLF.
- Проверено: `npm run check` — 391 тест пройден в LF-копии; выборочная проверка падения теста в CRLF-копии установила причину.


## 1.42.0 — 2026-09-25

### 2026-09-25 — Native Invert / Posterize / Threshold Adjustment Layers Stage 16c

- PSD/PSB parser: allow-list adjustment records расширен `nvrt`, `post`, `thrs`; zero-bounds Invert, Posterize и Threshold теперь попадают в semantic adjustment stack.
- Semantic model: Invert не имеет параметров; Posterize ограничен Photoshop-диапазоном 2–255 levels, Threshold — 1–255.
- Renderer: Invert инвертирует RGB с сохранением alpha; Posterize использует Photoshop-compatible 8-bit quantization; Threshold использует RGB luminance 0.30/0.59/0.11 и не меняет alpha.
- Properties: Posterize и Threshold редактируются численно, Invert явно показывается как parameterless adjustment; masks/clipping остаются общими Stage 16b controls.
- Native writeback: `post` и `thrs` patch-ят только big-endian 16-bit payload, `nvrt` сохраняется byte-identical; unsupported metadata по-прежнему fail-safe уходит в composite fallback.
- Project persistence: `.zpe` sanitizer allow-list синхронизирован с новыми adjustment kinds и native block keys.
- Regression: semantic pixel tests, .zpe persistence и synthetic native PSD+PSB round-trip проверяют все три новых adjustment records без внешней сети.
- Upstream format oracle: структуры подтверждены по pinned MIT `psd-tools` commit `8f9a25ea98202061365701db54ce938931b27c09`.
- CI follow-up: Stage 16a source-wiring regression синхронизирован с расширенным `nvrt/post/thrs` allow-list; runtime assertions не ослаблены.
- Version: приложение синхронизировано на 1.42.0.

## 1.41.0 — 2026-09-25

### 2026-09-25 — Adjustment Masks, Curves/Levels UI & Clipping Semantics Stage 16b

- PSD parser: layer-record clipping byte больше не отбрасывается; `clipping` сохраняется у bitmap/fill/adjustment layers.
- Adjustment raster masks: zero-bounds adjustment channel `-2` декодируется на document-size mask canvas с правильными absolute/relative bounds, default color и invert semantics.
- Native mask writer: adjustment PSD/PSB export пишет реальный `-2` channel и Layer Mask Data rectangle вместо прежнего forced `mask:null`; document-sized alpha переживает round-trip.
- Clipping renderer: clipped adjustment пересекает результат alpha нижележащего base layer в том же sibling stack, включая собственные raster/vector masks.
- Clipping writer: PSD/PSB layer record пишет Photoshop clipping byte; импортированные ordinary layers также сохраняют этот metadata flag.
- Levels UI/writeback: Properties редактирует Master, Red, Green и Blue input/output/gamma; `levl` writer patch-ит соответствующие 10-byte records, сохраняя остальные 29 records/extra bytes.
- Curves UI/writeback: Properties принимает 2–19 point pairs `input:output`; point-based version-1 `curv` writer bounded-пересобирает channel bitmap, point records и `Crv ` extra marker. Неизменённые curves blocks остаются byte-identical.
- Fail-safe: map-based/unknown Curves layout, invalid points, unsupported style/filter semantics по-прежнему переводят export в честный composite fallback вместо stale metadata.
- Real compatibility corpus: добавлены MIT fixtures `adjustment-mask.psd`, `clip-adjustment.psd`, `curves-rgb.psd`, `levels-rgb.psd` с pinned upstream commit/blob/size/SHA-256.
- Regression: mask/clipping проходят PSD+PSB round-trip; channel-specific Green Levels и edited real Curves повторно декодируются с изменёнными semantic values.
- CI follow-up: render-pipeline wiring regression обновлён под новый `clippingMask` argument и продолжает проверять cumulative adjustment semantics вместо точной старой сигнатуры вызова.
- Version: приложение синхронизировано на 1.41.0.

## 1.40.0 — 2026-09-25

### 2026-09-25 — Photoshop-native Adjustment Layer Mapping Stage 16a

- PSD parser: allow-list Additional Layer Info расширен `brit`, `CgEd`, `expA`, `hue2`/`hue `, `levl`, `curv`; zero-bounds adjustment records больше не теряются как пустые layers.
- Semantic model: новый `src/core/adjustments.js` нормализует Brightness/Contrast, Exposure, Hue/Saturation, master/channel Levels и Curves channel points и применяет их к нижележащему RGBA composite.
- Real stack import: decoder возвращает `adjustmentLayers` со `stackIndex`, raw blocks, group/vector-mask metadata и channel ids; main объединяет их с bitmap stack и создаёт настоящие ZPE adjustment layers.
- Editable controls: Properties получили kind-specific numeric controls для Brightness/Contrast, Exposure, Hue/Saturation и master Levels; Curves показывает сохранённые channel points в read-only foundation.
- Native writeback: `rewritePsdAdjustmentBlocks()` bounded-патчит CgEd/brit brightness+contrast, `expA` float32 exposure/offset/gamma, `hue2` master H/S/L и `levl` master record. Unknown bytes сохраняются.
- Native writer: поддержанный adjustment экспортируется как настоящий zero-bounds PSD/PSB layer с исходными channel ids и Additional Layer Info вместо raster layer.
- Safe fallback: raster adjustment mask, ZPE post-filters, неподдержанный metadata contract или изменённые Curves points не получают stale native metadata и переходят через существующий Composite Preview fallback.
- Masks: semantic adjustment renderer применяет и raster mask, и document-space vector mask к adjustment result.
- Real compatibility corpus: добавлены пять pinned MIT `psd-tools` fixtures (Brightness/Contrast, Exposure, Hue/Saturation, Levels, Curves) с commit/blob/size/SHA-256 manifest.
- Regression: реальные records декодируются в semantic model; editable parameters повторно декодируются после PSD и PSB writeback; Curves unchanged block остаётся byte-identical.
- CI follow-up: Stage 8a group-import wiring regression расширен на новый `adjustmentLayers` collection и проверяет объединённый group-key source stack без зависимости от прежней формы `parsed.layers`.
- Version: приложение синхронизировано на 1.40.0.

## 1.39.0 — 2026-09-25

### 2026-09-25 — Shape Descriptor Rewrite + Gradient/Pattern Fill Foundation Stage 15d

- Solid descriptor rewrite: добавлен `rewritePsdShapeStyle()`, который копирует source blocks и bounded-патчит только известные leaves вместо полной сериализации Photoshop ActionDescriptor.
- Fill edit: `SoCo` и `vscg/SoCo` RGB `Rd/Grn/Bl` doubles теперь переписываются из текущего ZPE `#RRGGBB`.
- Stroke edit: `vstk` обновляет `strokeEnabled`, `fillEnabled`, `strokeStyleLineWidth` и nested RGB stroke content; прозрачный fill/stroke переводится через enable flags.
- Safe native gate: fill/stroke/strokeWidth edits больше не требуют raster fallback, если исходный solid descriptor contract совместим; unsupported descriptor structure по-прежнему fail-safe переводит layer в preview.
- Gradient foundation: `GdFl` parser извлекает angle/type, gradient name/form/smoothness, до 64 RGB color stops и transparency stops с bounded metadata.
- Pattern foundation: `PtFl` parser извлекает pattern name/id, scale и linked policy.
- Zero-bounds fill layers: Gradient/Pattern Fill records больше не теряются полностью — adapter возвращает их в `fillLayers`, при этом canvas честно использует PSD composite preview до semantic renderer.
- Real compatibility fixtures: добавлены pinned MIT `psd-tools` minimal Gradient Fill и Pattern Fill PSD с size/SHA-256 provenance.
- Regression: real solid Shape fixture проходит PSD + PSB after fill=`#112233`, stroke=`#445566`, width=3.5; source descriptor blocks не мутируются.
- CI follow-up: Stage 8a group wiring regression допускает новый `fillLayers` return field между `layers` и `groups`, не ослабляя проверку group/import contract.
- Version: приложение синхронизировано на 1.39.0.

## 1.38.0 — 2026-09-25

### 2026-09-25 — Photoshop-native Shape / Vector Fill Mapping Stage 15c

- Shape metadata parser: PSD/PSB layer Additional Info теперь bounded-сохраняет `SoCo`, `vscg` и `vstk` blocks.
- Solid fill semantics: ActionDescriptor RGB `Clr ` переводится в ZPE hex fill; `vscg` subtype проверяется и Stage 15c принимает только `SoCo`.
- Stroke semantics: `vstk` parser извлекает stroke/fill enabled flags, line width, solid RGB stroke, opacity, cap, join и alignment.
- Editable import: single closed/add Photoshop vector-mask subpath импортируется как ZPE `shape:'path'` с текущими Bezier/corner anchors, fill и stroke вместо обычного raster layer.
- Native writer: `vscg/SoCo` и `vstk` descriptor bytes сохраняются opaque byte-for-byte, а `vmsk` vector path пересобирается из текущей ZPE geometry.
- Safe path editing: move и path-anchor edits остаются native; width/height resize, scale/rotation, fill/stroke edit, filters или layer styles переводят export в raster fallback, чтобы не создавать несогласованные Photoshop descriptors.
- Project persistence: `.zpe` sanitizer allow-list-ит только `SoCo/vscg/vstk`, bounded octet-stream payload и semantic baseline.
- Real compatibility fixture: добавлен MIT `psd-tools` `layers/shape-layer.psd`; regression фиксирует cyan `#00ffff` fill, magenta `#ff00ff` 1px stroke, 5-point polygon и PSD/PSB vector rewrite.
- CI follow-up: Stage 10 vector-mask wiring regression обновлён под semantic shape mapping — обычные layers по-прежнему импортируют/export vector masks, а native Photoshop shape использует path geometry как authoritative source без двойного mask application.
- UI: Properties показывает Photoshop Shape native round-trip / raster fallback status.
- Version: приложение синхронизировано на 1.38.0.

## 1.37.0 — 2026-09-25

### 2026-09-25 — Photoshop EngineData Typography & Editable Text Writeback Stage 15b

- EngineData parser: добавлен bounded parser Photoshop text-engine grammar (`<< >>`, arrays, properties, UTF-16 strings, numbers, booleans) без внешнего runtime.
- Typography mapping: `StyleRun`, `ParagraphRun` и `ResourceDict/FontSet` дают font name/family, font size, faux bold/italic, RGB fill, alignment, leading, tracking, underline/strike-through и run lengths.
- Real import fidelity: внешний `type-layer.psd` теперь импортируется как ArialMT/Arial 30 pt, красный, centered, tracking 15 / letterSpacing 0.45 и line-height 1.75 вместо generic Arial/black heuristic.
- Editable native text: single-style/single-paragraph-run content edit переписывает одновременно TySh descriptor `Txt ` и EngineData `/Editor /Text`.
- Run-length integrity: StyleRun и ParagraphRun `RunLengthArray` обновляются по UTF-16 code-unit length с обязательным Photoshop terminal CR; multiline `Hello\nWorld` получает run length 12.
- Transform compatibility: content writeback можно совмещать с Stage 15a affine `tx/ty` move rewrite в одном TySh block.
- Safe fallback: multi-run text и изменения typography/scale/rotation/box geometry не получают stale native metadata и продолжают экспортироваться raster preview.
- Project persistence: normalized EngineData typography summary сохраняется bounded в `.zpe`; исходный TySh остаётся authoritative opaque payload.
- Regression: реальный MIT `psd-tools` fixture проверяет EngineData oracle, text edit, font/style/paragraph preservation и повторный PSD + PSB decode.
- CI follow-up: README startup marker синхронизирован с `package.json`/meta version, чтобы version-consistency gate снова проверял один публичный current version.
- Version: приложение синхронизировано на 1.37.0.

## 1.36.0 — 2026-09-25

### 2026-09-25 — Photoshop-native Text Layer Mapping Stage 15a

- TySh parser: bounded Additional Layer Info parser распознаёт Photoshop `TySh` и TypeToolObjectSetting v1 / text descriptor v50 без внешнего runtime.
- Typed semantics: импортируются text value, 6-value affine transform, horizontal/vertical orientation id, anti-alias id, descriptor class/keys, warp class/version и TypeTool bounds.
- Editable import: horizontal Photoshop Type Layer создаётся как настоящий ZPE `text` layer вместо обычного raster layer; исходный TySh block сохраняется отдельно в `.zpe`.
- Safe project persistence: sanitizer allow-list-ит только `TySh`, bounded octet-stream payload и нормализованный semantic baseline.
- Native writer: PSD/PSB layer writer возвращает сохранённый `TySh` block; перемещение поддержанного текста переписывает только affine translation `tx/ty`, сохраняя остальные descriptor bytes.
- Honest fallback: text content, typography, width/height, scale или rotation edits пока отключают native text passthrough, потому что Photoshop `EngineData` run/style/paragraph writeback ещё не реализован.
- Vertical text: `Vrtc` пока не маскируется под horizontal ZPE text и остаётся raster preview.
- Real compatibility fixture: добавлен MIT `psd-tools` `type-layer.psd`; regression фиксирует `A`, transform `(1,0,0,1,0,4.978787...)`, descriptor metadata и PSD/PSB TySh round-trip.
- UI: Properties показывает состояние Photoshop Text native round-trip / raster fallback.
- Version: приложение синхронизировано на 1.36.0.

## 1.35.0 — 2026-09-25

### 2026-09-25 — Smart Object Embedded Asset Rewrite & Resource Rebuild Stage 14c

- Native liFD rewrite: добавлен bounded `rewriteEmbeddedLinkedLayerAsset()`, который находит embedded Linked Layer record по UUID и меняет только payload, 64-bit `datasize`, record length и padding.
- Non-destructive neighbors: другие `lnk2/lnkD/lnkE` records и внешние `liFE` links остаются нетронутыми; helper не мутирует caller-owned source blocks.
- Editable PNG: изменённый embedded PNG content сериализуется обратно в PNG и записывается в исходный Photoshop Smart Object resource.
- Editable PSD/PSB: extracted nested PSD/PSB можно пересобрать через существующий PSD/PSB writer и вернуть в `liFD` при соблюдении bounded pixel/layer/size limits.
- Shared Photoshop identity: несколько Smart Object layers с одинаковым Photoshop UUID открывают один source-content session и обновляются как один источник.
- Placement correctness: Photoshop placed-layer width/height больше не заменяются intrinsic размером embedded document при Ctrl+S; placement и content dimensions разделены.
- Round-trip gate: после успешного resource rewrite обновляются preview/content fingerprints и asset datasize, поэтому native passthrough остаётся допустимым; изменение intrinsic content size или unsupported payload сохраняют честный raster fallback.
- UI/UX safety: обычная ZPE linked-copy отключена для imported Photoshop Smart Objects, чтобы не создавать дубли с неконсистентной native UUID/resource семантикой.
- Regression: реальный MIT Smart Object fixture проверяет замену `liFD` payload, сохранение UUID, соседнего `lnkE` block и повторный PSD decode.
- CI follow-up: wiring-regressions Stage 11/14 и PSD export import-check теперь проверяют пользовательский contract и допускают расширенный Photoshop source identity/import surface вместо хрупкой зависимости от точной строки реализации.
- Version: приложение синхронизировано на 1.35.0.

## 1.34.0 — 2026-09-25

### 2026-09-25 — Smart Object Descriptor & Embedded Asset Extraction Stage 14b

- ActionDescriptor foundation: bounded parser читает Smart Object `SoLd/SoLE` DescriptorBlock и безопасно обрабатывает standard OSType primitives/lists/nested descriptors/reference values с depth/item/string limits.
- Placed metadata: `PlLd` теперь извлекает Photoshop 8-point transform, version и unique id; `SoLd/SoLE` typed summary сохраняет `Idnt`, resolution, class и descriptor keys.
- Linked Layer records: `lnk2/lnkD/lnkE` разбираются в `liFD` (embedded data), `liFE` (external) и alias records с UUID, filename, filetype, datasize/filesize, child id и cached data.
- Asset detection: payload type определяется по stored Photoshop filetype, magic bytes и только затем filename extension; PNG/JPEG/WebP/GIF/BMP и PSD/PSB распознаются без выполнения содержимого.
- Editable embedded content: supported embedded bitmap становится обычным nested ZPE document; embedded PSD/PSB декодируется в bounded nested raster/group document. Content-tab использует существующий Smart Object editor workflow.
- External-link safety: пути `fullPath/relPath` из Photoshop descriptors не открываются автоматически и не дают PSD доступ к локальной файловой системе.
- Round-trip invariant: неизменённый extracted embedded document сохраняет Stage 14a byte-for-byte native metadata/resource passthrough; после content edit preview/fingerprint меняется и native passthrough отключается до resource rewrite Stage 14c.
- Real fixture expansion: MIT `psd-tools-placedLayer.psd` добавляет одновременно embedded PNG и external PNG/PSD Smart Objects; regression проверяет typed UUID matching и отсутствие filesystem resolution.
- CI follow-up: external `liFE` records с `datasize=0` теперь имеют `data=null`, а не пустой `Uint8Array`, чтобы typed model отличал отсутствие cached payload от реально embedded zero-byte data.
- Version: приложение синхронизировано на 1.34.0.

## 1.33.0 — 2026-09-25

### 2026-09-25 — Photoshop-native Smart Objects / Placed Layer Round-trip Stage 14a

- PSD/PSB parser: layer Additional Layer Info теперь bounded-сохраняет `PlLd`, `SoLd` и `SoLE`; document Layer/Mask Additional Info сохраняет `lnk2`, `lnkD`, `lnkE`.
- Placed Layer identity: `PlLd` foundation читает `plcL` version и unique id, не пытаясь угадать неподдержанные proprietary descriptor fields.
- Import semantics: Photoshop Smart Object больше не становится обычным raster-layer — ZPE создаёт `smart-object` с lossless PNG preview и отдельным opaque Photoshop metadata payload.
- Project persistence: `.zpe` sanitizer allow-list-ит только Smart Object / Linked Layer keys, проверяет MIME/data URL contract и bounded limits; document хранит исходное число imported Photoshop Smart Objects.
- Safe passthrough gate: native metadata записывается обратно только если imported preview, geometry, transform и effect/filter state не изменены и исходный набор Photoshop Smart Objects сохранён.
- Honest fallback: после move/scale/rotate/filter/preview edit, удаления/дублирования исходного Photoshop Smart Object или повреждения linked resources export растрирует preview и не пишет stale placed/linked metadata.
- PSD/PSB writer: opaque Smart Object blocks и linked resources сохраняются byte-for-byte; PSB учитывает `8B64`/64-bit length contracts для linked-layer keys.
- Real compatibility fixture: добавлен MIT `psd-tools` Smart Object PSD с настоящими `PlLd + SoLd + lnk2/lnkE`; regression покрывает decode и повторный PSD + PSB round-trip.
- UI: Properties показывает Photoshop Smart Object kind/id и состояние native round-trip; редактирование opaque embedded payload не маскируется под уже поддержанное.
- Version: приложение синхронизировано на 1.33.0.

## 1.32.0 — 2026-09-25

### 2026-09-25 — Real ICC / Photoshop Compatibility Corpus Stage 13e

- Real ICC corpus: добавлены закреплённые CC0 profiles `CGATS001Compat-v2-micro.icc` и `DisplayP3-v4.icc` из `saucecontrol/Compact-ICC-Profiles` с upstream commit/blob, SHA-256 и полным CC0 notice.
- Independent oracle: golden vectors сгенерированы Pillow 12.3.0 / LittleCMS 2.19 и проверяют Perceptual CMYK→PCS Lab/XYZ, sRGB и Display P3; expected values больше не вычисляются кодом ZPE.
- PCS diagnostics: color-management core экспортирует `createCmykToPcsTransform()`, возвращающий managed XYZ D50 + Lab values из того же profile transform contract, что используется display/proof pipeline.
- Real PSD fixture: MIT `psd-tools` 4×4 CMYK PSD с реальным ~557 КБ printer ICC декодируется в native CMYK PixelBuffer, проходит profile-managed Display-P3 preview и ZPE native raster/profile PSD round-trip без изменения ICC bytes.
- Real PSB fixture: внешний layered PSB v2 проверяет группы, pass-through semantics, vector/raster mask presence и embedded RGB ICC на независимом контейнере, не созданном writer-ом ZPE.
- Hermeticity: CI не скачивает fixtures и не зависит от сети; `corpus-manifest.json` проверяет размер + SHA-256 каждого бинарного fixture.
- Maintenance: добавлен `tools/generate-icc-goldens.py` для осознанной регенерации reference vectors; в CI он не запускается, чтобы update oracle не мог маскировать regression.
- Third-party hygiene: лицензии и provenance corpus лежат рядом с fixtures.
- Version: приложение синхронизировано на 1.32.0.

## 1.31.0 — 2026-09-25

### 2026-09-25 — Production Color Proofing & Display Profiles Stage 13d

- Display ICC: `.zpe` хранит отдельный bounded RGB `displayProfile`; CMYK preview больше не ограничен только встроенной sRGB policy.
- Monitor/display transform: ICC core поддерживает PCS→RGB output LUT/MPE и типичный display matrix/TRC contract `rXYZ/gXYZ/bXYZ + rTRC/gTRC/bTRC`, включая inverse TRC, invertible matrix validation и signed XYZ colorants.
- Proof setup: source rendering intent и proof rendering intent разделены; soft proof сохраняет BPC и проходит source CMYK → PCS → proof CMYK → PCS → selected display ICC.
- Gamut Warning: добавлен magenta overlay с bounded ΔE threshold; proof/display round-trip проверяется отдельно от canonical CMYK source и не меняет native channels.
- UI: CMYK inspector получил загрузку/удаление display ICC, отдельный Proof Intent, Gamut Warning и ΔE threshold; sRGB остаётся явным fallback.
- Import: новый CMYK PSD/PSB использует текущие display/proof settings уже при построении первого preview и переносит proof/display setup в новый документ без смешивания с embedded source ICC.
- Compatibility regression: synthetic production-like Display-P3 v4 matrix/parametric-TRC structure, gamut overlay и byte-for-byte preservation embedded ICC resource 1039 при native CMYK PSD round-trip.
- CI follow-up: unmanaged Device-CMYK fallback больше не проходит лишний sRGB→XYZ→sRGB round-trip без display ICC, поэтому сохраняет прежние точные fallback samples и не создаёт микроскопический numerical drift.
- Browser boundary: application-level display ICC симулирует target device RGB, но финальную физическую monitor calibration по-прежнему выполняют browser/OS compositor.
- Version: приложение синхронизировано на 1.31.0.

### 2026-09-25 — Native CMYK Editing + Full Proofing Path Stage 13c

- Native CMYK editing: Brush, Eraser, Fill, Clear и Line теперь изменяют canonical 4/5-channel CMYK PixelBuffer напрямую и сохраняют исходную 8/16/32-bit channel precision вместо растрирования display preview в RGB.
- CMYK retouch: Blur, Clone, Healing, Smudge, Dodge и Burn работают в typed ink-space с selection/stroke-coverage semantics; Clone/Heal используют immutable source snapshot, Dodge уменьшает C/M/Y/K ink density, а Burn добавляет нейтральное затемнение через K без RGB rasterization.
- CMYK compositing: compositeCmykPixelBufferLayers() поддерживает компонентные Normal/Multiply/Screen/Overlay/Darken/Lighten/Color Dodge/Color Burn semantics, layer opacity и bitmap masks без RGB round-trip.
- ICC MPE: multiProcessElementsType дополнен cvst/curf curve-set parsing с formula/sample segments и bounded validation; device→PCS и PCS→device MPE теперь явно проверяют channel contracts.
- ICC output transforms: добавлены B2D*/B2A*, lutBToAType (mBA) и profile-managed sRGB→CMYK conversion для цветов кисти в native ink-space.
- Soft proof: документ хранит отдельный bounded CMYK proof profile, переключатель soft proof, rendering intent и Black Point Compensation; preview строится по profile-to-profile path source CMYK → PCS → proof CMYK → PCS → sRGB.
- UI: CMYK inspector получил proof ICC upload/remove, soft-proof toggle и BPC toggle; canonical CMYK source остаётся неизменяемым при смене proof/display policy.
- Persistence: .zpe sanitizer сохраняет proofProfile, softProofEnabled и blackPointCompensation, не смешивая proof profile с source ICC.
- Regression coverage: добавлены synthetic cvst, mBA, B2D/D2B profile-to-profile tests, native CMYK brush/fill/clear/line/retouch tests и component blend regressions.
- CI follow-up: Float32 clone snapshot regression сравнивает snapshot с его фактическими Float32 samples, а не с double-precision literals; это сохраняет oracle «source immutable» без ложного падения на IEEE-754 rounding.


## 1.30.0 — 2026-09-25

### 2026-09-25 — Advanced ICC + Native CMYK Round-trip Stage 13b

- ICC v4: `color-management.js` получил `lutAToBType (mAB )` с embedded `curveType`/`parametricCurveType`, A→CLUT→M→Matrix→B sequence и проверкой offsets/bounds/grid sizes.
- ICC MPE: добавлен `multiProcessElementsType (mpet)` для `D2B0..D2B3`; поддерживаются float `clut`, `matf` и pass-through `bACS/eACS`. Неизвестные элементы fail-safe переводят profile transform в явный unmanaged fallback.
- Rendering policy: `.zpe` хранит sanitized `renderingIntent` (`perceptual`, `relative`, `saturation`, `absolute`) и `displaySpace=srgb`.
- UI: CMYK inspector позволяет менять rendering intent; display preview всех CMYK source пересчитывается из canonical PixelBuffer + embedded ICC без изменения native samples.
- Native writer: PSD/PSB writer получил `colorMode='cmyk'|4`, header color mode 4 и layer/composite channels C/M/Y/K/alpha; внутренний ink-space при записи инвертируется обратно в Photoshop CMYK storage.
- Precision: native CMYK writer поддерживает 8/16/32-bit PixelBuffer; 8-bit использует row-bounded PackBits, 16/32-bit — Raw big-endian и существующие `Lr16/Lr32`/`8B64` structures.
- Native composite: `compositeCmykPixelBufferLayers()` собирает 5-channel CMYK+alpha source-over composite с layer opacity, position и bitmap mask coverage без RGB conversion; allocation ограничен 256 МБ.
- Compatibility gate: mixed RGB/CMYK, text/shape, adjustment layers, active vector masks, isolated groups, non-transparent RGB background и видимый non-Normal blend оставляют RGB display-preview export и дают причину fallback.
- ICC round-trip: embedded profile resource 1039 сохраняется вместе с native CMYK channels; экранный preview остаётся sRGB display conversion и не объявляется press proof.
- Regression tests: synthetic `mAB`, float `D2B0/mpet`, intent fallback, display policy, typed CMYK composite и native CMYK PSD/PSB 8/16-bit writer round-trip.
- CI follow-up: export UI integration test обновлён под новые явные `RGB/CMYK` подписи PSD/PSB, чтобы проверять актуальный пользовательский contract вместо устаревшего текста.
- Version: приложение синхронизировано на 1.30.0.

## 1.29.0 — 2026-09-25

### 2026-09-25 — CMYK / ICC Preview Foundation Stage 13a

- PSD/PSB import: разрешён CMYK color mode `4` для 8/16/32-bit/channel рядом с существующим RGB path; четыре color channels больше не интерпретируются как RGB+alpha.
- CMYK storage: Photoshop-inverted CMYK samples декодируются в нормализованный внутренний ink-space (`0` = нет краски, максимум = полная краска), optional transparency остаётся отдельным straight-alpha channel.
- PixelBuffer: layered и merged CMYK данные представлены как 4/5-channel `cmyk` PixelBuffer и могут сохраняться canonical `.zpe` source без потери исходной channel precision.
- ICC engine: добавлен dependency-free `src/core/color-management.js` с безопасным ICC header/tag-table parser, `A2B0/A2B1/A2B2`, `mft1`/`mft2`, 4D multilinear CLUT interpolation и PCS Lab/XYZ → D50→D65 → sRGB display conversion.
- Fallback semantics: отсутствие/повреждение ICC либо unsupported `mAB`/MPE не маскируются под color-managed результат — importer использует явный Device-CMYK approximation и добавляет warning, что preview не является press proof.
- UI/import: CMYK layer/composite preview создаётся через один выбранный transform на документ; inspector показывает сохранённый CMYK source отдельно от HDR controls.
- Edit boundary: RGB typed editing primitives больше не пытаются мутировать CMYK PixelBuffer; destructive edit безопасно переходит через существующий RGB raster-preview boundary и снимает stale native source.
- Export honesty: текущий PSD/PSB writer остаётся RGB; наличие сохранённого CMYK source даёт отдельный Stage 13a warning и экспортирует display preview вместо ложного native CMYK round-trip.
- Persistence: CMYK source сохраняется даже для 8-bit документов в пределах существующего 48 МБ raw budget; sanitizer не прикрепляет к CMYK HDR tone-map settings.
- Tests: добавлены synthetic CMYK PSD layer/composite fixtures, channel inversion checks, synthetic CMYK→Lab `A2B0/mft1` ICC profile, managed preview, explicit fallback и alpha regressions.
- CI regression fix: layer decoder сохраняет channel id `3` как K для CMYK documents; high-depth persistence test проверяет invariant очистки `highDepthSource + highDepthPreview`, а не UI-текст.
- Version: приложение синхронизировано на 1.29.0.

## 1.28.0 — 2026-09-25

### 2026-09-25 — High-depth Multi-layer Composite / Export Bridge Stage 12g

- Typed composite core: `compositePixelBufferLayers()` собирает positioned RGB 8/16/32-bit sources напрямую в 16/32-bit RGBA PixelBuffer с straight-alpha source-over math и bounded allocation.
- Blend semantics: Normal, Multiply, Screen, Overlay, Darken, Lighten, Color Dodge и Color Burn выполняются до PSD/PSB merged-image serialization; layer opacity и bitmap-mask alpha участвуют в том же typed equation.
- HDR/color space: 32-bit merged output работает в `linear-rgb-unmanaged`; sRGB 8/16-bit sources переводятся в linear перед blend, поэтому native Float32 highlights выше `1.0` не проходят через tone-map/Canvas8.
- Mixed stacks: rasterized 8-bit text/shape/transform/filter/style previews могут быть честно widened внутрь high-depth composite рядом с native layers; их собственная precision не выдумывается.
- Groups: pass-through группы с opacity 100% разворачиваются в порядке, совпадающем с document group render plan. Isolated group blend/opacity пока честно переключает только merged composite на Canvas8 fallback.
- Masks/fallback: bitmap masks поддерживаются в typed path; vector masks и adjustment layers пока используют explicit Canvas8 merged fallback, сохраняя существующую визуальную корректность без ложных claims.
- Memory: merged typed output ограничен 256 МБ; превышение budget не приводит к неограниченной allocation и переводит merged image на существующий Canvas8 fallback с warning.
- Export: при успешном Stage 12g `preparePsdExport()` вообще не вызывает Canvas renderer для merged image и передаёт `compositePixelBuffer` writer-у напрямую.
- Tests: добавлены 16-bit non-quantization, Float32 HDR blend, sRGB→linear mixed-depth conversion, positioned mask/opacity и allocation-bound regressions плюс export wiring checks.
- Version: приложение синхронизировано на 1.28.0.

## 1.27.0 — 2026-09-25

### 2026-09-25 — Typed High-depth Retouch Stage 12f

- Retouch core: добавлены typed PixelBuffer primitives для Dodge/Burn, Blur, Clone/Healing и Smudge; они работают с RGB 8/16/32-bit buffers без Canvas8 round-trip.
- HDR tone tools: Dodge/Burn меняют экспозицию в linear working space; Float32 highlights выше `1.0` сохраняются и могут дальше усиливаться/ослабляться, alpha не меняется.
- Blur: локальное alpha-weighted усреднение выполняется в linear RGB для sRGB sources, затем записывается обратно в исходную bit depth; overlapping dabs ограничиваются stroke coverage, как и старый Canvas8 path.
- Clone/Healing: Clone берёт immutable typed snapshot в начале штриха и использует bilinear sampling; Healing дополнительно адаптирует source texture к локальному destination color/luminance, не клипуя Float32 HDR.
- Smudge: переносит typed samples по направлению движения кисти и смешивает их source-over с feathered high-depth brush falloff.
- UI integration: blur/clone/heal/smudge/dodge/burn теперь входят в общий native high-depth paint state, используют selection predicate, RAF-batched tone-mapped preview и сохраняют обновлённый `highDepthSource` после commit.
- Compatibility: 8-bit retouch pipeline остаётся fallback для обычных raster layers; high-depth Alt+click clone-source больше не требует предварительной Canvas materialization.
- Tests: добавлены HDR dodge/burn, 16-bit blur non-quantization, immutable HDR clone, healing, smudge, serialization и UI-routing regression tests.
- Version: приложение синхронизировано на 1.27.0.

## 1.26.0 — 2026-09-25

### 2026-09-25 — Native 16/32-bit PSD/PSB Export Stage 12e

- Writer depth: `encodePsd*` / `encodePsb*` получили `bitsPerChannel=8|16|32` и `pixelBuffer`/`compositePixelBuffer` inputs; header depth больше не захардкожен в 8-bit.
- Photoshop structure: 16/32-bit layered documents пишут ordinary Layer Info как пустой и размещают layer-info body в `Lr16` / `Lr32`; PSB использует `8B64` + 64-bit tagged-block length.
- Channels: native 16-bit `Uint16` и 32-bit `Float32` RGB/alpha сериализуются Raw в big-endian sample order; Float32 значения вне `0..1` не клипуются. 8-bit writer сохраняет существующий row-bounded PackBits/RLE path.
- Decoder: high-depth import теперь также читает Photoshop-style document-level `Lr16/Lr32`, сохраняя совместимость со старыми ordinary-layer-info fixtures.
- Mixed documents: RGBA8 fallback layers и masks расширяются до выбранной document depth; это widening, а не восстановление precision, и UI добавляет явный warning.
- Export planner: identity raster layer с валидным high-depth source идёт в writer напрямую; transform/filter/style path остаётся raster-preview fallback. Один full-canvas native high-depth layer может дать точный typed composite, сложный merged composite остаётся Canvas8-derived с warning.
- Tests: добавлены exact 16-bit PSD round-trip, Float32 HDR PSB round-trip, `Lr16/Lr32`/`8B64` structure checks, high-depth mask и mixed-depth widening contracts.
- Version: приложение синхронизировано на 1.26.0.

## 1.25.0 — 2026-09-25

### 2026-09-25 — Native High-depth Editing Foundation Stage 12d

- PixelBuffer editing: добавлены clone/alpha-upgrade, source-over brush dab/stroke, typed flood fill и alpha clear для RGB 8/16/32-bit buffers без промежуточного RGBA8 round-trip.
- Precision: 16-bit операции записывают `Uint16` samples напрямую; Float32 editing не клипует RGB к `0..1`, поэтому HDR headroom сохраняется при кисти/линии/заливке.
- Brush/Eraser: high-depth raster использует отдельный working PixelBuffer; preview перестраивается максимум один раз на animation frame, commit сериализует обновлённый source обратно в `.zpe`.
- Fill/Line/Clear: заливка, линия, очистка выделения и cut/clear across visible layers получили native high-depth mutation path; selection predicate применяется в координатах слоя.
- Alpha: RGB source без alpha расширяется до straight RGBA только когда операция действительно требует прозрачности; если расширение превышает общий 48 МБ high-depth budget, сохраняется прежний безопасный Canvas8 fallback.
- Render bridge: paint-preview override умеет `skipAdjustments`, чтобы уже high-depth-corrected preview не проходил повторно через legacy RGBA8 color pass.
- Scope: blur/clone/heal/smudge/dodge/burn пока остаются Canvas8 fallback и при commit могут снять high-depth source; это явно оставлено на следующий typed-retouch этап.
- Tests: добавлены 16-bit non-quantization, Float32 HDR headroom, alpha upgrade/eraser, typed flood fill, selection clear и UI/render wiring regression contracts.
- Version: приложение синхронизировано на 1.25.0.

## 1.24.0 — 2026-09-25

### 2026-09-25 — HDR Preview Controls Stage 12c

- UX: high-depth raster Properties получили `Tone map` с режимами Auto / Clip / ACES и отдельный `Display exposure` от −6 до +6 EV плюс быстрый reset.
- State: добавлен sanitized `highDepthPreview`; настройки сохраняются только рядом с валидным `highDepthSource`, неизвестные tone-map значения откатываются в Auto, EV ограничивается безопасным диапазоном.
- Render: tone-map mode и display exposure входят в cache signature; изменение display controls переиспользует уже декодированный typed PixelBuffer и перестраивает только preview canvas.
- HDR semantics: Auto выбирает ACES для 32-bit float и Clip для 16-bit; display exposure применяется после non-destructive high-depth color controls и до tone mapping.
- Destructive boundary: brush/fill/erase/clear/cut материализуют текущий выбранный HDR display preview, после чего `highDepthSource` и `highDepthPreview` очищаются вместе, исключая stale metadata.
- Tests: добавлены persistence/clamping, Auto-mode resolution, Clip-vs-ACES highlight behavior, display-EV response, UI/cache wiring и destructive-boundary contracts.
- Version: приложение синхронизировано на 1.24.0.

## 1.23.0 — 2026-09-25

### 2026-09-25 — High-depth Render Bridge Stage 12b

- Render: raster layer с `highDepthSource` предпочитает сохранённый typed source вместо clipped RGBA8 fallback и только после high-depth corrections строит Canvas preview.
- Color: exposure, gamma, temperature/tint, vibrance, highlights и shadows вычисляются над normalized `Uint16Array`/`Float32Array`; исходный source не мутируется.
- HDR: 32-bit linear RGB использует ACES-style tone map и linear→sRGB display conversion; 16-bit sRGB проходит linearized correction и clip display bridge.
- Performance: renderer держит bounded cache максимум двух декодированных high-depth layer sources и переиспользует typed buffer при изменении filter signature.
- Editing boundary: destructive brush/fill/erase/clear/cut начинает с neutral tone-mapped high-depth base, после публикации 8-bit PNG существующий Stage 12a guard сбрасывает `highDepthSource`.
- Fallback: malformed/unsupported high-depth preview не ломает документ — renderer логирует проблему и возвращается к сохранённому RGBA8 `dataUrl`.
- Tests: добавлены 16-bit direct-color, Float32 HDR highlight separation, alpha/source immutability, render-cache/wiring и destructive-materialization contracts.
- Version: приложение синхронизировано на 1.23.0.

## 1.22.0 — 2026-09-25

### 2026-09-25 — High-depth Raster Source Stage 12a

- Добавлено: canonical serializable PixelBuffer source (`zpe-pixel-buffer-source-v1`) с little-endian 8/16/32-bit sample encoding и безопасным deserialize round-trip.
- `.zpe`: raster layer получил optional `highDepthSource`; sanitizer проверяет geometry/channels/depth/raw byte count/base64 shape без дорогостоящего decode.
- PSD/PSB import: RGB 16/32-bit layer/composite source сохраняется вместе с 8-bit Canvas preview в пределах общего raw-budget 48 МБ; превышение бюджета даёт явный warning и не раздувает проект бесконтрольно.
- Correctness: destructive Canvas publication (paint/fill/erase/retouch/clear/cut) сбрасывает `highDepthSource`, поэтому проект не заявляет старую precision после изменения preview.
- UX: свойства raster layer показывают сохранённую bit depth/model/размер и честно отмечают 8-bit Canvas editing boundary.
- Tests: добавлены binary round-trip, malformed payload guards, `.zpe` persistence и invalidation contracts.
- Version: приложение синхронизировано на 1.22.0.

## 1.21.0 — 2026-09-25

### 2026-09-25 — Linked Smart Objects Stage 11c

- Добавлено: `smart-object.linkedSourceId` и bounded source-ID helpers; `.zpe` sanitizer сохраняет связь обратно совместимо без повышения версии формата проекта.
- UX: «Создать связанную копию смарт-объекта» связывает исходный слой и новую копию; «Разорвать связь» оставляет выбранному экземпляру текущее embedded contents как независимый источник.
- Content tabs: экземпляры одной linked-группы переиспользуют одну вкладку содержимого вместо параллельных расходящихся редакторов.
- Save semantics: `Ctrl+S` во вкладке linked contents обновляет embedded document, preview и размеры у всех экземпляров источника одной history entry; instance-level transforms, masks, Smart Filters и blending не перезаписываются.
- Resilience: если исходный layer экземпляра удалён во время открытой content-tab, сохранение может продолжиться через оставшийся экземпляр того же linked source; preview caches инвалидируются для всех старых preview.
- Scope: Stage 11c реализует внутрипроектные linked instances внутри `.zpe`; persistent external-file links намеренно оставлены на отдельный будущий этап.
- Version hygiene: версия приложения поднята до 1.21.0, About читает номер из `application-version` meta вместо собственного hard-coded номера, а regression test теперь запрещает повторное расхождение.

## 1.20.0 — 2026-09-25

### 2026-09-25 — Smart Filter Masks Stage 11b

- Добавлено: отдельная `smartFilterMask` у smart-object, независимая от обычной raster/vector mask слоя.
- UI: маску стека можно создать как «показать всё» или из выделения, включить/отключить, инвертировать, удалить, менять плотность 0–100% и растушёвку до 250 px.
- Rendering: Smart Filter result смешивается с исходным preview по effective alpha маски; density ослабляет маску к белому, invert переворачивает влияние фильтров, feather применяется перед composite.
- Cache correctness: mask payload и параметры входят в Smart Filter signature, поэтому смена маски, density/feather/invert не оставляет stale result.
- State: sanitizer нормализует data URL, enabled/invert, density и feather и сохраняет backward compatibility для smart-object без маски.
- Version hygiene: версия приложения синхронизирована на 1.20.0 в package/README/index metadata; regression test блокирует повторное расхождение версий.

### 2026-09-25 — Smart Filters Stage 11a

- Добавлено: native ZPE Smart Filter stack для `smart-object`, максимум 24 entry с собственными name/enabled/filter payload.
- UI: Properties показывает ordered stack; доступны add/edit с live preview, enable/disable, move up/down, delete и clear-all.
- Semantics: список отображается top-first, а renderer применяет enabled Smart Filters снизу вверх; outer layer filters остаются отдельным совместимым этапом.
- Rendering: каждый Smart Filter использует существующие advanced color corrections через Pixel Worker и basic Canvas filter pass, не изменяя embedded source document.
- Cache correctness: Smart Filter cache и outer adjusted-raster cache учитывают `previewDataUrl + stack signature`, поэтому edit/reorder/content update инвалидируют результат без ручного cache-busting.
- Reliability: Cancel восстанавливает исходный stack; Apply создаёт одну history entry; sanitizer ограничивает stack и чинит duplicate IDs.
- Regression: state round-trip/clamping/limit, bottom-up render contract, cache-key contract, UI operations и isolated context-menu harness.

### 2026-09-25 — Paths Panel Stage 10f

- Добавлено: отдельная collapsible-панель «Контуры» со списком `document.paths` и Photoshop resource ID/числом subpaths/узлов.
- Добавлено: сохранить текущую vector mask, shape path или selection как saved path без растрирования.
- Добавлено: rename, duplicate, delete и контекстное меню saved paths; выбранный path хранится отдельно для каждой вкладки документа.
- Добавлено: «Перо» напрямую редактирует saved path anchors/handles в document coordinates; pointer cancel/history используют существующий path-control pipeline.
- Добавлено: выбранный saved path можно применить как native ZPE vector mask обычного слоя через document→layer-local transform.
- UX: Paths panel участвует в общей persistent collapse-модели, поддерживает ArrowUp/ArrowDown и доступные SVG-иконки.
- Safety: максимум 998 saved paths и диапазон resource IDs 2000..2997; adjustment-layer path→mask пока явно отключён до отдельного coordinate-contract этапа.
- Regression: новый paths-panel test покрывает DOM, management actions, non-raster save/apply wiring, direct edit и per-tab selection state.

### 2026-09-25 — Native PSD/PSB Vector Masks + Saved Paths Stage 10d/10e

- PSD/PSB import: `vmsk` и `vsms` читаются как version-3 vector mask metadata с invert/disable/not-link flags и 26-byte Photoshop path records.
- PSD/PSB export: ZPE vector mask больше не bake-ится в layer RGBA; writer сохраняет source layer pixels и native `vmsk` отдельно.
- Path codec: 8.24 fixed-point document coordinates, open/closed subpaths, linked/unlinked Bézier knots, initial fill, even-odd/non-zero fill rule и Add/Subtract/Intersect/Exclude.
- Saved paths: Image Resources `2000..2997` импортируются в bounded `document.paths`, переживают `.zpe` snapshot/sanitize и экспортируются обратно в PSD/PSB.
- Reliability: writer отклоняет path coordinates вне Photoshop fixed-point range вместо silent overflow; parser ограничен `MAX_PSD_PATH_RECORDS`.
- Compatibility: Photoshop unlinked-vector-mask flag сохраняется, но ZPE transform behavior пока остаётся linked; import/export сообщает это ограничение.
- Regression: native vector masks и saved paths проходят PSD + PSB encode/decode round-trip tests, включая handles, boolean ops и resource IDs.

### 2026-09-25 — Vector Mask Direct Edit Stage 10c

- Добавлено: «Редактировать векторную маску пером» в Layer/context menus.
- Pen: vector-mask subpaths показывают пунктирный контур, anchors и Bézier handles в document coordinates.
- Direct edit: anchor/handle drag использует существующие Shift/Alt semantics и сохраняет `pathSource + subpathIndex`, поэтому изменения не попадают в shape path по ошибке.
- Reliability: pointer cancel восстанавливает исходный vector-mask node; выход из Pen очищает mask-edit mode; клик по пустому месту в mask-edit mode не создаёт новый shape-layer.
- History: отдельные labels для перемещения узла/ручки vector mask.
- Regression: static contracts подтверждают target abstraction, drag routing, edit command и accidental-shape guard.

### 2026-09-25 — Vector Masks Stage 10a + Path Operations Stage 10b

- Добавлено: first-class `vectorMask` в layer schema и `.zpe`, с enable/invert и bounded списком cubic Bézier subpaths.
- Добавлено: создать/заменить vector mask из текущего выделения; прямоугольник сохраняется как 4 anchors, ellipse — как 4 cubic Bézier segments.
- Добавлено: boolean contour operations для существующей vector mask: Add, Subtract, Intersect, Exclude.
- Render: vector-mask subpaths композитятся локально через `source-over`, `destination-out`, `destination-in`, `xor`, после чего пересекаются с raster layer mask в одном isolated pipeline.
- UI: Layer/context menus получили Replace/Add/Subtract/Intersect/Exclude, invert, enable/disable и remove; Properties показывает raster/vector mask state.
- Safety: sanitizer ограничивает 128 subpaths × 2000 nodes, отбрасывает контуры короче 3 точек и нормализует неизвестные операции.
- PSD/PSB: visual result сохраняется в raster preview; native Photoshop vector-mask resource пока не заявляется и export показывает warning.
- Regression: `.zpe` round-trip Bezier handles/boolean operations, malformed payload normalization, render contracts и UI wiring.

### 2026-09-25 — Select & Mask View Modes Stage 9d

- Добавлено: четыре preview mode — «Чёрно-белая маска», «Наложение», «На чёрном», «На белом».
- Architecture: preview visualization вынесена в pure `composeMaskPreviewRgba()`; refinement alpha остаётся отдельным source of truth.
- Safety: `viewMode` не входит в final refinement options и поэтому не может изменить сохраняемую layer mask.
- Regression: точные pixel expectations для всех четырёх режимов и UI wiring contract.

### 2026-09-25 — Select & Mask Edge Detection Stage 9c

- Добавлено: «Радиус обнаружения края», «Сила уточнения края» и «Умный радиус» в Select & Mask.
- Core: новый pure `refineMaskEdgeAware()` строит eroded foreground core + dilated edge band и уточняет band pixels по сходству с уверенными foreground/background RGBA samples.
- Smart Radius: color-separation confidence автоматически снижает влияние алгоритма на однородных/неопределённых границах.
- Source pixels: обычные слои анализируются через unmasked local render; adjustment layer использует текущий document composite.
- Preview parity: live preview получает тот же RGBA edge source и тот же ordering — smooth/shift → edge detection → feather/contrast/invert.
- Safety: full-resolution edge work ограничен бюджетом `pixels × radius <= 48M`; общий refinement limit остаётся 12 МП.
- Regression: recovery of a subject-colored fringe, conservative behavior on indistinguishable colors, full-pipeline wiring and UI/budget contracts.

### 2026-09-25 — Select & Mask Preview Stage 9b

- Добавлено: live black/white mask preview inside «Уточнить выделение → маска…».
- Non-destructive: preview never mutates layer mask, document, history or recovery state before submit.
- Performance: selection is rasterized into a bounded reduced-resolution preview buffer (up to ~420×240), not a second full-size document mask.
- Consistency: preview and final apply share one parameter-normalization helper, including document→layer scale conversion.
- Responsiveness: rapid input/change events are coalesced with `requestAnimationFrame`; modal cleanup cancels pending frames/listeners.
- Исправлено: history label now correctly distinguishes creation of a new refined mask from replacement of an existing mask.
- Docs: clarified that Stage 8a/8b flat-group wording was historical and superseded by native nested groups in Stage 8c.

### 2026-09-25 — ICC Metadata Round-trip Stage 7g

- Добавлено: `.zpe` document schema сохраняет bounded ICC profile metadata и intentionally-untagged state.
- IO: binary ICC bytes кодируются в `data:application/vnd.iccprofile;base64,...`; decoder проверяет raw-size ceiling до/после `atob`.
- PSD/PSB writer: resources 1039 (ICC Profile) и 1041 (ICC Untagged) записываются с корректным Pascal-name/data even padding.
- Export: сохранённый профиль передаётся обратно в PSD/PSB; UI предупреждает, что это metadata preservation, а не ICC color conversion.
- Safety: raw ICC ограничен 4 МБ, `.zpe` profile data URL — 5.7 МБ; некорректные схемы/URL sanitizer отбрасывает.
- Regression: state sanitizer и adapter writer→reader byte-identical ICC round-trip.

### 2026-09-25 — ICC Metadata Foundation Stage 7f

- Добавлено: PSD/PSB Image Resources parser для корректно padded `8BIM` resource blocks.
- ICC: resource `0x040F / 1039` читается как raw ICC profile bytes с 4 МБ safety cap; resource `0x0410 / 1041` переносит intentionally-untagged flag.
- Header summary: declared profile size, ICC version, device class, color space, PCS и `acsp` signature validation.
- UI: при импорте профилируемого PSD/PSB показывается явное предупреждение, что текущий Canvas preview ещё не делает ICC transform; ZPE не выдаёт unmanaged preview за color-managed результат.
- Regression: synthetic ICC v4 RGB/XYZ profile и untagged resource fixture.

### 2026-09-25 — Select & Mask Foundation Stage 9a

- Добавлено: «Уточнить выделение → маска…» в меню «Выделение» и «Слой».
- Controls: сглаживание, расширение/сжатие края, растушёвка, контраст края и инверсия.
- Core: новый pure helper `refineMaskAlpha()` реализует separable morphology/blur pipeline для 8-bit alpha masks и покрыт unit tests.
- Geometry: параметры в px документа пересчитываются в layer-pixel space для масштабированных слоёв; adjustment layer работает в координатах документа.
- Safety: refinement масок больше 12 МП отклоняется понятной ошибкой вместо потенциальной блокировки вкладки; обычная маска из выделения остаётся без этого дополнительного CPU-heavy этапа.
- Regression: grow/shrink, noise smoothing, soft feather, contrast/invert и UI wiring.

### 2026-09-25 — Group Compositing Stage 8e

- Добавлено: ZPE groups получили `opacity` и `blendMode` с backward-compatible defaults `1` и `pass-through`.
- Render: 100% Pass Through group рендерит children прямо в parent stack; reduced-opacity или non-pass-through group изолируется во временный Canvas и композитится как единое целое.
- Nested semantics: group render plan сохраняет порядок слоёв/подгрупп по исходному layer stack и рекурсивно применяет group hierarchy.
- UI: контекстное меню группы открывает «Параметры группы…» с режимом наложения и непрозрачностью.
- PSD/PSB: folder marker opacity и `lsct` section blend key теперь импортируются в ZPE и возвращаются writer'ом; Pass Through ↔ `pass`, Normal/Multiply/Screen/Overlay/etc. ↔ стандартные PSD blend keys.
- Добавлено: sanitizer, renderer contract, PSD nested-group round-trip и adapter/UI wiring regressions.

### 2026-09-25 — High-depth ZIP Prediction Stage 7e

- Добавлено: PSD/PSB compression=3 (ZIP with prediction) для RGB 16-bit и 32-bit layer/composite channels.
- 16-bit: predictor восстанавливается на уровне big-endian 16-bit samples с modulo-65536 delta decode.
- 32-bit: после byte-level delta decode выполняется Photoshop byte-plane unshuffle обратно в big-endian IEEE-754 samples.
- Safety: ZIP inflate теперь читается chunk-wise с жёстким expected-output ceiling; oversized decompression отклоняется как `PSD_ZIP_LIMIT` до сборки полного результата.
- Regression: high-depth layer fixtures проверяют Raw/RLE/ZIP/ZIP-prediction, отдельно добавлен composite ZIP-prediction round-trip fixture для 16/32-bit.

### 2026-09-25 — Nested Groups UX Stage 8d

- Добавлено: group rows в панели слоёв стали draggable — группу можно вложить в другую группу.
- Добавлено: drop группы на свободную область панели поднимает её обратно на верхний уровень.
- Добавлено: контекстное меню группы содержит «Создать подгруппу».
- Safety: UI использует `moveLayerGroupIntoGroup()`, поэтому self/descendant cycles и ancestor locks нельзя обойти drag-and-drop.
- Исправлено: блокировка слоя в context menu теперь учитывает всю цепочку родительских групп, а не только непосредственную папку.
- Добавлено: regression contracts для group drag nesting/root extraction/subgroup action.

### 2026-09-25 — Native Nested Groups Stage 8c

- Добавлено: ZPE group schema получила optional `parentGroupId`; старые проекты без поля остаются совместимыми.
- Inheritance: layer/group visibility и locking теперь учитывают всю ancestor chain, а не только непосредственную группу.
- Safety: sanitizer обнуляет orphan/self/cyclic parent links; попытка программно вложить группу в собственного потомка отклоняется.
- UX: панель слоёв рендерит настоящую group hierarchy с отступами и recursive collapse; ancestor hidden/locked state отображается на дочерних строках.
- Removal: удаление группы сохраняет содержимое — прямые слои и подгруппы поднимаются к её родителю.
- PSD/PSB: import сохраняет adapter `parentKey` как ZPE hierarchy, writer формирует nested `lsct` records по lineage transitions и сохраняет имена групп без `Parent / Child` flatten.
- Добавлено: nested state/sanitizer tests и PSD nested group writer → reader round-trip regression.

### 2026-09-25 — PSD/PSB Group Export Stage 8b

- Добавлено: плоские ZPE groups теперь экспортируются в PSD/PSB как настоящие `lsct` folder + bounding-divider layer records.
- Preserved: Unicode group names, visibility и open/closed (collapsed) state; child visibility пишется отдельно от folder visibility.
- Safety: одна группа должна занимать contiguous run слоёв. Если тот же `groupKey` появляется повторно после посторонних слоёв, writer отклоняет экспорт с `PSD_EXPORT_GROUP_SPLIT` вместо ошибочного захвата чужих слоёв.
- Compatibility: group marker records не создают pixel channels и используют pass-through section blend key; обычный RGB/8-bit layer writer остаётся прежним.
- Добавлено: PSD group export → import round-trip regression и wiring tests для UI → writer.

### 2026-09-25 — PSD/PSB Group Import Stage 8a

- Добавлено: PSD/PSB `lsct` section-divider records теперь восстанавливают folder boundaries вместо полного flatten при импорте.
- Mapping: type 1/2 open/closed folders переносят имя, visibility и collapsed-state; type 3 используется как hidden bounding divider, bitmap layers получают стабильный adapter `groupKey`.
- Nested groups: текущая плоская ZPE group model сохраняет nested context через имя полного пути `Parent / Child`; parent/child group hierarchy пока не заявляется.
- Guardrails: malformed/unmatched group markers, group opacity и неподдерживаемые group blend modes дают явные warnings вместо тихой подмены семантики.
- Добавлено: synthetic nested PSD regression fixture и integration-contract test для adapter → ZPE group mapping.

### 2026-09-25 — RGB 32-bit Float PSD/PSB Import Stage 7d

- Добавлено: RGB 32-bit/channel PSD/PSB layer и composite samples читаются big-endian как IEEE-754 float и сохраняются в `Float32Array` PixelBuffer, включая HDR-значения вне диапазона 0..1.
- Compression: Raw, PackBits/RLE и ZIP без prediction используют общий bytes-per-sample pipeline для 8/16/32-bit.
- Guardrail: ZIP prediction для 16/32-bit остаётся отдельным unsupported path `PSD_ZIP_PREDICTION_DEPTH` вместо неподтверждённого декодирования.
- Preview: текущий Canvas bridge явно остаётся 8-bit display boundary и ограничивает 32-bit preview диапазоном 0..1; HDR tone mapping/exposure и Float32 editing/export пока не заявляются.
- Masks: Float32 mask samples приводятся к 8-bit alpha только на текущей render boundary.
- Добавлено: regression tests для 32-bit Raw PSD, RLE PSB, ZIP PSD, точного Float32 payload и clipped RGBA8 preview.

### 2026-09-25 — RGB 16-bit PSD/PSB Import Stage 7c

- Добавлено: RGB 16-bit/channel PSD/PSB layer и composite channels теперь декодируются в precision-preserving `Uint16Array` PixelBuffer.
- Compression: поддержаны Raw, PackBits/RLE и ZIP без prediction; RLE считает scanline в байтах с учётом 2 bytes/sample и сохраняет PSB 32-bit row-length contract.
- Guardrail: 16-bit ZIP prediction пока отклоняется отдельным `PSD_ZIP_PREDICTION_DEPTH`, а 32-bit/HDR и CMYK остаются за capability gate вместо молчаливой потери данных.
- Masks: 16-bit user-mask samples безопасно приводятся к 8-bit alpha только на текущей Canvas mask boundary.
- UI contract: при открытии 16-bit PSD/PSB текущий ZPE/Canvas документ получает 8-bit preview и явно предупреждает, что high-depth precision после импорта пока не сохраняется.
- Добавлено: regression tests для 16-bit Raw PSD, RLE PSB, ZIP PSD, точного Uint16 payload/preview bridge и unsupported-depth/prediction guards.

### 2026-09-25 — PixelBuffer Stage 7b: typed high-depth boundary

- Добавлено: `src/core/pixel-buffer.js` defines a strict typed pixel contract for RGB/CMYK buffers with 8-bit integer, 16-bit integer and 32-bit float samples.
- Добавлено: RGBA8 uses `Uint8ClampedArray`, 16-bit uses `Uint16Array`, 32-bit/HDR uses `Float32Array`; dimensions, channel counts, alpha semantics and data length are validated.
- Integration: PSD/PSB RGB/8-bit decoder now exposes `pixelBuffer` and keeps `pixels` as the same underlying array for compatibility; import UI consumes the PixelBuffer preview bridge.
- Zero-copy: current RGBA8 adapter-to-Canvas path returns the existing `Uint8ClampedArray` without an extra full-frame copy.
- Guardrail: CMYK PixelBuffer can be carried with profile metadata but RGB preview intentionally fails until a real color-management transform exists; no fake device-CMYK conversion is presented as accurate color.
- Добавлено: regression tests cover RGBA8 zero-copy, RGB16 preview, RGB32 float preview/clamping, CMYK carry/guardrails and invalid sample/channel layouts.
- Scope: this is the source-format boundary needed for later 16/32-bit/CMYK work; the ZPE document model and Canvas renderer remain 8-bit at this stage.

### 2026-09-25 — PSB Stage 7a: RGB/8-bit Large Document Format

- Добавлено: `.psb` import/export как Photoshop Large Document Format version 2 в существующем offline PSD adapter.
- Format: Layer and Mask section, Layer Info и per-channel lengths используют PSB 64-bit big-endian length fields; RLE scanline byte counts используют 32-bit fields.
- Compatibility: Color Mode Data и Image Resources сохраняют стандартные 4-byte length fields; PSD version 1 API/format остаётся без изменений.
- Добавлено: `encodePsb()` и chunk-friendly `encodePsbBlob()`; UI принимает `.psb` и предлагает отдельный PSB export.
- Добавлено: независимый synthetic PSB fixture проверяет 64-bit section/channel lengths и 32-bit PackBits row counts без использования production writer; отдельный writer round-trip покрывает Unicode layer name, blend mode и bitmap mask.
- Guardrails: Stage 7a остаётся RGB/8-bit и сохраняет текущие ZPE limits (48 МП import/export buffer budget, 512 МБ input guard, Canvas limits). CMYK/16/32-bit и истинные >2GB/tiled workflows пока не заявляются.
- Spec basis: Adobe Photoshop File Formats Specification — PSB version 2, 8-byte Layer/Mask + Layer Info + channel lengths, 4-byte RLE row byte counts.

### 2026-09-24 — CI reliability: Chromium sandbox on hosted Linux

- Исправлено: browser smoke добавляет `--no-sandbox` только для root или Linux GitHub Actions, где hosted runner может запрещать usable Chromium sandbox через user-namespace/AppArmor policy.
- Root cause: post-merge CI Stage 6c завершал Chrome с `SIGABRT` и `No usable sandbox!` до публикации DevTools endpoint; 198/198 Node regression-тестов и generated bundle при этом были зелёными.
- Guardrail: флаг относится только к изолированному CI smoke-browser; production/editor code и локальный обычный browser launch не меняются. Добавлен structural regression на scope этого launch policy.

### 2026-09-24 — Performance Stage 6c: chunked PSD Blob export

- Добавлено: `encodePsdBlob()` создаёт PSD `Blob` напрямую из chunked writer parts, не вызывая финальный `Writer.concat()` в пользовательском browser-export path.
- Compatibility: существующий `encodePsd()` по-прежнему возвращает `Uint8Array` и строится из того же `buildPsdWriter()`, поэтому byte-level API и regression fixtures сохраняются.
- Изменено: `src/main.js` экспортирует PSD через `encodePsdBlob()` и передаёт готовый Blob в `downloadBlob()` без промежуточного contiguous byte buffer.
- Добавлено: regression сравнивает `encodePsdBlob()` и `encodePsd()` byte-for-byte и повторно декодирует Blob output.
- Scope: browser memory-path стал chunk-friendly, но это ещё не настоящий WritableStream/file-system streaming и не PSB >2 GB.

### 2026-09-24 — Performance Stage 6b: row-stream PSD writer

- Изменено: PSD PackBits/RLE writer больше не создаёт полноразмерные временные channel planes для RGB/alpha/mask/composite; канал строится построчно через bounded row buffer.
- Изменено: RLE row lengths измеряются первым проходом, а encoded row chunks пишутся вторым проходом. CPU PackBits немного увеличивается, зато peak memory не включает дополнительный full-plane buffer на каждый канал.
- Изменено: внутренний `Writer.append()` переносит chunk references без промежуточного `concat()` для layer records/channel data/layer-and-mask/composite sections; итоговый PSD по-прежнему материализуется один раз на выходе API.
- Добавлено: regression на 260-pixel rows покрывает PackBits literal/repeat boundaries, alpha и bitmap mask round-trip.
- Добавлено: structural regression фиксирует row-chunk seam и запрещает возврат `rgbaPlane`/`compositePlane` staging.
- Test maintenance: mask round-trip теперь использует отдельную white-RGB/alpha fixture, а legacy Stage 4 structural guard проверяет актуальные row-stream primitives (`encodeRleRgbaChannel`, `measureRleRgbaRows`, `appendRleRgbaRows`).
- Scope: публичный `encodePsd()` и RGB/8-bit PSD semantics не меняются; настоящий file streaming, PSB lengths и tiled document storage остаются следующими этапами.

### 2026-09-24 — CI reliability: browser startup budget

- Исправлено: `file://` browser smoke теперь даёт Chrome/Chromium до 20 секунд на публикацию DevTools endpoint вместо 10 секунд.
- Root cause: hosted runner дважды показал startup timeout до загрузки приложения, а повторный run того же SHA проходил без изменений кода; Node regression suite и bundle-check во всех случаях были зелёными.
- Guardrail: timeout остаётся bounded; runtime/DOM/Blob Worker assertions не ослаблены и по-прежнему падают отдельно после успешного запуска браузера.

### 2026-09-24 — Performance Stage 6a: bounded pixel worker

- Добавлено: крупные advanced color corrections (от 512×512 px) выполняются в одном bounded Blob Worker; RGBA buffer передаётся transferable без дополнительного полного clone перед обработкой.
- Reliability: максимум две pending pixel-задачи, timeout 45 секунд, worker reset на runtime/message error и синхронный fallback при недоступном Worker/перегрузке.
- Reliability: если transferred buffer уже detached при worker failure, renderer повторно читает исходные Canvas pixels и применяет тот же sync algorithm вместо потери изображения.
- Исправлено: adjusted-color cache для smart-object теперь ключуется по `previewDataUrl`, поэтому обновление содержимого не может оставить stale color-corrected preview.
- Добавлено: regression-тест сравнивает worker algorithm с sync RGBA output; render contract проверяет async path и smart-object cache source token.
- Browser proof: `file://` smoke отдельно проверяет, что Blob Worker реально стартует из локально открытого редактора.
- Scope: это responsiveness foundation; tiled raster storage, PSB streaming и 16/32-bit buffers остаются следующими отдельными этапами.

### 2026-09-24 — Smart Objects Stage 5a: embedded source + linked content tabs

- Добавлено: новый слой `smart-object` хранит `embeddedDocument` как source of truth и `previewDataUrl` как render-cache; схема добавлена обратно совместимо в текущий `.zpe` v1.
- Добавлено: raster/text/shape слой можно преобразовать в smart-object без растрирования исходной семантики внутри embedded document; внешний opacity/blend/group остаются на smart-object layer.
- Добавлено: двойной клик по миниатюре, Properties и Layer menu открывают содержимое smart-object в отдельной связанной document tab.
- Добавлено: `Ctrl+S` внутри content-tab обновляет embedded document и PNG preview родительского слоя, создавая ровно одну запись history в родительской session.
- Reliability: parent tab нельзя закрыть, пока открыты связанные content-tabs; заблокированный smart-object нельзя редактировать или обновлять через дочернюю вкладку.
- Reliability: UI и project sanitizer ограничивают рекурсивную вложенность smart-object тремя уровнями; внешние проекты глубже лимита сохраняют preview, но отбрасывают более глубокий embedded source.
- Добавлено: regression-тесты schema/sanitizer, preview-render и session-link save contract.
- Test maintenance: brush-preview regression теперь проверяет поведенческий raster-override contract после появления smart-object preview path, а save-boundary VM harness учитывает `currentSession()` без ослабления блокировки сохранения во время raster edit.
- Known limitation: Stage 5a поддерживает embedded ZPE smart objects; linked external sources, smart filters/warp и native PSD smart-object round-trip ещё не реализованы.
- Проверка: выполняется через PR CI, generated bundle consistency и реальный `file://` browser smoke перед merge.


### 2026-09-24 — PSD pipeline Stage 4: layered RGB/8-bit export

- Добавлено: dependency-free PSD writer в `src/adapters/psd.js` записывает RGB/8-bit PSD version 1 с PackBits/RLE channel data.
- Добавлено: экспортируются отдельные layer records с Unicode `luni` names, opacity, visibility, поддерживаемыми blend modes и merged transparency.
- Добавлено: ZPE bitmap layer masks экспортируются как Photoshop user mask channel `-2`, включая disabled-state.
- Добавлено: writer следует Photoshop 5+ layer flags, 4-byte layer-info/`luni` alignment и merged-image white-matte convention для полупрозрачного composite preview.
- Изменено: text/shape layers, transforms, filters и styles сохраняются как raster preview соответствующего PSD layer, при этом PSD opacity/blend остаются отдельными свойствами слоя.
- Изменено: если документ содержит видимый ZPE adjustment layer, исходные export layers остаются в PSD скрытыми, а сверху создаётся видимый `ZPE Composite Preview (adjustments baked)`; так визуальный результат не теряется до появления native adjustment mapping.
- Reliability: PSD export ограничен суммарно 48 МП временных RGBA-буферов; writer отклоняет malformed RGBA/mask buffers и файлы за пределами PSD-size guard.
- Добавлено: round-trip regression `encodePsd → decodePsd` проверяет RGB pixels, Unicode name, opacity, multiply, hidden state и user mask.
- Compatibility review: layer flags, `luni` alignment, mask layout и merged-image RLE дополнительно сверены с реализацией writer в `ag-psd`.
- Проверка: выполняется через PR CI, generated bundle consistency и реальный `file://` browser smoke перед merge.


### 2026-09-24 — PSD pipeline Stage 3: layered RGB/8-bit import

- Добавлено: отдельный `src/adapters/psd.js` реализует dependency-free PSD binary adapter с жёсткими capability guards и memory/length checks.
- Добавлено: импорт RGB/8-bit PSD version 1 с Raw, PackBits/RLE, ZIP и ZIP-with-prediction channel compression.
- Добавлено: PSD bitmap layers превращаются в редактируемые ZPE raster layers с bounds, visibility, opacity и поддерживаемыми blend modes.
- Добавлено: bitmap user layer mask (channel `-2`) переносится в ZPE layer mask; Unicode layer names читаются из `luni`.
- Добавлено: если layered bitmap-preview отсутствует, adapter использует composite image как fallback.
- Reliability: PSB, CMYK/Lab/Indexed и 16/32-bit на этом этапе отклоняются явной ошибкой вместо скрытого преобразования с потерей данных; PSD больше 512 МБ блокируется до tiled pipeline.
- Reliability: документ заменяется только после полного decode + PNG preparation и проверки, что активная вкладка/история не изменились во время async-импорта.
- Known limitation: PSD groups пока flatten в список; Photoshop text/vector/smart-object semantics импортируются только если в PSD присутствует raster preview.
- Добавлено: regression-тесты синтетического layered PSD, capability guards и file detection.


### 2026-09-24 — Bézier pipeline Stage 2b: direct-edit anchors и handles

- Добавлено: выбранный path-слой в инструменте «Перо» показывает editable anchors и control handles в document coordinates с учётом transform слоя.
- Добавлено: drag anchor перемещает узел вместе с его handles; drag handle редактирует кривую, сохраняя smooth-симметрию.
- Добавлено: `Alt+drag` handle переводит узел в corner и разрывает симметрию; `Shift+drag` anchor создаёт smooth handles даже у старого straight/corner узла; `Alt+click` anchor удаляет handles.
- Добавлено: hit-testing приоритетно выбирает handles, затем anchors; курсор отражает доступность direct-edit.
- Reliability: Escape и pointer cancel восстанавливают исходный node snapshot; история получает один commit только после завершённого изменения.
- Проверка: выполняется через PR CI, generated bundle consistency и реальный `file://` browser smoke перед merge.


### 2026-09-24 — Bézier pipeline Stage 2a: cubic-контуры и ручки

- Добавлено: `pathPoints` поддерживает `handleIn`, `handleOut` и тип узла `corner/smooth`; старые точки `{x,y}` автоматически остаются прямолинейными corner-узлами.
- Добавлено: renderer строит смешанные straight/cubic сегменты через `bezierCurveTo()`, включая корректное замыкание последнего сегмента.
- Добавлено: инструмент «Перо»: клик создаёт corner point, drag — smooth point с симметричными handles, `Alt+drag` — corner point с независимой исходящей ручкой.
- Добавлено: live overlay показывает cubic preview, anchors и управляющие ручки; отменённый pointer gesture не оставляет лишний узел.
- Изменено: bounds нового path-слоя учитывают не только anchors, но и control handles, поэтому ручки не оказываются за пределами локальной геометрии слоя.
- Добавлено: regression-тесты для backward compatibility старых pathPoints и нового cubic render contract.
- Проверка: выполняется через PR CI, generated bundle consistency и browser smoke перед merge в `main`.


### 2026-09-24 — Начат профессиональный imaging pipeline: маски и корректирующие слои

- Добавлено: новый тип слоя `adjustment` применяет неразрушающую цветокоррекцию и Canvas-эффекты ко всему уже собранному нижележащему стеку.
- Добавлено: базовая модель маски слоя с командами «показать всё» и «из выделения»; маска хранится в `.zpe` и ограничивает результат слоя через alpha-композитинг.
- Изменено: корректирующие слои исключены из геометрических transform-handles, destructive pixel-операций и отдельной растеризации.
- Изменено: новые поля добавлены обратно совместимо без повышения версии проекта; существующие проекты версии 1 продолжают проходить текущий sanitizer.
- Добавлено: regression-тесты для сохранения adjustment/mask state и контрактов нового render pipeline.
- Проверка: выполняется GitHub Actions после атомарного commit source + generated bundle.


### 2026-09-24 — Исправлен browser smoke в CI

- Исправлено: восстановлен повреждённый хвост `tools/browser-smoke.mjs`, из-за которого CI останавливался с `SyntaxError: Unexpected end of input` до запуска браузера.
- Изменено: `npm run check` теперь отдельно проверяет синтаксис browser-smoke harness до Node regression suite; навигационная ошибка Chromium выводится как отдельная причина.
- Исправлено: teardown временного Chrome-профиля использует bounded retry для `ENOTEMPTY`/занятых файлов после завершения браузера вместо ложного падения уже прошедшего smoke.
- Проверка: hosted Chrome успешно открыл реальный `file://` и прошёл startup/lock DOM assertions; следующий Actions run проверяет исправленный teardown.

### 2026-09-24 — Добавлен настоящий browser smoke для file:// и lock UI

- Добавлено: `tools/browser-smoke.mjs` запускает установленный Chrome/Chromium без npm-зависимостей, подключается через DevTools Protocol и открывает фактический `index.html` по `file://`.
- Добавлено: smoke проверяет чистый startup без runtime/console errors, создание растрового слоя, lock/unlock disabled-state, доступность видимости/разблокировки и guards пунктов меню слоя.
- Изменено: CI после Node regression suite и проверки generated bundle выполняет `npm run test:browser`; документация теперь явно разделяет доказанный DOM-contract и остающиеся manual/browser boundaries.

### 2026-09-24 — Заблокированные слои явно отключают недоступные действия

- Исправлено: режим наложения, непрозрачность, переименование, дублирование, удаление, изменение порядка и сброс эффектов теперь сразу недоступны для заблокированного слоя или слоя в заблокированной группе вместо визуально активного, но молча игнорируемого управления.
- Изменено: пункт разблокировки собственного слоя недоступен, пока блокировка унаследована от группы; показ/скрытие слоя остаётся доступным.
- Добавлено: regression-проверки фиксируют disabled-state и menu guards поверх существующих state-level тестов блокировки.

### 2026-09-24 — Подготовлена публикация исходников на GitHub

- Добавлено: воспроизводимый CI для `npm run check` на Node.js 24 с минимальными `contents: read` permissions.
- Добавлено: `SECURITY.md`, шаблон bug report и `.gitignore` для безопасной публичной разработки.
- Добавлено: скрипт воспроизводимой генерации офлайн-шрифтов из зафиксированного commit `google/fonts`; готовый runtime по-прежнему хранит шрифты локально и не требует сети.
- Изменено: README теперь описывает онлайн- и локальный запуск и исправляет устаревшее ограничение про инструмент «Перо».
- Изменено: окно «О программе» больше не называет редактор только локальным, потому что приложение также развёрнуто в интернете.

### 2026-09-24T14:37:37+03:00 — Исправлены цвет и числовые поля текста

- Исправлено: поле цвета в окне создания и редактирования текста показывает выбранный оттенок всей областью и обновляет его при выборе.
- Исправлено: числовые поля диалогов и свойств приводят ввод к ближайшему допустимому шагу и границам; межстрочный интервал и масштаб допускают сотые доли, включая исходные значения.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 170 тестов без ошибок. Цветовое поле видно на присланном пользователем скриншоте; самостоятельная проверка браузера заблокирована политикой доступа к `file://`.

### 2026-09-24T14:18:53+03:00 — Предпросмотр слоя в окне параметров наложения

- Добавлено: в каждой секции параметров наложения показывается фрагмент итогового холста вокруг слоя с фоном и другими слоями; он обновляется после изменения настроек и при изменении размеров окна.
- Изменено: окно «Параметры наложения» теперь можно растягивать за нижний правый угол; списки и поля прокручиваются при уменьшении окна.
- Проверка: `npm run check` пересобрал bundle и завершил 168 тестов без ошибок. Живое расположение и изменение размера в браузере не проверены: инструмент не допускает локальный `file://` адрес.

### 2026-09-24T14:12:52+03:00 — Расширены стили слоя и улучшены окна редактора

- Добавлено: девять сохраняемых стилей слоя с отдельными переключателями и настройками: обводка, тиснение, внутренние тень и свечение, наложение цвета, градиента и узора, внешнее свечение и тень; добавлена непрозрачность заливки.
- Изменено: окно «Параметры наложения» показывает черновик на холсте, отменяет его без изменения истории и записывает применение одним действием Undo/Redo; окно перемещается за заголовок в пределах экрана.
- Изменено: открытые окна больше не затемняют холст и панели под ними; рендер стилей ограничивает временные Canvas 16 МП для больших слоёв.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 167 тестов без ошибок. Живое поведение в браузере не проверено из-за блокировки локального `file://` адреса браузерным инструментом.

### 2026-09-24T13:58:21+03:00 — Добавлены контекстные меню вкладок, слоёв и холста

- Добавлено: правый клик по вкладке открывает команды перехода, переименования, копирования, создания и закрытия; закрытие вкладки с изменениями сохраняет подтверждение.
- Добавлено: меню слоя и группы содержит доступные для них действия; на пустой области слоёв можно создать слой или группу, на холсте доступны команды редактирования и масштаба.
- Добавлено: «Параметры наложения» в меню слоя открывают окно режима и непрозрачности с предпросмотром, отменой и одним действием истории при применении.
- Проверка: `npm run check` пересобрал bundle и завершил 163 теста без ошибок. Живое поведение в браузере не проверено: браузерный инструмент заблокировал локальный `file://` адрес.

### 2026-09-24T13:46:16+03:00 — Настроена сила осветления, затемнения и размытия

- Исправлено: перекрывающиеся отпечатки осветлителя и затемнителя больше не усиливают один штрих до белого или чёрного пятна; отдельные ползунки задают силу каждого инструмента.
- Изменено: «Сила размытия» теперь задаёт интенсивность в процентах за штрих, включая слабые значения вроде 2%; повторные отпечатки одного штриха не накапливают эффект. Неиспользуемые цвет и непрозрачность скрыты для этих трёх инструментов.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 160 тестов без ошибок. Пользователь сообщил, что после проверки инструменты работают хорошо; отдельный браузерный тест агента не выполнен из-за блокировки локального `file://` адреса браузерным инструментом.

### 2026-09-24T13:34:16+03:00 — Расширены настройки текста и его предпросмотр

- Добавлено: 12 локальных семейств шрифтов с кириллицей и лицензиями, выбор шрифта при создании и в свойствах, загрузка собственного WOFF/WOFF2/TTF/OTF и запрос списка шрифтов компьютера через браузер.
- Добавлено: жирность, курсив, выравнивание, межстрочный и межбуквенный интервалы, подчёркивание, зачёркивание и ширина текстового блока; параметры сохраняются в проекте.
- Изменено: диалог текста перемещается за заголовок и меняет размер; предпросмотр показывает фрагмент изображения в месте текста, а изменения временно видны на холсте до применения. «Отмена» убирает черновик, включая случай позднего завершения чтения шрифта.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 156 тестов без ошибок. Живое поведение в браузере не проверено из-за запрета браузерного инструмента на локальный `file://` адрес.

### 2026-09-24T10:52:57+03:00 — Сохранены копии документов и исправлено изменение размера

- Исправлено: автовосстановление хранит документы окна вместе и разделяет копии разных окон; чтение старого формата и повреждённых записей не удаляет соседние копии.
- Исправлено: начатое скачивание больше не считается подтверждённым сохранением и не очищает восстановление; «Позже», восстановление и удаление копии не перезаписывают копию другого окна.
- Исправлено: изменение размера изображения проверяет допустимость преобразований до изменения слоёв, отклоняет неодинаковое масштабирование повёрнутого слоя; изменение размера изображения и холста не прерывает незавершённое редактирование и сбрасывает устаревшее выделение.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 150 тестов без ошибок. Живой браузер и реальный IndexedDB не проверены.

### 2026-09-24T10:17:30+03:00 — Асинхронные операции сохраняют исходный документ

- Исправлено: позднее завершение импорта изображений, чтения буфера обмена и открытия проекта больше не переносит результат в другую вкладку.
- Исправлено: открытие проекта отменяется, если исходный документ изменился во время чтения файла, включая правки ползунком до записи в историю; создание нового документа не оставляет окно переключения вкладки при очистке автовосстановления.
- Исправлено: растеризация проверяет исходный выбранный слой перед заменой и защищает незавершённую операцию от смены документа.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 139 тестов без ошибок. Живой браузер не проверен.

### 2026-09-24T09:02:15+03:00 — Сохранение ожидает завершения редактирования

- Исправлено: сохранение проекта, экспорт, переход по истории, Undo/Redo, смена вкладки и удаление слоя больше не прерывают незавершённый жест или асинхронную растровую операцию; команда просит повторить её после завершения.
- Исправлено: заливка защищает документ уже во время декодирования слоя, а градиент — до завершения кодирования Canvas.
- Изменено: экспорт использует отдельный снимок документа, поэтому правки после запуска не меняют экспортируемое изображение.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 130 тестов без ошибок. Живой браузер не проверен.

### 2026-09-24T08:48:05+03:00 — Исправлены конечные точки жестов и ограничение фигуры

- Исправлено: перемещение, изменение размера и поворот слоя учитывают точку отпускания указателя без последнего события движения; щелчок без движения не создаёт лишнее действие истории.
- Исправлено: инструмент «Рука» учитывает конечную точку панорамирования, а фигура остаётся квадратной или круглой, если Shift нажат при отпускании.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 126 тестов без ошибок. Живые жесты в браузере не проверены.

### 2026-09-24T08:29:37+03:00 — Исправлено завершение жестов инструментов

- Исправлено: кисть, линия, фигура, кадрирование, градиент и выделение учитывают точку отпускания указателя, даже если перед ним не пришло отдельное событие движения.
- Исправлено: второй указатель больше не двигает и не завершает активный жест первого указателя.
- Проверка: `npm run check` пересобрал bundle, проверил синтаксис и завершил 122 теста без ошибок. Живое взаимодействие в браузере не проверено.

### 2026-09-21T21:08:58+03:00 — Улучшено качество существующих инструментов

- Изменено: осветлитель и затемнитель теперь плавно меняют RGB существующих пикселей, сохраняют alpha и не рисуют белой или чёрной краской по прозрачному фону.
- Изменено: штамп, лечебная кисть, палец и кисть размытия получили растушёванные края без заметной цепочки круглых отпечатков.
- Исправлено: разрушающие растровые инструменты остаются на выбранном видимом растровом слое и больше не переключаются молча на другой слой под курсором; выбор источника штампа через `Alt+клик` по-прежнему находит растровый слой под точкой.
- Изменено: магнитное лассо прослеживает контрастную границу промежуточными точками между кликами, градиент показывает цветной предпросмотр, а кадрирование — сетку третей.
- Исправлено: подсказка инструмента «Линия» и README теперь описывают фактическое рисование в текущий растровый слой.
- Проверка: `npm run check` пересобрал `src/app.bundle.js`; 119 regression-тестов прошли.
- Проверка: отдельный Chrome через Playwright при прямом `file://` активировал все 22 инструмента и выполнил операции градиента, штампа, лечебной кисти, пальца, осветлителя, затемнителя, размытия, ластика, кисти, пера, магнитного лассо, волшебной палочки, заливки, линии, фигуры, перемещения, выделения, пипетки, текста, руки, масштаба и кадрирования без ошибок страницы или консоли.

### 2026-09-21T20:33:34+03:00 — Расширены инструменты ретуши и панель инструментов

- Добавлено: рабочие инструменты «Штамп», «Лечебная кисть», «Палец», «Осветлитель», «Затемнитель», «Градиент», «Перо», «Магнитное лассо» и «Волшебная палочка» с горячими клавишами, параметрами и SVG-иконками.
- Изменено: панель инструментов на широком экране показывает две колонки и развёрнутые доступные подсказки; на узком экране сохраняется компактная одна колонка.
- Добавлено: в окно «О программе» добавлены имя разработчика, почта и безопасная ссылка на Telegram.
- Исправлено: инструмент «Линия» рисует в текущий растровый слой; если слоя ещё нет, создаётся один слой «Линии», который переиспользуется следующими штрихами.
- Добавлено: выбранный в панели слой постоянно отмечается на холсте контрастной рамкой, угловыми маркерами и подписью с именем; индикатор не попадает в экспорт.
- Изменено: векторные контуры сохраняются в `.zpe`, рендерятся и проходят нормализацию при открытии проекта.
- Проверка: выполнена команда `npm run check`; bundle пересобран, синтаксис проверен, 114 regression-тестов прошли.
- Проверка: живой Chromium smoke не завершён — тестовый браузер закрывается до создания страницы; ручная проверка интерфейса и pointer-сценариев остаётся обязательной.

## 1.19.1
- Исправлен `Ctrl+X` в режиме **«Со всех видимых слоёв»**: текстовые и фигурные слои больше не остаются нетронутыми после того, как их изображение попало в буфер обмена.
- При merged-cut пересекающиеся незаблокированные текстовые/фигурные слои автоматически растрируются в том же визуальном виде, после чего выделенная область удаляется из них вместе с растровыми слоями.
- Заблокированные слои по-прежнему не изменяются и явно учитываются в статусе операции. Копирование в системный буфер всё так же выполняется **до** изменения документа.
- Общая логика растеризации переиспользуется обычной командой «Растеризовать слой» и merged-cut; добавлен regression-тест, запрещающий снова пропускать non-raster слои при `Ctrl+X`.

## 1.19.0
- Инструмент `M` теперь поддерживает **четыре типа выделения**: прямоугольное, эллиптическое, свободное лассо и многоугольное лассо.
- Тип выбирается в верхней панели параметров; `Shift+M` циклически переключает варианты.
- `Shift` при рисовании прямоугольного/эллиптического выделения ограничивает форму до квадрата/круга.
- Многоугольное лассо строится кликами; двойной щелчок или `Enter` завершает контур, `Esc` отменяет построение и восстанавливает предыдущее выделение.
- Копирование, вырезание, очистка, кисть, ластик, размытие и заливка теперь учитывают **реальную форму** выделения, а не только его bounding box.
- Для PNG в буфере область вне эллипса/лассо остаётся прозрачной. Добавлены regression-тесты геометрии и wiring новых типов выделения.

## 1.18.0
- Инструмент «Перемещение» получил **умную привязку** к краям и центру холста, а также к краям/центрам остальных видимых слоёв.
- При срабатывании привязки поверх холста отображаются временные **Smart Guides**; порог вычисляется в экранных пикселях, поэтому ощущение привязки не меняется при масштабировании документа.
- `Ctrl` во время перетаскивания временно отключает привязку, а `Shift` ограничивает движение выбранного слоя горизонталью или вертикалью.
- В параметры «Перемещения» добавлены шесть команд выравнивания слоя относительно холста: левый/правый/верхний/нижний край и оба центра; расчёт учитывает поворот слоя.
- Настройка умной привязки сохраняется локально между запусками редактора.
- Emoji/текстовые пиктограммы основных инструментов и действий заменены единым набором **SVG-иконок**; добавлен собственный векторный знак ZeTer в `assets/`.
- Геометрия привязки и выравнивания вынесена в pure-core и покрыта regression-тестами, включая повёрнутые слои и ограничение порога привязки.

## 1.17.0
- Группы слоёв получили собственную **видимость**: глаз на заголовке группы скрывает/показывает всё её содержимое в Canvas и экспортном render pipeline, не меняя индивидуальные флаги видимости дочерних слоёв.
- Добавлена **блокировка группы**: замок защищает дочерние слои от рисования, трансформаций, фильтров, удаления, переименования, изменения порядка и перетаскивания между группами.
- Состояния группы наследуются дочерними слоями в интерфейсе: скрытая группа приглушает строки, заблокированная группа показывает у дочерних слоёв наследованный замок.
- Заблокированную группу нельзя переименовать, удалить или использовать как цель drag-and-drop до разблокировки; сворачивание и переключение видимости остаются доступными.
- Формат `.zpe` расширен обратно совместимо: старые группы без новых полей открываются как видимые и разблокированные.
- Добавлены regression-тесты на наследование видимости/блокировки, сохранение этих состояний и защиту структуры группы.

## 1.16.0
- Добавлены группы слоёв в панели «Слои»: создание отдельной кнопкой, сворачивание/разворачивание и переименование группы двойным кликом.
- Слои можно перетаскивать прямо на заголовок группы; при перетаскивании между слоями сохраняется порядок и автоматически меняется принадлежность к группе.
- Перетаскивание слоя на свободное место панели выносит его из группы и помещает наверх стека.
- Удаление группы не удаляет её содержимое: слои остаются в документе и становятся обычными верхнеуровневыми слоями.
- Переименование выбранного слоя стало заметнее: добавлена кнопка `✎` и команда «Слой → Переименовать слой» в дополнение к двойному клику и `F2`.
- Формат `.zpe` расширен совместимо: добавлены `groups` и `groupId`, старые проекты продолжают открываться без миграции вручную.

## 1.15.0
- Инструмент прямоугольного выделения получил выбор источника Ctrl+C/Ctrl+X: все видимые слои или только выбранный слой.
- Режим «все видимые слои» копирует объединённый результат; Ctrl+X очищает выделение на всех доступных видимых растровых слоях.
- После успешного Ctrl+C/Ctrl+X выделение снимается и автоматически включается «Перемещение», чтобы Ctrl+V можно было сразу позиционировать.

## 1.14.0

- Добавлено копирование активной прямоугольной области в **системный буфер обмена** через `Ctrl+C`; в буфер записывается PNG выбранного слоя с учётом его положения, масштаба, поворота, непрозрачности и эффектов.
- Добавлено вырезание через `Ctrl+X`: сначала PNG гарантированно записывается в буфер, затем пиксели внутри выделения удаляются с незаблокированного растрового слоя одной исторической операцией «Вырезать выделение».
- Команды «Копировать выделение» и «Вырезать выделение» добавлены в меню «Правка» и «Выделение»; поддержаны также нативные browser-события `copy`/`cut`.
- Clipboard write стартует с `ClipboardItem(Promise<Blob>)`, чтобы не терять user activation во время асинхронного рендера PNG.
- Добавлена проверяемая геометрия округления/обрезки выделения до пиксельных границ и regression-тесты горячих клавиш, порядка copy-before-cut и clipboard wiring.

## 1.13.1

- Кнопка **«+»** создания документа теперь располагается **сразу после последней вкладки**, а не у правого края всей полосы.
- Полоса вкладок занимает только необходимую ширину до доступного предела; при большом числе документов включается горизонтальная прокрутка без разрыва между вкладками и кнопкой добавления.
- Добавлен regression-тест на расположение кнопки новой вкладки относительно контейнера вкладок.

## 1.13.0

- Добавлена **полноценная полоса вкладок документов** в верхней части холста. Рядом с вкладками появилась кнопка **«+»** для создания неограниченного числа новых рабочих документов.
- Каждая вкладка хранит **собственный документ, историю Undo/Redo, масштаб, выделение, кадрирование и dirty-state**, поэтому можно переключаться между несколькими изображениями без потери контекста редактирования.
- Вкладки можно **переключать кликом** и **закрывать крестиком**; при закрытии вкладки с несохранёнными изменениями редактор запрашивает подтверждение.
- Индикатор несохранённых изменений теперь отображается **на каждой вкладке отдельно**, а предупреждение при закрытии браузера учитывает dirty-состояние всех открытых вкладок.
- Добавлены regression-тесты на новую структуру document-tabs и независимые session-state вкладок.

## 1.12.1

- Блок **«Цвет и эффекты»** вынесен из секции свойств в **отдельную правую панель** со своим собственным заголовком и разворачиванием.
- Теперь панель **«Цвет и эффекты»** ведёт себя так же, как **«Слои»** и **«История»**: это самостоятельная карточка правой колонки, а не вложенная часть «Свойств».
- Состояние старой вложенной секции мигрируется в новый panel-state: если раньше у пользователя был свёрнут блок «Цвет и эффекты», теперь автоматически сворачивается новая панель.
- Добавлены regression-тесты на отдельную карточку **«Цвет и эффекты»** и совместимость состояния сворачивания.

## 1.12.0

- Все ползунки цветокоррекции растрового слоя перенесены в постоянный блок **«Свойства → Цвет и эффекты»**: экспозиция, яркость, контраст, светлые области, тени, температура, оттенок, насыщенность, красочность, тон и гамма.
- Размытие также находится в общем блоке эффектов; рядом добавлен быстрый **«Сброс»** для текущего блока.
- Правые панели **«Свойства»**, **«Слои»** и **«История»** получили сворачиваемые заголовки; вложенный блок **«Цвет и эффекты»** сворачивается независимо.
- Состояние свёрнутых панелей хранится локально в браузере и восстанавливается при следующем запуске.
- Заголовки сворачивания доступны с клавиатуры и обновляют `aria-expanded`; иконка показывает текущее состояние.
- Добавлены regression-тесты размещения всех контролов цветокоррекции и сворачиваемых панелей; полный набор — 75 тестов.

## 1.11.0

- Добавлена **неразрушающая цветокоррекция** выбранного растрового слоя с живым предпросмотром и одной записью Undo/Redo при подтверждении.
- Новый диалог «Изображение → Цветокоррекция…» содержит экспозицию, яркость, контраст, светлые области, тени, температуру, оттенок, насыщенность, красочность (Vibrance), тон и гамму.
- Отмена/Escape восстанавливают исходные параметры; отдельная команда сбрасывает только цветокоррекцию, не затрагивая размытие и другие эффекты.
- Базовые слайдеры панели свойств получили числовые значения и быстрый переход в расширенную цветокоррекцию.
- Формат `.zpe` расширен совместимо со старыми проектами: новые параметры имеют безопасные defaults и проходят нормализацию диапазонов при открытии.
- Попиксельные коррекции применяются через отдельный `src/core/color.js`; нейтральные настройки не трогают пиксели, а alpha-канал сохраняется.
- Добавлен ограниченный кэш скорректированных растров; внутренний pixel-loop не создаёт временные массивы на каждый пиксель.
- Canvas CSS-filter дополнен `hue-rotate`, поэтому регулировка тона работает и в общем render/export pipeline.
- Добавлены regression-тесты цветокоррекции, signed range sanitization, backward compatibility старых проектов и UI/render wiring; полный набор — 72 теста.

## 1.10.0

**Причина и результат:** Автосохранение в IndexedDB помогает восстановить работу после сбоя, но восстановленная копия не заменяет явное сохранение Ctrl+S.

- Добавлено аварийное автосохранение проекта в **IndexedDB**: после изменений снимок сохраняется с debounce, не блокируя каждый pointer event синхронной записью в `localStorage`.
- При следующем запуске найденная аварийная копия проходит `sanitizeProject()` и предлагается к восстановлению; восстановленный документ остаётся несохранённым до явного `Ctrl+S`.
- Очистка автокопии при `Ctrl+S`, открытии другого проекта или создании нового документа сериализована после уже начатых фоновых записей, поэтому старая запись не может «вернуться» из race-condition.
- Добавлен timeout открытия IndexedDB и graceful degradation: проблемы browser storage не должны блокировать запуск самого редактора.
- Значение «Непрозр.» инструмента теперь применяется не только к кисти/ластикам/заливке/линии, но и к новым фигурам и текстовым слоям; preview фигуры показывает ту же непрозрачность.
- Добавлен отдельный визуальный стиль предупреждающих toast-сообщений.
- Добавлены regression-тесты формата recovery-record, wiring автосохранения, сериализации очистки, sanitization recovery и единой непрозрачности; suite расширена до 66 тестов.

## 1.9.0

- Добавлен отдельный инструмент **«Кисть размытия» (`R`)** для локальной ретуши растровых слоёв.
- Размер кисти задаёт область воздействия, новый параметр «Сила размытия» регулирует радиус blur, а «Непрозр.» — интенсивность смешивания эффекта.
- Размытие использует локальный scratch-buffer вокруг мазка вместо обработки всего слоя на каждом pointer move.
- Непрерывный мазок строится серией перекрывающихся blur-dab, поэтому при быстром движении курсора не остаются непромазанные разрывы.
- Кисть размытия работает только по существующему незаблокированному растровому слою и не создаёт скрытые слои автоматически.
- Размытие учитывает активное прямоугольное выделение, трансформацию растрового слоя, давление пера на размер кисти, live preview и Undo/Redo.
- Добавлены regression-тесты wiring инструмента, запрета автосоздания слоя и локального blur pipeline.

## 1.8.0

- Добавлен инструмент прямоугольного выделения (`M`) с «бегущей» рамкой, `Ctrl+A`, `Ctrl+D`, очисткой пикселей и кадрированием по выделению.
- Активное выделение теперь реально ограничивает кисть, ластик и заливку, включая повёрнутые и масштабированные растровые слои.
- Добавлена заливка (`G`) связной области с регулируемым допуском цвета и непрозрачностью; операция защищена от перекрывающихся асинхронных сохранений.
- Добавлен инструмент линии (`L`) как редактируемого фигурного слоя; `Shift` привязывает направление к шагу 45°.
- Добавлена лупа (`Z`): клик увеличивает масштаб относительно курсора, `Alt+клик` уменьшает.
- Верхнее меню получило отдельный раздел «Выделение».
- `Delete` при активном выделении на редактируемом растровом слое очищает пиксели, а без такого контекста сохраняет старое удаление слоя.
- Добавлен модуль `src/core/pixels.js` и regression-тесты flood fill, selection clipping, line hit-testing/snap и wiring новых горячих клавиш.

## 1.7.0

- Навигация холста стала ближе к профессиональным редакторам: `Space+drag` и средняя кнопка мыши панорамируют без переключения инструмента.
- Масштабирование теперь поддерживает `Alt+колесо` наряду с `Ctrl+колесо`, а также `Ctrl++`, `Ctrl+-`, `Ctrl+0` и `Ctrl+1`.
- `Tab` теперь включает полноценный режим холста: скрывает левую панель инструментов и правые панели, сохраняя текущую точку просмотра вместо принудительного `fitToView()`.
- Исправлено перехватывание одиночных горячих клавиш интерактивными элементами: Space/Delete/стрелки больше не ломают нативную клавиатурную работу кнопок и контролов.
- Исправлен «залипший Space» после Alt+Tab/потери фокуса окна: временный режим руки сбрасывается на `window.blur`.
- Панель слоёв получила roving focus и клавиатурную навигацию: `↑/↓`, `Home/End`, `Enter/F2` для переименования, `Delete` для удаления.
- Добавлен явный `:focus-visible` для строк слоёв.
- Добавлены regression-тесты для навигации холста, canvas-only режима, zoom-shortcuts и клавиатурной доступности слоёв.

## 1.6.0

- Добавлен безопасный лимит растровых Canvas-буферов: не более 48 МП; лимит применяется при создании документа, открытии проекта, импорте, растеризации, ручном изменении размеров растрового слоя и перед выделением Canvas для кисти.
- Пустые растровые слои остаются sparse (`dataUrl: null`) до первого реального штриха и больше не кодируются в полноразмерный PNG заранее.
- Кисть поддерживает давление пера через `PointerEvent.pressure`; мышь сохраняет стабильную ширину.
- Добавлены стандартные горячие клавиши `[` / `]` для изменения размера кисти, `Shift+[` / `Shift+]` — крупный шаг.
- Масштаб увеличен до 1600%; при больших увеличениях холст переключается на `image-rendering: pixelated` для пиксельной ретуши.
- Добавлен видимый контур размера кисти/ластика под курсором; исправлено соответствие контура реально выбранному растровому слою при перекрывающихся слоях.
- Пипетка больше не считывает визуальный checkerboard прозрачности как цвет и корректно сообщает о прозрачном пикселе.
- Decode-cache растров ограничен по размеру; повреждённое embedded-изображение больше не обрушает весь render pipeline.
- Добавлены команды «Центрировать слой на холсте» и «Вписать слой в холст».
- Ручка вращения прижимается внутрь интерактивной области, если обычная позиция выходит за край холста, поэтому её можно схватить даже у верхней/боковой границы.
- Исправлен обход pixel-budget через поля ширины/высоты растрового слоя.
- Убраны дублирующий toast при ошибке сохранения штриха и лишнее двойное обновление `modifiedAt` при перестановке слоя.
- Набор regression-тестов расширен до 46 сценариев.

## 1.5.0

**Причина и результат:** Пользователь получил ручку вращения непосредственно на холсте и дополнительные модификаторы трансформации.

- Добавлена ручка вращения выбранного слоя прямо на холсте; `Shift` привязывает угол к шагу 15°.
- Transform-handles получили `Alt`-масштабирование от центра; `Alt+Shift` одновременно сохраняет центр и пропорции.
- `Shift` при рисовании прямоугольника/эллипса создаёт квадрат/круг во всех направлениях перетаскивания.
- Инструмент «Текст» при клике по существующему текстовому слою открывает редактирование текста, размера и цвета вместо создания нового слоя.
- История действий стала кликабельной: можно переходить прямо к любому сохранённому состоянию.
- «Размер холста» получил 9-точечный якорь для контролируемого расширения и обрезки относительно содержимого.
- Перетаскивание слоёв в панели теперь меняет их порядок напрямую.
- Добавлены regression-тесты трансформации от центра, сохранения пропорций, rotation snapping и Shift-ограничения фигуры.


## 1.4.0

- Исправлена гонка асинхронного рендера: полный Canvas-рендер теперь сериализуется и коалесцируется через промежуточный буфер; устаревший кадр не попадает на экран.
- Добавлены реальные 8 transform-handles для изменения размера выбранного слоя, включая корректную работу на повёрнутых слоях.
- `Shift` при угловом resize сохраняет пропорции; вычисление каждого pointer move идёт от исходного transform, поэтому ручки не дрейфуют.
- Перемещение/resize слоя мышью может выходить за границы холста; pointer capture удерживает непрерывный drag.
- Добавлена перестановка слоёв drag-and-drop в панели «Слои».
- Ctrl+колесо масштабирует холст относительно позиции курсора.
- Добавлена команда «Размер изображения», масштабируемая вместе со слоями, и усилена валидация «Размер холста».
- Добавлена команда «Растеризовать слой» для текста и фигур, после чего по ним можно работать кистью/ластиком.
- PNG-кодирование завершённого штриха переведено с синхронного `toDataURL()` на асинхронный `toBlob()` + FileReader, что уменьшает блокировку UI на больших слоях.
- Добавлена защита от гонки быстрого `pointerdown → pointerup` во время асинхронной подготовки кисти и запрет старта следующего штриха, пока предыдущий ещё сохраняется.
- Исправлено восстановление состояния при `pointercancel` для resize/move/crop и добавлена отмена активной трансформации через Esc.
- При замене документа очищается image decode cache и сбрасывается временное состояние кисти, чтобы старый проект не мог протечь в новый.
- Растровое масштабирование использует high-quality image smoothing.
- Усилен sanitizer `.zpe`: ограничиваются числовые параметры, фильтры, duplicate layer ID и неподдерживаемые blend mode.
- Добавлены regression-тесты render pipeline, async brush persistence, pointer-race, rotated hit-testing/resize, reordering и sanitizer.

## 1.3.1

- Исправлен ластик: он больше не создаёт новый слой "Рисование" вместо стирания.
- Ластик теперь работает только по существующему растровому слою: выбранному слою с изображением/рисунком или верхнему растровому слою под курсором.
- Если под курсором нет подходящего растрового слоя, показывается понятное сообщение вместо скрытого создания нового слоя.
- Кисть и ластик теперь корректно рисуют/стирают в координатах самого слоя, поэтому работают не только по полноразмерному слою на весь документ, но и по обычным импортированным растровым изображениям.
- Добавлены regression-тесты, запрещающие автосоздание слоя ластиком и закрепляющие преобразование координат документа в пиксели слоя.

## 1.3.0

- Исправлена главная причина зависаний кисти: удалено `canvas.toDataURL('image/png')` из каждого `pointermove`. PNG-кодирование выполняется только при завершении штриха.
- Live-preview кисти теперь рендерит активный растровый слой прямо из Canvas через `rasterOverrides`, без Base64 encode/decode цикла.
- Перерисовка live-preview ограничена `requestAnimationFrame`, поэтому очередь pointer-событий не запускает бесконтрольное количество полных рендеров.
- Исправлена алгоритмическая проблема длинных штрихов: каждый новый сегмент получает отдельный `beginPath()`, вместо повторного `stroke()` всей растущей траектории.
- Добавлена обработка `getCoalescedEvents()` для более плавного ввода мышью/пером при высокой частоте событий.
- Первый штрих по уже открытой растровой картинке повторно использует декодированное изображение из render-cache вместо лишнего decode.
- Во время live-preview больше не переинициализируется overlay-canvas на каждом кадре.
- Checkerboard прозрачности переведён с тысяч `fillRect` на повторяющийся Canvas pattern.
- Добавлена обработка `pointercancel`, чтобы незавершённый штрих не оставлял инструмент в сломанном состоянии.
- История Undo/Redo получила бюджет памяти 128 MiB: старые тяжёлые raster snapshots автоматически удаляются, вместо бесконтрольного роста RAM.
- Добавлены regression-тесты, которые запрещают возвращать PNG-кодирование и полную перерисовку прямо в `paintTo`.
- Browser smoke: длинный штрих на документе 1919×922, кисть → ластик → Undo → Redo, без JavaScript errors.

## 1.2.0

- Исправлена корневая причина неработающего интерфейса при запуске двойным кликом по `index.html`: runtime больше не зависит от ES-модулей и HTTP-сервера.
- Добавлена браузерная сборка `src/app.bundle.js`, которая работает через обычный `file://` запуск.
- `start.bat` теперь просто открывает `index.html`; Python для запуска редактора больше не требуется.
- Усилен drag-and-drop из Windows Explorer: обработчики перенесены на capture-уровень `window`, чтобы браузер не перехватывал файл как навигацию.
- Определение drag-файлов теперь проверяет `DataTransfer.files`, `items` и `types`, а не только строку `Files`.
- Вставка через `Ctrl+V` продолжает использовать нативный `paste` и показывает диагностику, если браузер передал буфер без изображения.
- Добавлен boot-marker и понятное сообщение при критической ошибке запуска.
- Стартовый документ теперь чистый: без демонстрационных слоёв; первое импортированное изображение задаёт размеры документа.
- `Ctrl+V` получил двойной путь: нативный `paste` + Clipboard API fallback без двойной вставки.
- Добавлены regression-тесты, запрещающие возврат `type=module` в прямой Windows-запуск.

## 1.1.0

**Причина и результат:** Расширено верхнее меню и управление с клавиатуры — это основа дальнейшего развития интерфейса редактора.

- Исправлено и расширено верхнее меню: Файл, Правка, Слой, Изображение, Вид, Помощь.
- Добавлено открытие меню и навигация по нему с клавиатуры.
- Добавлен глобальный drag-and-drop изображений с рабочего стола.
- Добавлено открытие `.zpe`, `.pixforge` и JSON-проекта перетаскиванием.
- Добавлена вставка изображений и скриншотов через `Ctrl+V`.
- Добавлена команда вставки изображения из Clipboard API с безопасным fallback на `Ctrl+V`.
- Горячие клавиши переведены на `KeyboardEvent.code`, чтобы Ctrl-команды работали при русской раскладке.
- Добавлен Ctrl+Shift+S для экспорта и Ctrl+Shift+N для нового растрового слоя.
- Добавлен сдвиг выбранного слоя стрелками, Shift+стрелки — шаг 10 px.
- Добавлен выбор соседнего слоя через Alt+↑ / Alt+↓.
- Добавлен Ctrl+колесо для масштабирования холста.
- Добавлено скрытие правой панели через Tab и fullscreen через F11.
- Добавлены уведомления об импорте/ошибках и полноэкранная подсказка при перетаскивании файлов.
- Изменение фильтров и непрозрачности теперь имеет live preview и корректно попадает в Undo/Redo.
- Добавлено предупреждение перед заменой документа с несохранёнными изменениями.
- Добавлены справка по горячим клавишам и окно «О программе».
- Логотип в шапке изменён с PF на ZP.
