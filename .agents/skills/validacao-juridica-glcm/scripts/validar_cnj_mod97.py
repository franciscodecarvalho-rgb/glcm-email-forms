# -*- coding: utf-8 -*-
"""
Validador Determinístico de Número Único de Processo CNJ (Resolução CNJ nº 65/2008 — Módulo 97).
Formato canônico: NNNNNNN-DD.AAAA.J.TR.OOOO (20 dígitos)
Regra: DD = 98 - (int(NNNNNNN + AAAA + J + TR + OOOO + "00") % 97)
Critério de Parada: Exit Code 0 quando todos os números informados (ou --self-test) são válidos.
"""

from __future__ import annotations

import argparse
import re
import sys

CNJ_DIGITS_RE = re.compile(r"\D+")


def normalize_cnj(raw: str) -> str:
    return CNJ_DIGITS_RE.sub("", raw)


def compute_dv(digits_20: str) -> str:
    nnnnnnn = digits_20[0:7]
    aaaa = digits_20[9:13]
    j = digits_20[13:14]
    tr = digits_20[14:16]
    oooo = digits_20[16:20]
    base = int(f"{nnnnnnn}{aaaa}{j}{tr}{oooo}00")
    dv = 98 - (base % 97)
    return f"{dv:02d}"


def format_cnj(digits_20: str) -> str:
    return f"{digits_20[0:7]}-{digits_20[7:9]}.{digits_20[9:13]}.{digits_20[13:14]}.{digits_20[14:16]}.{digits_20[16:20]}"


def validate_cnj(raw: str) -> tuple[bool, str]:
    digits = normalize_cnj(raw)
    if len(digits) != 20:
        return False, f"'{raw}' inválido: esperado 20 dígitos, encontrado {len(digits)}."
    informed_dv = digits[7:9]
    expected_dv = compute_dv(digits)
    formatted = format_cnj(digits)
    if informed_dv != expected_dv:
        return False, f"{formatted} INVÁLIDO (DV informado={informed_dv}, esperado={expected_dv})."
    return True, f"{formatted} VÁLIDO (Módulo 97 OK)."


def run_self_test() -> int:
    # Gera 2 números matematicamente válidos e testa 2 inválidos (DV alterado e tamanho errado)
    sample_a_base = "0001234" + "00" + "2024" + "5" + "05" + "0001"
    dv_a = compute_dv(sample_a_base)
    valid_a = format_cnj(sample_a_base[:7] + dv_a + sample_a_base[9:])

    sample_b_base = "5009876" + "00" + "2025" + "4" + "01" + "3300"
    dv_b = compute_dv(sample_b_base)
    valid_b = format_cnj(sample_b_base[:7] + dv_b + sample_b_base[9:])

    bad_dv = f"{(int(dv_a) + 1) % 97:02d}"
    invalid_dv = format_cnj(sample_a_base[:7] + bad_dv + sample_a_base[9:])
    invalid_len = "0001234-56.2024.5.05"

    checks = [
        (valid_a, True),
        (valid_b, True),
        (invalid_dv, False),
        (invalid_len, False),
    ]
    failed = 0
    for cnj, expected in checks:
        ok, msg = validate_cnj(cnj)
        status = "OK" if ok == expected else "FALHOU"
        if ok != expected:
            failed += 1
        print(f"  [{status}] {msg} (esperado={expected})")

    if failed:
        print(f"❌ Self-test falhou em {failed} caso(s).")
        return 1
    print("✅ Self-test CNJ Módulo 97 passou 4/4 casos (EXIT CODE 0).")
    return 0


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")

    parser = argparse.ArgumentParser(description="Validador CNJ 20 dígitos (Módulo 97 — GLCM).")
    parser.add_argument("numeros", nargs="*", help="Um ou mais números de processo CNJ para validar.")
    parser.add_argument("--self-test", action="store_true", help="Executa auto-teste determinístico.")
    args = parser.parse_args()

    if args.self_test:
        return run_self_test()

    if not args.numeros:
        parser.print_help()
        return 1

    all_ok = True
    for num in args.numeros:
        ok, msg = validate_cnj(num)
        prefix = "✅" if ok else "❌"
        print(f"{prefix} {msg}")
        if not ok:
            all_ok = False
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
