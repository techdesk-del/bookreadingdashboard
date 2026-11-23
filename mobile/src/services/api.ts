import { getApiBaseUrl } from '../config/env';
import type {
  BookPayloadInput,
  BookReadingDTO,
  DashboardPayload,
  EmployeeDTO,
  EmployeePayloadInput,
} from '../types/dashboard';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const hasBody = init?.body !== undefined;
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore non-json
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  getDashboard: () => request<DashboardPayload>('/api/dashboard', { cache: 'no-store' }),

  createBook: (payload: BookPayloadInput) =>
    request<BookReadingDTO>('/api/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateBook: (id: string, payload: Partial<BookPayloadInput>) =>
    request<BookReadingDTO>(`/api/books/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteBook: (id: string) =>
    request<{ ok: boolean; id: string }>(`/api/books/${id}`, {
      method: 'DELETE',
    }),

  saveEmployee: (payload: EmployeePayloadInput) =>
    request<EmployeeDTO>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteEmployee: (id: string) =>
    request<{ ok: boolean; id: string }>(`/api/employees/${id}`, {
      method: 'DELETE',
    }),

  resetSeed: () =>
    request<{ ok: boolean; employees: number; books: number }>('/api/seed', {
      method: 'POST',
    }),

  getExcelExportUrl: () => `${getApiBaseUrl()}/api/excel/export`,
};
