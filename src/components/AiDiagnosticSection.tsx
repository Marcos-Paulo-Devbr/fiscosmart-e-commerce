import {
  AlertCircle,
  CheckSquare,
  Compass,
  Loader2,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type { DiagnosticoIA } from '../types.ts';

interface AiDiagnosticSectionProps {
  diagnostico: DiagnosticoIA | null;
  loading: boolean;
  error: string | null;
  onGenerate: () => void;
}

const PRIORIDADE_STYLE: Record<string, string> = {
  Imediata: 'text-red-400',
  Alta: 'text-amber-400',
  Média: 'text-emerald-400',
};

function getVereditoTone(classificacao: string): string {
  const lower = classificacao.toLowerCase();
  if (lower.includes('crítico') || lower.includes('critico') || lower.includes('alto')) {
    return 'text-red-400';
  }
  if (
    lower.includes('atenção') ||
    lower.includes('atencao') ||
    lower.includes('migração') ||
    lower.includes('migracao')
  ) {
    return 'text-amber-400';
  }
  return 'text-emerald-400';
}

export function AiDiagnosticSection({
  diagnostico,
  loading,
  error,
  onGenerate,
}: AiDiagnosticSectionProps) {
  return (
    <section
      id="diagnostico"
      aria-label="Diagnóstico Estratégico com IA"
      className="flex flex-col gap-5 pt-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#1F2937]">
        <div>
          <h2 className="text-lg font-semibold text-gray-100 tracking-tight">
            Diagnóstico Estratégico com IA
          </h2>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Envia os dados e resultados já calculados para análise de enquadramento CPF vs. CNPJ, precificação e plano de ação.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/50 disabled:cursor-not-allowed text-[#062118] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0F19]"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Gerando diagnóstico...
            </>
          ) : diagnostico ? (
            <>
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Gerar Diagnóstico Estratégico com IA
            </>
          ) : (
            <>
              <Compass className="w-4 h-4" aria-hidden="true" />
              Gerar Diagnóstico Estratégico com IA
            </>
          )}
        </button>
      </div>

      {/* Estado de erro */}
      {error && (
        <div
          role="alert"
          className="bg-[#111827] border border-red-500/40 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-red-300">
                Falha ao gerar diagnóstico
              </h3>
              <p className="text-xs text-gray-300 mt-1 leading-relaxed">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGenerate}
            className="text-xs font-medium text-gray-200 hover:text-white border border-[#374151] hover:border-gray-500 rounded-lg px-3.5 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Skeleton de carregamento */}
      {loading && (
        <div
          className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch"
          aria-busy="true"
          aria-label="Carregando diagnóstico"
        >
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 flex flex-col gap-4 animate-pulse"
            >
              <div className="h-4 w-2/5 rounded bg-[#1F2937]" />
              <div className="h-5 w-4/5 rounded bg-[#1F2937]" />
              <div className="space-y-2.5 pt-2">
                <div className="h-3.5 w-full rounded bg-[#1F2937]" />
                <div className="h-3.5 w-11/12 rounded bg-[#1F2937]" />
                <div className="h-3.5 w-3/4 rounded bg-[#1F2937]" />
              </div>
              <div className="pt-4 mt-auto border-t border-[#1F2937]">
                <div className="h-3.5 w-2/3 rounded bg-[#1F2937]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Estado inicial (sem diagnóstico gerado ainda) */}
      {!loading && !diagnostico && !error && (
        <div className="bg-[#111827] border border-[#1F2937] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <h3 className="text-sm font-semibold text-gray-200">
              Análise personalizada para o cenário atual
            </h3>
            <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
              Ao acionar o botão acima, você receberá três cartões estruturados:
              (a) Veredito Operacional CPF vs. CNPJ, (b) Estratégia de
              Precificação e (c) Checklist de 3 Próximos Passos práticos.
            </p>
          </div>
          <span className="text-xs text-gray-500 whitespace-nowrap shrink-0">
            Nenhum cálculo é alterado pela IA
          </span>
        </div>
      )}

      {/* Resultado estruturado em 3 cards */}
      {!loading && diagnostico && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            {/* (a) Veredito Operacional CPF vs. CNPJ */}
            <article className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-gray-400">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    (a) Veredito Operacional
                  </span>
                  <span
                    className={`font-semibold whitespace-nowrap ${getVereditoTone(
                      diagnostico.veredito.classificacao
                    )}`}
                  >
                    {diagnostico.veredito.classificacao}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-gray-100 leading-snug">
                  {diagnostico.veredito.titulo}
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  {diagnostico.veredito.resumo}
                </p>
              </div>
              <div className="pt-4 border-t border-[#1F2937]">
                <span className="block text-[11px] font-medium text-gray-500 mb-1">
                  Recomendação de enquadramento
                </span>
                <p className="text-xs text-emerald-400 font-medium leading-relaxed">
                  {diagnostico.veredito.acaoRecomendada}
                </p>
              </div>
            </article>

            {/* (b) Estratégia de Precificação */}
            <article className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-400">
                  <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>(b) Estratégia de Precificação</span>
                </div>
                <h3 className="text-base font-semibold text-gray-100 leading-snug">
                  {diagnostico.precificacao.titulo}
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  {diagnostico.precificacao.analise}
                </p>
                <p className="text-xs text-gray-300 leading-relaxed">
                  <strong className="text-gray-100 font-semibold">
                    Ação sugerida:{' '}
                  </strong>
                  {diagnostico.precificacao.estrategiaRecomendada}
                </p>
              </div>
              <div className="pt-4 border-t border-[#1F2937]">
                <span className="block text-[11px] font-medium text-gray-500 mb-1">
                  Ponto de atenção
                </span>
                <p className="text-xs text-amber-400 leading-relaxed">
                  {diagnostico.precificacao.pontoAtencao}
                </p>
              </div>
            </article>

            {/* (c) Checklist de 3 Próximos Passos */}
            <article className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-400">
                <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>(c) Checklist de 3 Próximos Passos</span>
              </div>
              <ol className="flex flex-col divide-y divide-[#1F2937]">
                {diagnostico.proximosPassos.map((item, idx) => (
                  <li
                    key={`${item.passo}-${idx}`}
                    className={`flex flex-col gap-1 ${idx === 0 ? 'pb-3.5' : idx === diagnostico.proximosPassos.length - 1 ? 'pt-3.5' : 'py-3.5'}`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-100">
                        <span className="font-mono text-emerald-400 mr-1.5">
                          0{item.passo || idx + 1}.
                        </span>
                        {item.titulo}
                      </span>
                      <span
                        className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
                          PRIORIDADE_STYLE[item.prioridade] ?? 'text-gray-400'
                        }`}
                      >
                        {item.prioridade}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      {item.descricao}
                    </p>
                  </li>
                ))}
              </ol>
            </article>
          </div>

          <p className="text-[11px] text-gray-500 text-right font-mono tabular-nums">
            Diagnóstico gerado em{' '}
            {new Intl.DateTimeFormat('pt-BR', {
              dateStyle: 'short',
              timeStyle: 'short',
            }).format(new Date(diagnostico.geradoEm))}
          </p>
        </div>
      )}
    </section>
  );
}
