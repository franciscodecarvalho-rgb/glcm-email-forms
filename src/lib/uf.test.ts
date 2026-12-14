import { describe, expect, it } from "vitest";
import { extrairUfEndereco, normalizarUf, rotuloUf, UF_SEM_INFORMACAO, UFS_BRASIL } from "./uf";

describe("Normalização de UF", () => {
  it("reconhece todas as 27 siglas oficiais independentemente de caixa ou espaços", () => {
    expect(UFS_BRASIL).toHaveLength(27);
    expect(normalizarUf("ba")).toBe("BA");
    expect(normalizarUf(" SP ")).toBe("SP");
    expect(normalizarUf("RJ.")).toBe("RJ");
  });

  it("converte nomes completos de estados com ou sem acento", () => {
    expect(normalizarUf("Bahia")).toBe("BA");
    expect(normalizarUf("São Paulo")).toBe("SP");
    expect(normalizarUf("Espirito Santo")).toBe("ES");
    expect(normalizarUf("Rio Grande do Sul")).toBe("RS");
    expect(normalizarUf("Distrito Federal")).toBe("DF");
  });

  it("retorna null para valores vazios ou inválidos", () => {
    expect(normalizarUf("")).toBeNull();
    expect(normalizarUf(null)).toBeNull();
    expect(normalizarUf(undefined)).toBeNull();
    expect(normalizarUf("XX")).toBeNull();
    expect(normalizarUf("Salvador")).toBeNull();
  });

  it("extrai UF do campo estado ou do fallback seguro em logradouro", () => {
    expect(extrairUfEndereco({ estado: "Bahia", logradouro: "Rua A" })).toBe("BA");
    expect(extrairUfEndereco({ estado: "", logradouro: "Rua das Flores, 100 - Salvador/BA" })).toBe("BA");
    expect(extrairUfEndereco({ logradouro: "Av. Paulista 01310-100 Sao Paulo SP" })).toBe("SP");
    expect(extrairUfEndereco({ logradouro: "Rua Sem Estado, 10" })).toBeNull();
    expect(extrairUfEndereco(null)).toBeNull();
  });

  it("formata rótulo de exibição para filtro e tabela", () => {
    expect(rotuloUf(UF_SEM_INFORMACAO)).toBe("Sem UF informada");
    expect(rotuloUf("se")).toBe("SE");
    expect(rotuloUf(null)).toBe("Sem UF informada");
  });
});
