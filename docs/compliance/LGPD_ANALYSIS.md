# LGPD Analysis — Treininho (Lei nº 13.709/2018)

## 1. Classificação dos Dados Tratados
O **Treininho** coleta dados informados voluntariamente pelo usuário para gerar rotinas educativas de treino e sugestões alimentares:
- **Dados Pessoais Sensíveis de Saúde (Art. 5º, II e Art. 11):** altura, peso, idade, sexo biológico, respostas de triagem física (PAR-Q), condicionamento atual (índices TAF), alergias e intolerâncias alimentares.

## 2. Arquitetura Privacy-by-Design (Local-First)
- **Armazenamento Exclusivamente Local:** todos os dados permanecem no navegador do próprio dispositivo do usuário (`localStorage` / `IndexedDB` sob namespace `treininho:v1:*`).
- **Zero Telemetria e Zero Envio a Servidores Externos:** nenhuma informação corporal, de saúde ou restrição alimentar trafega para APIs de terceiros ou banco de dados remoto.

## 3. Direitos do Titular (Art. 18 da LGPD)
- **Acesso & Portabilidade:** botão "Exportar Backup JSON" permite baixar todos os dados locais em formato legível.
- **Eliminação / Esquecimento:** botão "Apagar Meus Dados" executa purga imediata e irreversível do armazenamento local após confirmação em `<dialog>` acessível.
- **Transparência:** aviso claro no onboarding e no rodapé sobre a natureza local dos dados e finalidade estritamente educacional.
