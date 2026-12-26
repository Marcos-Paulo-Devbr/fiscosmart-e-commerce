import { AlertOctagon, AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { NivelRiscoFiscal, TermometroFiscal } from '../types.ts';
import { formatBRL, formatPercent } from '../utils/calculations.ts';

interface FiscalThermometerProps {
  termometro: TermometroFiscal;
  faturamentoCnpjAnual: number;
  rendimentosCpfAnual: number;
}

const STATUS_STYLE: Record<
  NivelRiscoFiscal,
  {
    textClass: string;
    barClass: string;
    surfaceClass: string;
    borderClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  seguro: {
    textClass: 'text-emerald-400',
    barClass: 'bg-emerald-500',
    surfaceClass: 'bg-emerald-500/10',
    borderClass: 'border-emerald-500/30',
    Icon: CheckCircle2,
  },
  atencao: {
    textClass: 'text-amber-400',
    barClass: 'bg-amber-500',
    surfaceClass: 'bg-amber-500/10',
    borderClass: 'border-amber-500/30',
    Icon: AlertTriangle,
  },
  ultrapassagem_20: {
    textClass: 'text-orange-400',
    barClass: 'bg-orange-500',
    surfaceClass: 'bg-orange-500/10',
    borderClass: 'border-orange-500/30',
    Icon: ShieldAlert,
  },
  risco_alto: {
    textClass: 'text-red-400',
    barClass: 'bg-red-500',
    surfaceClass: 'bg-red-500/10',
    borderClass: 'border-red-500/30',
    Icon: AlertOctagon,
  },
};

export function FiscalThermometer({
  termometro,
  faturamentoCnpjAnual,
  rendimentosCpfAnual,
}: FiscalThermometerProps) {
  const style = STATUS_STYLE[termometro.nivel];
  const StatusIcon = style.Icon;

  // Escala visual de 0% até 135% do teto de R$ 81.000
  const MAX_SCALE = 135;
  const barWidthPct = Math.min(100, (termometro.percentualTeto / MAX_SCALE) * 100);
  const cnpjWidthPct =
    termometro.totalAnual > 0
      ? (Math.max(0, faturamentoCnpjAnual) / termometro.totalAnual) * barWidthPct
      : 0;
  const cpfWidthPct = Math.max(0, barWidthPct - cnpjWidthPct);

  const marker80 = (80 / MAX_SCALE) * 100;
  const marker100 = (100 / MAX_SCALE) * 100;
  const marker120 = (120 / MAX_SCALE) * 100;

  return (
    <section
      id="termometro"
      aria-label="Termômetro Fiscal CPF vs. MEI"
      className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 sm:p-6 flex flex-col gap-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-100 tracking-tight">
            Termômetro Fiscal CPF vs. MEI
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Soma anual (CNPJ + CPF na mesma atividade) frente ao teto do MEI
            {' '}(limite legal vigente: R$ 81.000/ano — propostas de aumento em tramitação no Congresso ainda não são lei).
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center ${style.surfaceClass} ${style.borderClass} ${style.textClass}`}
        >
          <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{termometro.labelStatus}</span>
        </div>
      </div>

      {/* Valores principais em linha */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-gray-400">
            Soma anual (CNPJ + CPF)
          </span>
          <span className="text-xl font-bold font-mono tabular-nums text-gray-100">
            {formatBRL(termometro.totalAnual)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-gray-400">
            Percentual do teto MEI
          </span>
          <span className={`text-xl font-bold font-mono tabular-nums ${style.textClass}`}>
            {formatPercent(termometro.percentualTeto, 1)}
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium text-gray-400">
            Composição da receita
          </span>
          <span className="text-xs font-mono tabular-nums text-gray-300 mt-1.5">
            CNPJ {formatBRL(faturamentoCnpjAnual)} · CPF {formatBRL(rendimentosCpfAnual)}
          </span>
        </div>
      </div>

      {/* Barra de progresso com marcadores 80%, 100%, 120% */}
      <div className="flex flex-col gap-2">
        <div className="relative h-4 w-full rounded-md bg-[#0B0F19] border border-[#1F2937] overflow-hidden">
          {/* Segmento CNPJ */}
          <div
            style={{ width: `${cnpjWidthPct}%` }}
            className={`absolute inset-y-0 left-0 transition-all duration-300 ${style.barClass}`}
            title={`CNPJ: ${formatBRL(faturamentoCnpjAnual)}`}
          />
          {/* Segmento CPF (mesma matiz mais translúcida / hachurada) */}
          {cpfWidthPct > 0 && (
            <div
              style={{
                left: `${cnpjWidthPct}%`,
                width: `${cpfWidthPct}%`,
                backgroundImage:
                  'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(11,15,25,0.45) 4px, rgba(11,15,25,0.45) 8px)',
              }}
              className={`absolute inset-y-0 transition-all duration-300 ${style.barClass} opacity-75`}
              title={`CPF: ${formatBRL(rendimentosCpfAnual)}`}
            />
          )}

          {/* Linhas marcadoras */}
          <div
            style={{ left: `${marker80}%` }}
            className="absolute inset-y-0 w-px bg-amber-400/70"
            aria-hidden="true"
          />
          <div
            style={{ left: `${marker100}%` }}
            className="absolute inset-y-0 w-px bg-gray-100/80"
            aria-hidden="true"
          />
          <div
            style={{ left: `${marker120}%` }}
            className="absolute inset-y-0 w-px bg-red-400/80"
            aria-hidden="true"
          />
        </div>

        {/* Legenda dos marcadores */}
        <div className="relative h-7 text-[11px] font-mono tabular-nums text-gray-500">
          <span className="absolute left-0 top-0">0%</span>
          <span
            style={{ left: `${marker80}%` }}
            className="absolute top-0 -translate-x-1/2 text-amber-400/85 whitespace-nowrap"
          >
            80%
          </span>
          <span
            style={{ left: `${marker100}%` }}
            className="absolute top-0 -translate-x-1/2 text-gray-200 font-medium whitespace-nowrap"
          >
            R$ 81k
          </span>
          <span
            style={{ left: `${marker120}%` }}
            className="absolute top-0 -translate-x-1/2 text-red-400/90 whitespace-nowrap"
          >
            R$ 97,2k
          </span>
        </div>

        {/* Legenda CNPJ vs CPF */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] text-gray-400 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className={`inline-block w-2.5 h-2.5 rounded-xs ${style.barClass}`} />
            Faturamento CNPJ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-xs opacity-75 ${style.barClass}`}
              style={{
                backgroundImage:
                  'repeating-linear-gradient(45deg, transparent, transparent 2px, rgba(11,15,25,0.55) 2px, rgba(11,15,25,0.55) 4px)',
              }}
            />
            Rendimentos CPF (hachurado)
          </span>
        </div>
      </div>

      {/* Nota interpretativa com borda hairline superior */}
      <div className="pt-3 border-t border-[#1F2937] flex flex-col gap-1">
        <p className={`text-xs font-medium ${style.textClass}`}>
          {termometro.explicacaoCurta}
        </p>
        <p className="text-xs text-gray-400 leading-relaxed">
          {termometro.recomendacaoTecnica}
        </p>
      </div>
    </section>
  );
}
