import { useState, useRef, useCallback } from 'react';
import type { TaxInputs } from '../taxEngine';
import {
  detectFormType,
  parseDocument,
  type ParseResult,
  type FormType,
  type ParsedForm,
  type ParsedW2,
  type Parsed1099INT,
  type Parsed1099DIV,
  type Parsed1099NEC,
  type Parsed1099SA,
  type Parsed1099R,
  type Parsed1098,
  type Parsed5498SA,
} from '../services/documentParser';

interface Props {
  apiKey: string;
  onApply: (updates: Partial<TaxInputs>, sources: Partial<Record<keyof TaxInputs, string>>) => void;
}

const FORM_TYPES: FormType[] = ['W-2', '1099-INT', '1099-DIV', '1099-NEC', '1099-SA', '1099-R', '1098', '5498-SA', 'unknown'];

const FORM_COLORS: Record<FormType, string> = {
  'W-2': 'bg-blue-100 text-blue-800',
  '1099-INT': 'bg-purple-100 text-purple-800',
  '1099-DIV': 'bg-green-100 text-green-800',
  '1099-NEC': 'bg-orange-100 text-orange-800',
  '1099-SA': 'bg-teal-100 text-teal-800',
  '1099-R': 'bg-red-100 text-red-800',
  '1098': 'bg-yellow-100 text-yellow-800',
  '5498-SA': 'bg-indigo-100 text-indigo-800',
  'unknown': 'bg-gray-100 text-gray-800',
};

function parsedFormToInputUpdates(
  parsed: ParsedForm
): { updates: Partial<TaxInputs>; sources: Partial<Record<keyof TaxInputs, string>> } {
  const updates: Partial<TaxInputs> = {};
  const sources: Partial<Record<keyof TaxInputs, string>> = {};

  switch (parsed.formType) {
    case 'W-2': {
      const w2 = parsed as ParsedW2;
      if (w2.box1Wages != null) {
        updates.grossWages = w2.box1Wages;
        sources.grossWages = `W-2${w2.employerName ? ` (${w2.employerName})` : ''}`;
      }
      let contrib401k = 0;
      let hsaEmployer = 0;
      for (const { code, amount } of w2.box12Codes) {
        if (['D', 'E', 'F', 'G', 'S'].includes(code.toUpperCase())) contrib401k += amount;
        if (code.toUpperCase() === 'W') hsaEmployer += amount;
      }
      if (contrib401k > 0) {
        updates.traditional401k = contrib401k;
        sources.traditional401k = `W-2 Box 12`;
      }
      if (hsaEmployer > 0) {
        updates.hsaContributions = hsaEmployer;
        sources.hsaContributions = `W-2 Box 12 (W)`;
      }
      break;
    }
    case '1099-INT': {
      const f = parsed as Parsed1099INT;
      if (f.box1Interest != null) {
        updates.interestIncome = f.box1Interest;
        sources.interestIncome = `1099-INT${f.payerName ? ` (${f.payerName})` : ''}`;
      }
      break;
    }
    case '1099-DIV': {
      const f = parsed as Parsed1099DIV;
      if (f.box1aOrdinaryDividends != null) {
        updates.ordinaryDividends = f.box1aOrdinaryDividends;
        sources.ordinaryDividends = `1099-DIV${f.payerName ? ` (${f.payerName})` : ''}`;
      }
      if (f.box1bQualifiedDividends != null) {
        updates.qualifiedDividends = f.box1bQualifiedDividends;
        sources.qualifiedDividends = `1099-DIV${f.payerName ? ` (${f.payerName})` : ''}`;
      }
      if (f.box2aLongTermCapitalGains != null) {
        updates.longTermCapitalGains = f.box2aLongTermCapitalGains;
        sources.longTermCapitalGains = `1099-DIV${f.payerName ? ` (${f.payerName})` : ''}`;
      }
      break;
    }
    case '1099-NEC': {
      const f = parsed as Parsed1099NEC;
      if (f.box1NonemployeeCompensation != null) {
        updates.freelanceIncome = f.box1NonemployeeCompensation;
        sources.freelanceIncome = `1099-NEC${f.payerName ? ` (${f.payerName})` : ''}`;
      }
      break;
    }
    case '1099-SA': {
      const f = parsed as Parsed1099SA;
      if (f.box1GrossDistribution != null) {
        updates.hsaContributions = f.box1GrossDistribution;
        sources.hsaContributions = `1099-SA (HSA distribution)`;
      }
      break;
    }
    case '1098': {
      const f = parsed as Parsed1098;
      if (f.box1MortgageInterest != null) {
        updates.mortgageInterest = f.box1MortgageInterest;
        sources.mortgageInterest = `1098${f.lenderName ? ` (${f.lenderName})` : ''}`;
        updates.useItemized = true;
      }
      break;
    }
    case '5498-SA': {
      const f = parsed as Parsed5498SA;
      if (f.box2TotalContributions != null) {
        updates.hsaContributions = f.box2TotalContributions;
        sources.hsaContributions = `5498-SA (HSA contributions)`;
      }
      break;
    }
  }

  return { updates, sources };
}

function summarizeParsed(parsed: ParsedForm): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  const fmt = (n: number | null) => (n != null ? `$${n.toLocaleString()}` : '—');

  switch (parsed.formType) {
    case 'W-2': {
      const f = parsed as ParsedW2;
      if (f.employerName) rows.push({ label: 'Employer', value: f.employerName });
      rows.push({ label: 'Box 1 Wages', value: fmt(f.box1Wages) });
      for (const { code, amount } of f.box12Codes)
        rows.push({ label: `Box 12 (${code})`, value: fmt(amount) });
      break;
    }
    case '1099-INT': {
      const f = parsed as Parsed1099INT;
      if (f.payerName) rows.push({ label: 'Payer', value: f.payerName });
      rows.push({ label: 'Box 1 Interest', value: fmt(f.box1Interest) });
      if (f.box3SavingsBondInterest) rows.push({ label: 'Box 3 Savings Bond', value: fmt(f.box3SavingsBondInterest) });
      break;
    }
    case '1099-DIV': {
      const f = parsed as Parsed1099DIV;
      if (f.payerName) rows.push({ label: 'Payer', value: f.payerName });
      rows.push({ label: 'Box 1a Ordinary Div.', value: fmt(f.box1aOrdinaryDividends) });
      rows.push({ label: 'Box 1b Qualified Div.', value: fmt(f.box1bQualifiedDividends) });
      rows.push({ label: 'Box 2a LT Cap Gains', value: fmt(f.box2aLongTermCapitalGains) });
      break;
    }
    case '1099-NEC': {
      const f = parsed as Parsed1099NEC;
      if (f.payerName) rows.push({ label: 'Payer', value: f.payerName });
      rows.push({ label: 'Box 1 Compensation', value: fmt(f.box1NonemployeeCompensation) });
      break;
    }
    case '1099-SA': {
      const f = parsed as Parsed1099SA;
      rows.push({ label: 'Box 1 Distribution', value: fmt(f.box1GrossDistribution) });
      if (f.box5AccountType) rows.push({ label: 'Account Type', value: f.box5AccountType });
      break;
    }
    case '1099-R': {
      const f = parsed as Parsed1099R;
      if (f.payerName) rows.push({ label: 'Payer', value: f.payerName });
      rows.push({ label: 'Box 1 Gross Dist.', value: fmt(f.box1GrossDistribution) });
      rows.push({ label: 'Box 2a Taxable Amt.', value: fmt(f.box2aTaxableAmount) });
      if (f.box7DistributionCode) rows.push({ label: 'Box 7 Code', value: f.box7DistributionCode });
      break;
    }
    case '1098': {
      const f = parsed as Parsed1098;
      if (f.lenderName) rows.push({ label: 'Lender', value: f.lenderName });
      rows.push({ label: 'Box 1 Mortgage Int.', value: fmt(f.box1MortgageInterest) });
      if (f.box5MortgageInsurancePremiums) rows.push({ label: 'Box 5 MI Premiums', value: fmt(f.box5MortgageInsurancePremiums) });
      break;
    }
    case '5498-SA': {
      const f = parsed as Parsed5498SA;
      rows.push({ label: 'Box 2 Contributions', value: fmt(f.box2TotalContributions) });
      rows.push({ label: 'Box 5 FMV', value: fmt(f.box5FairMarketValue) });
      break;
    }
  }
  return rows;
}

export default function DocumentUpload({ apiKey, onApply }: Props) {
  const [results, setResults] = useState<ParseResult[]>([]);
  const [dragging, setDragging] = useState(false);
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function processFile(file: File) {
    const formType = detectFormType(file.name);
    const entry: ParseResult = { file, formType, parsed: null, error: null, status: 'parsing' };

    setResults(prev => [...prev, entry]);
    const idx = results.length;

    try {
      if (!apiKey) throw new Error('No API key set. Add your Anthropic API key above.');
      const parsed = await parseDocument(file, formType, apiKey);
      setResults(prev =>
        prev.map((r, i) => (i === idx ? { ...r, parsed, status: 'complete' } : r))
      );
      setReviewIdx(idx);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Parse failed';
      setResults(prev =>
        prev.map((r, i) => (i === idx ? { ...r, error: msg, status: 'error' } : r))
      );
    }
  }

  async function processFiles(files: FileList | File[]) {
    const arr = Array.from(files);
    for (const file of arr) {
      await processFile(file);
    }
  }

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      processFiles(e.dataTransfer.files);
    },
    [apiKey, results.length]
  );

  function handleApply(idx: number) {
    const result = results[idx];
    if (!result.parsed) return;
    const { updates, sources } = parsedFormToInputUpdates(result.parsed);
    onApply(updates, sources);
    setReviewIdx(null);
  }

  function handleFormTypeChange(idx: number, newType: FormType) {
    setResults(prev => prev.map((r, i) => (i === idx ? { ...r, formType: newType } : r)));
  }

  async function handleReparse(idx: number) {
    const result = results[idx];
    setResults(prev => prev.map((r, i) => (i === idx ? { ...r, status: 'parsing', error: null, parsed: null } : r)));
    try {
      const parsed = await parseDocument(result.file, result.formType, apiKey);
      setResults(prev => prev.map((r, i) => (i === idx ? { ...r, parsed, status: 'complete' } : r)));
      setReviewIdx(idx);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Parse failed';
      setResults(prev => prev.map((r, i) => (i === idx ? { ...r, error: msg, status: 'error' } : r)));
    }
  }

  function handleRemove(idx: number) {
    setResults(prev => prev.filter((_, i) => i !== idx));
    if (reviewIdx === idx) setReviewIdx(null);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Upload Tax Documents</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            PDF or image (JPG/PNG) — values auto-fill the calculator after review
          </p>
        </div>
        {results.length > 0 && (
          <span className="text-xs bg-blue-100 text-blue-700 font-semibold px-3 py-1 rounded-full">
            {results.filter(r => r.status === 'complete').length} / {results.length} parsed
          </span>
        )}
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${dragging ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-blue-300 hover:bg-gray-50'}`}
      >
        <div className="text-3xl mb-2">📄</div>
        <p className="text-sm font-medium text-gray-700">Drag &amp; drop tax forms here</p>
        <p className="text-xs text-gray-400 mt-1">or click to browse — W-2, 1099s, 1098, 5498-SA</p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          className="hidden"
          onChange={e => e.target.files && processFiles(e.target.files)}
        />
      </div>

      {/* File list */}
      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((result, idx) => (
            <div key={idx} className="border border-gray-200 rounded-lg p-3">
              <div className="flex items-center gap-3">
                {/* Form type selector */}
                <select
                  value={result.formType}
                  onChange={e => handleFormTypeChange(idx, e.target.value as FormType)}
                  className={`text-xs font-semibold px-2 py-1 rounded-full border-0 cursor-pointer ${FORM_COLORS[result.formType]}`}
                >
                  {FORM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>

                <span className="text-sm text-gray-700 flex-1 truncate">{result.file.name}</span>

                {/* Status */}
                {result.status === 'parsing' && (
                  <span className="text-xs text-blue-600 animate-pulse">Parsing…</span>
                )}
                {result.status === 'complete' && (
                  <span className="text-xs text-green-600 font-semibold">✓ Complete</span>
                )}
                {result.status === 'error' && (
                  <span className="text-xs text-red-600 font-semibold">✗ Error</span>
                )}

                {/* Actions */}
                <div className="flex gap-1.5">
                  {result.status === 'complete' && (
                    <button
                      onClick={() => setReviewIdx(reviewIdx === idx ? null : idx)}
                      className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded transition-colors"
                    >
                      {reviewIdx === idx ? 'Hide' : 'Review'}
                    </button>
                  )}
                  {(result.status === 'error' || result.status === 'complete') && (
                    <button
                      onClick={() => handleReparse(idx)}
                      className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-1 rounded transition-colors"
                    >
                      Re-parse
                    </button>
                  )}
                  <button
                    onClick={() => handleRemove(idx)}
                    className="text-xs bg-red-50 hover:bg-red-100 text-red-500 px-2 py-1 rounded transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Error */}
              {result.status === 'error' && result.error && (
                <p className="text-xs text-red-600 mt-2 bg-red-50 rounded p-2">{result.error}</p>
              )}

              {/* Review panel */}
              {reviewIdx === idx && result.parsed && (
                <div className="mt-3 border-t border-gray-100 pt-3">
                  <div className="text-xs text-gray-500 mb-2 font-semibold uppercase tracking-wide">
                    Extracted Values
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 mb-3">
                    {summarizeParsed(result.parsed).map(({ label, value }) => (
                      <div key={label} className="flex justify-between text-xs">
                        <span className="text-gray-500">{label}</span>
                        <span className="font-mono font-semibold text-gray-800">{value}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => handleApply(idx)}
                    className="w-full bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold py-2 rounded-lg transition-colors"
                  >
                    Apply to Calculator
                  </button>
                </div>
              )}
            </div>
          ))}

          {results.length > 1 && (
            <button
              onClick={() => setResults([])}
              className="text-xs text-gray-400 hover:text-red-500 transition-colors"
            >
              Clear all documents
            </button>
          )}
        </div>
      )}
    </div>
  );
}
