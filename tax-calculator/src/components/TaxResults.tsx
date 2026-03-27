import { formatCurrency, formatPercent } from '../taxEngine';
import type { TaxBreakdown, TaxInputs } from '../taxEngine';

interface Props {
  results: TaxBreakdown;
  inputs: TaxInputs;
}

function Row({ label, value, bold, sub }: { label: string; value: string; bold?: boolean; sub?: boolean }) {
  return (
    <tr className={`border-b border-gray-100 ${sub ? 'text-gray-500' : ''}`}>
      <td className={`py-1.5 pr-4 text-sm ${bold ? 'font-semibold text-gray-900' : 'text-gray-700'} ${sub ? 'pl-4' : ''}`}>
        {label}
      </td>
      <td className={`py-1.5 text-right text-sm font-mono ${bold ? 'font-bold text-gray-900' : 'text-gray-800'}`}>
        {value}
      </td>
    </tr>
  );
}

function SectionCard({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div className={`rounded-xl border ${color} overflow-hidden`}>
      <div className={`px-4 py-2 font-semibold text-sm uppercase tracking-wide ${color.replace('border-', 'bg-').replace('-200', '-100')} text-gray-800`}>
        {title}
      </div>
      <div className="p-4 bg-white">
        <table className="w-full">
          <tbody>{children}</tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col gap-1">
      <span className="text-xs text-gray-500 uppercase tracking-wide">{label}</span>
      <span className="text-2xl font-bold text-gray-900">{value}</span>
      {sub && <span className="text-xs text-gray-400">{sub}</span>}
    </div>
  );
}

export default function TaxResults({ results, inputs }: Props) {
  const {
    federalGrossIncome,
    federalAGI,
    federalStandardDeduction,
    federalItemizedDeduction,
    federalDeductionUsed,
    federalTaxableIncome,
    federalIncomeTax,
    federalEffectiveRate,
    federalMarginalRate,
    socialSecurityTax,
    medicareTax,
    additionalMedicareTax,
    niitTax,
    selfEmploymentTax,
    childTaxCredit,
    federalTotalTax,
    paGrossIncome,
    paTaxableIncome,
    paIncomeTax,
    paEffectiveRate,
    localEIT,
    localServicesTax,
    localTotalTax,
    totalTaxBurden,
    totalEffectiveRate,
    annualTakeHome,
    monthlyTakeHome,
  } = results;

  return (
    <div className="space-y-5">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Total Tax Burden"
          value={formatCurrency(totalTaxBurden)}
          sub={`Effective rate: ${formatPercent(totalEffectiveRate)}`}
        />
        <StatCard
          label="Annual Take-Home"
          value={formatCurrency(annualTakeHome)}
          sub="After all taxes & pre-tax deductions"
        />
        <StatCard
          label="Monthly Take-Home"
          value={formatCurrency(monthlyTakeHome)}
          sub="Estimated monthly net pay"
        />
        <StatCard
          label="Federal Marginal Rate"
          value={formatPercent(federalMarginalRate)}
          sub="On next dollar of ordinary income"
        />
      </div>

      {/* Tax Breakdown Stacked Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Tax Burden Breakdown</h3>
        <div className="flex rounded-full overflow-hidden h-8 text-xs text-white font-semibold">
          {federalIncomeTax > 0 && (
            <div
              className="bg-blue-600 flex items-center justify-center overflow-hidden"
              style={{ width: `${(federalIncomeTax / (federalGrossIncome || 1)) * 100}%` }}
              title={`Federal Income Tax: ${formatCurrency(federalIncomeTax)}`}
            >
              {federalIncomeTax / (federalGrossIncome || 1) > 0.04 ? 'Fed Inc' : ''}
            </div>
          )}
          {(socialSecurityTax + medicareTax + selfEmploymentTax) > 0 && (
            <div
              className="bg-blue-400 flex items-center justify-center overflow-hidden"
              style={{ width: `${((socialSecurityTax + medicareTax + selfEmploymentTax + additionalMedicareTax) / (federalGrossIncome || 1)) * 100}%` }}
              title="FICA / Self-Employment Tax"
            >
              {(socialSecurityTax + medicareTax) / (federalGrossIncome || 1) > 0.03 ? 'FICA' : ''}
            </div>
          )}
          {paIncomeTax > 0 && (
            <div
              className="bg-green-500 flex items-center justify-center overflow-hidden"
              style={{ width: `${(paIncomeTax / (federalGrossIncome || 1)) * 100}%` }}
              title={`PA Income Tax: ${formatCurrency(paIncomeTax)}`}
            >
              {paIncomeTax / (federalGrossIncome || 1) > 0.02 ? 'PA' : ''}
            </div>
          )}
          {localTotalTax > 0 && (
            <div
              className="bg-orange-400 flex items-center justify-center overflow-hidden"
              style={{ width: `${(localTotalTax / (federalGrossIncome || 1)) * 100}%` }}
              title={`Local: ${formatCurrency(localTotalTax)}`}
            >
              {localTotalTax / (federalGrossIncome || 1) > 0.01 ? 'Local' : ''}
            </div>
          )}
          <div
            className="bg-gray-200 flex items-center justify-center overflow-hidden text-gray-600"
            style={{ width: `${(annualTakeHome / (federalGrossIncome || 1)) * 100}%` }}
          >
            {annualTakeHome / (federalGrossIncome || 1) > 0.1 ? 'Take-Home' : ''}
          </div>
        </div>
        <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-600">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-600 inline-block"></span>Federal Income Tax</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-400 inline-block"></span>FICA / SE Tax</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-green-500 inline-block"></span>PA State Tax</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-orange-400 inline-block"></span>Local Tax</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-gray-200 inline-block"></span>Take-Home</span>
        </div>
      </div>

      {/* Detailed Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Federal */}
        <div className="lg:col-span-2">
          <SectionCard title="Federal Taxes" color="border-blue-200">
            <Row label="Gross Income" value={formatCurrency(federalGrossIncome)} />
            <Row label="Pre-Tax Deductions" value={`(${formatCurrency(
              inputs.traditional401k + inputs.hsaContributions + inputs.fsaContributions + inputs.healthInsurancePremiums
            )})`} sub />
            <Row label="Adjusted Gross Income (AGI)" value={formatCurrency(federalAGI)} bold />
            <Row label={`Standard Deduction (${inputs.filingStatus.replace('_', ' ')})`} value={formatCurrency(federalStandardDeduction)} sub />
            {inputs.useItemized && (
              <Row label="Itemized Deduction" value={formatCurrency(federalItemizedDeduction)} sub />
            )}
            <Row label="Deduction Used" value={`(${formatCurrency(federalDeductionUsed)})`} sub />
            <Row label="Federal Taxable Income" value={formatCurrency(federalTaxableIncome)} bold />
            <Row label="Federal Income Tax (brackets)" value={formatCurrency(federalIncomeTax + childTaxCredit)} sub />
            {childTaxCredit > 0 && (
              <Row label={`Child Tax Credit (${inputs.dependents} × $2,000)`} value={`(${formatCurrency(childTaxCredit)})`} sub />
            )}
            <Row label="Federal Income Tax (after credits)" value={formatCurrency(federalIncomeTax)} bold />
            <Row label="Social Security Tax (6.2%)" value={formatCurrency(socialSecurityTax)} sub />
            <Row label="Medicare Tax (1.45%)" value={formatCurrency(medicareTax)} sub />
            {additionalMedicareTax > 0 && (
              <Row label="Additional Medicare Tax (0.9%)" value={formatCurrency(additionalMedicareTax)} sub />
            )}
            {selfEmploymentTax > 0 && (
              <Row label="Self-Employment Tax (15.3%)" value={formatCurrency(selfEmploymentTax)} sub />
            )}
            {niitTax > 0 && (
              <Row label="Net Investment Income Tax (3.8%)" value={formatCurrency(niitTax)} sub />
            )}
            <Row label="Total Federal Tax" value={formatCurrency(federalTotalTax)} bold />
            <Row label="Federal Effective Rate" value={formatPercent(federalEffectiveRate)} sub />
            <Row label="Federal Marginal Rate" value={formatPercent(federalMarginalRate)} sub />
          </SectionCard>
        </div>

        {/* State + Local */}
        <div className="space-y-4">
          <SectionCard title="Pennsylvania State Tax" color="border-green-200">
            <Row label="PA Gross Income" value={formatCurrency(paGrossIncome)} />
            {inputs.pa529Contributions > 0 && (
              <Row label="PA 529 Deduction" value={`(${formatCurrency(inputs.pa529Contributions)})`} sub />
            )}
            <Row label="PA Taxable Income" value={formatCurrency(paTaxableIncome)} bold />
            <Row label="PA Income Tax (3.07%)" value={formatCurrency(paIncomeTax)} bold />
            <Row label="PA Effective Rate" value={formatPercent(paEffectiveRate)} sub />
          </SectionCard>

          <SectionCard title="Local Taxes (Lower Gwynedd)" color="border-orange-200">
            {inputs.worksInLowerGwynedd ? (
              <>
                <Row label="Earned Income Tax (1.0%)" value={formatCurrency(localEIT)} />
                <Row label="Local Services Tax (LST)" value={formatCurrency(localServicesTax)} sub />
                <Row label="Total Local Tax" value={formatCurrency(localTotalTax)} bold />
              </>
            ) : (
              <tr>
                <td colSpan={2} className="text-sm text-gray-500 py-2 text-center italic">
                  Not applicable (Lower Gwynedd not selected)
                </td>
              </tr>
            )}
          </SectionCard>

          {/* Grand Total */}
          <div className="bg-blue-800 text-white rounded-xl p-4 space-y-2">
            <div className="text-xs uppercase tracking-wide text-blue-200">Grand Total</div>
            <div className="flex justify-between">
              <span className="text-sm">Federal</span>
              <span className="font-mono font-semibold">{formatCurrency(federalTotalTax)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Pennsylvania</span>
              <span className="font-mono font-semibold">{formatCurrency(paIncomeTax)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Local</span>
              <span className="font-mono font-semibold">{formatCurrency(localTotalTax)}</span>
            </div>
            <div className="border-t border-blue-600 pt-2 flex justify-between">
              <span className="font-semibold">Total Tax</span>
              <span className="font-mono font-bold text-lg">{formatCurrency(totalTaxBurden)}</span>
            </div>
            <div className="flex justify-between text-blue-200 text-xs">
              <span>Overall Effective Rate</span>
              <span>{formatPercent(totalEffectiveRate)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Take-home summary */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Take-Home Pay Summary</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div>
            <div className="text-xs text-gray-500 mb-1">Gross Income</div>
            <div className="text-base font-bold text-gray-900">{formatCurrency(federalGrossIncome)}</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Pre-Tax Deductions</div>
            <div className="text-base font-bold text-red-600">
              ({formatCurrency(inputs.traditional401k + inputs.hsaContributions + inputs.fsaContributions + inputs.healthInsurancePremiums)})
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Total Taxes</div>
            <div className="text-base font-bold text-red-600">({formatCurrency(totalTaxBurden)})</div>
          </div>
          <div>
            <div className="text-xs text-gray-500 mb-1">Annual Take-Home</div>
            <div className="text-base font-bold text-green-700">{formatCurrency(annualTakeHome)}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
