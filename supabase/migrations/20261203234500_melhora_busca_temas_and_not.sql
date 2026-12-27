-- =====================================================================
-- Migration: Melhoria do Motor de Busca de Temas (Acentos, AND '+' e NOT '-')
-- Compatível com a tabela public.tema_termos existente.
-- =====================================================================

-- 1. Normalização sem acentos e sem pontuação separadora (IMMUTABLE)
CREATE OR REPLACE FUNCTION public.normalizar_termo_tema(_termo text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT btrim(
    regexp_replace(
      regexp_replace(
        translate(
          lower(coalesce(_termo, '')),
          'áàâãäéèêëíìîïóòôõöúùûüçñ',
          'aaaaaeeeeiiiiooooouuuucn'
        ),
        '[.,;/()\[\]]+',
        ' ',
        'g'
      ),
      '\s+',
      ' ',
      'g'
    )
  );
$$;

-- 2. Avalia se uma descrição normalizada atende a um termo (suporta '+' como AND)
CREATE OR REPLACE FUNCTION public.termo_casa_descricao(_descricao_norm text, _termo text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN coalesce(btrim(_termo), '') = '' THEN false
    ELSE NOT EXISTS (
      SELECT 1
      FROM unnest(string_to_array(_termo, '+')) AS tok
      WHERE btrim(public.normalizar_termo_tema(tok)) <> ''
        AND public.normalizar_termo_tema(_descricao_norm) NOT LIKE '%' || public.escapar_like_literal(btrim(public.normalizar_termo_tema(tok))) || '%' ESCAPE E'\\'
    )
  END;
$$;
