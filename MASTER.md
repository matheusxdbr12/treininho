# MASTER.md — Design System do Treininho

## 1. Arquétipo Estético: Kinetic Bento Precision (Dark-First + Print Editorial A4)
- **Identidade:** leve, brasileiro, confiável e objetivo ("Treininho"), combinando precisão de painel esportivo com baixa fricção cognitiva (fluxo em 4 micropassos).
- **Tema de Tela:** Dark Glass limpo (`#090d16` / `#111827`) com opção de impressão/PDF A4 em tema **Editorial Claro de Alta Legibilidade** (`#ffffff` / `#0f172a`) via `@media print`.

## 2. Paleta Cromática Semântica (60-30-10)
- **60% Base/Canvas:** `#090d16` (obsidian profundo) e `#0f1623` (superfície primária).
- **30% Estrutura/Cards:** `#151e2e` com bordas sutis `rgba(255,255,255,0.08)` e tipografia `#f8fafc` (primária) / `#94a3b8` (secundária).
- **10% Acento & Semáforo TAF:**
  - **Esmeralda Performance (`#10b981`):** CTA principal, status **Apto**, metas atingidas.
  - **Âmbar Atenção (`#f59e0b`):** status **Em Evolução**, alertas PAR-Q moderados, modo TAF em destaque.
  - **Coral Crítico (`#f43f5e`):** status **Déficit Crítico**, restrições rígidas de alergia, avisos de segurança.
  - **Ciano Telemetria (`#38bdf8`):** indicadores de VO2 Max, hidratação e zonas cardíacas.

## 3. Tipografia & Espaçamento (Sistema 8pt)
- **UI & Headings:** `Inter` / `system-ui, -apple-system, sans-serif` com `font-variant-numeric: tabular-nums` em todas as métricas (kcal, gramas, metros, repetições, tempos).
- **Dados Técnicos / Editais:** `JetBrains Mono` / `ui-monospace, monospace` para badges de edital, zonas de FC e código de série.
- **Escala 8pt:** `4px`, `8px`, `16px`, `24px`, `32px`, `48px`. Cards com `rounded-2xl` (`16px`), padding `20px–24px`.

## 4. Guardrails & Anti-Patterns Proibidos
- Proibido formulário gigante em página única (sempre Wizard em 4 etapas claras com progresso visível).
- Proibido `alert()` / `confirm()` nativo — usar `<dialog>` nativo acessível.
- Proibido misturar alergias/intolerâncias com preferências visuais sem selo distinto.
- Proibido poluir o layout de impressão A4 com fundos escuros ou botões de UI (`print:hidden`).
