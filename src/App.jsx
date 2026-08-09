import { useState, useEffect } from 'react';
import { loadNotes, saveNotes } from './storage';
import NoteCapture from './components/NoteCapture';
import NoteList from './components/NoteList';
import ChatPanel from './components/ChatPanel';
import ActionItems from './components/ActionItems';
import WeeklySummary from './components/WeeklySummary';

export default function App() {
  const [notes, setNotes] = useState(() => loadNotes());
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'actions'

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  const addNote = (note) => {
    setNotes((prev) => [note, ...prev]);
  };

  const updateNote = (id, updates) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates } : n)));
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-[1600px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-violet-500/20">
              SB
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white tracking-tight">MiniNB</h1>
              <p className="text-xs text-gray-500">AI Knowledge Assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 pulse-dot"></span>
            {notes.length} note{notes.length !== 1 ? 's' : ''} stored
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 max-w-[1600px] mx-auto w-full grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-0 lg:gap-0">
        {/* Left Panel — Notes */}
        <div className="border-r border-gray-800 flex flex-col h-[calc(100vh-73px)] overflow-hidden">
          <NoteCapture onSave={addNote} existingNotes={notes} onUpdateNote={updateNote} />
          <NoteList notes={notes} />
        </div>

        {/* Right Panel — Chat / Actions */}
        <div className="flex flex-col h-[calc(100vh-73px)] overflow-hidden">
          {/* Tabs */}
          <div className="border-b border-gray-800 px-6 pt-3 flex gap-1">
            <button
              id="tab-chat"
              onClick={() => setActiveTab('chat')}
              className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'chat'
                  ? 'bg-gray-800/60 text-white border-b-2 border-violet-500'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/30'
              }`}
            >
              💬 Chat with Notes
            </button>
            <button
              id="tab-actions"
              onClick={() => setActiveTab('actions')}
              className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'actions'
                  ? 'bg-gray-800/60 text-white border-b-2 border-violet-500'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/30'
              }`}
            >
              ✅ Action Items
            </button>
            <button
              id="tab-summary"
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2.5 text-sm font-medium rounded-t-lg transition-colors ${
                activeTab === 'summary'
                  ? 'bg-gray-800/60 text-white border-b-2 border-violet-500'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/30'
              }`}
            >
              📊 Weekly Summary
            </button>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'chat' && <ChatPanel notes={notes} />}
            {activeTab === 'actions' && <ActionItems notes={notes} />}
            {activeTab === 'summary' && <WeeklySummary notes={notes} />}
          </div>
        </div>
      </main>
    </div>
  );
}
