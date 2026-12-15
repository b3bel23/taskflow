# v2-semana-calendario Validation

## Validation: v2-semana-calendario - PASS ✅

Ciclo 2 (re-verificação após as correções do ciclo 1). **50 de 50 requisitos PASS, 0 FAIL, 0 GAP**. O G1 foi fechado: o M10, refeito na forma mais estreita, agora é morto, assim como os 3 mutantes novos (4/4). Os gates estão verdes: unit 29/545, build e E2E 114/114. O G3 ficou como desvio de design da AD-013, **não bloqueante**, porque nenhum critério EARS é violado.

**Date**: 2026-12-15
**Spec**: `.specs/features/v2-semana-calendario/spec.md` (50 requisitos, A1–A14)
**Diff range**:
- Feature inteira: `572d783..HEAD` (HEAD = `338d796`, 29 commits).
- Delta deste ciclo: `3ad9ffc..338d796`, com `c9fd696` (G1) e `338d796` (G2). São 2 arquivos, só de teste: `src/state/useTaskActions.test.ts` +19 e `src/App.test.tsx` +24. **Nenhum código de produção mudou** desde o ciclo 1.

**Verifier**: sub-agente independente do ciclo 2 (autor ≠ verificador). Não aceitei nenhum relato do implementador nem do ciclo 1 sem conferir: reli os testes novos contra a spec, rodei o sensor e as três suítes nesta sessão e reconferi as citações que mudaram de linha.

---

## Histórico

| Ciclo | Data | HEAD | Veredito | Resumo |
| ----- | ---- | ---- | -------- | ------ |
| 1 | 2026-12-15 | `d5a93a9` (relatório em `3ad9ffc`) | FAIL ❌ | 49 PASS, 1 GAP. **G1** (Major): ATR-05 pelo modal sem teste, e o mutante M10 (`updateTask` mantém a marca ao mudar a data) sobreviveu. **G2** (Minor): CONT-03 "movida para dentro" sem caso próprio. **G3** (Minor): AD-013 parcial (`TaskModal.tsx:82`, `TaskCard.tsx:60`). Sensor: 22/23 killed |
| 2 | 2026-12-15 | `338d796` | **PASS ✅** | O G1 foi fechado por `c9fd696` e o G2 por `338d796`. O G3 não foi corrigido e foi reclassificado como não bloqueante (ver a seção G3). Sensor do ciclo: 4/4 killed |

---

## Gate Check (rodado pelo Verifier no ciclo 2, árvore real em `338d796`)

| Gate | Comando | Resultado |
| ---- | ------- | --------- |
| Unit | `npx vitest run --maxWorkers=1` | **29 arquivos / 545 testes, 545 passed, 0 failed, 0 skipped**. A contagem de arquivos bate com a referência (29), e a rodada única é válida (225 s) |
| Build | `npm run build` (`tsc -b && vite build`) | exit 0 |
| E2E | `PW_CHANNEL=chrome npm run test:e2e` | **114 passed / 114**, 0 flaky, 0 skipped (4,3 min) |

- Contagem de testes:
  - Baseline antes da feature: 25 arquivos / 400 testes unitários e 60 E2E.
  - Ciclo 1: 29 / 543.
  - Ciclo 2: 29 / 545, ou seja, +2 testes (um de ATR-05 e um de CONT-03) e nenhum arquivo novo. O E2E continua em 114.
- Nenhum teste foi removido nem enfraquecido no delta: `git diff --stat 3ad9ffc..HEAD` mostra só inserções.

---

## Conferência dos testes novos contra a spec

### `c9fd696` — ATR-05 pelo modal (`src/state/useTaskActions.test.ts:992-1009`)

- **O que a spec exige (ATR-05)**: quando a pessoa muda a data de uma tarefa atrasada, pelo modal ou arrastando, o app SHALL remover a data de atraso **na mesma gravação**.
- **Cenário do teste**:
  - Usa a tarefa `marked` (data `2026-12-14`, `overdueSince: '2026-12-10'`).
  - Chama `updateTask`, que é a ação que o `TaskModal` usa ao salvar, com a data `2026-12-16` e os demais campos iguais.
- **O que o teste afirma**:
  1. `ok: true`.
  2. **Uma única** chamada a `setItem` (`:1002`), que é a "mesma gravação".
  3. No estado: `date:'2026-12-16'` e `overdueSince:null`.
  4. No storage persistido: os mesmos valores (`:1008`).
- **Não espelha a implementação**: os valores esperados são literais escritos à mão, e o teste não chama `reassignDate` nem outro helper de produção para calcular o resultado esperado.
- **Por que o cenário é discriminante**: o teste muda **só** a data, sem concluir a tarefa. Assim, a limpeza da marca não pode vir do ramo de ATR-04 (`withState`).
- **Prova empírica**: M10n, N1 e N2 abaixo.
- **Limite**: o teste exercita o hook, e não o `<select>` do modal. A ligação entre o modal e `updateTask` com a data escolhida já é coberta: o N1 (gravar o array sem a data nova) é morto também por `src/components/TaskModal/TaskModal.test.tsx` ("muda o Dia e confirma…"). Por isso não considero gap. O E2E de modal sugerido no ciclo 1 continua só como recomendação (G4, Minor).

### `338d796` — CONT-03 "movida para dentro" (`src/App.test.tsx:249-271`)

- **O que a spec exige (CONT-03)**: quando uma tarefa da semana visível é movida para dentro ou para fora da semana, o contador SHALL refletir a mudança na mesma renderização.
- **Cenário do teste**:
  - Tem Y em 17/09 e X em 21/09, com hoje = 17/09 e a semana atual de 14 a 20 set.
  - A pessoa vai para a semana seguinte e, nela, muda X para 19/09 pelo modal.
- **O que o teste afirma**:
  1. Na própria renderização após Salvar, a semana visível cai para `'Semana 0/0'` (`:265`), que é a "movida para fora".
  2. Ao voltar para a semana atual, ela mostra `'Semana 0/2'` (`:269`) e X aparece na coluna 19/09 (`:270`), que é a "movida para dentro".
- **Nome acessível**: o texto e o `aria-label` são literais e conferem o CONT-02 junto.
- **Nota de precisão**: a "entrada" é verificada depois de navegar, e não na mesma renderização em que a semana de destino está visível.
  - Nesta feature não há caminho de UI para mover uma tarefa **para dentro da semana que está na tela**. O modal só abre tarefas da semana visível, e o arraste entre semanas é da F5.
  - Os únicos caminhos assim são o rollover e a sincronização entre abas. O caso de outra aba está coberto com o contador em `src/App.test.tsx:201`, que afirma `'0 de 1 tarefas concluídas nesta semana'`.
  - O contador é calculado em cada renderização (`src/App.tsx:14`, sem memo nem cache), e o N3 prova que um contador com cache é pego pelo teste novo.
  - Conclusão: o teste cobre a forma alcançável do critério. Não considero gap.

---

## Spec-Anchored Acceptance Criteria

Legenda: **U** = unitário, **E** = E2E. "Código" = onde o critério EARS é implementado. As linhas abaixo foram herdadas do ciclo 1 e reconferidas onde o delta mexeu. Como o delta só inclui testes, as citações de código de produção continuam válidas. As citações de `useTaskActions.test.ts` depois da linha 989 andaram +19 e já estão corrigidas (ATR-01 `:1049`, ATR-06 `:1016`/`:1027`/`:1038`, ATR-09 `:1071`).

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
| ATR-01 | rollover grava a data de origem na mesma gravação em lote | U `src/state/applyRollover.test.ts:181` (`overdueSince:'2026-12-12'`); U `src/state/useTaskActions.test.ts:1049` (`setItem` 1×, estado e storage); E `e2e/persistence.spec.ts:174` | `src/state/applyRollover.ts:44-49` | ✅ PASS |
| ATR-02 | marca existente mantida (a mais antiga) | U `applyRollover.test.ts:189` (data 13/12, marca 10/12 → 10/12) | `applyRollover.ts:48` (`task.overdueSince ?? task.date`) | ✅ PASS |
| ATR-03 | "Atrasada desde DD/MM" / "DD/MM/AAAA" se ano ≠ hoje | U `week.test.ts:400-411`; U `src/components/TaskCard/TaskCard.test.tsx:60`, `:77`, `:91`; U `src/components/DayColumn/DayColumn.test.tsx:396`; E `e2e/persistence.spec.ts:174`, `:192` (sobrevive ao reload) | `week.ts:171-178`, `src/components/TaskCard/TaskCard.tsx:69`, `:129` | ✅ PASS |
| ATR-04 | concluir remove a marca na mesma gravação | U `useTaskActions.test.ts:965` (`setItem` 1×, `overdueSince:null`), `:981` (modal); E `e2e/persistence.spec.ts:202` | `src/state/useTaskActions.ts:70-72` | ✅ PASS |
| ATR-05 | mudar a data (modal **ou** arraste) remove a marca na mesma gravação | **Modal**: U `src/state/useTaskActions.test.ts:992` (novo, `c9fd696`): `updateTask({ ...marked, date: '2026-12-16' })` com marca `'2026-12-10'` → `:1002` `setItemSpy` `toHaveBeenCalledTimes(1)`, estado `toMatchObject({ state:'pending', date:'2026-12-16', overdueSince:null })`, `:1008` storage idem. **Arraste**: E `e2e/drag.spec.ts:318` (`:327` `overdueSince:null` no storage, `:326` marca some da tela). Função pura: U `src/state/selectors.test.ts:231`, `:239`, `:248` | `src/state/useTaskActions.ts:136` (`updateTask` → `reassignDate`), `src/state/selectors.ts:69-70` | ✅ PASS (G1 fechado; M10 e N1/N2 mortos) |
| ATR-06 | título/horário/prioridade/"Em andamento" mantêm a marca | U `useTaskActions.test.ts:1016` (4 casos), `:1027`, `:1038`; E `e2e/tasks.spec.ts:344` | `useTaskActions.ts:133-135`, `:213-215` | ✅ PASS |
| ATR-07 | concluídas ficam na data, sem rollover | U `applyRollover.test.ts:197` (mesma referência); E `e2e/week.spec.ts:383`, `:439`, `:454` | `applyRollover.ts:35` | ✅ PASS |
| ATR-08 | concluída passada que volta a não concluída → hoje, marca = data em que estava | U `applyRollover.test.ts:207`; E `e2e/tasks.spec.ts:377` (`overdueSince:'2026-09-16'`) | `applyRollover.ts:35`, `:48` + `WeekView.tsx:129-131` (rollover a cada mudança de tarefas) | ✅ PASS |
| ATR-09 | falha de gravação do rollover: nada move, nada marca | U `useTaskActions.test.ts:1071` (8 ações, inclusive `applyRollover`: estado `toBe` o anterior, storage byte a byte); E `e2e/robustness.spec.ts:201` | `useTaskActions.ts:262-278` | ✅ PASS |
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
| CONT-03 | criar/excluir/mover dentro-fora/mudar estado → reflete na mesma renderização | U `src/App.test.tsx:216` (criar, concluir, mover para fora, excluir); U `src/App.test.tsx:249` (novo, `338d796`): X movida de 21/09 para 19/09 pelo modal → `:265` semana 21–27 `'Semana 0/0'` (saída), `:269` semana atual `'Semana 0/2'` e `:270` X na coluna 19/09 (entrada); E `e2e/week.spec.ts:333` | `src/App.tsx:14` (cálculo no render, sem cache) | ✅ PASS (G2 fechado, ver nota) |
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

**Status**: ✅ 50 PASS, 0 FAIL, 0 GAP. Nenhum spec-precision gap.

---

## Discrimination Sensor (ciclo 2)

- **Onde rodou**: num `git worktree` temporário de HEAD (`338d796`) em `%TEMP%\…\scratchpad\wt2`, com junction para o `node_modules` real (que não foi alterado).
- **Como cada mutante rodou**:
  1. Um script aplica o mutante num arquivo do worktree, guardando um backup.
  2. Roda `npx vitest run --maxWorkers=1` sobre os testes relevantes: `src/state/useTaskActions.test.ts`, `src/App.test.tsx`, `src/state/selectors.test.ts`, `src/components/WeekView`, `src/components/TaskModal`, `src/components/DayColumn` e `src/components/WeekCounter`.
  3. Restaura o arquivo a partir do backup e confere byte a byte que ele voltou ao original.
- **Base sem mutação**: **11 arquivos / 252 testes verdes**.
- **Profundidade**: alvo no delta do ciclo, que é ATR-05 pelo modal e CONT-03. Os 22 mutantes mortos no ciclo 1 não foram repetidos, porque o código de produção não mudou desde então.

| # | Arquivo:linha | Falha injetada | Testes que falharam | Resultado |
| - | ------------- | -------------- | ------------------- | --------- |
| M10n (M10 estreito) | `src/state/useTaskActions.ts:136` | Depois de `reassignDate`, a tarefa editada volta a ter o `overdueSince` original **só se não estiver concluída**. Mudar a data mantém a marca, concluir continua limpando (via `withState`), e o arraste (`moveTaskToDate`, `:242`) fica intacto | 1/252: `useTaskActions.test.ts:992` (ATR-05 modal). ATR-04 `:981` (`updateTask` com Concluída) e ATR-06 `:1016` **continuam verdes**, o que confirma que o mutante é estreito | ✅ **Killed** |
| N1 | `src/state/useTaskActions.ts:138` | `updateTask` grava `withEdits` (data e marca antigas) e despacha `reassigned`, deixando storage e tela divergentes | 3/252: `useTaskActions.test.ts:992`; `TaskModal.test.tsx` "muda o Dia e confirma…" e "muda Título/Dia/Prioridade sem tocar Estado" | ✅ Killed |
| N2 | `src/state/useTaskActions.ts:138` | Duas gravações: `saveTasks(withEdits)` e depois `saveTasks(reassigned)`. O storage final fica correto, mas não é "na mesma gravação" | 1/252: `useTaskActions.test.ts:992` (`:1002` `toHaveBeenCalledTimes(1)`). Só o teste novo pega | ✅ Killed |
| N3 | `src/App.tsx:14` | O contador fica num `useRef` com cache por semana (`days[0]`) e só é recalculado ao navegar, o que quebra a "mesma renderização" | 3/252: `App.test.tsx:249` (CONT-03 entrada, novo), `:216` (CONT-03) e `:201` (NAV-10) | ✅ Killed |

- **Resultado**: 4/4 killed, o que dá **PASS ✅**. Somado ao ciclo 1, o placar fica em 26/27 mutantes únicos mortos. O único sobrevivente histórico, o M10, agora é morto.
- **Isolamento**:
  - Antes do sensor, o baseline do `git status --porcelain` da árvore real estava vazio.
  - A limpeza foi `rmdir` do junction, depois `git worktree remove --force` e `git worktree prune`.
  - Depois dela, o `git worktree list` mostra só a árvore real, o `git status --porcelain` está **vazio** e o `node_modules` real continua intacto (`.bin/vitest` presente).
  - Só então escrevi este arquivo.
- **Nota**: o M10n mata exatamente um teste, o novo. Antes do `c9fd696`, a suíte não tinha nenhum outro teste que discriminasse ATR-05 pelo modal, o que confirma o diagnóstico do ciclo 1.

---

## Invariantes

| Invariante | Verificação | Resultado |
| ---------- | ----------- | --------- |
| AD-008: só `src/storage/` acessa `localStorage` | Não houve mudança de produção no delta. O `src/architecture.test.ts` está verde na suíte do ciclo 2 | ✅ |
| Só o `ThemeContext` escreve `dataset.theme` | Igual ao ciclo 1 (`src/state/ThemeContext.tsx:27`, `:35`) e `architecture.test.ts` verde | ✅ |
| AD-004: grava antes do dispatch, numa única gravação | `src/state/useTaskActions.ts:136-143`. Agora a gravação única em `updateTask` com mudança de data é provada por `useTaskActions.test.ts:1002` (N2 morto), além de `:1071` (8 ações com falha) | ✅ |
| AD-007: `closeOrderGap` é a única renumeração | Não houve mudança de produção. `src/state/selectors.ts:74` | ✅ |
| AD-009: datas só via `toISODate`/`parseISODateLocal` | Não houve mudança de produção | ✅ |
| AD-013: `useCalendarWeek` é o dono do relógio | `src/state/useCalendarWeek.ts:37`, `:43` é o único timer de data. Ainda há duas leituras próprias: `src/components/TaskModal/TaskModal.tsx:82` e o valor padrão de `src/components/TaskCard/TaskCard.tsx:60`. Ver G3 | ⚠️ parcial (G3, não bloqueante) |

---

## Reavaliação do G3 (AD-013 parcial)

**Pergunta**: alguma das duas leituras do relógio fora de `useCalendarWeek` quebra um critério EARS da spec?

1. **`src/components/TaskCard/TaskCard.tsx:60`**: valor padrão `today = getTodayISO()`.
   - Em produção, o único lugar que renderiza o card é `src/components/DayColumn/DayColumn.tsx:61-63`, que sempre passa `today={today}`.
   - O `DayColumn` recebe `today` de `src/components/WeekView/WeekView.tsx:162`, e o `WeekView` o recebe de `useCalendarWeek` (`src/App.tsx:31`).
   - Portanto o valor padrão nunca é usado no app. Ele só serve a testes que montam o `TaskCard` isolado.
   - Critério afetado: **nenhum**. O ATR-03 depende do ano de "hoje", mas esse ano vem sempre do hook.
2. **`src/components/TaskModal/TaskModal.tsx:82`**: `todayISO = getTodayISO()`, usado como base de `optionsForDate` (PAS-05 / A12).
   - O modal lê a data local **real** a cada renderização. A divergência só aparece na janela de até 60 s depois da meia-noite: nela as colunas ainda mostram o dia anterior como hoje, o que o SEM-08 permite.
   - Nessa janela, o seletor já parte do novo dia. Isso continua cumprindo o PAS-05 ao pé da letra ("hoje e os 6 dias seguintes", e o hoje é a data local) e nunca oferece um dia passado (A11).
   - Nenhum critério exige que o modal e as colunas concordem dentro dos 60 s.
   - O EDGE-05 (modal aberto antes da virada) está coberto e verde em `e2e/robustness.spec.ts:248`.
   - Critério afetado: **nenhum**.

**Classificação**: **Minor, desvio de design da AD-013, não bloqueante**. Não viola nenhum critério de aceite, e o efeito observável fica dentro da tolerância de 60 s da própria spec.

Pelo `CLAUDE.md` ("Fechar itens…"), o item **não** foi fechado como obsoleto, porque o padrão de risco continua: um componente que lê o relógio por conta própria pode divergir do dono do relógio. Ele fica aberto como dívida (ver Gaps).

---

## Code Quality

| Princípio | Status |
| --------- | ------ |
| Delta mínimo (só testes, sem tocar produção) | ✅ |
| Commits atômicos e rastreáveis (`CLAUDE.md`) | ✅ Os dois commits estão em Conventional Commits com `(v2-semana-calendario ATR-05 fix)` / `(… CONT-03 fix)`. São fix tasks de verificação, sem task própria no `tasks.md`, e citam o requisito |
| As asserções miram o valor da spec (literais, sem espelhar a implementação) | ✅ (conferido nos dois testes novos) |
| Cobertura por camada | ✅ ATR-05 com hook (modal) + E2E (arraste); CONT-03 com App + E2E |
| Todo teste mapeado a AC | ✅ |
| Guidelines: `CLAUDE.md` (gate `--maxWorkers=1` com contagem de arquivos) | ✅ 29 arquivos conferidos |

---

## Gaps restantes (ranqueados, nenhum bloqueante)

1. **G3 (Minor, design / AD-013)**: `src/components/TaskModal/TaskModal.tsx:82` e `src/components/TaskCard/TaskCard.tsx:60` leem a data fora do `useCalendarWeek`. Não há critério EARS violado (ver a seção G3).
   - Sugestão de dívida para a F3/F4, que vão mexer no modal e no card: passar `today` por prop (`WeekView` → `DayColumn` → `TaskModal`) e tornar a prop do `TaskCard` obrigatória.
   - Fechar o item só quando não houver mais `getTodayISO()` fora de `useCalendarWeek`, com um teste de arquitetura que trave isso.
2. **G4 (Minor, recomendação herdada do G1)**: não há E2E nem teste de componente que mude o "Dia" de uma tarefa **atrasada** pelo `<select>` do modal e confira que a marca some.
   - A regra está provada no hook (`useTaskActions.test.ts:992`), e a ligação entre o modal e a data já é coberta (o N1 morre em `TaskModal.test.tsx`).
   - Seria uma redundância útil em `e2e/tasks.spec.ts` (bloco "tarefa atrasada", `:343`).

O G1 e o G2 do ciclo 1 estão **fechados**: as evidências são `c9fd696` + M10n killed, e `338d796` + N3 killed.

---

## Requirement Traceability Update (proposto; o `spec.md` não foi editado pelo Verifier)

| Requisito | Anterior (ciclo 1) | Novo (ciclo 2) |
| --------- | ------------------ | -------------- |
| SEM-01..SEM-11, NAV-01..NAV-10, ATR-01..ATR-04, ATR-06..ATR-09, DADOS-01..DADOS-06, CONT-01..CONT-04, PAS-01..PAS-05, EDGE-01..EDGE-05 (49) | ✅ Verified | ✅ Verified |
| ATR-05 | ❌ Needs Fix (G1) | ✅ Verified (`src/state/useTaskActions.test.ts:992`, `e2e/drag.spec.ts:318`) |

---

## Summary

**Overall**: ✅ Ready

**Spec-anchored check**: 50/50 ACs batem com o resultado da spec, 0 spec-precision gaps
**Sensor**: 4/4 mortos no ciclo 2 (M10n, N1, N2, N3); 26/27 no total dos dois ciclos, e o único sobrevivente histórico (M10) agora é morto
**Gate**: unit 29 arquivos / 545 testes; build exit 0; E2E 114/114

---

## Observações

- **E2E local com `PW_CHANNEL=chrome`**: a suíte E2E rodou no Google Chrome instalado na máquina, e não no Chromium do Playwright usado no CI. O download do Chromium é bloqueado pela interceptação TLS da rede. Não tentei instalar o Chromium nem desligar a verificação de TLS. O resultado vale para o motor Blink do Chrome estável, e o CI continua sendo a prova no Chromium do Playwright.
- **Portas**: o `npm run dev` da usuária na porta 5173 (PID 5908) não foi tocado e continua escutando. O E2E usou a 4173, e o servidor de preview foi encerrado pelo Playwright no fim (a 4173 ficou livre depois). Nenhum processo ficou rodando.
- **Nome acessível da marca**: a observação do ciclo 1 sobre o A9 continua valendo (", atrasada desde 12/12" em minúscula dentro do `aria-label`). Não tratei como gap.
- **SPEC_DEVIATION**: nenhum `// SPEC_DEVIATION` no diff.
- **Lições**: L-001 e L-002 (candidatas do ciclo 1) foram confirmadas *na prática* pela correção: o teste por ponto de entrada matou o M10. Mesmo assim, o `lessons.py` só promove por recorrência em **features distintas** (`promote_threshold=2`), então elas continuam `candidate`, sem edição manual. Também não registrei lição nova, porque o ciclo 2 não teve falha nova (nenhum mutante sobreviveu, nenhum gap de AC, nenhum spec-precision gap).
