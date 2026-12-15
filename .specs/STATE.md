# STATE

## Decisions

> Decisões de projeto vigentes no TaskFlow v1.0.0. AD-001 a AD-011 **herdam**
> decisões que já estavam no código e na arquitetura BMAD
> (`_bmad-output/planning-artifacts/architecture/.../ARCHITECTURE-SPINE.md`).
> A coluna "Origem" dá o id BMAD (`AD-n`, sem zeros), que é o que os comentários
> do código citam. Uma feature nova que contrarie uma delas precisa registrar
> uma nova AD que a substitua.

### AD-001
- **Decision**: O app roda 100% no navegador: sem backend, sem API, sem autenticação, para uma única pessoa usuária.
- **Reason**: Escopo de organização pessoal; nenhuma infraestrutura para operar.
- **Trade-off**: Sem sincronização entre dispositivos, sem backup, sem colaboração.
- **Scope**: Todo o app. Origem: BMAD AD-1.
- **Date**: 2026-09-10
- **Status**: active

### AD-002
- **Decision**: Persistência em `localStorage` com duas chaves independentes: `taskflow:tasks` (envelope `{ schemaVersion: 2, tasks }`) e `taskflow:theme` (string crua). Um `schemaVersion` desconhecido ou dado ilegível faz o app começar vazio com aviso; a v1 migra para a v2 na leitura.
- **Reason**: Zero infraestrutura (AD-001), e a versão do envelope permite evoluir o formato sem perder dados.
- **Trade-off**: Tudo é síncrono, limitado à cota do navegador e preso a um navegador/computador. Mudar o formato exige migração e um `schemaVersion` novo.
- **Scope**: `src/storage/`, `src/types/`. Origem: BMAD AD-2, Story 5.1.
- **Date**: 2026-09-10 (v2: 2026-09-18)
- **Status**: superseded by AD-014

### AD-003
- **Decision**: O risco de perda de dados é mitigado por um aviso permanente na tela, sem exportação nem backup.
- **Reason**: Decisão de produto para manter o escopo mínimo.
- **Trade-off**: Quem limpar o navegador perde tudo.
- **Scope**: `PersistenceNotice`, escopo de produto. Origem: BMAD AD-3.
- **Date**: 2026-09-10
- **Status**: active

### AD-004
- **Decision**: Toda mutação de tarefa ou de tema passa por um hook de ação (`useTaskActions`/`useThemeActions`) que monta o próximo array, chama `saveTasks`/`saveTheme` e só faz `dispatch` se a gravação retornar `{ ok: true }`. As ações nunca lançam exceção: o resultado é `{ ok, error }`. Única exceção: `sync`, que adota o que outra aba já gravou.
- **Reason**: Se a gravação falhar, a tela e o storage continuam iguais.
- **Trade-off**: Cada mutação regrava o array inteiro. O reducer é só um "aplicador" e o `dispatch` cru continua exposto no Context (veja a lacuna no CODEBASE.md).
- **Scope**: `src/state/`, `src/storage/`. Origem: BMAD AD-4.
- **Date**: 2026-09-10
- **Status**: active

### AD-005
- **Decision**: O estado é React nativo (`useReducer` + Context), sem biblioteca de estado. O estilo é CSS Modules mais tokens em custom properties (`src/styles/tokens.css`).
- **Reason**: É o que basta para o tamanho do app e evita dependências.
- **Trade-off**: Sem devtools nem middleware. Estado global novo exige um Provider novo.
- **Scope**: `src/state/`, `src/components/`, `src/styles/`. Origem: BMAD AD-5/AD-9.
- **Date**: 2026-09-10
- **Status**: active

### AD-006
- **Decision**: O arraste usa `@dnd-kit/core` (`DndContext` único em `WeekView`, cada `DayColumn` é um alvo soltável) com coordenadas de teclado próprias (`weekKeyboardCoordinates`). Toda ação de arraste tem equivalente completo por teclado e pelo modal.
- **Reason**: Acessibilidade. O `sortableKeyboardCoordinates` não movia cards montados só com `useDraggable`.
- **Trade-off**: Código próprio de geometria de colunas (7, 4 ou 1 por linha) para manter. Os anúncios de leitor de tela ainda são os padrões da lib, em inglês.
- **Scope**: `src/components/WeekView/`, `DayColumn`, `TaskCard`. Origem: BMAD AD-6 (revisado na v1.0).
- **Date**: 2026-09-21
- **Status**: active

### AD-007
- **Decision**: Dentro de um dia, a ordem é: tarefas sem horário primeiro, depois as com horário em ordem crescente; `order` só desempata. A prioridade é só visual. `order` é sequencial 0..n-1 por `date`, e toda renumeração passa por `closeOrderGap`, a única implementação.
- **Reason**: Decisão de produto de 2026-09-18. Ter uma única implementação de renumeração evita a reincidência de `order` duplicado vista na retro dos Epics 5–7.
- **Trade-off**: Não existe reordenação manual dentro do dia.
- **Scope**: `src/state/selectors.ts`, `applyRollover.ts`, `useTaskActions.ts`, `tasksStorage.ts` (migração). Origem: BMAD AD-7 revisado / FR-6.
- **Date**: 2026-09-18
- **Status**: active

### AD-008
- **Decision**: Só `src/storage/` acessa `localStorage`, e só `src/state/ThemeContext.tsx` escreve `data-theme`/`dataset` no elemento raiz. As duas regras são verificadas por `src/architecture.test.ts`, que analisa a AST com o compilador do TypeScript.
- **Reason**: Limites de camada que não dependem de alguém lembrar deles na revisão.
- **Trade-off**: O detector não pega acesso indireto e dinâmico; esse limite está documentado no próprio teste.
- **Scope**: `src/` inteiro. Origem: BMAD AD-8/AD-9.
- **Date**: 2026-09-21
- **Status**: active

### AD-009
- **Decision**: Datas são strings ISO `YYYY-MM-DD` em horário **local**, convertidas só por `toISODate`/`parseISODateLocal` (`src/constants/week.ts`), nunca por `toISOString()` ou `new Date(iso)`. Horários são `HH:mm`, validados por `isValidTime`, que vale tanto na leitura quanto na escrita.
- **Reason**: Evita o erro de "um dia a menos" em fusos negativos. Se a escrita aceitasse algo que a leitura recusa, o próximo carregamento descartaria todas as tarefas.
- **Trade-off**: Não há suporte a fuso explícito. As datas seguem o relógio local do navegador.
- **Scope**: `src/constants/week.ts`, `src/storage/`, `src/state/`. Origem: BMAD AD-10 + hardening v1.0.
- **Date**: 2026-09-21
- **Status**: active

### AD-010
- **Decision**: A semana é uma janela dinâmica `hoje..hoje+6`, recalculada por um timer de cerca de 60 s em `WeekView`. Rollover: toda tarefa não concluída com data passada vai direto para hoje, numa única gravação em lote; tarefas concluídas nunca rolam e não são apagadas.
- **Reason**: Decisão de produto (sprint-change-proposal de 2026-09-18).
- **Trade-off**: Tarefas concluídas fora da janela ficam invisíveis, porque não há tela de Histórico.
- **Scope**: `WeekView`, `src/state/applyRollover.ts`. Origem: BMAD AD-10/AD-11.
- **Date**: 2026-09-18
- **Status**: superseded by AD-013

### AD-011
- **Decision**: As abas se sincronizam pelo evento `storage`: a aba relê via `loadTasks`/`loadTheme` e só adota o valor se ele for legível. Se duas abas editam o mesmo item, vale a última gravação.
- **Reason**: Sem isso, uma aba sobrescrevia em silêncio o que a outra tinha salvo.
- **Trade-off**: Não há merge nem detecção de conflito.
- **Scope**: `src/storage/`, `TaskContext`, `ThemeContext`. Origem: retro e1-23 (hardening v1.0).
- **Date**: 2026-09-21
- **Status**: active

### AD-012
- **Decision**: A partir de 2026-12-14 o processo de evolução é o TLC spec-driven (`.specs/`). `_bmad-output/` fica congelado como referência histórica do que já existe e não recebe stories novas nem atualizações do `sprint-status.yaml`.
- **Reason**: Pedido da Isabel. O TLC dá rastreabilidade por task com gates automáticos.
- **Trade-off**: Duas fontes de documentação coexistem. O CLAUDE.md foi reescrito em termos de task e `validation.md`, mantendo as regras da retro (commit por task, suíte com `--maxWorkers=1`, fechamento de itens só com o padrão de risco eliminado).
- **Scope**: Processo de todas as features novas.
- **Date**: 2026-12-14
- **Status**: active

### AD-013
- **Decision**: A semana exibida é a semana de calendário **segunda a domingo**, navegável sem limite (‹ ›, "Voltar para hoje"). A semana visível é estado de tela, nunca persistido. O dono do relógio (`today`, checado a cada ~60 s) é um único hook (`useCalendarWeek`). Se a pessoa estava na semana atual, a tela acompanha a virada; se não, fica onde está. O rollover continua: tarefas não concluídas com data passada vão direto para hoje, numa única gravação, e guardam a data de onde saíram (`overdueSince`, a mais antiga). A marca some ao concluir ou ao mudar a data de propósito. Dias anteriores a hoje não recebem tarefas (sem criação nem drop).
- **Reason**: Decisões D1 e D2 da v2 (Isabel, 2026-12-14). A v2 quer ser "tipo um calendário" sem perder o foco semanal, e saber desde quando uma tarefa está atrasada.
- **Trade-off**: Na sexta, só sábado e domingo ficam à frente na tela. Para planejar além, é preciso navegar. Semanas passadas só mostram tarefas concluídas.
- **Scope**: `src/constants/week.ts`, `src/state/` (rollover, selectors, `useCalendarWeek`), `WeekView`, `DayColumn`, `Header`. Feature `v2-semana-calendario`.
- **Date**: 2026-12-14
- **Status**: active

### AD-014
- **Decision**: O envelope de `taskflow:tasks` passa a ser `{ schemaVersion: 3, tasks }`, com `Task.date: string | null` (null = "Sem data") e `Task.overdueSince: string | null` (só com data, e anterior a ela). A leitura migra v1 → v2 → v3 e v2 → v3 e regrava v3. Um `schemaVersion` desconhecido ou dado ilegível faz o app começar vazio com aviso. A chave `taskflow:theme` não muda.
- **Reason**: D2 e D4 exigem os dois campos. Uma única subida evita duas migrações (A10).
- **Trade-off**: Uma aba antiga da v1.0 não lê v3 e, se usada, pode gravar v2 por cima (risco A13 aceito). Toda leitura de `task.date` precisa tratar `null`.
- **Scope**: `src/storage/tasksStorage.ts`, `src/types/`, todo código que lê `Task.date`. Substitui a AD-002 (mantém o resto dela: duas chaves independentes e começar vazio com aviso).
- **Date**: 2026-12-14
- **Status**: active

## Handoff

- **Feature**: `.specs/features/v2-semana-calendario/` (F1 da v2): **concluída**, `validation.md` PASS no ciclo 2 (50/50 requisitos, 26 de 27 mutantes mortos nos dois ciclos; o único sobrevivente, M10, morre no ciclo 2)
- **Phase / Task**: Execute concluído (T1–T22) + correções da validação 1 (`c9fd696` ATR-05 pelo modal, `338d796` CONT-03 entrada na semana)
- **Completed**: suítes em `338d796`: unit 29 arquivos / 545 testes; build OK; E2E 114/114 (local com `PW_CHANNEL=chrome`: o Chromium do Playwright não baixa na rede com interceptação TLS). Homologação visual da Isabel em 2026-12-15 (10 passos OK)
- **In-progress** (file:line): none
- **Next step**: decidir a próxima feature (F2 `v2-identidade-visual` pode começar; F3 depende de F1 e F2). Notas da homologação para F2 e F4 no ROADMAP; dívidas B12–B14 no CODEBASE
- **Blockers**: nenhum. Nenhum push feito: push/PR da `v2-redesign` exige autorização explícita (o CI roda o E2E com o Chromium do Playwright)
- **Uncommitted files**: none
- **Branch**: v2-redesign
