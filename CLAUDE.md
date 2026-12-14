# TaskFlow — acordos de trabalho

Regras de processo que vieram da retrospectiva dos Epics 5–7
(`_bmad-output/implementation-artifacts/epic-5-retro-2026-09-19.md`), adaptadas
em 2026-12-14 ao processo TLC spec-driven (`.specs/`, decisão AD-012 em
`.specs/STATE.md`). Curtas de propósito: só o que a evidência mostrou que
faltou.

`_bmad-output/` é referência histórica do que já existe. Não crie stories nem
atualize o `sprint-status.yaml`; features novas vivem em
`.specs/features/<feature>/`.

## Entrega de tasks e rastreabilidade

- Ao entregar várias tasks que mexem nos mesmos arquivos, não junte tudo num
  commit sem rastro. Faça **um commit atômico por task ao fechá-la**. Marque a
  task como concluída no `tasks.md` (e a rastreabilidade do `spec.md`, quando
  houver) **no mesmo commit**, e só depois que o gate (a suíte de testes)
  passar.
- Cite a feature e a task no assunto do commit, em Conventional Commits:
  `feat(taskflow): … (<feature> T3)`. Sem isso não dá para atribuir diff,
  defeito ou churn a uma task na verificação (nos Epics 5–7, só 3 de 9 commits
  citaram a story e 6 stories ficaram sem diff próprio).
- Uma feature só é considerada concluída com
  `.specs/features/<feature>/validation.md` com veredito PASS e evidência
  `arquivo:linha`, escrito por um verificador independente de quem
  implementou.

## Fechar itens de retrospectiva e gaps de verificação

- Só feche um item (de retrospectiva, do backlog em `.specs/CODEBASE.md` ou um
  gap apontado no `validation.md`) como "obsoleto" se o **padrão de risco** que
  ele descreve foi eliminado. Não basta o código específico citado ter sumido.
  Exemplo: o item `epic-4-retro-item-18` previa "uma 4ª função de reindexação
  esquece a guarda"; as 3 funções citadas sumiram, mas o risco reapareceu no
  `applyRollover`. Ao fechar, registre a evidência (commit, arquivo ou teste).

## Ambiente

- Neste repositório o Vitest pode perder arquivos por timeout de worker (a pasta
  fica no OneDrive). Rode `npx vitest run --maxWorkers=1` e confira que a
  contagem de arquivos/testes é a esperada antes de considerar a suíte verde.
  Esse é o gate de cada task.
