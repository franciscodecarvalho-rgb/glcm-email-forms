import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import ValidacaoTeses from "./ValidacaoTeses";
import { AppHeader } from "@/components/AppHeader";

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({ user: { email: "equipe@glcm.app" }, signOut: vi.fn() }),
}));

vi.mock("@/hooks/useIsAdmin", () => ({
  useIsAdmin: () => ({ isAdmin: true }),
}));

describe("ValidacaoTeses", () => {
  it("exibe o link único Validação de Teses no AppHeader ao lado de Painel 2.0", () => {
    render(
      <MemoryRouter>
        <AppHeader />
      </MemoryRouter>,
    );

    const links = screen.getAllByRole("link").map((el) => ({
      text: el.textContent?.trim(),
      href: el.getAttribute("href"),
    }));

    const idxPainel20 = links.findIndex((l) => l.href === "/RelatoriosV2");
    const idxTeses = links.findIndex((l) => l.href === "/ValidacaoTeses");

    expect(idxPainel20).toBeGreaterThan(-1);
    expect(idxTeses).toBe(idxPainel20 + 1);
    expect(links[idxTeses].text).toBe("Validação de Teses");
    expect(links.findIndex((l) => l.href === "/ValidacaoRadar")).toBe(-1);
  });

  it("renderiza a página Validação de Teses com os 4 blocos, KPIs, 8 teses e 40 casos reais", () => {
    render(
      <MemoryRouter>
        <ValidacaoTeses />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { name: "Validação de Teses" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "1. Resumo Executivo" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /2\. Teses Atuais & Pontos Cegos/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /3\. Expansão & Blindagem/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "4. Consulta Pública ao Vivo" })).toBeInTheDocument();
    expect(screen.getByText("1.022")).toBeInTheDocument();
    expect(screen.getByText("8 Teses + 5 Indicadores")).toBeInTheDocument();
    expect(screen.getAllByText(/28,75M/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/7 Teses Barradas/i).length).toBeGreaterThanOrEqual(1);

    // Expande todas as amostras estáticas (8 x 5 = 40 casos reais)
    fireEvent.click(screen.getByRole("button", { name: /Ver Todas Amostras \(40\)/i }));
    expect(screen.getAllByText("Magno Antonio Bemfica de Oliveira").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Rogerio Rodrigues da Silva").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Paulo Henrique Correa Magalhaes").length).toBeGreaterThanOrEqual(1);

    // Valida presença do botão de exportação dos 40 casos
    expect(screen.getByRole("button", { name: /Exportar 40 Casos \(CSV\)/i })).toBeInTheDocument();

    // Valida ausência de termos proibidos ou nomes técnicos internos
    expect(screen.queryByText(/pollyanna/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/degusta/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/datalake-normalizado\.sqlite/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/peticao_horas_extras\.docx/i)).not.toBeInTheDocument();
  }, 20000);
});
