export const UFS_BRASIL = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO",
  "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI",
  "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export type UfSigla = (typeof UFS_BRASIL)[number];

export const UF_SEM_INFORMACAO = "__SEM_UF__" as const;
export type FiltroUfValor = UfSigla | typeof UF_SEM_INFORMACAO;

const SET_UFS = new Set<string>(UFS_BRASIL);

const NOME_PARA_UF: Record<string, UfSigla> = {
  "ACRE": "AC",
  "ALAGOAS": "AL",
  "AMAPA": "AP",
  "AMAZONAS": "AM",
  "BAHIA": "BA",
  "CEARA": "CE",
  "DISTRITO FEDERAL": "DF",
  "ESPIRITO SANTO": "ES",
  "GOIAS": "GO",
  "MARANHAO": "MA",
  "MATO GROSSO": "MT",
  "MATO GROSSO DO SUL": "MS",
  "MINAS GERAIS": "MG",
  "PARA": "PA",
  "PARAIBA": "PB",
  "PARANA": "PR",
  "PERNAMBUCO": "PE",
  "PIAUI": "PI",
  "RIO DE JANEIRO": "RJ",
  "RIO GRANDE DO NORTE": "RN",
  "RIO GRANDE DO SUL": "RS",
  "RONDONIA": "RO",
  "RORAIMA": "RR",
  "SANTA CATARINA": "SC",
  "SAO PAULO": "SP",
  "SERGIPE": "SE",
  "TOCANTINS": "TO",
};

function normalizarTextoEstado(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

/**
 * Converte sigla ("ba", " BA ") ou nome de estado ("Bahia", "São Paulo")
 * para a sigla oficial de 2 letras. Retorna null se não for uma UF válida.
 */
export function normalizarUf(valor: unknown): UfSigla | null {
  if (typeof valor !== "string") return null;
  const limpo = normalizarTextoEstado(valor);
  if (!limpo) return null;
  if (SET_UFS.has(limpo)) return limpo as UfSigla;
  return NOME_PARA_UF[limpo] ?? null;
}

/**
 * Extrai a UF normalizada a partir do campo JSON `endereco` do caso.
 * Prioriza `endereco.estado`; quando ausente, tenta extrair sigla oficial no fim
 * de `endereco.logradouro` apenas quando precedida por separador ou CEP.
 */
export function extrairUfEndereco(endereco: unknown): UfSigla | null {
  if (!endereco || typeof endereco !== "object") return null;
  const e = endereco as Record<string, unknown>;

  const porEstado = normalizarUf(e.estado);
  if (porEstado) return porEstado;

  if (typeof e.logradouro === "string" && e.logradouro.trim()) {
    const texto = e.logradouro.trim();
    const porBarraOuTraco = /(?:\/|-|,)\s*([A-Za-z]{2})\s*$/.exec(texto);
    if (porBarraOuTraco) {
      const uf = normalizarUf(porBarraOuTraco[1]);
      if (uf) return uf;
    }
    const porCepNoTexto = /\b\d{5}-?\d{3}\b.+\s([A-Za-z]{2})\s*$/.exec(texto);
    if (porCepNoTexto) {
      const uf = normalizarUf(porCepNoTexto[1]);
      if (uf) return uf;
    }
  }

  return null;
}

export function rotuloUf(uf: string | null | undefined): string {
  if (uf === UF_SEM_INFORMACAO) return "Sem UF informada";
  return normalizarUf(uf) ?? "Sem UF informada";
}
