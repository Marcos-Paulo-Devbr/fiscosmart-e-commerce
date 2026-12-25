export type PerfilTributario = 'cpf' | 'mei' | 'simples_me';

export type CanalVendaId =
  | 'ml_classico'
  | 'ml_premium'
  | 'shopee'
  | 'loja_propria';

export interface CanalPreset {
  id: CanalVendaId;
  nome: string;
  descricaoCurta: string;
  taxaPercentual: number;
  taxaFixa: number;
}

export interface SimulatorInputs {
  perfil: PerfilTributario;
  faturamentoCnpjAnual: number;
  rendimentosCpfAnual: number;
  canalId: CanalVendaId;
  taxaPercentualCanal: number;
  taxaFixaCanal: number;
  precoVenda: number;
  custoProduto: number;
  freteEmbalagem: number;
  custoAnuncios: number;
  aliquotaImposto: number;
  metaMargemLiquida: number;
  simularReforma: boolean;
}

export type NivelRiscoFiscal =
  | 'seguro'
  | 'atencao'
  | 'ultrapassagem_20'
  | 'risco_alto';

export interface TermometroFiscal {
  totalAnual: number;
  tetoMei: number;
  limiteRetroativo: number;
  percentualTeto: number;
  restanteOuExcesso: number;
  nivel: NivelRiscoFiscal;
  labelStatus: string;
  explicacaoCurta: string;
  recomendacaoTecnica: string;
}

export interface ItemComposicao {
  id: string;
  label: string;
  detalhe?: string;
  valor: number;
  percentual: number;
  cor: string;
  tipo: 'custo' | 'taxa' | 'imposto' | 'lucro';
}

export interface SimulacaoReforma {
  aliquotaCbsTeste: number;
  aliquotaIbsTeste: number;
  aliquotaTotalTeste: number;
  valorCbsTeste: number;
  valorIbsTeste: number;
  valorTotalTeste: number;
  lucroComTesteSemCompensacao: number;
  margemComTesteSemCompensacao: number;
  aliquotaPlenaReferencia: number;
  debitoBrutoPleno: number;
  creditosEstimados: number;
  impostoLiquidoPleno: number;
  deltaImpostoPlenoVsAtual: number;
  lucroProjetadoPleno: number;
  margemProjetadaPlena: number;
  precoIdealPleno: number | null;
  alertaEnquadramento: string;
}

export interface CalculationResult {
  termometro: TermometroFiscal;
  comissaoCanal: number;
  taxaFixaCanal: number;
  totalTaxasCanal: number;
  valorImposto: number;
  totalTaxasEImpostos: number;
  percentualTaxasEImpostos: number;
  custoTotal: number;
  lucroLiquido: number;
  margemLiquida: number;
  atingiuMeta: boolean;
  diferencaParaMetaPct: number;
  pontoEquilibrio: number | null;
  precoIdeal: number | null;
  diferencaPrecoIdeal: number | null;
  markupAtual: number | null;
  composicao: ItemComposicao[];
  reforma: SimulacaoReforma;
}

export interface ProximoPassoIA {
  passo: number;
  titulo: string;
  descricao: string;
  prioridade: 'Alta' | 'Média' | 'Imediata';
}

export interface DiagnosticoIA {
  veredito: {
    classificacao: string;
    titulo: string;
    resumo: string;
    acaoRecomendada: string;
  };
  precificacao: {
    titulo: string;
    analise: string;
    estrategiaRecomendada: string;
    pontoAtencao: string;
  };
  proximosPassos: ProximoPassoIA[];
  geradoEm: string;
}
