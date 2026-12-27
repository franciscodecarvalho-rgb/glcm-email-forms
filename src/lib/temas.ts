/**
 * Regra de composição do MVP de Temas:
 * um tema é definido por um ou mais termos de inclusão. Uma rubrica corresponde
 * ao tema quando a descrição contém, literalmente, qualquer um dos termos
 * (combinação por OU). A comparação ignora maiúsculas/minúsculas e trata
 * sequências de espaços como um único espaço. Curingas digitados pelo usuário
 * são escapados e valem como caractere literal.
 */
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Contrato da migration de Temas enquanto os tipos gerados não incluem a RPC.
type DatabaseTemas = Database & {
  public: {
    Functions: {
      excluir_tema: { Args: { p_tema_id: string }; Returns: boolean };
    };
  };
};

export const HISTORICO_PONTE_URL = "https://pcquefluiltrvwjpndvw.supabase.co/functions/v1/relatorios-ponte";

export type RubricaDataLake = {
  codigo: string | null;
  descricao: string | null;
  tipo: string | null;
  empresa_id?: string | null;
  empresa: string | null;
  itens?: number | null;
  proventos?: number | null;
  descontos?: number | null;
  total_linhas?: number | null;
  ocorrencias?: number | null;
};

/** Normaliza um termo: sem acentos, minúsculas, espaços repetidos colapsados, sem bordas. */
export function normalizarTermo(valor: string | null | undefined): string {
  return (valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Normaliza texto de descrição para busca, removendo pontuação separadora (pontos, barras, vírgulas). */
export function normalizarTextoBusca(valor: string | null | undefined): string {
  return normalizarTermo(valor)
    .replace(/[.,;/()[\]]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type RegraTermo = {
  tipo: "incluir" | "excluir";
  tokens: string[];
};

/**
 * Interpreta um termo de tema:
 * - Começando com `-` (ex.: `-estorno`): regra de exclusão (NOT)
 * - Com `+` (ex.: `assist + saude`): exige todos os tokens na mesma rubrica (AND)
 * - Simples (ex.: `ams`): exige o termo na rubrica
 */
export function parsearTermoRegra(termo: string): RegraTermo | null {
  const bruto = (termo ?? "").trim();
  if (!bruto) return null;
  const ehExclusao = bruto.startsWith("-") && bruto.length > 1;
  const corpo = ehExclusao ? bruto.slice(1) : bruto;
  const tokens = corpo
    .split("+")
    .map((p) => normalizarTextoBusca(p))
    .filter((p) => p.length > 0);
  if (tokens.length === 0) return null;
  return { tipo: ehExclusao ? "excluir" : "incluir", tokens };
}

/** Dois termos são equivalentes quando suas formas normalizadas coincidem. */
export function termosEquivalentes(a: string, b: string): boolean {
  return normalizarTermo(a) === normalizarTermo(b);
}

/** Remove duplicatas (pela forma normalizada) preservando a ordem original. */
export function deduplicarTermos(termos: string[]): string[] {
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const termo of termos) {
    const chave = normalizarTermo(termo);
    if (!chave || vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push(termo.replace(/\s+/g, " ").trim());
  }
  return saida;
}

/** Escapa curingas de LIKE para que sejam tratados como caractere literal. */
export function escaparCuringas(termo: string): string {
  return termo.replace(/([\\%_])/g, "\\$1");
}

/**
 * Verificação local da regra:
 * - A descrição deve satisfazer ao menos uma regra de inclusão (OR entre regras, AND entre tokens `+`),
 * - E não pode satisfazer nenhuma regra de exclusão (`-`).
 */
export function descricaoCorrespondeAosTermos(
  descricao: string | null | undefined,
  termos: string[],
): boolean {
  const alvo = normalizarTextoBusca(descricao);
  if (!alvo) return false;

  const regras = termos
    .map(parsearTermoRegra)
    .filter((r): r is RegraTermo => r !== null);

  const inclusoes = regras.filter((r) => r.tipo === "incluir");
  if (inclusoes.length === 0) return false;

  const exclusoes = regras.filter((r) => r.tipo === "excluir");
  const bateuExclusao = exclusoes.some((r) => r.tokens.every((tk) => alvo.includes(tk)));
  if (bateuExclusao) return false;

  return inclusoes.some((r) => r.tokens.every((tk) => alvo.includes(tk)));
}

/**
 * Monta o filtro de busca por descrição (OU literal entre os termos)
 * no formato aceito pelo cliente do banco.
 */
export function montarFiltroDescricao(termos: string[]): string | null {
  const partes = deduplicarTermos(termos).map((termo) => {
    const valor = escaparCuringas(normalizarTermo(termo)).replace(/"/g, '\\"');
    return `descricao.ilike."*${valor}*"`;
  });
  return partes.length > 0 ? partes.join(",") : null;
}

/**
 * Gravação atômica de tema e termos via RPC do servidor.
 */
export async function salvarTemaMotor(params: {
  nome: string;
  termos: string[];
  descricao?: string | null;
  ativo?: boolean;
  temaId?: string | null;
}): Promise<string> {
  const nomeLimpo = params.nome.replace(/\s+/g, " ").trim();
  if (!nomeLimpo) throw new Error("Informe o nome do tema");
  const listaTermos = deduplicarTermos(params.termos);
  if (listaTermos.length === 0) throw new Error("Informe ao menos um termo de inclusão");

  const { data, error } = await supabase.rpc("salvar_tema", {
    p_nome: nomeLimpo,
    p_termos: listaTermos,
    p_descricao: params.descricao?.trim() || null,
    p_ativo: params.ativo ?? true,
    p_tema_id: params.temaId ?? null,
  });

  if (error) {
    throw new Error(error.message || "Erro ao salvar tema");
  }
  return data as string;
}

/**
 * Exclusão de tema e seus termos em cascata.
 */
export async function excluirTemaMotor(temaId: string): Promise<void> {
  if (!temaId) throw new Error("ID do tema é obrigatório");
  const { error } = await (supabase as SupabaseClient<DatabaseTemas>).rpc("excluir_tema", {
    p_tema_id: temaId,
  });
  if (error) {
    // Fallback direto via tabela caso a nova RPC ainda esteja sendo propagada
    const { error: fallbackErr } = await supabase.from("temas").delete().eq("id", temaId);
    if (fallbackErr) {
      throw new Error(fallbackErr.message || error.message || "Erro ao excluir tema");
    }
  }
}

/**
 * Consulta rubricas correspondentes aos termos diretamente no DataLake 2.0 (pcquefluiltrvwjpndvw)
 * via Edge Function relatorios-ponte.
 */
export async function buscarRubricasDataLake(
  termos: string[],
  limit = 50,
  offset = 0,
): Promise<{ dados: RubricaDataLake[]; total: number }> {
  const { data: sessao, error: erroSessao } = await supabase.auth.getSession();
  if (erroSessao || !sessao.session?.access_token) {
    throw new Error("Não foi possível identificar a sessão do usuário.");
  }

  const termosLimpos = deduplicarTermos(termos);
  if (termosLimpos.length === 0) {
    return { dados: [], total: 0 };
  }

  const temRegrasAvancadas = termosLimpos.some(
    (t) => t.trim().startsWith("-") || t.includes("+"),
  );
  const termosConsulta = temRegrasAvancadas
    ? deduplicarTermos(
        termosLimpos
          .map(parsearTermoRegra)
          .filter((r): r is RegraTermo => r !== null && r.tipo === "incluir")
          .map((r) => r.tokens[0]),
      )
    : termosLimpos;

  if (termosConsulta.length === 0) {
    return { dados: [], total: 0 };
  }

  const resposta = await fetch(HISTORICO_PONTE_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${sessao.session.access_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      acao: "rubricas",
      versao: "v2",
      temas: [{ tema: "Consulta", termos: termosConsulta }],
      limit,
      offset,
    }),
  });

  const r = (await resposta.json().catch(() => null)) as {
    disponivel?: boolean;
    motivo?: string;
    dados?: RubricaDataLake[];
    error?: string;
  } | null;

  if (!resposta.ok) {
    throw new Error(r?.motivo ?? r?.error ?? `Erro ao conectar com DataLake 2.0 (${resposta.status})`);
  }

  if (!r?.disponivel) {
    throw new Error(r?.motivo ?? "Consulta de rubricas indisponível no DataLake 2.0");
  }

  const brutos = r.dados ?? [];
  const dados = temRegrasAvancadas
    ? brutos.filter((item) => descricaoCorrespondeAosTermos(item.descricao, termosLimpos))
    : brutos;
  const total = temRegrasAvancadas ? dados.length : Number(brutos[0]?.total_linhas ?? 0);
  return { dados, total };
}
