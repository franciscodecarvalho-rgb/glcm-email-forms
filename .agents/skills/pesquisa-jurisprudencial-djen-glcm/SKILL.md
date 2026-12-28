---
name: pesquisa-jurisprudencial-djen-glcm
description: >-
  Motor de pesquisa jurisprudencial GLCM via APIs públicas DJEN (PJe) e DataJud (CNJ):
  consulta por tribunal, parte, termo ou número CNJ, classificação de tema/desfecho e
  validação obrigatória Módulo 97. Use ao buscar precedentes ou atualizar o Radar GLCM.
---

# Pesquisa Jurisprudencial GLCM (DJEN + DataJud)

Este fluxo substitui buscas manuais ou raspagens frágeis por consultas estruturadas às APIs públicas oficiais do Judiciário brasileiro, integradas à regra probatória de [`validacao-juridica-glcm`](../validacao-juridica-glcm/SKILL.md).

## 1. Fontes Oficiais do Motor

1. **DJEN (Diário de Justiça Eletrônico Nacional — PJe):**
   - Endpoint: `https://comunicaapi.pje.jus.br/api/v1/comunicacao`
   - Filtros principais: `siglaTribunal` (ex.: `TRT5`, `TRT1`, `TRT2`, `TRT20`, `TRF1`, `TRF3`), `nomeParte`, `texto`, `dataDisponibilizacaoInicio`, `dataDisponibilizacaoFim`.
   - Ideal para: publicações recentes, intimações, acórdãos e varredura por parte/réu (`PETROLEO BRASILEIRO`, `BRASKEM`, `PETROS`).
2. **DataJud (API Pública CNJ):**
   - Endpoint: `https://api-publica.datajud.cnj.jus.br/api_publica_<tribunal>/_search`
   - Autenticação: cabeçalho `Authorization: ApiKey ...` (variável `DATAJUD_API_KEY` no servidor/ambiente).
   - Ideal para: consulta por `numeroProcesso` (20 dígitos sem máscara), órgão julgador, classe, assuntos e últimos movimentos.

## 2. Regras Inegociáveis de Retorno

- **Validação CNJ Módulo 97:** 100% dos processos retornados devem ser verificados pelo algoritmo Módulo 97 (`DD = 98 - (base % 97)`). Descartar ou sinalizar qualquer número inválido.
- **Segregação de Titularidade:** nunca rotular precedentes públicos encontrados no DJEN/DataJud como ações da carteira de clientes da GLCM.
- **Classificação Conservadora de Desfecho:** `Procedente`, `Parcial`, `Improcedente` ou `Em tramitação` (quando apenas despacho/intimação sem dispositivo decisório).

## 3. Execução no Projeto GLCM

- **Via CLI local:** `node scripts/radar-jurisprudencia.mjs --tribunal TRT5 --parte "PETROLEO BRASILEIRO" --texto "5.811"`
- **Via Portal Web:** Edge Function `radar-jurisprudencia` (exige usuário autenticado no Supabase) consumida pelo componente `BuscaJurisprudencialCard` em `/ValidacaoRadar`.
- **Critério de Parada:** Exit Code 0 nos testes (`npm run test`), build limpo (`npm run build`) e validação CNJ aprovada.
