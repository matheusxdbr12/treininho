# TREININHO `v3.1`

Instrumento **Local-First (PWA)** para preparação de **TAF de concursos policiais** (**PF, PRF, PM, PC + Edital Customizado**) e rotinas de **saúde & performance** (**Força, Hipertrofia, Emagrecimento, VO2 Máx e Condicionamento**), com **Estúdio Alimentar zero-alérgeno (55+ alimentos TACO/IBGE)**, **Motor Biomecânico IK 2D animado (15 exercícios)**, **Cronômetro Tático com Wake Lock** e exportação dupla em **Excel (`.xlsx`, 5 abas)** e **Dossiê A4 (PDF/Impressão)**.

---

## Principais Recursos (`v3.1 — Tactix Matte`)

- **Diagnóstico Fisiológico & Guardrails de Segurança**
  - Cálculo de IMC, TMB (Mifflin-St Jeor), GET, piso calórico de segurança, hidratação e 5 Zonas Cardíacas (Tanaka/Karvonen) + estimativa de VO2 Máx (Cooper).
  - Triagem **PAR-Q**: trava automaticamente a intensidade do treino em caso de alerta médico.
- **Módulo TAF (PF, PRF, PM, PC & Customizado)**
  - **Radar Poligonal SVG** e **Semáforo de Prontidão** (`Apto` / `Em Evolução` / `Crítico`) com ritmo-alvo Cooper (`/km` e volta de 400m).
  - **Simulador de Nota Composta (`0,0 a 5,0`)**: valida corte mínimo por prova (`< 2,0` elimina), média composta da banca (`3,0` PRF / `2,5` PF·PM·PC) e calcula o **Melhor ROI Tático** (onde ganhar mais pontos com menor esforço).
- **Treino Moldável + Motor Biomecânico IK 2D (60 FPS)**
  - **15 modelos anatômicos articulados** resolvidos por Cinemática Inversa (`2-Bone IK`) com linhas-guia de edital, destaque muscular dinâmico, câmera lenta (`0.5x / 1x / 1.5x`) e scrubber manual.
  - **Substituto em 1 clique** (troca exercício + animação IK + Excel/PDF), registro persistido de **Carga / Marca** por exercício e **Modo Treino Ao Vivo (Hands-Free)** com descanso automático por WebAudio.
- **Estúdio Alimentar Zero-Alérgeno (TACO/IBGE)**
  - Filtragem determinística para 13 alergias/restrições (`lactose`, `glúten`, `peixe`, `ovo`, `amendoim`, `vegano`, etc.) + **Aversões Livres** (*"Não gosto deste alimento"*).
  - Ajuste fino por gramas (`-10g` / slider / `+10g`), busca no catálogo completo, **Cardápio A / B**, rebalanceamento automático para a meta calórica e **Prep de Domingo (Marmitas + Orçamento Estimado)**.
- **Cronômetro Tático & Constância**
  - Modos **Cooper 12 min** (com integração direta ao Diário/Semáforo), **Isometria**, **HIIT 4×4 / Tabata** e **Descanso**, com `AudioContext` singleton, precisão por timestamp real (0 drift) e **Screen Wake Lock API**.
  - **Heatmap de Constância (84 dias / 12 semanas)**, streaks, minutos acumulados e **Diário de Simulados** com gráficos de tendência.
- **Exportação & Privacidade Local-First (LGPD)**
  - **Excel (`.xlsx`) nativo zero-dependências** com **5 abas** (*Resumo e Metas*, *Treino Semanal com Cargas/Checks*, *Sugestão Alimentar A*, *Cardápio B*, *TAF, Compras & Histórico*) e fórmulas `=SUM`.
  - **Dossiê Editorial A4** pronto para impressão/PDF.
  - **Backup & Restore JSON** validado por Zod + **Purga Total Local** (Art. 18 LGPD) + Service Worker offline-first.

---

## Stack & Qualidade

- **Framework:** Next.js 16.5 (Turbopack) · React 19 · TypeScript 5 · Tailwind CSS v4
- **Identidade Visual:** **Tactix Matte** (`#09090B` + `#FF5500` + `Barlow Condensed` / `Inter` / `IBM Plex Mono`) — veja [MASTER.md](./MASTER.md)
- **Testes:** `25/25` testes automatizados em Vitest cobrindo fisiologia, editais TAF, zero-alérgeno (11 cenários), Excel OOXML, Motor IK 2D, Backup LGPD, Nota Composta, Prep de Domingo e Heatmap 84d
- **Conformidade:** `docs/compliance/` (LGPD, Termos/Privacidade e Licenças de Terceiros)

---

## Como Rodar Localmente

```powershell
# Instalar dependências
npm.cmd install

# Rodar TypeScript + 25 testes Vitest + Build de produção
npm.cmd run verify

# Subir servidor de desenvolvimento (usa .next-dev isolado de .next)
npm.cmd run dev
```

> **Nota legal:** O **Treininho** é uma ferramenta estritamente educacional e informativa. Não substitui acompanhamento de Médico, Profissional de Educação Física (CREF — Lei nº 9.696/1998) ou Nutricionista (CRN — Lei nº 8.234/1991).
