import { useState, useRef } from 'react';
import { formatCurrency } from '../taxEngine';

export interface Contribution {
  id: string;
  organization: string;
  date: string;
  amount: number;
  type: 'cash' | 'non-cash' | 'payroll';
}

interface Props {
  contributions: Contribution[];
  onChange: (contributions: Contribution[]) => void;
}

function newContribution(): Contribution {
  return {
    id: crypto.randomUUID(),
    organization: '',
    date: '',
    amount: 0,
    type: 'cash',
  };
}

export default function CharitableContributions({ contributions, onChange }: Props) {
  const [expanded, setExpanded] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  const total = contributions.reduce((sum, c) => sum + c.amount, 0);

  function addRow() {
    onChange([...contributions, newContribution()]);
  }

  function updateRow(id: string, field: keyof Contribution, value: string | number) {
    onChange(contributions.map(c => (c.id === id ? { ...c, [field]: value } : c)));
  }

  function removeRow(id: string) {
    onChange(contributions.filter(c => c.id !== id));
  }

  function handleCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const text = ev.target?.result as string;
      const lines = text.trim().split('\n').slice(1); // skip header
      const imported: Contribution[] = lines
        .map(line => {
          const [organization, date, amount, type] = line.split(',').map(s => s.trim().replace(/^"|"$/g, ''));
          if (!organization || isNaN(parseFloat(amount))) return null;
          return {
            id: crypto.randomUUID(),
            organization,
            date: date || '',
            amount: parseFloat(amount),
            type: (['cash', 'non-cash', 'payroll'].includes(type) ? type : 'cash') as Contribution['type'],
          };
        })
        .filter(Boolean) as Contribution[];
      onChange([...contributions, ...imported]);
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-800">Charitable Contributions</span>
          {contributions.length > 0 && (
            <span className="text-xs bg-green-100 text-green-700 font-semibold px-2 py-0.5 rounded-full">
              {contributions.length} entries · {formatCurrency(total)}
            </span>
          )}
        </div>
        <span className="text-gray-400 text-sm">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-5 pb-5 border-t border-gray-100">
          <p className="text-xs text-gray-500 mt-3 mb-3">
            Cash and non-cash donations to qualified 501(c)(3) organizations. These feed into your
            itemized deduction total.
          </p>

          {contributions.length > 0 && (
            <div className="mb-3 space-y-2">
              {/* Header */}
              <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">
                <div className="col-span-4">Organization</div>
                <div className="col-span-2">Date</div>
                <div className="col-span-2">Amount</div>
                <div className="col-span-3">Type</div>
                <div className="col-span-1"></div>
              </div>

              {contributions.map(c => (
                <div key={c.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={c.organization}
                    onChange={e => updateRow(c.id, 'organization', e.target.value)}
                    placeholder="Organization name"
                    className="col-span-4 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                  />
                  <input
                    type="date"
                    value={c.date}
                    onChange={e => updateRow(c.id, 'date', e.target.value)}
                    className="col-span-2 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                  />
                  <div className="col-span-2 relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
                    <input
                      type="number"
                      min="0"
                      value={c.amount || ''}
                      onChange={e => updateRow(c.id, 'amount', parseFloat(e.target.value) || 0)}
                      className="w-full pl-5 pr-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                      placeholder="0"
                    />
                  </div>
                  <select
                    value={c.type}
                    onChange={e => updateRow(c.id, 'type', e.target.value)}
                    className="col-span-3 px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                  >
                    <option value="cash">Cash / Check / Card</option>
                    <option value="non-cash">Non-Cash (goods)</option>
                    <option value="payroll">Payroll Deduction</option>
                  </select>
                  <button
                    onClick={() => removeRow(c.id)}
                    className="col-span-1 text-red-400 hover:text-red-600 text-sm font-bold text-center"
                  >
                    ✕
                  </button>
                </div>
              ))}

              <div className="flex justify-end pt-1 border-t border-gray-100">
                <span className="text-sm font-semibold text-gray-700">
                  Total: {formatCurrency(total)}
                </span>
              </div>
            </div>
          )}

          <div className="flex gap-2 flex-wrap">
            <button
              onClick={addRow}
              className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              + Add Row
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-3 py-1.5 rounded-lg transition-colors"
            >
              Import CSV
            </button>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleCSV} />
            {contributions.length > 0 && (
              <button
                onClick={() => onChange([])}
                className="text-sm text-gray-400 hover:text-red-500 px-2 py-1.5 transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-2">
            CSV format: organization, date (YYYY-MM-DD), amount, type (cash/non-cash/payroll)
          </p>
        </div>
      )}
    </div>
  );
}
