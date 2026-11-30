'use client';

import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type {
  BookReadingDTO,
  EmployeeDTO,
  ReadingStatus,
  PresentationStatus,
} from '@/types/dashboard';

interface BookModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  employees: EmployeeDTO[];
  initialBook?: BookReadingDTO | null;
}

export default function BookModal({
  open,
  onClose,
  onSaved,
  employees,
  initialBook,
}: BookModalProps) {
  const [employeeName, setEmployeeName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('');
  const [bookTitle, setBookTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [totalPages, setTotalPages] = useState('');
  const [pagesRead, setPagesRead] = useState('');
  const [status, setStatus] = useState<ReadingStatus>('Reading');
  const [presentation, setPresentation] = useState<PresentationStatus>('-');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialBook) {
      setEmployeeName(initialBook.employeeName);
      setEmployeeId(initialBook.employeeId);
      setDepartment(initialBook.department);
      setBookTitle(initialBook.bookTitle);
      setAuthor(initialBook.author);
      setStartDate(initialBook.startDate || new Date().toISOString().slice(0, 10));
      setEndDate(initialBook.endDate || '');
      setTotalPages(initialBook.totalPages ? String(initialBook.totalPages) : '');
      setPagesRead(String(initialBook.pagesRead ?? '0'));
      setStatus(initialBook.status);
      setPresentation(initialBook.presentation);
      setRemarks(initialBook.remarks || '');
    } else {
      setEmployeeName('');
      setEmployeeId('');
      setDepartment('');
      setBookTitle('');
      setAuthor('');
      setStartDate(new Date().toISOString().slice(0, 10));
      setEndDate('');
      setTotalPages('');
      setPagesRead('0');
      setStatus('Reading');
      setPresentation('-');
      setRemarks('');
    }
  }, [open, initialBook]);

  if (!open) return null;

  const handleEmployeeSelect = (name: string) => {
    setEmployeeName(name);
    const match = employees.find(e => e.name.toLowerCase() === name.trim().toLowerCase());
    if (match) {
      setEmployeeId(match.employeeId);
      setDepartment(match.department);
    }
  };

  const handleStatusChange = (newStatus: ReadingStatus) => {
    setStatus(newStatus);
    if (newStatus === 'Completed' && totalPages) {
      setPagesRead(totalPages);
      if (!endDate) setEndDate(new Date().toISOString().slice(0, 10));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employeeName.trim() || !bookTitle.trim()) {
      setError('Employee Name and Book Title are required.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        employeeName: employeeName.trim(),
        employeeId: employeeId.trim(),
        department: department.trim(),
        bookTitle: bookTitle.trim(),
        author: author.trim(),
        startDate: startDate || null,
        endDate: endDate || null,
        totalPages: Number(totalPages) || 0,
        pagesRead: Number(pagesRead) || 0,
        status,
        presentation,
        remarks: remarks.trim(),
      };

      const isEdit = Boolean(initialBook?._id);
      const url = isEdit ? `/api/books/${initialBook!._id}` : '/api/books';
      const method = isEdit ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to save record');
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const pct =
    Number(totalPages) > 0
      ? Math.min(100, Math.round((Number(pagesRead || 0) / Number(totalPages)) * 100))
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {initialBook?._id ? 'Edit Book Reading Entry' : 'Log New Book Reading'}
            </h2>
            <p className="text-xs text-slate-500">
              Changes save to MongoDB and sync live to all connected screens
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto px-5 py-5 pb-safe sm:px-6">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Employee Name *
              </label>
              <input
                list="employee-suggestions"
                value={employeeName}
                onChange={e => handleEmployeeSelect(e.target.value)}
                placeholder="Select or type name"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <datalist id="employee-suggestions">
                {employees.map(emp => (
                  <option key={emp._id} value={emp.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Employee ID
              </label>
              <input
                value={employeeId}
                onChange={e => setEmployeeId(e.target.value)}
                placeholder="e.g. UG00010"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Department
              </label>
              <input
                value={department}
                onChange={e => setDepartment(e.target.value)}
                placeholder="e.g. Legal, Talent"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Book Title *
              </label>
              <input
                value={bookTitle}
                onChange={e => setBookTitle(e.target.value)}
                placeholder="e.g. Zero to One"
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Author
              </label>
              <input
                value={author}
                onChange={e => setAuthor(e.target.value)}
                placeholder="e.g. Peter Thiel"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Total Pages
              </label>
              <input
                type="number"
                min={0}
                value={totalPages}
                onChange={e => setTotalPages(e.target.value)}
                placeholder="250"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Pages Read ({pct}%)
              </label>
              <input
                type="number"
                min={0}
                value={pagesRead}
                onChange={e => setPagesRead(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Status
              </label>
              <select
                value={status}
                onChange={e => handleStatusChange(e.target.value as ReadingStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="Reading">Reading</option>
                <option value="Completed">Completed</option>
                <option value="Dropped">Dropped</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Team Presentation
              </label>
              <select
                value={presentation}
                onChange={e => setPresentation(e.target.value as PresentationStatus)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="-">Pending (-)</option>
                <option value="Done">Done</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Remarks / Key Takeaway
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={e => setRemarks(e.target.value)}
              placeholder="Key takeaway, target finish date, or presentation notes..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving ? 'Saving...' : initialBook?._id ? 'Save Changes' : 'Add Book Log'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
