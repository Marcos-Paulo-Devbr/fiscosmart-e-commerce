import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import type { CalculationResult, DiagnosticoIA, SimulatorInputs } from './src/types.ts';
import { PERFIS_LABELS, CANAIS_PRESET, formatBRL, formatPercent } from './src/utils/calculations.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY não configurada no servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const SYSTEM_INSTRUCTION = `Você é um especialista sênior em e-commerce, tributação aplicada (CPF, MEI, Simples Nacional e Reforma Tributária CBS/IBS) e gestão financeira para vendedores digitais no Brasil.

Sua tarefa é analisar os dados operacionais e resultados JÁ CALCULADOS em código pelo simulador FiscoSmart E-commerce e devolver um diagnóstico estratégico objetivo, realista e acionável em português do Brasil (pt-BR).

Regras obrigatórias:
1. NÃO refaça nem altere os números informados — use exatamente os valores já calculados recebidos no prompt.
2. Seja direto, prático e sem jargões vazios. Evite promessas milagrosas ou afirmações de garantia jurídica.
3. No veredito CPF vs. CNPJ, destaque riscos de somatório de receitas na mesma atividade econômica (teto MEI R$ 81.000/ano, excesso até 20% = R$ 97.200/ano, e desenquadramento retroativo acima de 20%).
4. Na estratégia de precificação, avalie a diferença entre a margem atual e a meta, o peso das taxas do marketplace e o preço ideal sugerido.
5. Se a simulação da Reforma Tributária (CBS/IBS) estiver ativa, comente brevemente o impacto da fase teste e dos créditos no preço final.
6. Retorne exatamente 3 próximos passos claros, ordenados por impacto, dentro da estrutura JSON solicitada.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    veredito: {
      type: 'object',
      properties: {
        classificacao: {
          type: 'string',
          description:
            'Classificação curta do momento fiscal (ex.: "Regular", "Atenção ao Teto", "Migração Recomendada" ou "Risco Crítico").',
        },
        titulo: {
          type: 'string',
          description: 'Título curto e direto para o veredito operacional CPF vs. CNPJ.',
        },
        resumo: {
          type: 'string',
          description: 'Análise em 2 a 3 frases objetivas considerando faturamento CNPJ + CPF e perfil atual.',
        },
        acaoRecomendada: {
          type: 'string',
          description: 'Ação principal de enquadramento fiscal recomendada neste cenário.',
        },
      },
      required: ['classificacao', 'titulo', 'resumo', 'acaoRecomendada'],
    },
    precificacao: {
      type: 'object',
      properties: {
        titulo: {
          type: 'string',
          description: 'Título curto e objetivo sobre a saúde da margem e precificação.',
        },
        analise: {
          type: 'string',
          description: 'Diagnóstico em 2 a 3 frases comparando lucro líquido atual, meta de margem e peso das taxas do canal.',
        },
        estrategiaRecomendada: {
          type: 'string',
          description: 'Recomendação prática de ajuste de preço, mix de produtos, frete, Ads ou canal de venda.',
        },
        pontoAtencao: {
          type: 'string',
          description: 'Alerta curto sobre risco de prejuízo, competitividade ou impacto CBS/IBS quando aplicável.',
        },
      },
      required: ['titulo', 'analise', 'estrategiaRecomendada', 'pontoAtencao'],
    },
    proximosPassos: {
      type: 'array',
      description: 'Lista exatamente com 3 próximos passos práticos para o vendedor.',
      items: {
        type: 'object',
        properties: {
          passo: {
            type: 'integer',
            description: 'Número do passo: 1, 2 ou 3.',
          },
          titulo: {
            type: 'string',
            description: 'Título curto e acionável.',
          },
          descricao: {
            type: 'string',
            description: 'Explicação objetiva em 1 a 2 frases do que fazer e como validar.',
          },
          prioridade: {
            type: 'string',
            enum: ['Imediata', 'Alta', 'Média'],
          },
        },
        required: ['passo', 'titulo', 'descricao', 'prioridade'],
      },
    },
  },
  required: ['veredito', 'precificacao', 'proximosPassos'],
};

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function buildDiagnosticPrompt(
  inputs: SimulatorInputs,
  results: CalculationResult
): string {
  const canalNome =
    CANAIS_PRESET.find((c) => c.id === inputs.canalId)?.nome ?? inputs.canalId;
  const perfilNome = PERFIS_LABELS[inputs.perfil] ?? inputs.perfil;

  const linhas = [
    'Dados de entrada do vendedor:',
    `- Perfil atual: ${perfilNome}`,
    `- Faturamento anual no CNPJ: ${formatBRL(inputs.faturamentoCnpjAnual)}`,
    `- Rendimentos anuais na mesma atividade no CPF: ${formatBRL(inputs.rendimentosCpfAnual)}`,
    `- Canal de venda: ${canalNome}`,
    `- Comissão do canal: ${formatPercent(inputs.taxaPercentualCanal, 2)} + taxa fixa de ${formatBRL(inputs.taxaFixaCanal)}`,
    `- Preço de venda atual: ${formatBRL(inputs.precoVenda)}`,
    `- Custo do produto (CMV): ${formatBRL(inputs.custoProduto)}`,
    `- Frete / embalagem: ${formatBRL(inputs.freteEmbalagem)}`,
    `- Custo de anúncios por venda (Ads): ${formatBRL(inputs.custoAnuncios)}`,
    `- Alíquota de imposto estimada: ${formatPercent(inputs.aliquotaImposto, 2)}`,
    `- Meta de margem líquida: ${formatPercent(inputs.metaMargemLiquida, 1)}`,
    '',
    'Resultados já calculados pelo motor determinístico:',
    `- Soma anual (CNPJ + CPF): ${formatBRL(results.termometro.totalAnual)} (${formatPercent(results.termometro.percentualTeto, 1)} do teto MEI de R$ 81.000,00)`,
    `- Status no Termômetro Fiscal: ${results.termometro.labelStatus}`,
    `- Folga/excesso frente ao teto: ${results.termometro.explicacaoCurta}`,
    `- Total de taxas do canal + impostos por venda: ${formatBRL(results.totalTaxasEImpostos)} (${formatPercent(results.percentualTaxasEImpostos, 1)} da venda)`,
    `- Lucro líquido por venda: ${formatBRL(results.lucroLiquido)} (${formatPercent(results.margemLiquida, 1)})`,
    `- Meta atingida?: ${results.atingiuMeta ? 'Sim' : 'Não'}`,
    `- Ponto de equilíbrio: ${results.pontoEquilibrio !== null ? formatBRL(results.pontoEquilibrio) : 'Inviável com as taxas atuais'}`,
    `- Preço ideal sugerido para meta: ${results.precoIdeal !== null ? formatBRL(results.precoIdeal) : 'Inviável (soma de taxas + meta >= 100%)'}`,
  ];

  if (inputs.simularReforma) {
    linhas.push(
      '',
      'Simulação da Transição da Reforma Tributária (CBS/IBS) ATIVADA:',
      `- Fase teste (CBS 0,9% + IBS 0,1% = 1,0%): ${formatBRL(results.reforma.valorTotalTeste)} por venda (lucro sem compensação: ${formatBRL(results.reforma.lucroComTesteSemCompensacao)} / ${formatPercent(results.reforma.margemComTesteSemCompensacao, 1)})`,
      `- Projeção IVA dual pleno de referência (26,5%): débito ${formatBRL(results.reforma.debitoBrutoPleno)}, créditos estimados ${formatBRL(results.reforma.creditosEstimados)}, imposto líquido ${formatBRL(results.reforma.impostoLiquidoPleno)}`,
      `- Lucro projetado no IVA pleno: ${formatBRL(results.reforma.lucroProjetadoPleno)} (${formatPercent(results.reforma.margemProjetadaPlena, 1)})`,
      `- Preço ideal projetado no IVA pleno: ${results.reforma.precoIdealPleno !== null ? formatBRL(results.reforma.precoIdealPleno) : 'Inviável'}`,
      `- Observação de enquadramento: ${results.reforma.alertaEnquadramento}`
    );
  }

  return linhas.join('\n');
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/diagnostic', async (req: Request, res: Response) => {
    try {
      const { inputs, results } = req.body ?? {};

      if (
        !inputs ||
        !results ||
        !isFiniteNumber(inputs.precoVenda) ||
        !isFiniteNumber(inputs.faturamentoCnpjAnual) ||
        !isFiniteNumber(inputs.rendimentosCpfAnual) ||
        !results.termometro ||
        !isFiniteNumber(results.lucroLiquido)
      ) {
        res.status(400).json({
          error: 'Dados inválidos enviados para análise. Revise os campos do simulador e tente novamente.',
        });
        return;
      }

      const ai = getAiClient();
      const prompt = buildDiagnosticPrompt(
        inputs as SimulatorInputs,
        results as CalculationResult
      );

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error('O modelo não retornou conteúdo para o diagnóstico.');
      }

      const parsed = JSON.parse(rawText) as Omit<DiagnosticoIA, 'geradoEm'>;
      const diagnostico: DiagnosticoIA = {
        veredito: parsed.veredito,
        precificacao: parsed.precificacao,
        proximosPassos: Array.isArray(parsed.proximosPassos)
          ? parsed.proximosPassos.slice(0, 3)
          : [],
        geradoEm: new Date().toISOString(),
      };

      res.json(diagnostico);
    } catch (error: unknown) {
      console.error('Erro ao gerar diagnóstico Gemini:', error);
      const message =
        error instanceof Error ? error.message : 'Erro desconhecido ao consultar a IA.';

      if (
        message.includes('API_KEY_INVALID') ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('GEMINI_API_KEY')
      ) {
        res.status(503).json({
          error:
            'Chave da API Gemini ausente ou inválida. Configure a variável GEMINI_API_KEY no arquivo .env.',
        });
        return;
      }

      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error:
            'Limite de requisições da API atingido temporariamente. Aguarde alguns instantes e tente novamente.',
        });
        return;
      }

      res.status(500).json({
        error: `Não foi possível gerar o diagnóstico agora: ${message}`,
      });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FiscoSmart E-commerce rodando em http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Falha ao iniciar servidor:', err);
  process.exit(1);
});
