'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Users,
  FileText,
  Presentation,
  Plus,
  Search,
  FileSpreadsheet,
  Pencil,
  Trash2,
  LayoutDashboard,
  ListChecks,
  UserCheck,
  RefreshCw,
  ArrowUpDown,
  Menu,
  X,
  Check,
} from 'lucide-react';
import OverviewCharts from '@/components/OverviewCharts';
import BookModal from '@/components/BookModal';
import EmployeeModal from '@/components/EmployeeModal';
import ImportModal from '@/components/ImportModal';
import type {
  DashboardPayload,
  BookReadingDTO,
  EmployeeDTO,
  ReadingStatus,
} from '@/types/dashboard';

type NavTab = 'overview' | 'log' | 'employees';

interface DashboardClientProps {
  initialData: DashboardPayload;
}

export default function DashboardClient({ initialData }: DashboardClientProps) {
  const [data, setData] = useState<DashboardPayload>(initialData);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Real-time connection state
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Filters for Book Log
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [employeeFilter, setEmployeeFilter] = useState<string>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [presFilter, setPresFilter] = useState<string>('ALL');

  // Sort for Employee Summary
  const [empSortKey, setEmpSortKey] = useState<'totalBooks' | 'completed' | 'totalPagesRead' | 'employeeName'>('totalBooks');
  const [empSortDir, setEmpSortDir] = useState<'asc' | 'desc'>('desc');

  // Modals
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<BookReadingDTO | null>(null);
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeDTO | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Inline page editor
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlinePagesVal, setInlinePagesVal] = useState<string>('');

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchDashboard = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' });
      if (res.ok) {
        const next: DashboardPayload = await res.json();
        setData(next);
      }
    } catch (err) {
      console.error('Dashboard fetch failed:', err);
    } finally {
      if (!silent) setRefreshing(false);
    }
  }, []);

  // Real-time SSE subscription + cross-tab BroadcastChannel
  useEffect(() => {
    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closed = false;

    const connect = () => {
      if (closed) return;
      es = new EventSource('/api/stream');

      es.addEventListener('sync', event => {
        try {
          const payload = JSON.parse(event.data);
          fetchDashboard(true);
          if (payload?.summary) {
            showToast(`Live Sync: ${payload.summary}`);
          }
        } catch {
          fetchDashboard(true);
        }
      });

      es.onerror = () => {
        es?.close();
        if (!closed) {
          reconnectTimer = setTimeout(connect, 3000);
        }
      };
    };

    connect();

    let bc: BroadcastChannel | null = null;
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      bc = new BroadcastChannel('urbangaon-reading-sync');
      bc.onmessage = () => fetchDashboard(true);
    }

    // Cross-instance real-time sync heartbeat (ensures live sync across Vercel serverless instances)
    const pollTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        fetchDashboard(true);
      }
    }, 5000);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchDashboard(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      closed = true;
      es?.close();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      bc?.close();
    };
  }, [fetchDashboard, showToast]);

  const notifyLocalMutation = useCallback(() => {
    fetchDashboard(true);
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const bc = new BroadcastChannel('urbangaon-reading-sync');
      bc.postMessage({ type: 'refresh', ts: Date.now() });
      bc.close();
    }
  }, [fetchDashboard]);

  // Quick inline mutations
  const handleQuickStatusChange = async (book: BookReadingDTO, newStatus: ReadingStatus) => {
    try {
      const body: Record<string, unknown> = { status: newStatus };
      if (newStatus === 'Completed' && book.totalPages > 0) {
        body.pagesRead = book.totalPages;
        if (!book.endDate) body.endDate = new Date().toISOString().slice(0, 10);
      }
      const res = await fetch(`/api/books/${book._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) notifyLocalMutation();
    } catch (err) {
      console.error(err);
    }
  };

  const handleTogglePresentation = async (book: BookReadingDTO) => {
    const next = book.presentation === 'Done' ? '-' : 'Done';
    try {
      const res = await fetch(`/api/books/${book._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ presentation: next }),
      });
      if (res.ok) notifyLocalMutation();
    } catch (err) {
      console.error(err);
    }
  };

  const handleInlinePagesSave = async (book: BookReadingDTO) => {
    const num = Math.max(0, Number(inlinePagesVal) || 0);
    setInlineEditId(null);
    if (num === book.pagesRead) return;
    try {
      const body: Record<string, unknown> = { pagesRead: num };
      if (book.totalPages > 0 && num >= book.totalPages) {
        body.status = 'Completed';
        body.pagesRead = book.totalPages;
      }
      const res = await fetch(`/api/books/${book._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) notifyLocalMutation();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteBook = async (book: BookReadingDTO) => {
    if (!confirm(`Delete "${book.bookTitle}" (${book.employeeName})?`)) return;
    try {
      const res = await fetch(`/api/books/${book._id}`, { method: 'DELETE' });
      if (res.ok) notifyLocalMutation();
    } catch (err) {
      console.error(err);
    }
  };

  const departments = useMemo(() => {
    const set = new Set<string>();
    data.books.forEach(b => b.department && set.add(b.department));
    data.employees.forEach(e => e.department && set.add(e.department));
    return [...set].sort();
  }, [data.books, data.employees]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.books.filter(b => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (employeeFilter !== 'ALL' && b.employeeName !== employeeFilter) return false;
      if (deptFilter !== 'ALL' && b.department !== deptFilter) return false;
      if (presFilter !== 'ALL' && b.presentation !== presFilter) return false;
      if (q) {
        const hay = `${b.bookTitle} ${b.author} ${b.employeeName} ${b.employeeId} ${b.department} ${b.remarks}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.books, searchQuery, statusFilter, employeeFilter, deptFilter, presFilter]);

  const groupedBookEntries = useMemo(() => {
    const map = new Map<
      string,
      {
        employeeName: string;
        employeeId: string;
        department: string;
        books: BookReadingDTO[];
      }
    >();

    for (const book of filteredBooks) {
      let group = map.get(book.employeeName);
      if (!group) {
        group = {
          employeeName: book.employeeName,
          employeeId: book.employeeId,
          department: book.department,
          books: [],
        };
        map.set(book.employeeName, group);
      } else {
        if (!group.employeeId && book.employeeId) group.employeeId = book.employeeId;
        if (!group.department && book.department) group.department = book.department;
      }
      group.books.push(book);
    }

    const groups = [...map.values()];
    for (const g of groups) {
      g.books.sort((a, b) => (a.startDate || '9999').localeCompare(b.startDate || '9999'));
    }
    groups.sort((a, b) => {
      if (b.books.length !== a.books.length) return b.books.length - a.books.length;
      return a.employeeName.localeCompare(b.employeeName);
    });
    return groups;
  }, [filteredBooks]);

  const sortedEmployeeSummaries = useMemo(() => {
    const list = [...data.employeeSummaries];
    list.sort((a, b) => {
      const mult = empSortDir === 'asc' ? 1 : -1;
      if (empSortKey === 'employeeName') {
        return a.employeeName.localeCompare(b.employeeName) * mult;
      }
      return (a[empSortKey] - b[empSortKey]) * mult;
    });
    return list;
  }, [data.employeeSummaries, empSortKey, empSortDir]);

  const toggleEmpSort = (key: typeof empSortKey) => {
    if (empSortKey === key) {
      setEmpSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setEmpSortKey(key);
      setEmpSortDir(key === 'employeeName' ? 'asc' : 'desc');
    }
  };

  const drillDownEmployee = (name: string) => {
    setEmployeeFilter(name);
    setStatusFilter('ALL');
    setDeptFilter('ALL');
    setPresFilter('ALL');
    setSearchQuery('');
    setActiveTab('log');
  };

  const { summary } = data;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'MIS Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'log',
      label: 'Book Reading Log',
      icon: <ListChecks className="h-4 w-4" />,
      badge: summary.totalBooksLogged,
    },
    {
      id: 'employees',
      label: 'Employees',
      icon: <UserCheck className="h-4 w-4" />,
      badge: summary.totalEmployees,
    },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex flex-col">
            <img
              src="/urbangaon-logo.jpg"
              alt="UrbanGaon — a perfect balance"
              className="h-9 w-auto object-contain object-left"
            />
            <div className="mt-1 pl-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-500">
              Reading Activity MIS
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4">
          {navItems.map(item => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-xs sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <img
              src="/urbangaon-logo.jpg"
              alt="UrbanGaon"
              className="h-7 w-auto shrink-0 object-contain lg:hidden"
            />
            <div className="hidden min-w-0 sm:block">
              <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
                {activeTab === 'overview' && 'Executive MIS Dashboard'}
                {activeTab === 'log' && 'Book Reading Activity Log'}
                {activeTab === 'employees' && 'Employee Reading Directory'}
              </h1>
              <p className="hidden text-xs text-slate-500 md:block">
                UrbanGaon Office Reading Activity
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => fetchDashboard(false)}
              title="Refresh data"
              aria-label="Sync data"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Sync</span>
            </button>

            <button
              type="button"
              onClick={() => setImportModalOpen(true)}
              aria-label="Excel Import or Export"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 sm:px-3"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">Excel Import / Export</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingBook(null);
                setBookModalOpen(true);
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 sm:gap-1.5 sm:px-3.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="sm:hidden">Log</span>
              <span className="hidden sm:inline">Log Book</span>
            </button>
          </div>
        </header>

        {/* Real-time Toast */}
        {toast && (
          <div className="fixed right-4 bottom-20 left-4 z-50 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg sm:left-auto sm:right-5 lg:bottom-5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
            <span className="truncate">{toast}</span>
          </div>
        )}

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-5 p-3 pb-24 sm:space-y-6 sm:p-6 lg:pb-6">
          {/* ================= OVERVIEW TAB ================= */}
          {activeTab === 'overview' && (
            <>
              {/* KPI Strip */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-6">
                <KpiCard
                  label="Total Books Logged"
                  value={summary.totalBooksLogged}
                  subtext={`${summary.booksPresented} presented`}
                  icon={<BookOpen className="h-4 w-4 text-slate-600" />}
                />
                <KpiCard
                  label="Books Completed"
                  value={summary.booksCompleted}
                  subtext={`${summary.completionRate}% completion`}
                  icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                  accent="emerald"
                />
                <KpiCard
                  label="In Progress"
                  value={summary.booksInProgress}
                  subtext={`${summary.booksDropped} dropped`}
                  icon={<Clock className="h-4 w-4 text-blue-600" />}
                  accent="blue"
                />
                <KpiCard
                  label="Active Readers"
                  value={`${summary.uniqueParticipatingEmployees}/${summary.totalEmployees}`}
                  subtext={`${Math.round(
                    (summary.uniqueParticipatingEmployees / Math.max(1, summary.totalEmployees)) *
                    100
                  )}% participation`}
                  icon={<Users className="h-4 w-4 text-indigo-600" />}
                />
                <KpiCard
                  label="Total Pages Read"
                  value={summary.totalPagesRead.toLocaleString()}
                  subtext="Across all employees"
                  icon={<FileText className="h-4 w-4 text-slate-600" />}
                />
                <KpiCard
                  label="Avg Days / Book"
                  value={summary.avgDaysToFinish ? `${summary.avgDaysToFinish}d` : '-'}
                  subtext="Completed books"
                  icon={<Presentation className="h-4 w-4 text-amber-600" />}
                />
              </div>

              {/* Charts */}
              <OverviewCharts
                employeeSummaries={data.employeeSummaries}
                monthlyActivity={data.monthlyActivity}
                departmentSummaries={data.departmentSummaries}
              />

              {/* Employee-wise MIS Summary Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Employee-wise Reading Summary (MIS)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Click any employee row to view their detailed book reading history
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEmployee(null);
                      setEmpModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Employee
                  </button>
                </div>

                {/* Mobile Card List (iPhone & Android — zero horizontal scroll) */}
                <div className="divide-y divide-slate-100 md:hidden">
                  {sortedEmployeeSummaries.map(emp => (
                    <button
                      key={emp.employeeName}
                      type="button"
                      onClick={() => drillDownEmployee(emp.employeeName)}
                      className="w-full px-4 py-3.5 text-left transition-colors active:bg-slate-50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {emp.employeeName}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-500">
                            {[emp.employeeId, emp.department].filter(Boolean).join(' / ') || '—'}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            {emp.totalBooks}b
                          </span>
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            {emp.completed} done
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                        <span>
                          <strong className="text-slate-900">
                            {emp.totalPagesRead.toLocaleString()}
                          </strong>{' '}
                          pages
                        </span>
                        <span>• {emp.inProgress} reading</span>
                        <span>• {emp.booksPresented} presented</span>
                        {emp.avgDaysPerBook !== null && <span>• {emp.avgDaysPerBook}d avg</span>}
                      </div>
                      {emp.currentlyReading.length > 0 && (
                        <div className="mt-2 truncate rounded-md bg-blue-50/70 px-2.5 py-1 text-[11px] font-medium text-blue-700">
                          Reading: {emp.currentlyReading.join(', ')}
                        </div>
                      )}
                    </button>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3">
                          <button
                            type="button"
                            onClick={() => toggleEmpSort('employeeName')}
                            className="inline-flex items-center gap-1 hover:text-slate-800"
                          >
                            Employee
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3">ID / Department</th>
                        <th className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleEmpSort('totalBooks')}
                            className="inline-flex items-center gap-1 hover:text-slate-800"
                          >
                            Total
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleEmpSort('completed')}
                            className="inline-flex items-center gap-1 hover:text-slate-800"
                          >
                            Completed
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-right">In Progress</th>
                        <th className="px-4 py-3 text-right">Presented</th>
                        <th className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleEmpSort('totalPagesRead')}
                            className="inline-flex items-center gap-1 hover:text-slate-800"
                          >
                            Pages Read
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-right">Avg Days</th>
                        <th className="px-5 py-3">Currently Reading</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {sortedEmployeeSummaries.map(emp => (
                        <tr
                          key={emp.employeeName}
                          onClick={() => drillDownEmployee(emp.employeeName)}
                          className="cursor-pointer transition-colors hover:bg-slate-50"
                        >
                          <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-900">
                            {emp.employeeName}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                            {[emp.employeeId, emp.department].filter(Boolean).join(' / ') || '—'}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">
                            {emp.totalBooks}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${emp.completed > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'text-slate-400'
                                }`}
                            >
                              {emp.completed}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${emp.inProgress > 0
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-slate-400'
                                }`}
                            >
                              {emp.inProgress}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-slate-600">
                            {emp.booksPresented}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-slate-800">
                            {emp.totalPagesRead.toLocaleString()}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-slate-600">
                            {emp.avgDaysPerBook !== null ? `${emp.avgDaysPerBook}d` : '—'}
                          </td>
                          <td className="max-w-xs truncate px-5 py-3 text-xs text-slate-600">
                            {emp.currentlyReading.length > 0 ? (
                              <span className="font-medium text-blue-700">
                                {emp.currentlyReading.join(', ')}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ================= BOOK READING LOG TAB ================= */}
          {activeTab === 'log' && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex sm:flex-wrap sm:items-center sm:gap-3 sm:space-y-0 sm:p-4">
                <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search book title, author, employee..."
                    className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 sm:contents">
                  <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none sm:w-auto sm:px-3"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="Reading">Reading</option>
                    <option value="Completed">Completed</option>
                    <option value="Dropped">Dropped</option>
                  </select>

                  <select
                    value={employeeFilter}
                    onChange={e => setEmployeeFilter(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none sm:w-auto sm:px-3"
                  >
                    <option value="ALL">All Employees</option>
                    {data.employeeSummaries.map(e => (
                      <option key={e.employeeName} value={e.employeeName}>
                        {e.employeeName}
                      </option>
                    ))}
                  </select>

                  <select
                    value={deptFilter}
                    onChange={e => setDeptFilter(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none sm:w-auto sm:px-3"
                  >
                    <option value="ALL">All Departments</option>
                    {departments.map(d => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <select
                    value={presFilter}
                    onChange={e => setPresFilter(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none sm:w-auto sm:px-3"
                  >
                    <option value="ALL">Presentation: All</option>
                    <option value="Done">Presented (Done)</option>
                    <option value="-">Not Presented</option>
                  </select>
                </div>

                {(searchQuery ||
                  statusFilter !== 'ALL' ||
                  employeeFilter !== 'ALL' ||
                  deptFilter !== 'ALL' ||
                  presFilter !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setStatusFilter('ALL');
                        setEmployeeFilter('ALL');
                        setDeptFilter('ALL');
                        setPresFilter('ALL');
                      }}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Clear filters
                    </button>
                  )}
              </div>

              {/* Log Table / Mobile Grouped Cards */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 sm:px-5 sm:py-3.5">
                  <span className="text-xs font-medium text-slate-600">
                    Showing <strong className="text-slate-900">{filteredBooks.length}</strong> books
                    across <strong className="text-slate-900">{groupedBookEntries.length}</strong>{' '}
                    {groupedBookEntries.length === 1 ? 'employee' : 'employees'}
                  </span>
                  <span className="hidden text-[11px] text-slate-400 sm:inline">
                    Grouped per employee • Click progress or presentation for instant live sync
                  </span>
                </div>

                {/* Mobile Grouped Book Cards (iPhone & Android — zero horizontal scroll) */}
                <div className="md:hidden">
                  {groupedBookEntries.length === 0 ? (
                    <div className="px-6 py-12 text-center text-sm text-slate-500">
                      No book reading entries match your filters.
                    </div>
                  ) : (
                    groupedBookEntries.map((group, groupIdx) => {
                      const completedCount = group.books.filter(
                        b => b.status === 'Completed'
                      ).length;
                      return (
                        <div
                          key={group.employeeName}
                          className={groupIdx > 0 ? 'border-t-2 border-slate-200' : ''}
                        >
                          {/* Employee Group Header */}
                          <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50 px-3.5 py-2.5">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-900 text-[10px] font-bold text-white">
                                {groupIdx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-slate-900">
                                  {group.employeeName}
                                </div>
                                <div className="truncate text-[10.5px] text-slate-500">
                                  {[group.employeeId, group.department].filter(Boolean).join(' / ') || '—'}
                                  {' • '}
                                  {group.books.length}b / {completedCount} done
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBook({
                                  _id: '',
                                  employeeName: group.employeeName,
                                  employeeId: group.employeeId,
                                  department: group.department,
                                  bookTitle: '',
                                  author: '',
                                  startDate: new Date().toISOString().slice(0, 10),
                                  endDate: null,
                                  totalPages: 0,
                                  pagesRead: 0,
                                  percentComplete: 0,
                                  status: 'Reading',
                                  presentation: '-',
                                  remarks: '',
                                  daysTaken: null,
                                });
                                setBookModalOpen(true);
                              }}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700"
                            >
                              <Plus className="h-3 w-3" />
                              Add
                            </button>
                          </div>

                          {/* Books for Employee */}
                          <div className="divide-y divide-slate-100">
                            {group.books.map(book => (
                              <div key={book._id} className="space-y-2.5 px-3.5 py-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold text-slate-900">
                                      {book.bookTitle}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      {book.author || 'Unknown author'}
                                    </div>
                                    {book.remarks && (
                                      <div className="mt-1 text-[11px] italic text-slate-500">
                                        “{book.remarks}”
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingBook(book);
                                        setBookModalOpen(true);
                                      }}
                                      aria-label="Edit book"
                                      className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteBook(book)}
                                      aria-label="Delete book"
                                      className="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Tap-to-edit progress */}
                                {inlineEditId === book._id ? (
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="number"
                                      min={0}
                                      max={book.totalPages || undefined}
                                      value={inlinePagesVal}
                                      onChange={e => setInlinePagesVal(e.target.value)}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter') handleInlinePagesSave(book);
                                        if (e.key === 'Escape') setInlineEditId(null);
                                      }}
                                      autoFocus
                                      className="w-24 rounded-md border border-blue-400 px-2 py-1 text-xs focus:outline-none"
                                    />
                                    <span className="text-xs text-slate-500">/ {book.totalPages} pages</span>
                                    <button
                                      type="button"
                                      onClick={() => handleInlinePagesSave(book)}
                                      className="rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                                    >
                                      Save
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setInlineEditId(book._id);
                                      setInlinePagesVal(String(book.pagesRead));
                                    }}
                                    className="w-full text-left"
                                  >
                                    <div className="flex items-center justify-between text-[11px]">
                                      <span className="font-medium text-slate-600">
                                        {book.pagesRead} / {book.totalPages} pages
                                      </span>
                                      <span className="font-semibold text-slate-900">
                                        {book.percentComplete}%
                                      </span>
                                    </div>
                                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                      <div
                                        className={`h-full rounded-full transition-all ${
                                          book.status === 'Completed'
                                            ? 'bg-emerald-600'
                                            : book.status === 'Dropped'
                                              ? 'bg-rose-500'
                                              : 'bg-blue-600'
                                        }`}
                                        style={{ width: `${book.percentComplete}%` }}
                                      />
                                    </div>
                                  </button>
                                )}

                                {/* Controls & Timeline */}
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                  <div className="flex items-center gap-1.5">
                                    <select
                                      value={book.status}
                                      onChange={e =>
                                        handleQuickStatusChange(
                                          book,
                                          e.target.value as ReadingStatus
                                        )
                                      }
                                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold focus:outline-none ${
                                        book.status === 'Completed'
                                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                          : book.status === 'Reading'
                                            ? 'border-blue-200 bg-blue-50 text-blue-700'
                                            : 'border-rose-200 bg-rose-50 text-rose-700'
                                      }`}
                                    >
                                      <option value="Reading">Reading</option>
                                      <option value="Completed">Completed</option>
                                      <option value="Dropped">Dropped</option>
                                    </select>
                                    <button
                                      type="button"
                                      onClick={() => handleTogglePresentation(book)}
                                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                                        book.presentation === 'Done'
                                          ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200'
                                          : 'bg-slate-100 text-slate-500'
                                      }`}
                                    >
                                      {book.presentation === 'Done' ? 'Presented ✓' : 'Pending'}
                                    </button>
                                  </div>
                                  <span className="text-[11px] text-slate-500">
                                    {book.startDate || '—'}
                                    {book.daysTaken !== null ? ` • ${book.daysTaken}d` : ''}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Desktop Grouped Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3">Book & Author</th>
                        <th className="px-4 py-3">Timeline</th>
                        <th className="px-4 py-3">Progress</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Presentation</th>
                        <th className="px-4 py-3 text-right">Days</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {groupedBookEntries.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-6 py-12 text-center text-sm text-slate-500">
                            No book reading entries match your filters.
                          </td>
                        </tr>
                      ) : (
                        groupedBookEntries.map((group, groupIdx) => {
                          const completedCount = group.books.filter(
                            b => b.status === 'Completed'
                          ).length;
                          return (
                            <React.Fragment key={group.employeeName}>
                              {/* Employee Group Header Row (name shown once, zero vertical gap) */}
                              <tr
                                className={`bg-slate-50/95 ${groupIdx > 0 ? 'border-t-2 border-slate-200' : ''
                                  } border-b border-slate-200/80`}
                              >
                                <td colSpan={7} className="px-4 py-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                      <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-slate-900 text-[10px] font-bold text-white">
                                        {groupIdx + 1}
                                      </span>
                                      <span className="text-xs font-bold text-slate-900">
                                        {group.employeeName}
                                      </span>
                                      <span className="text-[11px] text-slate-500">
                                        {[group.employeeId, group.department]
                                          .filter(Boolean)
                                          .join(' / ') || '—'}
                                      </span>
                                      <span className="inline-flex rounded-md bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                        {group.books.length}{' '}
                                        {group.books.length === 1 ? 'book' : 'books'}
                                      </span>
                                      <span className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                        {completedCount} done
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingBook({
                                          _id: '',
                                          employeeName: group.employeeName,
                                          employeeId: group.employeeId,
                                          department: group.department,
                                          bookTitle: '',
                                          author: '',
                                          startDate: new Date().toISOString().slice(0, 10),
                                          endDate: null,
                                          totalPages: 0,
                                          pagesRead: 0,
                                          percentComplete: 0,
                                          status: 'Reading',
                                          presentation: '-',
                                          remarks: '',
                                          daysTaken: null,
                                        });
                                        setBookModalOpen(true);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                                    >
                                      <Plus className="h-3 w-3" />
                                      Add book
                                    </button>
                                  </div>
                                </td>
                              </tr>

                              {/* Employee's Books Stacked Cleanly Below */}
                              {group.books.map((book, bookIdx) => (
                                <tr
                                  key={book._id}
                                  className={`${bookIdx > 0 ? 'border-t border-slate-100' : ''
                                    } hover:bg-slate-50/70`}
                                >
                                  <td className="max-w-sm px-4 py-2.5">
                                    <div className="font-medium text-slate-900">
                                      {book.bookTitle}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      {book.author || 'Unknown author'}
                                    </div>
                                    {book.remarks && (
                                      <div className="mt-0.5 truncate text-[11px] italic text-slate-500">
                                        “{book.remarks}”
                                      </div>
                                    )}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-2.5 text-[11px] text-slate-600">
                                    <div>Start: {book.startDate || '—'}</div>
                                    <div>End: {book.endDate || '—'}</div>
                                  </td>
                                  <td className="min-w-[140px] px-4 py-2.5">
                                    {inlineEditId === book._id ? (
                                      <div className="flex items-center gap-1">
                                        <input
                                          type="number"
                                          min={0}
                                          max={book.totalPages || undefined}
                                          value={inlinePagesVal}
                                          onChange={e => setInlinePagesVal(e.target.value)}
                                          onKeyDown={e => {
                                            if (e.key === 'Enter') handleInlinePagesSave(book);
                                            if (e.key === 'Escape') setInlineEditId(null);
                                          }}
                                          autoFocus
                                          className="w-16 rounded border border-blue-400 px-1.5 py-0.5 text-xs focus:outline-none"
                                        />
                                        <span className="text-slate-400">/ {book.totalPages}</span>
                                        <button
                                          type="button"
                                          onClick={() => handleInlinePagesSave(book)}
                                          className="rounded bg-blue-600 p-1 text-white hover:bg-blue-700"
                                        >
                                          <Check className="h-3 w-3" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setInlineEditId(book._id);
                                          setInlinePagesVal(String(book.pagesRead));
                                        }}
                                        title="Click to update pages read"
                                        className="group w-full text-left"
                                      >
                                        <div className="flex items-center justify-between text-[11px]">
                                          <span className="font-medium text-slate-700 group-hover:text-blue-600">
                                            {book.pagesRead} / {book.totalPages}
                                          </span>
                                          <span className="font-semibold text-slate-900">
                                            {book.percentComplete}%
                                          </span>
                                        </div>
                                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                          <div
                                            className={`h-full rounded-full transition-all ${book.status === 'Completed'
                                              ? 'bg-emerald-600'
                                              : book.status === 'Dropped'
                                                ? 'bg-rose-500'
                                                : 'bg-blue-600'
                                              }`}
                                            style={{ width: `${book.percentComplete}%` }}
                                          />
                                        </div>
                                      </button>
                                    )}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-2.5">
                                    <select
                                      value={book.status}
                                      onChange={e =>
                                        handleQuickStatusChange(
                                          book,
                                          e.target.value as ReadingStatus
                                        )
                                      }
                                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold focus:outline-none ${book.status === 'Completed'
                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                        : book.status === 'Reading'
                                          ? 'border-blue-200 bg-blue-50 text-blue-700'
                                          : 'border-rose-200 bg-rose-50 text-rose-700'
                                        }`}
                                    >
                                      <option value="Reading">Reading</option>
                                      <option value="Completed">Completed</option>
                                      <option value="Dropped">Dropped</option>
                                    </select>
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-2.5">
                                    <button
                                      type="button"
                                      onClick={() => handleTogglePresentation(book)}
                                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${book.presentation === 'Done'
                                        ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200 hover:bg-teal-100'
                                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                        }`}
                                    >
                                      {book.presentation === 'Done' ? 'Done' : 'Pending'}
                                    </button>
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium text-slate-700">
                                    {book.daysTaken !== null ? `${book.daysTaken}d` : '—'}
                                  </td>
                                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingBook(book);
                                          setBookModalOpen(true);
                                        }}
                                        title="Edit"
                                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteBook(book)}
                                        title="Delete"
                                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================= EMPLOYEES TAB ================= */}
          {activeTab === 'employees' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    All Registered Employees ({data.employeeSummaries.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Includes both active readers and team members awaiting their first book log
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingEmployee(null);
                    setEmpModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Employee
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.employeeSummaries.map(emp => {
                  const empDoc = data.employees.find(e => e.name === emp.employeeName) || null;
                  return (
                    <div
                      key={emp.employeeName}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900">
                              {emp.employeeName}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {[emp.employeeId, emp.department].filter(Boolean).join(' • ') ||
                                'Department not assigned'}
                            </p>
                          </div>
                          {empDoc && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEmployee(empDoc);
                                setEmpModalOpen(true);
                              }}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              title="Edit profile"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-3 text-center">
                          <div>
                            <div className="text-base font-bold text-slate-900">
                              {emp.totalBooks}
                            </div>
                            <div className="text-[10px] font-medium text-slate-500">Books</div>
                          </div>
                          <div>
                            <div className="text-base font-bold text-emerald-700">
                              {emp.completed}
                            </div>
                            <div className="text-[10px] font-medium text-slate-500">Done</div>
                          </div>
                          <div>
                            <div className="text-base font-bold text-slate-900">
                              {emp.totalPagesRead.toLocaleString()}
                            </div>
                            <div className="text-[10px] font-medium text-slate-500">Pages</div>
                          </div>
                        </div>

                        {emp.currentlyReading.length > 0 && (
                          <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2">
                            <div className="text-[10px] font-semibold uppercase tracking-wide text-blue-600">
                              Currently Reading
                            </div>
                            <div className="mt-0.5 truncate text-xs font-medium text-slate-800">
                              {emp.currentlyReading.join(', ')}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => drillDownEmployee(emp.employeeName)}
                          className="text-xs font-medium text-blue-600 hover:underline"
                        >
                          View Reading Log ({emp.totalBooks})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBook({
                              _id: '',
                              employeeName: emp.employeeName,
                              employeeId: emp.employeeId,
                              department: emp.department,
                              bookTitle: '',
                              author: '',
                              startDate: new Date().toISOString().slice(0, 10),
                              endDate: null,
                              totalPages: 0,
                              pagesRead: 0,
                              percentComplete: 0,
                              status: 'Reading',
                              presentation: '-',
                              remarks: '',
                              daysTaken: null,
                            });
                            setBookModalOpen(true);
                          }}
                          className="text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          + Log Book
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Modals */}
      <BookModal
        open={bookModalOpen}
        onClose={() => {
          setBookModalOpen(false);
          setEditingBook(null);
        }}
        onSaved={notifyLocalMutation}
        employees={data.employees}
        initialBook={editingBook}
      />

      <EmployeeModal
        open={empModalOpen}
        onClose={() => {
          setEmpModalOpen(false);
          setEditingEmployee(null);
        }}
        onSaved={notifyLocalMutation}
        initialEmployee={editingEmployee}
      />

      <ImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSynced={msg => {
          notifyLocalMutation();
          showToast(msg);
        }}
      />

      {/* Mobile Bottom Navigation Bar (iPhone & Android) */}
      <nav
        aria-label="Mobile Navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 pt-1.5 backdrop-blur-xs lg:hidden"
      >
        {navItems.map(item => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10.5px] font-semibold transition-colors ${
                active ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              <span className="relative">
                {item.icon}
                {item.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-3.5 rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                      active ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </span>
              <span>{item.id === 'overview' ? 'Overview' : item.id === 'log' ? 'Book Log' : 'Employees'}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function KpiCard({
  label,
  value,
  subtext,
  icon,
  accent,
}: {
  label: string;
  value: string | number;
  subtext: string;
  icon: React.ReactNode;
  accent?: 'emerald' | 'blue';
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-4">
      <div className="flex items-center justify-between gap-1">
        <span className="truncate text-[11px] font-medium text-slate-500">{label}</span>
        <span className="shrink-0 rounded-md bg-slate-50 p-1.5">{icon}</span>
      </div>
      <div
        className={`mt-1.5 text-xl font-bold tracking-tight sm:mt-2 sm:text-2xl ${accent === 'emerald'
          ? 'text-emerald-700'
          : accent === 'blue'
            ? 'text-blue-700'
            : 'text-slate-900'
          }`}
      >
        {value}
      </div>
      <div className="mt-1 truncate text-[11px] text-slate-500">{subtext}</div>
    </div>
  );
}
