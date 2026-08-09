const NOTES_KEY = 'secondbrain_notes';
const ACTION_ITEMS_KEY = 'secondbrain_action_items';

export function loadNotes() {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveNotes(notes) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

export function loadActionItems() {
  try {
    const raw = localStorage.getItem(ACTION_ITEMS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveActionItems(items) {
  localStorage.setItem(ACTION_ITEMS_KEY, JSON.stringify(items));
}
