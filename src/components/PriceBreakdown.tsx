import type { CalculationResult } from '../types.ts';
import { formatBRL, formatPercent } from '../utils/calculations.ts';

interface PriceBreakdownProps {
  precoVenda: number;
  results: CalculationResult;
}

export function PriceBreakdown({ precoVenda, results }: PriceBreakdownProps) {
  const { composicao, pontoEquilibrio, markupAtual, lucroLiquido } = results;

  // Para a barra empilhada, usamos apenas valores positivos para proporcionalidade visual
  const totalPositivo = composicao.reduce(
    (acc, item) => acc + Math.max(0, item.valor),
    0
  );

  return (
    <section
      id="detalhamento"
      aria-label="Detalhamento da composição do preço"
      className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 sm:p-6 flex flex-col gap-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-gray-100 tracking-tight">
            Composição do Preço de Venda
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Distribuição de custos, tarifas do canal, imposto e resultado líquido.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-400 font-mono tabular-nums whitespace-nowrap shrink-0">
          <span>
            Equilíbrio:{' '}
            <strong className="text-gray-200 font-semibold">
              {pontoEquilibrio !== null ? formatBRL(pontoEquilibrio) : 'Inviável'}
            </strong>
          </span>
          {markupAtual !== null && (
            <>
              <span aria-hidden="true" className="text-gray-600">
                ·
              </span>
              <span>
                Markup:{' '}
                <strong className="text-gray-200 font-semibold">
                  {markupAtual.toFixed(2).replace('.', ',')}x
                </strong>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Barra empilhada proporcional */}
      <div className="flex flex-col gap-2">
        <div
          className="flex h-3 w-full rounded-md overflow-hidden bg-[#0B0F19] border border-[#1F2937]"
          role="img"
          aria-label="Barra proporcional da composição do preço de venda"
        >
          {totalPositivo > 0 &&
            composicao
              .filter((item) => item.valor > 0)
              .map((item) => {
                const widthPct = (item.valor / totalPositivo) * 100;
                return (
                  <div
                    key={item.id}
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: item.cor,
                    }}
                    className="h-full transition-all duration-300"
                    title={`${item.label}: ${formatBRL(item.valor)} (${formatPercent(item.percentual, 1)})`}
                  />
                );
              })}
        </div>
        {lucroLiquido < 0 && (
          <p className="text-[11px] text-red-400">
            Os custos e taxas superam o preço de venda em {formatBRL(Math.abs(lucroLiquido))}.
          </p>
        )}
      </div>

      {/* Tabela limpa */}
      <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1F2937] text-[11px] font-medium text-gray-400">
              <th className="py-2.5 pr-4">Componente</th>
              <th className="py-2.5 px-3 text-right">Valor (R$)</th>
              <th className="py-2.5 pl-3 text-right">% da Venda</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2937]/70 text-sm">
            {composicao.map((item) => {
              const isLucro = item.tipo === 'lucro';
              const valueColor = isLucro
                ? item.valor >= 0
                  ? 'text-emerald-400 font-semibold'
                  : 'text-red-400 font-semibold'
                : 'text-gray-200';

              return (
                <tr
                  key={item.id}
                  className="hover:bg-white/[0.02] transition-colors h-10"
                >
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.cor }}
                        aria-hidden="true"
                      />
                      <span className="text-gray-200 text-xs sm:text-sm">
                        {item.label}
                      </span>
                      {item.detalhe && (
                        <span className="text-[11px] font-mono tabular-nums text-gray-500">
                          {item.detalhe}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className={`py-2.5 px-3 text-right font-mono tabular-nums text-xs sm:text-sm whitespace-nowrap ${valueColor}`}>
                    {item.valor < 0 ? `-${formatBRL(Math.abs(item.valor))}` : formatBRL(item.valor)}
                  </td>
                  <td className={`py-2.5 pl-3 text-right font-mono tabular-nums text-xs sm:text-sm whitespace-nowrap ${isLucro ? valueColor : 'text-gray-400'}`}>
                    {formatPercent(item.percentual, 1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-[#374151] h-11">
              <td className="py-2.5 pr-4 text-xs sm:text-sm font-semibold text-gray-100">
                Preço de Venda Praticado
              </td>
              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs sm:text-sm font-semibold text-gray-100 whitespace-nowrap">
                {formatBRL(precoVenda)}
              </td>
              <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-xs sm:text-sm font-semibold text-gray-300 whitespace-nowrap">
                {precoVenda > 0 ? '100,0%' : '—'}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
