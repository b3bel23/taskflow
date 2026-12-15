# v2-semana-calendario Specification

**Status:** Aprovada (Isabel, 2026-12-14) · **Roadmap:** F1 · **Decisões:** D1, D2, D4 (`.specs/ROADMAP.md`, `context.md`)

> Convenção: os critérios usam EARS com as palavras-chave em inglês
> (WHEN / WHILE / IF … THEN / SHALL), que é o que o validador do TLC reconhece.
> O resto do texto está em português. "Semana visível" é a semana que está na
> tela. "Semana atual" é a semana que contém hoje.

## Problem Statement

Na v1 a tela mostra sempre "hoje + 6 dias". Não dá para ver nem planejar
semanas de calendário, nem criar tarefas além dessa janela. O rollover também
apaga a informação de que a tarefa estava atrasada. A v2 quer algo "tipo um
calendário" mantendo o foco semanal: semana de segunda a domingo, navegável, e
tarefas atrasadas visíveis como atrasadas. Esta feature é a fundação de domínio
da v2. As outras (layout, barra de criação, arraste) dependem do modelo de
semana e do formato salvo definidos aqui.

## Goals

- [ ] A tela mostra a semana de calendário (seg–dom) que contém hoje, e a pessoa navega para qualquer semana anterior ou seguinte e volta para hoje com um clique.
- [ ] Toda tarefa que o rollover traz para hoje mostra desde quando está atrasada, e essa informação sobrevive a recarregar a página e a sincronizar abas.
- [ ] Dados v1 e v2 existentes migram para o formato v3 sem perder nenhuma tarefa (provado por teste unitário e E2E).
- [ ] Nenhum comportamento da v1 regride: a suíte unitária e a E2E continuam verdes, com os testes ajustados apenas onde a regra mudou de propósito (janela → semana seg–dom).

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Layout "D" (painel Hoje, grade 3x2, cores por dia) | F3 `v2-layout-semana`. Aqui a semana continua em 7 colunas, agora seg → dom |
| Fontes, paleta nova, tema escuro novo | F2 `v2-identidade-visual` |
| Barra de criação, popover de data e calendário do mês | F4 `v2-barra-de-criacao` |
| Seções "Mais adiante" e "Sem data" (UI) | F4. Aqui só o formato salvo passa a aceitar tarefa sem data (suposição A10) |
| Trocar de semana segurando o card sobre ‹ › | F5 `v2-arraste` |
| Visão de mês / "Ver no mês" | F7, fora da v2 |
| Semana começando no domingo ou configurável | Decisão D1: segunda fixa |
| Guardar a semana visível entre recarregamentos | Suposição A5 |
| Aviso de falha de gravação fora do modal | F6, proposta separada |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| A1 Início da semana | Segunda-feira, fixo. Se hoje é domingo, a semana atual é a segunda anterior até hoje | Decisão D1 | y |
| A2 Formato do rótulo do intervalo | Mesmo mês: "21 – 27 set". Meses diferentes: "28 set – 4 out". Anos diferentes: "28 dez 2026 – 3 jan 2027". Meses abreviados em minúsculas, sem ponto | Bate com a tela D. Só mostra o ano quando ele é necessário para desambiguar | y |
| A3 Virada de dia vendo outra semana | Se a pessoa está na semana atual quando a semana vira (domingo → segunda), a tela acompanha para a nova semana atual. Se está vendo outra semana, a tela fica onde está | Não tira a pessoa do que ela está consultando, e mantém a v1 (a tela "anda sozinha") para quem está em hoje | y |
| A4 "Voltar para hoje" na semana atual | Fica visível, mas desabilitado (`aria-disabled="true"`, sem efeito) | O cabeçalho não muda de posição, e o estado indica onde a pessoa está | y |
| A5 Persistência da navegação | Não é salva. Recarregar ou abrir o app sempre mostra a semana atual. Cada aba navega de forma independente | Estado de visualização, não dado. Evita uma terceira chave de storage | y |
| A6 Limite de navegação | Nenhum, para trás ou para frente | Não há motivo de produto para limitar. As datas são ISO locais (AD-009) | y |
| A7 Escopo do contador "Semana X/Y" | Y = tarefas **com data** dentro da semana visível. X = as concluídas entre elas. Tarefas sem data não entram. As que rolaram contam no dia de hoje | É o que a tela D sugere ("4/9" da semana). Tarefa sem data não pertence a semana nenhuma | y |
| A8 Ciclo de vida da marca "atrasada" | O rollover grava a data original. Se a tarefa já tinha marca, mantém a mais antiga. A marca some quando a tarefa é concluída ou quando a pessoa muda a data (modal ou arraste). Editar título, horário, prioridade ou mudar o estado para "Em andamento" mantém a marca | "Atrasada desde" mede quanto tempo a tarefa está pendente. Concluir ou reagendar de propósito encerra o atraso | y |
| A9 Texto da marca | "Atrasada desde 12/12", ou "Atrasada desde 28/12/2025" quando o ano difere do ano de hoje. Nome acessível igual ao texto visível | Formato DD/MM, que o app já usa nos cabeçalhos | y |
| A10 Subida de schema | Uma única subida para `schemaVersion: 3`, feita nesta feature, com dois campos novos: a data original do atraso e a data que pode ser nula (tarefa "Sem data", D4). A UI de "Sem data" fica para a F4 | Uma migração em vez de duas. As tarefas sem data já nascem respeitadas pelo rollover e pelo contador | y |
| A11 Dias passados | Dias antes de hoje (na semana atual e em semanas passadas) não oferecem "+ Adicionar tarefa" e não aceitam soltar. As tarefas existentes neles (só as concluídas, por causa do rollover) continuam editáveis: estado, prioridade, edição e exclusão | Criar ou mover para o passado faria a tarefa rolar na hora (D2), ou ficaria concluída no passado sem sentido. Proibir é mais claro | y |
| A12 Data no modal, até a F4 | O seletor de Dia do modal lista hoje e os 6 dias seguintes (como na v1). Ao editar uma tarefa com data fora dessa lista (passada ou futura), a data atual dela aparece como primeira opção, selecionada | Corrige a lacuna conhecida da v1 (select sem a data da tarefa). O seletor completo vem com o popover da F4 | y |
| A13 Aba antiga da v1.0 aberta durante o deploy | Risco aceito: a aba antiga não lê v3 (ignora a sincronização, como já faz com dado ilegível). Se a pessoa alterar algo nela, ela grava v2 com a lista velha, e a aba nova adota essa lista. Mitigação: as release notes pedem para recarregar as abas abertas | O código da v1.0 já publicado não pode ser alterado. A janela de risco é curta e exige mexer na aba velha | y |
| A14 Layout nesta feature | 7 colunas seg → dom, com o visual atual. O cabeçalho ganha ‹ rótulo ›, "Voltar para hoje" e o contador | Entrega uma fatia demonstrável sem esperar a F2/F3 | y |

**Open questions:** none — tudo resolvido. A1 a A14 foram confirmadas pela Isabel em 2026-12-14. A A3 foi confirmada com a regra: na virada da semana, se a pessoa está vendo a semana atual, a tela avança sozinha; se está vendo outra semana, fica onde está, e "Voltar para hoje" leva para a semana atual.

---

## User Stories

### P1: Semana de calendário seg–dom ⭐ MVP

**User Story**: Como pessoa que organiza a própria semana, quero ver a semana de segunda a domingo que contém hoje, para planejar com a mesma referência de um calendário.

**Why P1**: É o modelo de semana em que todas as outras features da v2 se apoiam (D1).

**Acceptance Criteria**:

1. WHEN o app abre THEN o app SHALL mostrar os 7 dias da semana atual, de segunda a domingo, nessa ordem, cada um com o nome do dia e a data "DD/MM". `[SEM-01]`
2. WHEN hoje é domingo THEN o app SHALL mostrar a semana que vai da segunda-feira anterior até hoje, com hoje na última posição. `[SEM-02]`
3. WHILE a semana visível é a semana atual, o app SHALL destacar o dia de hoje com a mesma marcação de "hoje" da v1. `[SEM-03]`
4. WHILE a semana visível não é a semana atual, o app SHALL não destacar nenhum dia como hoje. `[SEM-04]`
5. WHEN a semana visível começa e termina no mesmo mês THEN o cabeçalho SHALL mostrar o intervalo no formato "21 – 27 set". `[SEM-05]`
6. WHEN a semana visível cruza dois meses do mesmo ano THEN o cabeçalho SHALL mostrar o intervalo no formato "28 set – 4 out". `[SEM-06]`
7. WHEN a semana visível cruza dois anos THEN o cabeçalho SHALL mostrar o intervalo no formato "28 dez 2026 – 3 jan 2027". `[SEM-07]`
8. WHEN a data local muda dentro da mesma semana com o app aberto THEN o app SHALL mover o destaque de hoje para o novo dia em até 60 s. `[SEM-08]`
9. WHILE a semana visível é a semana atual, WHEN a data local passa de domingo para segunda com o app aberto THEN o app SHALL mostrar a nova semana atual em até 60 s. `[SEM-09]`
10. WHILE a semana visível não é a semana atual, WHEN a data local passa de domingo para segunda THEN o app SHALL manter a semana visível inalterada. `[SEM-10]`
11. The app SHALL calcular os dias da semana em horário local, sem deslocamento de dia em fusos negativos nem na mudança de horário de verão. `[SEM-11]`

**Independent Test**: Com o relógio fixo numa quarta-feira (E2E com `page.clock`), as colunas vão de segunda a domingo, a quarta está destacada e o cabeçalho mostra o intervalo correto. Com o relógio num domingo, a última coluna é hoje. Avançar o relógio de domingo 23:59 para segunda 00:01 mostra a semana seguinte.

---

### P1: Navegar entre semanas ⭐ MVP

**User Story**: Como pessoa que planeja com antecedência, quero ir para a semana anterior ou a seguinte e voltar para hoje, para ver e criar tarefas em qualquer semana.

**Why P1**: Atende o objetivo de "criar tarefas para datas fora da semana atual" sem esperar a F4: basta navegar até a semana e usar "+ Adicionar tarefa".

**Acceptance Criteria**:

1. WHEN a pessoa ativa o controle "Semana anterior" (‹) THEN o app SHALL mostrar a semana seg–dom imediatamente anterior à semana visível. `[NAV-01]`
2. WHEN a pessoa ativa o controle "Próxima semana" (›) THEN o app SHALL mostrar a semana seg–dom imediatamente seguinte à semana visível. `[NAV-02]`
3. WHEN a pessoa ativa "Voltar para hoje" fora da semana atual THEN o app SHALL mostrar a semana atual. `[NAV-03]`
4. WHILE a semana visível é a semana atual, o controle "Voltar para hoje" SHALL ficar visível com `aria-disabled="true"`, e ativá-lo SHALL não mudar nada. `[NAV-04]`
5. The app SHALL expor os três controles com os nomes acessíveis "Semana anterior", "Próxima semana" e "Voltar para hoje", alcançáveis por Tab e ativáveis por Enter e Espaço. `[NAV-05]`
6. WHEN a semana visível muda por navegação THEN o app SHALL anunciar numa região `aria-live="polite"` o texto "Semana de 28 set a 4 out", com o intervalo da nova semana no formato do cabeçalho. `[NAV-06]`
7. WHEN o app é aberto ou recarregado THEN o app SHALL mostrar a semana atual, independentemente da semana vista antes. `[NAV-07]`
8. WHEN a pessoa ativa "+ Adicionar tarefa" num dia de hoje em diante de qualquer semana visível THEN o modal SHALL criar a tarefa com a data desse dia, e ela SHALL aparecer nesse dia. `[NAV-08]`
9. The app SHALL permitir navegar sem limite para semanas anteriores e seguintes. `[NAV-09]`
10. WHEN outra aba grava tarefas THEN esta aba SHALL adotar as tarefas gravadas e manter a semana visível em que estava. `[NAV-10]`

**Independent Test**: Partindo da semana atual, › duas vezes leva duas semanas à frente. Criar uma tarefa numa quinta dessa semana, voltar para hoje e avançar de novo mostra a tarefa na quinta. Recarregar volta para a semana atual. Tudo isso funciona só com o teclado.

---

### P1: Tarefas atrasadas marcadas e formato v3 ⭐ MVP

**User Story**: Como pessoa que deixa tarefas para trás, quero que as tarefas atrasadas continuem vindo para hoje mas mostrem desde quando estão atrasadas, para eu saber o que está acumulando.

**Why P1**: Decisão D2. Exige o formato salvo v3, do qual todas as features seguintes dependem.

**Acceptance Criteria**:

1. WHEN o rollover move uma tarefa não concluída de uma data passada para hoje THEN o app SHALL gravar na tarefa a data de onde ela saiu, na mesma gravação em lote que move a tarefa. `[ATR-01]`
2. IF a tarefa que o rollover move já tem uma data de atraso gravada THEN o app SHALL manter essa data, a mais antiga, sem sobrescrever. `[ATR-02]`
3. WHILE uma tarefa tem data de atraso gravada, o card SHALL mostrar o texto "Atrasada desde DD/MM", ou "Atrasada desde DD/MM/AAAA" quando o ano da data de atraso difere do ano de hoje. `[ATR-03]`
4. WHEN a pessoa muda o estado de uma tarefa atrasada para Concluída THEN o app SHALL remover a data de atraso na mesma gravação. `[ATR-04]`
5. WHEN a pessoa muda a data de uma tarefa atrasada (pelo modal ou arrastando) THEN o app SHALL remover a data de atraso na mesma gravação. `[ATR-05]`
6. WHEN a pessoa edita título, horário ou prioridade de uma tarefa atrasada, ou muda o estado dela para Em andamento THEN o app SHALL manter a data de atraso. `[ATR-06]`
7. The app SHALL manter tarefas concluídas na data delas, sem rollover, mesmo quando a data é passada (regra da v1). `[ATR-07]`
8. WHEN uma tarefa concluída com data passada volta para um estado não concluído THEN o app SHALL movê-la para hoje com "Atrasada desde" igual à data em que ela estava. `[ATR-08]`
9. IF a gravação do rollover falha THEN o app SHALL deixar todas as tarefas como estavam, sem mover nenhuma e sem gravar nenhuma marca (regra AD-004 da v1). `[ATR-09]`
10. WHEN o app carrega dados em `schemaVersion: 2` THEN o app SHALL convertê-los para `schemaVersion: 3`, mantendo todas as tarefas e campos, sem marca de atraso, e SHALL regravar em v3. `[DADOS-01]`
11. WHEN o app carrega dados em `schemaVersion: 1` THEN o app SHALL convertê-los para `schemaVersion: 3` sem perder nenhuma tarefa, com as mesmas datas que a migração v1 → v2 da v1 produziria. `[DADOS-02]`
12. IF o `schemaVersion` não é 1, 2 nem 3, ou algum item é ilegível THEN o app SHALL começar vazio com o aviso de falha de carregamento da v1, sem lançar exceção. `[DADOS-03]`
13. IF um item v3 tem data de atraso que não é uma data ISO válida de calendário ou que não é anterior à data da tarefa THEN o app SHALL tratar o conjunto como ilegível, pelo mesmo caminho do critério `[DADOS-03]`. `[DADOS-04]`
14. WHEN dados v3 contêm uma tarefa sem data THEN o app SHALL carregá-la sem erro, mantê-la gravada, deixá-la fora de qualquer semana e do contador, e nunca aplicar rollover a ela. `[DADOS-05]`
15. WHEN outra aba grava dados v3 THEN esta aba SHALL adotar as tarefas com as marcas de atraso. `[DADOS-06]`

**Independent Test**: Gravar no storage uma tarefa pendente de três dias atrás (fixture v2) e abrir o app: ela aparece hoje com "Atrasada desde DD/MM" e o storage fica em v3. Concluir a tarefa remove a marca. Recarregar mantém o estado. Com o storage forçado a falhar, nada se move.

---

### P2: Contador da semana

**User Story**: Como pessoa que acompanha o progresso, quero ver quantas tarefas da semana visível já concluí, para ter noção do andamento.

**Why P2**: Faz parte do cabeçalho da tela D, mas a semana funciona sem ele.

**Acceptance Criteria**:

1. The cabeçalho SHALL mostrar "Semana X/Y", em que Y é o número de tarefas com data dentro da semana visível e X é quantas delas estão concluídas. `[CONT-01]`
2. The contador SHALL ter o nome acessível "X de Y tarefas concluídas nesta semana". `[CONT-02]`
3. WHEN uma tarefa da semana visível é criada, excluída, movida para dentro ou para fora da semana, ou muda de estado THEN o contador SHALL refletir a mudança na mesma renderização. `[CONT-03]`
4. WHEN a semana visível não tem nenhuma tarefa THEN o contador SHALL mostrar "Semana 0/0". `[CONT-04]`

**Independent Test**: Numa semana com 3 tarefas, 1 delas concluída, o contador mostra "Semana 1/3". Concluir outra mostra "Semana 2/3". Navegar para uma semana vazia mostra "Semana 0/0".

---

### P2: Dias passados só para consulta

**User Story**: Como pessoa que consulta semanas anteriores, quero ver o que concluí nos dias passados sem conseguir agendar nada no passado por engano.

**Why P2**: Evita estados sem sentido (criar no passado faria a tarefa rolar na hora), mas não bloqueia o núcleo da feature.

**Acceptance Criteria**:

1. WHILE um dia visível é anterior a hoje, a coluna desse dia SHALL não oferecer o botão "+ Adicionar tarefa". `[PAS-01]`
2. IF a pessoa solta um card, por mouse ou teclado, num dia anterior a hoje THEN o app SHALL não mudar a data da tarefa, e o card SHALL voltar ao dia de origem. `[PAS-02]`
3. WHILE um arraste por teclado está ativo, as setas SHALL pular os dias anteriores a hoje ao escolher o destino. `[PAS-03]`
4. WHILE um dia visível é anterior a hoje, as tarefas existentes nele SHALL continuar permitindo mudar estado e prioridade, editar e excluir. `[PAS-04]`
5. WHEN a pessoa abre a edição de uma tarefa cuja data não está entre hoje e hoje+6 THEN o seletor de Dia do modal SHALL mostrar a data atual da tarefa como primeira opção, selecionada, seguida de hoje e dos 6 dias seguintes. `[PAS-05]`

**Independent Test**: Na semana atual com hoje numa quarta, segunda e terça não têm "+ Adicionar tarefa", e soltar um card na terça não muda nada. Numa semana passada, uma tarefa concluída pode ser excluída.

---

## Edge Cases

- WHEN a semana atual contém 29/02 de um ano bissexto THEN o app SHALL mostrar 29/02 entre 28/02 e 01/03. `[EDGE-01]`
- WHEN a mudança de horário de verão acontece dentro da semana visível THEN o app SHALL continuar mostrando exatamente 7 dias distintos, de segunda a domingo. `[EDGE-02]`
- IF o relógio da máquina volta no tempo (ajuste manual) para uma semana anterior THEN o app SHALL tratar a nova data local como hoje na próxima checagem (até 60 s), sem mover tarefas para o futuro. `[EDGE-03]`
- WHEN duas abas estão em semanas visíveis diferentes THEN cada aba SHALL manter a própria semana visível ao sincronizar as tarefas. `[EDGE-04]`
- IF um modal aberto antes da virada do dia salva uma data que ficou no passado THEN o app SHALL salvar a tarefa e o rollover SHALL trazê-la para hoje com "Atrasada desde" igual à data salva. É o que a v1 já faz (o rollover roda a cada mudança de tarefas, `WeekView.tsx:98-106`), agora com a marca. `[EDGE-05]`

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| SEM-01 | P1: Semana seg–dom | T1, T15, T17, T22 | Implementing |
| SEM-02 | P1: Semana seg–dom | T1, T17 | Implementing |
| SEM-03 | P1: Semana seg–dom | T15, T17 | Implementing |
| SEM-04 | P1: Semana seg–dom | T15, T17 | Implementing |
| SEM-05 | P1: Semana seg–dom | T1, T17 | Implementing |
| SEM-06 | P1: Semana seg–dom | T1, T17 | Implementing |
| SEM-07 | P1: Semana seg–dom | T1, T17 | Implementing |
| SEM-08 | P1: Semana seg–dom | T8, T17 | Implementing |
| SEM-09 | P1: Semana seg–dom | T2, T8, T17 | Implementing |
| SEM-10 | P1: Semana seg–dom | T2, T8, T17 | Implementing |
| SEM-11 | P1: Semana seg–dom | T1, T17 | Implementing |
| NAV-01 | P1: Navegar entre semanas | T8, T11, T17 | Implementing |
| NAV-02 | P1: Navegar entre semanas | T8, T11, T17 | Implementing |
| NAV-03 | P1: Navegar entre semanas | T8, T11, T17 | Implementing |
| NAV-04 | P1: Navegar entre semanas | T9, T17 | Implementing |
| NAV-05 | P1: Navegar entre semanas | T9, T17, T22 | Implementing |
| NAV-06 | P1: Navegar entre semanas | T9, T17 | Implementing |
| NAV-07 | P1: Navegar entre semanas | T8, T17 | Implementing |
| NAV-08 | P1: Navegar entre semanas | T15, T20 | Implementing |
| NAV-09 | P1: Navegar entre semanas | T8, T17 | Implementing |
| NAV-10 | P1: Navegar entre semanas | T15, T18 | Implementing |
| ATR-01 | P1: Atrasadas e v3 | T5, T18 | Implementing |
| ATR-02 | P1: Atrasadas e v3 | T5 | Implementing |
| ATR-03 | P1: Atrasadas e v3 | T1, T12, T18 | Implementing |
| ATR-04 | P1: Atrasadas e v3 | T7, T18 | Implementing |
| ATR-05 | P1: Atrasadas e v3 | T6, T19 | Implementing |
| ATR-06 | P1: Atrasadas e v3 | T7, T20 | Implementing |
| ATR-07 | P1: Atrasadas e v3 | T5 | Implementing |
| ATR-08 | P1: Atrasadas e v3 | T5, T20 | Implementing |
| ATR-09 | P1: Atrasadas e v3 | T7, T21 | Implementing |
| DADOS-01 | P1: Atrasadas e v3 | T4, T18 | Implementing |
| DADOS-02 | P1: Atrasadas e v3 | T4, T18 | Implementing |
| DADOS-03 | P1: Atrasadas e v3 | T4, T18 | Implementing |
| DADOS-04 | P1: Atrasadas e v3 | T4, T21 | Implementing |
| DADOS-05 | P1: Atrasadas e v3 | T3, T4, T5, T6, T18 | Implementing |
| DADOS-06 | P1: Atrasadas e v3 | T4, T18 | Implementing |
| CONT-01 | P2: Contador | T6, T10, T17 | Implementing |
| CONT-02 | P2: Contador | T10, T17 | Implementing |
| CONT-03 | P2: Contador | T11, T17 | Implementing |
| CONT-04 | P2: Contador | T10, T17 | Implementing |
| PAS-01 | P2: Dias passados | T13, T20 | Implementing |
| PAS-02 | P2: Dias passados | T13, T15, T19 | Implementing |
| PAS-03 | P2: Dias passados | T15, T19 | Implementing |
| PAS-04 | P2: Dias passados | T13, T20 | Implementing |
| PAS-05 | P2: Dias passados | T14, T20 | Implementing |
| EDGE-01 | Edge cases | T1, T17 | Implementing |
| EDGE-02 | Edge cases | T1, T17 | Implementing |
| EDGE-03 | Edge cases | T2, T8, T17 | Implementing |
| EDGE-04 | Edge cases | T15, T18 | Implementing |
| EDGE-05 | Edge cases | T21 | Implementing |

**Coverage:** 50 total, 50 mapped to tasks, 0 unmapped

### Implicit-requirement dimensions sweep

| Dimension | Resolução |
| --------- | --------- |
| Input validation & bounds | DADOS-03, DADOS-04 (data de atraso válida e anterior à data). Navegação sem limite (NAV-09, A6) |
| Failure / partial-failure states | ATR-09 (rollover atômico). DADOS-03 (carga ilegível). O aviso de falha fora do modal fica na F6 |
| Idempotency / retry / duplicate handling | ATR-02 (rollover repetido não sobrescreve a marca). A migração regrava v3 uma vez e um v3 relido não migra de novo (DADOS-01) |
| Auth boundaries & rate limits | N/A porque o app não tem autenticação nem servidor (AD-001) |
| Concurrency / ordering | NAV-10, DADOS-06, EDGE-04 (sincronização entre abas). A13 (aba v1.0 antiga: risco aceito) |
| Data lifecycle / expiry | ATR-04/05 (fim da marca). ATR-07 (concluídas preservadas). DADOS-05 (sem data preservada) |
| Observability | N/A porque é um app só no cliente, sem telemetria nem logs (AD-001). O efeito visível é o próprio estado na tela |
| External-dependency failure | N/A porque esta feature não usa serviço externo. As fontes ficam na F2 |
| State-transition integrity | ATR-04, ATR-06, ATR-08 (transições de estado × marca). PAS-01..03 (dias passados não recebem tarefas) |

---

## Success Criteria

- [ ] Todos os 50 critérios acima têm um teste (unitário ou E2E) que verifica o resultado definido na spec, e o Verifier dá PASS.
- [ ] `npx vitest run --maxWorkers=1` verde, com a contagem de arquivos e testes ≥ o baseline (25 / 400) mais os testes novos. Os 60 E2E da v1 estão verdes ou foram ajustados de propósito, com cada ajuste citando o critério que mudou a regra.
- [ ] Uma fixture v1 e uma v2 reais (`e2e/helpers.ts`) migram para v3 sem perder nenhuma tarefa.
- [ ] Toda a navegação de semana e a criação numa semana futura funcionam só pelo teclado.
