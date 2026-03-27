import { useState } from 'react';
import { calculateTaxes } from './taxEngine';
import type { TaxInputs, FilingStatus, TaxBreakdown } from './taxEngine';
import TaxForm from './components/TaxForm';
import TaxResults from './components/TaxResults';

const DEFAULT_INPUTS: TaxInputs = {
  filingStatus: 'single',
  grossWages: 0,
  freelanceIncome: 0,
  interestIncome: 0,
  ordinaryDividends: 0,
  qualifiedDividends: 0,
  shortTermCapitalGains: 0,
  longTermCapitalGains: 0,
  traditional401k: 0,
  hsaContributions: 0,
  fsaContributions: 0,
  healthInsurancePremiums: 0,
  pa529Contributions: 0,
  dependents: 0,
  age: 30,
  useItemized: false,
  mortgageInterest: 0,
  charitableContributions: 0,
  worksInLowerGwynedd: true,
};

export default function App() {
  const [inputs, setInputs] = useState<TaxInputs>(DEFAULT_INPUTS);
  const [results, setResults] = useState<TaxBreakdown | null>(null);

  function handleChange(field: keyof TaxInputs, value: string | boolean) {
    setInputs(prev => ({
      ...prev,
      [field]: typeof value === 'boolean' ? value : (parseFloat(value) || 0),
    }));
  }

  function handleFilingStatus(value: FilingStatus) {
    setInputs(prev => ({ ...prev, filingStatus: value }));
  }

  function handleCalculate() {
    setResults(calculateTaxes(inputs));
  }

  function handleReset() {
    setInputs(DEFAULT_INPUTS);
    setResults(null);
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-blue-800 text-white shadow">
        <div className="max-w-5xl mx-auto px-4 py-5">
          <h1 className="text-2xl font-bold tracking-tight">PA Tax Calculator</h1>
          <p className="text-blue-200 text-sm mt-1">
            Federal · Pennsylvania State · Lower Gwynedd Township &amp; Wissahickon SD — Tax Year 2025
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        <TaxForm
          inputs={inputs}
          onChange={handleChange}
          onFilingStatusChange={handleFilingStatus}
          onCalculate={handleCalculate}
          onReset={handleReset}
        />

        {results && <TaxResults results={results} inputs={inputs} />}

        <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 text-xs text-yellow-800">
          <strong>Disclaimer:</strong> This calculator provides estimates only and is not professional tax advice.
          Tax rates and brackets are based on 2025 federal and Pennsylvania figures. Consult a qualified tax
          professional for advice specific to your situation. Local EIT rate assumes 1% (0.5% Lower Gwynedd
          Township + 0.5% Wissahickon School District).
        </div>
      </main>
    </div>
  );
}
