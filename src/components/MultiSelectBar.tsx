import { useAppStore } from '../stores/useAppStore';

interface Props {
  onCopy: () => void;
  onMove: () => void;
  onDelete: () => void;
}

export default function MultiSelectBar({ onCopy, onMove, onDelete }: Props) {
  const { selectedPromptIds, clearSelection } = useAppStore();
  const count = selectedPromptIds.size;

  if (count === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl px-5 py-3 flex items-center gap-4">
      <span className="text-sm text-gray-300">{count} selected</span>
      <button onClick={onCopy} className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors">
        Copy to...
      </button>
      <button onClick={onMove} className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors">
        Move to...
      </button>
      <button onClick={onDelete} className="px-3 py-1.5 text-sm bg-red-600/80 hover:bg-red-600 text-white rounded-lg transition-colors">
        Delete
      </button>
      <button onClick={clearSelection} className="p-1 text-gray-400 hover:text-white transition-colors">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
