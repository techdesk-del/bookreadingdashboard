import type {
  BookReadingDTO,
  DashboardPayload,
  DashboardSummaryDTO,
  DepartmentSummaryDTO,
  EmployeeDTO,
  EmployeeSummaryDTO,
  MonthlyActivityPoint,
  ReadingStatus,
  PresentationStatus,
} from '@/types/dashboard';

export function computeDaysTaken(startDate: string | null, endDate: string | null): number | null {
  if (!startDate || !endDate) return null;
  const s = new Date(startDate);
  const e = new Date(endDate);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000);
  return diff >= 0 ? diff : null;
}

export function computePercentComplete(pagesRead: number, totalPages: number): number {
  if (!totalPages || totalPages <= 0) return 0;
  const pct = (pagesRead / totalPages) * 100;
  return Math.min(100, Math.max(0, Math.round(pct * 10) / 10));
}

export interface RawBookDoc {
  _id: { toString(): string } | string;
  employeeName: string;
  employeeId?: string;
  department?: string;
  bookTitle: string;
  author?: string;
  startDate?: string | null;
  endDate?: string | null;
  totalPages?: number;
  pagesRead?: number;
  status?: string;
  presentation?: string;
  remarks?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface RawEmployeeDoc {
  _id: { toString(): string } | string;
  name: string;
  employeeId?: string;
  department?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export function serializeBook(doc: RawBookDoc): BookReadingDTO {
  const totalPages = Number(doc.totalPages || 0);
  const pagesRead = Number(doc.pagesRead || 0);
  const startDate = doc.startDate || null;
  const endDate = doc.endDate || null;
  const status = (['Reading', 'Completed', 'Dropped'].includes(doc.status || '')
    ? doc.status
    : 'Reading') as ReadingStatus;
  const presentation = (doc.presentation === 'Done' ? 'Done' : '-') as PresentationStatus;

  return {
    _id: typeof doc._id === 'string' ? doc._id : doc._id.toString(),
    employeeName: doc.employeeName,
    employeeId: doc.employeeId || '',
    department: doc.department || '',
    bookTitle: doc.bookTitle,
    author: doc.author || '',
    startDate,
    endDate,
    totalPages,
    pagesRead,
    percentComplete: computePercentComplete(pagesRead, totalPages),
    status,
    presentation,
    remarks: doc.remarks || '',
    daysTaken: computeDaysTaken(startDate, endDate),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

export function serializeEmployee(doc: RawEmployeeDoc): EmployeeDTO {
  return {
    _id: typeof doc._id === 'string' ? doc._id : doc._id.toString(),
    name: doc.name,
    employeeId: doc.employeeId || '',
    department: doc.department || '',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function buildDashboardPayload(
  rawBooks: RawBookDoc[],
  rawEmployees: RawEmployeeDoc[],
  dbInfo: DashboardPayload['dbInfo']
): DashboardPayload {
  const books = rawBooks.map(serializeBook);
  const employees = rawEmployees.map(serializeEmployee);

  const booksCompleted = books.filter(b => b.status === 'Completed');
  const booksInProgress = books.filter(b => b.status === 'Reading');
  const booksDropped = books.filter(b => b.status === 'Dropped');
  const booksPresented = books.filter(b => b.presentation === 'Done');
  const totalPagesRead = books.reduce((sum, b) => sum + b.pagesRead, 0);

  const completedWithDays = booksCompleted.filter(b => b.daysTaken !== null);
  const avgDaysToFinish =
    completedWithDays.length > 0
      ? Math.round(
          (completedWithDays.reduce((sum, b) => sum + (b.daysTaken || 0), 0) /
            completedWithDays.length) *
            10
        ) / 10
      : 0;

  const participatingSet = new Set(books.map(b => b.employeeName));

  // Build map of all employees (registered + any appearing in books)
  const empMetaMap = new Map<string, { employeeId: string; department: string }>();
  for (const emp of employees) {
    empMetaMap.set(emp.name, { employeeId: emp.employeeId, department: emp.department });
  }
  for (const book of books) {
    if (!empMetaMap.has(book.employeeName)) {
      empMetaMap.set(book.employeeName, {
        employeeId: book.employeeId,
        department: book.department,
      });
    } else {
      const existing = empMetaMap.get(book.employeeName)!;
      if (!existing.employeeId && book.employeeId) existing.employeeId = book.employeeId;
      if (!existing.department && book.department) existing.department = book.department;
    }
  }

  const employeeSummaries: EmployeeSummaryDTO[] = [];
  for (const [name, meta] of empMetaMap.entries()) {
    const empBooks = books.filter(b => b.employeeName === name);
    const completed = empBooks.filter(b => b.status === 'Completed');
    const reading = empBooks.filter(b => b.status === 'Reading');
    const dropped = empBooks.filter(b => b.status === 'Dropped');
    const presented = empBooks.filter(b => b.presentation === 'Done');
    const pages = empBooks.reduce((s, b) => s + b.pagesRead, 0);
    const compDays = completed.filter(b => b.daysTaken !== null);
    const avgDays =
      compDays.length > 0
        ? Math.round(
            (compDays.reduce((s, b) => s + (b.daysTaken || 0), 0) / compDays.length) * 10
          ) / 10
        : null;

    employeeSummaries.push({
      employeeName: name,
      employeeId: meta.employeeId,
      department: meta.department,
      totalBooks: empBooks.length,
      completed: completed.length,
      inProgress: reading.length,
      dropped: dropped.length,
      booksPresented: presented.length,
      totalPagesRead: pages,
      avgDaysPerBook: avgDays,
      currentlyReading: reading.map(b => b.bookTitle),
    });
  }

  employeeSummaries.sort((a, b) => {
    if (b.totalBooks !== a.totalBooks) return b.totalBooks - a.totalBooks;
    if (b.totalPagesRead !== a.totalPagesRead) return b.totalPagesRead - a.totalPagesRead;
    return a.employeeName.localeCompare(b.employeeName);
  });

  // Department breakdown
  const deptMap = new Map<string, { empSet: Set<string>; books: number; completed: number; pagesRead: number }>();
  for (const es of employeeSummaries) {
    const dept = es.department || 'Unassigned';
    if (!deptMap.has(dept)) {
      deptMap.set(dept, { empSet: new Set(), books: 0, completed: 0, pagesRead: 0 });
    }
    const d = deptMap.get(dept)!;
    d.empSet.add(es.employeeName);
    d.books += es.totalBooks;
    d.completed += es.completed;
    d.pagesRead += es.totalPagesRead;
  }

  const departmentSummaries: DepartmentSummaryDTO[] = [...deptMap.entries()]
    .map(([department, v]) => ({
      department,
      employees: v.empSet.size,
      books: v.books,
      completed: v.completed,
      pagesRead: v.pagesRead,
    }))
    .sort((a, b) => b.pagesRead - a.pagesRead);

  // Monthly activity timeline (based on startDate / endDate)
  const monthMap = new Map<string, { started: number; completed: number; pagesRead: number }>();
  const ensureMonth = (ym: string) => {
    if (!monthMap.has(ym)) monthMap.set(ym, { started: 0, completed: 0, pagesRead: 0 });
    return monthMap.get(ym)!;
  };
  for (const b of books) {
    if (b.startDate && /^\d{4}-\d{2}/.test(b.startDate)) {
      const ym = b.startDate.slice(0, 7);
      ensureMonth(ym).started += 1;
    }
    if (b.status === 'Completed' && b.endDate && /^\d{4}-\d{2}/.test(b.endDate)) {
      const ym = b.endDate.slice(0, 7);
      const entry = ensureMonth(ym);
      entry.completed += 1;
      entry.pagesRead += b.pagesRead;
    } else if (b.status === 'Reading' && b.startDate && /^\d{4}-\d{2}/.test(b.startDate)) {
      const ym = b.startDate.slice(0, 7);
      ensureMonth(ym).pagesRead += b.pagesRead;
    }
  }

  const monthlyActivity: MonthlyActivityPoint[] = [...monthMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => {
      const [y, m] = month.split('-');
      const label = `${MONTH_NAMES[parseInt(m, 10) - 1] || m} '${y.slice(2)}`;
      return { month, label, ...v };
    });

  const summary: DashboardSummaryDTO = {
    totalBooksLogged: books.length,
    booksCompleted: booksCompleted.length,
    booksInProgress: booksInProgress.length,
    booksDropped: booksDropped.length,
    booksPresented: booksPresented.length,
    uniqueParticipatingEmployees: participatingSet.size,
    totalEmployees: empMetaMap.size,
    avgDaysToFinish,
    totalPagesRead,
    completionRate:
      books.length > 0 ? Math.round((booksCompleted.length / books.length) * 1000) / 10 : 0,
  };

  return {
    summary,
    employeeSummaries,
    departmentSummaries,
    monthlyActivity,
    books,
    employees,
    dbInfo,
  };
}
