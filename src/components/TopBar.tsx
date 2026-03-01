import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppStore } from '../stores/useAppStore';
import PNGInfoPanel from './PNGInfoPanel';
import ImportExportModal from './ImportExportModal';

export default function TopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { tileSize, setTileSize, searchQuery, setSearchQuery } = useAppStore();
  const [showPngInfo, setShowPngInfo] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const isHome = location.pathname === '/';
  const isCategory = location.pathname.startsWith('/category/');

  return (
    <>
      <header className="bg-gray-900 border-b border-gray-800 px-4 py-2 flex flex-wrap items-center gap-3 sticky top-0 z-40">
        {/* Navigation */}
        <div className="flex items-center gap-2 min-w-0">
          {!isHome && (
            <button
              onClick={() => navigate(-1)}
              className="p-1.5 rounded hover:bg-gray-700 text-gray-400 hover:text-gray-200 transition-colors"
              title="Back"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <button
            onClick={() => navigate('/')}
            className="text-lg font-semibold text-gray-100 hover:text-white transition-colors truncate"
          >
            Prompt Vault
          </button>
        </div>

        {/* Search (only on category page) */}
        {isCategory && (
          <div className="flex-1 min-w-[120px] max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prompts..."
              className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Resize Slider */}
        <div className="flex items-center gap-2 text-gray-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" />
          </svg>
          <input
            type="range"
            min={150}
            max={450}
            value={tileSize}
            onChange={(e) => setTileSize(Number(e.target.value))}
            className="w-24 accent-blue-500"
          />
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" />
          </svg>
        </div>

        {/* PNG Info button */}
        <button
          onClick={() => setShowPngInfo(true)}
          className="px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-lg text-gray-300 hover:text-white transition-colors"
        >
          PNG Info
        </button>

        {/* Backup button */}
        <button
          onClick={() => setShowBackup(true)}
          className="p-1.5 rounded hover:bg-gray-700 text-gray-400 hover:text-gray-200 transition-colors"
          title="Import / Export"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        </button>
      </header>

      {showPngInfo && <PNGInfoPanel onClose={() => setShowPngInfo(false)} />}
      {showBackup && <ImportExportModal onClose={() => setShowBackup(false)} />}
    </>
  );
}
