#!/usr/bin/env node
/**
 * Motor CLI de Pesquisa Jurisprudencial GLCM (DJEN PJe + DataJud CNJ)
 * Valida 100% dos números CNJ via Módulo 97 (Resolução CNJ nº 65/2008).
 *
 * Exemplos:
 *   node scripts/radar-jurisprudencia.mjs --self-test
 *   node scripts/radar-jurisprudencia.mjs --tribunal TRT5 --parte "PETROLEO BRASILEIRO" --texto "5.811"
 *   node scripts/radar-jurisprudencia.mjs --fonte datajud --tribunal tjba --cnj 02113850620248050001
 */

const DEFAULT_DATAJUD_PUBLIC_KEY =
  "APIKey TXpyMllLSUJIOW84aDU4bldtY2M6ZnQxaTN0WkxRcENaanQzWU9aRGw2dw==";

let cachedDatajudKey = null;

async function refreshDatajudPublicKey() {
  try {
    const res = await fetch("https://datajud-wiki.cnj.jus.br/api-publica/acesso");
    if (!res.ok) return null;
    const html = await res.text();
    const match = /Authorization:\s*APIKey\s*(?:<[^>]+>)*\s*([A-Za-z0-9+/=_-]{20,})/i.exec(html);
    if (!match?.[1]) return null;
    cachedDatajudKey = `APIKey ${match[1].trim()}`;
    return cachedDatajudKey;
  } catch {
    return null;
  }
}

export function normalizeCnj(raw) {
  return String(raw || "").replace(/\D+/g, "");
}

export function isValidCnjMod97(raw) {
  const digits = normalizeCnj(raw);
  if (digits.length !== 20) return false;
  const nnnnnnn = digits.slice(0, 7);
  const dd = digits.slice(7, 9);
  const resto = digits.slice(9, 20);
  const base = BigInt(`${nnnnnnn}${resto}00`);
  const expected = String(98n - (base % 97n)).padStart(2, "0");
  return dd === expected;
}

export function formatCnj(raw) {
  const d = normalizeCnj(raw);
  if (d.length !== 20) return String(raw || "");
  return `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16, 20)}`;
}

export function classifyTheme(text) {
  const t = String(text || "").toLowerCase();
  if (/5\.?811|confinamento|folga|embarcad|14x21|14x14|repouso/.test(t)) return "confinamento";
  if (/banco de horas|hora[s]? extra[s]?|compensac|sobrejornada|dsr|rsr|1513/.test(t)) return "banco_horas";
  if (/petros|ppsp|equacionamento|paridade|previd[eê]ncia complementar/.test(t)) return "ppsp";
  if (/hora repouso alimenta|hra|imposto de renda|irpf/.test(t)) return "hra";
  return "outros";
}

export function classifyOutcome(text) {
  const t = String(text || "").toLowerCase();
  if (/improceden|neg[ao] provimento|recurso.*n[aã]o provido|desprov|indefiro|denego/.test(t)) {
    return "Improcedente";
  }
  if (/parcialmente proceden|procedente em parte|provimento parcial|parcial provimento/.test(t)) {
    return "Parcial";
  }
  if (/proceden|dou provimento|condeno|condena[çc][aã]o|defiro|julgo procedente/.test(t)) {
    return "Procedente";
  }
  return "Em tramitação";
}

export async function searchDjen({ tribunal, parte, texto, inicio, fim, limite = 25 }) {
  const params = new URLSearchParams();
  if (tribunal) params.set("siglaTribunal", tribunal.toUpperCase());
  if (parte) params.set("nomeParte", parte);
  if (texto) params.set("texto", texto);
  if (inicio) params.set("dataDisponibilizacaoInicio", inicio);
  if (fim) params.set("dataDisponibilizacaoFim", fim);
  params.set("pagina", "1");
  params.set("itensPorPagina", String(Math.min(Math.max(Number(limite) || 25, 1), 100)));

  const url = `https://comunicaapi.pje.jus.br/api/v1/comunicacao?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`DJEN respondeu HTTP ${res.status}`);
  }
  const data = await res.json();
  const seen = new Set();
  const items = [];

  for (const it of data.items || []) {
    const rawCnj = it.numeroprocessocommascara || it.numeroProcesso;
    if (!rawCnj || !isValidCnjMod97(rawCnj)) continue;
    const cnj = formatCnj(rawCnj);
    if (seen.has(cnj)) continue;
    seen.add(cnj);

    items.push({
      fonte: "DJEN",
      cnj,
      tribunal: it.siglaTribunal || tribunal?.toUpperCase() || "",
      orgao: it.nomeOrgao || "",
      data: it.data_disponibilizacao || "",
      tipo: it.tipoComunicacao || it.tipoDocumento || "Publicação",
      tema: classifyTheme(it.texto),
      desfecho: classifyOutcome(it.texto),
      trecho: String(it.texto || "").replace(/\s+/g, " ").trim().slice(0, 400),
    });
  }

  return { totalApi: data.count || items.length, items };
}

export async function searchDatajud({ tribunal, cnj, texto, limite = 20 }) {
  const index = String(tribunal || "trt5").toLowerCase().replace(/[^a-z0-9]/g, "");
  const url = `https://api-publica.datajud.cnj.jus.br/api_publica_${index}/_search`;
  const apiKey = process.env.DATAJUD_API_KEY || cachedDatajudKey || DEFAULT_DATAJUD_PUBLIC_KEY;

  const cleanCnj = normalizeCnj(cnj);
  const query = cleanCnj.length === 20
    ? { match: { numeroProcesso: cleanCnj } }
    : { query_string: { query: String(texto || "*") } };

  const body = JSON.stringify({
    size: Math.min(Math.max(Number(limite) || 20, 1), 50),
    query,
  });

  let res = await fetch(url, {
    method: "POST",
    headers: { Authorization: apiKey, "Content-Type": "application/json" },
    body,
  });

  if ((res.status === 401 || res.status === 403) && !process.env.DATAJUD_API_KEY) {
    const freshKey = await refreshDatajudPublicKey();
    if (freshKey && freshKey !== apiKey) {
      res = await fetch(url, {
        method: "POST",
        headers: { Authorization: freshKey, "Content-Type": "application/json" },
        body,
      });
    }
  }

  if (!res.ok) {
    throw new Error(`DataJud respondeu HTTP ${res.status}`);
  }
  const data = await res.json();
  const hits = data?.hits?.hits || [];
  const items = [];

  for (const hit of hits) {
    const src = hit._source || {};
    if (!src.numeroProcesso || !isValidCnjMod97(src.numeroProcesso)) continue;
    const movimentos = Array.isArray(src.movimentos) ? src.movimentos : [];
    const ultimoMov = movimentos.length > 0 ? movimentos[movimentos.length - 1] : null;
    const resumo = [
      src.classe?.nome,
      Array.isArray(src.assuntos) ? src.assuntos.map((a) => a.nome).filter(Boolean).join(", ") : "",
      ultimoMov ? `Último movimento: ${ultimoMov.nome}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    items.push({
      fonte: "DataJud",
      cnj: formatCnj(src.numeroProcesso),
      tribunal: (src.tribunal || index).toUpperCase(),
      orgao: src.orgaoJulgador?.nome || src.grau || "",
      data: ultimoMov?.dataHora ? String(ultimoMov.dataHora).slice(0, 10) : "",
      tipo: src.classe?.nome || "Processo DataJud",
      tema: classifyTheme(resumo),
      desfecho: classifyOutcome(ultimoMov?.nome || ""),
      trecho: resumo.slice(0, 400),
    });
  }

  return { totalApi: data?.hits?.total?.value ?? items.length, items };
}

function runSelfTest() {
  const checks = [
    [isValidCnjMod97("0000970-88.2025.5.05.0121"), true, "CNJ válido GLCM (TRT5)"],
    [isValidCnjMod97("0101440-81.2025.5.01.0043"), true, "CNJ válido GLCM (TRT1)"],
    [isValidCnjMod97("0000970-99.2025.5.05.0121"), false, "CNJ com DV inválido"],
    [isValidCnjMod97("12345"), false, "CNJ incompleto"],
    [classifyOutcome("Julgo procedente em parte o pedido"), "Parcial", "Classificação parcial"],
    [classifyTheme("Supressão de folgas Lei 5.811 embarcado"), "confinamento", "Classificação confinamento"],
  ];

  let failed = 0;
  for (const [actual, expected, label] of checks) {
    if (actual !== expected) {
      console.error(`[FALHOU] ${label}: obtido=${actual}, esperado=${expected}`);
      failed++;
    } else {
      console.log(`[OK] ${label}`);
    }
  }
  if (failed > 0) process.exit(1);
  console.log("Self-test radar-jurisprudencia passou 6/6 casos (EXIT CODE 0).");
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--self-test") {
      args.selfTest = true;
    } else if (a.startsWith("--") && i + 1 < argv.length) {
      args[a.slice(2)] = argv[++i];
    }
  }
  return args;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1]?.endsWith("radar-jurisprudencia.mjs")) {
  const args = parseArgs(process.argv.slice(2));
  if (args.selfTest) {
    runSelfTest();
  } else {
    const fonte = (args.fonte || "djen").toLowerCase();
    const runner =
      fonte === "datajud"
        ? searchDatajud({ tribunal: args.tribunal || "trt5", cnj: args.cnj, texto: args.texto, limite: args.limite })
        : searchDjen({
            tribunal: args.tribunal || "TRT5",
            parte: args.parte,
            texto: args.texto,
            inicio: args.inicio,
            fim: args.fim,
            limite: args.limite,
          });

    runner
      .then((out) => {
        console.log(JSON.stringify(out, null, 2));
      })
      .catch((err) => {
        console.error(err.message || err);
        process.exit(1);
      });
  }
}
