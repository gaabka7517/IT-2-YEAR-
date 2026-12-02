import React, { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import { CapacityBar } from '../components/CapacityBar';
import { useRegistry } from '../context/RegistryContext';

function escapeCsv(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, rows: (string | number | undefined | null)[][]) {
  const csvContent = rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function ReportsPage() {
  const { groups, students, history, getGroupOccupancy } = useRegistry();

  const groupMap = useMemo(
    () => new Map(groups.map((g) => [g.id, g])),
    [groups]
  );

  const seatStatusSummary = useMemo(() => {
    const fullCount = groups.filter((g) => getGroupOccupancy(g.id) >= g.maxCapacity).length;
    const nearFullCount = groups.filter(
      (g) => getGroupOccupancy(g.id) === g.maxCapacity - 1
    ).length;
    const openCount = groups.length - fullCount - nearFullCount;
    return [
      { label: 'Available (2+ seats open)', count: openCount },
      { label: 'Near Full (1 seat left)', count: nearFullCount },
      { label: 'Full (5 / 5 capacity)', count: fullCount },
    ];
  }, [groups, students]);

  const handleExportRoster = () => {
    const header = [
      'ID Card',
      'Full Name',
      'Department',
      'Academic Year',
      'Group',
      'Registered At',
    ];
    const rows = students.map((s) => [
      s.studentId,
      s.fullName,
      s.department,
      s.academicYear,
      groupMap.get(s.groupId)?.name ?? '',
      s.registeredAt,
    ]);
    downloadCsv('cohort-student-roster.csv', [header, ...rows]);
  };

  const handleExportGroupSummary = () => {
    const header = [
      'Group',
      'Assignment',
      'Enrolled',
      'Max Capacity',
      'Available Seats',
    ];
    const rows = groups.map((g) => {
      const enrolled = getGroupOccupancy(g.id);
      return [
        g.name,
        g.assignmentName,
        enrolled,
        g.maxCapacity,
        Math.max(0, g.maxCapacity - enrolled),
      ];
    });
    downloadCsv('cohort-group-capacity-summary.csv', [header, ...rows]);
  };

  return (
    <div className="space-y-8">
      {/* Header + Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Cohort Reports &amp; Audit History
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Capacity utilization across Groups A–G (IT · Year 2 · Single Course Assignment), full group transfer history, and CSV exports.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0 w-full sm:w-auto print:hidden">
          <button
            type="button"
            onClick={handleExportGroupSummary}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Groups CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportRoster}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Students CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Distribution Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <section className="lg:col-span-7 min-w-0 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Group Utilization Breakdown (A–G)
            </h2>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              {students.length} / {groups.length * 5} total seats
            </span>
          </div>

          <div className="space-y-4">
            {groups.map((grp) => {
              const count = getGroupOccupancy(grp.id);
              return (
                <div key={grp.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-900">
                      Group {grp.name} ·{' '}
                      <span className="text-slate-500 font-normal">{grp.assignmentName}</span>
                    </span>
                  </div>
                  <CapacityBar current={count} max={grp.maxCapacity} />
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 min-w-0 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Cohort &amp; Group Status
            </h2>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              IT · Year 2
            </span>
          </div>

          <div className="space-y-3">
            {seatStatusSummary.map((row) => {
              const pct =
                groups.length > 0 ? Math.round((row.count / groups.length) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-medium text-slate-800">{row.label}</span>
                    <span className="font-mono tabular-nums text-slate-600">
                      {row.count} / {groups.length} groups ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-slate-800"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
            <div>
              Department: <span className="font-medium text-slate-900">IT</span>
            </div>
            <div>
              Academic Year: <span className="font-medium text-slate-900">Year 2</span>
            </div>
            <div>
              Shared Project:{' '}
              <span className="font-medium text-slate-900">Single Course Assignment</span>
            </div>
          </div>
        </section>
      </div>

      {/* Group History Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            Group History Audit Log
          </h2>
          <span className="font-mono tabular-nums text-xs text-slate-500">
            {history.length} events
          </span>
        </div>

        {history.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No history events recorded yet.
          </div>
        ) : (
          <>
            {/* Mobile Audit Log Cards */}
            <div className="md:hidden divide-y divide-slate-200">
              {history.map((entry) => (
                <div key={entry.id} className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-900 break-words">
                      {entry.studentName}{' '}
                      <span className="font-mono text-xs text-slate-500 font-normal">
                        ({entry.studentId})
                      </span>
                    </span>
                    <span className="capitalize text-xs font-semibold text-slate-800 shrink-0">
                      {entry.action}
                    </span>
                  </div>
                  <div className="text-xs text-slate-700 break-words">
                    {entry.fromGroupName
                      ? `${entry.fromGroupName} → ${entry.toGroupName ?? 'Removed'}`
                      : entry.toGroupName ?? 'Removed'}
                    {' · '}
                    {entry.actor}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="break-words">{entry.reason ?? '—'}</span>
                    <span className="font-mono tabular-nums shrink-0">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Tablet / Desktop Audit Log Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-3 px-6">Timestamp</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Movement</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-6">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {history.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900">{entry.studentName}</div>
                        <div className="font-mono text-xs text-slate-500">
                          {entry.studentId}
                        </div>
                      </td>
                      <td className="py-3 px-4 capitalize font-medium text-slate-800 whitespace-nowrap">
                        {entry.action}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        {entry.fromGroupName
                          ? `${entry.fromGroupName} → ${entry.toGroupName ?? 'Removed'}`
                          : entry.toGroupName ?? 'Removed'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {entry.actor}
                      </td>
                      <td className="py-3 px-6 text-xs text-slate-600">
                        {entry.reason ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
