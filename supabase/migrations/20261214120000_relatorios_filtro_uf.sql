-- =====================================================================
-- Migration: Filtro e retorno de UF do cliente nas RPCs de Relatórios
-- Destino: Banco do Aplicativo (kaopnizsbkzxqdzmocwa)
-- =====================================================================

CREATE OR REPLACE FUNCTION public.normalizar_uf_texto(p_valor text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_limpo text;
BEGIN
  IF p_valor IS NULL THEN
    RETURN NULL;
  END IF;

  v_limpo := upper(
    regexp_replace(
      btrim(
        regexp_replace(
          translate(
            p_valor,
            'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç',
            'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc'
          ),
          '[^a-zA-Z\s]',
          ' ',
          'g'
        )
      ),
      '\s+',
      ' ',
      'g'
    )
  );

  IF v_limpo = '' THEN
    RETURN NULL;
  END IF;

  IF v_limpo = ANY (ARRAY[
    'AC','AL','AP','AM','BA','CE','DF','ES','GO',
    'MA','MT','MS','MG','PA','PB','PR','PE','PI',
    'RJ','RN','RS','RO','RR','SC','SP','SE','TO'
  ]) THEN
    RETURN v_limpo;
  END IF;

  RETURN CASE v_limpo
    WHEN 'ACRE' THEN 'AC'
    WHEN 'ALAGOAS' THEN 'AL'
    WHEN 'AMAPA' THEN 'AP'
    WHEN 'AMAZONAS' THEN 'AM'
    WHEN 'BAHIA' THEN 'BA'
    WHEN 'CEARA' THEN 'CE'
    WHEN 'DISTRITO FEDERAL' THEN 'DF'
    WHEN 'ESPIRITO SANTO' THEN 'ES'
    WHEN 'GOIAS' THEN 'GO'
    WHEN 'MARANHAO' THEN 'MA'
    WHEN 'MATO GROSSO' THEN 'MT'
    WHEN 'MATO GROSSO DO SUL' THEN 'MS'
    WHEN 'MINAS GERAIS' THEN 'MG'
    WHEN 'PARA' THEN 'PA'
    WHEN 'PARAIBA' THEN 'PB'
    WHEN 'PARANA' THEN 'PR'
    WHEN 'PERNAMBUCO' THEN 'PE'
    WHEN 'PIAUI' THEN 'PI'
    WHEN 'RIO DE JANEIRO' THEN 'RJ'
    WHEN 'RIO GRANDE DO NORTE' THEN 'RN'
    WHEN 'RIO GRANDE DO SUL' THEN 'RS'
    WHEN 'RONDONIA' THEN 'RO'
    WHEN 'RORAIMA' THEN 'RR'
    WHEN 'SANTA CATARINA' THEN 'SC'
    WHEN 'SAO PAULO' THEN 'SP'
    WHEN 'SERGIPE' THEN 'SE'
    WHEN 'TOCANTINS' THEN 'TO'
    ELSE NULL
  END;
END;
$$;

CREATE OR REPLACE FUNCTION public.normalizar_uf_endereco(p_endereco jsonb)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uf text;
  v_logradouro text;
  v_match text[];
BEGIN
  IF p_endereco IS NULL OR jsonb_typeof(p_endereco) <> 'object' THEN
    RETURN NULL;
  END IF;

  v_uf := public.normalizar_uf_texto(p_endereco->>'estado');
  IF v_uf IS NOT NULL THEN
    RETURN v_uf;
  END IF;

  v_logradouro := btrim(COALESCE(p_endereco->>'logradouro', ''));
  IF v_logradouro <> '' THEN
    v_match := regexp_match(v_logradouro, '(?:/|-|,)\s*([A-Za-z]{2})\s*$');
    IF v_match IS NOT NULL THEN
      v_uf := public.normalizar_uf_texto(v_match[1]);
      IF v_uf IS NOT NULL THEN
        RETURN v_uf;
      END IF;
    END IF;

    v_match := regexp_match(v_logradouro, '\y\d{5}-?\d{3}\y.+\s([A-Za-z]{2})\s*$');
    IF v_match IS NOT NULL THEN
      v_uf := public.normalizar_uf_texto(v_match[1]);
      IF v_uf IS NOT NULL THEN
        RETURN v_uf;
      END IF;
    END IF;
  END IF;

  RETURN NULL;
END;
$$;

-- Remove assinaturas antigas para evitar sobrecarga ambígua no PostgREST
DROP FUNCTION IF EXISTS public.relatorio_lancamentos_pessoa(text, jsonb, jsonb, text[], text, text, integer, integer);
DROP FUNCTION IF EXISTS public.relatorio_lancamentos_pessoa(text, jsonb, jsonb, text[], text, text, integer, integer, text[]);
DROP FUNCTION IF EXISTS public.relatorio_rubricas(jsonb, jsonb, text[], text, text, integer, integer);
DROP FUNCTION IF EXISTS public.relatorio_rubricas(jsonb, jsonb, text[], text, text, integer, integer, text[]);
DROP FUNCTION IF EXISTS public.relatorio_por_empresa(jsonb, jsonb, text[], text, text, integer, integer);
DROP FUNCTION IF EXISTS public.relatorio_por_empresa(jsonb, jsonb, text[], text, text, integer, integer, text[]);
DROP FUNCTION IF EXISTS public.relatorio_por_pessoa(jsonb, jsonb, text[], text, text, integer, integer);
DROP FUNCTION IF EXISTS public.relatorio_por_pessoa(jsonb, jsonb, text[], text, text, integer, integer, text[]);
DROP FUNCTION IF EXISTS public.relatorio_total_geral(jsonb, jsonb, text[], text, text);
DROP FUNCTION IF EXISTS public.relatorio_total_geral(jsonb, jsonb, text[], text, text, text[]);
DROP FUNCTION IF EXISTS public.relatorio_totais_tema(jsonb, jsonb, text[], text, text);
DROP FUNCTION IF EXISTS public.relatorio_totais_tema(jsonb, jsonb, text[], text, text, text[]);
DROP FUNCTION IF EXISTS public.relatorio_itens_filtrados(jsonb, jsonb, text[], text, text);
DROP FUNCTION IF EXISTS public.relatorio_itens_filtrados(jsonb, jsonb, text[], text, text, text[]);

CREATE OR REPLACE FUNCTION public.relatorio_itens_filtrados(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (
  item_id uuid,
  contracheque_id uuid,
  caso_id uuid,
  pessoa_id text,
  pessoa_identificacao text,
  pessoa_nome text,
  pessoa_cpf text,
  pessoa_uf text,
  empresa text,
  competencia text,
  comp_data date,
  codigo text,
  descricao text,
  tipo text,
  valor numeric,
  temas text[]
) LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
SET statement_timeout = '60s' AS $$
  WITH t AS (
    SELECT e->>'tema' AS tema,
           ARRAY(SELECT public.normalizar_termo_tema(x) FROM jsonb_array_elements_text(e->'termos') x) AS termos
    FROM jsonb_array_elements(COALESCE(p_temas, '[]'::jsonb)) e
  ),
  t_termos_todos AS (
    SELECT DISTINCT u AS termo
    FROM t, unnest(t.termos) u
    WHERE u <> ''
  ),
  r AS (
    SELECT e->>'codigo' AS codigo, e->>'descricao' AS descricao,
           e->>'tipo' AS tipo, e->>'empresa' AS empresa
    FROM jsonb_array_elements(COALESCE(p_rubricas, '[]'::jsonb)) e
  ),
  itens_candidatos AS (
    SELECT i.id AS item_id,
           i.contracheque_id,
           i.codigo,
           i.descricao,
           i.tipo,
           i.valor,
           public.normalizar_termo_tema(i.descricao) AS descricao_norm
    FROM public.itens_contracheque i
    WHERE i.valor > 0
      AND i.tipo IN ('provento', 'desconto')
      AND (
        (SELECT count(*) FROM t) = 0
        OR EXISTS (
          SELECT 1 FROM t_termos_todos tt
          WHERE position(tt.termo IN public.normalizar_termo_tema(i.descricao)) > 0
        )
      )
      AND (
        (SELECT count(*) FROM r) = 0
        OR EXISTS (
          SELECT 1 FROM r
          WHERE r.codigo IS NOT DISTINCT FROM i.codigo
            AND r.descricao IS NOT DISTINCT FROM i.descricao
            AND r.tipo IS NOT DISTINCT FROM i.tipo
        )
      )
  ),
  itens_com_contracheque AS (
    SELECT ic.item_id,
           ic.contracheque_id,
           ic.codigo,
           ic.descricao,
           ic.tipo,
           ic.valor,
           ic.descricao_norm,
           c.caso_id,
           c.competencia,
           public.competencia_para_data(c.competencia) AS comp_data,
           COALESCE(NULLIF(btrim(c.modelo_origem), ''), '(sem empresa/modelo)') AS empresa,
           c.created_at
    FROM itens_candidatos ic
    JOIN public.contracheques c ON c.id = ic.contracheque_id
    WHERE (p_empresas IS NULL OR array_length(p_empresas, 1) IS NULL
           OR COALESCE(NULLIF(btrim(c.modelo_origem), ''), '(sem empresa/modelo)') = ANY(p_empresas))
      AND (public.competencia_para_data(p_de) IS NULL
           OR (public.competencia_para_data(c.competencia) IS NOT NULL
               AND public.competencia_para_data(c.competencia) >= public.competencia_para_data(p_de)))
      AND (public.competencia_para_data(p_ate) IS NULL
           OR (public.competencia_para_data(c.competencia) IS NOT NULL
               AND public.competencia_para_data(c.competencia) <= public.competencia_para_data(p_ate)))
  ),
  itens_com_caso AS (
    SELECT icc.*,
           cs.nome_cliente AS pessoa_nome,
           cs.cpf AS caso_cpf,
           public.normalizar_uf_endereco(cs.endereco) AS pessoa_uf,
           CASE WHEN public.cpf_valido(cs.cpf)
                THEN 'cpf:' || public.normalizar_cpf_digitos(cs.cpf)
                ELSE 'caso:' || icc.caso_id::text END AS pessoa_id,
           CASE WHEN public.cpf_valido(cs.cpf) THEN 'cpf' ELSE 'caso_sem_cpf' END AS pessoa_identificacao,
           CASE WHEN public.cpf_valido(cs.cpf) THEN public.normalizar_cpf_digitos(cs.cpf) ELSE NULL END AS pessoa_cpf
    FROM itens_com_contracheque icc
    LEFT JOIN public.casos cs ON cs.id = icc.caso_id
    WHERE (
      p_ufs IS NULL
      OR array_length(p_ufs, 1) IS NULL
      OR (
        public.normalizar_uf_endereco(cs.endereco) IS NOT NULL
        AND public.normalizar_uf_endereco(cs.endereco) = ANY(p_ufs)
      )
      OR (
        public.normalizar_uf_endereco(cs.endereco) IS NULL
        AND '__SEM_UF__' = ANY(p_ufs)
      )
    )
  ),
  base_bruta AS (
    SELECT ic.*,
           ROW_NUMBER() OVER (
             PARTITION BY
               ic.pessoa_id,
               ic.competencia,
               COALESCE(ic.codigo, ''),
               ic.tipo,
               ic.descricao_norm
             ORDER BY ic.created_at DESC NULLS LAST, ic.item_id
           ) AS rn
    FROM itens_com_caso ic
  ),
  base AS (
    SELECT * FROM base_bruta WHERE rn = 1
  )
  SELECT b.item_id, b.contracheque_id, b.caso_id, b.pessoa_id, b.pessoa_identificacao,
         b.pessoa_nome, b.pessoa_cpf, b.pessoa_uf, b.empresa, b.competencia, b.comp_data,
         b.codigo, b.descricao, b.tipo, b.valor,
         COALESCE((
           SELECT array_agg(t.tema ORDER BY t.tema) FROM t
           WHERE EXISTS (SELECT 1 FROM unnest(t.termos) u WHERE u <> '' AND position(u IN b.descricao_norm) > 0)
         ), '{}'::text[])
  FROM base b;
$$;

CREATE OR REPLACE FUNCTION public.relatorio_totais_tema(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (tema text, itens bigint, proventos numeric, descontos numeric)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
SET statement_timeout = '60s' AS $$
  SELECT tema,
         count(DISTINCT f.item_id),
         COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0),
         COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0)
  FROM public.relatorio_itens_filtrados(p_temas, p_rubricas, p_empresas, p_de, p_ate, p_ufs) f
  CROSS JOIN LATERAL unnest(CASE WHEN cardinality(f.temas) = 0 THEN ARRAY['(sem tema)']::text[] ELSE f.temas END) AS tema
  GROUP BY tema
  ORDER BY tema;
$$;

CREATE OR REPLACE FUNCTION public.relatorio_total_geral(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (itens bigint, pessoas bigint, pessoas_sem_cpf bigint, casos bigint, empresas bigint, proventos numeric, descontos numeric)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
SET statement_timeout = '60s' AS $$
  SELECT count(DISTINCT f.item_id),
         count(DISTINCT f.pessoa_id),
         count(DISTINCT f.pessoa_id) FILTER (WHERE f.pessoa_identificacao = 'caso_sem_cpf'),
         count(DISTINCT f.caso_id),
         count(DISTINCT f.empresa),
         COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0),
         COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0)
  FROM public.relatorio_itens_filtrados(p_temas, p_rubricas, p_empresas, p_de, p_ate, p_ufs) f;
$$;

CREATE OR REPLACE FUNCTION public.relatorio_por_pessoa(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (
  pessoa_id text,
  pessoa_identificacao text,
  pessoa_nome text,
  pessoa_cpf text,
  pessoa_uf text,
  empresa text,
  competencias bigint,
  temas text[],
  casos bigint,
  itens bigint,
  proventos numeric,
  descontos numeric,
  total_linhas bigint
)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
SET statement_timeout = '60s' AS $$
  WITH filtrados AS (
    SELECT * FROM public.relatorio_itens_filtrados(p_temas, p_rubricas, p_empresas, p_de, p_ate, p_ufs)
  ),
  temas_pessoa AS (
    SELECT f.pessoa_id, array_agg(DISTINCT t ORDER BY t) AS temas
    FROM filtrados f
    CROSS JOIN LATERAL unnest(f.temas) t
    WHERE t IS NOT NULL AND t <> ''
    GROUP BY f.pessoa_id
  ),
  agg AS (
    SELECT f.pessoa_id,
           min(f.pessoa_identificacao) AS pessoa_identificacao,
           min(f.pessoa_nome) AS pessoa_nome,
           min(f.pessoa_cpf) AS pessoa_cpf,
           min(f.pessoa_uf) AS pessoa_uf,
           min(f.empresa) AS empresa,
           count(DISTINCT f.competencia) AS competencias,
           count(DISTINCT f.caso_id) AS casos,
           count(DISTINCT f.item_id) AS itens,
           COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0) AS proventos,
           COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0) AS descontos
    FROM filtrados f
    GROUP BY f.pessoa_id
  )
  SELECT a.pessoa_id, a.pessoa_identificacao, a.pessoa_nome, a.pessoa_cpf, a.pessoa_uf,
         a.empresa, a.competencias, COALESCE(tp.temas, '{}'::text[]) AS temas,
         a.casos, a.itens,
         a.proventos, a.descontos, count(*) OVER () AS total_linhas
  FROM agg a
  LEFT JOIN temas_pessoa tp ON tp.pessoa_id = a.pessoa_id
  ORDER BY a.proventos DESC, a.pessoa_nome NULLS LAST, a.pessoa_id
  LIMIT GREATEST(COALESCE(p_limit, 50), 1) OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

CREATE OR REPLACE FUNCTION public.relatorio_por_empresa(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (empresa_id text, empresa_nome text, pessoas bigint, itens bigint,
                 proventos numeric, descontos numeric, total_linhas bigint)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
SET statement_timeout = '60s' AS $$
  WITH agg AS (
    SELECT f.empresa AS empresa_id, f.empresa AS empresa_nome,
           count(DISTINCT f.pessoa_id) AS pessoas,
           count(DISTINCT f.item_id) AS itens,
           COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0) AS proventos,
           COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0) AS descontos
    FROM public.relatorio_itens_filtrados(p_temas, p_rubricas, p_empresas, p_de, p_ate, p_ufs) f
    GROUP BY f.empresa
  )
  SELECT a.empresa_id, a.empresa_nome, a.pessoas, a.itens, a.proventos, a.descontos,
         count(*) OVER () AS total_linhas
  FROM agg a
  ORDER BY a.proventos DESC, a.empresa_nome, a.empresa_id
  LIMIT GREATEST(COALESCE(p_limit, 50), 1) OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

CREATE OR REPLACE FUNCTION public.relatorio_rubricas(
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (codigo text, descricao text, tipo text, empresa text, itens bigint,
                 proventos numeric, descontos numeric, total_linhas bigint)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
SET statement_timeout = '60s' AS $$
  WITH agg AS (
    SELECT f.codigo, f.descricao, f.tipo, f.empresa,
           count(DISTINCT f.item_id) AS itens,
           COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'provento'), 0) AS proventos,
           COALESCE(sum(f.valor) FILTER (WHERE f.tipo = 'desconto'), 0) AS descontos
    FROM public.relatorio_itens_filtrados(p_temas, p_rubricas, p_empresas, p_de, p_ate, p_ufs) f
    GROUP BY f.codigo, f.descricao, f.tipo, f.empresa
  )
  SELECT a.codigo, a.descricao, a.tipo, a.empresa, a.itens, a.proventos, a.descontos,
         count(*) OVER () AS total_linhas
  FROM agg a
  ORDER BY a.itens DESC, a.descricao NULLS LAST, a.codigo NULLS LAST, a.tipo NULLS LAST, a.empresa
  LIMIT GREATEST(COALESCE(p_limit, 50), 1) OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

CREATE OR REPLACE FUNCTION public.relatorio_lancamentos_pessoa(
  p_pessoa_id text,
  p_temas jsonb DEFAULT '[]'::jsonb,
  p_rubricas jsonb DEFAULT '[]'::jsonb,
  p_empresas text[] DEFAULT NULL,
  p_de text DEFAULT NULL,
  p_ate text DEFAULT NULL,
  p_limit integer DEFAULT 200,
  p_offset integer DEFAULT 0,
  p_ufs text[] DEFAULT NULL
) RETURNS TABLE (item_id uuid, competencia text, codigo text, descricao text, tipo text,
                 valor numeric, empresa text, caso_id uuid, total_linhas bigint)
LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = public
SET statement_timeout = '60s' AS $$
  SELECT f.item_id, f.competencia, f.codigo, f.descricao, f.tipo, f.valor, f.empresa, f.caso_id,
         count(*) OVER () AS total_linhas
  FROM public.relatorio_itens_filtrados(p_temas, p_rubricas, p_empresas, p_de, p_ate, p_ufs) f
  WHERE f.pessoa_id = p_pessoa_id
  ORDER BY f.comp_data NULLS LAST, f.codigo NULLS LAST, f.descricao NULLS LAST, f.item_id
  LIMIT GREATEST(COALESCE(p_limit, 200), 1) OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

REVOKE ALL ON FUNCTION public.normalizar_uf_texto(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.normalizar_uf_endereco(jsonb) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.relatorio_itens_filtrados(jsonb, jsonb, text[], text, text, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.relatorio_totais_tema(jsonb, jsonb, text[], text, text, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.relatorio_total_geral(jsonb, jsonb, text[], text, text, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.relatorio_por_pessoa(jsonb, jsonb, text[], text, text, integer, integer, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.relatorio_por_empresa(jsonb, jsonb, text[], text, text, integer, integer, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.relatorio_rubricas(jsonb, jsonb, text[], text, text, integer, integer, text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.relatorio_lancamentos_pessoa(text, jsonb, jsonb, text[], text, text, integer, integer, text[]) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.normalizar_uf_texto(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.normalizar_uf_endereco(jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_itens_filtrados(jsonb, jsonb, text[], text, text, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_totais_tema(jsonb, jsonb, text[], text, text, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_total_geral(jsonb, jsonb, text[], text, text, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_por_pessoa(jsonb, jsonb, text[], text, text, integer, integer, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_por_empresa(jsonb, jsonb, text[], text, text, integer, integer, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_rubricas(jsonb, jsonb, text[], text, text, integer, integer, text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.relatorio_lancamentos_pessoa(text, jsonb, jsonb, text[], text, text, integer, integer, text[]) TO authenticated, service_role;
