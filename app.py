import streamlit as st
import json
import os
import uuid
from datetime import datetime
from dotenv import load_dotenv
from groq import Groq

# ── Config ────────────────────────────────────────────────────────────────────
load_dotenv()
NOTES_FILE = "notes.json"

st.set_page_config(page_title="MiniNB", layout="wide", page_icon="🧠")

# ── Groq client ──────────────────────────────────────────────────────────────
@st.cache_resource
def get_groq_client():
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        st.error("⚠️ GROQ_API_KEY not found in .env file. Please add it and restart.")
        st.stop()
    return Groq(api_key=api_key)

client = get_groq_client()
MODEL = "llama-3.3-70b-versatile"

# ── Persistence helpers ──────────────────────────────────────────────────────
def load_notes():
    if os.path.exists(NOTES_FILE):
        with open(NOTES_FILE, "r") as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []
    return []

def save_notes(notes):
    with open(NOTES_FILE, "w") as f:
        json.dump(notes, f, indent=2)

# ── Session state init ───────────────────────────────────────────────────────
if "notes" not in st.session_state:
    st.session_state.notes = load_notes()

if "chat_history" not in st.session_state:
    st.session_state.chat_history = []

if "action_items" not in st.session_state:
    st.session_state.action_items = []

# ── Groq helper ──────────────────────────────────────────────────────────────
def groq_chat(system_prompt, user_prompt):
    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
        max_tokens=1024,
    )
    return response.choices[0].message.content.strip()

# ── Auto-tag a note ──────────────────────────────────────────────────────────
def auto_tag(note_text):
    system = (
        'Given this note, return ONLY a JSON object: '
        '{"tags": ["tag1","tag2"], "category": "one of: idea/task/journal/reference"}. '
        'No explanation, no markdown, just the JSON.'
    )
    raw = groq_chat(system, note_text)
    # Strip markdown fences if model wraps output
    raw = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
    try:
        data = json.loads(raw)
        tags = data.get("tags", [])
        category = data.get("category", "reference")
        if category not in ("idea", "task", "journal", "reference"):
            category = "reference"
        return tags, category
    except json.JSONDecodeError:
        return ["untagged"], "reference"

# ── Build context string from all notes ──────────────────────────────────────
def notes_context():
    if not st.session_state.notes:
        return "(No notes saved yet.)"
    lines = []
    for n in st.session_state.notes:
        lines.append(
            f"[{n['timestamp']}] (category: {n['category']}, tags: {', '.join(n['tags'])}) "
            f"{n['text']}"
        )
    return "\n".join(lines)

# ── Category display helpers ─────────────────────────────────────────────────
CATEGORY_EMOJI = {
    "idea": "💡",
    "task": "✅",
    "journal": "📓",
    "reference": "📌",
}

CATEGORY_COLORS = {
    "idea": "#FFD700",
    "task": "#00C853",
    "journal": "#42A5F5",
    "reference": "#AB47BC",
}

# ── Header ────────────────────────────────────────────────────────────────────
st.markdown(
    """
    <h1 style="text-align:center; margin-bottom:0;">🧠 MiniNB — Your Mini Second Brain</h1>
    <p style="text-align:center; color:#888; margin-top:0;">
        AI-powered note capture · Chat with your notes · Action item extraction
    </p>
    <hr>
    """,
    unsafe_allow_html=True,
)

# ── Two-column layout ────────────────────────────────────────────────────────
left_col, right_col = st.columns([1, 1], gap="large")

# ━━━━━━━━━━━━━━━━━━━━━━━━  LEFT COLUMN  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
with left_col:
    # ── Note Capture ─────────────────────────────────────────────────────────
    st.subheader("📝 Capture a Note")
    note_text = st.text_area(
        "Write your thought, idea, task, or reference…",
        height=120,
        key="note_input",
        placeholder="e.g. Read chapter 5 of Designing Data-Intensive Applications by tomorrow",
    )

    if st.button("💾 Save Note", use_container_width=True, type="primary"):
        if note_text.strip():
            with st.spinner("🤖 AI is auto-tagging your note…"):
                tags, category = auto_tag(note_text.strip())

            new_note = {
                "id": str(uuid.uuid4()),
                "text": note_text.strip(),
                "tags": tags,
                "category": category,
                "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            }
            st.session_state.notes.append(new_note)
            save_notes(st.session_state.notes)
            st.success(
                f"Note saved! Category: {CATEGORY_EMOJI.get(category, '')} **{category}** · "
                f"Tags: {', '.join(tags)}"
            )
            st.rerun()
        else:
            st.warning("Please write something before saving.")

    st.divider()

    # ── Note List ────────────────────────────────────────────────────────────
    st.subheader("📚 Your Notes")

    filter_cat = st.selectbox(
        "Filter by category",
        ["All", "idea", "task", "journal", "reference"],
        index=0,
    )

    displayed_notes = sorted(
        st.session_state.notes, key=lambda n: n["timestamp"], reverse=True
    )
    if filter_cat != "All":
        displayed_notes = [n for n in displayed_notes if n["category"] == filter_cat]

    if not displayed_notes:
        st.info("No notes yet. Capture one above! ☝️")
    else:
        st.caption(f"Showing {len(displayed_notes)} note(s)")
        for note in displayed_notes:
            emoji = CATEGORY_EMOJI.get(note["category"], "📄")
            color = CATEGORY_COLORS.get(note["category"], "#888")
            label = f"{emoji} [{note['category'].upper()}]  {note['text'][:60]}…" if len(note["text"]) > 60 else f"{emoji} [{note['category'].upper()}]  {note['text']}"
            with st.expander(label):
                st.markdown(
                    f"<span style='background:{color};color:#fff;padding:2px 8px;"
                    f"border-radius:10px;font-size:0.8em;'>{note['category']}</span>",
                    unsafe_allow_html=True,
                )
                st.write(note["text"])
                st.caption(f"🏷️ Tags: {', '.join(note['tags'])}  ·  🕐 {note['timestamp']}")

                # Delete button per note
                if st.button("🗑️ Delete", key=f"del_{note['id']}"):
                    st.session_state.notes = [
                        n for n in st.session_state.notes if n["id"] != note["id"]
                    ]
                    save_notes(st.session_state.notes)
                    st.rerun()


# ━━━━━━━━━━━━━━━━━━━━━━━━  RIGHT COLUMN  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
with right_col:
    # ── Chat With Your Notes ─────────────────────────────────────────────────
    st.subheader("💬 Chat With Your Notes")

    chat_system_prompt = (
        "You are the user's personal second brain — an AI assistant that only "
        "answers using the notes provided below.\n"
        "Rules:\n"
        "- Only use information from the NOTES section to answer. Do not use outside knowledge.\n"
        "- If the answer isn't in the notes, say 'I don't have that in your notes yet.'\n"
        "- When you answer, mention which note(s) you used (by their timestamp or a short excerpt).\n"
        "- Be concise and direct.\n\n"
        f"NOTES:\n{notes_context()}"
    )

    # Display chat history
    for msg in st.session_state.chat_history:
        with st.chat_message(msg["role"]):
            st.markdown(msg["content"])

    # Chat input
    if user_q := st.chat_input("Ask something about your notes…"):
        # Show user message
        st.session_state.chat_history.append({"role": "user", "content": user_q})
        with st.chat_message("user"):
            st.markdown(user_q)

        # Get AI answer
        with st.chat_message("assistant"):
            with st.spinner("Thinking…"):
                answer = groq_chat(chat_system_prompt, user_q)
            st.markdown(answer)
        st.session_state.chat_history.append({"role": "assistant", "content": answer})

    st.divider()

    # ── Extract Action Items ─────────────────────────────────────────────────
    st.subheader("☑️ Action Items")

    if st.button("🔍 Extract Action Items", use_container_width=True):
        if not st.session_state.notes:
            st.warning("Save some notes first so I can find action items.")
        else:
            action_system = (
                "Scan all the notes below and extract any action items or tasks mentioned. "
                'Return ONLY a JSON array like: [{"task": "...", "sourceTimestamp": "..."}]. '
                "No explanation, no markdown.\n\n"
                f"NOTES:\n{notes_context()}"
            )
            with st.spinner("🔎 Scanning notes for action items…"):
                raw = groq_chat(action_system, "Extract all action items.")
                raw = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()
                try:
                    items = json.loads(raw)
                    if isinstance(items, list):
                        st.session_state.action_items = items
                    else:
                        st.session_state.action_items = []
                        st.error("Unexpected format from AI.")
                except json.JSONDecodeError:
                    st.session_state.action_items = []
                    st.error("Could not parse action items. Try again.")

    if st.session_state.action_items:
        for i, item in enumerate(st.session_state.action_items):
            st.checkbox(
                f"{item.get('task', '—')}  _(from {item.get('sourceTimestamp', 'unknown')})_",
                key=f"action_{i}",
            )
    elif not st.session_state.notes:
        st.caption("Save notes first, then extract action items.")
    else:
        st.caption("Click the button above to scan your notes for tasks.")
