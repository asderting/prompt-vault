import { useState, useCallback } from 'react';
import { extractPngInfo, createPromptFromPng, getCategories } from '../api';
import toast from 'react-hot-toast';
import DropZone from './DropZone';

interface Props {
  onClose: () => void;
  defaultCategoryId?: string;
}

export default function PNGInfoPanel({ onClose, defaultCategoryId }: Props) {
  const [metadata, setMetadata] = useState<any>(null);
  const [filename, setFilename] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(defaultCategoryId || '');

  const handleFiles = useCallback(async (files: File[]) => {
    const pngFile = files[0];
    if (!pngFile) return;
    setFile(pngFile);
    setFilename(pngFile.name);
    setLoading(true);
    try {
      const result = await extractPngInfo(pngFile);
      setMetadata(result);
      const cats = await getCategories();
      setCategories(cats);
      if (!selectedCategoryId && cats.length > 0) setSelectedCategoryId(cats[0].id);
    } catch (err: any) {
      toast.error(err.message);
    }
    setLoading(false);
  }, [selectedCategoryId]);

  const handleCreatePrompt = async () => {
    if (!file || !selectedCategoryId) return;
    try {
      const result = await createPromptFromPng(file, selectedCategoryId);
      toast.success(`Created prompt: ${result.prompt.title}`, { style: { background: '#1f2937', color: '#f3f4f6' } });
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const copyExtractedPrompt = () => {
    const text = metadata?.parsed?.positive || metadata?.raw || '';
    navigator.clipboard.writeText(text);
    toast.success('Prompt copied', { style: { background: '#1f2937', color: '#f3f4f6' } });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="bg-gray-800 rounded-xl w-full max-w-2xl mx-4 max-h-[85vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-gray-800 p-4 border-b border-gray-700 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-100">PNG Info</h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-white">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4">
          {/* Drop zone */}
          <DropZone onDrop={handleFiles}>
            <div
              className="border-2 border-dashed border-gray-600 rounded-xl p-8 text-center cursor-pointer hover:border-gray-500 transition-colors"
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/png';
                input.onchange = (e) => {
                  const f = (e.target as HTMLInputElement).files;
                  if (f) handleFiles(Array.from(f));
                };
                input.click();
              }}
            >
              <svg className="w-10 h-10 mx-auto text-gray-500 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
              <p className="text-gray-400 text-sm">Drop a PNG here or click to browse</p>
            </div>
          </DropZone>

          {loading && <p className="text-gray-400 text-sm mt-4">Extracting metadata...</p>}

          {metadata && (
            <div className="mt-6 space-y-4">
              <p className="text-xs text-gray-500">{filename}</p>

              {metadata.parsed ? (
                <>
                  {/* Positive Prompt */}
                  {metadata.parsed.positive && (
                    <div>
                      <h4 className="text-xs text-gray-500 mb-1">Positive Prompt</h4>
                      <p className="text-sm text-gray-200 bg-gray-900 rounded-lg p-3 whitespace-pre-wrap">{metadata.parsed.positive}</p>
                    </div>
                  )}

                  {/* Negative Prompt */}
                  {metadata.parsed.negative && (
                    <div>
                      <h4 className="text-xs text-gray-500 mb-1">Negative Prompt</h4>
                      <p className="text-sm text-gray-300 bg-gray-900 rounded-lg p-3 whitespace-pre-wrap">{metadata.parsed.negative}</p>
                    </div>
                  )}

                  {/* Settings */}
                  {metadata.parsed.settings && Object.keys(metadata.parsed.settings).length > 0 && (
                    <div>
                      <h4 className="text-xs text-gray-500 mb-1">Settings</h4>
                      <div className="bg-gray-900 rounded-lg p-3 grid grid-cols-2 gap-2">
                        {Object.entries(metadata.parsed.settings).map(([key, value]) => (
                          <div key={key}>
                            <span className="text-xs text-gray-500">{key}: </span>
                            <span className="text-xs text-gray-300">{value as string}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : metadata.raw ? (
                <div>
                  <h4 className="text-xs text-gray-500 mb-1">Raw Metadata</h4>
                  <p className="text-sm text-gray-200 bg-gray-900 rounded-lg p-3 whitespace-pre-wrap">{metadata.raw}</p>
                </div>
              ) : (
                <p className="text-gray-400 text-sm">No embedded prompt found.</p>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                {(metadata.parsed?.positive || metadata.raw) && (
                  <button
                    onClick={copyExtractedPrompt}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg text-sm transition-colors"
                  >
                    Copy Extracted Prompt
                  </button>
                )}
                <div className="flex-1" />
                <select
                  value={selectedCategoryId}
                  onChange={(e) => setSelectedCategoryId(e.target.value)}
                  className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-sm text-gray-200"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <button
                  onClick={handleCreatePrompt}
                  disabled={!selectedCategoryId}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 disabled:text-gray-400 text-white rounded-lg text-sm transition-colors"
                >
                  Create Prompt From PNG
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
