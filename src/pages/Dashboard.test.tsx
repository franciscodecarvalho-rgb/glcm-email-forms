import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Dashboard from "./Dashboard";

const { select, buscarCasos, buscarRubricas } = vi.hoisted(() => ({
  select: vi.fn(),
  buscarCasos: vi.fn(),
  buscarRubricas: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ select }),
    channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
    removeChannel: vi.fn(),
  },
}));
vi.mock("@/components/AppHeader", () => ({ AppHeader: () => null }));

const caso = {
  id: "caso-teste",
  importacao_concluida: true,
  created_at: "2026-10-01T12:00:00Z",
  status: "concluido",
  origem: "manual",
  nome_cliente: "Cliente de teste",
  mesclado_em: null,
  mesclado_at: null,
  possivel_duplicata_de: null,
  cliente_recorrente_ref: null,
};

function abrirDashboard() {
  render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Dashboard /></MemoryRouter>);
}

beforeEach(() => {
  vi.resetAllMocks();
  buscarCasos.mockResolvedValue({ data: [caso], error: null });
  buscarRubricas.mockResolvedValue({ data: [], error: null });
  select.mockImplementation((colunas: string) => colunas.includes("contracheques(")
    ? { in: () => ({ or: () => ({ abortSignal: buscarRubricas }) }) }
    : { eq: () => ({ order: () => ({ abortSignal: buscarCasos }) }) },
  );
});

describe("Lista de casos", () => {
  it("exibe o erro de consulta e permite tentar novamente", async () => {
    buscarCasos.mockResolvedValueOnce({ data: null, error: { code: "57014" } });
    abrirDashboard();

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar os casos.");
    expect(screen.queryByText("Nenhum caso encontrado.")).toBeNull();
    expect(screen.queryByText("0 caso(s)")).toBeNull();
    expect(buscarRubricas).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText(caso.nome_cliente)).toBeInTheDocument();
  });

  it("exibe os casos enquanto busca os alertas de rubricas", async () => {
    let devolverRubricas!: (resultado: unknown) => void;
    buscarRubricas.mockImplementation(() => new Promise((resolve) => { devolverRubricas = resolve; }));
    abrirDashboard();

    expect(await screen.findByText(caso.nome_cliente)).toBeInTheDocument();
    expect(screen.getByText("Carregando…")).toBeInTheDocument();

    await act(async () => devolverRubricas({
      data: [{ id: caso.id, contracheques: [{ id: "cc", itens_contracheque: [{ codigo: " 1513 " }, { codigo: "11513" }] }] }],
      error: null,
    }));
    expect(screen.getByText("1513")).toBeInTheDocument();
    expect(screen.queryByText("11513")).toBeNull();
  });

  it("mantém os casos visíveis se a consulta das rubricas falhar", async () => {
    buscarRubricas.mockResolvedValue({ data: null, error: { code: "57014" } });
    abrirDashboard();

    expect(await screen.findByText("Indisponíveis")).toBeInTheDocument();
    expect(screen.getByText(caso.nome_cliente)).toBeInTheDocument();
  });

  it("mostra a lista vazia quando a consulta termina com sucesso sem casos", async () => {
    buscarCasos.mockResolvedValue({ data: [], error: null });
    abrirDashboard();

    expect(await screen.findByText("Nenhum caso encontrado.")).toBeInTheDocument();
    expect(screen.getByText("0 caso(s)")).toBeInTheDocument();
    await waitFor(() => expect(buscarRubricas).not.toHaveBeenCalled());
  });
});
