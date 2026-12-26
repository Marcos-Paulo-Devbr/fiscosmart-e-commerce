import { useMemo } from 'react';
import { Layers } from 'lucide-react';
import type { CanalVendaId, SimulatorInputs } from '../types.ts';
import {
  CANAIS_PRESET,
  calcularSimulacao,
  formatBRL,
  formatPercent,
} from '../utils/calculations.ts';

interface ChannelComparisonProps {
  inputs: SimulatorInputs;
  onSelectCanal: (canalId: CanalVendaId) => void;
}

export function ChannelComparison({
  inputs,
  onSelectCanal,
}: ChannelComparisonProps) {
  const comparativo = useMemo(() => {
    const linhas = CANAIS_PRESET.map((canal) => {
      const simulacao = calcularSimulacao({
        ...inputs,
        canalId: canal.id,
        taxaPercentualCanal: canal.taxaPercentual,
        taxaFixaCanal: canal.taxaFixa,
      });

      return {
        canal,
        totalTaxasCanal: simulacao.totalTaxasCanal,
        lucroLiquido: simulacao.lucroLiquido,
        margemLiquida: simulacao.margemLiquida,
        atingiuMeta: simulacao.atingiuMeta,
        isAtivo: inputs.canalId === canal.id,
      };
    });

    const melhorLucro = Math.max(...linhas.map((item) => item.lucroLiquido));
    return linhas.map((item) => ({
      ...item,
      isMelhor: melhorLucro > 0 && Math.abs(item.lucroLiquido - melhorLucro) < 0.005,
    }));
  }, [inputs]);

  return (
    <section
      id="comparativo"
      aria-label="Comparativo entre canais de venda"
      className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 sm:p-6 flex flex-col gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <Layers className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-gray-100 tracking-tight">
              Comparativo entre Canais
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Mesmo preço de venda, custos e imposto aplicados às tarifas de referência de cada canal.
            </p>
          </div>
        </div>
        <span className="text-[11px] text-gray-500 whitespace-nowrap shrink-0 self-start sm:self-center">
          Clique para alternar
        </span>
      </div>

      <div className="overflow-x-auto -mx-5 sm:-mx-6 px-5 sm:px-6">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1F2937] text-[11px] font-medium text-gray-400">
              <th className="py-2 pr-3">Canal</th>
              <th className="py-2 px-3 text-right">Taxas do Canal</th>
              <th className="py-2 px-3 text-right">Lucro Líquido</th>
              <th className="py-2 px-3 text-right">Margem</th>
              <th className="py-2 pl-3 text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1F2937]/70 text-xs sm:text-sm">
            {comparativo.map((row) => {
              const tone =
                row.lucroLiquido < 0
                  ? 'text-red-400'
                  : row.atingiuMeta
                    ? 'text-emerald-400'
                    : 'text-amber-400';

              return (
                <tr
                  key={row.canal.id}
                  onClick={() => onSelectCanal(row.canal.id)}
                  className={`transition-colors cursor-pointer ${
                    row.isAtivo
                      ? 'bg-emerald-500/[0.06] hover:bg-emerald-500/[0.09]'
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <td className="py-3 pr-3">
                    <div className="flex flex-col gap-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-gray-100 whitespace-nowrap">
                          {row.canal.nome}
                        </span>
                        {row.isAtivo && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
                            Atual
                          </span>
                        )}
                        {row.isMelhor && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30 whitespace-nowrap">
                            Maior lucro
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-gray-500">
                        {row.canal.descricaoCurta}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-gray-300 whitespace-nowrap">
                    {formatBRL(row.totalTaxasCanal)}
                  </td>
                  <td className={`py-3 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${tone}`}>
                    {row.lucroLiquido < 0
                      ? `-${formatBRL(Math.abs(row.lucroLiquido))}`
                      : formatBRL(row.lucroLiquido)}
                  </td>
                  <td className={`py-3 px-3 text-right font-mono tabular-nums font-medium whitespace-nowrap ${tone}`}>
                    {formatPercent(row.margemLiquida, 1)}
                  </td>
                  <td className="py-3 pl-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCanal(row.canal.id);
                      }}
                      disabled={row.isAtivo}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer disabled:cursor-default ${
                        row.isAtivo
                          ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20'
                          : 'text-gray-300 hover:text-white border border-[#374151] hover:border-gray-500'
                      }`}
                    >
                      {row.isAtivo ? 'Ativo' : 'Usar'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
