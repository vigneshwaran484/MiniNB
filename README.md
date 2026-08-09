# 🧠 MiniNB — AI Personal Knowledge & Productivity Assistant

An AI-powered personal knowledge management app that lets you capture notes, chat with your knowledge base, and extract action items — all powered by Groq's Llama 3.3 70B model.

## Features

### Core Features
1. **Note Capture** — Write a note and the AI auto-generates tags and a category (idea/task/journal/reference). Notes are stored with timestamps and displayed in a filterable sidebar.
2. **Chat With Your Notes (RAG-lite)** — Ask questions about your notes. The AI answers ONLY from your stored notes, citing sources. If the answer isn't in your notes, it tells you honestly.
3. **Extract Action Items** — One-click extraction of all tasks and to-dos across your notes, rendered as an interactive checklist with progress tracking.

### Priority Additions
4. **Related Notes Surfacing** — When saving a new note, the AI identifies related existing notes and shows the connections.
5. **Grounding Indicator** — Each chat response shows a green dot (answer found in notes) or gray dot (not found), so you know when the AI is grounded.
6. **Weekly Summary** — Generate a concise digest of themes and topics from your past week's notes.

## Architecture

- **No backend server, no database** — All notes are persisted in `localStorage`
- **No vector DB** — Since the scale is small (personal notes), all notes are injected directly into the Groq system prompt as context (RAG-lite approach)
- **Frontend-only API calls** — The Groq API is called directly from the browser via `fetch`
- **Stack**: React + Vite + Tailwind CSS v4

## Getting Started

### Prerequisites
- Node.js 18+
- A [Groq API key](https://console.groq.com/) (free tier available)

### Setup
```bash
# 1. Install dependencies
npm install

# 2. Add your Groq API key to .env
#    Edit the .env file and replace 'your_groq_api_key_here' with your actual key
VITE_GROQ_API_KEY=gsk_your_actual_key_here

# 3. Run the dev server
npm run dev
```

The app will be available at `http://localhost:5173`.

## Groq Model
Uses **llama-3.3-70b-versatile** for all AI features — auto-tagging, chat, action items, related notes, and weekly summaries. Temperature is set to 0.3 for consistent, factual responses.

## Project Structure
```
src/
├── main.jsx              # React entry point
├── App.jsx               # Main app layout with two-panel design
├── index.css             # Tailwind CSS + custom styles
├── groq.js               # Groq API client (fetch-based)
├── storage.js            # localStorage persistence
└── components/
    ├── NoteCapture.jsx   # Note input + auto-tagging + related notes
    ├── NoteList.jsx      # Filterable note list with cards
    ├── ChatPanel.jsx     # RAG-lite chat with grounding indicators
    ├── ActionItems.jsx   # Task extraction + checklist
    └── WeeklySummary.jsx # Weekly digest generator
```
