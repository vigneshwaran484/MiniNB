# 🧠 MiniNB — Your Mini Second Brain

An AI-powered personal knowledge & productivity assistant built with **Streamlit** and **Groq (LLaMA 3.3 70B)**.

Capture notes → AI auto-tags them → Chat with your notes → Extract action items.

---

## Features

| Feature | Description |
|---|---|
| **📝 Note Capture** | Save free-form notes; AI auto-generates tags and category (idea / task / journal / reference) |
| **📚 Note List** | Browse all notes newest-first, filter by category, expand to see details |
| **💬 Chat With Notes** | Ask questions about your notes — AI answers only from your saved notes (RAG-lite) |
| **☑️ Action Items** | One-click extraction of tasks/action items from all your notes |

## Architecture

```
┌─────────────┐     ┌────────────┐     ┌──────────┐
│  Streamlit   │────▶│  Groq API  │     │notes.json│
│  (app.py)    │◀────│ LLaMA 3.3  │     │ (local)  │
└──────┬───────┘     └────────────┘     └─────┬────┘
       │            auto-tag / chat /          │
       └───────── read & write ───────────────┘
```

- **No database** — notes are persisted to a local `notes.json` file
- **No vector search** — all notes are injected directly into the LLM system prompt as context (RAG-lite approach)
- **No auth** — single-user local app

## Quick Start

```bash
# 1. Clone the repo
git clone https://github.com/vigneshwaran484/MiniNB.git
cd MiniNB

# 2. Create a virtual environment (optional but recommended)
python -m venv venv
source venv/bin/activate  # Linux/Mac
# venv\Scripts\activate   # Windows

# 3. Install dependencies
pip install -r requirements.txt

# 4. Add your Groq API key
cp .env.example .env
# Edit .env and set GROQ_API_KEY=gsk_your_key_here

# 5. Run the app
streamlit run app.py
```

The app will open at **http://localhost:8501**.

## Tech Stack

- **Python** + **Streamlit** — UI framework
- **Groq SDK** — LLM inference (model: `llama-3.3-70b-versatile`)
- **python-dotenv** — environment variable management
- **JSON file** — local note persistence

## File Structure

```
├── app.py             # Main application (single file)
├── requirements.txt   # Python dependencies
├── .env.example       # API key template
├── .env               # Your actual API key (git-ignored)
├── notes.json         # Auto-created on first note save (git-ignored)
└── README.md
```

## License

MIT
