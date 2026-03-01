import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { imageThumbUrl } from '../api';
import { useAppStore } from '../stores/useAppStore';

interface Props {
  prompt: any;
  tileSize: number;
  onAction: (action: string, prompt: any) => void;
  dragHandleProps?: any;
}

export default function PromptTile({ prompt, tileSize, onAction, dragHandleProps }: Props) {
  const navigate = useNavigate();
  const { multiSelectMode, selectedPromptIds, toggleSelectedPrompt } = useAppStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isSelected = selectedPromptIds.has(prompt.id);
  const coverId = prompt.cover_image_id || prompt.first_image_id;

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const handleClick = () => {
    if (multiSelectMode) {
      toggleSelectedPrompt(prompt.id);
    } else {
      navigate(`/prompt/${prompt.id}`);
    }
  };

  return (
    <div
      className={`group relative rounded-xl overflow-hidden bg-gray-800 cursor-pointer transition-all ${
        isSelected ? 'ring-2 ring-blue-500' : 'hover:ring-2 hover:ring-blue-500/50'
      }`}
      style={{ width: tileSize }}
      onClick={handleClick}
      {...dragHandleProps}
    >
      {/* Cover Image */}
      <div className="relative bg-gray-900" style={{ minHeight: tileSize * 0.6 }}>
        {coverId ? (
          <img
            src={imageThumbUrl(coverId)}
            alt={prompt.title}
            className="w-full h-auto object-contain"
            loading="lazy"
          />
        ) : (
          <div className="flex items-center justify-center text-gray-600" style={{ height: tileSize * 0.6 }}>
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        {/* Checkbox (hover or multi-select mode) */}
        <div className={`absolute top-2 left-2 transition-opacity ${multiSelectMode || isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
          <button
            onClick={(e) => { e.stopPropagation(); toggleSelectedPrompt(prompt.id); }}
            className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-colors ${
              isSelected ? 'bg-blue-500 border-blue-500' : 'border-gray-400 bg-black/40 hover:border-blue-400'
            }`}
          >
            {isSelected && (
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
        </div>

        {/* Menu */}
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
            <div className="absolute right-0 mt-1 w-44 bg-gray-700 rounded-lg shadow-xl py-1 z-10">
              <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onAction('copy', prompt); }} className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-600">Copy to Category...</button>
              <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onAction('move', prompt); }} className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-600">Move to Category...</button>
              <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onAction('duplicate', prompt); }} className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-600">Duplicate</button>
              <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onAction('duplicate-images', prompt); }} className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-600">Duplicate with Images</button>
              <hr className="border-gray-600 my-1" />
              <button onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onAction('delete', prompt); }} className="w-full text-left px-3 py-2 text-sm text-red-400 hover:bg-gray-600">Delete</button>
            </div>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="text-sm font-medium text-gray-200 truncate">{prompt.title || 'Untitled'}</h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-gray-500">{prompt.image_count || 0} images</span>
        </div>
        {prompt.notes && (
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{prompt.notes}</p>
        )}
      </div>
    </div>
  );
}
