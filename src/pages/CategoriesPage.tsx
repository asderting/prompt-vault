import { useEffect, useState, useCallback } from 'react';
import { getCategories, createCategory, reorderCategories } from '../api';
import { useAppStore } from '../stores/useAppStore';
import CategoryTile from '../components/CategoryTile';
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

function SortableCategoryTile({ category, tileSize, onDeleted, onUpdated }: any) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: category.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <CategoryTile
        category={category}
        tileSize={tileSize}
        onDeleted={onDeleted}
        onUpdated={onUpdated}
      />
    </div>
  );
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const { tileSize } = useAppStore();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const load = useCallback(() => {
    getCategories().then(setCategories);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    await createCategory('New Category');
    load();
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = categories.findIndex((c) => c.id === active.id);
    const newIndex = categories.findIndex((c) => c.id === over.id);
    const reordered = [...categories];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    setCategories(reordered);

    await reorderCategories(reordered.map((c, i) => ({ id: c.id, sort_order: i })));
  };

  return (
    <div className="p-6">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={categories.map((c) => c.id)} strategy={rectSortingStrategy}>
          <div className="flex flex-wrap gap-5">
            {categories.map((cat) => (
              <SortableCategoryTile
                key={cat.id}
                category={cat}
                tileSize={tileSize}
                onDeleted={load}
                onUpdated={load}
              />
            ))}

            {/* Add category button */}
            <div
              onClick={handleCreate}
              className="flex items-center justify-center rounded-xl border-2 border-dashed border-gray-700 hover:border-gray-500 cursor-pointer transition-colors"
              style={{ width: tileSize, height: tileSize * 0.8 }}
            >
              <div className="text-center text-gray-500 hover:text-gray-300">
                <svg className="w-10 h-10 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-sm">Add Category</span>
              </div>
            </div>
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
