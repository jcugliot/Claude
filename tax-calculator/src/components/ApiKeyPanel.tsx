import { useState, useEffect } from 'react';

interface Props {
  onKeyChange: (key: string) => void;
}

export default function ApiKeyPanel({ onKeyChange }: Props) {
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('anthropic_api_key') || '';
    setKey(stored);
    onKeyChange(stored);
  }, [onKeyChange]);

  function handleSave() {
    localStorage.setItem('anthropic_api_key', key.trim());
    onKeyChange(key.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleClear() {
    localStorage.removeItem('anthropic_api_key');
    setKey('');
    onKeyChange('');
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-sm font-semibold text-gray-800">Anthropic API Key</h3>
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
              Required for document parsing
            </span>
          </div>
          <p className="text-xs text-gray-500 mb-3">
            Your key is stored only in your browser's localStorage and is sent directly to the
            Anthropic API — never to any other server.
            Document parsing uses <strong>claude-haiku-4-5</strong> (~$0.001–0.003 per document).
          </p>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={visible ? 'text' : 'password'}
                value={key}
                onChange={e => setKey(e.target.value)}
                placeholder="sk-ant-..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setVisible(v => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600"
              >
                {visible ? 'Hide' : 'Show'}
              </button>
            </div>
            <button
              onClick={handleSave}
              className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-4 py-2 rounded-md transition-colors"
            >
              {saved ? 'Saved ✓' : 'Save'}
            </button>
            {key && (
              <button
                onClick={handleClear}
                className="bg-gray-200 hover:bg-gray-300 text-gray-700 text-sm px-3 py-2 rounded-md transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
