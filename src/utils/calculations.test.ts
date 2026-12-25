import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALIQUOTAS_SUGERIDAS,
  CANAIS_PRESET,
  DEFAULT_INPUTS,
  LIMITE_ATENCAO_MEI,
  LIMITE_EXCESSO_20_MEI,
  TETO_MEI_ANUAL,
  calcularSimulacao,
  calcularTermometroFiscal,
  formatBRL,
  formatPercent,
  parsePtBrNumber,
} from './calculations.ts';
import type { CanalVendaId, SimulatorInputs } from '../types.ts';

function assertClose(actual: number, expected: number, tolerance = 1e-6, message?: string) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    message ?? `Esperado ~${expected}, recebido ${actual} (diff=${Math.abs(actual - expected)})`
  );
}

function getCanal(id: CanalVendaId) {
  const canal = CANAIS_PRESET.find((c) => c.id === id);
  assert.ok(canal, `Canal preset "${id}" não encontrado`);
  return canal;
}

describe('Constantes do Termômetro MEI e Presets', () => {
  it('define corretamente o teto MEI e os limites de 80% e 120%', () => {
    assert.equal(TETO_MEI_ANUAL, 81000);
    assert.equal(LIMITE_ATENCAO_MEI, 64800);
    assert.equal(LIMITE_EXCESSO_20_MEI, 97200);
  });

  it('mantém os presets esperados para Mercado Livre, Shopee e Loja Própria', () => {
    assert.deepEqual(
      { pct: getCanal('ml_classico').taxaPercentual, fixa: getCanal('ml_classico').taxaFixa },
      { pct: 12, fixa: 6 }
    );
    assert.deepEqual(
      { pct: getCanal('ml_premium').taxaPercentual, fixa: getCanal('ml_premium').taxaFixa },
      { pct: 17, fixa: 6 }
    );
    assert.deepEqual(
      { pct: getCanal('shopee').taxaPercentual, fixa: getCanal('shopee').taxaFixa },
      { pct: 20, fixa: 4 }
    );
    assert.deepEqual(
      { pct: getCanal('loja_propria').taxaPercentual, fixa: getCanal('loja_propria').taxaFixa },
      { pct: 4.99, fixa: 0 }
    );
  });

  it('define alíquotas sugeridas por perfil tributário e alíquota padrão compatível com MEI', () => {
    assert.equal(ALIQUOTAS_SUGERIDAS.cpf, 15);
    assert.equal(ALIQUOTAS_SUGERIDAS.mei, 0);
    assert.equal(ALIQUOTAS_SUGERIDAS.simples_me, 4);
    assert.equal(DEFAULT_INPUTS.perfil, 'mei');
    assert.equal(DEFAULT_INPUTS.aliquotaImposto, 0);
  });
});

describe('calcularTermometroFiscal — soma CPF + CNPJ e faixas de desenquadramento', () => {
  it('classifica como seguro quando soma é zero', () => {
    const res = calcularTermometroFiscal(0, 0);
    assert.equal(res.totalAnual, 0);
    assert.equal(res.percentualTeto, 0);
    assert.equal(res.restanteOuExcesso, 81000);
    assert.equal(res.nivel, 'seguro');
    assert.equal(res.labelStatus, 'Seguro (<80%)');
  });

  it('soma corretamente receitas de CNPJ e CPF abaixo de 80% (seguro)', () => {
    const res = calcularTermometroFiscal(40000, 24799.99);
    assertClose(res.totalAnual, 64799.99);
    assert.ok(res.percentualTeto < 80);
    assertClose(res.restanteOuExcesso, 16200.01);
    assert.equal(res.nivel, 'seguro');
    assert.match(res.explicacaoCurta, /Folga de/);
  });

  it('classifica como atenção no limite exato de 80% (R$ 64.800,00)', () => {
    const res = calcularTermometroFiscal(40000, 24800);
    assert.equal(res.totalAnual, 64800);
    assertClose(res.percentualTeto, 80);
    assert.equal(res.restanteOuExcesso, 16200);
    assert.equal(res.nivel, 'atencao');
    assert.equal(res.labelStatus, 'Atenção (80%–100%)');
  });

  it('soma corretamente no cenário padrão (R$ 48.500 CNPJ + R$ 22.400 CPF = R$ 70.900)', () => {
    const res = calcularTermometroFiscal(
      DEFAULT_INPUTS.faturamentoCnpjAnual,
      DEFAULT_INPUTS.rendimentosCpfAnual
    );
    assert.equal(res.totalAnual, 70900);
    assertClose(res.percentualTeto, (70900 / 81000) * 100);
    assert.equal(res.restanteOuExcesso, 10100);
    assert.equal(res.nivel, 'atencao');
  });

  it('classifica como atenção no teto exato de 100% (R$ 81.000,00)', () => {
    const res = calcularTermometroFiscal(50000, 31000);
    assert.equal(res.totalAnual, 81000);
    assert.equal(res.percentualTeto, 100);
    assert.equal(res.restanteOuExcesso, 0);
    assert.equal(res.nivel, 'atencao');
  });

  it('classifica como ultrapassagem até 20% logo acima de R$ 81.000,00', () => {
    const res = calcularTermometroFiscal(81000, 0.01);
    assertClose(res.totalAnual, 81000.01);
    assert.ok(res.percentualTeto > 100 && res.percentualTeto <= 120);
    assertClose(res.restanteOuExcesso, -0.01);
    assert.equal(res.nivel, 'ultrapassagem_20');
    assert.equal(res.labelStatus, 'Ultrapassagem até 20%');
    assert.match(res.explicacaoCurta, /Excesso de/);
  });

  it('classifica como ultrapassagem até 20% no limite exato de 120% (R$ 97.200,00)', () => {
    const res = calcularTermometroFiscal(60000, 37200);
    assert.equal(res.totalAnual, 97200);
    assertClose(res.percentualTeto, 120);
    assert.equal(res.restanteOuExcesso, -16200);
    assert.equal(res.nivel, 'ultrapassagem_20');
  });

  it('classifica como risco alto (desenquadramento retroativo) acima de 120%', () => {
    const res = calcularTermometroFiscal(60000, 37200.01);
    assertClose(res.totalAnual, 97200.01);
    assert.ok(res.percentualTeto > 120);
    assertClose(res.restanteOuExcesso, -16200.01);
    assert.equal(res.nivel, 'risco_alto');
    assert.equal(res.labelStatus, 'Risco Alto (>20% retroativo)');
    assert.match(res.recomendacaoTecnica, /retroativa/i);
  });

  it('detecta risco alto mesmo quando CNPJ isolado parece seguro mas CPF somado estoura 120%', () => {
    const res = calcularTermometroFiscal(55000, 60000);
    assert.equal(res.totalAnual, 115000);
    assert.equal(res.nivel, 'risco_alto');
  });

  it('sanitiza valores negativos, NaN e Infinity para zero', () => {
    const res = calcularTermometroFiscal(-15000, Number.NaN);
    assert.equal(res.totalAnual, 0);
    assert.equal(res.nivel, 'seguro');

    const resInf = calcularTermometroFiscal(Number.POSITIVE_INFINITY, 10000);
    assert.equal(resInf.totalAnual, 10000);
    assert.equal(resInf.nivel, 'seguro');
  });
});

describe('calcularSimulacao — taxas de marketplaces e composição de preço', () => {
  it('calcula exatamente o cenário padrão (MEI / Mercado Livre Clássico)', () => {
    const res = calcularSimulacao(DEFAULT_INPUTS);

    // Preço 149,90 | CMV 58 | Frete 18,50 | Ads 14 | Comissão 12% = 17,988 | Fixa 6 | Imposto 0% = 0
    assertClose(res.comissaoCanal, 17.988);
    assertClose(res.taxaFixaCanal, 6);
    assertClose(res.totalTaxasCanal, 23.988);
    assertClose(res.valorImposto, 0);
    assertClose(res.totalTaxasEImpostos, 23.988);
    assertClose(res.percentualTaxasEImpostos, (23.988 / 149.9) * 100);
    assertClose(res.custoTotal, 114.488);
    assertClose(res.lucroLiquido, 35.412);
    assertClose(res.margemLiquida, (35.412 / 149.9) * 100);
    assert.equal(res.atingiuMeta, true); // ~23,62% >= 20%
    assertClose(res.pontoEquilibrio!, 96.5 / 0.88);
    assertClose(res.precoIdeal!, 96.5 / 0.68);
    assertClose(res.diferencaPrecoIdeal!, 96.5 / 0.68 - 149.9);
    assertClose(res.markupAtual!, 149.9 / 58);

    // Invariante: soma dos itens da composição === preço de venda
    const somaValores = res.composicao.reduce((acc, item) => acc + item.valor, 0);
    const somaPercentuais = res.composicao.reduce((acc, item) => acc + item.percentual, 0);
    assertClose(somaValores, DEFAULT_INPUTS.precoVenda);
    assertClose(somaPercentuais, 100);
  });

  it('calcula cenário com alíquota Simples Nacional (4%) abaixo da meta de margem', () => {
    const res = calcularSimulacao({
      ...DEFAULT_INPUTS,
      perfil: 'simples_me',
      aliquotaImposto: 4,
    });

    assertClose(res.valorImposto, 5.996);
    assertClose(res.totalTaxasEImpostos, 29.984);
    assertClose(res.custoTotal, 120.484);
    assertClose(res.lucroLiquido, 29.416);
    assert.equal(res.atingiuMeta, false); // ~19,62% < 20%
    assertClose(res.precoIdeal!, 96.5 / 0.64); // 150,78125
  });

  it('calcula corretamente taxas de Mercado Livre Premium (17% + R$ 6,00)', () => {
    const canal = getCanal('ml_premium');
    const res = calcularSimulacao({
      ...DEFAULT_INPUTS,
      canalId: canal.id,
      taxaPercentualCanal: canal.taxaPercentual,
      taxaFixaCanal: canal.taxaFixa,
    });

    assertClose(res.comissaoCanal, 149.9 * 0.17);
    assertClose(res.taxaFixaCanal, 6);
    assertClose(res.totalTaxasCanal, 149.9 * 0.17 + 6);
    assertClose(res.precoIdeal!, 96.5 / (1 - (17 + 0 + 20) / 100));
  });

  it('calcula corretamente taxas da Shopee (20% + R$ 4,00)', () => {
    const canal = getCanal('shopee');
    const res = calcularSimulacao({
      ...DEFAULT_INPUTS,
      canalId: canal.id,
      taxaPercentualCanal: canal.taxaPercentual,
      taxaFixaCanal: canal.taxaFixa,
    });

    assertClose(res.comissaoCanal, 149.9 * 0.2);
    assertClose(res.taxaFixaCanal, 4);
    assertClose(res.totalTaxasCanal, 33.98);
    assertClose(res.pontoEquilibrio!, 94.5 / (1 - (20 + 0) / 100));
  });

  it('calcula corretamente taxas de Loja Própria (4,99% + R$ 0,00)', () => {
    const canal = getCanal('loja_propria');
    const res = calcularSimulacao({
      ...DEFAULT_INPUTS,
      canalId: canal.id,
      taxaPercentualCanal: canal.taxaPercentual,
      taxaFixaCanal: canal.taxaFixa,
    });

    assertClose(res.comissaoCanal, 149.9 * 0.0499);
    assert.equal(res.taxaFixaCanal, 0);
    assert.equal(res.atingiuMeta, true);
    assert.ok(res.lucroLiquido > 40);
  });

  it('ordena lucro líquido corretamente entre canais no mesmo preço de venda', () => {
    const lucroPorCanal = (id: CanalVendaId) => {
      const c = getCanal(id);
      return calcularSimulacao({
        ...DEFAULT_INPUTS,
        canalId: c.id,
        taxaPercentualCanal: c.taxaPercentual,
        taxaFixaCanal: c.taxaFixa,
      }).lucroLiquido;
    };

    assert.ok(lucroPorCanal('loja_propria') > lucroPorCanal('ml_classico'));
    assert.ok(lucroPorCanal('ml_classico') > lucroPorCanal('ml_premium'));
    assert.ok(lucroPorCanal('ml_premium') > lucroPorCanal('shopee'));
  });

  it('mantém consistência algébrica no ponto de equilíbrio e no preço ideal', () => {
    const base = calcularSimulacao(DEFAULT_INPUTS);
    assert.notEqual(base.pontoEquilibrio, null);
    assert.notEqual(base.precoIdeal, null);

    const noEquilibrio = calcularSimulacao({
      ...DEFAULT_INPUTS,
      precoVenda: base.pontoEquilibrio!,
    });
    assertClose(noEquilibrio.lucroLiquido, 0);
    assertClose(noEquilibrio.margemLiquida, 0);

    const noPrecoIdeal = calcularSimulacao({
      ...DEFAULT_INPUTS,
      precoVenda: base.precoIdeal!,
    });
    assertClose(noPrecoIdeal.margemLiquida, DEFAULT_INPUTS.metaMargemLiquida);
    assert.equal(noPrecoIdeal.atingiuMeta, true);
  });

  it('evita falso negativo de atingiuMeta por imprecisão de ponto flutuante (IEEE-754)', () => {
    const mlPremium = getCanal('ml_premium');
    const cenario: SimulatorInputs = {
      ...DEFAULT_INPUTS,
      canalId: mlPremium.id,
      taxaPercentualCanal: mlPremium.taxaPercentual,
      taxaFixaCanal: mlPremium.taxaFixa,
      custoProduto: 45.3,
      freteEmbalagem: 12.1,
      custoAnuncios: 8.7,
      aliquotaImposto: 4,
      metaMargemLiquida: 20,
    };
    const base = calcularSimulacao(cenario);
    assert.notEqual(base.precoIdeal, null);

    const noPrecoIdeal = calcularSimulacao({
      ...cenario,
      precoVenda: base.precoIdeal!,
    });
    assertClose(noPrecoIdeal.margemLiquida, 20, 1e-9);
    assert.equal(noPrecoIdeal.atingiuMeta, true);
  });

  it('identifica cenário de prejuízo com rótulo e percentual negativos', () => {
    const res = calcularSimulacao({
      ...DEFAULT_INPUTS,
      precoVenda: 90,
    });
    assert.ok(res.lucroLiquido < 0);
    assert.ok(res.margemLiquida < 0);
    assert.equal(res.atingiuMeta, false);

    const itemLucro = res.composicao.find((i) => i.id === 'lucro_liquido');
    assert.ok(itemLucro);
    assert.equal(itemLucro.label, 'Prejuízo por Venda');
    assert.equal(itemLucro.cor, '#DC2626');
  });

  it('trata preço de venda zero e custo de produto zero sem gerar NaN/Infinity', () => {
    const res = calcularSimulacao({
      ...DEFAULT_INPUTS,
      precoVenda: 0,
      custoProduto: 0,
    });
    assert.equal(res.margemLiquida, 0);
    assert.equal(res.percentualTaxasEImpostos, 0);
    assert.equal(res.atingiuMeta, false);
    assert.equal(res.markupAtual, null);
    assert.ok(Number.isFinite(res.lucroLiquido));
  });

  it('retorna null para preço ideal/equilíbrio quando percentuais inviabilizam a conta', () => {
    const inviavelIdeal = calcularSimulacao({
      ...DEFAULT_INPUTS,
      taxaPercentualCanal: 60,
      aliquotaImposto: 20,
      metaMargemLiquida: 20,
    });
    assert.notEqual(inviavelIdeal.pontoEquilibrio, null);
    assert.equal(inviavelIdeal.precoIdeal, null);
    assert.equal(inviavelIdeal.diferencaPrecoIdeal, null);

    const inviavelEquilibrio = calcularSimulacao({
      ...DEFAULT_INPUTS,
      taxaPercentualCanal: 80,
      aliquotaImposto: 25,
    });
    assert.equal(inviavelEquilibrio.pontoEquilibrio, null);
    assert.equal(inviavelEquilibrio.precoIdeal, null);
  });

  it('limita taxas e alíquotas percentuais acima de 99% (clamping)', () => {
    const res = calcularSimulacao({
      ...DEFAULT_INPUTS,
      taxaPercentualCanal: 150,
      aliquotaImposto: 120,
      precoVenda: 100,
    });
    assertClose(res.comissaoCanal, 99);
    assertClose(res.valorImposto, 99);
    assert.equal(res.pontoEquilibrio, null);
  });
});

describe('calcularSimulacao — Reforma Tributária (CBS/IBS)', () => {
  it('calcula fase teste 2026 (CBS 0,9% + IBS 0,1% = 1,0%) sem compensação', () => {
    const res = calcularSimulacao({ ...DEFAULT_INPUTS, simularReforma: true });
    const { reforma } = res;

    assert.equal(reforma.aliquotaCbsTeste, 0.9);
    assert.equal(reforma.aliquotaIbsTeste, 0.1);
    assertClose(reforma.aliquotaTotalTeste, 1.0);
    assertClose(reforma.valorCbsTeste, 149.9 * 0.009);
    assertClose(reforma.valorIbsTeste, 149.9 * 0.001);
    assertClose(reforma.valorTotalTeste, 1.499);
    assertClose(reforma.lucroComTesteSemCompensacao, res.lucroLiquido - 1.499);
    assertClose(
      reforma.margemComTesteSemCompensacao,
      ((res.lucroLiquido - 1.499) / 149.9) * 100
    );
  });

  it('calcula projeção de IVA Dual pleno (26,5%) com créditos e delta vs. regime atual', () => {
    const res = calcularSimulacao({ ...DEFAULT_INPUTS, simularReforma: true });
    const { reforma } = res;

    const baseCreditos = 58 + 18.5 + 14 + res.totalTaxasCanal;
    const debitoBruto = 149.9 * 0.265;
    const creditos = baseCreditos * 0.265;
    const impostoLiquido = debitoBruto - creditos;

    assert.equal(reforma.aliquotaPlenaReferencia, 26.5);
    assertClose(reforma.debitoBrutoPleno, debitoBruto);
    assertClose(reforma.creditosEstimados, creditos);
    assertClose(reforma.impostoLiquidoPleno, impostoLiquido);
    assertClose(reforma.deltaImpostoPlenoVsAtual, impostoLiquido - res.valorImposto);
    assertClose(
      reforma.lucroProjetadoPleno,
      res.lucroLiquido - (impostoLiquido - res.valorImposto)
    );
  });

  it('mantém consistência algébrica no precoIdealPleno da Reforma Tributária', () => {
    const base = calcularSimulacao({ ...DEFAULT_INPUTS, simularReforma: true });
    assert.notEqual(base.reforma.precoIdealPleno, null);

    const noIdealPleno = calcularSimulacao({
      ...DEFAULT_INPUTS,
      simularReforma: true,
      precoVenda: base.reforma.precoIdealPleno!,
    });
    assertClose(noIdealPleno.reforma.margemProjetadaPlena, DEFAULT_INPUTS.metaMargemLiquida);
  });

  it('zera imposto líquido pleno quando créditos superam o débito bruto (venda abaixo do custo)', () => {
    const res = calcularSimulacao({
      ...DEFAULT_INPUTS,
      simularReforma: true,
      precoVenda: 40,
    });
    assert.ok(res.reforma.creditosEstimados > res.reforma.debitoBrutoPleno);
    assert.equal(res.reforma.impostoLiquidoPleno, 0);
  });

  it('retorna precoIdealPleno null quando custos fixos são zero ou denominador é inviável', () => {
    const semCustos: SimulatorInputs = {
      ...DEFAULT_INPUTS,
      simularReforma: true,
      custoProduto: 0,
      freteEmbalagem: 0,
      custoAnuncios: 0,
      taxaFixaCanal: 0,
    };
    assert.equal(calcularSimulacao(semCustos).reforma.precoIdealPleno, null);

    const inviavel: SimulatorInputs = {
      ...DEFAULT_INPUTS,
      simularReforma: true,
      taxaPercentualCanal: 50,
      metaMargemLiquida: 40,
    };
    assert.equal(calcularSimulacao(inviavel).reforma.precoIdealPleno, null);
  });

  it('exibe alertas de enquadramento específicos para CPF, MEI e Simples Nacional', () => {
    const cpf = calcularSimulacao({ ...DEFAULT_INPUTS, perfil: 'cpf' }).reforma.alertaEnquadramento;
    const mei = calcularSimulacao({ ...DEFAULT_INPUTS, perfil: 'mei' }).reforma.alertaEnquadramento;
    const me = calcularSimulacao({ ...DEFAULT_INPUTS, perfil: 'simples_me' }).reforma.alertaEnquadramento;

    assert.match(cpf, /Pessoa física/i);
    assert.match(mei, /MEI/i);
    assert.match(me, /Simples Nacional/i);
  });
});

describe('Formatadores pt-BR e parsePtBrNumber', () => {
  it('formata valores monetários e percentuais corretamente e protege contra não finitos', () => {
    assert.match(formatBRL(81000), /81\.000,00/);
    assert.match(formatBRL(0), /0,00/);
    assert.equal(formatBRL(Number.NaN), 'R$ —');
    assert.equal(formatBRL(Number.POSITIVE_INFINITY), 'R$ —');

    assert.equal(formatPercent(26.5, 1), '26,5%');
    assert.equal(formatPercent(4.99, 2), '4,99%');
    assert.equal(formatPercent(Number.NaN), '—');
  });

  it('converte corretamente números em formato pt-BR (milhares e decimais)', () => {
    assert.equal(parsePtBrNumber('1.000'), 1000);
    assert.equal(parsePtBrNumber('48.500'), 48500);
    assert.equal(parsePtBrNumber('1.000.000'), 1000000);
    assert.equal(parsePtBrNumber('1.500,50'), 1500.5);
    assert.equal(parsePtBrNumber('1.000.000,99'), 1000000.99);
    assert.equal(parsePtBrNumber('149,90'), 149.9);
    assert.equal(parsePtBrNumber('149,9'), 149.9);
    assert.equal(parsePtBrNumber(',5'), 0.5);
    assert.equal(parsePtBrNumber('12,'), 12);
    assert.equal(parsePtBrNumber('1000'), 1000);
    assert.equal(parsePtBrNumber(''), 0);
    assert.equal(parsePtBrNumber(','), 0);
    assert.equal(parsePtBrNumber('.'), 0);
  });

  it('mantém suporte a decimal com ponto quando não for grupo de milhar', () => {
    assert.equal(parsePtBrNumber('4.99'), 4.99);
    assert.equal(parsePtBrNumber('12.5'), 12.5);
    assert.equal(parsePtBrNumber('149.90'), 149.9);
    assert.equal(parsePtBrNumber('1000.500'), 1000.5);
  });

  it('rejeita entradas numéricas inválidas retornando null', () => {
    assert.equal(parsePtBrNumber('abc'), null);
    assert.equal(parsePtBrNumber('-100'), null);
    assert.equal(parsePtBrNumber('1,2,3'), null);
    assert.equal(parsePtBrNumber('12..34'), null);
    assert.equal(parsePtBrNumber('1.2.3'), null);
  });
});
