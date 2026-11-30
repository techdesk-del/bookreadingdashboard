'use client';

import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import type {
  EmployeeSummaryDTO,
  MonthlyActivityPoint,
  DepartmentSummaryDTO,
} from '@/types/dashboard';

interface OverviewChartsProps {
  employeeSummaries: EmployeeSummaryDTO[];
  monthlyActivity: MonthlyActivityPoint[];
  departmentSummaries: DepartmentSummaryDTO[];
}

export default function OverviewCharts({
  employeeSummaries,
  monthlyActivity,
  departmentSummaries,
}: OverviewChartsProps) {
  const activeReaders = employeeSummaries
    .filter(e => e.totalBooks > 0)
    .slice(0, 10)
    .map(e => ({
      name: e.employeeName.split(' ').slice(0, 2).join(' '),
      fullName: e.employeeName,
      Completed: e.completed,
      Reading: e.inProgress,
      Dropped: e.dropped,
      Pages: e.totalPagesRead,
    }));

  const maxDeptPages = Math.max(1, ...departmentSummaries.map(d => d.pagesRead));

  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
      {/* Books per Employee */}
      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Books Logged by Employee
            </h3>
            <p className="text-xs text-slate-500">
              Completed vs. currently reading across active participants
            </p>
          </div>
          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
            Top {activeReaders.length} Readers
          </span>
        </div>
        <div className="h-60 w-full sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={activeReaders}
              margin={{ top: 8, right: 12, left: -16, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
                interval={0}
                angle={-20}
                textAnchor="end"
                height={48}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '4px' }} />
              <Bar
                dataKey="Completed"
                stackId="a"
                fill="#0f766e"
                radius={[0, 0, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                dataKey="Reading"
                stackId="a"
                fill="#2563eb"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly Reading Velocity */}
      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Monthly Reading Activity
            </h3>
            <p className="text-xs text-slate-500">
              Books started & completed by month
            </p>
          </div>
          <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
            Timeline
          </span>
        </div>
        <div className="h-60 w-full sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={monthlyActivity}
              margin={{ top: 8, right: 12, left: -18, bottom: 8 }}
            >
              <defs>
                <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="gradStarted" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '4px' }} />
              <Area
                type="monotone"
                dataKey="started"
                name="Started"
                stroke="#2563eb"
                strokeWidth={2}
                fill="url(#gradStarted)"
              />
              <Area
                type="monotone"
                dataKey="completed"
                name="Completed"
                stroke="#0f766e"
                strokeWidth={2}
                fill="url(#gradCompleted)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Department Reading Distribution */}
      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Department-wise Reading Footprint
            </h3>
            <p className="text-xs text-slate-500">
              Pages read, books logged, and completion count across departments
            </p>
          </div>
          <span className="text-xs text-slate-500">
            {departmentSummaries.filter(d => d.books > 0).length} active departments
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {departmentSummaries
            .filter(d => d.books > 0)
            .map(dept => {
              const widthPct = Math.max(6, Math.round((dept.pagesRead / maxDeptPages) * 100));
              return (
                <div
                  key={dept.department}
                  className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-slate-800">
                      {dept.department}
                    </span>
                    <span className="shrink-0 text-xs font-medium text-slate-500">
                      {dept.books} {dept.books === 1 ? 'book' : 'books'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-lg font-bold text-slate-900">
                      {dept.pagesRead.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      pages • {dept.completed} done
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
