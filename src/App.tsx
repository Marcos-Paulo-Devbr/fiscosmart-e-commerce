import { useCallback, useEffect, useMemo, useState } from 'react';
import { InputPanel } from './components/InputPanel.tsx';
import { FiscalThermometer } from './components/FiscalThermometer.tsx';
import { ResultsSummary } from './components/ResultsSummary.tsx';
import { PriceBreakdown } from './components/PriceBreakdown.tsx';
import { ChannelComparison } from './components/ChannelComparison.tsx';
import { TaxReformPanel } from './components/TaxReformPanel.tsx';
import { AiDiagnosticSection } from './components/AiDiagnosticSection.tsx';
import type {
  CanalVendaId,
  DiagnosticoIA,
  PerfilTributario,
  SimulatorInputs,
} from './types.ts';
import {
  CANAIS_PRESET,
  DEFAULT_INPUTS,
  calcularSimulacao,
} from './utils/calculations.ts';

const STORAGE_KEY = 'fiscosmart_ecommerce_inputs_v1';

const VALID_PERFIS = new Set<PerfilTributario>(['cpf', 'mei', 'simples_me']);
const VALID_CANAIS = new Set<CanalVendaId>(CANAIS_PRESET.map((c) => c.id));

function readSavedNumber(raw: unknown, fallback: number, max?: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) return fallback;
  return max !== undefined ? Math.min(max, raw) : raw;
}

function loadInitialInputs(): SimulatorInputs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_INPUTS;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return DEFAULT_INPUTS;
    }

    const data = parsed as Record<string, unknown>;
    return {
      perfil:
        typeof data.perfil === 'string' && VALID_PERFIS.has(data.perfil as PerfilTributario)
          ? (data.perfil as PerfilTributario)
          : DEFAULT_INPUTS.perfil,
      canalId:
        typeof data.canalId === 'string' && VALID_CANAIS.has(data.canalId as CanalVendaId)
          ? (data.canalId as CanalVendaId)
          : DEFAULT_INPUTS.canalId,
      faturamentoCnpjAnual: readSavedNumber(
        data.faturamentoCnpjAnual,
        DEFAULT_INPUTS.faturamentoCnpjAnual
      ),
      rendimentosCpfAnual: readSavedNumber(
        data.rendimentosCpfAnual,
        DEFAULT_INPUTS.rendimentosCpfAnual
      ),
      taxaPercentualCanal: readSavedNumber(
        data.taxaPercentualCanal,
        DEFAULT_INPUTS.taxaPercentualCanal,
        99
      ),
      taxaFixaCanal: readSavedNumber(data.taxaFixaCanal, DEFAULT_INPUTS.taxaFixaCanal),
      precoVenda: readSavedNumber(data.precoVenda, DEFAULT_INPUTS.precoVenda),
      custoProduto: readSavedNumber(data.custoProduto, DEFAULT_INPUTS.custoProduto),
      freteEmbalagem: readSavedNumber(data.freteEmbalagem, DEFAULT_INPUTS.freteEmbalagem),
      custoAnuncios: readSavedNumber(data.custoAnuncios, DEFAULT_INPUTS.custoAnuncios),
      aliquotaImposto: readSavedNumber(
        data.aliquotaImposto,
        DEFAULT_INPUTS.aliquotaImposto,
        99
      ),
      metaMargemLiquida: readSavedNumber(
        data.metaMargemLiquida,
        DEFAULT_INPUTS.metaMargemLiquida,
        99
      ),
      simularReforma:
        typeof data.simularReforma === 'boolean'
          ? data.simularReforma
          : DEFAULT_INPUTS.simularReforma,
    };
  } catch {
    return DEFAULT_INPUTS;
  }
}

export default function App() {
  const [inputs, setInputs] = useState<SimulatorInputs>(loadInitialInputs);
  const [diagnostico, setDiagnostico] = useState<DiagnosticoIA | null>(null);
  const [loadingIA, setLoadingIA] = useState(false);
  const [errorIA, setErrorIA] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (Object.is(inputs, DEFAULT_INPUTS)) {
        window.localStorage.removeItem(STORAGE_KEY);
        return;
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(inputs));
    } catch {
      // Ignora erro de cota/privacidade no armazenamento local
    }
  }, [inputs]);

  const results = useMemo(() => calcularSimulacao(inputs), [inputs]);

  const handleFieldChange = useCallback(
    <K extends keyof SimulatorInputs>(key: K, value: SimulatorInputs[K]) => {
      setInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleSelectCanal = useCallback((canalId: CanalVendaId) => {
    const preset = CANAIS_PRESET.find((c) => c.id === canalId);
    if (!preset) return;
    setInputs((prev) => ({
      ...prev,
      canalId,
      taxaPercentualCanal: preset.taxaPercentual,
      taxaFixaCanal: preset.taxaFixa,
    }));
  }, []);

  const handleReset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora erro de privacidade/acesso ao armazenamento local
    }
    setInputs(DEFAULT_INPUTS);
    setDiagnostico(null);
    setErrorIA(null);
  }, []);

  const handleGenerateDiagnostic = useCallback(async () => {
    setLoadingIA(true);
    setErrorIA(null);

    const secao = document.getElementById('diagnostico');
    if (secao) {
      secao.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    try {
      const response = await fetch('/api/diagnostic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputs, results }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data?.error || 'Não foi possível concluir a análise no servidor.'
        );
      }

      setDiagnostico(data as DiagnosticoIA);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erro inesperado de conexão com o servidor.';
      setErrorIA(msg);
    } finally {
      setLoadingIA(false);
    }
  }, [inputs, results]);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#0B0F19]/95 backdrop-blur border-b border-[#1F2937]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#topo"
            className="text-base sm:text-lg font-bold tracking-tight text-gray-100 whitespace-nowrap shrink-0"
          >
            FiscoSmart <span className="text-emerald-400">E-commerce</span>
          </a>

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-400"
          >
            <a
              href="#entradas"
              className="hover:text-gray-100 transition-colors whitespace-nowrap shrink-0"
            >
              Entradas
            </a>
            <a
              href="#termometro"
              className="hover:text-gray-100 transition-colors whitespace-nowrap shrink-0"
            >
              Termômetro
            </a>
            <a
              href="#detalhamento"
              className="hover:text-gray-100 transition-colors whitespace-nowrap shrink-0"
            >
              Detalhamento
            </a>
            <a
              href="#comparativo"
              className="hover:text-gray-100 transition-colors whitespace-nowrap shrink-0"
            >
              Canais
            </a>
            <a
              href="#diagnostico"
              className="hover:text-gray-100 transition-colors whitespace-nowrap shrink-0"
            >
              Diagnóstico IA
            </a>
          </nav>

          <button
            type="button"
            onClick={handleGenerateDiagnostic}
            disabled={loadingIA}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/50 text-[#062118] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loadingIA ? 'Analisando...' : 'Gerar Diagnóstico'}
          </button>
        </div>
      </header>

      <main
        id="topo"
        className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-8"
      >
        {/* Cabeçalho contextual compacto */}
        <div className="flex flex-col gap-1.5 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-100 [text-wrap:balance]">
            Simulador Tributário e de Margem (CPF vs. CNPJ)
          </h1>
          <p className="text-sm text-gray-400 leading-relaxed">
            Avalie em tempo real o risco fiscal frente ao teto do MEI (R$ 81.000/ano),
            o impacto das tarifas de marketplace na margem líquida e a transição
            CBS/IBS da Reforma Tributária.
          </p>
        </div>

        {/* Grade Principal de 2 Colunas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Coluna Esquerda: Entradas do Usuário */}
          <div className="lg:col-span-5 lg:sticky lg:top-22">
            <InputPanel
              inputs={inputs}
              onChange={handleFieldChange}
              onSelectCanal={handleSelectCanal}
              onReset={handleReset}
            />
          </div>

          {/* Coluna Direita: Resultados em Tempo Real */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <FiscalThermometer
              termometro={results.termometro}
              faturamentoCnpjAnual={inputs.faturamentoCnpjAnual}
              rendimentosCpfAnual={inputs.rendimentosCpfAnual}
            />

            <ResultsSummary
              results={results}
              metaMargemLiquida={inputs.metaMargemLiquida}
              precoVendaAtual={inputs.precoVenda}
              onAplicarPrecoIdeal={(novoPreco) =>
                handleFieldChange('precoVenda', novoPreco)
              }
            />

            <PriceBreakdown precoVenda={inputs.precoVenda} results={results} />

            <ChannelComparison
              inputs={inputs}
              onSelectCanal={handleSelectCanal}
            />

            {inputs.simularReforma && <TaxReformPanel results={results} />}
          </div>
        </div>

        {/* Módulo de IA */}
        <AiDiagnosticSection
          diagnostico={diagnostico}
          loading={loadingIA}
          error={errorIA}
          onGenerate={handleGenerateDiagnostic}
        />
      </main>

      {/* Rodapé discreto */}
      <footer className="border-t border-[#1F2937] mt-8">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-gray-500">
          <span>
            FiscoSmart E-commerce · Caráter estritamente educativo e simulatório.
          </span>
          <span>
            As decisões tributárias devem ser validadas com um contador habilitado.
          </span>
        </div>
      </footer>
    </div>
  );
}
