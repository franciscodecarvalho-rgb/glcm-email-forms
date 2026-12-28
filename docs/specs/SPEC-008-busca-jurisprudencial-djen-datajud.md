# SPEC-008 — Busca Jurisprudencial ao Vivo (DJEN + DataJud)

## Objetivo
Incorporar ao projeto GLCM o motor de busca jurisprudencial (DJEN PJe e DataJud CNJ) com validação determinística de números CNJ (Módulo 97), tanto em CLI local (`scripts/radar-jurisprudencia.mjs`) quanto via Edge Function autenticada (`radar-jurisprudencia`) consumida no módulo `Validação Radar`.

## Escopo
1. **Skills locais** em `.agents/skills/`:
   - `validacao-juridica-glcm` (Regra de Ouro Probatória + `validar_cnj_mod97.py`);
   - `pesquisa-jurisprudencial-djen-glcm` (fluxo DJEN + DataJud).
2. **CLI local:** `scripts/radar-jurisprudencia.mjs` com suporte a DJEN, DataJud e `--self-test`.
3. **Edge Function:** `supabase/functions/radar-jurisprudencia/index.ts`:
   - Exige usuário autenticado (`Authorization: Bearer <token>` via `userClient.auth.getUser()`).
   - Suporta `fonte`: `"djen"` ou `"datajud"`.
   - Valida 100% dos números CNJ retornados via Módulo 97 e classifica `tema` e `desfecho`.
   - Nunca expõe chaves privadas ou stacktraces.
4. **Frontend:** `src/components/radar/BuscaJurisprudencialCard.tsx` integrado em `src/pages/ValidacaoRadar.tsx`, mantendo linguagem 100% não técnica e preservando as métricas e testes existentes.

## Critérios de Aceitação
- `node scripts/radar-jurisprudencia.mjs --self-test` retorna Exit Code 0.
- `npm run test` e `npm run build` passam com Exit Code 0.
- Nenhuma migration antiga ou tabela existente é alterada.
- Nenhum deploy remoto é executado sem autorização explícita.
