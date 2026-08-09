import { useState, useRef, useEffect } from 'react';
import { callGroq, parseGroqJSON } from '../groq';

export default function ChatPanel({ notes }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const formatNotesContext = () => {
    if (notes.length === 0) return 'No notes available.';
    return notes
      .map((n) => {
        const ts = new Date(n.timestamp).toLocaleString();
        const tags = n.tags?.length ? ` [tags: ${n.tags.join(', ')}]` : '';
        return `[${ts}]${tags} (${n.category}): ${n.text}`;
      })
      .join('\n---\n');
  };

  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;

    const userMsg = { role: 'user', content: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const systemPrompt = `You are the user's personal MiniNB — an AI assistant that only answers using the notes provided below.
Rules:
- Only use information from the NOTES section to answer. Do not use outside knowledge.
- If the answer isn't in the notes, say "I don't have that in your notes yet."
- When you answer, mention which note(s) you used (by their timestamp or a short excerpt).
- Be concise and direct — this is a quick-recall tool, not an essay generator.
- Return ONLY valid JSON in this shape: {"answer": "...", "grounded": true/false, "sourceNotes": ["timestamp1"]}
- grounded = true only if the answer was actually found in the notes, false if it's an "I don't know" type response.
NOTES:
${formatNotesContext()}`;

      const raw = await callGroq(systemPrompt, q);
      let parsed;
      try {
        parsed = parseGroqJSON(raw);
      } catch {
        // If JSON parsing fails, treat raw text as the answer
        parsed = { answer: raw, grounded: false, sourceNotes: [] };
      }

      const aiMsg = {
        role: 'assistant',
        content: parsed.answer || raw,
        grounded: parsed.grounded ?? false,
        sourceNotes: parsed.sourceNotes || [],
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: `Error: ${err.message}`, grounded: false, sourceNotes: [] },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Chat messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-600">
            <p className="text-4xl mb-3">💬</p>
            <p className="text-sm font-medium text-gray-400">Chat with your notes</p>
            <p className="text-xs mt-1">Ask questions and the AI will answer from your stored knowledge</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-violet-600/20 text-violet-100 border border-violet-500/20'
                  : 'bg-gray-800/60 text-gray-200 border border-gray-700/50'
              }`}
            >
              {/* Grounding indicator (Addition 5) */}
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`w-2 h-2 rounded-full inline-block ${
                      msg.grounded ? 'bg-emerald-400 pulse-dot' : 'bg-gray-500'
                    }`}
                    title={msg.grounded ? 'Grounded — answer from your notes' : 'Not grounded — information not found in notes'}
                  ></span>
                  <span className="text-xs text-gray-500">
                    {msg.grounded ? 'Grounded in your notes' : 'Not in your notes'}
                  </span>
                </div>
              )}

              <p className="whitespace-pre-wrap">{msg.content}</p>

              {/* Source notes */}
              {msg.role === 'assistant' && msg.sourceNotes && msg.sourceNotes.length > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-700/50">
                  <p className="text-xs text-gray-500">
                    📎 Sources: {msg.sourceNotes.join(', ')}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl px-4 py-3 flex items-center gap-2 text-sm text-gray-400">
              <span className="spinner border-t-gray-400"></span>
              Searching your notes...
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-800 px-6 py-4">
        <div className="flex gap-3 items-end">
          <textarea
            ref={inputRef}
            id="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your notes..."
            rows={1}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-violet-500/50 focus:ring-1 focus:ring-violet-500/20 resize-none transition-colors"
            disabled={loading}
          />
          <button
            id="chat-send-btn"
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="px-4 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-medium rounded-xl hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-violet-500/10"
          >
            Send
          </button>
        </div>
        {notes.length === 0 && (
          <p className="text-xs text-amber-500/70 mt-2">⚠ No notes yet — save some notes first to chat with them</p>
        )}
      </div>
    </div>
  );
}
