import { useState } from "react";
import { Sparkles, Printer, BarChart3, ShieldCheck, Layers, Search } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RadarExpansaoView } from "@/components/radar/RadarExpansaoView";
import { BuscaJurisprudencialCard } from "@/components/radar/BuscaJurisprudencialCard";
import { ValidacaoRadarSections } from "@/pages/ValidacaoRadar";

type BlocoAtivo = "todos" | "resumo" | "atuais" | "expansao" | "consulta";

const BLOCOS: { id: BlocoAtivo; label: string; icon: typeof BarChart3 }[] = [
  { id: "todos", label: "Visão Completa", icon: Sparkles },
  { id: "resumo", label: "Resumo Executivo", icon: BarChart3 },
  { id: "atuais", label: "Teses Atuais & Pontos Cegos", icon: Layers },
  { id: "expansao", label: "Expansão & Blindagem", icon: ShieldCheck },
  { id: "consulta", label: "Consulta Pública ao Vivo", icon: Search },
];

export default function ValidacaoTeses() {
  const [blocoAtivo, setBlocoAtivo] = useState<BlocoAtivo>("todos");

  const mostrar = (id: Exclude<BlocoAtivo, "todos">) => blocoAtivo === "todos" || blocoAtivo === id;

  return (
    <div className="min-h-screen bg-muted/20">
      <AppHeader />

      <main className="container max-w-7xl py-8 space-y-8">
        {/* CABEÇALHO UNIFICADO */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Validação de Teses</h1>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 text-xs font-semibold">
                Datalake 2.0
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Central única de inteligência jurídica: resumo da carteira auditada, teses em operação, novas oportunidades, teses barradas e consulta pública aos tribunais.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto print:hidden">
            <Button variant="outline" size="sm" className="h-9 text-xs gap-1.5" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5 text-muted-foreground" />
              Salvar em PDF
            </Button>
          </div>
        </div>

        {/* NAVEGAÇÃO DOS 4 BLOCOS */}
        <div className="flex flex-wrap gap-2 rounded-lg border bg-card p-1.5 shadow-sm print:hidden">
          {BLOCOS.map((b) => {
            const Icon = b.icon;
            const ativo = blocoAtivo === b.id;
            return (
              <Button
                key={b.id}
                type="button"
                variant={ativo ? "default" : "ghost"}
                size="sm"
                onClick={() => setBlocoAtivo(b.id)}
                className="h-8 text-xs gap-1.5"
              >
                <Icon className="h-3.5 w-3.5" />
                {b.label}
              </Button>
            );
          })}
        </div>

        {/* BLOCO 1: RESUMO EXECUTIVO */}
        {mostrar("resumo") && (
          <section id="bloco-resumo" className="space-y-4">
            <div className="border-b pb-2">
              <h2 className="text-lg font-bold tracking-tight text-foreground">1. Resumo Executivo</h2>
              <p className="text-xs text-muted-foreground">
                Indicadores consolidados da base reconciliada, casos piloto auditados e potencial financeiro mapeado.
              </p>
            </div>
            <ValidacaoRadarSections mode="resumo" />
          </section>
        )}

        {/* BLOCO 2: TESES ATUAIS & PONTOS CEGOS */}
        {mostrar("atuais") && (
          <section id="bloco-atuais" className="space-y-4">
            <div className="border-b pb-2">
              <h2 className="text-lg font-bold tracking-tight text-foreground">2. Teses Atuais &amp; Pontos Cegos</h2>
              <p className="text-xs text-muted-foreground">
                Confronto de petições iniciais, pedidos extras de alto impacto, termômetro por Tribunal/Turma e consolidação do DataLake 2.0.
              </p>
            </div>
            <ValidacaoRadarSections mode="atuais" />
          </section>
        )}

        {/* BLOCO 3: EXPANSÃO & BLINDAGEM */}
        {mostrar("expansao") && (
          <section id="bloco-expansao" className="space-y-4">
            <div className="border-b pb-2">
              <h2 className="text-lg font-bold tracking-tight text-foreground">3. Expansão &amp; Blindagem</h2>
              <p className="text-xs text-muted-foreground">
                8 novas teses estratégicas qualificadas com amostragem de 40 casos reais e 7 teses barradas para evitar risco de sucumbência.
              </p>
            </div>
            <RadarExpansaoView />
          </section>
        )}

        {/* BLOCO 4: CONSULTA PÚBLICA AO VIVO */}
        {mostrar("consulta") && (
          <section id="bloco-consulta" className="space-y-4">
            <div className="border-b pb-2">
              <h2 className="text-lg font-bold tracking-tight text-foreground">4. Consulta Pública ao Vivo</h2>
              <p className="text-xs text-muted-foreground">
                Pesquisa direta nos diários e acervos públicos dos tribunais (DJEN e CNJ) para lastro probatório imediato.
              </p>
            </div>
            <BuscaJurisprudencialCard />
          </section>
        )}
      </main>

      <footer className="border-t bg-card py-5 text-center text-xs text-muted-foreground mt-12 print:hidden">
        Sistema Jurídico &middot; GLCM Advocacia &middot; Validação de Teses
      </footer>
    </div>
  );
}
