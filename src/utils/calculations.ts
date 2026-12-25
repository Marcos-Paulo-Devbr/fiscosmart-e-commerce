import type {
  CalculationResult,
  CanalPreset,
  ItemComposicao,
  NivelRiscoFiscal,
  PerfilTributario,
  SimulatorInputs,
  TermometroFiscal,
} from '../types.ts';

export const TETO_MEI_ANUAL = 81000;
export const LIMITE_EXCESSO_20_MEI = TETO_MEI_ANUAL * 1.2; // R$ 97.200,00
export const LIMITE_ATENCAO_MEI = TETO_MEI_ANUAL * 0.8; // R$ 64.800,00

export const CANAIS_PRESET: CanalPreset[] = [
  {
    id: 'ml_classico',
    nome: 'Mercado Livre Clássico',
    descricaoCurta: '12% + R$ 6,00',
    taxaPercentual: 12,
    taxaFixa: 6,
  },
  {
    id: 'ml_premium',
    nome: 'Mercado Livre Premium',
    descricaoCurta: '17% + R$ 6,00',
    taxaPercentual: 17,
    taxaFixa: 6,
  },
  {
    id: 'shopee',
    nome: 'Shopee',
    descricaoCurta: '20% + R$ 4,00',
    taxaPercentual: 20,
    taxaFixa: 4,
  },
  {
    id: 'loja_propria',
    nome: 'Loja Própria',
    descricaoCurta: '4,99%',
    taxaPercentual: 4.99,
    taxaFixa: 0,
  },
];

export const PERFIS_LABELS: Record<PerfilTributario, string> = {
  cpf: 'CPF (Pessoa Física)',
  mei: 'MEI (Microempreendedor Individual)',
  simples_me: 'Simples Nacional (ME)',
};

export const ALIQUOTAS_SUGERIDAS: Record<PerfilTributario, number> = {
  cpf: 15,
  mei: 0,
  simples_me: 4,
};

export const DEFAULT_INPUTS: SimulatorInputs = {
  perfil: 'mei',
  faturamentoCnpjAnual: 48500,
  rendimentosCpfAnual: 22400,
  canalId: 'ml_classico',
  taxaPercentualCanal: 12,
  taxaFixaCanal: 6,
  precoVenda: 149.9,
  custoProduto: 58,
  freteEmbalagem: 18.5,
  custoAnuncios: 14,
  aliquotaImposto: 0,
  metaMargemLiquida: 20,
  simularReforma: false,
};

export function formatBRL(value: number): string {
  if (!Number.isFinite(value)) return 'R$ —';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '—';
  return `${new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)}%`;
}

export function parsePtBrNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === ',' || trimmed === '.') return 0;
  if (!/^[0-9.,]+$/.test(trimmed)) return null;

  let normalized: string;
  if (trimmed.includes(',')) {
    // Rejeita mais de uma vírgula decimal
    if (trimmed.indexOf(',') !== trimmed.lastIndexOf(',')) return null;
    normalized = trimmed.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(trimmed)) {
    // Formato pt-BR com separador de milhar sem vírgula (ex.: "1.000", "48.500", "1.000.000")
    normalized = trimmed.replace(/\./g, '');
  } else {
    // Rejeita múltiplos pontos que não formam grupos válidos de milhar (ex.: "12..34", "1.2.3")
    const dotCount = (trimmed.match(/\./g) ?? []).length;
    if (dotCount > 1) return null;
    normalized = trimmed;
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function calcularTermometroFiscal(
  faturamentoCnpjAnual: number,
  rendimentosCpfAnual: number
): TermometroFiscal {
  const cnpj = clampNonNegative(faturamentoCnpjAnual);
  const cpf = clampNonNegative(rendimentosCpfAnual);
  const totalAnual = cnpj + cpf;
  const percentualTeto = (totalAnual / TETO_MEI_ANUAL) * 100;
  const restanteOuExcesso = TETO_MEI_ANUAL - totalAnual;

  let nivel: NivelRiscoFiscal;
  let labelStatus: string;
  let explicacaoCurta: string;
  let recomendacaoTecnica: string;

  if (percentualTeto < 80) {
    nivel = 'seguro';
    labelStatus = 'Seguro (<80%)';
    explicacaoCurta = `Folga de ${formatBRL(restanteOuExcesso)} até o teto anual do MEI.`;
    recomendacaoTecnica =
      'Mantenha o controle mensal das entradas no CNPJ e no CPF para evitar somatório inesperado na mesma atividade.';
  } else if (percentualTeto <= 100) {
    nivel = 'atencao';
    labelStatus = 'Atenção (80%–100%)';
    explicacaoCurta = `Restam apenas ${formatBRL(Math.max(0, restanteOuExcesso))} antes de atingir R$ 81.000,00.`;
    recomendacaoTecnica =
      'Evite redirecionar vendas da mesma atividade para o CPF. A Receita cruza movimentações bancárias e de marketplaces; planeje migração para ME.';
  } else if (percentualTeto <= 120) {
    nivel = 'ultrapassagem_20';
    labelStatus = 'Ultrapassagem até 20%';
    explicacaoCurta = `Excesso de ${formatBRL(Math.abs(restanteOuExcesso))} sobre o teto anual do MEI.`;
    recomendacaoTecnica =
      'Sujeito a desenquadramento obrigatório a partir de 1º de janeiro do ano seguinte, com guia complementar sobre o valor excedente.';
  } else {
    nivel = 'risco_alto';
    labelStatus = 'Risco Alto (>20% retroativo)';
    explicacaoCurta = `Excesso de ${formatBRL(Math.abs(restanteOuExcesso))} — ultrapassa R$ 97.200,00/ano.`;
    recomendacaoTecnica =
      'Enquadramento passível de exclusão retroativa a janeiro do ano-calendário, exigindo recolhimento no Simples Nacional sobre todo o faturamento com juros e multa.';
  }

  return {
    totalAnual,
    tetoMei: TETO_MEI_ANUAL,
    limiteRetroativo: LIMITE_EXCESSO_20_MEI,
    percentualTeto,
    restanteOuExcesso,
    nivel,
    labelStatus,
    explicacaoCurta,
    recomendacaoTecnica,
  };
}

export function calcularSimulacao(inputs: SimulatorInputs): CalculationResult {
  const precoVenda = clampNonNegative(inputs.precoVenda);
  const custoProduto = clampNonNegative(inputs.custoProduto);
  const freteEmbalagem = clampNonNegative(inputs.freteEmbalagem);
  const custoAnuncios = clampNonNegative(inputs.custoAnuncios);
  const taxaPct = Math.min(99, clampNonNegative(inputs.taxaPercentualCanal));
  const taxaFixa = clampNonNegative(inputs.taxaFixaCanal);
  const aliquota = Math.min(99, clampNonNegative(inputs.aliquotaImposto));
  const metaMargem = Math.min(99, clampNonNegative(inputs.metaMargemLiquida));

  const termometro = calcularTermometroFiscal(
    inputs.faturamentoCnpjAnual,
    inputs.rendimentosCpfAnual
  );

  const comissaoCanal = precoVenda * (taxaPct / 100);
  const totalTaxasCanal = comissaoCanal + taxaFixa;
  const valorImposto = precoVenda * (aliquota / 100);
  const totalTaxasEImpostos = totalTaxasCanal + valorImposto;
  const percentualTaxasEImpostos =
    precoVenda > 0 ? (totalTaxasEImpostos / precoVenda) * 100 : 0;

  const custosDiretosFixos = custoProduto + freteEmbalagem + custoAnuncios + taxaFixa;
  const custoTotal =
    custoProduto + freteEmbalagem + custoAnuncios + totalTaxasCanal + valorImposto;
  const lucroLiquido = precoVenda - custoTotal;
  const margemLiquida = precoVenda > 0 ? (lucroLiquido / precoVenda) * 100 : 0;
  const atingiuMeta = precoVenda > 0 && margemLiquida >= metaMargem - 1e-9;
  const diferencaParaMetaPct = margemLiquida - metaMargem;

  const denominadorEquilibrio = 1 - (taxaPct + aliquota) / 100;
  const pontoEquilibrio =
    denominadorEquilibrio > 0 ? custosDiretosFixos / denominadorEquilibrio : null;

  const denominadorIdeal = 1 - (taxaPct + aliquota + metaMargem) / 100;
  const precoIdeal =
    denominadorIdeal > 0 ? custosDiretosFixos / denominadorIdeal : null;

  const diferencaPrecoIdeal =
    precoIdeal !== null ? precoIdeal - precoVenda : null;

  const markupAtual =
    custoProduto > 0 ? precoVenda / custoProduto : null;

  const pctOfSale = (val: number) => (precoVenda > 0 ? (val / precoVenda) * 100 : 0);

  const composicao: ItemComposicao[] = [
    {
      id: 'custo_produto',
      label: 'Custo do Produto (CMV)',
      valor: custoProduto,
      percentual: pctOfSale(custoProduto),
      cor: '#64748B',
      tipo: 'custo',
    },
    {
      id: 'frete_embalagem',
      label: 'Frete e Embalagem',
      valor: freteEmbalagem,
      percentual: pctOfSale(freteEmbalagem),
      cor: '#475569',
      tipo: 'custo',
    },
    {
      id: 'anuncios',
      label: 'Anúncios por Venda (Ads)',
      valor: custoAnuncios,
      percentual: pctOfSale(custoAnuncios),
      cor: '#3B82F6',
      tipo: 'custo',
    },
    {
      id: 'comissao_canal',
      label: 'Comissão do Canal',
      detalhe: `${formatPercent(taxaPct, 2)}`,
      valor: comissaoCanal,
      percentual: pctOfSale(comissaoCanal),
      cor: '#F59E0B',
      tipo: 'taxa',
    },
    {
      id: 'taxa_fixa',
      label: 'Taxa Fixa do Canal',
      valor: taxaFixa,
      percentual: pctOfSale(taxaFixa),
      cor: '#D97706',
      tipo: 'taxa',
    },
    {
      id: 'imposto',
      label: 'Imposto Estimado Atual',
      detalhe: `${formatPercent(aliquota, 2)}`,
      valor: valorImposto,
      percentual: pctOfSale(valorImposto),
      cor: '#EF4444',
      tipo: 'imposto',
    },
    {
      id: 'lucro_liquido',
      label: lucroLiquido >= 0 ? 'Lucro Líquido' : 'Prejuízo por Venda',
      valor: lucroLiquido,
      percentual: pctOfSale(lucroLiquido),
      cor: lucroLiquido >= 0 ? '#10B981' : '#DC2626',
      tipo: 'lucro',
    },
  ];

  // Simulação separada da Transição da Reforma Tributária (LC 214/2025)
  // Fase de teste 2026: CBS 0,9% + IBS 0,1% = 1,0%
  const aliquotaCbsTeste = 0.9;
  const aliquotaIbsTeste = 0.1;
  const aliquotaTotalTeste = aliquotaCbsTeste + aliquotaIbsTeste;
  const valorCbsTeste = precoVenda * (aliquotaCbsTeste / 100);
  const valorIbsTeste = precoVenda * (aliquotaIbsTeste / 100);
  const valorTotalTeste = valorCbsTeste + valorIbsTeste;

  // Sem compensação (caso não abata PIS/COFINS no regime simplificado)
  const lucroComTesteSemCompensacao = lucroLiquido - valorTotalTeste;
  const margemComTesteSemCompensacao =
    precoVenda > 0 ? (lucroComTesteSemCompensacao / precoVenda) * 100 : 0;

  // Projeção ilustrativa de referência do IVA Dual pleno (26,5%) com créditos sobre insumos operacionais
  const aliquotaPlenaReferencia = 26.5;
  const taxaIva = aliquotaPlenaReferencia / 100;
  // Simplificação educativa: débito sobre preço de venda líquido de IVA ou por fora (aproximação sobre base cheia)
  const baseCreditos = custoProduto + freteEmbalagem + custoAnuncios + totalTaxasCanal;
  const debitoBrutoPleno = precoVenda * taxaIva;
  const creditosEstimados = baseCreditos * taxaIva;
  const impostoLiquidoPleno = Math.max(0, debitoBrutoPleno - creditosEstimados);
  const deltaImpostoPlenoVsAtual = impostoLiquidoPleno - valorImposto;
  const lucroProjetadoPleno = lucroLiquido - deltaImpostoPlenoVsAtual;
  const margemProjetadaPlena =
    precoVenda > 0 ? (lucroProjetadoPleno / precoVenda) * 100 : 0;

  // Preço ideal no cenário pleno (imposto líquido = taxaIva * (P - baseCreditos - taxaPct*P))
  // P * (1 - taxaPct - metaMargem - taxaIva*(1 - taxaPct)) = custosDiretosFixos - taxaIva * baseCreditosFixos
  const baseCreditosFixos = custoProduto + freteEmbalagem + custoAnuncios + taxaFixa;
  const denomPleno =
    1 - taxaPct / 100 - metaMargem / 100 - taxaIva * (1 - taxaPct / 100);
  const numPleno = custosDiretosFixos - taxaIva * baseCreditosFixos;
  const precoIdealPleno =
    denomPleno > 0 && numPleno > 0 ? numPleno / denomPleno : null;

  let alertaEnquadramento = '';
  if (inputs.perfil === 'cpf') {
    alertaEnquadramento =
      'Pessoa física sem CNPJ fica fora do sistema de créditos de CBS/IBS e perde competitividade para vendas recorrentes.';
  } else if (inputs.perfil === 'mei') {
    alertaEnquadramento =
      'O MEI mantém recolhimento fixo no SIMEI durante a transição, mas quem vende para CNPJs pode perder espaço por não destacar crédito integral de CBS/IBS.';
  } else {
    alertaEnquadramento =
      'No Simples Nacional, será possível optar entre pagar CBS/IBS dentro da guia única (DAS) ou por fora para repassar créditos plenos a clientes PJ.';
  }

  return {
    termometro,
    comissaoCanal,
    taxaFixaCanal: taxaFixa,
    totalTaxasCanal,
    valorImposto,
    totalTaxasEImpostos,
    percentualTaxasEImpostos,
    custoTotal,
    lucroLiquido,
    margemLiquida,
    atingiuMeta,
    diferencaParaMetaPct,
    pontoEquilibrio,
    precoIdeal,
    diferencaPrecoIdeal,
    markupAtual,
    composicao,
    reforma: {
      aliquotaCbsTeste,
      aliquotaIbsTeste,
      aliquotaTotalTeste,
      valorCbsTeste,
      valorIbsTeste,
      valorTotalTeste,
      lucroComTesteSemCompensacao,
      margemComTesteSemCompensacao,
      aliquotaPlenaReferencia,
      debitoBrutoPleno,
      creditosEstimados,
      impostoLiquidoPleno,
      deltaImpostoPlenoVsAtual,
      lucroProjetadoPleno,
      margemProjetadaPlena,
      precoIdealPleno,
      alertaEnquadramento,
    },
  };
}
