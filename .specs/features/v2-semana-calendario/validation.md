# v2-semana-calendario Validation

## Validation: v2-semana-calendario - FAIL ❌

49 de 50 requisitos aprovados, 1 GAP (ATR-05 pelo modal, mutante M10 sobrevivente). Gates verdes (unit 29/543, build, E2E 114/114). Uma correção de teste fecha o gap.

**Date**: 2026-12-15
**Spec**: `.specs/features/v2-semana-calendario/spec.md` (50 requisitos, A1–A14)
**Diff range**: `572d783..HEAD` (HEAD = `d5a93a9`, 26 commits, inclui `9a0f58e` docs e `d0bd3cc` teste extra de dado ilegível)
**Verifier**: sub-agente independente (autor ≠ verificador). Nada foi aceito por relato do implementador: toda linha abaixo tem `arquivo:linha` conferido nesta sessão, e as suítes foram rodadas por mim.

---

## Gate Check (rodado pelo Verifier)

| Gate | Comando | Resultado |
| ---- | ------- | --------- |
| Unit | `npx vitest run --maxWorkers=1` | **29 arquivos / 543 testes, 543 passed, 0 failed, 0 skipped** (contagem de arquivos = referência 29; rodada única válida, 223 s) |
| Build | `npm run build` (`tsc -b && vite build`) | exit 0 |
| E2E | `PW_CHANNEL=chrome npm run test:e2e` | **114 passed / 114**, 0 flaky, 0 skipped (6,7 min) |

- Test count antes da feature (baseline do `tasks.md`): 25 arquivos / 400 testes unitários; 60 E2E.
- Depois: 29 / 543 unitários (+4 arquivos, +143 testes); 114 E2E (+54).
- Nenhum teste removido sem substituição: os testes de "janela hoje+6" foram reescritos citando a AC que mudou a regra (ex. `WeekView.test.tsx:71`, `:93`; `e2e/week.spec.ts:439`).

---

## Task Completion

| Task | Status | Commit(s) | Notas |
| ---- | ------ | --------- | ----- |
| T1 | ✅ | `100428a`, `70b65e1` | follow-up de tipagem citando T1 |
| T2 | ✅ | `42c0f63` | |
| T3 | ✅ | `4b0c5a4` | |
| T4 | ✅ | `0ee20c0`, `3ea6567`, `d0bd3cc` | 3 commits, todos citam T4 |
| T5 | ✅ | `5928a59` | |
| T6 | ✅ | `0a15370` | |
| T7 | ✅ | `8dc96f4` | |
| T8–T15 | ✅ | `6f81f63`, `8588710`, `720ed81`, `8d3e618`, `411789e`, `9d8746c`, `76eca15`, `dd274da` | |
| T16–T22 | ✅ | `edeec9d`, `1d8c506`, `b588f13`, `ffd2f05`, `186ff6b`, `273a319`, `d5a93a9` | |

Todos os 26 commits seguem Conventional Commits com `(v2-semana-calendario Tn)`, exceto `9a0f58e` (docs de homologação, fora de task). O `[x]` do `tasks.md` foi junto no commit de cada task.

---

## Spec-Anchored Acceptance Criteria

Legenda: **U** = unitário, **E** = E2E. "Código" = onde o critério EARS é implementado.

### P1: Semana seg–dom

| ID | Resultado definido pela spec | Evidência de teste (`arquivo:linha` – asserção) | Código | Resultado |
| -- | ---------------------------- | ----------------------------------------------- | ------ | --------- |
| SEM-01 | 7 dias seg→dom, nome + DD/MM | U `src/constants/week.test.ts:233` `toEqual(['2026-09-14',…,'2026-09-20'])`; U `src/components/WeekView/WeekView.test.tsx:71` `labels[0]==='Segunda-feira, 14/09'`, `labels[6]==='Domingo, 20/09'`; E `e2e/week.spec.ts:37`; E `e2e/responsive.spec.ts:30`, `:42`, `:53` (ordem em 7/4/1 colunas) | `src/constants/week.ts:141-147`, `src/components/WeekView/WeekView.tsx:156-165` | ✅ PASS |
| SEM-02 | domingo → segunda anterior, hoje na última coluna | U `week.test.ts:210` `getWeekStart('2026-09-20')==='2026-09-14'`; U `WeekView.test.tsx:93` `allColumns[6]===highlighted[0]`; E `e2e/week.spec.ts:48` | `week.ts:135-138` | ✅ PASS |
| SEM-03 | destaque de hoje (marcação v1) na semana atual | U `WeekView.test.tsx:82`; E `e2e/week.spec.ts:60` (`aria-current="date"`, count 1) | `WeekView.tsx:160`, `DayColumn.tsx:149-150` | ✅ PASS |
| SEM-04 | outra semana: nenhum destaque | U `WeekView.test.tsx:107` `querySelectorAll('[data-today="true"]')` length 0; E `e2e/week.spec.ts:67` | `WeekView.tsx:160` | ✅ PASS |
| SEM-05 | "21 – 27 set" | U `week.test.ts:366` `toBe('21 – 27 set')`; E `e2e/week.spec.ts:77` | `week.ts:155-168` | ✅ PASS |
| SEM-06 | "28 set – 4 out" | U `week.test.ts:370`; E `e2e/week.spec.ts:85` | `week.ts:164-166` | ✅ PASS |
| SEM-07 | "28 dez 2026 – 3 jan 2027" | U `week.test.ts:374`; E `e2e/week.spec.ts:95`, `e2e/robustness.spec.ts:79` | `week.ts:161-163` | ✅ PASS |
| SEM-08 | destaque anda ao novo dia em ≤ 60 s | U `src/state/useCalendarWeek.test.ts:93` (`today==='2026-09-17'` após 60 s, semana igual); U `WeekView.test.tsx:325`; E `e2e/week.spec.ts:103` | `src/state/useCalendarWeek.ts:41-56` | ✅ PASS |
| SEM-09 | vendo a atual, dom→seg mostra a nova semana em ≤ 60 s | U `src/state/visibleWeek.test.ts:7`; U `useCalendarWeek.test.ts:105` (`days[0]==='2026-09-21'`, anúncio nulo); U `WeekView.test.tsx:341`; E `e2e/week.spec.ts:117` | `src/state/visibleWeek.ts:7-16`, `useCalendarWeek.ts:49` | ✅ PASS |
| SEM-10 | vendo outra semana, a semana fica | U `visibleWeek.test.ts:11`, `:15`; U `useCalendarWeek.test.ts:120` (`days[0]==='2026-09-07'`); E `e2e/week.spec.ts:132` | `visibleWeek.ts:12-15` | ✅ PASS |
| SEM-11 | horário local, sem deslocamento em fuso negativo / DST | U `week.test.ts:307` (America/Sao_Paulo, meia-noite inexistente), `:353`, `:358`; E `e2e/week.spec.ts:150` (Los Angeles 23:30 dom); E `e2e/robustness.spec.ts:32` | `week.ts:127-131` (só `parseISODateLocal`/`toISODate`/`setDate`) | ✅ PASS |

### P1: Navegar entre semanas

| ID | Resultado definido pela spec | Evidência de teste | Código | Resultado |
| -- | ---------------------------- | ------------------ | ------ | --------- |
| NAV-01 | ‹ mostra a semana imediatamente anterior | U `useCalendarWeek.test.ts:35` (`days[0]==='2026-09-07'`); U `src/App.test.tsx:173` (`'7 – 13 set'`); E `e2e/week.spec.ts:206` | `useCalendarWeek.ts:65` | ✅ PASS |
| NAV-02 | › mostra a seguinte | U `useCalendarWeek.test.ts:35` (`'2026-09-21'`..`'2026-09-27'`); U `App.test.tsx:173`; E `e2e/week.spec.ts:206` | `useCalendarWeek.ts:66` | ✅ PASS |
| NAV-03 | "Voltar para hoje" fora da atual → semana atual | U `useCalendarWeek.test.ts:63`; U `App.test.tsx:173`; E `e2e/week.spec.ts:206` | `useCalendarWeek.ts:69-79` | ✅ PASS |
| NAV-04 | na atual: visível, `aria-disabled="true"`, sem efeito | U `src/components/WeekNavigation/WeekNavigation.test.tsx:54` (`aria-disabled==='true'`, focável, `onToday` não chamado); U `useCalendarWeek.test.ts:75`; E `e2e/week.spec.ts:226` | `src/components/WeekNavigation/WeekNavigation.tsx:28-39`, `useCalendarWeek.ts:70-72` | ✅ PASS |
| NAV-05 | nomes acessíveis exatos, Tab, Enter e Espaço | U `WeekNavigation.test.tsx:21` (`tagName==='BUTTON'`); E `e2e/week.spec.ts:248` (Tab/Enter/Space reais); E `e2e/responsive.spec.ts:103` (360 px) | `WeekNavigation.tsx:21-39` | ✅ PASS |
| NAV-06 | `aria-live="polite"` anuncia "Semana de 28 set a 4 out" | U `useCalendarWeek.test.ts:84` (`toBe('Semana de 28 set a 4 out')`); U `WeekNavigation.test.tsx:67`, `:74`; E `e2e/week.spec.ts:272` | `useCalendarWeek.ts:27-29`, `WeekNavigation.tsx:40-42` | ✅ PASS |
| NAV-07 | abrir/recarregar → semana atual | U `useCalendarWeek.test.ts:17`; E `e2e/week.spec.ts:284` (reload após 2×›) | `useCalendarWeek.ts:36-39` | ✅ PASS |
| NAV-08 | "+ Adicionar" em dia ≥ hoje de qualquer semana cria com a data do dia | U `WeekView.test.tsx:133` (`saved[0].date==='2026-09-24'`); E `e2e/tasks.spec.ts:256` | `DayColumn.tsx:169-179` | ✅ PASS |
| NAV-09 | sem limite | U `useCalendarWeek.test.ts:49` (100 › e 200 ‹, datas literais); U `week.test.ts:343`; E `e2e/week.spec.ts:297` (52/104 cliques) | `week.ts:149-151` | ✅ PASS |
| NAV-10 | outra aba grava → adota tarefas e mantém a semana | U `App.test.tsx:201`; E `e2e/persistence.spec.ts:291` | `App.tsx:11-32` (semana é estado do `AppShell`, sync só troca `state.tasks`) | ✅ PASS |

### P1: Atrasadas e formato v3

| ID | Resultado definido pela spec | Evidência de teste | Código | Resultado |
| -- | ---------------------------- | ------------------ | ------ | --------- |
| ATR-01 | rollover grava a data de origem na mesma gravação em lote | U `src/state/applyRollover.test.ts:181` (`overdueSince:'2026-12-12'`); U `src/state/useTaskActions.test.ts:1030` (`setItem` 1×, estado e storage); E `e2e/persistence.spec.ts:174` | `src/state/applyRollover.ts:44-49` | ✅ PASS |
| ATR-02 | marca existente mantida (a mais antiga) | U `applyRollover.test.ts:189` (data 13/12, marca 10/12 → 10/12) | `applyRollover.ts:48` (`task.overdueSince ?? task.date`) | ✅ PASS |
| ATR-03 | "Atrasada desde DD/MM" / "DD/MM/AAAA" se ano ≠ hoje | U `week.test.ts:400-411`; U `src/components/TaskCard/TaskCard.test.tsx:60`, `:77`, `:91`; U `src/components/DayColumn/DayColumn.test.tsx:396`; E `e2e/persistence.spec.ts:174`, `:192` (sobrevive ao reload) | `week.ts:171-178`, `src/components/TaskCard/TaskCard.tsx:69`, `:129` | ✅ PASS |
| ATR-04 | concluir remove a marca na mesma gravação | U `useTaskActions.test.ts:965` (`setItem` 1×, `overdueSince:null`), `:981` (modal); E `e2e/persistence.spec.ts:202` | `src/state/useTaskActions.ts:70-72` | ✅ PASS |
| ATR-05 | mudar a data (modal **ou** arraste) remove a marca na mesma gravação | U `src/state/selectors.test.ts:231`, `:239`, `:248` (`reassignDate`); E `e2e/drag.spec.ts:318` (arraste). **Caminho do modal (`updateTask` com data nova): nenhum teste afirma `overdueSince:null`** — ver sensor M10 | `src/state/selectors.ts:63-75`, `useTaskActions.ts:136` | ❌ GAP (G1) |
| ATR-06 | título/horário/prioridade/"Em andamento" mantêm a marca | U `useTaskActions.test.ts:997` (4 casos), `:1008`, `:1019`; E `e2e/tasks.spec.ts:344` | `useTaskActions.ts:133-135`, `:213-215` | ✅ PASS |
| ATR-07 | concluídas ficam na data, sem rollover | U `applyRollover.test.ts:197` (mesma referência); E `e2e/week.spec.ts:383`, `:439`, `:454` | `applyRollover.ts:35` | ✅ PASS |
| ATR-08 | concluída passada que volta a não concluída → hoje, marca = data em que estava | U `applyRollover.test.ts:207`; E `e2e/tasks.spec.ts:377` (`overdueSince:'2026-09-16'`) | `applyRollover.ts:35`, `:48` + `WeekView.tsx:129-131` (rollover a cada mudança de tarefas) | ✅ PASS |
| ATR-09 | falha de gravação do rollover: nada move, nada marca | U `useTaskActions.test.ts:1052` (8 ações, inclusive `applyRollover`: estado `toBe` o anterior, storage byte a byte); E `e2e/robustness.spec.ts:201` | `useTaskActions.ts:262-278` | ✅ PASS |
| DADOS-01 | v2 → v3, todas as tarefas e campos, sem marca, regrava v3 | U `src/storage/tasksStorage.test.ts:520` (`readSaved()` `toEqual({schemaVersion:3,…overdueSince:null})`), `:530` (relido não regrava), `:251`; E `e2e/persistence.spec.ts:110` | `src/storage/tasksStorage.ts:137-148`, `:250-259` | ✅ PASS |
| DADOS-02 | v1 → v3 sem perda, mesmas datas da migração v1 | U `tasksStorage.test.ts:541` (datas literais 21/09, 18/09, 20/09 com hoje = sex 18/09), `:168`; E `e2e/persistence.spec.ts:128` | `tasksStorage.ts:195-213`, `:238-248` | ✅ PASS |
| DADOS-03 | schema ≠ 1/2/3 ou item ilegível → vazio + aviso, sem exceção | U `tasksStorage.test.ts:579` (0, 4, ausente; `not.toThrow`), `:592`; U `App.test.tsx:112` (aviso e nada sobrescrito); E `e2e/persistence.spec.ts:159` | `tasksStorage.ts:261-273` | ✅ PASS |
| DADOS-04 | `overdueSince` inválida ou não anterior à data → ilegível | U `tasksStorage.test.ts:609` (7 casos: não ISO, inexistente, tipo, ausente, **igual**, posterior, data nula); E `e2e/robustness.spec.ts:279` (4 casos) | `tasksStorage.ts:127` | ✅ PASS |
| DADOS-05 | sem data: carrega, fica gravada, fora de semana/contador, nunca rola | U `tasksStorage.test.ts:618`; U `applyRollover.test.ts:217`, `:227`; U `selectors.test.ts:263` (sem data fora de `total`); E `e2e/persistence.spec.ts:229`, `:243` | `tasksStorage.ts:126`, `applyRollover.ts:35`, `selectors.ts:98-101` | ✅ PASS |
| DADOS-06 | outra aba grava v3 → adota com as marcas | U `tasksStorage.test.ts:632`, `:645`; E `e2e/persistence.spec.ts:259`, `:273` | `tasksStorage.ts:304-317` | ✅ PASS |

### P2: Contador

| ID | Resultado definido pela spec | Evidência de teste | Código | Resultado |
| -- | ---------------------------- | ------------------ | ------ | --------- |
| CONT-01 | "Semana X/Y", Y = com data na semana, X = concluídas | U `selectors.test.ts:263` (`{done:2,total:4}` com fora/sem data); U `src/components/WeekCounter/WeekCounter.test.tsx:7`; U `App.test.tsx:187`; E `e2e/week.spec.ts:311` | `selectors.ts:98-101`, `src/components/WeekCounter/WeekCounter.tsx:9-14` | ✅ PASS |
| CONT-02 | nome acessível "X de Y tarefas concluídas nesta semana" | U `WeekCounter.test.tsx:7`; E `e2e/week.spec.ts:311` | `WeekCounter.tsx:11` | ✅ PASS |
| CONT-03 | criar/excluir/mover dentro-fora/mudar estado → reflete na mesma renderização | U `App.test.tsx:216` (criar, concluir, mover para fora, excluir); E `e2e/week.spec.ts:333`. "Mover para dentro" não tem caso próprio (simétrico, mesma função pura) | `App.tsx:14` (cálculo no render) | ✅ PASS (ver G2) |
| CONT-04 | semana vazia → "Semana 0/0" | U `WeekCounter.test.tsx:14`; U `selectors.test.ts:277`; U `App.test.tsx:187`; E `e2e/week.spec.ts:365` | `selectors.ts:98-101` | ✅ PASS |

### P2: Dias passados

| ID | Resultado definido pela spec | Evidência de teste | Código | Resultado |
| -- | ---------------------------- | ------------------ | ------ | --------- |
| PAS-01 | dia < hoje sem "+ Adicionar tarefa" | U `DayColumn.test.tsx:319`, `:329`; U `WeekView.test.tsx:118` (seg/ter não, qua/dom sim); E `e2e/tasks.spec.ts:279` | `DayColumn.tsx:169`, `WeekView.tsx:161` | ✅ PASS |
| PAS-02 | soltar (mouse/teclado) em dia passado não muda a data; card volta | U `DayColumn.test.tsx:339` (`disabled===true` só no passado); U `src/components/WeekView/WeekView.drag.test.tsx:115` (sem `setItem`, data igual); E `e2e/drag.spec.ts:265` (mouse), `:278` (teclado) | `DayColumn.tsx:94`, `WeekView.tsx:73` | ✅ PASS |
| PAS-03 | setas pulam dias passados | U `src/components/WeekView/keyboardCoordinates.test.ts:119`, `:124`; E `e2e/drag.spec.ts:278`, `:298` | `DayColumn.tsx:94` (`disabled` → fora de `getEnabled()`) | ✅ PASS |
| PAS-04 | tarefas no passado: estado, prioridade, editar, excluir | U `DayColumn.test.tsx:359`, `:367`, `:375`, `:386`; E `e2e/tasks.spec.ts:293`, `e2e/week.spec.ts:454` | `DayColumn.tsx:158-167` (ações não dependem de `isPast`) | ✅ PASS |
| PAS-05 | data fora de hoje..hoje+6: 1ª opção, selecionada, + hoje e 6 seguintes | U `src/components/TaskModal/TaskModal.test.tsx:313` (8 valores literais, `value==='2026-09-10'`), `:346`, `:353`; E `e2e/tasks.spec.ts:322` | `src/components/TaskModal/TaskModal.tsx:33-36`, `:83-84` | ✅ PASS |

### Edge cases

| ID | Resultado definido pela spec | Evidência de teste | Código | Resultado |
| -- | ---------------------------- | ------------------ | ------ | --------- |
| EDGE-01 | 29/02 entre 28/02 e 01/03 | U `week.test.ts:269`; E `e2e/week.spec.ts:159` | `week.ts:141-147` | ✅ PASS |
| EDGE-02 | DST na semana: 7 dias distintos seg→dom | U `week.test.ts:281`, `:294`, `:307` (+ sanidade do fuso `:322`); E `e2e/week.spec.ts:170`, `:179` | `week.ts:127-131` | ✅ PASS |
| EDGE-03 | relógio volta: nova data é hoje em ≤ 60 s, sem mover tarefas para o futuro | U `visibleWeek.test.ts:23`; U `useCalendarWeek.test.ts:135`; E `e2e/week.spec.ts:188` (tarefa fica na data) | `useCalendarWeek.ts:42-52`, `applyRollover.ts:35` (só move `date < today`) | ✅ PASS |
| EDGE-04 | duas abas em semanas diferentes mantêm cada uma a sua | U `App.test.tsx:201`; E `e2e/persistence.spec.ts:291` | `App.tsx:13` | ✅ PASS |
| EDGE-05 | modal atravessando a meia-noite salva e rola com a marca = data salva | E `e2e/robustness.spec.ts:248` (`overdueSince:'2026-09-18'`, card em 19/09) | `WeekView.tsx:129-131` | ✅ PASS |

**Status**: ❌ 49 PASS, 0 FAIL, 1 GAP (ATR-05: o caminho do modal não tem teste que discrimine). Nenhum spec-precision gap.

---

## Discrimination Sensor

Feito num `git worktree` temporário de HEAD. Cada mutante foi aplicado num arquivo do worktree, os testes unitários relevantes rodaram com `npx vitest run --maxWorkers=1 <arquivos>`, e o arquivo foi restaurado em seguida. Antes, a base sem mutação passou: **15 arquivos / 419 testes**. Profundidade: P0 expandida (integridade de dados: rollover, migração, validação), **23 mutantes**.

| # | Arquivo:linha | Falha injetada | Testes rodados | Resultado |
| - | ------------- | -------------- | -------------- | --------- |
| M1 | `src/constants/week.ts:136` | `getWeekStart` errado no domingo (domingo → segunda seguinte) | week, visibleWeek, useCalendarWeek, WeekView | ✅ Killed (10 falhas) |
| M2 | `src/state/visibleWeek.ts:12` | `followVisibleWeek` sempre avança | visibleWeek, useCalendarWeek, WeekView | ✅ Killed (4) |
| M3 | `src/state/applyRollover.ts:48` | rollover sobrescreve o `overdueSince` existente (`task.date`) | applyRollover, useTaskActions, WeekView | ✅ Killed (1) |
| M4 | `src/state/selectors.ts:70` | `reassignDate` não limpa a marca | selectors, useTaskActions, App, WeekView, WeekView.drag | ✅ Killed |
| M5 | `src/storage/tasksStorage.ts:146` | migração v2 não acrescenta `overdueSince` | tasksStorage, App | ✅ Killed (9) |
| M6 | `src/storage/tasksStorage.ts:127` | validação v3 aceita `overdueSince ≥ date` (comparação removida) | tasksStorage, App | ✅ Killed (3) |
| M6b | `src/storage/tasksStorage.ts:127` | `<` vira `<=` (aceita marca igual à data) | tasksStorage, App | ✅ Killed (1) |
| M7 | `src/state/selectors.ts:99` | `countWeekProgress` conta tarefa sem data | selectors, App | ✅ Killed (2) |
| M8 | `src/components/DayColumn/DayColumn.tsx:94` | coluna passada aceita drop (`disabled: false`) | DayColumn, WeekView, WeekView.drag | ✅ Killed (1) |
| M9 | `src/components/TaskModal/TaskModal.tsx:35` | `optionsForDate` sem a data da tarefa | TaskModal, WeekView | ✅ Killed (3) |
| M10 | `src/state/useTaskActions.ts:136` | `updateTask` (modal) devolve a marca antiga depois de mudar a data | useTaskActions, App, WeekView, TaskModal | ❌ **Survived** (154/154 verdes) → G1 |
| M11 | `src/state/useTaskActions.ts:71` | concluir não limpa a marca | useTaskActions, App, DayColumn | ✅ Killed (2) |
| M12 | `src/components/WeekView/WeekView.tsx:73` | sem a guarda `change.date < today` no drop | WeekView, WeekView.drag | ✅ Killed (1) |
| M13 | `src/components/WeekView/WeekView.tsx:161` | `isPast` inclui hoje (`<=`) | WeekView, WeekView.drag, App | ✅ Killed (1) |
| M14 | `src/state/useCalendarWeek.ts:71` | `goToday` na semana atual age e anuncia | useCalendarWeek, App | ✅ Killed (1) |
| M15 | `src/state/useCalendarWeek.ts:49` | o timer não acompanha a virada de semana | useCalendarWeek, WeekView | ✅ Killed (3) |
| M16 | `src/state/applyRollover.ts:35` | rollover move tarefas concluídas | applyRollover, useTaskActions, WeekView | ✅ Killed (7) |
| M17 | `src/constants/week.ts:174` | ano na marca com a condição invertida | week, TaskCard, DayColumn | ✅ Killed (6) |
| M18 | `src/components/TaskCard/TaskCard.tsx:85` | marca fora do nome acessível do card | TaskCard | ✅ Killed (1) |
| M19 | `src/state/useCalendarWeek.ts:28` | anúncio sem trocar "–" por "a" | useCalendarWeek, WeekNavigation | ✅ Killed (2) |
| M20 | `src/components/WeekCounter/WeekCounter.tsx:12` | X e Y trocados no texto | WeekCounter, App | ✅ Killed (3) |
| M21 | `src/constants/week.ts:161` | rótulo sem ano na virada de ano | week | ✅ Killed (1) |
| M22 | `src/storage/tasksStorage.ts:257` | migração v2 não regrava em v3 | tasksStorage | ✅ Killed (2) |

**Resultado**: 22/23 killed, 1 survived (M10) → ❌ FAIL.

M10 também não seria pego pelo E2E: o único teste de ATR-05 no navegador é por arraste (`e2e/drag.spec.ts:318`), e o `CONT-03` (`e2e/week.spec.ts:333`) muda pelo modal a data de uma tarefa **sem** marca.

Isolamento: o baseline do `git status --porcelain` da árvore real estava vazio antes do sensor. Depois de `rmdir` do junction, `git worktree remove --force` e `git worktree prune`, ele mostra só este `validation.md` (escrito pelo Verifier). O `node_modules` real continua intacto.

---

## Invariantes

| Invariante | Verificação | Resultado |
| ---------- | ----------- | --------- |
| AD-008: só `src/storage/` acessa `localStorage` | `grep` em `src/` sem testes: só `src/storage/tasksStorage.ts:231`, `:284` e `src/storage/themeStorage.ts:23`, `:36`; `src/architecture.test.ts` verde na suíte | ✅ |
| Só o `ThemeContext` escreve `dataset.theme` | único escritor `src/state/ThemeContext.tsx:27`, `:35`; `architecture.test.ts` verde | ✅ |
| AD-004: grava antes do dispatch | `useTaskActions.ts:105-110`, `:138-143`, `:165-170`, `:190-195`, `:217-222`, `:244-249`, `:269-274`; provado por `useTaskActions.test.ts:1052` (8 ações) | ✅ |
| AD-007: `closeOrderGap` é a única renumeração | nenhuma renumeração nova no diff; `applyRollover.ts:51`, `selectors.ts:74`, `tasksStorage.ts:212`, `useTaskActions.ts:163` passam por `closeOrderGap`; grupo `null` coberto em `selectors.test.ts` (grupo sem data) | ✅ |
| AD-009: datas só via `toISODate`/`parseISODateLocal` | funções novas em `week.ts:127-178` e `TaskModal.tsx:34` só usam esse par; nenhum `toISOString`/`new Date(iso)` em `src/` fora de testes | ✅ |
| AD-013: `useCalendarWeek` é o dono do relógio | único timer de data em `useCalendarWeek.ts:41-56`; o timer do `WeekView` (`WeekView.tsx:137-146`) só repete o rollover com o `today` recebido. **Ressalva**: `TaskModal.tsx:82` (pré-existente da v1) e o valor padrão `today = getTodayISO()` de `TaskCard.tsx:60` ainda leem o relógio por conta própria | ⚠️ parcial (G3) |

---

## Code Quality

| Princípio | Status |
| --------- | ------ |
| Código mínimo / sem escopo extra | ✅ (UI de "Sem data", layout D e arraste entre semanas ficaram fora, como na spec) |
| Mudanças cirúrgicas | ✅ |
| Segue os padrões existentes | ✅ |
| Asserções miram o valor da spec (literais escritos à mão, não espelho da implementação) | ✅ |
| Cobertura por camada (domínio 1:1, E2E feliz + borda + falha) | ✅, exceto ATR-05 via modal (G1) |
| Todo teste mapeado a AC/edge/Done-when | ✅ |
| Guidelines: `CLAUDE.md` (commit por task, gate `--maxWorkers=1` com contagem) | ✅ |

---

## Gaps ranqueados

1. **G1 (Major, bloqueia o PASS)**: ATR-05 pelo modal não tem teste. `useTaskActions.ts:136` (`updateTask` → `reassignDate`) pode deixar de limpar a marca e a suíte inteira continua verde (M10 sobreviveu). Só `selectors.test.ts:231` (função pura) e `e2e/drag.spec.ts:318` (arraste) cobrem o critério.
   - **Fix task**: em `src/state/useTaskActions.test.ts`, no bloco "marca de atraso nas ações", acrescente `ATR-05: updateTask mudando a data remove a marca no estado e no storage, numa única gravação`. Use `updateTask({ ...marked, date: '2026-12-16' })` e espere três coisas: `setItem` chamado 1 vez, `{ date: '2026-12-16', overdueSince: null }` no estado e o mesmo em `savedById`.
   - Recomendado: um E2E em `e2e/tasks.spec.ts` (bloco "tarefa atrasada") que muda o "Dia" de uma tarefa atrasada no modal e confere que a marca some da tela e que o storage fica com `overdueSince: null`.
   - **Feito quando**: M10 for morto ao ser reaplicado.
2. **G2 (Minor)**: CONT-03 "movida **para dentro** da semana" não tem caso próprio. `App.test.tsx:216` e `e2e/week.spec.ts:333` só movem para fora. A lógica é a mesma função pura (`selectors.ts:98-101`), então é um risco baixo. Sugestão: acrescentar um passo que mova uma tarefa de 21/09 para dentro da semana visível e confira `Semana X/Y+1`.
3. **G3 (Minor, invariante AD-013)**: dois pontos ainda leem a data por conta própria, fora de `useCalendarWeek`:
   - `TaskModal.tsx:82` (`getTodayISO()`, herdado da v1 e agora base de `optionsForDate`);
   - `TaskCard.tsx:60` (padrão `today = getTodayISO()`).

   Por até 60 s depois da meia-noite, o seletor de Dia pode já partir do novo dia enquanto as colunas ainda mostram o antigo. Sugestão: passar `today` por prop (`WeekView` → `DayColumn` → `TaskModal`/`TaskCard`) e tornar a prop obrigatória.


---

## Requirement Traceability Update (proposto; o `spec.md` não foi editado pelo Verifier)

| Requisito | Anterior | Novo |
| --------- | -------- | ---- |
| SEM-01..SEM-11, NAV-01..NAV-10, ATR-01..ATR-04, ATR-06..ATR-09, DADOS-01..DADOS-06, CONT-01..CONT-04, PAS-01..PAS-05, EDGE-01..EDGE-05 (49) | Implementing | ✅ Verified |
| ATR-05 | Implementing | ❌ Needs Fix (G1) |

---

## Observações

- **E2E local com `PW_CHANNEL=chrome`**: a suíte E2E rodou no Google Chrome instalado na máquina, não no Chromium do Playwright usado no CI (o download do Chromium é bloqueado pela interceptação TLS da rede; não foi tentado instalar nem desligar a verificação de TLS). O resultado vale para o motor Blink do Chrome estável; o CI continua sendo a prova no Chromium do Playwright.
- O `npm run dev` da usuária na porta 5173 não foi tocado; o E2E usou a 4173 e o servidor de preview foi encerrado pelo Playwright ao fim (porta 4173 livre depois).
- A9 diz "nome acessível igual ao texto visível": o card expõe a marca dentro do `aria-label` do botão como ", atrasada desde 12/12" (minúscula), conferido em `TaskCard.test.tsx:60` e `e2e/persistence.spec.ts:174`. O conteúdo é o mesmo; só a caixa da primeira letra muda. Não tratado como gap.
- Nenhum `// SPEC_DEVIATION` no diff.
- Sensor rodado num `git worktree` temporário em `%TEMP%\…\scratchpad\wt` com junction para o `node_modules`; o worktree foi removido e o `git status --porcelain` da árvore real ficou igual ao baseline (vazio), fora este `validation.md` e os arquivos de lições.
