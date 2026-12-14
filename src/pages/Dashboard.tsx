import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, FolderOpen, X, Filter, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CasoStatus, STATUS_LABEL, STATUS_ORDER } from "@/lib/status";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import { CasoFlagBadge } from "@/components/CasoFlagBadge";
import { Badge } from "@/components/ui/badge";
import { CODIGOS_ALERTA, encontrarRubricasAlerta } from "@/lib/alertas-rubricas";
import { extrairUfEndereco, UF_SEM_INFORMACAO, type UfSigla } from "@/lib/uf";

type Caso = {
  id: string;
  importacao_concluida: boolean;
  created_at: string;
  status: string;
  origem: string;
  nome_cliente: string | null;
  endereco?: unknown;
  mesclado_em: string | null;
  mesclado_at: string | null;
  possivel_duplicata_de: string | null;
  cliente_recorrente_ref: string | null;
};

const CASOS_POR_LOTE_DE_RUBRICAS = 25;
const FILTRO_CODIGOS_ALERTA = CODIGOS_ALERTA.map((codigo) => `codigo.like.*${codigo}*`).join(",");

export default function Dashboard() {
  const [casos, setCasos] = useState<Caso[]>([]);
  const [estadoCasos, setEstadoCasos] = useState<"carregando" | "ok" | "erro">("carregando");
  const [tentativa, setTentativa] = useState(0);
  const [rubricasPorCaso, setRubricasPorCaso] = useState<Record<string, string[] | null>>({});
  const [carregandoRubricas, setCarregandoRubricas] = useState(false);
  const [filter, setFilter] = useState<"all" | CasoStatus>("all");
  const [ufFilter, setUfFilter] = useState<"all" | typeof UF_SEM_INFORMACAO | UfSigla>("all");
  const nav = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function carregarCasos() {
      setEstadoCasos("carregando");
      const { data, error } = await supabase
        .from("casos")
        .select("id, importacao_concluida, created_at, status, origem, nome_cliente, endereco, mesclado_em, mesclado_at, possivel_duplicata_de, cliente_recorrente_ref")
        .eq("importacao_concluida", true)
        .order("created_at", { ascending: false })
        .abortSignal(signal);

      if (signal.aborted) return;
      if (error) {
        setEstadoCasos("erro");
        return;
      }

      const lista = data ?? [];
      const ids = lista.filter((caso) => !caso.mesclado_em).map((caso) => caso.id);
      setCasos(lista);
      setEstadoCasos("ok");
      setRubricasPorCaso({});
      setCarregandoRubricas(ids.length > 0);

      for (let inicio = 0; inicio < ids.length; inicio += CASOS_POR_LOTE_DE_RUBRICAS) {
        const lote = ids.slice(inicio, inicio + CASOS_POR_LOTE_DE_RUBRICAS);
        const { data: linhas, error: erroRubricas } = await supabase
          .from("casos")
          .select("id, contracheques(id, itens_contracheque(codigo))")
          .in("id", lote)
          .or(FILTRO_CODIGOS_ALERTA, { referencedTable: "contracheques.itens_contracheque" })
          .abortSignal(signal);
        if (signal.aborted) return;

        const resultado: Record<string, string[] | null> = {};
        for (const id of lote) resultado[id] = erroRubricas ? null : [];
        for (const caso of linhas ?? []) {
          resultado[caso.id] = encontrarRubricasAlerta(caso.contracheques).map((rubrica) => rubrica.codigo);
        }
        setRubricasPorCaso((anteriores) => ({ ...anteriores, ...resultado }));
      }
      setCarregandoRubricas(false);
    }

    void carregarCasos();
    return () => controller.abort();
  }, [tentativa]);

  useEffect(() => {
    const ch = supabase
      .channel("casos-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "casos" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const novo = payload.new as Caso;
          if (novo.importacao_concluida === false) return;
          setCasos((prev) => [novo, ...prev.filter((c) => c.id !== novo.id)]);
          if (novo.origem === "n8n") {
            toast.message("Novo caso recebido por email", {
              description: "Deseja abrir agora?",
              action: { label: "Abrir", onClick: () => nav(`/casos/${novo.id}`) },
            });
          }
        } else if (payload.eventType === "UPDATE") {
          const upd = payload.new as Caso;
          if (upd.importacao_concluida === false) {
            setCasos((prev) => prev.filter((c) => c.id !== upd.id));
          } else {
            setCasos((prev) => {
              const existe = prev.some((c) => c.id === upd.id);
              return existe
                ? prev.map((c) => (c.id === upd.id ? { ...c, ...upd } : c))
                : [upd, ...prev];
            });
          }
        } else if (payload.eventType === "DELETE") {
          setCasos((prev) => prev.filter((c) => c.id !== payload.old.id));
        }
      })
      .subscribe();

    return () => { void supabase.removeChannel(ch); };
  }, [nav]);

  const cancelar = async (id: string) => {
    const { error } = await supabase.from("casos").update({ status: "cancelado" }).eq("id", id);
    if (error) toast.error("Falha ao cancelar"); else toast.success("Caso cancelado");
  };

  // Oculta casos que foram mesclados em outros (continuam acessíveis pelo redirect)
  const visiveis = useMemo(() => casos.filter((c) => !c.mesclado_em), [casos]);
  const { ufsDisponiveis, temSemUf } = useMemo(() => {
    const ufs = new Set<UfSigla>();
    let semUf = false;
    for (const c of visiveis) {
      const uf = extrairUfEndereco(c.endereco);
      if (uf) ufs.add(uf);
      else semUf = true;
    }
    return {
      ufsDisponiveis: Array.from(ufs).sort(),
      temSemUf: semUf,
    };
  }, [visiveis]);

  const filtered = useMemo(() => {
    return visiveis.filter((c) => {
      if (filter !== "all" && c.status !== filter) return false;
      if (ufFilter !== "all") {
        const uf = extrairUfEndereco(c.endereco);
        if (ufFilter === UF_SEM_INFORMACAO) {
          if (uf !== null) return false;
        } else if (uf !== ufFilter) {
          return false;
        }
      }
      return true;
    });
  }, [visiveis, filter, ufFilter]);

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="container py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Casos</h1>
            <p className="text-sm text-muted-foreground">Gerencie todos os processos abertos no escritório.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild>
              <Link to="/casos/novo"><Plus className="mr-2 h-4 w-4" />Novo Caso</Link>
            </Button>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filter} onValueChange={(v) => setFilter(v as "all" | CasoStatus)}>
            <SelectTrigger className="w-64" aria-label="Filtrar por status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              {STATUS_ORDER.map((s) => (
                <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <MapPin className="ml-1 h-4 w-4 text-muted-foreground" />
          <Select value={ufFilter} onValueChange={(v) => setUfFilter(v as "all" | typeof UF_SEM_INFORMACAO | UfSigla)}>
            <SelectTrigger className="w-48" aria-label="Filtrar por UF"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as UFs</SelectItem>
              {ufsDisponiveis.map((uf) => (
                <SelectItem key={uf} value={uf}>{uf}</SelectItem>
              ))}
              {temSemUf && <SelectItem value={UF_SEM_INFORMACAO}>Sem UF informada</SelectItem>}
            </SelectContent>
          </Select>
          {estadoCasos === "ok" && <span className="text-sm text-muted-foreground">{filtered.length} caso(s)</span>}
        </div>

        <div className="rounded-lg border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[110px]">ID</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="w-[80px]">UF</TableHead>
                <TableHead>Origem</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rubricas Encontradas</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {estadoCasos === "carregando" && filtered.length === 0 && (
                <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground" role="status">Carregando casos…</TableCell></TableRow>
              )}
              {estadoCasos === "erro" && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center">
                    <p role="alert" className="mb-3 text-destructive">Não foi possível carregar os casos.</p>
                    <Button variant="outline" onClick={() => setTentativa((atual) => atual + 1)}>
                      Tentar novamente
                    </Button>
                  </TableCell>
                </TableRow>
              )}
              {estadoCasos === "ok" && filtered.length === 0 && (
                <TableRow><TableCell colSpan={8} className="py-10 text-center text-muted-foreground">Nenhum caso encontrado.</TableCell></TableRow>
              )}
              {filtered.map((c) => {
                const rubricas = rubricasPorCaso[c.id];
                const uf = extrairUfEndereco(c.endereco);
                return (
                <TableRow key={c.id} className="cursor-pointer" onClick={() => nav(`/casos/${c.id}`)}>
                  <TableCell className="font-mono text-xs">{c.id.slice(0, 8)}</TableCell>
                  <TableCell>{format(new Date(c.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}</TableCell>
                  <TableCell>{c.nome_cliente ?? <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell>
                    {uf ? <Badge variant="outline" className="font-mono text-xs">{uf}</Badge> : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell><span className="text-xs uppercase tracking-wide text-muted-foreground">{c.origem}</span></TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge status={c.status} />
                      {c.possivel_duplicata_de && <CasoFlagBadge flag="possivel_duplicata" />}
                      {c.cliente_recorrente_ref && <CasoFlagBadge flag="cliente_recorrente" />}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {rubricas?.length ? rubricas.map((codigo) => (
                        <Badge key={codigo} variant="destructive">{codigo}</Badge>
                      )) : (
                        <span className="text-muted-foreground">
                          {rubricas === null ? "Indisponíveis" : rubricas === undefined && carregandoRubricas ? "Carregando…" : "—"}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="sm" onClick={() => nav(`/casos/${c.id}`)}>
                      <FolderOpen className="mr-1 h-4 w-4" />Abrir
                    </Button>
                    {c.status !== "cancelado" && c.status !== "concluido" && (
                      <Button variant="ghost" size="sm" onClick={() => cancelar(c.id)}>
                        <X className="mr-1 h-4 w-4" />Cancelar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
}
