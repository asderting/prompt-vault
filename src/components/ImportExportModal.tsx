import { useState, useRef } from 'react';
import { exportBackup, importBackup } from '../api';
import toast from 'react-hot-toast';

interface Props {
  onClose: () => void;
}

export default function ImportExportModal({ onClose }: Props) {
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [confirmImport, setConfirmImport] = useState(false);
  const fileRef = useRef<File | null>(null);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await exportBackup();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'prompt-vault-backup.zip';
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Backup exported', { style: { background: '#1f2937', color: '#f3f4f6' } });
    } catch (err: any) {
      toast.error('Export failed: ' + err.message);
    }
    setExporting(false);
  };

  const handleImportSelect = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.zip';
    input.onchange = (e) => {
      const f = (e.target as HTMLInputElement).files?.[0];
      if (f) {
        fileRef.current = f;
        setConfirmImport(true);
      }
    };
    input.click();
  };

  const handleImportConfirm = async () => {
    if (!fileRef.current) return;
    setImporting(true);
    setConfirmImport(false);
    try {
      const result = await importBackup(fileRef.current);
      toast.success(`Imported ${result.stats.categories} categories, ${result.stats.prompts} prompts, ${result.stats.images} images`, { style: { background: '#1f2937', color: '#f3f4f6' } });
      onClose();
      window.location.reload();
    } catch (err: any) {
      toast.error('Import failed: ' + err.message);
    }
    setImporting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="bg-gray-800 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-semibold text-gray-100 mb-4">Backup</h3>

        <div className="space-y-3">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="w-full py-3 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            {exporting ? 'Exporting...' : 'Export Vault Backup'}
          </button>

          <button
            onClick={handleImportSelect}
            disabled={importing}
            className="w-full py-3 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
          >
            {importing ? 'Importing...' : 'Import Vault Backup'}
          </button>
        </div>

        {confirmImport && (
          <div className="mt-4 p-3 bg-yellow-900/30 border border-yellow-700/50 rounded-lg">
            <p className="text-yellow-300 text-sm mb-3">
              Warning: Import will replace your entire vault. All existing data will be deleted.
            </p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmImport(false)} className="px-3 py-1.5 text-sm bg-gray-700 text-gray-300 rounded-lg">Cancel</button>
              <button onClick={handleImportConfirm} className="px-3 py-1.5 text-sm bg-yellow-600 text-white rounded-lg">Confirm Import</button>
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full mt-4 py-2 text-sm text-gray-500 hover:text-gray-300 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
