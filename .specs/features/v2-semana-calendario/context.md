# v2-semana-calendario Context

**Gathered:** 2026-12-14
**Spec:** `.specs/features/v2-semana-calendario/spec.md`
**Status:** Aguardando aprovação da spec

---

## Feature Boundary

O que esta feature entrega:

- semana de calendário seg–dom, com navegação ‹ › e "Voltar para hoje";
- rótulo do intervalo e contador "Semana X/Y" no cabeçalho;
- marca "Atrasada desde" nas tarefas que o rollover traz para hoje;
- formato salvo v3 (data de atraso e data opcional), com migração a partir de v1 e v2;
- dias passados só para consulta.

Fica no layout de 7 colunas da v1. O visual novo vem na F2 e na F3.

---

## Implementation Decisions

### Modelo de semana (D1)

- Segunda a domingo, com navegação entre semanas e "Voltar para hoje". Substitui a janela "hoje + 6" (AD-010). A nova AD será registrada no Design.

### Rollover × semanas passadas (D2)

- O rollover continua igual ao da v1 (não concluídas com data passada vão para hoje).
- A tarefa que rola guarda e mostra a data de onde veio ("Atrasada desde"). Isso exige `schemaVersion` 3.
- Consequência: em semanas passadas só aparecem tarefas concluídas.

### Tarefas sem data (D4, efeito nesta feature)

- O atalho "Sem data" fica (UI na F4). Esta feature só prepara o formato salvo e as regras de domínio: uma tarefa sem data não rola, não conta no contador e não aparece em semana nenhuma.

### Agent's Discretion

- Nomes de campos, formato interno do envelope v3 e a forma de calcular a semana ficam para o Design, respeitando a AD-009 (datas ISO locais).

### Declined / Undiscussed Gray Areas → Assumptions

- Formato do rótulo, comportamento na virada de semana vendo outra semana, "Voltar para hoje" desabilitado, navegação não persistida, ciclo de vida da marca, dias passados e o risco da aba v1.0 antiga estão em `spec.md` → Assumptions (A2–A14), aguardando confirmação.

---

## Specific References

- Tela de referência "D": cabeçalho com ‹ "21 – 27 set" ›, "Voltar para hoje" e "Semana 4/9".

---

## Deferred Ideas

- D3 (segurar o card sobre ‹ › troca de semana) → F5 `v2-arraste`.
- Link "Ver no mês" → F7 `v2-visao-mes`.
