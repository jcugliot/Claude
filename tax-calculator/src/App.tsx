import { useState, useCallback } from 'react';
import { calculateTaxes } from './taxEngine';
import type { TaxInputs, FilingStatus, TaxBreakdown } from './taxEngine';
import TaxForm from './components/TaxForm';
import TaxResults from './components/TaxResults';
import ApiKeyPanel from './components/ApiKeyPanel';
import DocumentUpload from './components/DocumentUpload';
import CharitableContributions from './components/CharitableContributions';
import type { Contribution } from './components/CharitableContributions';
import OtherDeductions from './components/OtherDeductions';
import type { OtherDeductionItem } from './components/OtherDeductions';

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
  otherFederalDeductions: 0,
  medicalExpenses: 0,
  worksInLowerGwynedd: true,
};

type Tab = 'upload' | 'manual';

export default function App() {
  const [tab, setTab] = useState<Tab>('upload');
  const [inputs, setInputs] = useState<TaxInputs>(DEFAULT_INPUTS);
  // Track which fields were auto-filled from document parsing (field → source label)
  const [autoFilled, setAutoFilled] = useState<Partial<Record<keyof TaxInputs, string>>>({});
  const [results, setResults] = useState<TaxBreakdown | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [otherDeductions, setOtherDeductions] = useState<OtherDeductionItem[]>([]);

  function handleChange(field: keyof TaxInputs, value: string | boolean) {
    // Clear auto-fill tag when user manually edits a field
    setAutoFilled(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setInputs(prev => ({
      ...prev,
      [field]: typeof value === 'boolean' ? value : (parseFloat(value as string) || 0),
    }));
  }

  function handleFilingStatus(value: FilingStatus) {
    setInputs(prev => ({ ...prev, filingStatus: value }));
  }

  const handleDocumentApply = useCallback(
    (updates: Partial<TaxInputs>, sources: Partial<Record<keyof TaxInputs, string>>) => {
      setInputs(prev => ({ ...prev, ...updates }));
      setAutoFilled(prev => ({ ...prev, ...sources }));
      // Switch to manual tab so user can review pre-filled values
      setTab('manual');
    },
    []
  );

  // Sync contributions and other deductions totals into inputs before calculating
  function buildFinalInputs(): TaxInputs {
    const charitableTotal = contributions.reduce((s, c) => s + c.amount, 0);
    const medicalTotal = otherDeductions
      .filter(d => d.category === 'medical')
      .reduce((s, d) => s + d.amount, 0);
    const otherFedTotal = otherDeductions
      .filter(d => d.federalDeductible && d.category !== 'medical')
      .reduce((s, d) => s + d.amount, 0);

    return {
      ...inputs,
      charitableContributions: charitableTotal,
      medicalExpenses: medicalTotal,
      otherFederalDeductions: otherFedTotal,
    };
  }

  function handleCalculate() {
    setResults(calculateTaxes(buildFinalInputs()));
  }

  function handleReset() {
    setInputs(DEFAULT_INPUTS);
    setAutoFilled({});
    setResults(null);
    setContributions([]);
    setOtherDeductions([]);
  }

  // Estimate AGI for medical threshold display (before full calculation)
  const estimatedAGI =
    inputs.grossWages +
    inputs.freelanceIncome +
    inputs.interestIncome +
    inputs.ordinaryDividends +
    inputs.shortTermCapitalGains +
    inputs.longTermCapitalGains -
    inputs.traditional401k -
    inputs.hsaContributions -
    inputs.fsaContributions -
    inputs.healthInsurancePremiums;

  const autoFilledCount = Object.keys(autoFilled).length;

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

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-4">

        {/* API Key */}
        <ApiKeyPanel onKeyChange={setApiKey} />

        {/* Tab bar */}
        <div className="flex border-b border-gray-300 bg-white rounded-t-xl overflow-hidden shadow-sm">
          <button
            onClick={() => setTab('upload')}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              tab === 'upload'
                ? 'bg-blue-700 text-white'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            📄 Upload Tax Documents
          </button>
          <button
            onClick={() => setTab('manual')}
            className={`flex-1 py-3 text-sm font-semibold transition-colors relative ${
              tab === 'manual'
                ? 'bg-blue-700 text-white'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            ✏️ Manual Entry
            {autoFilledCount > 0 && (
              <span className="ml-2 text-xs bg-blue-500 text-white px-1.5 py-0.5 rounded-full">
                {autoFilledCount} auto-filled
              </span>
            )}
          </button>
        </div>

        {/* Upload tab */}
        {tab === 'upload' && (
          <DocumentUpload apiKey={apiKey} onApply={handleDocumentApply} />
        )}

        {/* Manual entry tab */}
        {tab === 'manual' && (
          <TaxForm
            inputs={inputs}
            autoFilled={autoFilled}
            onChange={handleChange}
            onFilingStatusChange={handleFilingStatus}
          />
        )}

        {/* Deductions sections — always visible */}
        <CharitableContributions
          contributions={contributions}
          onChange={setContributions}
        />

        <OtherDeductions
          items={otherDeductions}
          agi={Math.max(0, estimatedAGI)}
          onChange={setOtherDeductions}
        />

        {/* Calculate button (accessible from either tab) */}
        <div className="flex gap-3">
          <button
            onClick={handleCalculate}
            className="flex-1 sm:flex-none bg-blue-700 hover:bg-blue-800 text-white font-bold px-10 py-3 rounded-xl text-base transition-colors shadow"
          >
            Calculate Taxes
          </button>
          <button
            onClick={handleReset}
            className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            Reset All
          </button>
        </div>

        {/* Results */}
        {results && <TaxResults results={results} inputs={buildFinalInputs()} />}

        {/* Disclaimer */}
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
