import { create } from 'zustand';

interface AppState {
  tileSize: number;
  setTileSize: (size: number) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  multiSelectMode: boolean;
  setMultiSelectMode: (on: boolean) => void;
  selectedPromptIds: Set<string>;
  toggleSelectedPrompt: (id: string) => void;
  clearSelection: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  tileSize: 250,
  setTileSize: (size) => set({ tileSize: size }),
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),
  multiSelectMode: false,
  setMultiSelectMode: (on) => set({ multiSelectMode: on, selectedPromptIds: on ? new Set() : new Set() }),
  selectedPromptIds: new Set(),
  toggleSelectedPrompt: (id) =>
    set((state) => {
      const next = new Set(state.selectedPromptIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedPromptIds: next, multiSelectMode: true };
    }),
  clearSelection: () => set({ selectedPromptIds: new Set(), multiSelectMode: false }),
}));
