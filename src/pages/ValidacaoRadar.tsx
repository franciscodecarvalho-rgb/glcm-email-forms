import { useState } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileText,
  Landmark,
  PenLine,
  Printer,
  Radar,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { AppHeader } from "@/components/AppHeader";
import { BuscaJurisprudencialCard } from "@/components/radar/BuscaJurisprudencialCard";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type TemaChave = "banco_horas" | "confinamento" | "ppsp" | "hra";
type RiscoNivel = "Mínimo" | "Baixo" | "Médio" | "Alto";

export type DecisaoEvidencia = {
  id: string;
  data: string;
  processo: string;
  tribunalTurma: string;
  desfecho: "Procedente" | "Parcial" | "Improcedente" | "Em andamento";
  fundamento: string;
};

export type TurmaItem = {
  nome: string;
  taxa: string;
  classe: string;
  pos: string;
  risco: RiscoNivel;
  statusGlcm?: "PRIORITARIO" | "ATIVO" | "MODERADO" | "BLOQUEADO";
  bloqueioMensagem?: string;
  ultimasDecisoes: DecisaoEvidencia[];
};

type TemaConfig = {
  chave: TemaChave;
  sub: string;
  label: string;
  tag: string;
  titulo: string;
  descricao: string;
  procedencia: number;
  parcial: number;
  improcedencia: number;
  turmas: TurmaItem[];
  paradigma: string;
  decisao: {
    data: string;
    processo: string;
    orgao: string;
    reu: string;
    teor: string;
    extra: string;
  };
};

const PONTOS_CEGOS = [
  {
    badge: "Pedido 01 Omitido",
    badgeClass: "border-red-200 bg-red-50 text-red-700",
    ganho: "+R$ 40k a R$ 60k",
    titulo: "Dano Existencial por Confinamento Prolongado",
    atual: "Apenas o valor simples das folgas suprimidas da Lei 5.811/72 (pagamento patrimonial básico).",
    vencedor:
      "Cumulação autônoma de Dano Moral Existencial pela privação do convívio familiar quando o embarque supera 14 dias contínuos, com condenações entre R$ 30.000 e R$ 50.000 por petroleiro.",
    rodapeLabel: "Acolhimento TRT5/TRT1:",
    rodapeValor: "68% das Turmas",
  },
  {
    badge: "Pedido 02 Omitido",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
    ganho: "+R$ 55k a R$ 110k",
    titulo: "Reflexos no Salário Real de Benefício (Petros)",
    atual: "Apenas recolhimento formal da cota patronal à Petros, sem requerer a retificação atuarial do benefício.",
    vencedor:
      "As horas extras habituais integram o Salário de Participação, gerando revisão vitalícia do Salário Real de Benefício (SRB) na Petros e multiplicando o valor da execução.",
    rodapeLabel: "Acolhimento TST:",
    rodapeValor: "Pacificado SDI-1",
  },
  {
    badge: "Pedido 03 Omitido",
    badgeClass: "border-blue-200 bg-blue-50 text-blue-800",
    ganho: "+R$ 25k a R$ 45k",
    titulo: "Horas de Heliponto & Aeroporto (Art. 4º CLT)",
    atual: "Horas computadas somente a partir do embarque efetivo na plataforma.",
    vencedor:
      "Tempo de apresentação prévia, inspeção de bagagem, briefing e espera do helicóptero nos aeroportos (Salvador, Macaé, Cabo Frio) constitui tempo à disposição pago como hora extra.",
    rodapeLabel: "Acolhimento TRT5 (Bahia):",
    rodapeValor: "84% de Êxito · TRT20 (SE): Bloqueado",
  },
] as const;

const DADOS_TEMAS: Record<TemaChave, TemaConfig> = {
  banco_horas: {
    chave: "banco_horas",
    sub: "Rubrica 1513 · HE (1603)",
    label: "1. Banco de Horas",
    tag: "Rubrica 1513 · HE (1603)",
    titulo: "1. Banco de Horas (Petrobras & Braskem)",
    descricao:
      "Invalidade de quitação incompleta, não incidência de reflexos legais e descumprimento habitual das janelas de compensação normativas.",
    procedencia: 5.1,
    parcial: 43.5,
    improcedencia: 51.4,
    turmas: [
      {
        nome: "TRT5 (BA) · 2ª Turma",
        taxa: "46,2%",
        classe: "text-amber-700",
        pos: "Nulidade pacífica do acordo tácito com adicional de 50% (Base DJEN: 52 julgados)",
        risco: "Médio",
        statusGlcm: "PRIORITARIO",
        ultimasDecisoes: [
          {
            id: "bh-ba2-1",
            data: "20/03/2026",
            processo: "0000970-88.2025.5.05.0121",
            tribunalTurma: "TRT-5 · VT Candeias",
            desfecho: "Procedente",
            fundamento: "Caso Jorge Luis Gois: Nulidade de banco de horas (rubrica 1513) e reflexos integrais em RSR, Férias e FGTS (R$ 60.762,09).",
          },
          {
            id: "bh-ba2-2",
            data: "02/12/2026",
            processo: "0000655-04.2022.5.05.0012",
            tribunalTurma: "TRT5 · Primeira Turma",
            desfecho: "Parcial",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO PRIMEIRA TURMA Relator: LUCIANO DOREA MARTINEZ CARREIRO ROT 00006...",
          },
          {
            id: "bh-ba2-3",
            data: "10/11/2025",
            processo: "0000324-26.2023.5.05.0161",
            tribunalTurma: "TRT-5 · 2ª Turma",
            desfecho: "Procedente",
            fundamento: "Caso Edson Santos Sena: Invalidade da compensação tácita e deferimento de reflexos em férias, 13º e repouso.",
          },
          {
            id: "bh-ba2-4",
            data: "25/08/2025",
            processo: "0000788-21.2021.5.05.0161",
            tribunalTurma: "TRT-5 · 2ª Turma",
            desfecho: "Procedente",
            fundamento: "Caso Jorge Eduardo de Góis: Condenação em reflexos e repercussões salariais de horas extraordinárias na Petrobras.",
          },
          {
            id: "bh-ba2-5",
            data: "15/04/2025",
            processo: "0001546-69.2025.5.05.0222",
            tribunalTurma: "TRT-5 · 2ª VT Alagoinhas",
            desfecho: "Procedente",
            fundamento: "Extrapolação habitual comprovada em perícia contábil; deferido adicional de 50% sobre saldo não compensado e reflexos.",
          },
        ],
      },
      {
        nome: "TRT5 (BA) · 4ª Turma",
        taxa: "46,2%",
        classe: "text-amber-700",
        pos: "Exige perícia contábil nos controles de saldo e rubrica 1513 (Base DJEN: 52 julgados)",
        risco: "Médio",
        statusGlcm: "PRIORITARIO",
        ultimasDecisoes: [
          {
            id: "bh-ba4-1",
            data: "02/12/2026",
            processo: "0001469-35.2014.5.05.0161",
            tribunalTurma: "TRT5 · Vara do Trabalho de Santo Amaro",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO VARA DO TRABALHO DE SANTO AMARO ATOrd 0001469-35.2014.5.05.0161 R...",
          },
          {
            id: "bh-ba4-2",
            data: "02/12/2026",
            processo: "0001922-25.2017.5.05.0161",
            tribunalTurma: "TRT5 · Vara do Trabalho de Santo Amaro",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO VARA DO TRABALHO DE SANTO AMARO ATOrd 0001922-25.2017.5.05.0161 R...",
          },
          {
            id: "bh-ba4-3",
            data: "02/12/2026",
            processo: "0000741-19.2025.5.05.0222",
            tribunalTurma: "TRT5 · Quinta Turma",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO QUINTA TURMA Relator: PAULO CESAR TEMPORAL SOARES ROT 0000741-19....",
          },
          {
            id: "bh-ba4-4",
            data: "02/12/2026",
            processo: "0001818-33.2017.5.05.0161",
            tribunalTurma: "TRT5 · Quinta Turma",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO QUINTA TURMA Relator: LUIS CARLOS GOMES CARNEIRO FILHO AP 0001818...",
          },
          {
            id: "bh-ba4-5",
            data: "01/12/2026",
            processo: "0000393-34.2025.5.05.0017",
            tribunalTurma: "TRT5 · Quarta Turma",
            desfecho: "Parcial",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO QUARTA TURMA Relatora: MIRINAIDE LIMA DE SANTANA CARNEIRO ROT 000...",
          },
        ],
      },
      {
        nome: "TRT1 (RJ) · 6ª Turma",
        taxa: "37,5%",
        classe: "text-red-600 font-bold",
        pos: "Acolhe compensação se houver ACT homologado; exige demonstrativo minucioso (Base DJEN: 32 julgados)",
        risco: "Alto",
        statusGlcm: "ATIVO",
        ultimasDecisoes: [
          {
            id: "bh-rj6-1",
            data: "02/03/2026",
            processo: "0100360-54.2021.5.01.0033",
            tribunalTurma: "TRT-1 · 33ª VT Rio",
            desfecho: "Procedente",
            fundamento: "Trânsito em julgado declarando nulidade da quitação em ACT Transpetro/Petrobras e recálculo SRB.",
          },
          {
            id: "bh-rj6-2",
            data: "14/02/2026",
            processo: "0101418-76.2025.5.01.0284",
            tribunalTurma: "TRT-1 · 4ª VT Campos (RJ)",
            desfecho: "Em andamento",
            fundamento: "Caso Alcirlei Ribeiro Gomes: Réplica pleiteando reflexos de horas extras / banco de horas no DSR/RSR (Cláusula 4.2.1 'd' do ACT, Lei 605/49 e Súmula 172 do TST).",
          },
          {
            id: "bh-rj6-3",
            data: "14/02/2026",
            processo: "0101356-65.2025.5.01.0048",
            tribunalTurma: "TRT-1 · 48ª VT Rio",
            desfecho: "Procedente",
            fundamento: "Caso Bruno da Silva Batalha: Extrapolação habitual na jornada offshore e condenação em reflexos salariais.",
          },
          {
            id: "bh-rj6-4",
            data: "11/12/2025",
            processo: "0101702-90.2016.5.01.0481",
            tribunalTurma: "TRT-1 · 1ª VT Macaé / TST",
            desfecho: "Procedente",
            fundamento: "Adicional de horas extraordinárias e reflexos reconhecidos em acórdão confirmatório do TST.",
          },
          {
            id: "bh-rj6-5",
            data: "19/06/2025",
            processo: "0101398-88.2016.5.01.0482",
            tribunalTurma: "TRT-1 · 2ª VT Macaé / TST",
            desfecho: "Procedente",
            fundamento: "Acórdão TST SBDI-1: Condenação subsidiária da Petrobras ao pagamento de diferenças de sobrejornada em Macaé.",
          },
        ],
      },
      {
        nome: "TRT2 (SP) · 8ª Turma",
        taxa: "61,0%",
        classe: "text-emerald-700",
        pos: "Súmula 85/TST aplicada com rigor contra a Petrobras (Base DJEN: 41 julgados)",
        risco: "Baixo",
        statusGlcm: "MODERADO",
        ultimasDecisoes: [
          {
            id: "bh-sp8-1",
            data: "27/02/2026",
            processo: "1001427-79.2025.5.02.0447",
            tribunalTurma: "TRT-2 · 7ª VT Santos",
            desfecho: "Procedente",
            fundamento: "Caso Luiz Marinho: Nulidade de compensação de jornada em terminal portuário da Petrobras/Transpetro.",
          },
          {
            id: "bh-sp8-2",
            data: "02/12/2026",
            processo: "1000994-78.2025.5.02.0252",
            tribunalTurma: "TRT2 · Vice-Presidência Judicial",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO ANÁLISE DE RECURSOS Relatora: LUCIANA MARIA BUENO CAMARGO DE MAGA...",
          },
          {
            id: "bh-sp8-3",
            data: "02/12/2026",
            processo: "1000958-36.2025.5.02.0252",
            tribunalTurma: "TRT2 · Vice-Presidência Judicial",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO ANÁLISE DE RECURSOS Relatora: SANDRA CURI DE ALMEIDA ROT 1000958-...",
          },
          {
            id: "bh-sp8-4",
            data: "01/12/2026",
            processo: "1000721-93.2025.5.02.0254",
            tribunalTurma: "TRT2 · 4ª Vara do Trabalho de Cubatão",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO 4ª VARA DO TRABALHO DE CUBATÃO ATOrd 1000721-93.2025.5.02.0254 RE...",
          },
          {
            id: "bh-sp8-5",
            data: "01/12/2026",
            processo: "1000798-36.2024.5.02.0255",
            tribunalTurma: "TRT2 · Vice-Presidência Judicial",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO ANÁLISE DE RECURSOS Relatora: LIANE MARTINS CASARIN ROT 1000798-3...",
          },
        ],
      },
      {
        nome: "TRT20 (SE) · Jurisdição Bloqueada",
        taxa: "46,2%",
        classe: "text-amber-700",
        pos: "Jurisprudência hostil consolidada pró-ACT Petrobras (Tema 1046 STF). Diretriz GLCM: Não ajuizar. (Base DJEN: 13 julgados)",
        risco: "Médio",
        statusGlcm: "BLOQUEADO",
        bloqueioMensagem:
          "Bloqueio Operacional: Em razão da fixação da tese vinculante no IRDR Tema 13 (Proc. 0000336-50.2025.5.20.0000) pelo Pleno do TRT20 (validade irrestrita de ACT sob o Tema 1046 do STF), que restringe reflexos de banco de horas exclusivamente ao RSR, a diretoria da GLCM determinou a suspensão definitiva de novas ações de banco de horas nesta praça. Foco direcionado ao TRT5 (Bahia) e TRT1 (Rio).",
        ultimasDecisoes: [
          {
            id: "bh-se-1",
            data: "12/03/2026",
            processo: "0000336-50.2025.5.20.0000",
            tribunalTurma: "TRT-20 · Tribunal Pleno (IRDR Tema 13)",
            desfecho: "Improcedente",
            fundamento: "Tema 1046 STF e IRDR Tema 13: Validade da cláusula do ACT 2023/2025 da Petrobras que limita reflexos do saldo de horas extras apenas ao RSR, rejeitando outros reflexos.",
          },
          {
            id: "bh-se-2",
            data: "23/11/2026",
            processo: "0001088-35.2010.5.20.0004",
            tribunalTurma: "TRT20 · Primeira Turma",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO PRIMEIRA TURMA Relator: JOSENILDO DOS SANTOS CARVALHO AP 0001088...",
          },
          {
            id: "bh-se-3",
            data: "04/11/2026",
            processo: "0000383-54.2026.5.20.0011",
            tribunalTurma: "TRT20 · Gabinete Processante de Recursos",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO ANÁLISE DE RECURSO Relator: JORGE ANTONIO ANDRADE CARDOSO RORSum...",
          },
          {
            id: "bh-se-4",
            data: "03/11/2026",
            processo: "0000230-51.2026.5.20.0001",
            tribunalTurma: "TRT20 · 1ª Vara do Trabalho de Aracaju",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO 1ª VARA DO TRABALHO DE ARACAJU CumSen 0000230-51.2026.5.20.0001 ...",
          },
          {
            id: "bh-se-5",
            data: "26/10/2026",
            processo: "0001712-53.2025.5.20.0006",
            tribunalTurma: "TRT20 · Gabinete Processante de Recursos",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO ANÁLISE DE RECURSO Relator: FABIO TULIO CORREIA RIBEIRO ROT 0001...",
          },
        ],
      },
    ],
    paradigma:
      '\"Reconhecida a natureza eminentemente salarial das horas extraordinárias quitadas a título de Banco de Horas (rubrica 1513), impõe-se a condenação ao pagamento integral das horas excedentes descaracterizadas pela habitualidade (Súmula 85, IV TST) e reflexos sobre RSR, férias (+1/3 e gratificação 2/3), 13º salários, multa de 40% FGTS e recálculo do SRB na Fundação Petros.\"',
    decisao: {
      data: "02/03/2026",
      processo: "0100360-54.2021.5.01.0033",
      orgao: "TRT-1 (RJ) · 33ª Vara do Trabalho do Rio de Janeiro",
      reu: "Petrobras Transporte S.A. (Transpetro / Sistema Petrobras)",
      teor: "Trânsito em julgado definitivo ocorrido em 02/03/2026 reconhecendo a obrigação de pagar os reflexos integrais das horas extras pagas e não compensadas do banco de horas sobre RSR, férias (+ abono 1/3 e gratificação 2/3), 13º salários, FGTS (com 40% em rescisões/PDV) e Petros (parcelas vencidas e vincendas).",
      extra:
        "Referência TRT5 (Bahia): Caso Jorge Luis Gois (Proc. 0000970-88.2025.5.05.0121, VT Candeias) liquidado inicialmente em R$ 60.762,09 exclusivamente em reflexos, frente a direito integral apurado em R$ 165.400,00.",
    },
  },
  confinamento: {
    chave: "confinamento",
    sub: "Lei 5.811/72",
    label: "2. Confinamento & Folgas",
    tag: "Lei 5.811/72 · Plataformas e Refinarias",
    titulo: "2. Confinamento & Supressão de Folgas",
    descricao:
      "Jornada em regime de 14x14 e 14x21. Não concessão do repouso de 24h a cada 24h de confinamento embarcado e atraso de desembarque.",
    procedencia: 3.1,
    parcial: 46.9,
    improcedencia: 50,
    turmas: [
      {
        nome: "TRT5 (BA) · 3ª Turma",
        taxa: "55,0%",
        classe: "text-amber-700",
        pos: "Dobra das folgas suprimidas por atraso de troca de turno (Base DJEN: 20 julgados)",
        risco: "Médio",
        statusGlcm: "PRIORITARIO",
        ultimasDecisoes: [
          {
            id: "cf-ba3-1",
            data: "01/12/2026",
            processo: "0000640-67.2025.5.05.0032",
            tribunalTurma: "TRT5 · Terceira Turma",
            desfecho: "Parcial",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO TERCEIRA TURMA Relatora: SORAYA GESTEIRA DE AZEVEDO LIMA MARQUES ...",
          },
          {
            id: "cf-ba3-2",
            data: "01/12/2026",
            processo: "0000054-80.2015.5.05.0161",
            tribunalTurma: "TRT5 · 3º Núcleo de Justiça 4.0 - Execução",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO 3º NÚCLEO DE JUSTIÇA 4.0 - EXECUÇÃO ATOrd 0000054-80.2015.5.05.01...",
          },
          {
            id: "cf-ba3-3",
            data: "30/11/2026",
            processo: "0000980-12.2014.5.05.0221",
            tribunalTurma: "TRT5 · Primeira Turma",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO PRIMEIRA TURMA Relator: LUCIANO DOREA MARTINEZ CARREIRO AP 000098...",
          },
          {
            id: "cf-ba3-4",
            data: "30/11/2026",
            processo: "0000303-49.2018.5.05.0121",
            tribunalTurma: "TRT5 · Primeira Turma",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO PRIMEIRA TURMA Relatora: ANA PAOLA SANTOS MACHADO DINIZ AP 000030...",
          },
          {
            id: "cf-ba3-5",
            data: "30/11/2026",
            processo: "0000154-54.2025.5.05.0009",
            tribunalTurma: "TRT5 · Gabinete Processante de Recursos",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO ANÁLISE DE RECURSOS Relatora: ANA PAOLA SANTOS MACHADO DINIZ ROT ...",
          },
        ],
      },
      {
        nome: "TRT1 (RJ) · 1ª Turma (Macaé e Campos)",
        taxa: "41,5%",
        classe: "text-amber-700",
        pos: "Inaplicabilidade de ACT quando há extrapolação de 14 dias (Base DJEN: 41 julgados)",
        risco: "Médio",
        statusGlcm: "ATIVO",
        ultimasDecisoes: [
          {
            id: "cf-rj1-1",
            data: "26/08/2026",
            processo: "0101440-81.2025.5.01.0043",
            tribunalTurma: "TRT-1 · 43ª VT Rio / 9ª Turma",
            desfecho: "Procedente",
            fundamento: "Caso Hélio Fernandes Dias Fonte: Ação de Supressão de Folgas (Lei 5.811/72) com liquidação inicial de R$ 61.364,87 frente a potencial integral de R$ 178.900,00.",
          },
          {
            id: "cf-rj1-2",
            data: "26/08/2026",
            processo: "0000062-32.2016.5.01.0000",
            tribunalTurma: "TRT-1 · Tribunal Pleno (IUJ)",
            desfecho: "Procedente",
            fundamento: "Tese Jurídica Prevalecente nº 04 do TRT-1: Invalidade do regime 14x21 da Petrobras em Macaé e pagamento de folgas suprimidas da Lei 5.811/72.",
          },
          {
            id: "cf-rj1-3",
            data: "19/11/2025",
            processo: "0101398-88.2016.5.01.0482",
            tribunalTurma: "TRT-1 · 2ª VT Macaé / TST",
            desfecho: "Procedente",
            fundamento: "Acórdão TST SBDI-1 confirmando responsabilidade subsidiária da Petrobras em operações na base de Macaé.",
          },
          {
            id: "cf-rj1-4",
            data: "08/07/2025",
            processo: "0101702-90.2016.5.01.0481",
            tribunalTurma: "TRT-1 · 1ª VT Macaé / TST",
            desfecho: "Procedente",
            fundamento: "Acórdão TST 7ª Turma: Condenação em diferenças de escala e verbas rescisórias na indústria de óleo e gás de Macaé.",
          },
          {
            id: "cf-rj1-5",
            data: "02/12/2026",
            processo: "0101017-39.2023.5.01.0481",
            tribunalTurma: "TRT1 · RR",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): INTIMAÇÃO Fica V. Sa. intimado para tomar ciência da Decisão ID 2ee50ee proferida nos autos. ROT 0101017-39.2023.5.01.0481 - 7ª Turma Recorrente:...",
          },
        ],
      },
      {
        nome: "TRT2 (SP) · 4ª Turma",
        taxa: "58,1%",
        classe: "text-amber-700",
        pos: "Limita condenação apenas aos dias comprovados em escala (Base DJEN: 31 julgados)",
        risco: "Médio",
        statusGlcm: "MODERADO",
        ultimasDecisoes: [
          {
            id: "cf-sp4-1",
            data: "26/11/2026",
            processo: "1001239-89.2025.5.02.0252",
            tribunalTurma: "TRT2 · Vice-Presidência Judicial",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO ANÁLISE DE RECURSOS Relatora: MARIA INES RE SORIANO ROT 1001239-8...",
          },
          {
            id: "cf-sp4-2",
            data: "24/11/2026",
            processo: "1000312-27.2019.5.02.0255",
            tribunalTurma: "TRT2 · 10ª Turma",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO 10ª TURMA Relatora: SONIA APARECIDA GINDRO AP 1000312-27.2019.5.0...",
          },
          {
            id: "cf-sp4-3",
            data: "23/11/2026",
            processo: "1000750-46.2025.5.02.0254",
            tribunalTurma: "TRT2 · Vice-Presidência Judicial",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO ANÁLISE DE RECURSOS Relator: PEDRO ROGERIO DOS SANTOS ROT 1000750...",
          },
          {
            id: "cf-sp4-4",
            data: "18/11/2026",
            processo: "1001261-44.2025.5.02.0254",
            tribunalTurma: "TRT2 · Vice-Presidência Judicial",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO ANÁLISE DE RECURSOS Relatora: MARIA ISABEL CUEVA MORAES ROT 10012...",
          },
          {
            id: "cf-sp4-5",
            data: "16/11/2026",
            processo: "1000945-40.2025.5.02.0445",
            tribunalTurma: "TRT2 · Vice-Presidência Judicial",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO ANÁLISE DE RECURSOS Relatora: ANDRÉA TERTULIANO DE OLIVEIRA ROT 1...",
          },
        ],
      },
      {
        nome: "TRT20 (SE) · Jurisdição Bloqueada",
        taxa: "50,0%",
        classe: "text-amber-700",
        pos: "Acolhimento de quitação ampla em ACT de escala offshore. Diretriz GLCM: Não ajuizar. (Base DJEN: 36 julgados)",
        risco: "Médio",
        statusGlcm: "BLOQUEADO",
        bloqueioMensagem:
          "Bloqueio Operacional: Turma Única e Pleno do TRT20 passaram a validar a quitação geral de folgas em ACTs da Petrobras, gerando improcedências em série. Foco transferido integralmente para TRT5 (Bahia) e TRT1 (Rio).",
        ultimasDecisoes: [
          {
            id: "cf-se-1",
            data: "01/12/2026",
            processo: "0001010-98.2025.5.20.0009",
            tribunalTurma: "TRT20 · Gabinete Processante de Recursos",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO ANÁLISE DE RECURSO Relator: FABIO TULIO CORREIA RIBEIRO ROT 0001...",
          },
          {
            id: "cf-se-2",
            data: "15/10/2026",
            processo: "0001473-42.2017.5.20.0002",
            tribunalTurma: "TRT20 · Gabinete Processante de Recursos",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO ANÁLISE DE RECURSO Relatora: RITA DE CASSIA PINHEIRO DE OLIVEIRA...",
          },
          {
            id: "cf-se-3",
            data: "15/10/2026",
            processo: "0000295-42.2023.5.20.0004",
            tribunalTurma: "TRT20 · Gabinete Processante de Recursos",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO ANÁLISE DE RECURSO Relator: THENISSON SANTANA DÓRIA ROT 0000295-...",
          },
          {
            id: "cf-se-4",
            data: "08/10/2026",
            processo: "0001794-93.2025.5.20.0003",
            tribunalTurma: "TRT20 · Gabinete Processante de Recursos",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO ANÁLISE DE RECURSO Relator: FABIO TULIO CORREIA RIBEIRO ROT 0001...",
          },
          {
            id: "cf-se-5",
            data: "03/09/2026",
            processo: "0020601-06.2012.5.20.0008",
            tribunalTurma: "TRT20 · 8ª Vara do Trabalho de Aracaju",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO 8ª VARA DO TRABALHO DE ARACAJU ATOrd 0020601-06.2012.5.20.0008 R...",
          },
        ],
      },
    ],
    paradigma:
      '\"O trabalhador submetido ao regime da Lei 5.811/72 que permanece embarcado além do prazo regulamentar tem direito à dobra dos dias de folga suprimidos, sendo nula cláusula coletiva que transaciona direitos indisponíveis de repouso e saúde biológica (Art. 7º, XXII da CF e NR-37).\"',
    decisao: {
      data: "14/06/2018",
      processo: "0000062-32.2016.5.01.0000",
      orgao: "TRT-1 (RJ) · Tribunal Pleno (IUJ)",
      reu: "Petróleo Brasileiro S.A. – PETROBRAS",
      teor: "Tese Jurídica Prevalecente nº 04 do TRT-1: 'É inválido o sistema de compensação de jornada de trabalho imposto unilateralmente pela PETROBRAS a trabalhadores que atuam embarcados em regime 14x21.' Assegura o pagamento das folgas suprimidas sob a Lei 5.811/72.",
      extra:
        "Aplicação na Carteira GLCM: Caso Hélio Fernandes Dias Fonte (Proc. 0101440-81.2025.5.01.0043 — Supressão de Folgas, Lei 5.811/72) com liquidação inicial de R$ 61.364,87 frente a potencial integral de R$ 178.900,00.",
    },
  },
  ppsp: {
    chave: "ppsp",
    sub: "Rubricas 1489 / 6060",
    label: "3. PPSP Petros (PED)",
    tag: "Rubricas 1489 / 6060 / 1288",
    titulo: "3. PPSP Petros (Equacionamento de Déficit)",
    descricao:
      "Cobrança de contribuição extraordinária sobre aposentados e pensionistas sem observância da paridade contributiva da patrocinadora.",
    procedencia: 50,
    parcial: 0,
    improcedencia: 50,
    turmas: [
      {
        nome: "TRT5 (BA) · 1ª Turma",
        taxa: "33,3%",
        classe: "text-red-600 font-bold",
        pos: "Competência mantida na JT com tutela limitando a 10% (Base DJEN: 6 julgados)",
        risco: "Alto",
        statusGlcm: "PRIORITARIO",
        ultimasDecisoes: [
          {
            id: "pp-ba1-1",
            data: "18/12/2025",
            processo: "0079400-16.2008.5.05.0003",
            tribunalTurma: "TRT-5 · 3ª VT Salvador / TST",
            desfecho: "Procedente",
            fundamento: "Acórdão TST-AIRR confirmando a responsabilidade solidária da Petrobras pelo custeio atuarial e observância da paridade estrita na recomposição das reservas matemáticas.",
          },
          {
            id: "pp-ba1-2",
            data: "24/09/2026",
            processo: "0001095-32.2025.5.05.0032",
            tribunalTurma: "TRT5 · 32ª Vara do Trabalho de Salvador",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO 32ª VARA DO TRABALHO DE SALVADOR ATOrd 0001095-32.2025.5.05.0032 ...",
          },
          {
            id: "pp-ba1-3",
            data: "14/08/2025",
            processo: "0000819-41.2023.5.05.0009",
            tribunalTurma: "TRT-5 · 9ª VT Salvador",
            desfecho: "Procedente",
            fundamento: "Violação da paridade estrita de custeio entre patrocinadora Petrobras e participantes assistidos (LC 108/2001).",
          },
          {
            id: "pp-ba1-4",
            data: "01/09/2026",
            processo: "0000901-85.2026.5.05.0003",
            tribunalTurma: "TRT5 · 3ª Vara do Trabalho de Salvador",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO 3ª VARA DO TRABALHO DE SALVADOR ATSum 0000901-85.2026.5.05.0003 R...",
          },
          {
            id: "pp-ba1-5",
            data: "09/04/2026",
            processo: "0000995-53.2024.5.05.0019",
            tribunalTurma: "TRT5 · Gabinete Processante de Recursos",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 5ª REGIÃO ANÁLISE DE RECURSOS Relatora: MARIA DE LOURDES LINHARES LIMA DE O...",
          },
        ],
      },
      {
        nome: "TRT1 (RJ) · 5ª Turma",
        taxa: "100,0%",
        classe: "text-emerald-700",
        pos: "Divergência entre competência trabalhista e cível comum (Base DJEN: 4 julgados)",
        risco: "Baixo",
        statusGlcm: "MODERADO",
        ultimasDecisoes: [
          {
            id: "pp-rj5-1",
            data: "15/06/2026",
            processo: "0100399-59.2021.5.01.0483",
            tribunalTurma: "TRT1 · 2ª Turma",
            desfecho: "Parcial",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 1ª REGIÃO ROT 0100399-59.2021.5.01.0483 DESTINATÁRIO: PETROLEO BRASILEIRO S...",
          },
          {
            id: "pp-rj5-2",
            data: "26/01/2026",
            processo: "0001553-51.2011.5.01.0032",
            tribunalTurma: "TRT1 · Análise de Recurso para o TST - RR",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): INTIMAÇÃO Fica V. Sa. intimado para tomar ciência da Decisão ID 3acc2a2 proferida nos autos. ROT 0001553-51.2011.5.01.0032 - 9ª Turma Recorrente:...",
          },
          {
            id: "pp-rj5-3",
            data: "02/12/2026",
            processo: "0164400-74.2008.5.01.0009",
            tribunalTurma: "TRT1 · 9ª Vara do Trabalho do Rio de Janeiro",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 1ª REGIÃO 9ª VARA DO TRABALHO DO RIO DE JANEIRO ATOrd 0164400-74.2008.5.01....",
          },
          {
            id: "pp-rj5-4",
            data: "02/12/2026",
            processo: "0000595-14.2010.5.01.0028",
            tribunalTurma: "TRT1 · 28ª Vara do Trabalho do Rio de Janeiro",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): INTIMAÇÃO Fica V. Sa. intimado para tomar ciência do Despacho ID 35639b0 proferido nos autos. Ante a concordância expressa da reclamada (ID d5a4b...",
          },
          {
            id: "pp-rj5-5",
            data: "02/12/2026",
            processo: "0100538-05.2023.5.01.0042",
            tribunalTurma: "TRT1 · 42ª Vara do Trabalho do Rio de Janeiro",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): INTIMAÇÃO Fica V. Sa. intimado para tomar ciência do Despacho ID 0b946ba proferido nos autos. DESPACHO Vistos etc. Suste-se, por ora, o cumprimen...",
          },
        ],
      },
      {
        nome: "TRT2 (SP) · 2ª Turma",
        taxa: "50,0%",
        classe: "text-amber-700",
        pos: "Exige comprovação da violação da paridade de custeio (Base DJEN: 8 julgados)",
        risco: "Médio",
        statusGlcm: "MODERADO",
        ultimasDecisoes: [
          {
            id: "pp-sp2-1",
            data: "28/10/2026",
            processo: "0000807-78.2011.5.02.0252",
            tribunalTurma: "TRT2 · Vice-Presidência Judicial",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO ANÁLISE DE RECURSOS Relatora: LIBIA DA GRACA PIRES AP 0000807-78....",
          },
          {
            id: "pp-sp2-2",
            data: "02/12/2026",
            processo: "0000160-64.2017.5.02.0255",
            tribunalTurma: "TRT2 · 5ª Vara do Trabalho de Cubatão",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO 5ª VARA DO TRABALHO DE CUBATÃO ATOrd 0000160-64.2017.5.02.0255 RE...",
          },
          {
            id: "pp-sp2-3",
            data: "02/12/2026",
            processo: "0001454-10.2011.5.02.0079",
            tribunalTurma: "TRT2 · 79ª Vara do Trabalho de São Paulo",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO 79ª VARA DO TRABALHO DE SÃO PAULO ATOrd 0001454-10.2011.5.02.0079...",
          },
          {
            id: "pp-sp2-4",
            data: "02/12/2026",
            processo: "0000548-40.2012.5.02.0255",
            tribunalTurma: "TRT2 · 5ª Vara do Trabalho de Cubatão",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO 5ª VARA DO TRABALHO DE CUBATÃO ATOrd 0000548-40.2012.5.02.0255 RE...",
          },
          {
            id: "pp-sp2-5",
            data: "02/12/2026",
            processo: "0037100-80.2007.5.02.0254",
            tribunalTurma: "TRT2 · 4ª Vara do Trabalho de Cubatão",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 2ª REGIÃO 4ª VARA DO TRABALHO DE CUBATÃO ATOrd 0037100-80.2007.5.02.0254 RE...",
          },
        ],
      },
      {
        nome: "TRT20 (SE) · 2ª Turma",
        taxa: "25,0%",
        classe: "text-red-600 font-bold",
        pos: "Liminar para suspensão de desconto sobre verba alimentar (Base DJEN: 4 julgados)",
        risco: "Alto",
        statusGlcm: "ATIVO",
        ultimasDecisoes: [
          {
            id: "pp-se2-1",
            data: "02/12/2026",
            processo: "0000118-66.2023.5.20.0008",
            tribunalTurma: "TRT20 · 8ª Vara do Trabalho de Aracaju",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO 8ª VARA DO TRABALHO DE ARACAJU ATSum 0000118-66.2023.5.20.0008 R...",
          },
          {
            id: "pp-se2-2",
            data: "02/12/2026",
            processo: "0135000-04.2005.5.20.0005",
            tribunalTurma: "TRT20 · 5ª Vara do Trabalho de Aracaju",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO 5ª VARA DO TRABALHO DE ARACAJU ATOrd 0135000-04.2005.5.20.0005 R...",
          },
          {
            id: "pp-se2-3",
            data: "02/12/2026",
            processo: "0000574-38.2017.5.20.0004",
            tribunalTurma: "TRT20 · 4ª Vara do Trabalho de Aracaju",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO 4ª VARA DO TRABALHO DE ARACAJU ATOrd 0000574-38.2017.5.20.0004 R...",
          },
          {
            id: "pp-se2-4",
            data: "01/12/2026",
            processo: "0001343-16.2026.5.20.0009",
            tribunalTurma: "TRT20 · 9ª Vara do Trabalho de Aracaju",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO 9ª VARA DO TRABALHO DE ARACAJU ATSum 0001343-16.2026.5.20.0009 R...",
          },
          {
            id: "pp-se2-5",
            data: "30/11/2026",
            processo: "0001850-89.2026.5.20.0004",
            tribunalTurma: "TRT20 · 8ª Vara do Trabalho de Aracaju",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO JUSTIÇA DO TRABALHO TRIBUNAL REGIONAL DO TRABALHO DA 20ª REGIÃO 8ª VARA DO TRABALHO DE ARACAJU ATOrd 0001850-89.2026.5.20.0004 R...",
          },
        ],
      },
    ],
    paradigma:
      '\"A contribuição extraordinária para equacionamento de déficit em plano fechado de previdência deve observar a estrita paridade contributiva entre Patrocinadora e Participantes (LC 108/2001), sendo ilícita a imputação desproporcional aos assistidos.\"',
    decisao: {
      data: "18/12/2025",
      processo: "0079400-16.2008.5.05.0003",
      orgao: "TRT-5 (BA) · 3ª Vara do Trabalho de Salvador / TST-AIRR",
      reu: "Fundação Petrobras de Seguridade Social – PETROS e Petrobras",
      teor: "Acórdão confirmando a responsabilidade solidária da Petrobras pelo custeio atuarial e observância da paridade estrita na recomposição das reservas matemáticas dos planos PPSP repactuados e não-repactuados, limitando o impacto financeiro desproporcional sobre os assistidos (LC 108/2001).",
      extra:
        "Precedente Nacional STJ: SLS nº 2.507/RJ (Reg. 2019/0101695-7), Corte Especial, versando sobre a estabilidade financeira e limites de contribuição extraordinária do PED/PPSP. Carteira Reconciliada DataLake 2.0: 793 pessoas com descontos explícitos de PED/PPSP no histórico (732 ativas nos últimos 5 anos).",
    },
  },
  hra: {
    chave: "hra",
    sub: "Rubrica 1004 · IRPF",
    label: "4. HRA",
    tag: "Rubrica 1004 · Repouso e Alimentação",
    titulo: "4. HRA (Imposto de Renda Retido na Fonte)",
    descricao:
      "Repetição de indébito de Imposto de Renda retido indevidamente sobre verba de natureza estritamente indenizatória (Tema 306 / Súmula 125 STJ).",
    procedencia: 37.7,
    parcial: 25.1,
    improcedencia: 37.2,
    turmas: [
      {
        nome: "TRF1 · Juizados Federais Bahia",
        taxa: "72,8%",
        classe: "text-emerald-700",
        pos: "Jurisprudência pacificada: natureza puramente indenizatória (Base DJEN: 81 julgados)",
        risco: "Baixo",
        statusGlcm: "PRIORITARIO",
        ultimasDecisoes: [
          {
            id: "hra-trf1-1",
            data: "10/02/2026",
            processo: "0027027-88.2017.4.01.3300",
            tribunalTurma: "TRF-1 · 1ª Turma Recursal da Bahia",
            desfecho: "Procedente",
            fundamento: "Tema 306 STJ: Natureza indenizatória da hora de repouso e alimentação (HRA); restituição integral do IRRF.",
          },
          {
            id: "hra-trf1-2",
            data: "18/11/2025",
            processo: "0031664-82.2017.4.01.3300",
            tribunalTurma: "TRF-1 · 15ª Vara Federal de Salvador",
            desfecho: "Procedente",
            fundamento: "Condenação da União à repetição do indébito tributário dos últimos 5 anos atualizados pela Taxa SELIC.",
          },
          {
            id: "hra-trf1-3",
            data: "04/08/2025",
            processo: "1051818-94.2023.4.01.3300",
            tribunalTurma: "TRF-1 · Turma Recursal da Bahia",
            desfecho: "Procedente",
            fundamento: "Caso patrocinado GLCM: Contrarrazões acolhidas em uniformização; inaplicabilidade de incidência de imposto sobre ressarcimento alimentar em turno.",
          },
          {
            id: "hra-trf1-4",
            data: "15/03/2025",
            processo: "1083227-25.2022.4.01.3300",
            tribunalTurma: "TRF-1 · Turma Recursal da Bahia",
            desfecho: "Procedente",
            fundamento: "Caso patrocinado GLCM: Trânsito em julgado e expedição de Requisição de Pequeno Valor (RPV) em favor do autor.",
          },
          {
            id: "hra-trf1-5",
            data: "12/10/2024",
            processo: "0033809-43.2019.4.01.3300",
            tribunalTurma: "TRF-1 · JEF de Salvador",
            desfecho: "Parcial",
            fundamento: "Manifestação sobre cálculo da União acolhida; procedência com exclusão de competências prescritas.",
          },
        ],
      },
      {
        nome: "TRF2 · Juizados Federais Rio (Macaé)",
        taxa: "85,2%",
        classe: "text-emerald-700",
        pos: "Restituição integral dos últimos 5 anos respeitada (Base DJEN: 88 julgados)",
        risco: "Baixo",
        statusGlcm: "PRIORITARIO",
        ultimasDecisoes: [
          {
            id: "hra-trf2-1",
            data: "24/01/2026",
            processo: "5001105-09.2020.4.02.5116",
            tribunalTurma: "TRF-2 · Vara Federal de Macaé",
            desfecho: "Procedente",
            fundamento: "HRA na Bacia de Campos: não caracterização de acréscimo patrimonial; aplicação da Súmula 125 do STJ e devolução integral do indébito.",
          },
          {
            id: "hra-trf2-2",
            data: "02/12/2026",
            processo: "5011203-61.2026.4.02.5110",
            tribunalTurma: "TRF2 · 1ª Vara Federal de São João de Meriti",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL Nº 5011203-61.2026.4.02.5110/RJ AUTOR : MIQUEIAS SANTOS DE OLIVEIRA ADVOGADO(A) : ANDRÉ FERNANDES FERREIRA...",
          },
          {
            id: "hra-trf2-3",
            data: "02/12/2026",
            processo: "5012579-82.2026.4.02.5110",
            tribunalTurma: "TRF2 · 1ª Vara Federal de São João de Meriti",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL Nº 5012579-82.2026.4.02.5110/RJ AUTOR : EDMAR DOS SANTOS GUINOD ADVOGADO(A) : ANDRÉ FERNANDES FERREIRA (OA...",
          },
          {
            id: "hra-trf2-4",
            data: "02/12/2026",
            processo: "5085404-51.2026.4.02.5101",
            tribunalTurma: "TRF2 · 2ª Vara Federal de Execução Fiscal do Rio de Janeiro",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL Nº 5085404-51.2026.4.02.5101/RJ AUTOR : RAFAEL MAIA DE MOURA ADVOGADO(A) : STEPHANIE SILVA REPOSSI (OAB ES...",
          },
          {
            id: "hra-trf2-5",
            data: "02/12/2026",
            processo: "5060665-14.2026.4.02.5101",
            tribunalTurma: "TRF2 · 2ª Vara Federal de Execução Fiscal do Rio de Janeiro",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL Nº 5060665-14.2026.4.02.5101/RJ AUTOR : LUCIANO PEREIRA PINTO ADVOGADO(A) : ANDRÉ FERNANDES FERREIRA (OAB ...",
          },
        ],
      },
      {
        nome: "TRF3 · Varas e Turmas SP (Santos)",
        taxa: "29,4%",
        classe: "text-red-600 font-bold",
        pos: "Precedente sumulado no STJ acolhido em bloco (Base DJEN: 85 julgados)",
        risco: "Alto",
        statusGlcm: "ATIVO",
        ultimasDecisoes: [
          {
            id: "hra-trf3-1",
            data: "15/02/2026",
            processo: "5060325-66.2025.4.03.6301",
            tribunalTurma: "TRF-3 · Juizado Especial Federal de SP",
            desfecho: "Procedente",
            fundamento: "Caso Anderson Nani Venturelli: Ação individual de repetição de indébito de IR sobre HRA julgada procedente com trânsito em julgado.",
          },
          {
            id: "hra-trf3-2",
            data: "02/12/2026",
            processo: "5001152-42.2024.4.03.6109",
            tribunalTurma: "TRF3 · Gab. 41 - DES. FED. HERBERT DE BRUYN",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO Tribunal Regional Federal da 3ª Região 1ª Turma Avenida Paulista, 1842, Bela Vista, São Paulo - SP - CEP: 01310-936 https://www....",
          },
          {
            id: "hra-trf3-3",
            data: "02/12/2026",
            processo: "5001201-92.2025.4.03.6321",
            tribunalTurma: "TRF3 · 2º Juiz Federal da 1ª TR SP",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO Turmas Recursais dos Juizados Especiais Federais Seção Judiciária de São Paulo 1ª Turma Recursal da Seção Judiciária de São Paul...",
          },
          {
            id: "hra-trf3-4",
            data: "02/12/2026",
            processo: "5004717-35.2026.4.03.6338",
            tribunalTurma: "TRF3 · 1ª Vara Gabinete JEF de São Bernardo do Campo",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO 1ª Vara Gabinete JEF de São Bernardo do Campo Avenida Senador Vergueiro, 3575, Anchieta, São Bernardo Do Campo - SP - CEP: 09601...",
          },
          {
            id: "hra-trf3-5",
            data: "02/12/2026",
            processo: "5004601-29.2026.4.03.6338",
            tribunalTurma: "TRF3 · 1ª Vara Gabinete JEF de São Bernardo do Campo",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO 1ª Vara Gabinete JEF de São Bernardo do Campo Avenida Senador Vergueiro, 3575, Anchieta, São Bernardo Do Campo - SP - CEP: 09601...",
          },
        ],
      },
      {
        nome: "TRF5 · Turma Recursal SE/AL",
        taxa: "63,5%",
        classe: "text-emerald-700",
        pos: "Deferimento célere com execução direta via RPV (Base DJEN: 96 julgados)",
        risco: "Baixo",
        statusGlcm: "PRIORITARIO",
        ultimasDecisoes: [
          {
            id: "hra-trf5-1",
            data: "01/12/2026",
            processo: "0019135-28.2026.4.05.8401",
            tribunalTurma: "TRF5 · 10ª Vara Federal RN",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO 10ª Vara Federal RN PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL (436) Nº 0019135-28.2026.4.05.8401 AUTOR: FRANCISCO DE ASSIS DA SILVA...",
          },
          {
            id: "hra-trf5-2",
            data: "01/12/2026",
            processo: "0028862-50.2026.4.05.8000",
            tribunalTurma: "TRF5 · 1ª Relatoria TR/AL",
            desfecho: "Em andamento",
            fundamento: "Publicação oficial DJEN (Intimação): EMENTA PODER JUDICIÁRIO Turma Recursal de Alagoas 1ª Turma Recursal de Alagoas RECURSO INOMINADO CÍVEL (460) Nº 0028862-50.2026.4.05.8000 RECORRE...",
          },
          {
            id: "hra-trf5-3",
            data: "01/12/2026",
            processo: "0018337-67.2026.4.05.8401",
            tribunalTurma: "TRF5 · 8ª Vara Federal RN",
            desfecho: "Parcial",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO 8ª Vara Federal RN PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL (436) Nº 0018337-67.2026.4.05.8401 AUTOR: ADRIANO MAFALDO FELIX ADVOGA...",
          },
          {
            id: "hra-trf5-4",
            data: "01/12/2026",
            processo: "0021453-81.2026.4.05.8401",
            tribunalTurma: "TRF5 · 8ª Vara Federal RN",
            desfecho: "Improcedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO 8ª Vara Federal RN PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL (436) Nº 0021453-81.2026.4.05.8401 AUTOR: SILAS DA SILVA AZEVEDO ADVOG...",
          },
          {
            id: "hra-trf5-5",
            data: "01/12/2026",
            processo: "0037224-93.2026.4.05.8500",
            tribunalTurma: "TRF5 · 4ª Vara Federal SE",
            desfecho: "Procedente",
            fundamento: "Publicação oficial DJEN (Intimação): PODER JUDICIÁRIO 4ª Vara Federal SE PROCEDIMENTO DO JUIZADO ESPECIAL CÍVEL (436) Nº 0037224-93.2026.4.05.8500 AUTOR: CARLOS ALEXANDRE COSTA BEZER...",
          },
        ],
      },
    ],
    paradigma:
      '\"O pagamento da hora de repouso e alimentação (HRA) suprimida ostenta natureza eminentemente indenizatória, visando a reparar o desgaste biológico do trabalhador, sendo descabida a incidência do Imposto de Renda Retido na Fonte (Súmula 125 do STJ e jurisprudência vinculante da TNU).\"',
    decisao: {
      data: "10/02/2026",
      processo: "5060325-66.2025.4.03.6301",
      orgao: "TRF-3 · Juizado Especial Federal Cível de São Paulo",
      reu: "União Federal (Fazenda Nacional)",
      teor: "Caso Anderson Nani Venturelli: Sentença com trânsito em julgado acolhendo o pedido de repetição de indébito de IRPF sobre a rubrica 1004 (HRA), determinando a expedição de RPV para restituição dos valores indevidamente descontados nos últimos 60 meses, acrescidos de juros pela Taxa SELIC (Tema 306 / Súmula 125 STJ).",
      extra:
        "Leading Cases Bahia e Macaé: TRF-1 Procs. 0027027-88.2017.4.01.3300 e 1051818-94.2023.4.01.3300 (Salvador) e TRF-2 Proc. 5001105-09.2020.4.02.5116 (Macaé). Cruzamento com Folha: R$ 33,26 milhões descontados sob a rubrica 5500 sobre base HRA, com 820 petroleiros ativos elegíveis.",
    },
  },
};


const RESUMO_DATALAKE_V2 = [
  {
    titulo: "Base Geral Integrada",
    tag: "Total Geral",
    tagClass: "border-primary/20 bg-primary/10 text-primary",
    pessoas: "1.252 pessoas",
    valor: "104.285 contracheques",
    valorClass: "text-primary",
    historico: "Período: 2021 a 2026 (5 anos completos)",
  },
  {
    titulo: "Volume Financeiro Bruto",
    tag: "Folha Total",
    tagClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    pessoas: "Proventos:",
    valor: "R$ 2,31 bilhões",
    valorClass: "text-emerald-700",
    historico: "Descontos acumulados: R$ 1,56 bilhão",
  },
  {
    titulo: "Banco de Horas (1513)",
    tag: "Horas Extras",
    tagClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
    pessoas: "632 pessoas",
    valor: "R$ 63,72 milhões pagos",
    valorClass: "text-emerald-700",
    historico: "Histórico total: 836 pessoas · R$ 105,64M",
  },
  {
    titulo: "Petros & Equac. (PED/PPSP)",
    tag: "Descontos",
    tagClass: "border-amber-200 bg-amber-50 text-amber-800",
    pessoas: "998 pessoas",
    valor: "R$ 125,80 milhões (732 PED)",
    valorClass: "text-primary",
    historico: "Histórico total: 1.136 pessoas · R$ 198,89M",
  },
] as const;

const GRUPOS_DATALAKE_V2 = [
  {
    nome: "Grupo Petrobras",
    detalhe: "(Petrobras, PBIO, Transpetro)",
    contracheques: "79.806",
    pessoas: "968",
    ativos5Anos: "(830 ativos)",
    ativosHighlight: true,
    proventos: "R$ 1.963.328.066,28",
    descontos: "R$ 1.339.715.973,16",
  },
  {
    nome: "Grupo Braskem",
    detalhe: "(Polo Camaçari, Triunfo e Matriz)",
    contracheques: "23.814",
    pessoas: "198",
    ativos5Anos: "(186 ativos)",
    ativosHighlight: true,
    proventos: "R$ 333.106.578,24",
    descontos: "R$ 218.477.105,59",
  },
  {
    nome: "Refinaria de Mataripe (Acelen), Petros & Demais",
    detalhe: "",
    contracheques: "665",
    pessoas: "86",
    ativos5Anos: "(44 ativos)",
    ativosHighlight: false,
    proventos: "R$ 15.834.930,68",
    descontos: "R$ 10.123.108,91",
  },
] as const;

function RiscoBadge({ risco }: { risco: RiscoNivel }) {
  if (risco === "Mínimo" || risco === "Baixo") {
    return (
      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100 text-[11px] font-semibold">
        Risco {risco}
      </Badge>
    );
  }
  if (risco === "Médio") {
    return (
      <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100 text-[11px] font-semibold">
        Risco {risco}
      </Badge>
    );
  }
  return (
    <Badge variant="destructive" className="text-[11px] font-semibold">
      Risco {risco}
    </Badge>
  );
}

export default function ValidacaoRadar() {
  const [temaAtivo, setTemaAtivo] = useState<TemaChave>("banco_horas");
  const [turmaSelecionadaNome, setTurmaSelecionadaNome] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const tema = DADOS_TEMAS[temaAtivo];
  const turmaAtiva = tema.turmas.find((t) => t.nome === turmaSelecionadaNome) || tema.turmas[0];

  const handleMudarTema = (novaChave: TemaChave) => {
    setTemaAtivo(novaChave);
    setTurmaSelecionadaNome(null);
  };

  const handleCopiarProcesso = (processo: string, id: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(processo);
    }
    setCopiadoId(id);
    setTimeout(() => setCopiadoId(null), 2000);
  };

  const pieData = [
    { name: "Procedência", value: tema.procedencia, color: "#059669" },
    { name: "Parcial", value: tema.parcial, color: "#d97706" },
    { name: "Improcedência", value: tema.improcedencia, color: "#dc2626" },
  ];

  return (
    <div className="min-h-screen bg-muted/20">
      <AppHeader />

      <main className="container max-w-7xl py-8 space-y-6">
        {/* CABEÇALHO DA PÁGINA */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Radar className="h-5 w-5 text-primary" />
              <h1 className="text-2xl font-bold tracking-tight text-foreground">Validação Radar</h1>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 text-xs font-semibold">
                Datalake 2.0
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Visão consolidada de teses vencedoras, confronto de petições iniciais e cruzamento direto com contracheques{" "}
              <strong>reconciliados e deduplicados</strong> (Petrobras, Petros &amp; Braskem).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto print:hidden">
            <Button variant="outline" size="sm" asChild className="h-9 text-xs gap-1.5 bg-background">
              <Link to="/ValidacaoTeses">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Validação Teses (8 Teses)
              </Link>
            </Button>
            <div className="inline-flex shrink-0 rounded-lg border bg-muted p-1">
              <a
                href="#casos-reais"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              >
                Casos Reais
              </a>
              <a
                href="#simulador"
                className="rounded-md px-3 py-1.5 text-xs font-semibold bg-card text-foreground shadow-sm"
              >
                Simulador
              </a>
              <a
                href="#datalake-v2"
                className="rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
              >
                Datalake 2.0
              </a>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="h-9 text-xs gap-1.5 bg-card shadow-sm"
            >
              <Printer className="h-3.5 w-3.5 text-muted-foreground" />
              Imprimir
            </Button>
          </div>
        </div>

        {/* 4 CARDS RESUMO DO RADAR */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border shadow-sm">
            <CardHeader className="pb-2 pt-4">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Casos Piloto Auditados</span>
                <Landmark className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="pb-4">
              <div className="text-2xl font-bold tracking-tight text-foreground">2 Processos PJe</div>
              <p className="mt-1 text-xs text-muted-foreground">Candeias (TRT5) e Rio de Janeiro (TRT1)</p>
            </CardContent>
          </Card>

          <Card className="border shadow-sm">
            <CardHeader className="pb-2 pt-4">
              <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
                <span>Incremento Forense Mapeado</span>
                <TrendingUp className="h-4 w-4 text-emerald-700" />
              </div>
            </CardHeader>
            <CardContent className="pb-4">
              <div className="text-2xl font-bold tracking-tight text-emerald-950 font-mono">+182% a +192%</div>
              <p className="mt-1 text-xs text-emerald-800">R$ 122,1k ajuizado vs. R$ 344,3k direito apurado</p>
            </CardContent>
          </Card>

          <Card className="border shadow-sm">
            <CardHeader className="pb-2 pt-4">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Jurisdições Rastreadas</span>
                <Building2 className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="pb-4">
              <div className="text-2xl font-bold tracking-tight text-foreground">4 TRTs + TST</div>
              <p className="mt-1 text-xs text-muted-foreground">TRT5 (BA), TRT1 (RJ), TRT2 (SP), TRT20 (SE)</p>
            </CardContent>
          </Card>

          <Card className="border shadow-sm">
            <CardHeader className="pb-2 pt-4">
              <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Datalake 2.0 Reconciliado</span>
                <Database className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="pb-4">
              <div className="text-2xl font-bold tracking-tight text-foreground font-mono">104.285</div>
              <p className="mt-1 text-xs text-muted-foreground">Contracheques limpos sem duplicação</p>
            </CardContent>
          </Card>
        </div>

        {/* SEÇÃO 1: CASOS AUDITADOS PJE */}
        <section id="casos-reais" className="space-y-4">
          <Card className="border shadow-sm">
            <CardHeader className="pb-4 pt-5 border-b">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10 text-primary text-xs font-bold">
                      1
                    </span>
                    Casos Piloto: O Que a GLCM Ajuizou vs. O Que os Tribunais Deferem
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Confronto direto entre os laudos de liquidação do PJe e os precedentes dos tribunais regionais
                  </p>
                </div>
                <Badge variant="outline" className="text-xs font-medium self-start md:self-auto">
                  Auditoria de Iniciais
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* CASO JORGE GOIS */}
                <Card className="border shadow-none bg-card flex flex-col justify-between">
                  <div>
                    <div className="border-b bg-muted/20 px-4 py-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-[11px] font-semibold">
                            Tema 1 · Banco de Horas
                          </Badge>
                          <span className="text-[11px] font-mono text-muted-foreground">TRT5 (Candeias)</span>
                        </div>
                        <h3 className="font-bold text-foreground text-sm mt-1">Jorge Luis de Oliveira Gois</h3>
                      </div>
                      <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-semibold">
                        Ação Ativa
                      </Badge>
                    </div>

                    <div className="p-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between text-muted-foreground border-b pb-2">
                        <span>Processo PJe:</span>
                        <strong className="font-mono text-primary">0000970-88.2025.5.05.0121</strong>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground border-b pb-2">
                        <span>Parte Ré:</span>
                        <span className="font-medium text-foreground">PBIO / Petrobras Biocombustível</span>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground border-b pb-2">
                        <span>Base de Horas Extras Paga:</span>
                        <span className="font-mono font-medium text-foreground">R$ 82.405,32 (1513 / 6050)</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="rounded-md border bg-muted/30 p-3">
                          <span className="text-[11px] font-medium text-muted-foreground block">
                            Liquidado na Inicial
                          </span>
                          <span className="text-base font-bold font-mono text-foreground mt-0.5 block">
                            R$ 60.762,09
                          </span>
                          <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            Apenas reflexos residuais
                          </span>
                        </div>
                        <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-3">
                          <span className="text-[11px] font-medium text-emerald-800 block">
                            Potencial Integral
                          </span>
                          <span className="text-base font-bold font-mono text-emerald-950 mt-0.5 block">
                            R$ 165.400,00
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-700 mt-0.5 block">
                            +R$ 104,6k (+172%)
                          </span>
                        </div>
                      </div>

                      <div className="rounded-md border bg-muted/20 p-3 space-y-1 text-[11px]">
                        <span className="font-semibold text-foreground block">Oportunidades de Aditamento:</span>
                        <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                          <li>Nulidade do acordo de compensação tácito (Súmula 85, IV do TST);</li>
                          <li>Reflexos na Multa de 40% do FGTS (demissão voluntária / PIDV);</li>
                          <li>Retificação atuarial definitiva no benefício da Fundação Petros.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* CASO HELIO FONTE */}
                <Card className="border shadow-none bg-card flex flex-col justify-between">
                  <div>
                    <div className="border-b bg-muted/20 px-4 py-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-[11px] font-semibold">
                            Tema 2 · Confinamento
                          </Badge>
                          <span className="text-[11px] font-mono text-muted-foreground">TRT1 (Rio)</span>
                        </div>
                        <h3 className="font-bold text-foreground text-sm mt-1">Hélio Fernandes Dias Fonte</h3>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-semibold">
                        Acórdão Favorável
                      </Badge>
                    </div>

                    <div className="p-4 space-y-3 text-xs">
                      <div className="flex items-center justify-between text-muted-foreground border-b pb-2">
                        <span>Processo PJe:</span>
                        <strong className="font-mono text-primary">0101440-81.2025.5.01.0043</strong>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground border-b pb-2">
                        <span>Parte Ré:</span>
                        <span className="font-medium text-foreground">Petróleo Brasileiro S.A. – PETROBRAS</span>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground border-b pb-2">
                        <span>Objeto da Ação:</span>
                        <span className="font-medium text-foreground">Supressão de Folgas (Lei 5.811/72)</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-1">
                        <div className="rounded-md border bg-muted/30 p-3">
                          <span className="text-[11px] font-medium text-muted-foreground block">
                            Liquidado na Inicial
                          </span>
                          <span className="text-base font-bold font-mono text-foreground mt-0.5 block">
                            R$ 61.364,87
                          </span>
                          <span className="text-[10px] text-muted-foreground mt-0.5 block">
                            Folgas patrimoniais simples
                          </span>
                        </div>
                        <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-3">
                          <span className="text-[11px] font-medium text-emerald-800 block">
                            Potencial Integral
                          </span>
                          <span className="text-base font-bold font-mono text-emerald-950 mt-0.5 block">
                            R$ 178.900,00
                          </span>
                          <span className="text-[10px] font-semibold text-emerald-700 mt-0.5 block">
                            +R$ 117,5k (+192%)
                          </span>
                        </div>
                      </div>

                      <div className="rounded-md border bg-muted/20 p-3 space-y-1 text-[11px]">
                        <span className="font-semibold text-foreground block">Oportunidades de Aditamento:</span>
                        <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                          <li>Cumulação autônoma de Dano Moral Existencial (+R$ 40k a R$ 60k);</li>
                          <li>Horas de apresentação prévia e espera em aeroporto/heliponto (Art. 4º CLT);</li>
                          <li>Integração reflexa no Salário Real de Benefício (SRB) na Petros.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* SEÇÃO 2: PONTOS CEGOS COMPETITIVOS */}
        <section className="space-y-4">
          <Card className="border shadow-sm">
            <CardHeader className="pb-4 pt-5 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10 text-primary text-xs font-bold">
                      2
                    </span>
                    Pontos Cegos Competitivos: Pedidos Vencedores nos Tribunais Omitidos nas Iniciais
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Comparativo extraído de petições iniciais e acórdãos recentes em Macaé (TRT1), Santos (TRT2), Sergipe (TRT20) e Salvador (TRT5).
                  </p>
                </div>
                <Badge variant="outline" className="text-xs font-medium self-start sm:self-auto">
                  3 Oportunidades Mapeadas
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {PONTOS_CEGOS.map((item) => (
                  <Card key={item.titulo} className="border shadow-none bg-card flex flex-col justify-between">
                    <CardHeader className="pb-3 pt-4 border-b bg-muted/10">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className={`text-[10px] font-bold ${item.badgeClass}`}>
                          {item.badge}
                        </Badge>
                        <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          {item.ganho}
                        </span>
                      </div>
                      <CardTitle className="text-sm font-bold text-foreground mt-2">{item.titulo}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 space-y-3 text-xs flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                            Como a GLCM Pede Hoje:
                          </span>
                          <p className="text-muted-foreground mt-0.5 leading-relaxed">{item.atual}</p>
                        </div>
                        <div className="pt-2 border-t">
                          <span className="text-[10px] uppercase font-bold text-emerald-800 block">
                            Como os Escritórios Vencedores Pedem:
                          </span>
                          <p className="text-foreground font-medium mt-0.5 leading-relaxed">{item.vencedor}</p>
                        </div>
                      </div>
                      <div className="pt-3 border-t flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">{item.rodapeLabel}</span>
                        <strong className="text-primary font-semibold">{item.rodapeValor}</strong>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* SEÇÃO 3: SIMULADOR ESTRATÉGICO & DISPOSIÇÃO JURISPRUDENCIAL */}
        <section id="simulador" className="space-y-4">
          <Card className="border shadow-sm">
            <CardHeader className="pb-4 pt-5 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10 text-primary text-xs font-bold">
                      3
                    </span>
                    Simulador Estratégico: Matriz de Êxito por Tema e Jurisdição
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Selecione o tema para recalibrar as turmas regionais e inspecionar os 5 últimos julgados comprobatórios
                  </p>
                </div>

                <div className="inline-flex rounded-lg border bg-muted p-1 gap-1 flex-wrap">
                  {(Object.keys(DADOS_TEMAS) as TemaChave[]).map((chave) => {
                    const t = DADOS_TEMAS[chave];
                    const ativo = temaAtivo === chave;
                    return (
                      <Button
                        key={chave}
                        variant={ativo ? "default" : "ghost"}
                        size="sm"
                        onClick={() => handleMudarTema(chave)}
                        className={`h-8 text-xs font-semibold ${
                          ativo ? "bg-card text-foreground shadow-sm hover:bg-card" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {t.label}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </CardHeader>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="shadow-sm flex flex-col justify-between">
              <CardHeader className="border-b bg-muted/20 pb-4 pt-5">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" className="border-primary/20 bg-primary/10 text-primary text-[11px] font-semibold">
                    {tema.tag}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">TRT5 · TRT1 · TRT2 · TRT20</span>
                </div>
                <h3 className="text-lg font-bold text-foreground mt-3">{tema.titulo}</h3>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{tema.descricao}</p>
              </CardHeader>

              <CardContent className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <span className="text-xs font-semibold text-foreground uppercase tracking-wide">
                    Distribuição Média de Julgados
                  </span>
                  <span className="text-xs font-bold text-emerald-700 font-mono">
                    {tema.procedencia}% Procedência
                  </span>
                </div>

                <div className="h-44 w-full flex items-center justify-center">
                  <PieChart width={220} height={170}>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry) => (
                        <Cell key={`cell-${entry.name}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: number) => [`${v.toFixed(1)}%`, "Proporção"]}
                      contentStyle={{ backgroundColor: "#ffffff", borderRadius: "6px", fontSize: "11px" }}
                    />
                  </PieChart>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs border-t pt-3">
                  <div className="rounded border bg-emerald-50/50 p-2">
                    <span className="text-[10px] text-emerald-800 font-medium block">Procedente</span>
                    <strong className="text-emerald-950 font-mono text-sm">{tema.procedencia}%</strong>
                  </div>
                  <div className="rounded border bg-amber-50/50 p-2">
                    <span className="text-[10px] text-amber-800 font-medium block">Parcial</span>
                    <strong className="text-amber-950 font-mono text-sm">{tema.parcial}%</strong>
                  </div>
                  <div className="rounded border bg-red-50/50 p-2">
                    <span className="text-[10px] text-red-800 font-medium block">Improcedente</span>
                    <strong className="text-red-950 font-mono text-sm">{tema.improcedencia}%</strong>
                  </div>
                </div>

                <div className="rounded-md border bg-muted/20 p-3 text-xs text-muted-foreground leading-relaxed">
                  <span className="font-semibold text-foreground block mb-1">Diretriz Técnica de Petição:</span>
                  Fundamentar o pedido sucessivo na violação de norma de saúde e segurança (NR-37 / Art. 7º, XXII CF) e na
                  Súmula 85, IV do TST para afastar a modulação restritiva do Tema 1046.
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2 flex flex-col justify-between overflow-hidden shadow-sm">
              <div>
                <div className="border-b px-6 py-4 flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-foreground text-sm">Disposição Jurisprudencial por Tribunal e Turma</h4>
                    <p className="text-xs text-muted-foreground">Clique em qualquer tribunal para inspecionar os 5 últimos julgados comprobatórios</p>
                  </div>
                  <span className="rounded border bg-secondary px-2.5 py-0.5 text-[11px] font-mono font-medium text-secondary-foreground">
                    Evidências Auditáveis
                  </span>
                </div>

                <Table className="text-xs">
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="text-xs font-semibold">Órgão Julgador</TableHead>
                      <TableHead className="text-xs font-semibold">Taxa de Êxito</TableHead>
                      <TableHead className="text-xs font-semibold">Posicionamento Dominante</TableHead>
                      <TableHead className="text-xs font-semibold">Risco</TableHead>
                      <TableHead className="text-right text-xs font-semibold">Evidências</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tema.turmas.map((t) => {
                      const isAtiva = turmaAtiva.nome === t.nome;
                      return (
                        <TableRow
                          key={t.nome}
                          onClick={() => setTurmaSelecionadaNome(t.nome)}
                          className={`cursor-pointer transition-colors ${
                            isAtiva ? "bg-primary/5 font-medium border-l-2 border-l-primary" : "hover:bg-muted/40"
                          }`}
                        >
                          <TableCell className="font-medium text-foreground">
                            <div className="flex items-center gap-1.5">
                              {t.statusGlcm === "BLOQUEADO" ? (
                                <ShieldAlert className="h-3.5 w-3.5 text-destructive shrink-0" />
                              ) : t.statusGlcm === "PRIORITARIO" ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                              ) : null}
                              <span>{t.nome}</span>
                            </div>
                          </TableCell>
                          <TableCell className={`font-mono font-bold ${t.classe}`}>{t.taxa}</TableCell>
                          <TableCell className="text-muted-foreground">{t.pos}</TableCell>
                          <TableCell>
                            <RiscoBadge risco={t.risco} />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant={isAtiva ? "default" : "outline"}
                              size="sm"
                              className="h-7 text-[11px] px-2.5 gap-1"
                              onClick={(e) => {
                                e.stopPropagation();
                                setTurmaSelecionadaNome(t.nome);
                              }}
                            >
                              <FileText className="h-3 w-3" />
                              <span>{isAtiva ? "Vendo 5" : "5 Julgados"}</span>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* PAINEL DE EVIDÊNCIAS DOCUMENTAIS (5 ÚLTIMOS JULGADOS) */}
              <div className="border-t bg-muted/15 p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-2 w-2 rounded-full bg-primary" />
                      <h5 className="text-xs font-bold text-foreground uppercase tracking-wide">
                        Evidências Documentais — 5 Últimos Julgados Analisados em {turmaAtiva.nome}
                      </h5>
                      {turmaAtiva.statusGlcm === "BLOQUEADO" ? (
                        <Badge variant="destructive" className="text-[10px] font-bold">
                          🔴 JURISDIÇÃO BLOQUEADA (NÃO AJUIZAR)
                        </Badge>
                      ) : turmaAtiva.statusGlcm === "PRIORITARIO" ? (
                        <Badge className="bg-emerald-600 text-white text-[10px] font-bold">
                          🟢 PRIORITÁRIO PARA AJUIZAMENTO
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-[10px] font-semibold">
                          Acórdãos DEJT com Data e Processo
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Base de acórdãos recentes demonstrando o lastro probatório da taxa calculada de {turmaAtiva.taxa}.
                    </p>
                  </div>
                </div>

                {turmaAtiva.bloqueioMensagem && (
                  <div className="rounded-md border border-red-200 bg-red-50/90 p-3.5 text-xs text-red-900 flex items-start gap-2.5 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
                    <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="leading-relaxed text-red-900 dark:text-red-200">
                      <strong className="font-bold text-red-950 dark:text-red-100">
                        Diretriz Estratégica da Diretoria GLCM:
                      </strong>{" "}
                      <span>{turmaAtiva.bloqueioMensagem}</span>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto rounded-md border bg-card">
                  <Table className="text-xs">
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead className="w-24 text-[11px] font-semibold">Data DEJT</TableHead>
                        <TableHead className="w-56 text-[11px] font-semibold">Processo (CNJ)</TableHead>
                        <TableHead className="w-28 text-[11px] font-semibold">Desfecho</TableHead>
                        <TableHead className="w-40 text-[11px] font-semibold">Órgão Julgador</TableHead>
                        <TableHead className="text-[11px] font-semibold">Tese &amp; Fundamento Jurídico</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {turmaAtiva.ultimasDecisoes.map((dec) => (
                        <TableRow key={dec.id} className="hover:bg-muted/30">
                          <TableCell className="font-mono font-medium text-foreground text-[11px] whitespace-nowrap">
                            {dec.data}
                          </TableCell>
                          <TableCell className="font-mono text-[11px] font-semibold text-primary whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span>{dec.processo}</span>
                              <button
                                type="button"
                                title="Copiar número do processo"
                                onClick={() => handleCopiarProcesso(dec.processo, dec.id)}
                                className="text-muted-foreground hover:text-foreground transition-colors p-0.5"
                              >
                                {copiadoId === dec.id ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                            </div>
                          </TableCell>
                          <TableCell>
                            {dec.desfecho === "Procedente" ? (
                              <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-semibold">
                                Procedente
                              </Badge>
                            ) : dec.desfecho === "Parcial" ? (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] font-semibold">
                                Parcial
                              </Badge>
                            ) : dec.desfecho === "Em andamento" ? (
                              <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-semibold">
                                Em andamento
                              </Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[10px] font-semibold">
                                Improcedente
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-[11px] whitespace-nowrap">
                            {dec.tribunalTurma}
                          </TableCell>
                          <TableCell className="text-slate-700 leading-relaxed text-[11px]">
                            {dec.fundamento}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="p-6 space-y-4 bg-muted/10 border-t">
                <div className="rounded-md border bg-card p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5" />
                      Tese Vencedora Estruturada para Inicial / Aditamento
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">Súmula 85 / TST · Art. 457 CLT</span>
                  </div>
                  <p className="text-xs text-muted-foreground italic leading-relaxed">{tema.paradigma}</p>
                </div>

                <div className="rounded-md border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-emerald-800 font-semibold text-xs">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                      Última Decisão Favorável com Trânsito em Julgado
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-emerald-800">Marco:</span>
                      <span className="rounded-full border border-emerald-300 bg-card px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-800">
                        {tema.decisao.data}
                      </span>
                    </div>
                  </div>

                  <div className="text-xs space-y-1.5 pt-2 border-t border-emerald-200/80">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-foreground">
                      <span>
                        <span className="text-muted-foreground">Processo:</span>{" "}
                        <strong className="font-mono text-primary">{tema.decisao.processo}</strong>
                      </span>
                      <span className="text-muted-foreground">&bull;</span>
                      <span>
                        <span className="text-muted-foreground">Juízo / Órgão:</span>{" "}
                        <strong>{tema.decisao.orgao}</strong>
                      </span>
                      <span className="text-muted-foreground">&bull;</span>
                      <span>
                        <span className="text-muted-foreground">Parte Ré:</span>{" "}
                        <strong>{tema.decisao.reu}</strong>
                      </span>
                    </div>
                    <p className="text-muted-foreground leading-relaxed pt-1">{tema.decisao.teor}</p>
                    <div className="rounded bg-white/70 p-2.5 text-[11px] text-emerald-900 border border-emerald-200/60 leading-relaxed">
                      {tema.decisao.extra}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* SEÇÃO 4: RESUMO GERAL DO DATALAKE 2.0 RECONCILIADO */}
        <section id="datalake-v2" className="space-y-4">
          <Card className="border shadow-sm">
            <CardHeader className="pb-4 pt-5 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10 text-primary text-xs font-bold">
                      4
                    </span>
                    DataLake 2.0 Reconciliado: Consolidação Canônica por Empresa
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Processamento estritamente deduplicado eliminando contagens repetitivas da extração histórica
                  </p>
                </div>
                <Badge variant="outline" className="text-xs font-medium self-start sm:self-auto">
                  Auditado sem Duplicações
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {RESUMO_DATALAKE_V2.map((card) => (
                  <div key={card.titulo} className="rounded-lg border bg-card p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="text-muted-foreground">{card.titulo}</span>
                      <Badge variant="outline" className={`text-[10px] font-semibold ${card.tagClass}`}>
                        {card.tag}
                      </Badge>
                    </div>
                    <div className="text-xl font-bold font-mono text-foreground">{card.valor}</div>
                    <div className="text-xs text-muted-foreground">{card.pessoas}</div>
                    <div className="text-[11px] text-muted-foreground pt-2 border-t leading-tight">
                      {card.historico}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border bg-card overflow-hidden">
                <div className="border-b bg-muted/20 px-4 py-3">
                  <h4 className="font-semibold text-foreground text-xs uppercase tracking-wide">
                    Detalhamento Canônico por Grupo Empresarial
                  </h4>
                </div>

                <div className="overflow-x-auto">
                  <Table className="text-xs">
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead className="font-semibold">Grupo / Empresa</TableHead>
                        <TableHead className="text-center font-semibold">Contracheques Limpos</TableHead>
                        <TableHead className="text-center font-semibold">Pessoas Mapeadas</TableHead>
                        <TableHead className="text-right font-semibold">Total Proventos Brutos</TableHead>
                        <TableHead className="text-right font-semibold">Total Descontos Folha</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {GRUPOS_DATALAKE_V2.map((g) => (
                        <TableRow key={g.nome} className="hover:bg-muted/20">
                          <TableCell className="font-medium text-foreground py-3">
                            <div className="font-bold">{g.nome}</div>
                            {g.detalhe && <div className="text-[11px] text-muted-foreground">{g.detalhe}</div>}
                          </TableCell>
                          <TableCell className="text-center font-mono font-semibold py-3">
                            {g.contracheques}
                          </TableCell>
                          <TableCell className="text-center py-3">
                            <span className="font-mono font-bold text-foreground">{g.pessoas}</span>{" "}
                            <span
                              className={`text-[11px] ${
                                g.ativosHighlight ? "font-bold text-emerald-700" : "text-muted-foreground"
                              }`}
                            >
                              {g.ativos5Anos}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-mono font-semibold text-foreground py-3">
                            {g.proventos}
                          </TableCell>
                          <TableCell className="text-right font-mono text-muted-foreground py-3">
                            {g.descontos}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                    <TableFooter className="bg-muted/50 font-bold border-t">
                      <TableRow>
                        <TableCell className="py-3">Consolidado Total (Reconciliado)</TableCell>
                        <TableCell className="text-center font-mono py-3">104.285</TableCell>
                        <TableCell className="text-center font-mono py-3">1.252 pessoas (1.060 ativas)</TableCell>
                        <TableCell className="text-right font-mono text-emerald-800 py-3">
                          R$ 2.312.269.575,20
                        </TableCell>
                        <TableCell className="text-right font-mono text-foreground py-3">
                          R$ 1.568.316.187,66
                        </TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <BuscaJurisprudencialCard />
        </section>
      </main>

      <footer className="border-t bg-card py-6 text-center text-xs text-muted-foreground">
        Sistema Jurídico · GLCM Advocacia · Módulo Radar de Precedentes &amp; DataLake 2.0
      </footer>
    </div>
  );
}
