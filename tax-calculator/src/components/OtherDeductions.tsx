import { useState } from 'react';
import { formatCurrency } from '../taxEngine';

export interface OtherDeductionItem {
  id: string;
  description: string;
  amount: number;
  category: 'medical' | 'tax_prep' | 'investment' | 'other';
  federalDeductible: boolean;
  paDeductible: boolean;
}

interface Props {
  items: OtherDeductionItem[];
  agi: number;
  onChange: (items: OtherDeductionItem[]) => void;
}

const CATEGORIES: { value: OtherDeductionItem['category']; label: string; federalDeductible: boolean; paDeductible: boolean; note: string }[] = [
  {
    value: 'medical',
    label: 'Unreimbursed Medical / Dental',
    federalDeductible: true,
    paDeductible: false,
    note: 'Federal: deductible above 7.5% of AGI. Not deductible for PA.',
  },
  {
    value: 'tax_prep',
    label: 'CPA / Tax Preparation Fees',
    federalDeductible: false,
    paDeductible: false,
    note: 'Not federally deductible after TCJA (2018). Not deductible for PA. Tracked for reference only.',
  },
  {
    value: 'investment',
    label: 'Investment Advisory Fees',
    federalDeductible: false,
    paDeductible: false,
    note: 'Not federally deductible after TCJA (2018). Tracked for reference only.',
  },
  {
    value: 'other',
    label: 'Other Itemized Deduction',
    federalDeductible: true,
    paDeductible: false,
    note: 'Verify deductibility with a tax professional.',
  },
];

function newItem(category: OtherDeductionItem['category'] = 'medical'): OtherDeductionItem {
  const cat = CATEGORIES.find(c => c.value === category)!;
  return {
    id: crypto.randomUUID(),
    description: '',
    amount: 0,
    category,
    federalDeductible: cat.federalDeductible,
    paDeductible: cat.paDeductible,
  };
}

export default function OtherDeductions({ items, agi, onChange }: Props) {
  const [expanded, setExpanded] = useState(true);

  const medicalTotal = items.filter(i => i.category === 'medical').reduce((s, i) => s + i.amount, 0);
  const medicalThreshold = agi * 0.075;
  const medicalDeductible = Math.max(0, medicalTotal - medicalThreshold);
  const federalDeductibleTotal =
    items
      .filter(i => i.federalDeductible && i.category !== 'medical')
      .reduce((s, i) => s + i.amount, 0) + medicalDeductible;

  const totalEntered = items.reduce((s, i) => s + i.amount, 0);

  function addRow() {
    onChange([...items, newItem()]);
  }

  function updateRow(id: string, field: keyof OtherDeductionItem, value: string | number | boolean) {
    onChange(
      items.map(item => {
        if (item.id !== id) return item;
        const updated = { ...item, [field]: value };
        if (field === 'category') {
          const cat = CATEGORIES.find(c => c.value === value)!;
          updated.federalDeductible = cat.federalDeductible;
          updated.paDeductible = cat.paDeductible;
        }
        return updated;
      })
    );
  }

  function removeRow(id: string) {
    onChange(items.filter(i => i.id !== id));
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-800">Other Itemized Deductions</span>
          {items.length > 0 && (
            <span className="text-xs bg-purple-100 text-purple-700 font-semibold px-2 py-0.5 rounded-full">
              {items.length} entries · {formatCurrency(totalEntered)} entered
            </span>
          )}
          {federalDeductibleTotal > 0 && (
            <span className="text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">
              {formatCurrency(federalDeductibleTotal)} fed. deductible
            </span>
          )}
        </div>
        <span className="text-gray-400 text-sm">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-5 pb-5 border-t border-gray-100">
          <p className="text-xs text-gray-500 mt-3 mb-3">
            Track CPA fees, medical expenses, and other potential deductions. Federal deductibility
            reflects post-TCJA rules.
          </p>

          {/* Medical expense threshold info */}
          {medicalTotal > 0 && (
            <div className="mb-3 text-xs bg-yellow-50 border border-yellow-200 rounded-lg p-3 space-y-1">
              <div className="font-semibold text-yellow-800">Medical Expense Calculation</div>
              <div className="flex justify-between text-yellow-700">
                <span>Total medical entered</span>
                <span>{formatCurrency(medicalTotal)}</span>
              </div>
              <div className="flex justify-between text-yellow-700">
                <span>7.5% of AGI threshold ({formatCurrency(agi)} × 7.5%)</span>
                <span>({formatCurrency(medicalThreshold)})</span>
              </div>
              <div className="flex justify-between font-semibold text-yellow-900 border-t border-yellow-200 pt-1">
                <span>Federally deductible medical</span>
                <span>{formatCurrency(medicalDeductible)}</span>
              </div>
            </div>
          )}

          {items.length > 0 && (
            <div className="mb-3 space-y-2">
              <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">
                <div className="col-span-3">Category</div>
                <div className="col-span-4">Description</div>
                <div className="col-span-2">Amount</div>
                <div className="col-span-2 text-center">Fed. Ded.</div>
                <div className="col-span-1"></div>
              </div>

              {items.map(item => {
                const cat = CATEGORIES.find(c => c.value === item.category)!;
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="grid grid-cols-12 gap-2 items-center">
                      <select
                        value={item.category}
                        onChange={e => updateRow(item.id, 'category', e.target.value)}
                        className="col-span-3 px-2 py-1.5 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-400"
                      >
                        {CATEGORIES.map(c => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={item.description}
                        onChange={e => updateRow(item.id, 'description', e.target.value)}
                        placeholder="Description"
                        className="col-span-4 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                      />
                      <div className="col-span-2 relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                        <input
                          type="number"
                          min="0"
                          value={item.amount || ''}
                          onChange={e => updateRow(item.id, 'amount', parseFloat(e.target.value) || 0)}
                          className="w-full pl-5 pr-1 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                          placeholder="0"
                        />
                      </div>
                      <div className="col-span-2 text-center">
                        {item.federalDeductible ? (
                          <span className="text-xs text-green-600 font-semibold">✓ Yes</span>
                        ) : (
                          <span className="text-xs text-gray-400">✗ No</span>
                        )}
                      </div>
                      <button
                        onClick={() => removeRow(item.id)}
                        className="col-span-1 text-red-400 hover:text-red-600 text-sm font-bold text-center"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 col-span-12 pl-1">{cat.note}</p>
                  </div>
                );
              })}

              <div className="flex justify-between pt-1 border-t border-gray-100 text-sm">
                <span className="text-gray-500">Total entered</span>
                <span className="font-semibold text-gray-700">{formatCurrency(totalEntered)}</span>
              </div>
              {federalDeductibleTotal > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Federally deductible (incl. medical threshold)</span>
                  <span className="font-semibold text-green-700">{formatCurrency(federalDeductibleTotal)}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2">
            <button
              onClick={addRow}
              className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              + Add Row
            </button>
            {items.length > 0 && (
              <button
                onClick={() => onChange([])}
                className="text-sm text-gray-400 hover:text-red-500 px-2 py-1.5 transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
