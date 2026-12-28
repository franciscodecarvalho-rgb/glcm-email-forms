// Edge function: radar-jurisprudencia
// Consulta pública ao vivo no DJEN (PJe) e DataJud (CNJ) com validação
// determinística de CNJ (Módulo 97). Exige usuário autenticado no aplicativo.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const DEFAULT_DATAJUD_PUBLIC_KEY =
  "APIKey TXpyMllLSUJIOW84aDU4bldtY2M6ZnQxaTN0WkxRcENaanQzWU9aRGw2dw==";

let cachedDatajudKey: string | null = null;

async function refreshDatajudPublicKey(): Promise<string | null> {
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

function normalizeCnj(raw: unknown): string {
  return String(raw ?? "").replace(/\D+/g, "");
}

function isValidCnjMod97(raw: unknown): boolean {
  const digits = normalizeCnj(raw);
  if (digits.length !== 20) return false;
  const nnnnnnn = digits.slice(0, 7);
  const dd = digits.slice(7, 9);
  const resto = digits.slice(9, 20);
  const base = BigInt(`${nnnnnnn}${resto}00`);
  const expected = String(98n - (base % 97n)).padStart(2, "0");
  return dd === expected;
}

function formatCnj(raw: unknown): string {
  const d = normalizeCnj(raw);
  if (d.length !== 20) return String(raw ?? "");
  return `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16, 20)}`;
}

function classifyTheme(text: string): string {
  const t = text.toLowerCase();
  if (/5\.?811|confinamento|folga|embarcad|14x21|14x14|repouso/.test(t)) return "confinamento";
  if (/banco de horas|hora[s]? extra[s]?|compensac|sobrejornada|dsr|rsr|1513/.test(t)) return "banco_horas";
  if (/petros|ppsp|equacionamento|paridade|previd[eê]ncia complementar/.test(t)) return "ppsp";
  if (/hora repouso alimenta|hra|imposto de renda|irpf/.test(t)) return "hra";
  return "outros";
}

function classifyOutcome(text: string): "Procedente" | "Parcial" | "Improcedente" | "Em tramitação" {
  const t = text.toLowerCase();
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

function sanitizarTexto(v: unknown, maxLen = 160): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, maxLen) : "";
}

function sanitizarData(v: unknown): string {
  if (typeof v !== "string") return "";
  const m = /^(\d{4}-\d{2}-\d{2})$/.exec(v.trim());
  return m ? m[1] : "";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
    const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "Missing token" }, 401);

    const userClient = createClient(SUPABASE_URL, ANON, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json({ error: "Unauthorized" }, 401);

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const fonte = body.fonte === "datajud" ? "datajud" : "djen";
    const tribunal = sanitizarTexto(body.tribunal, 20) || "TRT5";
    const parte = sanitizarTexto(body.parte, 120);
    const texto = sanitizarTexto(body.texto, 160);
    const cnj = normalizeCnj(body.cnj);
    const dataInicio = sanitizarData(body.dataInicio);
    const dataFim = sanitizarData(body.dataFim);
    const limite = Math.min(Math.max(Number(body.limite) || 20, 1), 50);

    if (fonte === "djen") {
      if (!parte && !texto) {
        return json({ error: "Informe parte ou termo de busca." }, 400);
      }
      const params = new URLSearchParams({
        siglaTribunal: tribunal.toUpperCase(),
        pagina: "1",
        itensPorPagina: String(limite),
      });
      if (parte) params.set("nomeParte", parte);
      if (texto) params.set("texto", texto);
      if (dataInicio) params.set("dataDisponibilizacaoInicio", dataInicio);
      if (dataFim) params.set("dataDisponibilizacaoFim", dataFim);

      const resp = await fetch(`https://comunicaapi.pje.jus.br/api/v1/comunicacao?${params.toString()}`);
      if (!resp.ok) {
        return json({ disponivel: false, motivo: `Consulta ao tribunal indisponível (${resp.status}).`, items: [] }, 200);
      }
      const data = await resp.json();
      const vistos = new Set<string>();
      const items = [];
      for (const it of data.items ?? []) {
        const rawCnj = it.numeroprocessocommascara ?? it.numeroProcesso;
        if (!rawCnj || !isValidCnjMod97(rawCnj)) continue;
        const cnjFmt = formatCnj(rawCnj);
        if (vistos.has(cnjFmt)) continue;
        vistos.add(cnjFmt);
        const trecho = String(it.texto ?? "").replace(/\s+/g, " ").trim();
        items.push({
          fonte: "DJEN",
          cnj: cnjFmt,
          tribunal: String(it.siglaTribunal ?? tribunal.toUpperCase()),
          orgao: String(it.nomeOrgao ?? ""),
          data: String(it.data_disponibilizacao ?? ""),
          tipo: String(it.tipoComunicacao ?? it.tipoDocumento ?? "Publicação"),
          tema: classifyTheme(trecho),
          desfecho: classifyOutcome(trecho),
          trecho: trecho.slice(0, 360),
        });
      }
      return json({ disponivel: true, fonte: "djen", total: Number(data.count ?? items.length), items });
    }

    // Fonte: DataJud (CNJ)
    if (cnj.length !== 20 && !texto) {
      return json({ error: "Informe um número de processo válido (20 dígitos) ou termo de busca." }, 400);
    }
    const index = tribunal.toLowerCase().replace(/[^a-z0-9]/g, "") || "trt5";
    const apiKey = Deno.env.get("DATAJUD_API_KEY") || cachedDatajudKey || DEFAULT_DATAJUD_PUBLIC_KEY;
    const query =
      cnj.length === 20
        ? { match: { numeroProcesso: cnj } }
        : { query_string: { query: texto } };

    const endpoint = `https://api-publica.datajud.cnj.jus.br/api_publica_${index}/_search`;
    const payloadStr = JSON.stringify({ size: limite, query });

    let resp = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: apiKey, "Content-Type": "application/json" },
      body: payloadStr,
    });

    if ((resp.status === 401 || resp.status === 403) && !Deno.env.get("DATAJUD_API_KEY")) {
      const freshKey = await refreshDatajudPublicKey();
      if (freshKey && freshKey !== apiKey) {
        resp = await fetch(endpoint, {
          method: "POST",
          headers: { Authorization: freshKey, "Content-Type": "application/json" },
          body: payloadStr,
        });
      }
    }
    if (!resp.ok) {
      return json({ disponivel: false, motivo: `Consulta ao acervo CNJ indisponível (${resp.status}).`, items: [] }, 200);
    }
    const data = await resp.json();
    const items = [];
    for (const hit of data?.hits?.hits ?? []) {
      const src = hit._source ?? {};
      if (!src.numeroProcesso || !isValidCnjMod97(src.numeroProcesso)) continue;
      const movimentos = Array.isArray(src.movimentos) ? src.movimentos : [];
      const ultimoMov = movimentos.length > 0 ? movimentos[movimentos.length - 1] : null;
      const resumo = [
        src.classe?.nome,
        Array.isArray(src.assuntos) ? src.assuntos.map((a: { nome?: string }) => a.nome).filter(Boolean).join(", ") : "",
        ultimoMov?.nome ? `Último movimento: ${ultimoMov.nome}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      items.push({
        fonte: "DataJud",
        cnj: formatCnj(src.numeroProcesso),
        tribunal: String(src.tribunal ?? index).toUpperCase(),
        orgao: String(src.orgaoJulgador?.nome ?? src.grau ?? ""),
        data: ultimoMov?.dataHora ? String(ultimoMov.dataHora).slice(0, 10) : "",
        tipo: String(src.classe?.nome ?? "Processo"),
        tema: classifyTheme(resumo),
        desfecho: classifyOutcome(String(ultimoMov?.nome ?? "")),
        trecho: resumo.slice(0, 360),
      });
    }
    return json({
      disponivel: true,
      fonte: "datajud",
      total: Number(data?.hits?.total?.value ?? items.length),
      items,
    });
  } catch {
    return json({ disponivel: false, motivo: "Não foi possível concluir a consulta aos tribunais.", items: [] }, 200);
  }
});
