import { useState } from 'react';
import { callGroq, parseGroqJSON } from '../groq';

const CATEGORY_COLORS = {
  idea: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  task: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  journal: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  reference: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
};

const CATEGORY_ICONS = {
  idea: '💡',
  task: '📋',
  journal: '📝',
  reference: '📚',
};

export { CATEGORY_COLORS, CATEGORY_ICONS };

export default function NoteCapture({ onSave, existingNotes, onUpdateNote }) {
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setSaving(true);
    setError('');

    try {
      // Step 1: Auto-tag the note
      const tagPrompt = `Given this note, return ONLY a JSON object: {"tags": ["tag1","tag2"], "category": "one of: idea/task/journal/reference"}. No explanation, no markdown, just the JSON. Note: ${trimmed}`;
      const tagResult = await callGroq(tagPrompt);
      const { tags, category } = parseGroqJSON(tagResult);

      const validCategories = ['idea', 'task', 'journal', 'reference'];
      const safeCategory = validCategories.includes(category) ? category : 'reference';

      const note = {
        id: crypto.randomUUID(),
        text: trimmed,
        tags: Array.isArray(tags) ? tags.slice(0, 5) : [],
        category: safeCategory,
        timestamp: new Date().toISOString(),
        relatedNotes: [],
      };

      onSave(note);
      setText('');

      // Step 2: Find related notes (Priority Addition 4)
      if (existingNotes.length > 0) {
        findRelatedNotes(note, existingNotes, onUpdateNote);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSave();
    }
  };

  return (
    <div className="p-5 border-b border-gray-800">
      <h2 className="text-sm font-semibold text-gray-300 mb-3 flex items-center gap-2">
        <span className="text-base">✏️</span> Capture Note
      </h2>
      <textarea
        id="note-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Write a note, idea, or task..."
        rows={4}
        className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20 resize-none transition-colors"
        disabled={saving}
      />
      <div className="flex items-center justify-between mt-3">
        <span className="text-xs text-gray-600">⌘+Enter to save</span>
        <button
          id="save-note-btn"
          onClick={handleSave}
          disabled={!text.trim() || saving}
          className="px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium rounded-lg hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center gap-2 shadow-lg shadow-violet-500/10"
        >
          {saving ? (
            <>
              <span className="spinner border-t-white"></span>
              Thinking...
            </>
          ) : (
            'Save Note'
          )}
        </button>
      </div>
      {error && (
        <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400">
          {error}
        </div>
      )}
    </div>
  );
}

/**
 * Priority Addition 4: Find related notes via Groq
 */
async function findRelatedNotes(newNote, existingNotes, onUpdateNote) {
  try {
    const existingList = existingNotes
      .slice(0, 20) // Limit to prevent context overflow
      .map((n) => `id: ${n.id} | excerpt: ${n.text.slice(0, 100)}`)
      .join('\n');

    const prompt = `Given this new note and a list of existing notes (id, excerpt), return ONLY a JSON array of related note IDs with a one-line reason: [{"id": "...", "reason": "..."}]. Only include genuinely related notes, return empty array if none. No explanation outside JSON.
NEW NOTE: ${newNote.text}
EXISTING NOTES:
${existingList}`;

    const result = await callGroq(prompt);
    const related = parseGroqJSON(result);

    if (Array.isArray(related) && related.length > 0) {
      // Validate that the IDs actually exist
      const validIds = new Set(existingNotes.map((n) => n.id));
      const validRelated = related.filter((r) => validIds.has(r.id));
      if (validRelated.length > 0) {
        onUpdateNote(newNote.id, { relatedNotes: validRelated });
      }
    }
  } catch {
    // Silently fail — related notes is a nice-to-have
  }
}
