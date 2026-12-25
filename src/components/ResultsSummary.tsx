import { ArrowRight, TrendingDown, TrendingUp } from 'lucide-react';
import type { CalculationResult } from '../types.ts';
import { formatBRL, formatPercent } from '../utils/calculations.ts';

interface ResultsSummaryProps {
  results: CalculationResult;
  metaMargemLiquida: number;
  precoVendaAtual: number;
  onAplicarPrecoIdeal: (preco: number) => void;
}

export function ResultsSummary({
  results,
  metaMargemLiquida,
  precoVendaAtual,
  onAplicarPrecoIdeal,
}: ResultsSummaryProps) {
  const {
    lucroLiquido,
    margemLiquida,
    atingiuMeta,
    precoIdeal,
    diferencaPrecoIdeal,
    totalTaxasEImpostos,
    percentualTaxasEImpostos,
    totalTaxasCanal,
    valorImposto,
  } = results;

  const lucroTone =
    lucroLiquido < 0
      ? 'text-red-400'
      : atingiuMeta
        ? 'text-emerald-400'
        : 'text-amber-400';

  const lucroStatusText =
    lucroLiquido < 0
      ? 'Prejuízo na operação'
      : atingiuMeta
        ? `Acima da meta de ${formatPercent(metaMargemLiquida, 1)}`
        : `${formatPercent(Math.abs(results.diferencaParaMetaPct), 1)} abaixo da meta`;

  const deveSugerirAplicar =
    precoIdeal !== null &&
    Math.abs(precoIdeal - precoVendaAtual) >= 0.05;

  return (
    <section
      id="resultados"
      aria-label="Resultados da venda"
      className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch"
    >
      {/* Card 1: Lucro Líquido */}
      <div className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-gray-400">
            Lucro Líquido por Venda
          </span>
          <span className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${lucroTone}`}>
            {formatBRL(lucroLiquido)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1F2937]">
          <span className={`inline-flex items-center gap-1 text-xs font-mono font-semibold tabular-nums ${lucroTone}`}>
            {lucroLiquido >= 0 ? (
              <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            {formatPercent(margemLiquida, 1)}
          </span>
          <span className="text-[11px] text-gray-400 text-right truncate">
            {lucroStatusText}
          </span>
        </div>
      </div>

      {/* Card 2: Preço Ideal Sugerido */}
      <div className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-gray-400">
            Preço Ideal Sugerido
          </span>
          {precoIdeal !== null ? (
            <span className="text-2xl font-bold font-mono tabular-nums tracking-tight text-gray-100">
              {formatBRL(precoIdeal)}
            </span>
          ) : (
            <span className="text-lg font-semibold text-red-400 leading-8">
              Inviável (taxas + meta ≥ 100%)
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1F2937]">
          {precoIdeal !== null && diferencaPrecoIdeal !== null ? (
            <>
              <span className="text-[11px] font-mono tabular-nums text-gray-400 truncate">
                {diferencaPrecoIdeal > 0.01
                  ? `+${formatBRL(diferencaPrecoIdeal)} vs. atual`
                  : diferencaPrecoIdeal < -0.01
                    ? `${formatBRL(diferencaPrecoIdeal)} vs. atual`
                    : 'No alvo exato'}
              </span>
              {deveSugerirAplicar && (
                <button
                  type="button"
                  onClick={() => onAplicarPrecoIdeal(Number(precoIdeal.toFixed(2)))}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Aplicar
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
            </>
          ) : (
            <span className="text-[11px] text-gray-400">
              Reduza comissão, imposto ou meta
            </span>
          )}
        </div>
      </div>

      {/* Card 3: Total de Taxas e Impostos */}
      <div className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-gray-400">
            Total de Taxas e Impostos
          </span>
          <span className="text-2xl font-bold font-mono tabular-nums tracking-tight text-amber-400">
            {formatBRL(totalTaxasEImpostos)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#1F2937]">
          <span className="text-xs font-mono font-semibold tabular-nums text-gray-200">
            {formatPercent(percentualTaxasEImpostos, 1)}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-gray-400 text-right truncate">
            Canal {formatBRL(totalTaxasCanal)} · Trib. {formatBRL(valorImposto)}
          </span>
        </div>
      </div>
    </section>
  );
}
