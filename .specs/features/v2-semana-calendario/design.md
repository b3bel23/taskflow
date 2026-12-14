# v2-semana-calendario Design

**Spec**: `.specs/features/v2-semana-calendario/spec.md` (aprovada em 2026-12-14)
**Context**: `.specs/features/v2-semana-calendario/context.md`
**Status**: Draft (aguardando aprovação junto com o `tasks.md`)

Decisões ativas consultadas: AD-001…AD-012 (`.specs/STATE.md`). A feature
**conforma** com AD-001, 003, 004, 005, 006, 007, 008, 009, 011 e 012 e
**substitui** duas:

- **AD-010 → AD-013:** a janela "hoje + 6" vira a semana de calendário seg–dom navegável, com o rollover marcando a tarefa como atrasada.
- **AD-002 → AD-014:** o envelope `schemaVersion: 2` vira o v3, com data opcional e data de atraso.

Lições confirmadas: nenhuma (`lessons.py list --status confirmed`).

---

## Architecture Overview

### Abordagens consideradas (todas entregam o mesmo escopo)

| # | Abordagem | Prós | Contras |
|---|---|---|---|
| **1 (recomendada)** | **Hook `useCalendarWeek` no `AppShell`**, que distribui por props: `Header` recebe navegação e contador, `WeekView` recebe dias e hoje | Sem Context novo. O estado de visualização fica num só lugar, testável com `renderHook`. `WeekView` deixa de cuidar do relógio | Há prop drilling em um nível (AppShell → Header e AppShell → WeekView) |
| 2 | `WeekContext` (Provider novo) com a semana visível | Qualquer componente lê a semana sem props | Um terceiro Provider (AD-005) para um estado que só dois filhos diretos usam, e mais um lugar onde `dispatch` vaza (backlog B6) |
| 3 | Estado continua no `WeekView`, e a barra de navegação é desenhada dentro dele | É a menor mudança | Contradiz a tela D (navegação no cabeçalho). Na F3 teria de ser levantado do mesmo jeito |

Segui com a **abordagem 1**. A aprovação deste design confirma a escolha.

```mermaid
graph TD
    subgraph AppShell
      H[useCalendarWeek<br/>today · visibleStart · prev/next/goToday<br/>timer 60 s + followVisibleWeek]
    end
    H -->|label, isCurrent, handlers| NAV[WeekNavigation]
    H -->|days| CNT[WeekCounter<br/>countWeekProgress]
    NAV --> HDR[Header]
    CNT --> HDR
    H -->|days, today| WV[WeekView]
    WV -->|rollover today| UTA[useTaskActions]
    WV --> DC[DayColumn<br/>isPast → sem adicionar e drop desabilitado]
    DC --> TC[TaskCard<br/>Atrasada desde]
    DC --> TM[TaskModal<br/>opções de data PAS-05]
    UTA --> SEL[selectors / applyRollover<br/>marca de atraso]
    UTA --> ST[tasksStorage v3<br/>migra v1/v2 → v3]
    ST --> LS[(localStorage<br/>taskflow:tasks)]
```

**Relógio e semana visível:**

- `useCalendarWeek` é o único dono do `today`. O timer de 60 s sai do `WeekView` e vem para cá (antes era a AD-010).
- A cada tick, se a data local mudou, o hook calcula a nova semana visível com a função pura `followVisibleWeek(prevToday, nextToday, visibleStart)`, que implementa a regra da A3.
- O `WeekView` recebe `today` por prop e continua disparando o rollover quando `today` ou `state.tasks` mudam (comportamento atual, `WeekView.tsx:125-127`).
- A repetição do rollover que falhou continua no `WeekView`, com um timer próprio que só existe enquanto `rolloverFailed` é verdadeiro.

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --------- | -------- | ---------- |
| `toISODate` / `parseISODateLocal` / `getWeekdayIndex` | `src/constants/week.ts` | Base de todas as funções novas de semana (AD-009). Nada de `toISOString` |
| `formatDayHeading` | `src/constants/week.ts` | Cabeçalho das colunas e opções do modal, sem mudança |
| `getWeekWindow` | `src/constants/week.ts` | Continua existindo para o seletor do modal (hoje + 6, A12) e para a migração v1 (o mapeamento v1 → data usa a primeira janela). Deixa de montar as colunas |
| `applyRollover` (pura, mesma referência se nada muda) | `src/state/applyRollover.ts` | Ganha a marca de atraso. A otimização de referência continua |
| `reassignDate` | `src/state/selectors.ts` | É o **único** caminho de mudança de data (modal e arraste), por isso é onde a marca é limpa (ATR-05) |
| `closeOrderGap` / `getNextOrderInGroup` | `src/state/selectors.ts` | Passam a aceitar `date: string \| null`. O grupo "sem data" é numerado como qualquer outro (AD-007) |
| `isTaskCompleted` | `src/state/selectors.ts` | Contador e limpeza da marca ao concluir |
| Guard de persistência atômica | `src/state/useTaskActions.ts` | Toda mudança de marca vai na mesma gravação da ação (AD-004) |
| `loadTasks` / `migrateFromV1` / `subscribeToTasksStorage` | `src/storage/tasksStorage.ts` | A migração v1 continua e vira v1 → v2 → v3. A sincronização entre abas herda a validação v3 sem mudança |
| `useDroppable({ disabled })` | `@dnd-kit/core` (`core.esm.js:2904`, só destinos habilitados entram na colisão) | Dia passado = destino desabilitado. Cobre PAS-02 (`over` nulo, nada muda) e PAS-03 (`weekKeyboardCoordinates` já usa `droppableContainers.getEnabled()`), sem lógica nova de arraste |
| `e2e/helpers.ts` (`NOW`, `addDays`, `dayLabel`, `makeTask`, `envelope`) | `e2e/` | Ganha `envelopeV3` e helpers de semana. O `envelope` v2 continua para os testes de migração |

### Integration Points

| System | Integration Method |
| ------ | ------------------ |
| `localStorage` (`taskflow:tasks`) | Envelope v3 gravado por `saveTasks`. A leitura aceita v1, v2 e v3, migra e regrava v3 (AD-014) |
| Evento `storage` (outras abas) | Sem mudança de mecanismo. Só adota um valor que passe na validação v3 (AD-011, DADOS-06) |
| `TaskModal` | Recebe a data atual da tarefa para montar as opções (PAS-05) |

---

## Components

### Funções de semana (`src/constants/week.ts`, modificado)

- **Purpose**: aritmética de semana de calendário e formatação, sempre em datas ISO locais.
- **Interfaces**:
  - `getWeekStart(dateISO: string): string`: segunda-feira da semana que contém a data (domingo → segunda anterior, SEM-02).
  - `getCalendarWeek(weekStartISO: string): string[]`: as 7 datas seg → dom (SEM-01, EDGE-01, EDGE-02).
  - `addWeeks(weekStartISO: string, weeks: number): string`: navegação (NAV-01, 02, 09).
  - `formatWeekRange(weekStartISO: string): string`: "21 – 27 set" / "28 set – 4 out" / "28 dez 2026 – 3 jan 2027" (SEM-05..07).
  - `formatOverdueSince(sinceISO: string, todayISO: string): string`: "Atrasada desde 12/12" ou "…/2025" (ATR-03).
- **Reuses**: `parseISODateLocal`, `toISODate`, `pad2`. Os meses abreviados ficam numa constante única: jan fev mar abr mai jun jul ago set out nov dez.

### `followVisibleWeek` (`src/state/visibleWeek.ts`, novo, puro)

- **Purpose**: decidir qual é a semana visível depois de uma mudança de data local (A3).
- **Interfaces**:
  - `followVisibleWeek(prevTodayISO: string, nextTodayISO: string, visibleStartISO: string): string`: se `visibleStart === getWeekStart(prevToday)`, devolve `getWeekStart(nextToday)`; se não, devolve `visibleStart`.
  - `isCurrentWeek(visibleStartISO: string, todayISO: string): boolean`.
- **Requirement**: SEM-09, SEM-10, EDGE-03.

### `useCalendarWeek` (`src/state/useCalendarWeek.ts`, novo)

- **Purpose**: guardar `today` e `visibleStart` (estado React, não persistido, A5) e expor a navegação.
- **Interfaces**: `useCalendarWeek(): { today: string; days: string[]; label: string; isCurrent: boolean; goPrev(): void; goNext(): void; goToday(): void; navigationAnnouncement: string | null }`.
- **Comportamento**:
  - Inicializa com a semana atual (NAV-07).
  - O timer de 60 s compara `getTodayISO()` com `today`: SEM-08 e, via `followVisibleWeek`, SEM-09 e SEM-10.
  - `goPrev`/`goNext`/`goToday` atualizam `visibleStart` e preenchem `navigationAnnouncement` ("Semana de 28 set a 4 out", NAV-06). O acompanhamento automático da virada não gera anúncio.
  - `goToday` na semana atual não faz nada (NAV-04).
- **Dependencies**: funções de semana e `followVisibleWeek`.

### `WeekNavigation` (`src/components/WeekNavigation/`, novo)

- **Purpose**: controles ‹ rótulo › e "Voltar para hoje", mais a região `aria-live` do anúncio.
- **Props**: `{ label; isCurrent; onPrev; onNext; onToday; announcement }`.
- **Detalhes**:
  - `<button>` nativos, para ter Tab, Enter e Espaço de graça. Nomes acessíveis: "Semana anterior", "Próxima semana", "Voltar para hoje" (NAV-05).
  - "Voltar para hoje" usa `aria-disabled="true"` e o handler ignora o clique quando `isCurrent`. Não usa `disabled`, para continuar focável e ser anunciado (NAV-04).
  - A região `<p aria-live="polite">` fica sempre montada e só o texto muda (NAV-06).

### `WeekCounter` (`src/components/WeekCounter/`, novo)

- **Purpose**: mostra "Semana X/Y" (CONT-01, 04), com `aria-label="X de Y tarefas concluídas nesta semana"` (CONT-02).
- **Props**: `{ done: number; total: number }`.
- **Cálculo**: `countWeekProgress(tasks, days)` em `selectors.ts`. É puro e roda na mesma renderização em que as tarefas mudam (CONT-03).

### `Header` (modificado)

- Passa a receber `navigation` e `counter` por props e os desenha entre o título e o `ThemeToggle`. O visual definitivo fica para a F2/F3 (A14).

### `WeekView` (modificado)

- **Props novas**: `{ days: string[]; today: string }`. O `useState(getWeekWindow)` e o timer de janela saem daqui.
- Continua dono do `DndContext`, do rollover e do aviso de rollover que falhou.
- Passa `isPast = date < today` e `today` para cada `DayColumn`.
- `NAV-10` e `EDGE-04` saem de graça: a semana visível é estado do `AppShell`, e a sincronização só troca `state.tasks`.

### `DayColumn` (modificado)

- `useDroppable({ id: date, disabled: isPast })` (PAS-02, PAS-03).
- O "+ Adicionar tarefa" não é desenhado quando `isPast` (PAS-01).
- As ações nos cards continuam disponíveis (PAS-04).
- Repassa `today` ao `TaskCard`.

### `TaskCard` (modificado)

- Quando `task.overdueSince !== null`, mostra `<span>` com `formatOverdueSince(task.overdueSince, today)` (ATR-03). O texto entra no `aria-label` do card ("Editar tarefa: {título}, atrasada desde 12/12"), para o leitor de tela ouvir a marca.

### `TaskModal` (modificado)

- As opções de Dia passam a ser `optionsForDate(task?.date ?? date, todayISO)`: se a data atual não está em `getWeekWindow()`, ela vem primeiro, selecionada (PAS-05). A função é pura e fica testável no próprio módulo.

### Domínio (`selectors.ts`, `applyRollover.ts`, `useTaskActions.ts`, modificados)

- `applyRollover`:
  - só considera tarefas com `date !== null`, não concluídas, com `date < today` (DADOS-05);
  - grava `overdueSince: task.overdueSince ?? task.date` (ATR-01, ATR-02, ATR-08);
  - concluídas ficam como estão (ATR-07).
- `reassignDate`: quando a data muda, define `overdueSince: null` (ATR-05). É usado pelo modal e pelo arraste.
- `useTaskActions`:
  - `createTask` grava `overdueSince: null`;
  - `cycleState` para `done` e `updateTask` com estado `done` limpam a marca (ATR-04);
  - as demais edições mantêm a marca (ATR-06);
  - a falha de gravação não muda nada (ATR-09, guard AD-004 já existente).
- `countWeekProgress(tasks, days): { done; total }` conta só tarefas com `date` dentro de `days` (A7).

---

## Data Models

### Task (v3)

```typescript
export interface Task {
  id: string;
  title: string;
  date: string | null;          // null = "Sem data" (D4). UI na F4
  time: string | null;
  state: TaskState;
  priority: Priority | null;
  order: number;                // sequencial por date; null é um grupo próprio (AD-007)
  overdueSince: string | null;  // data ISO de onde o rollover tirou a tarefa (D2)
}
```

### Envelope e validação v3

```typescript
interface TasksEnvelopeV3 { schemaVersion: 3; tasks: Task[] }
```

Validação por item: as regras da v2, mais:

- `date` é `null` ou uma data ISO válida de calendário;
- `overdueSince` é `null` ou uma data ISO válida de calendário **e**, nesse caso, `date !== null && overdueSince < date` (DADOS-04);
- ids únicos (como hoje).

**Migração na leitura** (a tabela abaixo é toda nova; hoje existe só v1 → v2):

| Lido | Ação | Regrava? |
|---|---|---|
| ausente | `[]`, sem erro | não |
| v1 | valida v1 → `migrateFromV1` (janela atual) → adiciona `overdueSince: null` | sim, v3 |
| v2 | valida com as regras v2 atuais → adiciona `overdueSince: null` | sim, v3 (DADOS-01) |
| v3 | valida v3 | não |
| outro ou ilegível | `[]` com `loadError` (DADOS-03) | não |

As funções de validação v2 atuais (`isValidTask`) viram `isValidTaskV2` sem
mudança de regra. A nova `isValidTaskV3` é a usada nas gravações e na
sincronização.

---

## Error Handling Strategy

| Error Scenario | Handling | User Impact |
| -------------- | -------- | ----------- |
| Falha ao gravar o rollover | Guard AD-004: nada muda (ATR-09). O aviso atual continua, com nova tentativa a cada 60 s | Aviso "Não foi possível mover as tarefas atrasadas…" (como na v1) |
| Falha ao gravar a regravação v3 na migração | Igual ao v1 hoje: usa os dados migrados na sessão, e a próxima mutação grava | Nenhum |
| Dado v3 com `overdueSince` inconsistente | Conjunto ilegível, `loadError` (DADOS-04) | Começa vazio com o aviso de carga |
| Aba antiga (v1.0) grava v2 por cima | O v2 é migrado e adotado. Risco aceito (A13) | Possível perda das alterações feitas na aba nova durante a janela do deploy |
| Soltar num dia passado | O destino está desabilitado, `over` é nulo e nada acontece (PAS-02) | O card volta à origem |

---

## Risks & Concerns

| Concern | Location (file:line) | Impact | Mitigation |
| ------- | -------------------- | ------ | ---------- |
| `Task.date` passa a ser `string \| null`. Toda leitura de `task.date` como string quebra a compilação | `src/state/selectors.ts`, `applyRollover.ts:29`, `TaskModal.tsx:56`, `useTaskActions.ts`, testes | Muitos arquivos mudam numa só task | T3 faz só a mudança de tipo e os ajustes mínimos para compilar, sem comportamento novo. O `tsc -b` do build é o gate dessa task |
| As colunas deixam de ser "hoje + 6". Os testes E2E e de `WeekView` assumem que hoje é a primeira coluna (82 usos de `TODAY`/`addDays` nos E2E) | `e2e/*.spec.ts`, `src/components/WeekView/WeekView.test.tsx` | Entre a T15 e a fase 4, o E2E fica vermelho na branch | A fase 4 existe só para ajustar e ampliar o E2E. O E2E roda no gate Full de cada task dela. Nenhum push na `main` antes de a F1 fechar (o CI só roda na `main`) |
| `NOW` fixo do E2E é uma sexta (18/09). Na semana seg–dom sobram só sáb e dom como destinos futuros | `e2e/helpers.ts:5` | Testes de arraste por teclado em várias direções ficam sem destino | Os testes que precisam de vários destinos fixam o relógio numa segunda (`2026-09-14`). O `NOW` global não muda, para não invalidar os testes de fuso e horário de verão |
| O timer da janela muda de dono (`WeekView` → `useCalendarWeek`), e o rollover depende de `today` | `WeekView.tsx:125-143` | Risco de regressão na virada do dia com o app aberto (já houve bug) | O `today` vem do hook. O teste de `WeekView` com relógio falso continua cobrindo a virada (hoje em `WeekView.test.tsx`), mais o E2E `week.spec` |
| `dispatch` cru exposto (backlog B6) | `TaskContext.tsx:5-8` | Um componente novo pode contornar o AD-004 | Nenhum componente novo desta feature recebe `dispatch`. `Header`, `WeekNavigation` e `WeekCounter` só recebem dados e callbacks |
| Aba v1.0 antiga | — | A13 | Linha nas release notes da v2 (fora deste código) |

---

## Tech Decisions (only non-obvious ones)

| Decision | Choice | Rationale |
| -------- | ------ | --------- |
| Onde fica o relógio | `useCalendarWeek` (AppShell), não mais `WeekView` | O cabeçalho e as colunas precisam do mesmo `today` e da mesma semana |
| Dia passado sem drop | `useDroppable({ disabled })` | A lib já exclui o destino da colisão e da navegação por teclado. Zero código novo de arraste |
| "Voltar para hoje" na semana atual | `aria-disabled` em vez de `disabled` | O botão continua focável e anunciado (A4) |
| Limpeza da marca | Em `reassignDate` e no ponto de conclusão | Um só caminho para mudança de data (AD-007), o que evita repetir a regra |
| Validação da v2 | Mantida como `isValidTaskV2`, sem mudança de regra | A migração v2 → v3 não deve aceitar nem recusar nada diferente do que a v1 aceitava |

Decisões de projeto registradas em `STATE.md`: **AD-013** (semana de
calendário e rollover com marca, substitui a AD-010) e **AD-014**
(persistência v3, substitui a AD-002).
