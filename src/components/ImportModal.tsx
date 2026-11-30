'use client';

import React, { useState } from 'react';
import { X, Upload, Download, RotateCcw, FileSpreadsheet } from 'lucide-react';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onSynced: (msg: string) => void;
}

export default function ImportModal({ open, onClose, onSynced }: ImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleImport = async () => {
    if (!file) {
      setError('Please select an Excel (.xlsx) file first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('mode', mode);
      const res = await fetch('/api/excel/import', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');
      onSynced(`Imported ${data.importedBooks} books & ${data.importedEmployees} employees.`);
      setFile(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!confirm('Reset MongoDB to the original UrbanGaon Excel dataset (15 employees, 35 books)?')) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      if (!res.ok) throw new Error('Reset failed');
      onSynced('Database restored to original UrbanGaon Excel dataset.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Excel Sync & Data Management
              </h2>
              <p className="text-xs text-slate-500">
                Import updated Excel sheets or export live MongoDB MIS reports
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5 pb-safe sm:px-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Export */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Export Live MIS Workbook (.xlsx)
                </h3>
                <p className="text-xs text-slate-500">
                  Downloads both Form Responses & MIS Dashboard tabs directly from MongoDB
                </p>
              </div>
              <a
                href="/api/excel/export"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <Download className="h-3.5 w-3.5" />
                Download .xlsx
              </a>
            </div>
          </div>

          {/* Import */}
          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Import Excel Workbook (.xlsx)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload your UrbanGaon reading log Excel file to bulk sync records into MongoDB.
            </p>

            <div className="mt-3 space-y-3">
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={e => setFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-medium file:text-slate-700 hover:file:bg-slate-200"
              />

              <div className="flex items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 text-slate-700">
                  <input
                    type="radio"
                    checked={mode === 'merge'}
                    onChange={() => setMode('merge')}
                  />
                  Merge / Upsert (recommended)
                </label>
                <label className="flex items-center gap-1.5 text-slate-700">
                  <input
                    type="radio"
                    checked={mode === 'replace'}
                    onChange={() => setMode('replace')}
                  />
                  Replace all existing data
                </label>
              </div>

              <button
                type="button"
                disabled={busy || !file}
                onClick={handleImport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {busy ? 'Importing...' : 'Import to MongoDB'}
              </button>
            </div>
          </div>

          {/* Reset */}
          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <span className="text-xs text-slate-500">
              Restore baseline spreadsheet records
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Baseline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
