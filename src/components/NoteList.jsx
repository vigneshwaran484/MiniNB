import { useState, useMemo } from 'react';
import { CATEGORY_COLORS, CATEGORY_ICONS } from './NoteCapture';

const FILTERS = ['all', 'idea', 'task', 'journal', 'reference'];

export default function NoteList({ notes }) {
  const [filter, setFilter] = useState('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return notes;
    return notes.filter((n) => n.category === filter);
  }, [notes, filter]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Filter bar */}
      <div className="px-5 py-3 border-b border-gray-800 flex items-center gap-2 flex-wrap">
        <span className="text-xs text-gray-500 mr-1">Filter:</span>
        {FILTERS.map((f) => (
          <button
            key={f}
            id={`filter-${f}`}
            onClick={() => setFilter(f)}
            className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors ${
              filter === f
                ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                : 'bg-gray-800/50 text-gray-500 border border-transparent hover:text-gray-300 hover:bg-gray-800'
            }`}
          >
            {f === 'all' ? '🗂 All' : `${CATEGORY_ICONS[f]} ${f.charAt(0).toUpperCase() + f.slice(1)}`}
          </button>
        ))}
      </div>

      {/* Notes list */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-600">
            <p className="text-3xl mb-3">🧠</p>
            <p className="text-sm">No notes yet. Start capturing!</p>
          </div>
        ) : (
          filtered.map((note) => <NoteCard key={note.id} note={note} allNotes={notes} />)
        )}
      </div>
    </div>
  );
}

function NoteCard({ note, allNotes }) {
  const date = new Date(note.timestamp);
  const timeStr = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const categoryClass = CATEGORY_COLORS[note.category] || CATEGORY_COLORS.reference;
  const icon = CATEGORY_ICONS[note.category] || '📚';

  // Find related note objects for display
  const relatedEntries = (note.relatedNotes || [])
    .map((r) => {
      const found = allNotes.find((n) => n.id === r.id);
      return found ? { ...r, excerpt: found.text.slice(0, 60) } : null;
    })
    .filter(Boolean);

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 hover:border-gray-700 transition-colors group">
      {/* Header */}
      <div className="flex items-start justify-between mb-2">
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-md border ${categoryClass}`}>
          {icon} {note.category}
        </span>
        <span className="text-xs text-gray-600">{timeStr}</span>
      </div>

      {/* Body */}
      <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap break-words">
        {note.text.length > 200 ? note.text.slice(0, 200) + '...' : note.text}
      </p>

      {/* Tags */}
      {note.tags && note.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {note.tags.map((tag, i) => (
            <span
              key={i}
              className="px-2 py-0.5 bg-gray-800 text-gray-400 text-xs rounded-md border border-gray-700/50"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Related Notes (Addition 4) */}
      {relatedEntries.length > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-800">
          {relatedEntries.map((r, i) => (
            <div key={i} className="text-xs text-gray-500 flex items-start gap-1.5 mb-1">
              <span className="shrink-0">🔗</span>
              <span>
                Related to: <span className="text-gray-400">"{r.excerpt}..."</span>
                {r.reason && <span className="text-gray-600"> — {r.reason}</span>}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
