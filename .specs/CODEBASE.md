# CODEBASE — TaskFlow v1.0.0

Mapa do código como está em `main@3b33afc` (2026-09-21), feito em 2026-12-14.
É uma referência para as fases Specify e Design. As decisões que governam o
código estão em `STATE.md` (AD-001…AD-012). Quando este mapa e o código
divergirem, vale o código: atualize este arquivo ao fechar uma feature que mude
a estrutura.

> Arquivo extra em relação à estrutura canônica do TLC (STATE / LESSONS /
> features). Existe porque um projeto que já está em produção precisa de um
> retrato do ponto de partida.

## 1. Produto em uma frase

Organizador semanal pessoal, só no navegador: hoje mais 6 dias, tarefas com
título, data, horário opcional, prioridade visual e estado (pendente, em
andamento, concluída). Faz rollover das tarefas atrasadas, tem tema claro e
escuro, é responsivo e sincroniza abas. Os requisitos consolidados estão em
`REQUIREMENTS.md` (FR-1…FR-9). O comportamento detalhado está em
`_bmad-output/specs/spec-taskflow/SPEC.md` (só para consulta).

## 2. Stack

| Área | Tecnologia (versões fixadas em `package.json`) |
|---|---|
| UI | React 19.3, TypeScript 6.0 (`strict`, `noUnused*`, `verbatimModuleSyntax`) |
| Build | Vite 8.2, `base: '/taskflow/'` (GitHub Pages) |
| Arraste | `@dnd-kit/core` 6.3 + `@dnd-kit/utilities` |
| Testes | Vitest 5 + jsdom 30 + Testing Library · Playwright 1.63 (Chromium) |
| Runtime | Node ≥ 22.12 |
| CI/CD | `.github/workflows/deploy.yml`: em push na `main`, roda `test` → `build` e `e2e` em paralelo → `deploy` (Pages) |
| Lint/format | **Nenhum** (sem ESLint/Prettier; quem segura a qualidade é o `tsc` estrito) |

## 3. Estrutura

```text
src/
├── main.tsx, App.tsx      ThemeProvider > TaskProvider > AppShell (Header, PersistenceNotice, WeekView)
├── types/index.ts         Task {id,title,date,time,state,priority,order}, TaskState, Priority, Theme, DayOfWeek (só migração)
├── constants/week.ts      Janela de 7 dias, toISODate/parseISODateLocal, formatDayHeading, isValidTime
├── storage/               ÚNICA camada que acessa localStorage (AD-008)
│   ├── tasksStorage.ts    loadTasks (valida + migra v1→v2) · saveTasks ({ok}) · subscribeToTasksStorage
│   └── themeStorage.ts    loadTheme · saveTheme · subscribeToThemeStorage
├── state/
│   ├── TaskContext.tsx    useReducer com init lazy síncrono (loadTasks) + assinatura de sync entre abas
│   ├── tasksReducer.ts    create | update | delete | sync — só aplica arrays já persistidos
│   ├── useTaskActions.ts  createTask, updateTask, deleteTask, cycleState, cyclePriority, moveTaskToDate, applyRollover
│   │                      (todas: monta → saveTasks → dispatch só se ok; AD-004)
│   ├── selectors.ts       isTaskCompleted, sortTasksInDay, getNextOrderInGroup, reassignDate, closeOrderGap
│   ├── applyRollover.ts   função pura (mesma referência quando não há o que rolar)
│   ├── newTaskId.ts       crypto.randomUUID com fallback para contexto não seguro
│   └── ThemeContext.tsx, themeReducer.ts, useThemeActions.ts  (só o ThemeContext escreve dataset.theme)
├── components/            Um diretório por componente: X.tsx + X.module.css + X.test.tsx
│   ├── WeekView/          DndContext, timer de 60 s da janela, rollover, foco pós-drop
│   │                      + dragChange.ts, keyboardCoordinates.ts, dragHandleRegistry.ts (Map no escopo do módulo)
│   ├── DayColumn/         Coluna e alvo de drop; dona do estado do modal (add/edit) da própria coluna
│   ├── TaskCard/          Card + alça de arraste + StateIndicator + PriorityTag
│   ├── TaskModal/         Criar/editar/excluir (com confirmação), focus trap, erro de gravação com role="alert"
│   └── Header, ThemeToggle, PriorityTag, StateIndicator, PersistenceNotice
├── styles/                tokens.css (custom properties claro/escuro), global.css
├── test/setup.ts          cleanup do RTL + clearDragHandles + stub de ResizeObserver
└── architecture.test.ts   Regras AD-008 verificadas na AST
e2e/                       Playwright: drag, persistence, responsive, robustness, tasks, week + helpers.ts
```

### Fluxo de uma mutação

`Componente → useTaskActions.x() → (selectors puros) → saveTasks(array) → ok? dispatch(update) : {ok:false,error}`.
O `TaskModal` mostra o erro. Card, arraste e rollover falham em silêncio (é uma
lacuna conhecida, veja a §6).

### Invariantes que toda feature precisa preservar

1. A escrita acontece antes do `dispatch`, e as ações nunca lançam exceção (AD-004).
2. `order` é sequencial 0..n-1 por `date`, e só `closeOrderGap` renumera (AD-007).
3. Datas são locais, convertidas só por `constants/week.ts`. Horários são `HH:mm`, a mesma regra na leitura e na escrita (AD-009).
4. Só `src/storage/` acessa `localStorage`, e só o `ThemeContext` escreve o tema (AD-008, com teste).
5. Mudança no formato persistido exige um `schemaVersion` novo mais uma migração (AD-002).
6. Arraste sempre com equivalente por teclado e pelo modal (AD-006).

## 4. Testes

| Camada | Onde | Comando | Baseline (2026-12-14) |
|---|---|---|---|
| Unitário/componente | `src/**/*.test.{ts,tsx}`, ao lado do código | `npx vitest run --maxWorkers=1` | **25 arquivos / 400 testes, todos passando** (≈218 s) |
| Arquitetura | `src/architecture.test.ts` | (incluído acima) | — |
| E2E | `e2e/*.spec.ts` (drag 13, tasks 14, robustness 13, week 9, persistence 6, responsive 5) | `npm run test:e2e` (faz build e preview na porta 4173) | **60 testes**, não executados nesta sessão |
| Tipos | `tsc -b` (inclui `e2e/`) | `npm run build` | — |

Convenções de teste:

- Imports explícitos de `vitest` (sem `globals`).
- O E2E fixa o relógio e o fuso: hoje é sempre 2026-09-18, sexta-feira, em `America/Sao_Paulo` (`e2e/helpers.ts`).
- Fixtures de storage montadas com `makeTask`/`envelope`.
- `PW_CHANNEL=chrome` usa o Chrome local.
- jsdom não injeta CSS Modules nem simula o clique nativo de teclado: comportamento de CSS, foco visível e Enter/Espaço só se prova no E2E.

**Gate do TLC neste repo:** `npx vitest run --maxWorkers=1`, conferindo que a
contagem de arquivos e testes subiu de forma coerente com o baseline acima
(regra do CLAUDE.md, já que o OneDrive pode perder arquivos por timeout).
Quando a task tocar UI, interação, storage ou datas, inclua também
`npm run build` e o spec E2E relevante (`npx playwright test e2e/<arquivo>`).

## 5. Regras de processo (CLAUDE.md) aplicadas ao TLC

| Regra do CLAUDE.md | Como fica no TLC |
|---|---|
| Um commit por story, ou uma micro-spec por story com ACs e "como verifiquei" | Um commit atômico por **task** do `tasks.md`; a "micro-spec" é o `spec.md` + `validation.md` da feature |
| Citar o id da story no assunto do commit (`Story 5.4`) | Citar feature e task no assunto, no formato Conventional Commits já usado: `feat(taskflow): … (<feature> T3)`. Validar com `check_commit.py` (assunto ≤ 72 caracteres, que gera aviso) |
| Story só vira `done` no `sprint-status.yaml` com commit ou micro-spec | A task só é marcada no `tasks.md` com o gate verde, no mesmo commit. A feature só fecha com `validation.md` PASS (`validate_state.py`). O `sprint-status.yaml` não é mais atualizado (AD-012) |
| Fechar item de retro como obsoleto só se o **padrão de risco** sumiu, com evidência | Vale igual para gaps do Verifier e para os itens da §6 abaixo |
| Vitest com `--maxWorkers=1` e conferir contagem | É o gate (§4) |

O CLAUDE.md foi atualizado para essa forma em 2026-12-14.

## 6. Backlog conhecido (origem: `_bmad-output/implementation-artifacts/deferred-work.md` e `sprint-status.yaml`)

Itens que a v1.0 deixou como **melhoria futura**. São candidatos a feature,
nenhum está aprovado. Em 2026-12-14 ficaram para depois do redesign v2.

| # | Item | Natureza | Precisa de decisão de UX/produto? |
|---|---|---|---|
| B1 | Error Boundary em volta de `<App />`: hoje um erro de render deixa a tela em branco | Robustez | Não (proposta: mensagem neutra + botão de recarregar) |
| B2 | Feedback de falha de gravação fora do modal: arraste (`moveTaskToDate`), `cycleState`, `cyclePriority`, rollover e tema | UX/robustez | **Sim** (toast ou banner) |
| B3 | Anúncios de leitor de tela do arraste em pt-BR, com o título da tarefa (`DndContext accessibility`) | A11y | Não |
| B4 | `prefers-reduced-motion` na animação de arraste | A11y | Não |
| B5 | Níveis de prioridade declarados em 3 lugares (`PriorityTag`, `TaskModal`, `useTaskActions`) | Débito técnico | Não |
| B6 | `dispatch` cru exposto em `TaskContext`/`ThemeContext`, que permite contornar o AD-004 | Débito técnico | Não |
| B7 | `color-scheme` em `:root` (controles nativos não seguem o tema) | Visual | Não |
| B8 | Contraste de tarefa concluída (`opacity 0.55` fica abaixo de WCAG AA no tema claro) e `forced-colors` | A11y | **Sim** (token de design) |
| B9 | ESLint/Prettier e script `lint` | Ferramental | Não |
| B10 | `parseISODateLocal`/`formatDayHeading` sem guard para entrada malformada | Robustez | Não |
| B11 | e4-14 (**aberto**): validação em aparelho físico (limiar toque/arraste sem `activationConstraint`, zoom do iOS, leitor de tela) | Verificação manual | Requer aparelho |
| B12 | Dado de tarefas ilegível se perde de vez na primeira gravação: a carga não grava nada (teste `src/App.test.tsx`, commit `d0bd3cc`), mas a primeira ação que salva substitui o original. Proposta: guardar uma cópia do valor bruto numa chave separada (ex. `taskflow:tasks:ilegivel`) antes dessa gravação, só dentro de `src/storage/` (AD-008). Registrado por Isabel em 2026-12-15 | Robustez / dados | Não |
| B13 | AD-013 parcial (gap G3 da validação da F1): `TaskModal.tsx:82` lê a data local fora do `useCalendarWeek` (até 60 s de diferença das colunas após a meia-noite; não viola EARS) e `TaskCard.tsx:60` tem fallback `getTodayISO()` que o app não usa. Proposta: passar `today` por prop e um teste de arquitetura que proíba `getTodayISO()` fora do hook. Bom momento: F4 (novo seletor de data) | Arquitetura | Não |
| B14 | Gap G4 da validação da F1: falta um E2E que mude pelo modal o Dia de uma tarefa atrasada e confira que a marca some (a regra está provada no hook, `useTaskActions.test.ts:992`) | Teste E2E | Não |

Também vale considerar: o job E2E do CI e a tag/release v1.0.0 constam como
"não verificados/não criados" em `docs/RELEASE-NOTES-v1.0.0.md`. O último
commit (`3b33afc`, "found by CI") indica que o CI do E2E já rodou ao menos uma
vez.

## 7. Escopo fechado (não reabrir sem decisão explícita)

Fora do escopo do produto (PRD §6): login, sincronização, notificações,
projetos/tags/subtarefas, colaboração, relatórios, tela de Histórico, grade por
hora, desfazer, exportação/backup.
