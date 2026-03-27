import type { TaxInputs, FilingStatus } from '../taxEngine';

interface Props {
  inputs: TaxInputs;
  onChange: (field: keyof TaxInputs, value: string | boolean) => void;
  onFilingStatusChange: (value: FilingStatus) => void;
  onCalculate: () => void;
  onReset: () => void;
}

function Field({
  label,
  tooltip,
  children,
}: {
  label: string;
  tooltip?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
        {label}
        {tooltip && (
          <span className="group relative cursor-help">
            <span className="text-blue-500 text-xs border border-blue-300 rounded-full w-4 h-4 inline-flex items-center justify-center">?</span>
            <span className="hidden group-hover:block absolute z-10 left-0 top-5 w-64 bg-gray-800 text-white text-xs rounded p-2 shadow-lg">
              {tooltip}
            </span>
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
}: {
  value: number;
  onChange: (v: string) => void;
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
        className="w-full pl-6 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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

export default function TaxForm({ inputs, onChange, onFilingStatusChange, onCalculate, onReset }: Props) {
  return (
    <div className="bg-white rounded-xl shadow p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Enter Your Tax Information</h2>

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

        <Field label="W-2 / Gross Wages" tooltip="Your total wages from employment before any deductions (Box 1 of W-2).">
          <MoneyInput value={inputs.grossWages} onChange={v => onChange('grossWages', v)} />
        </Field>

        <Field label="Freelance / Self-Employment Income" tooltip="Net income from freelance or 1099 work. Self-employment tax will be calculated.">
          <MoneyInput value={inputs.freelanceIncome} onChange={v => onChange('freelanceIncome', v)} />
        </Field>

        <Field label="Interest Income" tooltip="Taxable interest from bank accounts, CDs, bonds (1099-INT).">
          <MoneyInput value={inputs.interestIncome} onChange={v => onChange('interestIncome', v)} />
        </Field>

        <Field label="Ordinary Dividends" tooltip="Total dividends reported on 1099-DIV Box 1a.">
          <MoneyInput value={inputs.ordinaryDividends} onChange={v => onChange('ordinaryDividends', v)} />
        </Field>

        <Field label="Qualified Dividends" tooltip="Subset of ordinary dividends taxed at lower capital gains rates (1099-DIV Box 1b).">
          <MoneyInput value={inputs.qualifiedDividends} onChange={v => onChange('qualifiedDividends', v)} />
        </Field>

        <Field label="Short-Term Capital Gains" tooltip="Gains from assets held 1 year or less. Taxed as ordinary income.">
          <MoneyInput value={inputs.shortTermCapitalGains} onChange={v => onChange('shortTermCapitalGains', v)} />
        </Field>

        <Field label="Long-Term Capital Gains" tooltip="Gains from assets held more than 1 year. Taxed at preferential rates (0%, 15%, or 20%).">
          <MoneyInput value={inputs.longTermCapitalGains} onChange={v => onChange('longTermCapitalGains', v)} />
        </Field>

        {/* Pre-Tax Deductions */}
        <SectionHeader title="Pre-Tax Deductions (reduce Federal AGI)" />

        <Field label="Traditional 401(k) / 403(b)" tooltip="Pre-tax retirement contributions. 2025 limit: $23,500 (under 50), $31,000 (50+).">
          <MoneyInput value={inputs.traditional401k} onChange={v => onChange('traditional401k', v)} />
        </Field>

        <Field label="HSA Contributions" tooltip="Health Savings Account. 2025 limit: $4,300 (self), $8,550 (family).">
          <MoneyInput value={inputs.hsaContributions} onChange={v => onChange('hsaContributions', v)} />
        </Field>

        <Field label="FSA Contributions" tooltip="Flexible Spending Account. 2025 limit: $3,300.">
          <MoneyInput value={inputs.fsaContributions} onChange={v => onChange('fsaContributions', v)} />
        </Field>

        <Field label="Health Insurance Premiums" tooltip="Employer-sponsored health insurance premiums paid with pre-tax dollars.">
          <MoneyInput value={inputs.healthInsurancePremiums} onChange={v => onChange('healthInsurancePremiums', v)} />
        </Field>

        <Field label="PA 529 Contributions" tooltip="Contributions to a Pennsylvania 529 college savings plan are deductible for PA state income tax purposes.">
          <MoneyInput value={inputs.pa529Contributions} onChange={v => onChange('pa529Contributions', v)} />
        </Field>

        {/* Deductions */}
        <SectionHeader title="Federal Deductions" />

        <div className="col-span-full flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={inputs.useItemized}
              onChange={e => onChange('useItemized', e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
            <span className="text-sm font-medium text-gray-700">
              Use itemized deductions (if greater than standard deduction)
            </span>
          </label>
        </div>

        {inputs.useItemized && (
          <>
            <Field label="Mortgage Interest" tooltip="Interest paid on your home mortgage (Form 1098).">
              <MoneyInput value={inputs.mortgageInterest} onChange={v => onChange('mortgageInterest', v)} />
            </Field>

            <Field label="Charitable Contributions" tooltip="Cash and non-cash donations to qualified organizations.">
              <MoneyInput value={inputs.charitableContributions} onChange={v => onChange('charitableContributions', v)} />
            </Field>
          </>
        )}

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
              I live/work in Lower Gwynedd Township (Wissahickon SD) — applies 1% EIT + $52 LST
            </span>
          </label>
        </div>

      </div>

      {/* Buttons */}
      <div className="flex gap-3 mt-6">
        <button
          onClick={onCalculate}
          className="flex-1 sm:flex-none bg-blue-700 hover:bg-blue-800 text-white font-semibold px-8 py-2.5 rounded-lg transition-colors"
        >
          Calculate Taxes
        </button>
        <button
          onClick={onReset}
          className="flex-1 sm:flex-none bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold px-6 py-2.5 rounded-lg transition-colors"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
