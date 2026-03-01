import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { imageThumbUrl, updateCategory, deleteCategory } from '../api';
import DeleteConfirm from './DeleteConfirm';

interface Props {
  category: any;
  tileSize: number;
  onDeleted: () => void;
  onUpdated: () => void;
  dragHandleProps?: any;
}

export default function CategoryTile({ category, tileSize, onDeleted, onUpdated, dragHandleProps }: Props) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const coverId = category.cover_image_id || category.first_image_id;

  useEffect(() => {
    if (editing && inputRef.current) inputRef.current.focus();
  }, [editing]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleRename = async () => {
    if (name.trim()) {
      await updateCategory(category.id, { name: name.trim() });
      onUpdated();
    }
    setEditing(false);
  };

  const handleDelete = async () => {
    await deleteCategory(category.id);
    setConfirmDelete(false);
    onDeleted();
  };

  return (
    <>
      <div
        className="group relative rounded-xl overflow-hidden bg-gray-800 cursor-pointer hover:ring-2 hover:ring-blue-500/50 transition-all"
        style={{ width: tileSize }}
        onClick={() => !editing && navigate(`/category/${category.id}`)}
        {...dragHandleProps}
      >
        {/* Cover Image */}
        <div className="relative bg-gray-900" style={{ minHeight: tileSize * 0.7 }}>
          {coverId ? (
            <img
              src={imageThumbUrl(coverId)}
              alt={category.name}
              className="w-full h-auto object-contain"
              loading="lazy"
            />
          ) : (
            <div className="flex items-center justify-center text-gray-600" style={{ height: tileSize * 0.7 }}>
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}

          {/* Hover menu */}
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity" ref={menuRef}>
            <button
              onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
              className="p-1.5 bg-black/60 hover:bg-black/80 rounded-lg text-white"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-1 w-36 bg-gray-700 rounded-lg shadow-xl py-1 z-10">
                <button
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false); setEditing(true); }}
                  className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-600"
                >
                  Rename
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setMenuOpen(false); setConfirmDelete(true); }}
                  className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-gray-600"
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="p-3">
          {editing ? (
            <input
              ref={inputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={handleRename}
              onKeyDown={(e) => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') setEditing(false); }}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-gray-700 text-gray-100 px-2 py-1 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          ) : (
            <h3 className="text-sm font-medium text-gray-200 truncate">{category.name}</h3>
          )}
          <p className="text-xs text-gray-500 mt-1">{category.prompt_count || 0} prompts</p>
        </div>
      </div>

      {confirmDelete && (
        <DeleteConfirm
          title="Delete Category"
          message={`Delete "${category.name}" and all its prompts and images? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}
