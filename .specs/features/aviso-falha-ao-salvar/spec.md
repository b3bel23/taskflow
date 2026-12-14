# aviso-falha-ao-salvar Specification

**Status:** Aprovada (Isabel, 2026-12-14), executa depois da F5 · **Roadmap:** F6 · **Origem:** backlog B2 (`.specs/CODEBASE.md` §6, `deferred-work.md` Stories 1.3 e 4.1)

## Problem Statement

Quando o `localStorage` recusa uma gravação (cota cheia, modo privado
restritivo, armazenamento bloqueado), a v1 garante que nada muda (AD-004), mas
só avisa dentro do modal. Fora dele a falha é silenciosa:

- clicar no indicador de estado ou na tag de prioridade (`DayColumn.tsx:152-153` ignora o resultado);
- soltar um card arrastado: o card volta para a origem sem explicação (`WeekView.tsx:82` só usa o resultado para o foco);
- alternar o tema (`ThemeToggle.tsx:22`).

Para a pessoa, o clique "não funcionou", e ela não sabe que os dados estão em
risco. A proposta é um aviso rápido e discreto na tela, que não rouba o foco.

## Goals

- [ ] Toda falha de gravação causada por uma ação fora do modal gera um aviso visível e anunciado por leitor de tela, em 100% dos caminhos listados acima (provado por teste com `saveTasks`/`saveTheme` forçados a falhar).
- [ ] O aviso nunca aparece numa gravação bem-sucedida e nunca tira o foco do controle que a pessoa estava usando.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Falhas dentro do modal (criar, editar, excluir) | O modal já mostra o erro em linha com `role="alert"` (v1) |
| Falha do rollover | Já tem um aviso persistente com nova tentativa a cada 60 s (`WeekView.tsx:147-151`). É uma condição que dura, não um evento pontual, por isso continua como está |
| Botão "Tentar de novo" no aviso | Regra da v1: nada de retry silencioso. A pessoa repete a ação (suposição B3) |
| Fila ou histórico de avisos | Só um aviso por vez (suposição B2) |
| Avisos de sucesso ("Salvo!") | Não há necessidade. A própria mudança na tela já confirma |
| Diagnóstico de causa (cota, modo privado) | A mensagem do navegador vem em inglês e varia. Um texto neutro basta (suposição B5) |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| B1 Forma do aviso | "Toast": cartão pequeno no rodapé da tela, centralizado no desktop e com a largura toda no celular, por cima do conteúdo, com ícone de alerta, texto e botão "×" | Padrão conhecido. Não desloca o layout e funciona igual no layout da v1 e no da v2 | y |
| B2 Vários avisos seguidos | Só um aviso por vez. Uma nova falha substitui o texto e reinicia o tempo | Uma falha costuma se repetir (cota cheia), e empilhar avisos iguais polui a tela | y |
| B3 Ação no aviso | Sem "Tentar de novo". Só fechar | Mantém a regra da v1 (sem retry automático). Repetir o clique é a nova tentativa | y |
| B4 Duração | Some sozinho depois de 6 s. O tempo pausa enquanto o ponteiro está sobre o aviso ou o foco está dentro dele | Tempo suficiente para ler duas linhas. A pausa atende a WCAG 2.2.1 (tempo ajustável) | y |
| B5 Textos | Estado: "Não foi possível salvar o novo estado. Nada foi alterado." Prioridade: "Não foi possível salvar a nova prioridade. Nada foi alterado." Arraste: "Não foi possível mover a tarefa. Ela continua em Sexta-feira, 18/09." Tema: "Não foi possível salvar o tema. Nada foi alterado." | Diz o que falhou e garante que nada se perdeu. Não expõe a mensagem técnica do navegador | y |
| B6 Visual | Tokens da F2 se ela já tiver sido entregue (superfície, texto, borda e acento rosa #F472B6 no ícone). Se não, os tokens atuais da v1. Cantos de 16 px e sombra suave | Fica coerente com a identidade da v2 sem depender dela | y |
| B7 Ordem na roadmap | Pode ser implementada a qualquer momento. O ideal é depois da F2, para nascer com o visual novo | Independente das features da semana | y |

**Open questions:** none — B1 a B7 confirmadas pela Isabel em 2026-12-14.

---

## User Stories

### P1: Saber que uma ação rápida não foi salva ⭐ MVP

**User Story**: Como pessoa que usa os atalhos do card (estado, prioridade, arrastar) e o botão de tema, quero ser avisada quando a mudança não foi salva, para não achar que o app travou nem perder trabalho sem saber.

**Why P1**: É o único ponto em que o app falha em silêncio hoje.

**Acceptance Criteria**:

1. IF a gravação falha ao mudar o estado de uma tarefa pelo indicador THEN o app SHALL mostrar o aviso "Não foi possível salvar o novo estado. Nada foi alterado." `[AVISO-01]`
2. IF a gravação falha ao mudar a prioridade pela tag THEN o app SHALL mostrar o aviso "Não foi possível salvar a nova prioridade. Nada foi alterado." `[AVISO-02]`
3. IF a gravação falha ao soltar um card em outro dia (mouse ou teclado) THEN o app SHALL mostrar o aviso "Não foi possível mover a tarefa. Ela continua em <Dia, DD/MM>.", com o dia de origem no formato do cabeçalho da coluna. `[AVISO-03]`
4. IF a gravação falha ao alternar o tema THEN o app SHALL mostrar o aviso "Não foi possível salvar o tema. Nada foi alterado." `[AVISO-04]`
5. WHEN qualquer uma dessas ações grava com sucesso THEN o app SHALL não mostrar nenhum aviso. `[AVISO-05]`
6. WHEN o aviso aparece THEN o app SHALL anunciá-lo por leitor de tela (`role="alert"`) e SHALL manter o foco no elemento em que ele estava. `[AVISO-06]`
7. IF a gravação falha numa ação do modal ou no rollover THEN o app SHALL usar apenas o aviso que já existe nesses lugares, sem mostrar o toast. `[AVISO-07]`

**Independent Test**: Com `localStorage.setItem` forçado a lançar uma exceção (E2E), clicar no indicador de estado mostra o aviso de estado, o estado não muda e o foco continua no indicador.

---

### P1: Aviso que não atrapalha ⭐ MVP

**User Story**: Como pessoa usando teclado ou leitor de tela, quero que o aviso suma sozinho mas me dê tempo de ler e possa ser fechado, para ele não ficar no caminho.

**Why P1**: Um aviso que atrapalha a navegação seria pior que o silêncio atual.

**Acceptance Criteria**:

1. WHEN 6 s se passam desde que o aviso apareceu, sem o ponteiro sobre ele e sem foco dentro dele THEN o app SHALL remover o aviso. `[AVISO-08]`
2. WHILE o ponteiro está sobre o aviso ou o foco está dentro dele, o app SHALL pausar a contagem, e ela SHALL recomeçar do zero quando a condição acabar. `[AVISO-09]`
3. WHEN a pessoa ativa o botão "Fechar aviso" (×) THEN o app SHALL remover o aviso e SHALL devolver o foco ao elemento que tinha o foco antes de ele entrar no aviso. `[AVISO-10]`
4. WHEN a pessoa pressiona Esc com o foco dentro do aviso THEN o app SHALL remover o aviso e devolver o foco como em `[AVISO-10]`. `[AVISO-11]`
5. IF uma nova falha acontece com um aviso já visível THEN o app SHALL substituir o texto pelo da nova falha e reiniciar a contagem de 6 s, mantendo um único aviso na tela. `[AVISO-12]`
6. The aviso SHALL ter contraste de texto ≥ 4,5:1 nos temas claro e escuro. `[AVISO-13]`
7. WHILE `prefers-reduced-motion: reduce` está ativo, o aviso SHALL aparecer e sumir sem animação de deslocamento. `[AVISO-14]`

**Independent Test**: Com o relógio controlado (`page.clock`), forçar duas falhas seguidas mostra um único aviso com o segundo texto, que some 6 s depois da segunda falha. Com o foco no "×", o aviso não some.

---

## Edge Cases

- IF a gravação falha num arraste cancelado com Esc THEN o app SHALL não mostrar aviso, porque não houve tentativa de gravação. `[AVISO-15]`
- WHEN o aviso está visível e um modal é aberto THEN o aviso SHALL continuar acima do fundo escurecido do modal sem receber foco pelo Tab (o foco fica preso no modal), e SHALL seguir a contagem normal. `[AVISO-16]`

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| AVISO-01 | P1: Saber que não salvou | - | Pending |
| AVISO-02 | P1: Saber que não salvou | - | Pending |
| AVISO-03 | P1: Saber que não salvou | - | Pending |
| AVISO-04 | P1: Saber que não salvou | - | Pending |
| AVISO-05 | P1: Saber que não salvou | - | Pending |
| AVISO-06 | P1: Saber que não salvou | - | Pending |
| AVISO-07 | P1: Saber que não salvou | - | Pending |
| AVISO-08 | P1: Aviso que não atrapalha | - | Pending |
| AVISO-09 | P1: Aviso que não atrapalha | - | Pending |
| AVISO-10 | P1: Aviso que não atrapalha | - | Pending |
| AVISO-11 | P1: Aviso que não atrapalha | - | Pending |
| AVISO-12 | P1: Aviso que não atrapalha | - | Pending |
| AVISO-13 | P1: Aviso que não atrapalha | - | Pending |
| AVISO-14 | P1: Aviso que não atrapalha | - | Pending |
| AVISO-15 | Edge cases | - | Pending |
| AVISO-16 | Edge cases | - | Pending |

**Coverage:** 16 total, 0 mapped to tasks, 16 unmapped ⚠️ (esperado: a proposta ainda não foi aprovada)

### Implicit-requirement dimensions

Os pontos relevantes para este tamanho de feature: falha (AVISO-01..04, 07),
repetição e duplicação (AVISO-12) e transição de estado do aviso (AVISO-08..11).
As demais dimensões não se aplicam a este escopo.

---

## Success Criteria

- [ ] Nenhuma ação fora do modal falha em silêncio: cada caminho listado no Problem Statement tem um teste com a gravação forçada a falhar.
- [ ] O aviso pode ser percorrido e fechado só pelo teclado, sem perder a posição do foco.
