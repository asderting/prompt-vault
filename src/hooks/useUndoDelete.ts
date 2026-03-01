import { useCallback, useRef } from 'react';
import toast from 'react-hot-toast';

interface UndoOptions<T> {
  onDelete: () => Promise<any>;
  onRestore: (data: T) => Promise<any>;
  label: string;
}

export function useUndoDelete<T>() {
  const pendingRef = useRef<ReturnType<typeof setTimeout>>();

  const performDelete = useCallback(
    (data: T, options: UndoOptions<T>) => {
      return new Promise<boolean>((resolve) => {
        // Immediately remove from UI (caller handles this)
        const toastId = toast(
          (t) => (
            <div className="flex items-center gap-3">
              <span>{options.label}</span>
              <button
                className="px-2 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-500"
                onClick={() => {
                  if (pendingRef.current) clearTimeout(pendingRef.current);
                  toast.dismiss(t.id);
                  options.onRestore(data).then(() => resolve(false));
                }}
              >
                Undo
              </button>
            </div>
          ),
          { duration: 5000, style: { background: '#1f2937', color: '#f3f4f6' } },
        );

        pendingRef.current = setTimeout(async () => {
          try {
            await options.onDelete();
          } catch {}
          resolve(true);
        }, 5000);
      });
    },
    [],
  );

  return { performDelete };
}
