# ROADMAP — TaskFlow v2

**Objetivo:** deixar o app mais usável e bonito e mais parecido com um
calendário, sem perder o foco **semanal**, e permitir criar tarefas para datas
fora da semana atual. A referência visual é a tela "D".

**Regra geral:** tudo o que a v1 faz continua valendo: persistência atômica
(AD-004), migração de dados (AD-002), sincronização entre abas (AD-011),
acessibilidade por teclado (AD-006) e testes unitários e E2E. Cada feature passa
pelo ciclo completo do TLC (spec → validation.md).

## Decisões da v2 (Isabel, 2026-12-14)

| # | Pergunta | Decisão | Efeito |
|---|---|---|---|
| D1 | Modelo de semana | **Segunda a domingo**, com navegação ‹ › entre semanas e "Voltar para hoje" | Substitui a janela "hoje + 6" da AD-010 (nova AD no Design da F1) |
| D2 | Rollover × semanas passadas | **O rollover continua, e as tarefas que rolam ficam marcadas como atrasadas** ("atrasada desde DD/MM") | Guarda a data original no formato salvo: `schemaVersion` 3 com migração |
| D3 | Escopo do arraste | Entre os dias da semana visível **e** segurar o card sobre ‹ › troca a semana durante o arraste | É a feature de maior risco de acessibilidade e de E2E |
| D4 | Atalho "Sem data" | **Fica.** Tarefa sem data aparece numa seção própria "Sem data" | `Task.date` passa a aceitar `null` no formato salvo |

D2 e D4 mudam o formato salvo. **Suposição:** haverá uma única subida de
schema (v2 → v3, com os dois campos), feita na F1 (veja a spec dela) e não em
duas migrações separadas.

## Features (em ordem de execução)

| # | Feature (`.specs/features/…`) | Entrega | Depende de | Estado |
|---|---|---|---|---|
| F1 | `v2-semana-calendario` | Semana seg–dom, navegação ‹ ›, "Voltar para hoje", rótulo "21 – 27 set", contador "Semana X/Y", dias passados sem criação e sem drop, rollover com marca de atrasada, schema v3 | — | **Spec aprovada (2026-12-14). Design e tasks aguardando aprovação** |
| F2 | `v2-identidade-visual` | Fontes Bricolage Grotesque e Nunito, paletas clara e escura (abaixo), cantos de 16–24 px, sombras suaves, logo "TaskFlow." com ponto rosa, aviso "Salvo só neste navegador" compacto | — (pode rodar em paralelo com a F1) | A especificar |
| F3 | `v2-layout-semana` | Painel "Hoje" (data por extenso, "1 de 3 feitas · próxima às 14:30", anel de progresso, lista), grade 3x2 "Resto da semana" com cor pastel por dia, bolinha de prioridade e "Dia livre" | F1, F2 | A especificar |
| F4 | `v2-barra-de-criacao` | Barra de criação no topo (texto, botão de data com popover: Hoje / Amanhã / Próx. segunda / Sem data + calendário do mês, horário, prioridade, Adicionar, Enter salva). Seções "Mais adiante" (data depois da semana visível, "em 17 dias") e "Sem data". **O link "Ver no mês" não é exibido enquanto a F7 não existir** (Isabel, 2026-12-14) | F1, F3 | A especificar |
| F5 | `v2-arraste` | Arraste no layout novo (painel Hoje e grade), troca de semana segurando sobre ‹ ›, soltar em "Sem data", equivalente completo por teclado | F1, F3, F4 | A especificar |
| F6 | `aviso-falha-ao-salvar` | Aviso rápido na tela quando uma gravação falha fora do modal (backlog B2) | F5 (ordem definida pela Isabel) | **Spec aprovada (2026-12-14), B1–B7 confirmadas. Executa depois da F5** |
| F7 | `v2-visao-mes` | Visão de mês, destino do link "Ver no mês" | F4 | **Fora da v2** (Isabel, 2026-12-14) |

## Proposta de paleta escura (vai para a spec da F2)

Mesma família de cores, com superfícies violeta-escuras e os destaques
clareados. Calculei o contraste WCAG de cada par. Todos passam AA (≥ 4,5:1).
A verificação no navegador fica para a F2.

| Token | Claro (seu) | Escuro (proposta) | Contraste escuro |
|---|---|---|---|
| Fundo | #F6F4FF | #15121F | — |
| Superfície | #FFFFFF | #1F1B2E | — |
| Texto | #2A2540 | #F1EEFB | 16,1 sobre o fundo |
| Texto secundário | #6E6887 | #A8A2C0 | 6,9 sobre a superfície |
| Bordas | #ECE8FA | #2F2944 | — |
| Violeta (destaque) | #7C3AED | #A78BFA | 6,2 sobre a superfície |
| Rosa | #F472B6 | #F9A8D4 | 9,2 sobre a superfície |
| Prioridade Alta (fundo/texto) | #FFE4EC / #9D174D | #4A1D33 / #FBCFE8 | 10,0 |
| Prioridade Média | #FFF1D6 / #92400E | #45301A / #FDE68A | 10,0 |
| Prioridade Baixa | #DDF7EA / #166534 | #163A2A / #BBF7D0 | 10,4 |
| Sem prioridade | #EFEDF5 / #4C4566 | #2B2640 / #D4CFE6 | 9,5 |
| Dia: seg | #C7D2FE (texto #312E81) | #272A5C (texto #C7D2FE) | 9,0 |
| Dia: dom | #FBCFE8 (texto #831843) | #4C1D3D (texto #FBCFE8) | 9,8 |
| Dia: ter | #DDD6FE | #3B2F6B (texto #DDD6FE) | 8,4 |
| Dia: qua | #BAE6FD | #0C3A52 (texto #BAE6FD) | 9,1 |
| Dia: qui | #BBF7D0 | #14432B (texto #BBF7D0) | 9,3 |
| Dia: sex | #FED7AA | #4A2A12 (texto #FED7AA) | 9,5 |
| Dia: sáb | #FEF08A | #433D0F (texto #FEF08A) | 9,4 |

### Decisão da F2: cor por dia (Isabel, 2026-12-14)

> **Atualização (Isabel, 2026-12-14): segunda passa a ser #99F6E4 com texto
> #134E4A**, porque #C7D2FE ficava igual à terça (#DDD6FE). Conferir o
> contraste desse par (e da versão escura) na spec da F2. A tabela abaixo
> ainda mostra o valor anterior, como histórico.

Cada dia da semana tem uma cor fixa. O "hoje" é marcado pelo painel grande,
não pela cor. As cores definidas são segunda #C7D2FE com texto #312E81 e
domingo #FBCFE8 com texto #831843.

| Par (texto sobre fundo, tema claro) | Contraste | AA |
|---|---|---|
| seg #312E81 sobre #C7D2FE | 7,7 | ✅ |
| dom #831843 sobre #FBCFE8 | 7,0 | ✅ |
| *proposta* ter #4C1D95 sobre #DDD6FE | 7,9 | ✅ |
| *proposta* qua #075985 sobre #BAE6FD | 5,7 | ✅ |
| *proposta* qui #166534 sobre #BBF7D0 | 5,9 | ✅ |
| *proposta* sex #9A3412 sobre #FED7AA | 5,4 | ✅ |
| *proposta* sáb #854D0E sobre #FEF08A | 5,9 | ✅ |

Pontos em aberto para a spec da F2:

- **Texto dos outros dias:** a decisão dá um texto escuro próprio para segunda e domingo. As linhas "proposta" estendem o mesmo padrão para terça a sábado. Precisa ser confirmado na spec da F2.
- **Segunda × terça:** os fundos #C7D2FE e #DDD6FE quase não se distinguem (contraste de 1,1:1 entre eles), e os dois dias ficam lado a lado na grade. A cor não é o único sinal, porque o nome do dia aparece na etiqueta, mas vale revisar na F2.
- **Carregamento das fontes:** o padrão proposto é empacotar as fontes no build, sem chamar `fonts.googleapis.com` em tempo de execução, para manter o app offline e sem requisição a terceiros (AD-001).
- **Prioridade na grade:** a bolinha de prioridade só usa cor (limitação já aceita na v1). É preciso decidir se ela ganha um rótulo acessível.
- **"Voltar para hoje" desativado** (homologação da F1, Isabel, 2026-12-15): o estado desativado quase não se diferencia do ativo. A F2 deve dar a ele uma aparência claramente distinta, sem depender só de cor.

Observação para a spec da F4 (homologação da F1, Isabel, 2026-12-15):

- **Seletor "Dia" do modal:** hoje oferece só hoje..hoje+6 e a data atual da tarefa (T14 da F1). O seletor com calendário da F4 deve permitir qualquer data.
