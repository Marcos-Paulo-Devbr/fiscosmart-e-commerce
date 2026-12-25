import { Scale } from 'lucide-react';
import type { CalculationResult } from '../types.ts';
import { formatBRL, formatPercent } from '../utils/calculations.ts';

interface TaxReformPanelProps {
  results: CalculationResult;
}

export function TaxReformPanel({ results }: TaxReformPanelProps) {
  const { reforma, lucroLiquido, margemLiquida, valorImposto } = results;
  const deltaPositivo = reforma.deltaImpostoPlenoVsAtual <= 0;

  return (
    <section
      aria-label="Simulação da Transição da Reforma Tributária (CBS/IBS)"
      className="bg-[#111827] border border-amber-500/30 rounded-xl p-5 sm:p-6 flex flex-col gap-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#1F2937]">
        <div className="flex items-start gap-2.5">
          <Scale className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-gray-100 tracking-tight">
              Simulação da Reforma Tributária (CBS / IBS)
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Cenário separado do cálculo atual para estimar o impacto da transição (referência LC 214/2025).
            </p>
          </div>
        </div>
        <span className="text-[11px] font-medium text-amber-400 whitespace-nowrap shrink-0 self-start sm:self-center">
          Projeção separada
        </span>
      </div>

      {/* Tabela comparativa limpa */}
      <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1F2937] text-[11px] font-medium text-gray-400">
              <th className="py-2 pr-4">Cenário</th>
              <th className="py-2 px-3 text-right">Tributo / Venda</th>
              <th className="py-2 px-3 text-right">Lucro Líquido</th>
              <th className="py-2 pl-3 text-right">Margem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2937]/70 text-xs sm:text-sm">
            <tr className="h-11">
              <td className="py-2.5 pr-4 text-gray-200 font-medium">
                Regime Atual Simulado
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-gray-200 whitespace-nowrap">
                {formatBRL(valorImposto)}
              </td>
              <td
                className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                  lucroLiquido >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {formatBRL(lucroLiquido)}
              </td>
              <td
                className={`py-2.5 pl-3 text-right font-mono tabular-nums whitespace-nowrap ${
                  margemLiquida >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {formatPercent(margemLiquida, 1)}
              </td>
            </tr>
            <tr className="h-11">
              <td className="py-2.5 pr-4">
                <div className="flex flex-col">
                  <span className="text-gray-200 font-medium">
                    Fase Teste 2026 (CBS 0,9% + IBS 0,1%)
                  </span>
                  <span className="text-[11px] text-gray-500">
                    Impacto adicional caso não haja compensação
                  </span>
                </div>
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-400 whitespace-nowrap">
                +{formatBRL(reforma.valorTotalTeste)}
              </td>
              <td
                className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                  reforma.lucroComTesteSemCompensacao >= 0
                    ? 'text-gray-200'
                    : 'text-red-400'
                }`}
              >
                {formatBRL(reforma.lucroComTesteSemCompensacao)}
              </td>
              <td
                className={`py-2.5 pl-3 text-right font-mono tabular-nums whitespace-nowrap ${
                  reforma.margemComTesteSemCompensacao >= 0
                    ? 'text-gray-300'
                    : 'text-red-400'
                }`}
              >
                {formatPercent(reforma.margemComTesteSemCompensacao, 1)}
              </td>
            </tr>
            <tr className="h-11">
              <td className="py-2.5 pr-4">
                <div className="flex flex-col">
                  <span className="text-gray-200 font-medium">
                    IVA Dual Pleno (ref. {formatPercent(reforma.aliquotaPlenaReferencia, 1)})
                  </span>
                  <span className="text-[11px] text-gray-500 font-mono tabular-nums">
                    Débito {formatBRL(reforma.debitoBrutoPleno)} − Crédito {formatBRL(reforma.creditosEstimados)}
                  </span>
                </div>
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-gray-100 whitespace-nowrap">
                {formatBRL(reforma.impostoLiquidoPleno)}
              </td>
              <td
                className={`py-2.5 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                  reforma.lucroProjetadoPleno >= 0 ? 'text-gray-200' : 'text-red-400'
                }`}
              >
                {formatBRL(reforma.lucroProjetadoPleno)}
              </td>
              <td
                className={`py-2.5 pl-3 text-right font-mono tabular-nums whitespace-nowrap ${
                  reforma.margemProjetadaPlena >= 0 ? 'text-gray-300' : 'text-red-400'
                }`}
              >
                {formatPercent(reforma.margemProjetadaPlena, 1)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Resumo de impacto e nota por perfil */}
      <div className="pt-3 border-t border-[#1F2937] flex flex-col gap-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-gray-400">
            Variação tributária no IVA pleno vs. atual:{' '}
            <strong
              className={`font-mono tabular-nums font-semibold ${
                deltaPositivo ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {reforma.deltaImpostoPlenoVsAtual >= 0 ? '+' : ''}
              {formatBRL(reforma.deltaImpostoPlenoVsAtual)} / venda
            </strong>
          </span>
          {reforma.precoIdealPleno !== null && (
            <span className="text-gray-400">
              Preço ideal projetado no IVA pleno:{' '}
              <strong className="font-mono tabular-nums text-gray-100 font-semibold">
                {formatBRL(reforma.precoIdealPleno)}
              </strong>
            </span>
          )}
        </div>
        <p className="text-gray-400 leading-relaxed">
          {reforma.alertaEnquadramento} Simulação educativa: o aproveitamento real
          de créditos depende de notas fiscais de fornecedores contribuintes no regime regular.
        </p>
      </div>
    </section>
  );
}
