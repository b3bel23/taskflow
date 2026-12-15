# v2-semana-calendario Tasks

## Execution Protocol (MANDATORY -- do not skip)

Implement these tasks with the `tlc-spec-driven` skill: **activate it by name and follow its Execute flow and Critical Rules.** Do not search for skill files by filesystem path. The skill is the source of truth for the full flow (per-task cycle, sub-agent delegation, adequacy review, Verifier, discrimination sensor).

**If the skill cannot be activated, STOP and tell the user - do not proceed without it.**

---

**Spec**: `.specs/features/v2-semana-calendario/spec.md` (aprovada)
**Design**: `.specs/features/v2-semana-calendario/design.md`
**Status**: Draft (aguardando aprovação da Isabel)

**Testes ficam junto do fonte** (`X.test.ts(x)` ao lado de `X`) e entram na mesma task. O `Where` lista só o fonte.

**Commit por task** (CLAUDE.md): `<tipo>(taskflow): <descrição curta> (v2-semana-calendario Tn)`, validado por `check_commit.py`. A marca `[x]` da task no `tasks.md` e o status no `spec.md` (Requirement Traceability) vão **no mesmo commit**.

---

## Test Coverage Matrix

> Generated from codebase, project guidelines, and spec - confirm before Execute. Guidelines found: `CLAUDE.md` (gate `npx vitest run --maxWorkers=1` com conferência de contagem), `vite.config.ts` (Vitest + jsdom, `src/**/*.test.{ts,tsx}`), `playwright.config.ts` (Chromium, fuso `America/Sao_Paulo`, relógio fixo via `page.clock`), `.github/workflows/deploy.yml` (unit → build → e2e). Sem limite de cobertura configurado → strong defaults aplicados. Amostras: `selectors.test.ts`, `applyRollover.test.ts`, `tasksStorage.test.ts`, `useTaskActions.test.ts`, `WeekView.test.tsx`, `DayColumn.test.tsx`, `e2e/week.spec.ts`, `e2e/persistence.spec.ts`.

| Code Layer | Required Test Type | Coverage Expectation | Location Pattern | Run Command |
| ---------- | ------------------ | -------------------- | ---------------- | ----------- |
| Domínio puro (`constants/week.ts`, `selectors.ts`, `applyRollover.ts`, `visibleWeek.ts`) | unit | Todos os ramos; 1:1 com as ACs; todo edge case listado (bissexto, virada de mês/ano, domingo, horário de verão) | `src/**/<arquivo>.test.ts` ao lado do fonte | `npx vitest run --maxWorkers=1` |
| Storage adapter (`tasksStorage.ts`) | unit | Toda versão lida (ausente, v1, v2, v3, desconhecida) + cada regra de validação v3 + regravação + sincronização entre abas | `src/storage/tasksStorage.test.ts` | `npx vitest run --maxWorkers=1` |
| Hooks de estado (`useTaskActions`, `useCalendarWeek`) | unit (`renderHook`, relógio falso) | 1:1 com as ACs; caminho de falha de gravação em toda ação que grava | `src/state/<hook>.test.ts` | `npx vitest run --maxWorkers=1` |
| Componentes (`WeekNavigation`, `WeekCounter`, `Header`, `TaskCard`, `DayColumn`, `TaskModal`, `WeekView`, `App`) | unit (Testing Library) | Todo estado visível das ACs + nomes acessíveis + teclado onde a AC pede | `src/components/**/<Comp>.test.tsx`, `src/App.test.tsx` | `npx vitest run --maxWorkers=1` |
| Regras de arquitetura | unit (existente) | Continua verde sem afrouxar (AD-008) | `src/architecture.test.ts` | `npx vitest run --maxWorkers=1` |
| Fluxos no navegador | e2e (Playwright) | Toda AC com comportamento de navegador: caminho feliz + edge cases + falha de gravação; regressão dos 60 testes da v1, ajustados só onde a regra mudou, citando a AC | `e2e/<área>.spec.ts` | `npx playwright test e2e/<arquivo>.spec.ts` |
| Tipos (`src/types/`) e infra de E2E (`e2e/helpers.ts`) | none | — (build gate only: `tsc -b` cobre `src/` e `e2e/`) | — | `npm run build` |

## Gate Check Commands

> Generated from codebase - confirm before Execute. **Não há linter/formatter no projeto** (backlog B9): o `tsc -b` estrito do `npm run build` é a checagem estática.

| Gate Level | When to Use | Command |
| ---------- | ----------- | ----------- |
| Quick | Tasks só com testes unitários | `npx vitest run --maxWorkers=1`. Conferir que nº de arquivos e de testes ≥ o da task anterior + os novos (baseline: 25 arquivos / 400 testes) |
| Full | Tasks com E2E | Quick + `npm run build` + `npx playwright test e2e/<arquivo>.spec.ts` (local: `PW_CHANNEL=chrome` opcional) |
| Build | Tasks de tipos/infra e fim de fase | `npm run build && npx vitest run --maxWorkers=1`. **Fim da fase 4:** + `npm run test:e2e` (suíte E2E inteira verde) |

> **E2E vermelho esperado entre a T15 e a fase 4:** a T15 troca as colunas de "hoje + 6" para seg–dom, e os E2E da v1 assumem a janela antiga. A fase 4 existe para ajustá-los. Nenhum push antes da T22 (o CI só roda na `main`).

---

## Execution Plan

As fases rodam em ordem; dentro da fase, as tasks rodam na ordem numérica. As setas mostram só as dependências **dentro** da fase (as dependências de fases anteriores estão no `Depends on` de cada task).

### Phase 1: Domínio de semana (puro)

```
T1 → T2
```

### Phase 2: Modelo de dados v3 e regras de atraso

```
T3 → T4
T3 → T5
T3 → T6 → T7
```

### Phase 3: Estado de tela e UI

```
T8 → T11
T9 → T11
T10 → T11
T12 → T13
T11 → T15
T13 → T15
T14
```

### Phase 4: E2E

```
T16 → T17
T16 → T18
T16 → T19
T16 → T20
T16 → T21
T16 → T22
```

---

## Task Breakdown

### Phase 1: Domínio de semana (puro)

#### T1: Funções de semana de calendário e formatação

**What**: Adicionar `getWeekStart`, `getCalendarWeek`, `addWeeks`, `formatWeekRange` e `formatOverdueSince` a `constants/week.ts`, sem mudar as funções existentes.
**Where**: `src/constants/week.ts`
**Depends on**: None
**Reuses**: `parseISODateLocal`, `toISODate`, `pad2`, `getWeekdayIndex`
**Requirement**: SEM-01, SEM-02, SEM-05, SEM-06, SEM-07, SEM-11, EDGE-01, EDGE-02 (e o formatador de ATR-03)

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `getWeekStart` devolve a segunda para cada dia da semana, inclusive domingo → segunda anterior (SEM-02)
- [x] `getCalendarWeek` devolve 7 datas seg → dom distintas, incluindo semanas com 29/02, virada de mês, virada de ano e mudança de horário de verão (teste com `TZ` de fuso com DST)
- [x] `formatWeekRange` cobre os três formatos exatos da spec (SEM-05/06/07)
- [x] `formatOverdueSince` devolve "Atrasada desde DD/MM" no mesmo ano e "…DD/MM/AAAA" em ano diferente
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: 400 + novos testes de `week.test.ts`, em 25 arquivos (sem deleções)

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T2: Regra de acompanhamento da semana visível

**What**: Criar `followVisibleWeek(prevToday, nextToday, visibleStart)` e `isCurrentWeek(visibleStart, today)` puros, implementando a regra A3.
**Where**: `src/state/visibleWeek.ts` (novo)
**Depends on**: T1
**Reuses**: `getWeekStart` (T1)
**Requirement**: SEM-09, SEM-10, EDGE-03

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Vendo a semana atual + virada domingo → segunda: devolve a nova segunda (SEM-09)
- [x] Vendo outra semana + virada: devolve a mesma `visibleStart` (SEM-10)
- [x] Virada dentro da mesma semana: semana inalterada
- [x] Relógio volta para a semana anterior, vendo a semana atual: acompanha para a semana da nova data (EDGE-03)
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: total anterior + novos; arquivos = anterior + 1

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

### Phase 2: Modelo de dados v3 e regras de atraso

#### T3: Tipo `Task` v3 (data opcional e `overdueSince`) sem comportamento novo

**What**: Mudar `Task` para `date: string | null` e adicionar `overdueSince: string | null`, ajustando o mínimo para compilar: assinaturas de `selectors` aceitam `string | null`, fixtures de teste ganham `overdueSince: null`, e o rollover ignora `date === null` só para tipar. Nenhum comportamento novo.
**Where**: `src/types/index.ts` (+ ajustes de compilação nos chamadores e nas fixtures de teste; ver Risks no design)
**Depends on**: None
**Reuses**: —
**Requirement**: DADOS-05 (preparação de tipo)

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `npm run build` sem erros de tipo (inclui testes e `e2e/`)
- [x] Nenhum teste existente alterado além de fixtures (`overdueSince: null`); nenhuma asserção removida ou afrouxada
- [x] Gate check passes: `npm run build && npx vitest run --maxWorkers=1`
- [x] Test count: igual ao da T2 (sem testes novos, sem deleções)

**Tests**: unit
**Gate**: build
**Status**: ✅ Complete

---

#### T4: Persistência v3 com migração de v1 e v2

**What**: `saveTasks` grava `schemaVersion: 3`. `loadTasks` aceita v3, migra v2 → v3 e v1 → v3 e regrava v3. Validação v3 por item: `date` nula ou ISO válida; `overdueSince` nula ou ISO válida anterior à data (que não pode ser nula). O `isValidTask` atual vira `isValidTaskV2`, sem mudança de regra.
**Where**: `src/storage/tasksStorage.ts`
**Depends on**: T3
**Reuses**: `migrateFromV1`, `hasUniqueIds`, `isCalendarValidISODate`, `subscribeToTasksStorage`
**Requirement**: DADOS-01, DADOS-02, DADOS-03, DADOS-04, DADOS-05, DADOS-06

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] v2 lido → tarefas iguais + `overdueSince: null`, storage regravado como v3 (DADOS-01)
- [x] v1 lido → mesmas datas que a migração v1 atual + `overdueSince: null`, gravado como v3 (DADOS-02)
- [x] `schemaVersion` 0, 4 e ausente → vazio com `loadError` (DADOS-03)
- [x] `overdueSince` inválida, igual ou posterior à data, ou com data nula → `loadError` (DADOS-04)
- [x] Tarefa com `date: null` carrega e é regravada intacta (DADOS-05)
- [x] Evento `storage` com v3 válido notifica as tarefas com a marca; v3 inválido não notifica (DADOS-06)
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos; nenhum teste v1/v2 existente removido

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T5: Rollover grava e preserva a marca de atraso

**What**: `applyRollover` grava `overdueSince: task.overdueSince ?? task.date` nas tarefas que move, ignora tarefas sem data e mantém a otimização de mesma referência.
**Where**: `src/state/applyRollover.ts`
**Depends on**: T3
**Reuses**: `closeOrderGap`, `isTaskCompleted`
**Requirement**: ATR-01, ATR-02, ATR-07, ATR-08, DADOS-05

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Tarefa pendente de 12/12 rolada em 14/12 → `date` 14/12, `overdueSince` 12/12 (ATR-01)
- [x] Tarefa já com `overdueSince` 10/12 rolada de novo → continua 10/12 (ATR-02)
- [x] Concluída no passado → inalterada (ATR-07); a mesma tarefa voltando a pendente → rola com `overdueSince` = data dela (ATR-08)
- [x] `date: null` nunca rola (DADOS-05); nada a rolar → mesma referência
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T6: Seletores: limpar marca na mudança de data e contar a semana

**What**: `reassignDate` define `overdueSince: null` quando a data muda. Novo `countWeekProgress(tasks, days)` devolve `{ done, total }` só das tarefas com data dentro de `days`. `closeOrderGap` e `getNextOrderInGroup` tratam `null` como um grupo próprio.
**Where**: `src/state/selectors.ts`
**Depends on**: T3
**Reuses**: `closeOrderGap`, `isTaskCompleted`
**Requirement**: ATR-05, CONT-01, DADOS-05

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Mudar a data de tarefa marcada → `overdueSince: null`; mesma data (no-op) → marca intacta (ATR-05)
- [x] `countWeekProgress` com tarefas dentro, fora da semana e sem data → conta só as de dentro; concluídas em `done` (CONT-01, A7)
- [x] Grupo `null` renumera 0..n-1 sem afetar os grupos com data
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T7: Ações: marca na criação, conclusão e edição

**What**: `createTask` grava `overdueSince: null`. `cycleState` para `done` e `updateTask` com estado `done` limpam a marca. Título, horário, prioridade e "Em andamento" mantêm a marca. Falha de gravação não muda nada.
**Where**: `src/state/useTaskActions.ts`
**Depends on**: T6
**Reuses**: guard AD-004 existente, `reassignDate` (T6)
**Requirement**: ATR-04, ATR-06, ATR-09

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Ciclar uma tarefa atrasada até Concluída → marca nula no estado e no storage, na mesma gravação (ATR-04)
- [x] Editar título, horário ou prioridade, ciclar prioridade e mudar para Em andamento → marca mantida (ATR-06)
- [x] `saveTasks` falhando em cada ação e no rollover → estado e storage idênticos aos de antes (ATR-09)
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

### Phase 3: Estado de tela e UI

#### T8: Hook `useCalendarWeek`

**What**: Criar o hook que guarda `today` e `visibleStart`, roda o timer de 60 s, aplica `followVisibleWeek` e expõe `days`, `label`, `isCurrent`, `goPrev`, `goNext`, `goToday` e `navigationAnnouncement`.
**Where**: `src/state/useCalendarWeek.ts` (novo)
**Depends on**: T2
**Reuses**: `getTodayISO`, `getWeekStart`, `getCalendarWeek`, `addWeeks`, `formatWeekRange`, `followVisibleWeek`
**Requirement**: SEM-08, SEM-09, SEM-10, NAV-01, NAV-02, NAV-03, NAV-07, NAV-09, EDGE-03

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Montagem → semana atual (NAV-07); `goPrev`/`goNext` andam ±7 dias, sem limite (100 cliques) (NAV-01/02/09)
- [x] `goToday` fora da semana atual volta; dentro dela, nada muda e nada é anunciado (NAV-03, NAV-04 lógica)
- [x] Relógio falso: virada no meio da semana move `today` em ≤ 60 s (SEM-08); virada de semana vendo a atual acompanha (SEM-09); vendo outra semana fica (SEM-10); relógio para trás (EDGE-03)
- [x] `navigationAnnouncement` = "Semana de 28 set a 4 out" após navegação; nulo após o acompanhamento automático
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos; arquivos +1

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T9: Componente `WeekNavigation`

**What**: Criar ‹ rótulo › e "Voltar para hoje" (`aria-disabled` na semana atual), mais a região `aria-live="polite"` sempre montada.
**Where**: `src/components/WeekNavigation/WeekNavigation.tsx` (novo, com o CSS Module dele)
**Depends on**: None
**Reuses**: padrão de botão e foco visível de `ThemeToggle`
**Requirement**: NAV-04, NAV-05, NAV-06

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Três botões com os nomes acessíveis exatos da NAV-05; Enter e Espaço chamam os handlers (via `<button>` nativo, `tagName` conferido)
- [x] `isCurrent` → "Voltar para hoje" com `aria-disabled="true"`, continua focável, clique não chama `onToday` (NAV-04)
- [x] O texto do anúncio aparece na região `aria-live="polite"` (NAV-06)
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos; arquivos +1

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T10: Componente `WeekCounter`

**What**: Criar "Semana X/Y" com `aria-label` "X de Y tarefas concluídas nesta semana".
**Where**: `src/components/WeekCounter/WeekCounter.tsx` (novo, com o CSS Module dele)
**Depends on**: None
**Reuses**: tokens de tipografia meta
**Requirement**: CONT-01, CONT-02, CONT-04

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `done=4,total=9` → texto "Semana 4/9" e nome acessível exato (CONT-01/02)
- [x] `0/0` → "Semana 0/0" (CONT-04)
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos; arquivos +1

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T11: Cabeçalho com navegação e contador ligados ao `AppShell`

**What**: `Header` passa a receber e desenhar `WeekNavigation` e `WeekCounter`. O `AppShell` chama `useCalendarWeek` e `countWeekProgress` e passa as props. O `WeekView` ainda não muda.
**Where**: `src/components/Header/Header.tsx` (+ `src/App.tsx`, ligação)
**Depends on**: T8, T9, T10
**Reuses**: `useCalendarWeek` (T8), `countWeekProgress` (T6)
**Requirement**: NAV-01, NAV-02, NAV-03, CONT-03

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `App.test`: clicar › muda o rótulo para a semana seguinte; "Voltar para hoje" retorna (NAV-01/02/03)
- [x] Criar, concluir, excluir e mover uma tarefa da semana visível atualiza o contador na mesma renderização (CONT-03)
- [x] `Header.test`: título e `ThemeToggle` continuam presentes
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T12: Marca "Atrasada desde" no card

**What**: `TaskCard` recebe `today` e, quando `overdueSince` não é nula, mostra o texto de `formatOverdueSince` e o inclui no `aria-label` do card.
**Where**: `src/components/TaskCard/TaskCard.tsx` (com o CSS Module dele)
**Depends on**: None
**Reuses**: `formatOverdueSince` (T1)
**Requirement**: ATR-03

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `overdueSince` 12/12, hoje 14/12 → "Atrasada desde 12/12" visível e no nome acessível do card
- [x] `overdueSince` 28/12/2025, hoje 14/01/2026 → "Atrasada desde 28/12/2025"
- [x] `overdueSince` nula → nenhum texto de atraso
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T13: Coluna de dia passado só para consulta

**What**: `DayColumn` recebe `isPast` e `today`: drop desabilitado (`useDroppable({ disabled: isPast })`), sem "+ Adicionar tarefa" no passado, ações dos cards preservadas, `today` repassado ao `TaskCard`.
**Where**: `src/components/DayColumn/DayColumn.tsx`
**Depends on**: T12
**Reuses**: `useDroppable` do `@dnd-kit/core`
**Requirement**: PAS-01, PAS-02, PAS-04

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `isPast` → sem botão "+ Adicionar tarefa" (PAS-01); hoje e futuro → botão presente
- [x] `isPast` → droppable registrado como desabilitado (PAS-02, asserção sobre o `disabled` repassado)
- [x] Coluna passada com tarefa concluída: indicador, tag, edição e exclusão continuam funcionando (PAS-04)
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T14: Opções de data do modal incluem a data atual da tarefa

**What**: Função pura `optionsForDate(currentDate, today)` no módulo do modal: se a data atual está fora de hoje..hoje+6, ela vem primeiro, selecionada.
**Where**: `src/components/TaskModal/TaskModal.tsx`
**Depends on**: None
**Reuses**: `getWeekWindow`, `formatDayHeading`
**Requirement**: PAS-05

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Editar tarefa de data passada → 8 opções, a primeira é a data dela, selecionada; salvar sem mexer mantém a data
- [x] Editar tarefa de data futura além de hoje+6 → mesmo comportamento
- [x] Data dentro da janela → 7 opções, como na v1
- [x] Gate check passes: `npx vitest run --maxWorkers=1`
- [x] Test count: anterior + novos

**Tests**: unit
**Gate**: quick
**Status**: ✅ Complete

---

#### T15: `WeekView` desenha a semana visível seg–dom

**What**: `WeekView` recebe `days` e `today` por props (o estado de janela e o timer de janela saem dele) e passa `isPast`/`today` às colunas. O `AppShell` passa os valores de `useCalendarWeek`. Rollover e aviso de falha continuam no `WeekView`.
**Where**: `src/components/WeekView/WeekView.tsx` (+ `src/App.tsx`, ligação)
**Depends on**: T11, T13
**Reuses**: `DndContext` e sensores existentes, `weekKeyboardCoordinates`, `sortTasksInDay`
**Requirement**: SEM-01, SEM-03, SEM-04, PAS-02, PAS-03, NAV-08, NAV-10, EDGE-04

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] 7 colunas na ordem de `days`; destaque de hoje só quando `today ∈ days` (SEM-03/04)
- [x] Teste de drag sintético com destino passado → `moveTaskToDate` não é chamado (PAS-02); `weekKeyboardCoordinates` com coluna desabilitada fora de `getEnabled()` pula o dia passado (PAS-03)
- [x] Rollover continua rodando na montagem, na mudança de `today` e na mudança de tarefas (testes atuais de virada de dia adaptados para receber `today` por prop)
- [x] Sincronização de outra aba (evento `storage`) não muda a semana visível (NAV-10, EDGE-04)
- [x] Adicionar tarefa num dia de semana futura → tarefa com aquela data na coluna (NAV-08)
- [x] Gate check passes: `npx vitest run --maxWorkers=1` e `npm run build`
- [x] Test count: anterior + novos; testes de janela "hoje + 6" substituídos só onde a regra mudou, com o critério citado no nome do teste

**Tests**: unit
**Gate**: build
**Status**: ✅ Complete

---

### Phase 4: E2E

#### T16: Helpers de E2E para v3 e semana de calendário

**What**: Adicionar `envelopeV3`, `weekStart(iso)` e `weekDays(iso)` (aritmética UTC pura, como `addDays`) e `MONDAY_NOW` (`2026-09-14T12:00:00-03:00`) para testes que precisam de vários dias à frente. O `NOW` e o `envelope` v2 atuais não mudam.
**Where**: `e2e/helpers.ts`
**Depends on**: None
**Reuses**: `addDays`, `dayLabel`, `makeTask`
**Requirement**: — (infra de teste para T17–T22)

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] `makeTask` ganha `overdueSince: null` por padrão
- [x] `npm run build` (tsc inclui `e2e/`) sem erros
- [x] Gate check passes: `npm run build && npx vitest run --maxWorkers=1`

**Tests**: none
**Gate**: build
**Status**: ✅ Complete

---

#### T17: E2E da semana, navegação e contador

**What**: Reescrever `week.spec.ts` para a semana seg–dom: colunas, destaque, rótulos (mesmo mês, meses e anos diferentes), virada de dia e de semana com o app aberto (vendo a atual e vendo outra), navegação só por teclado, anúncio, recarregar volta para hoje, contador.
**Where**: `e2e/week.spec.ts`
**Depends on**: T16
**Reuses**: `page.clock`, helpers da T16
**Requirement**: SEM-01..SEM-11, NAV-01..NAV-07, NAV-09, CONT-01..CONT-04, EDGE-01, EDGE-02, EDGE-03

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Um teste por AC listada (ou `test.describe` com o id no nome)
- [x] Domingo como hoje → hoje na última coluna (SEM-02); semana com 29/02/2028 (EDGE-01); semana com mudança de horário de verão num fuso com DST (EDGE-02)
- [x] Gate check passes: `npm run build && npx vitest run --maxWorkers=1 && npx playwright test e2e/week.spec.ts`
- [x] Test count: E2E de `week.spec.ts` ≥ 9 (o da v1) + novos

**Tests**: e2e
**Gate**: full
**Status**: ✅ Complete

---

#### T18: E2E de persistência, migração e sincronização

**What**: Ajustar `persistence.spec.ts`: v1 → v3 e v2 → v3 sem perda, com storage final em v3; marca de atraso sobrevive ao recarregar; concluir remove a marca; tarefa sem data no storage não aparece nem conta; duas abas em semanas diferentes sincronizam sem trocar de semana.
**Where**: `e2e/persistence.spec.ts`
**Depends on**: T16
**Reuses**: `envelope` (v2), `envelopeV3`
**Requirement**: DADOS-01, DADOS-02, DADOS-03, DADOS-05, DADOS-06, ATR-01, ATR-03, ATR-04, NAV-10, EDGE-04

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Cada AC listada tem teste; o storage é lido com `page.evaluate` para conferir `schemaVersion: 3` e os campos
- [x] Gate check passes: `npm run build && npx vitest run --maxWorkers=1 && npx playwright test e2e/persistence.spec.ts`
- [x] Test count: ≥ 6 (v1) + novos

**Tests**: e2e
**Gate**: full
**Status**: ✅ Complete

---

#### T19: E2E de arraste na semana seg–dom

**What**: Ajustar `drag.spec.ts` às colunas seg–dom (testes de várias direções usam `MONDAY_NOW`) e acrescentar: soltar em dia passado não muda nada (mouse e teclado), as setas pulam dias passados, arrastar uma tarefa atrasada para outro dia remove a marca.
**Where**: `e2e/drag.spec.ts`
**Depends on**: T16
**Reuses**: helpers de arraste existentes no próprio spec
**Requirement**: PAS-02, PAS-03, ATR-05

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Os 13 testes da v1 passam (ajustados só em datas/colunas, citando a AC que mudou a regra)
- [x] Novos testes de PAS-02, PAS-03 e ATR-05 passam
- [x] Gate check passes: `npm run build && npx vitest run --maxWorkers=1 && npx playwright test e2e/drag.spec.ts`
- [x] Test count: ≥ 13 + novos

**Tests**: e2e
**Gate**: full
**Status**: ✅ Complete

---

#### T20: E2E de criar e editar tarefas na semana navegável

**What**: Ajustar `tasks.spec.ts` às colunas seg–dom e acrescentar: criar numa semana futura (NAV-08), sem "+ Adicionar" em dia passado (PAS-01), editar e excluir uma concluída numa semana passada (PAS-04), opção de data atual no modal (PAS-05), edição que mantém a marca (ATR-06), concluída que volta a pendente e rola marcada (ATR-08).
**Where**: `e2e/tasks.spec.ts`
**Depends on**: T16
**Reuses**: helpers existentes
**Requirement**: NAV-08, PAS-01, PAS-04, PAS-05, ATR-06, ATR-08

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Os 14 testes da v1 passam (ajustes citando a AC) + um teste por AC listada
- [x] Gate check passes: `npm run build && npx vitest run --maxWorkers=1 && npx playwright test e2e/tasks.spec.ts`
- [x] Test count: ≥ 14 + novos

**Tests**: e2e
**Gate**: full
**Status**: ✅ Complete

---

#### T21: E2E de robustez (falhas e virada)

**What**: Ajustar `robustness.spec.ts` e acrescentar: rollover com gravação falhando não move nem marca nada (ATR-09), modal aberto atravessando a meia-noite salva e a tarefa rola marcada (EDGE-05), v3 com `overdueSince` inconsistente começa vazio com aviso (DADOS-04).
**Where**: `e2e/robustness.spec.ts`
**Depends on**: T16
**Reuses**: técnica atual de forçar falha de `setItem` no spec
**Requirement**: ATR-09, EDGE-05, DADOS-04

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Os 13 testes da v1 passam (ajustes citando a AC) + novos
- [x] Gate check passes: `npm run build && npx vitest run --maxWorkers=1 && npx playwright test e2e/robustness.spec.ts`
- [x] Test count: ≥ 13 + novos

**Tests**: e2e
**Gate**: full
**Status**: ✅ Complete

---

#### T22: E2E responsivo e suíte E2E completa

**What**: Ajustar `responsive.spec.ts` para conferir a ordem seg → dom em 7, 4 e 1 colunas e o cabeçalho com navegação e contador visível em 360 px. Rodar a suíte E2E inteira.
**Where**: `e2e/responsive.spec.ts`
**Depends on**: T16
**Reuses**: larguras emuladas atuais
**Requirement**: SEM-01 (layout responsivo), NAV-05 (controles alcançáveis no celular)

**Tools**:

- MCP: NONE
- Skill: NONE

**Done when**:

- [x] Os 5 testes da v1 passam (ajustados) + novos
- [x] **Suíte E2E completa verde:** `npm run test:e2e`, com contagem ≥ 60 + todos os novos da fase 4
- [x] Gate check passes: `npm run build && npx vitest run --maxWorkers=1 && npm run test:e2e`

**Tests**: e2e
**Gate**: build
**Status**: ✅ Complete
**Nota**: o E2E local rodou com `PW_CHANNEL=chrome` porque o Chromium do Playwright não pôde ser baixado (rede com interceptação TLS); suíte completa 114 de 114.

---

## Phase Execution Map

```
Phase 1 → Phase 2 → Phase 3 → Phase 4
```

Lotes de execução (~7 tasks, fases inteiras):

- Lote A: Fases 1 e 2 (T1–T7, 7 tasks)
- Lote B: Fase 3 (T8–T15, 8 tasks)
- Lote C: Fase 4 (T16–T22, 7 tasks)

---

## Task Granularity Check

| Task | Scope | Status |
| ---- | ----- | ------ |
| T1 | Funções de um módulo (`week.ts`), coesas | ✅ Granular |
| T2 | 1 módulo puro novo | ✅ Granular |
| T3 | Mudança de 1 tipo + ripple de compilação | ⚠️ Vários arquivos por compilação. Não dá para dividir: o tipo e os chamadores precisam mudar juntos para o `tsc` passar. Sem comportamento novo |
| T4 | 1 adaptador | ✅ Granular |
| T5 | 1 função | ✅ Granular |
| T6 | 1 módulo de seletores (3 mudanças coesas) | ✅ OK (coeso) |
| T7 | 1 hook | ✅ Granular |
| T8 | 1 hook novo | ✅ Granular |
| T9 | 1 componente | ✅ Granular |
| T10 | 1 componente | ✅ Granular |
| T11 | 1 componente + ligação no `App` | ⚠️ 2 arquivos: a prop nova do `Header` só compila com o `App` passando o valor (merge backward) |
| T12 | 1 componente | ✅ Granular |
| T13 | 1 componente | ✅ Granular |
| T14 | 1 componente (função pura no módulo) | ✅ Granular |
| T15 | 1 componente + ligação no `App` | ⚠️ 2 arquivos, mesmo motivo da T11 |
| T16 | 1 arquivo de infra | ✅ Granular |
| T17–T22 | 1 spec E2E cada | ✅ Granular |

---

## Diagram-Definition Cross-Check

| Task | Depends On (task body) | Diagram Shows | Status |
| ---- | ---------------------- | ------------- | ------ |
| T1 | None | (início da fase 1) | ✅ Match |
| T2 | T1 | T1 → T2 | ✅ Match |
| T3 | None | (início da fase 2) | ✅ Match |
| T4 | T3 | T3 → T4 | ✅ Match |
| T5 | T3 | T3 → T5 | ✅ Match |
| T6 | T3 | T3 → T6 | ✅ Match |
| T7 | T6 | T6 → T7 | ✅ Match |
| T8 | T2 (fase 1) | — (dependência de fase anterior) | ✅ Match |
| T9 | None | sem seta de entrada | ✅ Match |
| T10 | None | sem seta de entrada | ✅ Match |
| T11 | T8, T9, T10 | T8 → T11, T9 → T11, T10 → T11 | ✅ Match |
| T12 | None | sem seta de entrada | ✅ Match |
| T13 | T12 | T12 → T13 | ✅ Match |
| T14 | None | T14 isolada | ✅ Match |
| T15 | T11, T13 | T11 → T15, T13 → T15 | ✅ Match |
| T16 | None | (início da fase 4) | ✅ Match |
| T17–T22 | T16 | T16 → T17 … T16 → T22 | ✅ Match |

Nenhuma dependência aponta para uma fase posterior.

---

## Test Co-location Validation

| Task | Code Layer Created/Modified | Matrix Requires | Task Says | Status |
| ---- | --------------------------- | --------------- | --------- | ------ |
| T1 | Domínio puro | unit | unit | ✅ OK |
| T2 | Domínio puro | unit | unit | ✅ OK |
| T3 | Tipos (+ chamadores tocados só para compilar) | none / unit nos chamadores | unit (suíte existente) + build | ✅ OK |
| T4 | Storage adapter | unit | unit | ✅ OK |
| T5 | Domínio puro | unit | unit | ✅ OK |
| T6 | Domínio puro | unit | unit | ✅ OK |
| T7 | Hook de estado | unit | unit | ✅ OK |
| T8 | Hook de estado | unit | unit | ✅ OK |
| T9 | Componente | unit | unit | ✅ OK |
| T10 | Componente | unit | unit | ✅ OK |
| T11 | Componentes (`Header`, `App`) | unit | unit | ✅ OK |
| T12 | Componente | unit | unit | ✅ OK |
| T13 | Componente | unit | unit | ✅ OK |
| T14 | Componente | unit | unit | ✅ OK |
| T15 | Componentes (`WeekView`, `App`) | unit | unit | ✅ OK |
| T16 | Infra de E2E | none | none | ✅ OK |
| T17–T22 | Fluxos no navegador | e2e | e2e | ✅ OK |
