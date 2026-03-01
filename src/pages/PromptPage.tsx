import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  getPrompt,
  uploadImages,
  deleteImage,
  setImageAsCover,
  reorderImages,
} from '../api';
import { useAppStore } from '../stores/useAppStore';
import PromptEditor from '../components/PromptEditor';
import ImageTile from '../components/ImageTile';
import DropZone from '../components/DropZone';
import PresentationMode from '../components/PresentationMode';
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

function SortableImageTile({ image, onSetCover, onDelete, onView }: any) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: image.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <ImageTile image={image} onSetCover={onSetCover} onDelete={onDelete} onView={onView} />
    </div>
  );
}

export default function PromptPage() {
  const { promptId } = useParams<{ promptId: string }>();
  const [prompt, setPrompt] = useState<any>(null);
  const [images, setImages] = useState<any[]>([]);
  const [presentation, setPresentation] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const { tileSize } = useAppStore();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  // Calculate masonry columns based on tile size
  const columnWidth = Math.max(180, tileSize - 20);

  const loadImages = useCallback(async () => {
    if (!promptId) return;
    try {
      const res = await fetch(`/api/prompts/${promptId}/images`);
      if (res.ok) {
        const imgs = await res.json();
        setImages(imgs);
      }
    } catch {}
  }, [promptId]);

  const loadPrompt = useCallback(async () => {
    if (!promptId) return;
    const p = await getPrompt(promptId);
    setPrompt(p);
  }, [promptId]);

  useEffect(() => {
    loadPrompt();
    loadImages();
  }, [loadPrompt, loadImages]);

  const handleDrop = async (files: File[]) => {
    if (!promptId) return;
    try {
      await uploadImages(promptId, files);
      loadImages();
      toast.success(`${files.length} image(s) uploaded`, { style: { background: '#1f2937', color: '#f3f4f6' } });
    } catch (err: any) {
      toast.error('Upload failed: ' + err.message);
    }
  };

  const handleFileSelect = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.onchange = (e) => {
      const files = Array.from((e.target as HTMLInputElement).files || []);
      if (files.length > 0) handleDrop(files);
    };
    input.click();
  };

  const handleSetCover = async (imageId: string) => {
    await setImageAsCover(imageId);
    loadPrompt();
    toast.success('Cover set', { style: { background: '#1f2937', color: '#f3f4f6' } });
  };

  const handleDeleteImage = (image: any) => {
    setDeleteTarget(image);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const deletedImage = deleteTarget;
    setDeleteTarget(null);
    setImages((prev) => prev.filter((i) => i.id !== deletedImage.id));

    const timerRef = setTimeout(async () => {
      await deleteImage(deletedImage.id);
    }, 5000);

    toast(
      (t) => (
        <div className="flex items-center gap-3">
          <span>Image deleted</span>
          <button
            className="px-2 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-500"
            onClick={() => {
              clearTimeout(timerRef);
              toast.dismiss(t.id);
              loadImages();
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
    const oldIndex = images.findIndex((i) => i.id === active.id);
    const newIndex = images.findIndex((i) => i.id === over.id);
    const reordered = [...images];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    setImages(reordered);
    await reorderImages(reordered.map((img, i) => ({ id: img.id, sort_order: i })));
  };

  if (!prompt) {
    return <div className="p-6 text-gray-500">Loading...</div>;
  }

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-48px)]">
      {/* Left: Image Gallery */}
      <DropZone onDrop={handleDrop} className="flex-1 lg:w-3/5 overflow-y-auto p-4">
        {images.length === 0 ? (
          <div
            onClick={handleFileSelect}
            className="h-full min-h-[300px] flex items-center justify-center border-2 border-dashed border-gray-700 rounded-xl cursor-pointer hover:border-gray-500 transition-colors"
          >
            <div className="text-center text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              <p className="text-sm">Drop images here or click to browse</p>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-3 flex justify-end">
              <button
                onClick={handleFileSelect}
                className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors"
              >
                Add Images
              </button>
            </div>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={images.map((i) => i.id)} strategy={rectSortingStrategy}>
                <div style={{ columnWidth: `${columnWidth}px`, columnGap: '12px' }}>
                  {images.map((image, index) => (
                    <SortableImageTile
                      key={image.id}
                      image={image}
                      onSetCover={() => handleSetCover(image.id)}
                      onDelete={() => handleDeleteImage(image)}
                      onView={() => setPresentation(index)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </>
        )}
      </DropZone>

      {/* Right: Editor */}
      <div className="lg:w-2/5 border-t lg:border-t-0 lg:border-l border-gray-800 overflow-y-auto p-4">
        <PromptEditor prompt={prompt} />
      </div>

      {/* Presentation Mode */}
      {presentation !== null && (
        <PresentationMode
          images={images}
          currentIndex={presentation}
          onClose={() => setPresentation(null)}
          onNavigate={(i) => setPresentation(i)}
        />
      )}

      {/* Delete Confirm */}
      {deleteTarget && (
        <DeleteConfirm
          title="Delete Image"
          message="Delete this image?"
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
