import { useEffect, useState } from 'react';
import { getCategories } from '../api';

interface Props {
  title: string;
  excludeCategoryId?: string;
  onSelect: (categoryId: string) => void;
  onCancel: () => void;
}

export default function CategoryPicker({ title, excludeCategoryId, onSelect, onCancel }: Props) {
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    getCategories().then(setCategories);
  }, []);

  const filtered = categories.filter((c) => c.id !== excludeCategoryId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onCancel}>
      <div className="bg-gray-800 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-gray-100 mb-4">{title}</h3>
        {filtered.length === 0 ? (
          <p className="text-gray-400 text-sm">No other categories available.</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {filtered.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelect(cat.id)}
                className="w-full text-left px-4 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-gray-200 transition-colors"
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
        <div className="mt-4 flex justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
