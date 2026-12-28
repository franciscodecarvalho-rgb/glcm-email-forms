---
name: validacao-juridica-glcm
description: >-
  Regra de Ouro Probatória para inteligência jurídica e validação de teses (GLCM): validação
  mecânica de número CNJ de 20 dígitos via Módulo 97, órgão julgador e data DEJT, dispositivo real
  e segregação estrita entre carteira GLCM e precedente paradigma. Use em qualquer parecer,
  pesquisa jurisprudencial, percentual de êxito ou recomendação jurídica.
---

# Validação Jurídica e Regra Probatória (GLCM)

Toda afirmação, percentual de êxito, recomendação estratégica ou menção a tese jurídica **DEVE** vir acompanhada de lastro documental verificável. Zero afirmações teóricas sem prova.

## 1. Os 4 Requisitos Probatórios Obrigatórios

1. **Número de Processo Real e Auditado (CNJ — 20 dígitos):**
   - Deve ser aprovado mecanicamente no algoritmo do **Módulo 97** ($\text{DD} = 98 - (\text{número} \pmod{97})$).
   - **Proibido:** processos inventados, hipotéticos, mascarados ou com dígitos verificadores sintéticos.
2. **Identificação Jurisdicional Completa:**
   - Tribunal exato (ex.: TRT-5, TRT-1, TRT-20, TRF-1, TRF-3), Turma julgadora ou Vara de origem e data de publicação/trânsito (DEJT/DJe).
3. **Desfecho e Dispositivo Real:**
   - Resultado efetivo (`Procedente`, `Parcialmente Procedente` ou `Improcedente`) acompanhado do trecho real da ementa ou fundamento jurídico que acolheu ou rejeitou a tese.
4. **Segregação Rigorosa de Titularidade:**
   - Nunca rotular precedentes públicos de tribunais como ações do escritório.
   - Separar explicitamente em blocos distintos:
     - **Ação / Cliente Real da Carteira GLCM**
     - **Precedente Paradigma / Leading Case dos Tribunais**

## 2. Validação Mecânica Obrigatória (Módulo 97)

Antes de citar qualquer número de processo em parecer, planilha ou relatório, valide-o com o script determinístico [validar_cnj_mod97.py](./scripts/validar_cnj_mod97.py):

```powershell
# Validar um ou mais números CNJ:
python ".agents/skills/validacao-juridica-glcm/scripts/validar_cnj_mod97.py" 0000123-45.2024.5.05.0001

# Auto-teste mecânico do validador (Critério de Parada Exit Code 0):
python ".agents/skills/validacao-juridica-glcm/scripts/validar_cnj_mod97.py" --self-test
```

## 3. Critério de Parada
- 100% dos números CNJ citados aprovados pelo script (Exit Code 0).
- Nenhum precedente externo rotulado como caso da carteira GLCM.
- Caso não exista precedente verificado no acervo/pesquisa, declarar explicitamente **UNKNOWN / Sem lastro auditado** em vez de inferir taxa de êxito.
