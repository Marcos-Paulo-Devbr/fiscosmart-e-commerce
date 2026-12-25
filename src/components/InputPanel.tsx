import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { CanalVendaId, PerfilTributario, SimulatorInputs } from '../types.ts';
import {
  ALIQUOTAS_SUGERIDAS,
  CANAIS_PRESET,
  PERFIS_LABELS,
  formatBRL,
  formatPercent,
} from '../utils/calculations.ts';

interface InputPanelProps {
  inputs: SimulatorInputs;
  onChange: <K extends keyof SimulatorInputs>(key: K, value: SimulatorInputs[K]) => void;
  onSelectCanal: (canalId: CanalVendaId) => void;
  onReset: () => void;
}

interface NumericFieldProps {
  id: string;
  label: string;
  value: number;
  onValueChange: (val: number) => void;
  prefix?: string;
  suffix?: string;
  step?: string;
  hint?: string;
  actionLabel?: string;
  onAction?: () => void;
}

function formatForInput(val: number): string {
  if (!Number.isFinite(val)) return '';
  return String(val).replace('.', ',');
}

function NumericField({
  id,
  label,
  value,
  onValueChange,
  prefix,
  suffix,
  hint,
  actionLabel,
  onAction,
}: NumericFieldProps) {
  const [text, setText] = useState<string>(() => formatForInput(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(formatForInput(value));
    }
  }, [value, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Allow digits, comma, dot only
    if (!/^[0-9.,]*$/.test(raw)) return;
    setText(raw);
    const normalized = raw.replace(/\./g, '').replace(',', '.');
    // Handle single dot typed as decimal separator
    const parsed = raw.includes(',')
      ? parseFloat(normalized)
      : parseFloat(raw);
    if (raw === '' || raw === ',' || raw === '.') {
      onValueChange(0);
    } else if (Number.isFinite(parsed) && parsed >= 0) {
      onValueChange(parsed);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    setText(formatForInput(value));
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-medium text-gray-300 leading-tight"
        >
          {label}
        </label>
        {actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {actionLabel}
          </button>
        ) : hint ? (
          <span className="text-[11px] text-gray-500 whitespace-nowrap shrink-0">
            {hint}
          </span>
        ) : null}
      </div>
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3 text-xs font-mono text-gray-500 select-none">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={text}
          onFocus={() => setFocused(true)}
          onChange={handleChange}
          onBlur={handleBlur}
          className={`w-full h-10 rounded-lg bg-[#0B0F19] border border-[#1F2937] text-sm font-mono tabular-nums text-gray-100 placeholder-gray-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40 transition-colors ${
            prefix ? 'pl-9' : 'pl-3'
          } ${suffix ? 'pr-8' : 'pr-3'}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 text-xs font-mono text-gray-500 select-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

export function InputPanel({
  inputs,
  onChange,
  onSelectCanal,
  onReset,
}: InputPanelProps) {
  const presetAtual = CANAIS_PRESET.find((c) => c.id === inputs.canalId);
  const taxasCustomizadas =
    presetAtual !== undefined &&
    (Math.abs(inputs.taxaPercentualCanal - presetAtual.taxaPercentual) > 0.001 ||
      Math.abs(inputs.taxaFixaCanal - presetAtual.taxaFixa) > 0.001);

  const aliquotaTipica = ALIQUOTAS_SUGERIDAS[inputs.perfil];

  return (
    <section
      id="entradas"
      aria-label="Entradas do simulador"
      className="bg-[#111827] border border-[#1F2937] rounded-xl p-5 sm:p-6 flex flex-col gap-6"
    >
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1F2937]">
        <div>
          <h2 className="text-base font-semibold text-gray-100 tracking-tight">
            Parâmetros da Operação
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Preencha os dados fiscais e os custos unitários da venda.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-gray-200 px-2.5 py-1.5 rounded-lg border border-[#1F2937] hover:border-gray-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title="Restaurar valores de exemplo"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Restaurar
        </button>
      </div>

      {/* Grupo 1: Enquadramento e Receita Anual */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-gray-300 tracking-wide">
            01. Perfil e Receita Anual (12 meses)
          </h3>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="perfil-select"
            className="text-xs font-medium text-gray-300"
          >
            Perfil atual
          </label>
          <select
            id="perfil-select"
            value={inputs.perfil}
            onChange={(e) =>
              onChange('perfil', e.target.value as PerfilTributario)
            }
            className="w-full h-10 rounded-lg bg-[#0B0F19] border border-[#1F2937] px-3 text-sm text-gray-100 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40 transition-colors cursor-pointer"
          >
            {(Object.keys(PERFIS_LABELS) as PerfilTributario[]).map((key) => (
              <option key={key} value={key} className="bg-[#111827] text-gray-100">
                {PERFIS_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NumericField
            id="faturamento-cnpj"
            label="Faturamento anual no CNPJ"
            value={inputs.faturamentoCnpjAnual}
            onValueChange={(v) => onChange('faturamentoCnpjAnual', v)}
            prefix="R$"
          />
          <NumericField
            id="rendimentos-cpf"
            label="Rendimentos anuais no CPF"
            value={inputs.rendimentosCpfAnual}
            onValueChange={(v) => onChange('rendimentosCpfAnual', v)}
            prefix="R$"
            hint="Mesma atividade"
          />
        </div>
      </div>

      <hr className="border-[#1F2937]" />

      {/* Grupo 2: Canal de Venda e Taxas */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-gray-300 tracking-wide">
            02. Canal de Venda e Tarifas
          </h3>
          {taxasCustomizadas && presetAtual && (
            <button
              type="button"
              onClick={() => onSelectCanal(inputs.canalId)}
              className="text-[11px] font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Taxas editadas · Resetar
            </button>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="canal-select"
            className="text-xs font-medium text-gray-300"
          >
            Canal de venda
          </label>
          <select
            id="canal-select"
            value={inputs.canalId}
            onChange={(e) => onSelectCanal(e.target.value as CanalVendaId)}
            className="w-full h-10 rounded-lg bg-[#0B0F19] border border-[#1F2937] px-3 text-sm text-gray-100 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40 transition-colors cursor-pointer"
          >
            {CANAIS_PRESET.map((canal) => (
              <option
                key={canal.id}
                value={canal.id}
                className="bg-[#111827] text-gray-100"
              >
                {canal.nome} ({canal.descricaoCurta})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <NumericField
            id="taxa-percentual"
            label="Comissão do canal"
            value={inputs.taxaPercentualCanal}
            onValueChange={(v) => onChange('taxaPercentualCanal', v)}
            suffix="%"
          />
          <NumericField
            id="taxa-fixa"
            label="Taxa fixa por venda"
            value={inputs.taxaFixaCanal}
            onValueChange={(v) => onChange('taxaFixaCanal', v)}
            prefix="R$"
          />
        </div>
        {presetAtual && (
          <p className="text-[11px] text-gray-500">
            Referência {presetAtual.nome}:{' '}
            <span className="font-mono tabular-nums text-gray-400">
              {formatPercent(presetAtual.taxaPercentual, 2)}
              {presetAtual.taxaFixa > 0
                ? ` + ${formatBRL(presetAtual.taxaFixa)}`
                : ''}
            </span>
            . Você pode ajustar manualmente os valores acima.
          </p>
        )}
      </div>

      <hr className="border-[#1F2937]" />

      {/* Grupo 3: Formação de Preço e Margem */}
      <div className="flex flex-col gap-4">
        <h3 className="text-xs font-semibold text-gray-300 tracking-wide">
          03. Custos Unitários e Meta de Margem
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NumericField
            id="preco-venda"
            label="Preço de venda"
            value={inputs.precoVenda}
            onValueChange={(v) => onChange('precoVenda', v)}
            prefix="R$"
          />
          <NumericField
            id="custo-produto"
            label="Custo do produto (CMV)"
            value={inputs.custoProduto}
            onValueChange={(v) => onChange('custoProduto', v)}
            prefix="R$"
          />
          <NumericField
            id="frete-embalagem"
            label="Frete / Embalagem"
            value={inputs.freteEmbalagem}
            onValueChange={(v) => onChange('freteEmbalagem', v)}
            prefix="R$"
          />
          <NumericField
            id="custo-anuncios"
            label="Anúncios por venda (Ads)"
            value={inputs.custoAnuncios}
            onValueChange={(v) => onChange('custoAnuncios', v)}
            prefix="R$"
          />
          <NumericField
            id="aliquota-imposto"
            label="Alíquota de imposto estimada"
            value={inputs.aliquotaImposto}
            onValueChange={(v) => onChange('aliquotaImposto', v)}
            suffix="%"
            actionLabel={
              Math.abs(inputs.aliquotaImposto - aliquotaTipica) > 0.01
                ? `Usar ${aliquotaTipica}%`
                : undefined
            }
            onAction={() => onChange('aliquotaImposto', aliquotaTipica)}
          />
          <NumericField
            id="meta-margem"
            label="Meta de margem líquida"
            value={inputs.metaMargemLiquida}
            onValueChange={(v) => onChange('metaMargemLiquida', v)}
            suffix="%"
          />
        </div>
      </div>

      <hr className="border-[#1F2937]" />

      {/* Toggle Reforma Tributária */}
      <div className="flex items-start justify-between gap-4 pt-1">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="toggle-reforma"
            className="text-sm font-medium text-gray-100 cursor-pointer"
          >
            Simular Transição Reforma Tributária (CBS/IBS teste)
          </label>
          <span className="text-xs text-gray-400 leading-relaxed">
            Exibe painel comparativo separado com a alíquota-teste (0,9% CBS +
            0,1% IBS) e projeção ilustrativa de créditos.
          </span>
        </div>
        <button
          id="toggle-reforma"
          type="button"
          role="switch"
          aria-checked={inputs.simularReforma}
          onClick={() => onChange('simularReforma', !inputs.simularReforma)}
          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#111827] ${
            inputs.simularReforma
              ? 'bg-emerald-500 border-emerald-400'
              : 'bg-[#0B0F19] border-[#374151]'
          }`}
        >
          <span
            aria-hidden="true"
            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ${
              inputs.simularReforma ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
    </section>
  );
}
