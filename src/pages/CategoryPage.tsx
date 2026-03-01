import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getCategoryPrompts,
  createPrompt,
  deletePrompt,
  copyPrompt,
  movePrompt,
  duplicatePrompt,
  bulkAction,
  reorderPrompts,
  getCategories,
  updateCategory,
} from '../api';
import { useAppStore } from '../stores/useAppStore';
import PromptTile from '../components/PromptTile';
import MultiSelectBar from '../components/MultiSelectBar';
import CategoryPicker from '../components/CategoryPicker';
import DeleteConfirm from '../components/DeleteConfirm';
import toast from 'react-hot-toast';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  rectSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function SortablePromptTile({ prompt, tileSize, onAction }: any) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: prompt.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <PromptTile prompt={prompt} tileSize={tileSize} onAction={onAction} />
    </div>
  );
}

export default function CategoryPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();
  const [prompts, setPrompts] = useState<any[]>([]);
  const [category, setCategory] = useState<any>(null);
  const { tileSize, searchQuery, selectedPromptIds, clearSelection } = useAppStore();
  const [pickerMode, setPickerMode] = useState<'copy' | 'move' | 'bulk-copy' | 'bulk-move' | null>(null);
  const [actionPrompt, setActionPrompt] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const load = useCallback(() => {
    if (!categoryId) return;
    getCategoryPrompts(categoryId).then(setPrompts);
    getCategories().then((cats: any[]) => {
      const cat = cats.find((c: any) => c.id === categoryId);
      setCategory(cat);
    });
  }, [categoryId]);

  useEffect(() => {
    load();
    clearSelection();
    return () => clearSelection();
  }, [load, clearSelection]);

  const filtered = useMemo(() => {
    if (!searchQuery) return prompts;
    const q = searchQuery.toLowerCase();
    return prompts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q) ||
        p.prompt_text.toLowerCase().includes(q),
    );
  }, [prompts, searchQuery]);

  const handleCreate = async () => {
    const p = await createPrompt({ category_id: categoryId! });
    navigate(`/prompt/${p.id}`);
  };

  const handleAction = async (action: string, prompt: any) => {
    if (action === 'delete') {
      setDeleteTarget(prompt);
    } else if (action === 'copy') {
      setActionPrompt(prompt);
      setPickerMode('copy');
    } else if (action === 'move') {
      setActionPrompt(prompt);
      setPickerMode('move');
    } else if (action === 'duplicate') {
      await duplicatePrompt(prompt.id, false);
      load();
      toast.success('Prompt duplicated', { style: { background: '#1f2937', color: '#f3f4f6' } });
    } else if (action === 'duplicate-images') {
      await duplicatePrompt(prompt.id, true);
      load();
      toast.success('Prompt duplicated with images', { style: { background: '#1f2937', color: '#f3f4f6' } });
    }
  };

  const handlePickerSelect = async (targetCategoryId: string) => {
    if (pickerMode === 'copy' && actionPrompt) {
      await copyPrompt(actionPrompt.id, targetCategoryId);
      toast.success('Prompt copied', { style: { background: '#1f2937', color: '#f3f4f6' } });
    } else if (pickerMode === 'move' && actionPrompt) {
      await movePrompt(actionPrompt.id, targetCategoryId);
      toast.success('Prompt moved', { style: { background: '#1f2937', color: '#f3f4f6' } });
      load();
    } else if (pickerMode === 'bulk-copy') {
      await bulkAction('copy', Array.from(selectedPromptIds), targetCategoryId);
      clearSelection();
      toast.success('Prompts copied', { style: { background: '#1f2937', color: '#f3f4f6' } });
    } else if (pickerMode === 'bulk-move') {
      await bulkAction('move', Array.from(selectedPromptIds), targetCategoryId);
      clearSelection();
      load();
      toast.success('Prompts moved', { style: { background: '#1f2937', color: '#f3f4f6' } });
    }
    setPickerMode(null);
    setActionPrompt(null);
  };

  const handleDeleteConfirm = async () => {
    if (deleteTarget) {
      // Optimistic: remove from list
      setPrompts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      const deletedPrompt = deleteTarget;
      setDeleteTarget(null);

      // Delayed delete with undo
      const toastId = toast(
        (t) => (
          <div className="flex items-center gap-3">
            <span>Deleted "{deletedPrompt.title || 'Untitled'}"</span>
            <button
              className="px-2 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-500"
              onClick={() => {
                clearTimeout(timerRef);
                toast.dismiss(t.id);
                load(); // reload to restore
              }}
            >
              Undo
            </button>
          </div>
        ),
        { duration: 5000, style: { background: '#1f2937', color: '#f3f4f6' } },
      );

      const timerRef = setTimeout(async () => {
        await deletePrompt(deletedPrompt.id);
      }, 5000);
    }
  };

  const handleBulkDelete = () => {
    const count = selectedPromptIds.size;
    if (count === 0) return;
    const ids = Array.from(selectedPromptIds);
    setPrompts((prev) => prev.filter((p) => !selectedPromptIds.has(p.id)));
    clearSelection();

    const timerRef = setTimeout(async () => {
      await bulkAction('delete', ids);
    }, 5000);

    toast(
      (t) => (
        <div className="flex items-center gap-3">
          <span>Deleted {count} prompts</span>
          <button
            className="px-2 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-500"
            onClick={() => {
              clearTimeout(timerRef);
              toast.dismiss(t.id);
              load();
            }}
          >
            Undo
          </button>
        </div>
      ),
      { duration: 5000, style: { background: '#1f2937', color: '#f3f4f6' } },
    );
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = prompts.findIndex((p) => p.id === active.id);
    const newIndex = prompts.findIndex((p) => p.id === over.id);
    const reordered = [...prompts];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    setPrompts(reordered);
    await reorderPrompts(reordered.map((p, i) => ({ id: p.id, sort_order: i })));
  };

  return (
    <div className="p-6">
      {category && (
        <div className="mb-4">
          <h2 className="text-xl font-semibold text-gray-200">{category.name}</h2>
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={filtered.map((p) => p.id)} strategy={rectSortingStrategy}>
          <div className="flex flex-wrap gap-5">
            {filtered.map((prompt) => (
              <SortablePromptTile
                key={prompt.id}
                prompt={prompt}
                tileSize={tileSize}
                onAction={handleAction}
              />
            ))}

            {/* Add prompt button */}
            <div
              onClick={handleCreate}
              className="flex items-center justify-center rounded-xl border-2 border-dashed border-gray-700 hover:border-gray-500 cursor-pointer transition-colors"
              style={{ width: tileSize, height: tileSize * 0.7 }}
            >
              <div className="text-center text-gray-500 hover:text-gray-300">
                <svg className="w-8 h-8 mx-auto mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-sm">Add Prompt</span>
              </div>
            </div>
          </div>
        </SortableContext>
      </DndContext>

      <MultiSelectBar
        onCopy={() => setPickerMode('bulk-copy')}
        onMove={() => setPickerMode('bulk-move')}
        onDelete={handleBulkDelete}
      />

      {pickerMode && (
        <CategoryPicker
          title={pickerMode.includes('copy') ? 'Copy to Category' : 'Move to Category'}
          excludeCategoryId={categoryId}
          onSelect={handlePickerSelect}
          onCancel={() => { setPickerMode(null); setActionPrompt(null); }}
        />
      )}

      {deleteTarget && (
        <DeleteConfirm
          title="Delete Prompt"
          message={`Delete "${deleteTarget.title || 'Untitled'}" and all its images?`}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
