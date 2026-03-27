import type { TaxInputs, FilingStatus } from '../taxEngine';

interface Props {
  inputs: TaxInputs;
  autoFilled: Partial<Record<keyof TaxInputs, string>>;
  onChange: (field: keyof TaxInputs, value: string | boolean) => void;
  onFilingStatusChange: (value: FilingStatus) => void;
}

function Field({
  label,
  tooltip,
  autoFilledFrom,
  children,
}: {
  label: string;
  tooltip?: string;
  autoFilledFrom?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700 flex items-center gap-1 flex-wrap">
        {label}
        {tooltip && (
          <span className="group relative cursor-help">
            <span className="text-blue-500 text-xs border border-blue-300 rounded-full w-4 h-4 inline-flex items-center justify-center">?</span>
            <span className="hidden group-hover:block absolute z-10 left-0 top-5 w-64 bg-gray-800 text-white text-xs rounded p-2 shadow-lg">
              {tooltip}
            </span>
          </span>
        )}
        {autoFilledFrom && (
          <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-normal">
            from {autoFilledFrom}
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

function MoneyInput({
  value,
  onChange,
  highlight,
}: {
  value: number;
  onChange: (v: string) => void;
  highlight?: boolean;
}) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
      <input
        type="number"
        min="0"
        step="1"
        value={value || ''}
        onChange={e => onChange(e.target.value)}
        className={`w-full pl-6 pr-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
          highlight
            ? 'border-blue-400 bg-blue-50 ring-1 ring-blue-300'
            : 'border-gray-300'
        }`}
        placeholder="0"
      />
    </div>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="col-span-full">
      <h3 className="text-sm font-semibold text-blue-800 uppercase tracking-wide border-b border-blue-200 pb-1">
        {title}
      </h3>
    </div>
  );
}

export default function TaxForm({ inputs, autoFilled, onChange, onFilingStatusChange }: Props) {
  const af = autoFilled;

  return (
    <div className="bg-white rounded-xl shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Tax Information</h2>
        {Object.keys(af).length > 0 && (
          <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-3 py-1 rounded-full">
            {Object.keys(af).length} fields auto-filled from documents
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

        {/* Filing Info */}
        <SectionHeader title="Filing Information" />

        <Field label="Filing Status">
          <select
            value={inputs.filingStatus}
            onChange={e => onFilingStatusChange(e.target.value as FilingStatus)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="single">Single</option>
            <option value="married_jointly">Married Filing Jointly</option>
            <option value="married_separately">Married Filing Separately</option>
            <option value="head_of_household">Head of Household</option>
          </select>
        </Field>

        <Field label="Your Age" tooltip="Used to determine additional standard deduction if 65 or older.">
          <input
            type="number"
            min="0"
            max="120"
            value={inputs.age || ''}
            onChange={e => onChange('age', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </Field>

        <Field label="Number of Dependents" tooltip="Children under 17 qualify for the $2,000 Child Tax Credit.">
          <input
            type="number"
            min="0"
            value={inputs.dependents || ''}
            onChange={e => onChange('dependents', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </Field>

        {/* Income */}
        <SectionHeader title="Income" />

        <Field label="W-2 / Gross Wages" tooltip="Your total wages from employment (Box 1 of W-2)." autoFilledFrom={af.grossWages}>
          <MoneyInput value={inputs.grossWages} onChange={v => onChange('grossWages', v)} highlight={!!af.grossWages} />
        </Field>

        <Field label="Freelance / Self-Employment" tooltip="Net income from freelance or 1099-NEC work." autoFilledFrom={af.freelanceIncome}>
          <MoneyInput value={inputs.freelanceIncome} onChange={v => onChange('freelanceIncome', v)} highlight={!!af.freelanceIncome} />
        </Field>

        <Field label="Interest Income" tooltip="Taxable interest from bank accounts, CDs, bonds (1099-INT)." autoFilledFrom={af.interestIncome}>
          <MoneyInput value={inputs.interestIncome} onChange={v => onChange('interestIncome', v)} highlight={!!af.interestIncome} />
        </Field>

        <Field label="Ordinary Dividends" tooltip="Total dividends (1099-DIV Box 1a)." autoFilledFrom={af.ordinaryDividends}>
          <MoneyInput value={inputs.ordinaryDividends} onChange={v => onChange('ordinaryDividends', v)} highlight={!!af.ordinaryDividends} />
        </Field>

        <Field label="Qualified Dividends" tooltip="Subset taxed at lower cap gains rates (1099-DIV Box 1b)." autoFilledFrom={af.qualifiedDividends}>
          <MoneyInput value={inputs.qualifiedDividends} onChange={v => onChange('qualifiedDividends', v)} highlight={!!af.qualifiedDividends} />
        </Field>

        <Field label="Short-Term Capital Gains" tooltip="Assets held 1 year or less — taxed as ordinary income.">
          <MoneyInput value={inputs.shortTermCapitalGains} onChange={v => onChange('shortTermCapitalGains', v)} highlight={!!af.shortTermCapitalGains} />
        </Field>

        <Field label="Long-Term Capital Gains" tooltip="Assets held more than 1 year (0%, 15%, or 20%)." autoFilledFrom={af.longTermCapitalGains}>
          <MoneyInput value={inputs.longTermCapitalGains} onChange={v => onChange('longTermCapitalGains', v)} highlight={!!af.longTermCapitalGains} />
        </Field>

        {/* Pre-Tax Deductions */}
        <SectionHeader title="Pre-Tax Deductions (reduce Federal AGI)" />

        <Field label="Traditional 401(k) / 403(b)" tooltip="Pre-tax retirement contributions. 2025 limit: $23,500 (<50), $31,000 (50+)." autoFilledFrom={af.traditional401k}>
          <MoneyInput value={inputs.traditional401k} onChange={v => onChange('traditional401k', v)} highlight={!!af.traditional401k} />
        </Field>

        <Field label="HSA Contributions" tooltip="Health Savings Account. 2025 limit: $4,300 (self), $8,550 (family)." autoFilledFrom={af.hsaContributions}>
          <MoneyInput value={inputs.hsaContributions} onChange={v => onChange('hsaContributions', v)} highlight={!!af.hsaContributions} />
        </Field>

        <Field label="FSA Contributions" tooltip="Flexible Spending Account. 2025 limit: $3,300.">
          <MoneyInput value={inputs.fsaContributions} onChange={v => onChange('fsaContributions', v)} />
        </Field>

        <Field label="Health Insurance Premiums" tooltip="Employer-sponsored premiums paid with pre-tax dollars.">
          <MoneyInput value={inputs.healthInsurancePremiums} onChange={v => onChange('healthInsurancePremiums', v)} />
        </Field>

        <Field label="PA 529 Contributions" tooltip="PA 529 contributions are deductible for PA state income tax.">
          <MoneyInput value={inputs.pa529Contributions} onChange={v => onChange('pa529Contributions', v)} />
        </Field>

        {/* Deductions */}
        <SectionHeader title="Federal Itemized Deductions" />

        <div className="col-span-full flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={inputs.useItemized}
              onChange={e => onChange('useItemized', e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            <span className="text-sm font-medium text-gray-700">
              Use itemized deductions (calculator will use whichever is higher)
            </span>
          </label>
        </div>

        {inputs.useItemized && (
          <Field label="Mortgage Interest" tooltip="Interest paid on your home mortgage (Form 1098)." autoFilledFrom={af.mortgageInterest}>
            <MoneyInput value={inputs.mortgageInterest} onChange={v => onChange('mortgageInterest', v)} highlight={!!af.mortgageInterest} />
          </Field>
        )}

        <div className="col-span-full text-xs text-gray-400 -mt-1">
          Charitable contributions and medical/other deductions are entered in the sections below.
        </div>

        {/* Local */}
        <SectionHeader title="Local Tax Settings" />

        <div className="col-span-full flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={inputs.worksInLowerGwynedd}
              onChange={e => onChange('worksInLowerGwynedd', e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            <span className="text-sm font-medium text-gray-700">
              I live/work in Lower Gwynedd Township (Wissahickon SD) — 1% EIT + $52 LST
            </span>
          </label>
        </div>

      </div>
    </div>
  );
}
