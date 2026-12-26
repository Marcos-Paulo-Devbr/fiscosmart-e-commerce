# FiscoSmart E-commerce

Simulador tributário, de precificação e de margem (**CPF vs. CNPJ**) para vendedores de e-commerce no Brasil, com projeção separada da **Reforma Tributária (CBS/IBS)** e diagnóstico estratégico gerado por IA no servidor.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0B0F19)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![Gemini API](https://img.shields.io/badge/Gemini_API-Server--Side-10B981)

---

## 🎯 O problema resolvido

Muitos vendedores digitais no Brasil começam operando entre **CPF e MEI**, sem visibilidade clara de três riscos que corroem o lucro ou geram autuações:

1. **Somatório de receitas na mesma atividade (CPF + CNPJ):** vender parte no CPF para “não estourar” o limite do MEI pode ultrapassar o teto anual de **R$ 81.000,00** (limite legal vigente: R$ 81.000/ano — propostas de aumento em tramitação no Congresso ainda não são lei), acionando desenquadramento obrigatório (até +20%, ou **R$ 97.200,00**) ou **exclusão retroativa** com juros e multa acima de 20%.
2. **Precificação cega em marketplaces:** comissões percentuais, taxas fixas por unidade, frete/embalagem, Ads e impostos frequentemente transformam uma venda aparentemente lucrativa em prejuízo ou margem abaixo da meta.
3. **Incerteza na transição da Reforma Tributária (LC 214/2025):** falta uma visão simples e separada do cálculo atual para simular a fase de teste (**CBS 0,9% + IBS 0,1% = 1,0%**) e estimar o impacto ilustrativo de um IVA Dual pleno de referência (**26,5%** com aproveitamento de créditos).

O **FiscoSmart E-commerce** combina um **motor de cálculo 100% determinístico** no front-end com uma camada opcional de **análise estratégica por IA** (Google Gemini) no back-end — garantindo que a IA interprete os números já calculados sem alterá-los.

---

## ✨ Funcionalidades principais

- **Termômetro Fiscal CPF vs. MEI:** soma receitas anuais no CNPJ e no CPF na mesma atividade e classifica automaticamente em 4 faixas:
  - **Seguro** (`< 80%` — abaixo de R$ 64.800,00)
  - **Atenção** (`80% a 100%` — até R$ 81.000,00)
  - **Ultrapassagem até 20%** (`> 100% a 120%` — até R$ 97.200,00)
  - **Risco Alto** (`> 120%` — acima de R$ 97.200,00, passível de exclusão retroativa)
- **Presets editáveis de canais de venda:**
  - Mercado Livre Clássico (`12% + R$ 6,00`)
  - Mercado Livre Premium (`17% + R$ 6,00`)
  - Shopee (`20% + R$ 4,00`)
  - Loja Própria (`4,99%`)
  - Qualquer comissão ou taxa fixa pode ser ajustada manualmente.
- **Resumo financeiro em tempo real:** lucro líquido por venda, margem líquida vs. meta, total de taxas e impostos, **ponto de equilíbrio**, **markup** e **preço ideal sugerido** (com botão para aplicar diretamente no simulador).
- **Composição do preço de venda:** barra proporcional empilhada e tabela detalhada por componente (CMV, frete/embalagem, Ads, comissão, taxa fixa, imposto e lucro/prejuízo).
- **Simulação da Reforma Tributária (CBS/IBS):** painel comparativo separado com a alíquota-teste de 2026 (`0,9% CBS + 0,1% IBS`), estimativa de créditos no IVA Dual pleno (`26,5%`), variação tributária por venda e preço ideal projetado.
- **Diagnóstico Estratégico com IA:** envio dos resultados calculados para `POST /api/diagnostic`, retornando JSON estruturado com (a) veredito operacional CPF vs. CNPJ, (b) estratégia de precificação e (c) checklist de 3 próximos passos priorizados.
- **Persistência local:** os parâmetros preenchidos são salvos automaticamente no `localStorage`.

---

## 🏗️ Arquitetura e segurança

```mermaid
flowchart LR
    U[Navegador / React] -->|Cálculo determinístico local| M[src/utils/calculations.ts]
    U -->|POST /api/diagnostic| S[Express server.ts]
    S -->|process.env.GEMINI_API_KEY| G[Google Gemini API]
    G -->|JSON estruturado| S
    S -->|DiagnosticoIA| U
```

- **Proteção da `GEMINI_API_KEY`:** a chave é lida **exclusivamente no servidor** ([`server.ts`](server.ts)) via `process.env.GEMINI_API_KEY` (carregada com `dotenv/config`). Ela **não** é referenciada em `src/`, não usa prefixo `VITE_` e não é injetada no `vite.config.ts`.
- **Validação estrita e recálculo no servidor:** a rota `POST /api/diagnostic` valida todos os tipos, enums e faixas numéricas permitidas (receita anual até R$ 100 milhões, valores unitários até R$ 1 milhão e percentuais entre 0% e 99%) com limite de corpo JSON de **`16kb`**. Além disso, recalcula os resultados com `calcularSimulacao` no próprio servidor, impedindo adulteração de números, *prompt injection* e abuso de tokens via campos textuais vindos do cliente.
- **Rate limiting por IP:** middleware leve em memória (sem dependências extras) limita `POST /api/diagnostic` a **10 requisições por minuto por IP**, com limpeza periódica de entradas expiradas, cabeçalhos padrão (`X-RateLimit-*` e `Retry-After`) e resposta `429` em português. Em produção atrás de proxy reverso, defina `TRUST_PROXY=true` no ambiente.
- **Respostas de erro sanitizadas:** o cabeçalho `X-Powered-By` é desabilitado, JSONs malformados (`400`) e payloads excessivos (`413`) são tratados de forma segura, e nenhum *stack trace* ou detalhe interno de exceção é exposto na resposta JSON da API (detalhes completos ficam apenas nos logs do servidor).
- **Integridade dos cálculos e da resposta da IA:** o prompt instrui o Gemini a não recalcular valores e a resposta estruturada é validada no servidor antes de ser enviada ao front-end.

---

## 🛠️ Tecnologias utilizadas

- **Front-end:** React 19, TypeScript, Vite 8, Tailwind CSS 4, Lucide React
- **Back-end:** Node.js, Express 4, `dotenv`, `@google/genai` (SDK oficial Gemini)
- **Qualidade e testes:** `node:test` + `node:assert/strict` (testes unitários nativos do Node.js, sem dependências extras) e TypeScript (`tsc --noEmit`)

---

## 📁 Estrutura do projeto

```text
fiscosmart-e-commerce/
├── server.ts                         # Servidor Express, rota /api/diagnostic e middleware Vite
├── vite.config.ts                    # Configuração do Vite + Tailwind CSS
├── tsconfig.json                     # Configuração TypeScript
├── .env.example                      # Modelo de variáveis de ambiente
├── package.json                      # Scripts e dependências
└── src/
    ├── App.tsx                       # Estado principal, layout e integração com /api/diagnostic
    ├── types.ts                      # Contratos de tipos (entradas, resultados, diagnóstico IA)
    ├── main.tsx                      # Ponto de entrada React
    ├── index.css                     # Tema Tailwind CSS
    ├── utils/
    │   ├── calculations.ts           # Motor determinístico (MEI, canais, margem, CBS/IBS)
    │   └── calculations.test.ts      # Suíte de testes unitários do motor de cálculo
    └── components/
        ├── InputPanel.tsx            # Parâmetros de entrada e toggle da Reforma Tributária
        ├── FiscalThermometer.tsx     # Barra visual e status CPF + CNPJ vs. teto MEI
        ├── ResultsSummary.tsx        # KPIs de lucro líquido, preço ideal e taxas/impostos
        ├── PriceBreakdown.tsx        # Barra proporcional e tabela de composição do preço
        ├── TaxReformPanel.tsx        # Comparativo separado CBS/IBS e IVA Dual pleno
        └── AiDiagnosticSection.tsx   # Cartões de veredito, precificação e próximos passos
```

---

## 🚀 Como rodar localmente

### Pré-requisitos

- **Node.js** (recomendado **v22.6+** ou **v24+** para execução nativa de `node --test` e `node server.ts`)
- **npm**
- Uma chave da API do Google Gemini (opcional caso queira testar apenas o simulador sem o diagnóstico por IA)

### Passo a passo

1. **Clone o repositório e acesse a pasta:**

   ```bash
   git clone <url-do-repositorio>
   cd fiscosmart-e-commerce
   ```

2. **Instale as dependências:**

   ```bash
   npm install
   ```

3. **Configure as variáveis de ambiente:**

   Crie um arquivo **`.env`** na raiz do projeto com base no `.env.example`:

   ```bash
   cp .env.example .env
   ```

   Edite o `.env` e informe sua chave:

   ```env
   GEMINI_API_KEY="sua_chave_aqui"
   ```

   > **Importante:** o servidor utiliza `dotenv/config`, que carrega automaticamente o arquivo **`.env`** (e não `.env.local`). O arquivo `.env` já está protegido pelo `.gitignore`.

4. **Inicie o servidor em modo de desenvolvimento:**

   ```bash
   npm run dev
   ```

   Acesse `http://localhost:3000` no navegador.

---

## 📜 Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor Express com middleware do Vite em `http://localhost:3000` |
| `npm test` | Executa a suíte de testes unitários do motor tributário (`node --test`) |
| `npm run lint` | Executa a verificação de tipos com `tsc --noEmit` |
| `npm run build` | Gera o build de produção do front-end em `dist/` |
| `npm start` | Sobe o servidor (`node server.ts`) servindo o build de produção |

---

## ⚖️ Aviso legal

O **FiscoSmart E-commerce** possui caráter **estritamente educativo e simulatório**. Os percentuais de marketplaces são valores de referência editáveis e a projeção de CBS/IBS utiliza simplificações didáticas (referência LC 214/2025). Toda decisão tributária, fiscal ou de enquadramento deve ser validada com um contador habilitado.
