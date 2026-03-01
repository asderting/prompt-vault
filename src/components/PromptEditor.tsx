import { useAutosave } from '../hooks/useAutosave';
import toast from 'react-hot-toast';

interface Props {
  prompt: any;
}

export default function PromptEditor({ prompt }: Props) {
  const { fields, onChange, onBlur, saveStatus } = useAutosave(prompt.id, {
    title: prompt.title,
    notes: prompt.notes,
    prompt_text: prompt.prompt_text,
  });

  const copyPromptText = () => {
    navigator.clipboard.writeText(fields.prompt_text).then(() => {
      toast.success('Prompt copied', { style: { background: '#1f2937', color: '#f3f4f6' } });
    });
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Save status */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">
          {saveStatus === 'saved' && 'Saved'}
          {saveStatus === 'saving' && 'Saving...'}
          {saveStatus === 'unsaved' && 'Unsaved changes'}
        </span>
      </div>

      {/* Title */}
      <div>
        <label className="block text-xs text-gray-500 mb-1">Title</label>
        <input
          type="text"
          value={fields.title}
          onChange={(e) => onChange('title', e.target.value)}
          onBlur={onBlur}
          placeholder="Prompt title..."
          className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm"
        />
      </div>

      {/* Notes */}
      <div>
        <label className="block text-xs text-gray-500 mb-1">Notes</label>
        <textarea
          value={fields.notes}
          onChange={(e) => onChange('notes', e.target.value)}
          onBlur={onBlur}
          placeholder="Notes..."
          rows={3}
          className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm resize-y"
        />
      </div>

      {/* Prompt Text */}
      <div className="flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs text-gray-500">Prompt Text</label>
          <button
            onClick={copyPromptText}
            className="px-2 py-0.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors"
          >
            Copy
          </button>
        </div>
        <textarea
          value={fields.prompt_text}
          onChange={(e) => onChange('prompt_text', e.target.value)}
          onBlur={onBlur}
          placeholder="Enter your prompt..."
          className="flex-1 w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-600 focus:outline-none focus:border-blue-500 text-sm resize-y min-h-[200px]"
        />
      </div>

      {/* Copy Prompt Button */}
      <button
        onClick={copyPromptText}
        className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium text-sm transition-colors"
      >
        Copy Prompt
      </button>
    </div>
  );
}
