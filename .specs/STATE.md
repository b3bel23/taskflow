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
- **Status**: active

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
- **Status**: active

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

## Handoff

- **Feature**: nenhuma em andamento (`.specs/` recém-criado; mapeamento em `.specs/CODEBASE.md`)
- **Phase / Task**: —
- **Completed**: mapeamento do código v1.0.0; baseline unitário verde (25 arquivos / 400 testes, `npx vitest run --maxWorkers=1`, 2026-12-14). E2E não rodado nesta sessão.
- **In-progress** (file:line): none
- **Next step**: Receber da Isabel a spec do redesign v2 (primeira feature do TLC) e rodar o Specify. O backlog do CODEBASE.md §6 fica para depois.
- **Blockers**: none
- **Uncommitted files**: none
- **Branch**: v2-redesign (igual a `main`, sem commits próprios)
