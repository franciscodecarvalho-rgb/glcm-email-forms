import { useState } from "react";
import { Loader2, Search, ShieldCheck, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type JurisprudenciaItem = {
  fonte: string;
  cnj: string;
  tribunal: string;
  orgao: string;
  data: string;
  tipo: string;
  tema: string;
  desfecho: "Procedente" | "Parcial" | "Improcedente" | "Em tramitação";
  trecho: string;
};

type BuscaResponse = {
  disponivel: boolean;
  motivo?: string;
  total?: number;
  items?: JurisprudenciaItem[];
};

const TRIBUNAIS = ["TRT5", "TRT1", "TRT2", "TRT20", "TRF1", "TRF2", "TRF3", "TRF5", "TJBA"];

export function formatarDataBr(valor?: string | null): string {
  const texto = String(valor ?? "").trim();
  if (!texto) return "—";
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  return texto;
}

function badgeVariantForOutcome(desfecho: JurisprudenciaItem["desfecho"]): string {
  if (desfecho === "Procedente") return "border-emerald-200 bg-emerald-50 text-emerald-800";
  if (desfecho === "Parcial") return "border-amber-200 bg-amber-50 text-amber-800";
  if (desfecho === "Improcedente") return "border-red-200 bg-red-50 text-red-700";
  return "border-slate-200 bg-slate-50 text-slate-700";
}

export function BuscaJurisprudencialCard() {
  const [fonte, setFonte] = useState<"djen" | "datajud">("djen");
  const [tribunal, setTribunal] = useState("TRT5");
  const [parte, setParte] = useState("PETROLEO BRASILEIRO");
  const [termoOuCnj, setTermoOuCnj] = useState("5.811");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultados, setResultados] = useState<JurisprudenciaItem[]>([]);
  const [totalEncontrado, setTotalEncontrado] = useState<number | null>(null);
  const [consultado, setConsultado] = useState(false);

  async function handleConsultar(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErro(null);

    try {
      const payload =
        fonte === "djen"
          ? { fonte, tribunal, parte: parte.trim(), texto: termoOuCnj.trim(), limite: 15 }
          : {
              fonte,
              tribunal,
              cnj: termoOuCnj.replace(/\D+/g, "").length === 20 ? termoOuCnj.trim() : "",
              texto: termoOuCnj.replace(/\D+/g, "").length === 20 ? "" : termoOuCnj.trim(),
              limite: 15,
            };

      const { data, error } = await supabase.functions.invoke<BuscaResponse>("radar-jurisprudencia", {
        body: payload,
      });

      if (error) {
        setErro("Não foi possível consultar os tribunais no momento.");
        setResultados([]);
        setTotalEncontrado(null);
      } else if (!data?.disponivel) {
        setErro(data?.motivo || "Consulta temporariamente indisponível.");
        setResultados([]);
        setTotalEncontrado(null);
      } else {
        setResultados(data.items ?? []);
        setTotalEncontrado(data.total ?? (data.items?.length ?? 0));
      }
      setConsultado(true);
    } catch {
      setErro("Não foi possível concluir a consulta.");
      setResultados([]);
      setTotalEncontrado(null);
      setConsultado(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="border-primary/20 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-bold">
              Consulta Pública de Tribunais (DJEN / CNJ)
            </CardTitle>
          </div>
          <Badge variant="outline" className="text-[11px] gap-1 text-emerald-700 border-emerald-200 bg-emerald-50">
            <ShieldCheck className="h-3 w-3" />
            Precedentes Públicos Auditados
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Pesquisa em tempo real de publicações e andamentos nos tribunais. Os processos exibidos são precedentes públicos externos e não se confundem com a carteira de clientes do escritório.
        </p>
      </CardHeader>

      <CardContent className="space-y-4">
        <form onSubmit={handleConsultar} className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-2">
            <label htmlFor="radar-fonte" className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Base de Consulta
            </label>
            <select
              id="radar-fonte"
              value={fonte}
              onChange={(e) => setFonte(e.target.value as "djen" | "datajud")}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="djen">Diário da Justiça (DJEN)</option>
              <option value="datajud">Acervo Nacional (CNJ)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="radar-tribunal" className="mb-1 block text-[11px] font-medium text-muted-foreground">
              Tribunal
            </label>
            <select
              id="radar-tribunal"
              value={tribunal}
              onChange={(e) => setTribunal(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {TRIBUNAIS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {fonte === "djen" && (
            <div className="md:col-span-3">
              <label htmlFor="radar-parte" className="mb-1 block text-[11px] font-medium text-muted-foreground">
                Parte / Réu
              </label>
              <Input
                id="radar-parte"
                value={parte}
                onChange={(e) => setParte(e.target.value)}
                placeholder="Ex.: PETROLEO BRASILEIRO"
                className="h-9 text-xs"
              />
            </div>
          )}

          <div className={fonte === "djen" ? "md:col-span-3" : "md:col-span-6"}>
            <label htmlFor="radar-termo" className="mb-1 block text-[11px] font-medium text-muted-foreground">
              {fonte === "djen" ? "Termo ou Tese" : "Número do Processo ou Termo"}
            </label>
            <Input
              id="radar-termo"
              value={termoOuCnj}
              onChange={(e) => setTermoOuCnj(e.target.value)}
              placeholder={fonte === "djen" ? "Ex.: 5.811, horas extras, petros" : "Ex.: 0000970-88.2025.5.05.0121"}
              className="h-9 text-xs"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <Button type="submit" size="sm" disabled={loading} className="h-9 w-full text-xs gap-1.5">
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              {loading ? "Consultando..." : "Consultar"}
            </Button>
          </div>
        </form>

        {erro && (
          <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        {consultado && !erro && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Exibindo <strong>{resultados.length}</strong> registro(s) validado(s)
                {totalEncontrado !== null ? ` (total localizado: ${totalEncontrado})` : ""}.
              </span>
            </div>

            {resultados.length === 0 ? (
              <div className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
                Nenhum processo com número validado foi encontrado para os filtros informados.
              </div>
            ) : (
              <div className="rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="text-[11px]">Processo</TableHead>
                      <TableHead className="text-[11px]">Tribunal / Órgão</TableHead>
                      <TableHead className="text-[11px]">Data</TableHead>
                      <TableHead className="text-[11px]">Desfecho</TableHead>
                      <TableHead className="text-[11px]">Trecho / Andamento</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {resultados.map((item) => (
                      <TableRow key={`${item.fonte}-${item.cnj}`}>
                        <TableCell className="font-mono text-xs font-semibold whitespace-nowrap">
                          {item.cnj}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-medium">{item.tribunal}</div>
                          <div className="text-[11px] text-muted-foreground">{item.orgao || item.tipo}</div>
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap">{formatarDataBr(item.data)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[10px] ${badgeVariantForOutcome(item.desfecho)}`}>
                            {item.desfecho}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-[11px] text-muted-foreground max-w-md">
                          {item.trecho || "Sem resumo disponível."}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
