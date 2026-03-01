import { create } from 'zustand';

interface DraftData {
  title: string;
  notes: string;
  prompt_text: string;
}

interface DraftState {
  getDraft: (promptId: string) => DraftData | null;
  setDraft: (promptId: string, data: DraftData) => void;
  clearDraft: (promptId: string) => void;
}

const DRAFT_PREFIX = 'pv_draft_';

export const useDraftStore = create<DraftState>(() => ({
  getDraft: (promptId: string) => {
    try {
      const raw = localStorage.getItem(`${DRAFT_PREFIX}${promptId}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setDraft: (promptId: string, data: DraftData) => {
    try {
      localStorage.setItem(`${DRAFT_PREFIX}${promptId}`, JSON.stringify(data));
    } catch {}
  },
  clearDraft: (promptId: string) => {
    try {
      localStorage.removeItem(`${DRAFT_PREFIX}${promptId}`);
    } catch {}
  },
}));
