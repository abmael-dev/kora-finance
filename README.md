![Mockup principal do Kora](./assets/kora-mockup.png)

**Kora** é um aplicativo mobile-first (Web e Android) de controle financeiro pessoal focado em simplicidade, velocidade e privacidade. Acompanhe suas contas mensais como uma lista de tarefas, organize gastos por data de vencimento e visualize sua evolução financeira mês a mês — tudo salvo **100% localmente no dispositivo**, sem depender de servidores externos.

## Baixar aplicativo (Android)

Faça o download do APK mais recente diretamente na aba de Releases:

- **[Baixar Kora.apk (v1.0.0)](https://github.com/abmael-dev/kora/releases/latest/download/Kora.apk)** · [Ver todas as releases](https://github.com/abmael-dev/kora/releases)

> Compatível com Android 8.0+. Ao abrir o arquivo no celular, permita a instalação de apps de fontes desconhecidas se solicitado.

## Principais funcionalidades

- **Checklist mensal por vencimento**: gastos agrupados cronologicamente por dia (`10 Dez`, `15 Dez`), com barra de progresso baseada no valor pago sobre o total previsto e visualização rápida de detalhes ao tocar no card.
- **Preenchimento por áudio**: botão de microfone que captura sua fala e preenche nome, valor, vencimento, tipo, categoria e observação com validação estrita no backend local.
- **Gastos fixos e variáveis**: contas fixas são replicadas automaticamente para os meses seguintes como pendentes.
- **Histórico e exportação**: gráfico interativo de evolução mensal (`3 / 6 / 12 meses`) com navegação entre meses (arrastando com o dedo no celular/tablet ou pelas setas no desktop), distribuição por categoria e exportação em **CSV** (extrato), **XLSX** (evolução com gráfico nativo) e **PDF** (relatório de mês encerrado).
- **Personalização**: tema Claro e Escuro (*Obsidian & Volt*), idiomas **Português**, **English** e **Español**, suporte a **BRL (`R$`)**, **USD (`$`)** e **EUR (`€`)** com máscara automática e categorias customizáveis.
- **Armazenamento local compacto e seguro**: banco local (`kora:v2`) otimizado em tuplas para ocupar o mínimo de espaço no celular, com validação Zero-Trust, sanitização anti-XSS, limites rígidos e headers HTTP de segurança.

## Tecnologias

- **React 19** + **TypeScript**
- **Vite 6** + **Tailwind CSS 4**
- **Capacitor** (empacotamento nativo Android `.apk`)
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

Para gerar o APK Android localmente (requer JDK 21 e Android SDK):

```bash
npm run android:apk
```
