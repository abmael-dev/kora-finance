# Kora — Controle Financeiro

![Mockup principal do Kora](./assets/kora-mockup.png)

**Kora** é um aplicativo web mobile-first de controle financeiro pessoal focado em simplicidade, velocidade e privacidade. Acompanhe suas contas mensais como uma lista de tarefas, organize gastos por data de vencimento e visualize sua evolução financeira mês a mês — tudo salvo **100% localmente no dispositivo**, sem depender de servidores externos.

## Principais funcionalidades

- **Checklist mensal por vencimento**: gastos agrupados cronologicamente por dia (`10 Dez`, `15 Dez`), com barra de progresso baseada no valor pago sobre o total previsto e visualização rápida de detalhes ao tocar no card.
- **Preenchimento por áudio**: botão de microfone que captura sua fala e preenche nome, valor, vencimento, tipo, categoria e observação com validação estrita no backend local.
- **Gastos fixos e variáveis**: contas fixas são replicadas automaticamente para os meses seguintes como pendentes.
- **Histórico e exportação**: gráfico interativo de evolução mensal, distribuição por categoria e exportação de **Extrato** e **Evolução Mensal** em `.csv` (pronto para Excel/Planilhas), além de backup `.json`.
- **Personalização**: tema Claro e Escuro (*Obsidian & Volt*), suporte a **BRL (`R$`)**, **USD (`$`)** e **EUR (`€`)** com máscara automática e categorias customizáveis.
- **Armazenamento local compacto e seguro**: banco local (`kora:v2`) otimizado em tuplas para ocupar o mínimo de espaço no celular, com validação Zero-Trust, sanitização anti-XSS, limites rígidos e headers HTTP de segurança.

## Tecnologias

- **React 19** + **TypeScript**
- **Vite 6** + **Tailwind CSS 4**
- **Lucide Icons**

## Como rodar localmente

```bash
npm install
npm run dev
```

Para acessar pelo celular na mesma rede Wi-Fi:

```bash
npm run dev -- --host
```
