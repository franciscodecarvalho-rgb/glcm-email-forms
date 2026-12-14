-- =====================================================================
-- Migration DataLake 2.0: Coluna UF em datalake_v2.pessoas e filtro p_ufs nas RPCs V2
-- Destino: Supabase Histórico (pcquefluiltrvwjpndvw)
-- =====================================================================

begin;

-- 1. Coluna UF normalizada em datalake_v2.pessoas
ALTER TABLE datalake_v2.pessoas
  ADD COLUMN IF NOT EXISTS uf char(2);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_v2_pessoas_uf'
      AND conrelid = 'datalake_v2.pessoas'::regclass
  ) THEN
    ALTER TABLE datalake_v2.pessoas
      ADD CONSTRAINT chk_v2_pessoas_uf
      CHECK (
        uf IS NULL OR uf IN (
          'AC','AL','AP','AM','BA','CE','DF','ES','GO',
          'MA','MT','MS','MG','PA','PB','PR','PE','PI',
          'RJ','RN','RS','RO','RR','SC','SP','SE','TO'
        )
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_v2_pessoas_uf ON datalake_v2.pessoas(uf);

-- 2. View consolidada de lançamentos inclui pessoa_uf ao final (compatível com CREATE OR REPLACE VIEW)
CREATE OR REPLACE VIEW datalake_v2.vw_lancamentos AS
SELECT
  c.id AS contracheque_id,
  p.id AS pessoa_id,
  p.nome AS pessoa_nome,
  p.cpf AS pessoa_cpf,
  e.id AS empresa_id,
  e.nome AS empresa_nome,
  e.cnpj AS empresa_cnpj,
  v.matricula,
  v.cargo,
  c.competencia,
  to_char(c.competencia, 'MM/YYYY') AS competencia_exibicao,
  c.tipo_folha,
  i.id AS item_id,
  r.id AS rubrica_id,
  r.codigo AS rubrica_codigo,
  r.descricao AS rubrica_descricao,
  r.tipo AS rubrica_tipo,
  i.valor_centavos,
  (i.valor_centavos / 100.0)::numeric(12,2) AS valor,
  i.referencia,
  i.ordem,
  p.uf::text AS pessoa_uf
FROM datalake_v2.itens_contracheque i
JOIN datalake_v2.contracheques c ON c.id = i.contracheque_id
JOIN datalake_v2.vinculos v ON v.id = c.vinculo_id
JOIN datalake_v2.pessoas p ON p.id = v.pessoa_id
JOIN datalake_v2.empresas e ON e.id = v.empresa_id
JOIN datalake_v2.rubricas r ON r.id = i.rubrica_id;

-- 3. Remove assinaturas antigas para evitar ambiguidade de sobrecarga no PostgREST
DROP FUNCTION IF EXISTS public.relatorio_v2_lancamentos_pessoa(text,jsonb,jsonb,text[],text,text,integer,integer);
DROP FUNCTION IF EXISTS public.relatorio_v2_lancamentos_pessoa(text,jsonb,jsonb,text[],text,text,integer,integer,text[]);
DROP FUNCTION IF EXISTS public.relatorio_v2_resumo_pessoas(jsonb,jsonb,text[],text,text,integer,integer,text);
DROP FUNCTION IF EXISTS public.relatorio_v2_resumo_pessoas(jsonb,jsonb,text[],text,text,integer,integer,text,text[]);
DROP FUNCTION IF EXISTS public.relatorio_v2_total_geral(jsonb,jsonb,text[],text,text);
DROP FUNCTION IF EXISTS public.relatorio_v2_total_geral(jsonb,jsonb,text[],text,text,text[]);
DROP FUNCTION IF EXISTS public.relatorio_v2_totais_tema(jsonb,jsonb,text[],text,text);
DROP FUNCTION IF EXISTS public.relatorio_v2_totais_tema(jsonb,jsonb,text[],text,text,text[]);
DROP FUNCTION IF EXISTS public.relatorio_v2_por_empresa(jsonb,jsonb,text[],text,text,integer,integer);
DROP FUNCTION IF EXISTS public.relatorio_v2_por_empresa(jsonb,jsonb,text[],text,text,integer,integer,text[]);
DROP FUNCTION IF EXISTS public.relatorio_v2_rubricas(jsonb,jsonb,text[],text,text,integer,integer);
DROP FUNCTION IF EXISTS public.relatorio_v2_rubricas(jsonb,jsonb,text[],text,text,integer,integer,text[]);

-- 4. relatorio_v2_lancamentos_pessoa
CREATE OR REPLACE FUNCTION public.relatorio_v2_lancamentos_pessoa(
  p_pessoa_id text,
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_limit integer DEFAULT 1000,
  p_offset integer DEFAULT 0,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (
  item_id uuid,
  contracheque_id uuid,
  competencia text,
  comp_data date,
  empresa text,
  codigo text,
  descricao text,
  tipo text,
  valor numeric,
  temas text[]
) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, datalake_v2
SET statement_timeout = '60s' AS $$
  WITH pessoa_alvo AS (
    SELECT id AS pessoa_id
    FROM datalake_v2.pessoas
    WHERE (
      (p_pessoa_id LIKE 'registro:%' AND id::text = substring(p_pessoa_id from 10))
      OR (p_pessoa_id LIKE 'cpf:%' AND cpf = substring(p_pessoa_id from 5))
      OR id::text = p_pessoa_id
    )
    AND (
      p_ufs IS NULL
      OR array_length(p_ufs, 1) IS NULL
      OR (uf IS NOT NULL AND uf::text = ANY(p_ufs))
      OR (uf IS NULL AND '__SEM_UF__' = ANY(p_ufs))
    )
    LIMIT 1
  ),
  t AS (
    SELECT e->>'tema' AS tema,
           ARRAY(SELECT public.normalizar_termo_tema(x) FROM jsonb_array_elements_text(e->'termos') x) AS termos
    FROM jsonb_array_elements(COALESCE(p_temas, '[]'::jsonb)) e
  ),
  t_termos_todos AS (
    SELECT DISTINCT u AS termo FROM t, unnest(t.termos) u WHERE u <> ''
  ),
  r AS (
    SELECT e->>'codigo' AS codigo, e->>'descricao' AS descricao,
           e->>'tipo' AS tipo, e->>'empresa' AS empresa
    FROM jsonb_array_elements(COALESCE(p_rubricas, '[]'::jsonb)) e
  )
  SELECT
    i.id AS item_id,
    c.id AS contracheque_id,
    c.competencia::text AS competencia,
    c.competencia AS comp_data,
    COALESCE(NULLIF(btrim(e.nome), ''), '(sem empresa/modelo)') AS empresa,
    rub.codigo,
    rub.descricao,
    rub.tipo,
    (i.valor_centavos / 100.0)::numeric(12,2) AS valor,
    ARRAY(
      SELECT t.tema FROM t
      WHERE EXISTS (
        SELECT 1 FROM unnest(t.termos) u
        WHERE u <> '' AND rub.descricao_normalizada LIKE '%' || public.escapar_like_literal(u) || '%' ESCAPE E'\\'
      )
    ) AS temas
  FROM pessoa_alvo pa
  JOIN datalake_v2.vinculos v ON v.pessoa_id = pa.pessoa_id
  JOIN datalake_v2.contracheques c ON c.vinculo_id = v.id
  JOIN datalake_v2.empresas e ON e.id = v.empresa_id
  JOIN datalake_v2.itens_contracheque i ON i.contracheque_id = c.id
  JOIN datalake_v2.rubricas rub ON rub.id = i.rubrica_id
  WHERE i.valor_centavos > 0
    AND rub.tipo IN ('provento', 'desconto')
    AND (p_empresas IS NULL OR array_length(p_empresas, 1) IS NULL OR e.id::text = ANY(p_empresas) OR e.nome = ANY(p_empresas))
    AND (public.competencia_para_data(p_de) IS NULL OR c.competencia >= public.competencia_para_data(p_de))
    AND (public.competencia_para_data(p_ate) IS NULL OR c.competencia <= public.competencia_para_data(p_ate))
    AND (
      NOT EXISTS (SELECT 1 FROM t_termos_todos)
      OR EXISTS (
        SELECT 1 FROM t_termos_todos tt
        WHERE rub.descricao_normalizada LIKE '%' || public.escapar_like_literal(tt.termo) || '%' ESCAPE E'\\'
      )
    )
    AND (
      (SELECT count(*) FROM r) = 0
      OR EXISTS (
        SELECT 1 FROM r
        WHERE r.codigo IS NOT DISTINCT FROM rub.codigo
          AND r.descricao IS NOT DISTINCT FROM rub.descricao
          AND r.tipo IS NOT DISTINCT FROM rub.tipo
      )
    )
  ORDER BY c.competencia DESC, rub.descricao ASC
  LIMIT GREATEST(COALESCE(p_limit, 1000), 1)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

-- 5. relatorio_v2_resumo_pessoas
CREATE OR REPLACE FUNCTION public.relatorio_v2_resumo_pessoas(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_busca_cliente text DEFAULT NULL,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (
  resumo jsonb,
  linhas jsonb
) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, datalake_v2
SET statement_timeout = '60s' AS $$
  WITH t AS (
    SELECT e->>'tema' AS tema,
           ARRAY(SELECT public.normalizar_termo_tema(x) FROM jsonb_array_elements_text(e->'termos') x) AS termos
    FROM jsonb_array_elements(COALESCE(p_temas, '[]'::jsonb)) e
  ),
  t_termos_todos AS (
    SELECT DISTINCT u AS termo FROM t, unnest(t.termos) u WHERE u <> ''
  ),
  r AS (
    SELECT e->>'codigo' AS codigo, e->>'descricao' AS descricao,
           e->>'tipo' AS tipo, e->>'empresa' AS empresa
    FROM jsonb_array_elements(COALESCE(p_rubricas, '[]'::jsonb)) e
  ),
  rubricas_por_tema AS (
    SELECT DISTINCT ON (rub.id) rub.id, rub.tipo
    FROM t_termos_todos tt
    CROSS JOIN LATERAL (
      SELECT r_in.id, r_in.tipo
      FROM datalake_v2.rubricas r_in
      WHERE r_in.tipo IN ('provento', 'desconto')
        AND r_in.descricao_normalizada LIKE '%' || public.escapar_like_literal(tt.termo) || '%' ESCAPE E'\\'
    ) rub
  ),
  rubricas_sem_tema AS (
    SELECT r_in.id, r_in.tipo
    FROM datalake_v2.rubricas r_in
    WHERE r_in.tipo IN ('provento', 'desconto')
      AND NOT EXISTS (SELECT 1 FROM t_termos_todos)
  ),
  rubricas_candidatas AS (
    SELECT * FROM rubricas_por_tema
    UNION ALL
    SELECT * FROM rubricas_sem_tema
  ),
  rubricas_alvo AS MATERIALIZED (
    SELECT rc.id, rc.tipo
    FROM rubricas_candidatas rc
    WHERE (SELECT count(*) FROM r) = 0
       OR EXISTS (
         SELECT 1 FROM r
         JOIN datalake_v2.rubricas rk ON rk.id = rc.id
         WHERE r.codigo IS NOT DISTINCT FROM rk.codigo
           AND r.descricao IS NOT DISTINCT FROM rk.descricao
           AND r.tipo IS NOT DISTINCT FROM rk.tipo
       )
  ),
  pessoas_filtradas AS (
    SELECT p.id, p.nome, p.cpf, p.uf
    FROM datalake_v2.pessoas p
    WHERE (
      p_busca_cliente IS NULL
      OR btrim(p_busca_cliente) = ''
      OR p.nome ILIKE '%' || public.escapar_like_literal(p_busca_cliente) || '%'
      OR (p.cpf IS NOT NULL AND p.cpf LIKE '%' || public.normalizar_cpf_digitos(p_busca_cliente) || '%')
    )
    AND (
      p_ufs IS NULL
      OR array_length(p_ufs, 1) IS NULL
      OR (p.uf IS NOT NULL AND p.uf::text = ANY(p_ufs))
      OR (p.uf IS NULL AND '__SEM_UF__' = ANY(p_ufs))
    )
  ),
  itens_f AS (
    SELECT
      v.pessoa_id,
      e.nome AS empresa,
      c.competencia AS comp_data,
      i.id AS item_id,
      (i.valor_centavos / 100.0)::numeric(12,2) AS valor,
      ra.tipo
    FROM pessoas_filtradas pf
    JOIN datalake_v2.vinculos v ON v.pessoa_id = pf.id
    JOIN datalake_v2.contracheques c ON c.vinculo_id = v.id
    JOIN datalake_v2.empresas e ON e.id = v.empresa_id
    JOIN datalake_v2.itens_contracheque i ON i.contracheque_id = c.id
    JOIN rubricas_alvo ra ON ra.id = i.rubrica_id
    WHERE i.valor_centavos > 0
      AND (p_empresas IS NULL OR array_length(p_empresas, 1) IS NULL OR e.id::text = ANY(p_empresas) OR e.nome = ANY(p_empresas))
      AND (public.competencia_para_data(p_de) IS NULL OR c.competencia >= public.competencia_para_data(p_de))
      AND (public.competencia_para_data(p_ate) IS NULL OR c.competencia <= public.competencia_para_data(p_ate))
  ),
  agg AS (
    SELECT
      f.pessoa_id,
      COALESCE(min(NULLIF(btrim(f.empresa), '')), '(sem empresa/modelo)') AS empresa,
      count(DISTINCT f.comp_data) AS competencias,
      0::bigint AS casos,
      count(DISTINCT f.item_id) AS itens,
      COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0)::numeric(12,2) AS proventos,
      COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0)::numeric(12,2) AS descontos
    FROM itens_f f
    GROUP BY f.pessoa_id
  ),
  pagina AS (
    SELECT
      CASE WHEN public.cpf_valido(p.cpf) THEN 'cpf:' || public.normalizar_cpf_digitos(p.cpf) ELSE 'registro:' || p.id::text END AS pessoa_id,
      CASE WHEN public.cpf_valido(p.cpf) THEN 'cpf' ELSE 'caso_sem_cpf' END AS pessoa_identificacao,
      p.nome AS pessoa_nome,
      CASE WHEN public.cpf_valido(p.cpf) THEN public.normalizar_cpf_digitos(p.cpf) END AS pessoa_cpf,
      p.uf::text AS pessoa_uf,
      a.empresa,
      a.competencias,
      ARRAY(SELECT t.tema FROM t) AS temas,
      a.casos,
      a.itens,
      a.proventos,
      a.descontos,
      count(*) OVER () AS total_linhas
    FROM agg a
    JOIN datalake_v2.pessoas p ON p.id = a.pessoa_id
    ORDER BY a.proventos DESC, p.nome NULLS LAST
    LIMIT GREATEST(COALESCE(p_limit, 50), 1)
    OFFSET GREATEST(COALESCE(p_offset, 0), 0)
  )
  SELECT
    (
      SELECT jsonb_build_object(
        'itens', count(DISTINCT f.item_id),
        'pessoas', count(DISTINCT f.pessoa_id),
        'pessoas_sem_cpf', count(DISTINCT f.pessoa_id) FILTER (WHERE p.cpf IS NULL OR NOT public.cpf_valido(p.cpf)),
        'casos', 0,
        'empresas', count(DISTINCT f.empresa),
        'proventos', COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0),
        'descontos', COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0)
      )
      FROM itens_f f
      JOIN datalake_v2.pessoas p ON p.id = f.pessoa_id
    ) AS resumo,
    COALESCE(
      (SELECT jsonb_agg(to_jsonb(pg)) FROM pagina pg),
      '[]'::jsonb
    ) AS linhas;
$$;

-- 6. relatorio_v2_total_geral
CREATE OR REPLACE FUNCTION public.relatorio_v2_total_geral(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (
  total_proventos numeric,
  total_descontos numeric,
  total_liquido numeric,
  total_itens bigint,
  total_pessoas bigint,
  total_contracheques bigint,
  total_empresas bigint
) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, datalake_v2
SET statement_timeout = '60s' AS $$
  WITH r AS (
    SELECT * FROM public.relatorio_v2_resumo_pessoas(p_temas, p_rubricas, p_empresas, p_de, p_ate, 1, 0, NULL, p_ufs)
  )
  SELECT
    COALESCE((r.resumo->>'proventos')::numeric, 0) AS total_proventos,
    COALESCE((r.resumo->>'descontos')::numeric, 0) AS total_descontos,
    (COALESCE((r.resumo->>'proventos')::numeric, 0) - COALESCE((r.resumo->>'descontos')::numeric, 0)) AS total_liquido,
    COALESCE((r.resumo->>'itens')::bigint, 0) AS total_itens,
    COALESCE((r.resumo->>'pessoas')::bigint, 0) AS total_pessoas,
    0::bigint AS total_contracheques,
    COALESCE((r.resumo->>'empresas')::bigint, 0) AS total_empresas
  FROM r;
$$;

-- 7. relatorio_v2_totais_tema
CREATE OR REPLACE FUNCTION public.relatorio_v2_totais_tema(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (
  tema text,
  total_proventos numeric,
  total_descontos numeric,
  total_liquido numeric,
  total_itens bigint,
  total_pessoas bigint,
  total_contracheques bigint,
  total_empresas bigint
) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, datalake_v2
SET statement_timeout = '60s' AS $$
  WITH temas_parsed AS (
    SELECT e->>'tema' AS tema,
           ARRAY(SELECT public.normalizar_termo_tema(x) FROM jsonb_array_elements_text(e->'termos') x) AS termos
    FROM jsonb_array_elements(COALESCE(p_temas, '[]'::jsonb)) e
  )
  SELECT
    tp.tema,
    COALESCE(g.total_proventos, 0)::numeric AS total_proventos,
    COALESCE(g.total_descontos, 0)::numeric AS total_descontos,
    COALESCE(g.total_liquido, 0)::numeric AS total_liquido,
    COALESCE(g.total_itens, 0)::bigint AS total_itens,
    COALESCE(g.total_pessoas, 0)::bigint AS total_pessoas,
    0::bigint AS total_contracheques,
    COALESCE(g.total_empresas, 0)::bigint AS total_empresas
  FROM temas_parsed tp
  CROSS JOIN LATERAL (
    SELECT * FROM public.relatorio_v2_total_geral(
      jsonb_build_array(jsonb_build_object('tema', tp.tema, 'termos', to_jsonb(tp.termos))),
      p_rubricas,
      p_empresas,
      p_de,
      p_ate,
      p_ufs
    )
  ) g;
$$;

-- 8. relatorio_v2_por_empresa
CREATE OR REPLACE FUNCTION public.relatorio_v2_por_empresa(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (
  empresa_id text,
  empresa_nome text,
  pessoas bigint,
  itens bigint,
  proventos numeric,
  descontos numeric,
  total_linhas bigint
) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, datalake_v2
SET statement_timeout = '60s' AS $$
  WITH t AS (
    SELECT e->>'tema' AS tema,
           ARRAY(SELECT public.normalizar_termo_tema(x) FROM jsonb_array_elements_text(e->'termos') x) AS termos
    FROM jsonb_array_elements(COALESCE(p_temas, '[]'::jsonb)) e
  ),
  t_termos_todos AS (
    SELECT DISTINCT u AS termo FROM t, unnest(t.termos) u WHERE u <> ''
  ),
  r AS (
    SELECT e->>'codigo' AS codigo, e->>'descricao' AS descricao,
           e->>'tipo' AS tipo, e->>'empresa' AS empresa
    FROM jsonb_array_elements(COALESCE(p_rubricas, '[]'::jsonb)) e
  ),
  rubricas_por_tema AS (
    SELECT DISTINCT ON (rub.id) rub.id, rub.tipo
    FROM t_termos_todos tt
    CROSS JOIN LATERAL (
      SELECT r_in.id, r_in.tipo
      FROM datalake_v2.rubricas r_in
      WHERE r_in.tipo IN ('provento', 'desconto')
        AND r_in.descricao_normalizada LIKE '%' || public.escapar_like_literal(tt.termo) || '%' ESCAPE E'\\'
    ) rub
  ),
  rubricas_sem_tema AS (
    SELECT r_in.id, r_in.tipo
    FROM datalake_v2.rubricas r_in
    WHERE r_in.tipo IN ('provento', 'desconto')
      AND NOT EXISTS (SELECT 1 FROM t_termos_todos)
  ),
  rubricas_candidatas AS (
    SELECT * FROM rubricas_por_tema
    UNION ALL
    SELECT * FROM rubricas_sem_tema
  ),
  rubricas_alvo AS MATERIALIZED (
    SELECT rc.id, rc.tipo
    FROM rubricas_candidatas rc
    WHERE (SELECT count(*) FROM r) = 0
       OR EXISTS (
         SELECT 1 FROM r
         JOIN datalake_v2.rubricas rk ON rk.id = rc.id
         WHERE r.codigo IS NOT DISTINCT FROM rk.codigo
           AND r.descricao IS NOT DISTINCT FROM rk.descricao
           AND r.tipo IS NOT DISTINCT FROM rk.tipo
       )
  ),
  itens_f AS (
    SELECT
      v.pessoa_id,
      e.id::text AS empresa_id,
      COALESCE(NULLIF(btrim(e.nome), ''), '(sem empresa/modelo)') AS empresa_nome,
      i.id AS item_id,
      (i.valor_centavos / 100.0)::numeric(12,2) AS valor,
      ra.tipo
    FROM rubricas_alvo ra
    JOIN datalake_v2.itens_contracheque i ON i.rubrica_id = ra.id
    JOIN datalake_v2.contracheques c ON c.id = i.contracheque_id
    JOIN datalake_v2.vinculos v ON v.id = c.vinculo_id
    JOIN datalake_v2.pessoas p ON p.id = v.pessoa_id
    JOIN datalake_v2.empresas e ON e.id = v.empresa_id
    WHERE i.valor_centavos > 0
      AND (p_empresas IS NULL OR array_length(p_empresas, 1) IS NULL OR e.id::text = ANY(p_empresas) OR e.nome = ANY(p_empresas))
      AND (public.competencia_para_data(p_de) IS NULL OR c.competencia >= public.competencia_para_data(p_de))
      AND (public.competencia_para_data(p_ate) IS NULL OR c.competencia <= public.competencia_para_data(p_ate))
      AND (
        p_ufs IS NULL
        OR array_length(p_ufs, 1) IS NULL
        OR (p.uf IS NOT NULL AND p.uf::text = ANY(p_ufs))
        OR (p.uf IS NULL AND '__SEM_UF__' = ANY(p_ufs))
      )
  ),
  agg AS (
    SELECT
      f.empresa_id,
      f.empresa_nome,
      count(DISTINCT f.pessoa_id) AS pessoas,
      count(DISTINCT f.item_id) AS itens,
      COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0)::numeric(12,2) AS proventos,
      COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0)::numeric(12,2) AS descontos
    FROM itens_f f
    GROUP BY f.empresa_id, f.empresa_nome
  )
  SELECT
    a.empresa_id,
    a.empresa_nome,
    a.pessoas,
    a.itens,
    a.proventos,
    a.descontos,
    count(*) OVER () AS total_linhas
  FROM agg a
  ORDER BY a.proventos DESC, a.empresa_nome
  LIMIT GREATEST(COALESCE(p_limit, 50), 1)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

-- 9. relatorio_v2_rubricas
CREATE OR REPLACE FUNCTION public.relatorio_v2_rubricas(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (
  codigo text,
  descricao text,
  tipo text,
  empresa_id text,
  empresa text,
  itens bigint,
  proventos numeric,
  descontos numeric,
  total_linhas bigint
) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public, datalake_v2
SET statement_timeout = '60s' AS $$
  WITH t AS (
    SELECT e->>'tema' AS tema,
           ARRAY(SELECT public.normalizar_termo_tema(x) FROM jsonb_array_elements_text(e->'termos') x) AS termos
    FROM jsonb_array_elements(COALESCE(p_temas, '[]'::jsonb)) e
  ),
  t_termos_todos AS (
    SELECT DISTINCT u AS termo FROM t, unnest(t.termos) u WHERE u <> ''
  ),
  r AS (
    SELECT e->>'codigo' AS codigo, e->>'descricao' AS descricao,
           e->>'tipo' AS tipo, e->>'empresa' AS empresa
    FROM jsonb_array_elements(COALESCE(p_rubricas, '[]'::jsonb)) e
  ),
  rubricas_por_tema AS (
    SELECT DISTINCT ON (rub.id) rub.id, rub.codigo, rub.descricao, rub.tipo, rub.empresa_id
    FROM t_termos_todos tt
    CROSS JOIN LATERAL (
      SELECT r_in.id, r_in.codigo, r_in.descricao, r_in.tipo, r_in.empresa_id
      FROM datalake_v2.rubricas r_in
      WHERE r_in.tipo IN ('provento', 'desconto')
        AND r_in.descricao_normalizada LIKE '%' || public.escapar_like_literal(tt.termo) || '%' ESCAPE E'\\'
    ) rub
  ),
  rubricas_sem_tema AS (
    SELECT r_in.id, r_in.codigo, r_in.descricao, r_in.tipo, r_in.empresa_id
    FROM datalake_v2.rubricas r_in
    WHERE r_in.tipo IN ('provento', 'desconto')
      AND NOT EXISTS (SELECT 1 FROM t_termos_todos)
  ),
  rubricas_candidatas AS (
    SELECT * FROM rubricas_por_tema
    UNION ALL
    SELECT * FROM rubricas_sem_tema
  ),
  rubricas_alvo AS MATERIALIZED (
    SELECT rc.id, rc.codigo, rc.descricao, rc.tipo, rc.empresa_id
    FROM rubricas_candidatas rc
    WHERE (SELECT count(*) FROM r) = 0
       OR EXISTS (
         SELECT 1 FROM r
         WHERE r.codigo IS NOT DISTINCT FROM rc.codigo
           AND r.descricao IS NOT DISTINCT FROM rc.descricao
           AND r.tipo IS NOT DISTINCT FROM rc.tipo
       )
  ),
  itens_f AS (
    SELECT
      ra.codigo,
      ra.descricao,
      ra.tipo,
      e.id::text AS empresa_id,
      COALESCE(NULLIF(btrim(e.nome), ''), '(sem empresa/modelo)') AS empresa,
      i.id AS item_id,
      (i.valor_centavos / 100.0)::numeric(12,2) AS valor
    FROM rubricas_alvo ra
    JOIN datalake_v2.itens_contracheque i ON i.rubrica_id = ra.id
    JOIN datalake_v2.contracheques c ON c.id = i.contracheque_id
    JOIN datalake_v2.vinculos v ON v.id = c.vinculo_id
    JOIN datalake_v2.pessoas p ON p.id = v.pessoa_id
    JOIN datalake_v2.empresas e ON e.id = v.empresa_id
    WHERE i.valor_centavos > 0
      AND (p_empresas IS NULL OR array_length(p_empresas, 1) IS NULL OR e.id::text = ANY(p_empresas) OR e.nome = ANY(p_empresas))
      AND (public.competencia_para_data(p_de) IS NULL OR c.competencia >= public.competencia_para_data(p_de))
      AND (public.competencia_para_data(p_ate) IS NULL OR c.competencia <= public.competencia_para_data(p_ate))
      AND (
        p_ufs IS NULL
        OR array_length(p_ufs, 1) IS NULL
        OR (p.uf IS NOT NULL AND p.uf::text = ANY(p_ufs))
        OR (p.uf IS NULL AND '__SEM_UF__' = ANY(p_ufs))
      )
  ),
  agg AS (
    SELECT
      f.codigo,
      f.descricao,
      f.tipo,
      f.empresa_id,
      f.empresa,
      count(f.item_id) AS itens,
      COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0)::numeric(12,2) AS proventos,
      COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0)::numeric(12,2) AS descontos
    FROM itens_f f
    GROUP BY f.codigo, f.descricao, f.tipo, f.empresa_id, f.empresa
  )
  SELECT
    a.codigo,
    a.descricao,
    a.tipo,
    a.empresa_id,
    a.empresa,
    a.itens,
    a.proventos,
    a.descontos,
    count(*) OVER () AS total_linhas
  FROM agg a
  ORDER BY a.proventos DESC, a.descricao
  LIMIT GREATEST(COALESCE(p_limit, 50), 1)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

GRANT EXECUTE ON FUNCTION public.relatorio_v2_lancamentos_pessoa TO service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_v2_resumo_pessoas TO service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_v2_total_geral TO service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_v2_totais_tema TO service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_v2_por_empresa TO service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_v2_rubricas TO service_role;

commit;
