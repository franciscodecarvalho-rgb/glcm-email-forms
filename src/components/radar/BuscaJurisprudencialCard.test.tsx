import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BuscaJurisprudencialCard } from "./BuscaJurisprudencialCard";

const invokeMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    functions: {
      invoke: (...args: unknown[]) => invokeMock(...args),
    },
  },
}));

describe("BuscaJurisprudencialCard", () => {
  it("renderiza o formulário e exibe precedentes validados após consulta", async () => {
    invokeMock.mockResolvedValueOnce({
      data: {
        disponivel: true,
        total: 1,
        items: [
          {
            fonte: "DJEN",
            cnj: "0000970-88.2025.5.05.0121",
            tribunal: "TRT5",
            orgao: "1ª Vara do Trabalho de Candeias",
            data: "2026-10-15",
            tipo: "Sentença",
            tema: "confinamento",
            desfecho: "Procedente",
            trecho: "Julgo procedente o pedido de pagamento das folgas suprimidas.",
          },
        ],
      },
      error: null,
    });

    render(<BuscaJurisprudencialCard />);

    expect(screen.getByText("Consulta Pública de Tribunais (DJEN / CNJ)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Consultar/i }));

    await waitFor(() => {
      expect(screen.getByText("0000970-88.2025.5.05.0121")).toBeInTheDocument();
    });
    expect(screen.getByText("15/10/2026")).toBeInTheDocument();
    expect(screen.getByText("Procedente")).toBeInTheDocument();
    expect(invokeMock).toHaveBeenCalledWith(
      "radar-jurisprudencia",
      expect.objectContaining({
        body: expect.objectContaining({ fonte: "djen", tribunal: "TRT5" }),
      }),
    );
  });
});
