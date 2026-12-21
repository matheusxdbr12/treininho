# MASTER.md — Design System do Treininho (`v3.1 — Tactix Matte`)

## 1. Arquétipo Estético: Tactix Matte (Instrumento Esportivo de Precisão)
- **Referências de Materialidade:** Garmin Tactix, Whoop, Strava Dark, Braun / Teenage Engineering.
- **Identidade:** seca, precisa, esportiva e autoral — **zero cara de template de IA**.
- **Tema de Tela:** Carbono/Asfalto fosco (`#09090B` / `#111114`) com bordas finas `1px` (`#222228`) e modo de impressão/PDF A4 em **Editorial Claro de Alta Legibilidade** (`#FFFFFF` / `#09090B`) via `@media print`.

## 2. Paleta Cromática Funcional (Carbono + 1 Cor de Assinatura)
- **Base / Canvas:** `#09090B` (asfalto puro — **proibido azul `slate-950`**).
- **Superfícies Foscas:** `#111114` (`.surface-card`) e `#141418` (`.surface-elevated`), bordas `1px solid #222228` / `#27272F`.
- **Assinatura Principal Única — Laranja Cronômetro (`#FF5500` / hover `#FF6A1F`):**
  - Usada exclusivamente para o CTA principal (*Iniciar Treino de Hoje*), aba ativa, barra de progresso primária, monograma `T`, destaques musculares IK e gráficos principais.
- **Cores Semânticas Reservadas (APENAS quando representam status real):**
  - **Verde (`#22C55E`):** Apto no TAF, exercício concluído, meta atingida, critério biomecânico válido (`✓`).
  - **Âmbar (`#F59E0B`):** Em Evolução, atenção moderada.
  - **Vermelho (`#EF4444`):** Déficit Crítico / Prova eliminatória (`< 2,0`), Alerta PAR-Q, bloqueio de alérgeno.
- **Texto:** Branco giz (`#F4F4F5`), secundário (`#A1A1AA`), rótulos técnicos (`#71717A`).

## 3. Tipografia de Placar Esportivo
- **Display / Placar / Títulos:** `Barlow Condensed` (600, 700, 800 — `.font-display`) para títulos em caixa alta e números KPI de alto impacto.
- **Corpo / UI:** `Inter` com `font-variant-numeric: tabular-nums` em todas as métricas.
- **Telemetria / Código / Tabelas:** `IBM Plex Mono` para zonas de FC, ritmos Cooper, metas e códigos de série.
- **Geometria:** cantos técnicos `rounded-lg` (`8px`) e `rounded-xl` (`12px`) em painéis; evitar `rounded-3xl` excessivo.

## 4. Guardrails Anti-AI Slop (Regras Obrigatórias)
- **Proibido** usar orbes neon borrados (`blur-3xl`), gradientes arco-íris em botões ou `backdrop-blur` excessivo em cards internos.
- **Proibido** usar o ícone `Sparkles` (✨) ou badges promocionais longos em caixa alta.
- **Proibido** formulário gigante em página única (manter Wizard em 4 etapas claras com telemetria ao vivo).
- **Proibido** `alert()` / `confirm()` nativo — usar `<dialog closedby="any">` acessível (MWG: `dialog`, `light-dismiss-a-dialog`).
- **Obrigatório** manter `@source "../";` e regras customizadas dentro de `@layer base` / `@layer components` no `globals.css` (Tailwind v4).
- **Proibido** poluir a impressão A4 com fundos escuros ou controles interativos (`.no-print`).
