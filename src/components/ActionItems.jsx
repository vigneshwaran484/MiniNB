import { useState } from 'react';
import { callGroq, parseGroqJSON } from '../groq';
import { loadActionItems, saveActionItems } from '../storage';

export default function ActionItems({ notes }) {
  const [items, setItems] = useState(() => loadActionItems());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const extract = async () => {
    if (notes.length === 0) {
      setError('No notes to extract action items from.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const notesContext = notes
        .map((n) => {
          const ts = new Date(n.timestamp).toLocaleString();
          return `[${ts}]: ${n.text}`;
        })
        .join('\n---\n');

      const systemPrompt = `Scan all the notes below and extract any action items or tasks mentioned. Return ONLY a JSON array like: [{"task": "...", "sourceTimestamp": "..."}]. No explanation, no markdown.
NOTES:
${notesContext}`;

      const raw = await callGroq(systemPrompt);
      const parsed = parseGroqJSON(raw);

      if (Array.isArray(parsed)) {
        const withIds = parsed.map((item, i) => ({
          ...item,
          id: `action-${Date.now()}-${i}`,
          done: false,
        }));
        setItems(withIds);
        saveActionItems(withIds);
      } else {
        setError('Unexpected response format from AI.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleDone = (id) => {
    setItems((prev) => {
      const updated = prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
      saveActionItems(updated);
      return updated;
    });
  };

  const clearCompleted = () => {
    setItems((prev) => {
      const remaining = prev.filter((item) => !item.done);
      saveActionItems(remaining);
      return remaining;
    });
  };

  const completedCount = items.filter((i) => i.done).length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-200">Action Items</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Extract tasks and to-dos from all your notes
            </p>
          </div>
          <button
            id="extract-actions-btn"
            onClick={extract}
            disabled={loading || notes.length === 0}
            className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium rounded-lg hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-lg shadow-violet-500/10"
          >
            {loading ? (
              <>
                <span className="spinner border-t-white"></span>
                Extracting...
              </>
            ) : (
              '🔍 Extract Action Items'
            )}
          </button>
        </div>
        {error && (
          <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Items list */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-600">
            <p className="text-3xl mb-3">✅</p>
            <p className="text-sm">No action items yet</p>
            <p className="text-xs mt-1 text-gray-600">Click "Extract Action Items" to scan your notes</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Progress bar */}
            <div className="mb-4">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                <span>{completedCount}/{items.length} completed</span>
                {completedCount > 0 && (
                  <button
                    onClick={clearCompleted}
                    className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                  >
                    Clear completed
                  </button>
                )}
              </div>
              <div className="h-1 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-500 rounded-full"
                  style={{ width: `${items.length > 0 ? (completedCount / items.length) * 100 : 0}%` }}
                />
              </div>
            </div>

            {items.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-3 p-3 rounded-xl border transition-all cursor-pointer ${
                  item.done
                    ? 'bg-gray-900/30 border-gray-800/50 opacity-60'
                    : 'bg-gray-900/60 border-gray-800 hover:border-gray-700'
                }`}
                onClick={() => toggleDone(item.id)}
              >
                <div
                  className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                    item.done
                      ? 'bg-violet-500 border-violet-500'
                      : 'border-gray-600 hover:border-violet-500'
                  }`}
                >
                  {item.done && (
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${item.done ? 'text-gray-500 line-through' : 'text-gray-200'}`}>
                    {item.task}
                  </p>
                  {item.sourceTimestamp && (
                    <p className="text-xs text-gray-600 mt-1">📎 From note: {item.sourceTimestamp}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
