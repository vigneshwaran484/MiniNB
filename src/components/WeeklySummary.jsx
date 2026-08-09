import { useState } from 'react';
import { callGroq } from '../groq';

export default function WeeklySummary({ notes }) {
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getWeekNotes = () => {
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return notes.filter((n) => new Date(n.timestamp).getTime() >= oneWeekAgo);
  };

  const generate = async () => {
    const weekNotes = getWeekNotes();
    if (weekNotes.length === 0) {
      setError('No notes from the last 7 days to summarize.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const notesContext = weekNotes
        .map((n) => {
          const ts = new Date(n.timestamp).toLocaleString();
          return `[${ts}] (${n.category}): ${n.text}`;
        })
        .join('\n---\n');

      const systemPrompt = `Summarize the key themes, topics, and recurring ideas across these notes from the past week in 3-5 concise bullet points. No preamble.
NOTES:
${notesContext}`;

      const result = await callGroq(systemPrompt);
      setSummary(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const weekNoteCount = getWeekNotes().length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-200">Weekly Summary</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {weekNoteCount} note{weekNoteCount !== 1 ? 's' : ''} from the last 7 days
            </p>
          </div>
          <button
            id="weekly-summary-btn"
            onClick={generate}
            disabled={loading || weekNoteCount === 0}
            className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium rounded-lg hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-lg shadow-violet-500/10"
          >
            {loading ? (
              <>
                <span className="spinner border-t-white"></span>
                Summarizing...
              </>
            ) : (
              '📊 Summarize My Week'
            )}
          </button>
        </div>
        {error && (
          <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Summary content */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {!summary ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-600">
            <p className="text-3xl mb-3">📊</p>
            <p className="text-sm">No summary generated yet</p>
            <p className="text-xs mt-1">Click "Summarize My Week" to see themes from your recent notes</p>
          </div>
        ) : (
          <div className="relative">
            {/* Dismiss button */}
            <button
              onClick={() => setSummary('')}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-300 transition-colors"
              title="Dismiss"
            >
              ✕
            </button>

            <div className="bg-gradient-to-br from-violet-500/10 to-indigo-500/10 border border-violet-500/20 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-lg">📊</span>
                <h3 className="text-sm font-semibold text-violet-300">Your Week in Review</h3>
              </div>
              <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                {summary}
              </div>
              <p className="mt-4 text-xs text-gray-600">
                Based on {weekNoteCount} note{weekNoteCount !== 1 ? 's' : ''} from the last 7 days
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
