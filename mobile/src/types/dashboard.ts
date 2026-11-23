export type ReadingStatus = 'Reading' | 'Completed' | 'Dropped';
export type PresentationStatus = 'Done' | '-';

export interface EmployeeDTO {
  _id: string;
  name: string;
  employeeId: string;
  department: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BookReadingDTO {
  _id: string;
  employeeName: string;
  employeeId: string;
  department: string;
  bookTitle: string;
  author: string;
  startDate: string | null;
  endDate: string | null;
  totalPages: number;
  pagesRead: number;
  percentComplete: number;
  status: ReadingStatus;
  presentation: PresentationStatus;
  remarks: string;
  daysTaken: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface EmployeeSummaryDTO {
  employeeName: string;
  employeeId: string;
  department: string;
  totalBooks: number;
  completed: number;
  inProgress: number;
  dropped: number;
  booksPresented: number;
  totalPagesRead: number;
  avgDaysPerBook: number | null;
  currentlyReading: string[];
}

export interface DashboardSummaryDTO {
  totalBooksLogged: number;
  booksCompleted: number;
  booksInProgress: number;
  booksDropped: number;
  booksPresented: number;
  uniqueParticipatingEmployees: number;
  totalEmployees: number;
  avgDaysToFinish: number;
  totalPagesRead: number;
  completionRate: number;
}

export interface MonthlyActivityPoint {
  month: string;
  label: string;
  started: number;
  completed: number;
  pagesRead: number;
}

export interface DepartmentSummaryDTO {
  department: string;
  employees: number;
  books: number;
  completed: number;
  pagesRead: number;
}

export interface DashboardPayload {
  summary: DashboardSummaryDTO;
  employeeSummaries: EmployeeSummaryDTO[];
  departmentSummaries: DepartmentSummaryDTO[];
  monthlyActivity: MonthlyActivityPoint[];
  books: BookReadingDTO[];
  employees: EmployeeDTO[];
  dbInfo: {
    mode: string;
    connected: boolean;
    activeClients: number;
    lastUpdated: string;
  };
}

export interface BookPayloadInput {
  employeeName: string;
  employeeId: string;
  department: string;
  bookTitle: string;
  author: string;
  startDate: string | null;
  endDate: string | null;
  totalPages: number;
  pagesRead: number;
  status: ReadingStatus;
  presentation: PresentationStatus;
  remarks: string;
}

export interface EmployeePayloadInput {
  name: string;
  employeeId: string;
  department: string;
}
