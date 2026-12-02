import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, Trash2, X } from 'lucide-react';
import { CapacityBar } from '../components/CapacityBar';
import { useRegistry } from '../context/RegistryContext';
import { Student } from '../types/registry';

export function AdminDashboardPage() {
  const { groups, students, history, getGroupOccupancy, deleteStudent, navigate } =
    useRegistry();

  const [studentSearch, setStudentSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const totalCapacity = groups.reduce((acc, g) => acc + g.maxCapacity, 0);
  const totalStudents = students.length;
  const availableSeats = Math.max(0, totalCapacity - totalStudents);
  const fullGroupsCount = groups.filter(
    (g) => getGroupOccupancy(g.id) >= g.maxCapacity
  ).length;
  const utilizationPct =
    totalCapacity > 0 ? Math.round((totalStudents / totalCapacity) * 100) : 0;

  const groupMap = useMemo(
    () => new Map(groups.map((g) => [g.id, g])),
    [groups]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (groupFilter !== 'all' && s.groupId !== groupFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch, groupFilter]);

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    setIsDeleting(true);
    const res = await deleteStudent(deleteTarget.id, deleteReason);
    setIsDeleting(false);
    if (res.ok) {
      setStatusMessage({
        type: 'success',
        text: `Deleted ${deleteTarget.fullName} (ID ${deleteTarget.studentId}) and freed 1 seat.`,
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: res.error ?? 'Failed to delete student record.',
      });
    }
    setDeleteTarget(null);
    setDeleteReason('');
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Cohort Administration Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor enrollment across Groups A through G, remaining capacity, and manage or delete registered students.
          </p>
        </div>
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => navigate('student-management')}
            className="flex-1 sm:flex-initial px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer whitespace-nowrap text-center"
          >
            Manage Students
          </button>
          <button
            type="button"
            onClick={() => navigate('reports')}
            className="flex-1 sm:flex-initial px-4 py-2.5 sm:py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer whitespace-nowrap text-center"
          >
            Open Reports
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role={statusMessage.type === 'error' ? 'alert' : 'status'}
          className={`p-4 border rounded-md flex items-center justify-between gap-4 text-sm ${
            statusMessage.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            aria-label="Dismiss notification"
            className="p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip (Clean Hairline Grid across 1 / 2 / 4 cols) */}
      <section
        aria-label="Cohort Key Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-lg overflow-hidden"
      >
        <div className="bg-white p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Registered Students</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {totalStudents}
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            {utilizationPct}% cohort utilization
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Total Cohort Capacity</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {totalCapacity}
          </div>
          <div className="text-xs text-slate-500">
            7 groups · 5 seats max each
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Available Seats</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-blue-700">
            {availableSeats}
          </div>
          <div className="text-xs text-slate-500">
            Open for registration
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 space-y-1">
          <div className="text-xs font-medium text-slate-500">Full Groups</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900">
            {fullGroupsCount} / {groups.length}
          </div>
          <div className="text-xs text-slate-500">
            Locked at 5 / 5 capacity
          </div>
        </div>
      </section>

      {/* Main Split: Groups Summary + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 sm:gap-8 items-start">
        <section className="xl:col-span-7 min-w-0 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">
              Group Capacity Summary (A–G)
            </h2>
            <button
              type="button"
              onClick={() => navigate('group-management')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Manage Groups</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-slate-200">
            {groups.map((grp) => {
              const count = getGroupOccupancy(grp.id);
              return (
                <div key={grp.id} className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded bg-slate-100 border border-slate-200 flex items-center justify-center font-mono font-semibold text-xs text-slate-900 shrink-0">
                        {grp.name}
                      </span>
                      <span className="font-semibold text-sm text-slate-900">
                        Group {grp.name}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 break-words">
                      {grp.assignmentName}
                    </span>
                  </div>
                  <CapacityBar current={count} max={grp.maxCapacity} />
                </div>
              );
            })}
          </div>

          {/* Tablet / Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <tr>
                  <th className="py-3 px-6">Group</th>
                  <th className="py-3 px-4">Assignment</th>
                  <th className="py-3 px-6 w-48">Occupancy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {groups.map((grp) => {
                  const count = getGroupOccupancy(grp.id);
                  return (
                    <tr key={grp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded bg-slate-100 border border-slate-200 flex items-center justify-center font-mono font-semibold text-xs text-slate-900">
                            {grp.name}
                          </span>
                          <span className="font-semibold text-slate-900">
                            Group {grp.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {grp.assignmentName}
                      </td>
                      <td className="py-3.5 px-6">
                        <CapacityBar current={count} max={grp.maxCapacity} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-5 min-w-0 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Group History
            </h2>
            <button
              type="button"
              onClick={() => navigate('reports')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Full Audit Log</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {history.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No group activity recorded yet.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {history.slice(0, 6).map((item) => (
                <li key={item.id} className="px-4 sm:px-6 py-3.5 space-y-1">
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <span className="font-medium text-slate-900 break-words">
                      {item.studentName}{' '}
                      <span className="font-mono text-xs text-slate-500 font-normal">
                        ({item.studentId})
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-xs text-slate-500 shrink-0">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    <span className="capitalize font-medium text-slate-800">
                      {item.action}
                    </span>{' '}
                    ·{' '}
                    {item.fromGroupName
                      ? `${item.fromGroupName} → ${item.toGroupName ?? 'Removed'}`
                      : item.toGroupName ?? 'Removed'}
                    {item.reason ? ` · ${item.reason}` : ''}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Registered Students & Quick Delete Section */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Registered Students — Delete Student
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Remove any registered student directly from the Admin Dashboard to free up their seat.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search ID Card or name..."
                aria-label="Search students on dashboard"
                className="w-full sm:w-56 pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <select
              value={groupFilter}
              onChange={(e) => setGroupFilter(e.target.value)}
              aria-label="Filter dashboard students by group"
              className="w-full sm:w-auto px-3 py-2 text-xs bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            >
              <option value="all">All Groups (A–G)</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  Group {g.name} ({getGroupOccupancy(g.id)}/{g.maxCapacity})
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No students match the current filter.
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-200">
              {filteredStudents.map((student) => {
                const grp = groupMap.get(student.groupId);
                return (
                  <div key={student.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 break-words">
                          {student.fullName}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          <span className="font-mono font-medium text-slate-700">
                            ID {student.studentId}
                          </span>
                          {' · '}
                          {student.department} · {student.academicYear}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-900 shrink-0">
                        {grp ? `Group ${grp.name}` : 'Unassigned'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(student);
                        setDeleteReason('');
                      }}
                      className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Student</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Tablet / Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-3 px-6">ID Card</th>
                    <th className="py-3 px-4">Full Name</th>
                    <th className="py-3 px-4">Department &amp; Year</th>
                    <th className="py-3 px-4">Group</th>
                    <th className="py-3 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredStudents.map((student) => {
                    const grp = groupMap.get(student.groupId);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-6 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                          {student.studentId}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {student.fullName}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {student.department} · {student.academicYear}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {grp ? `Group ${grp.name}` : 'Unassigned'}
                        </td>
                        <td className="py-3 px-6 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteTarget(student);
                              setDeleteReason('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Student</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Delete Student Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dashboard-delete-title"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-5 my-auto">
            <div className="space-y-1">
              <h2 id="dashboard-delete-title" className="text-lg font-semibold text-slate-900">
                Delete Student
              </h2>
              <p className="text-sm text-slate-600">
                Are you sure you want to delete{' '}
                <span className="font-semibold text-slate-900">
                  {deleteTarget.fullName}
                </span>{' '}
                (ID <span className="font-mono">{deleteTarget.studentId}</span>)? This will free 1 seat in{' '}
                Group {groupMap.get(deleteTarget.groupId)?.name}.
              </p>
            </div>

            <form onSubmit={handleConfirmDelete} className="space-y-4">
              <div>
                <label
                  htmlFor="dashboard-delete-reason"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Removal Reason (Optional)
                </label>
                <input
                  id="dashboard-delete-reason"
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="e.g., Duplicate registration or withdrawal"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDeleting}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:bg-red-400 rounded-md cursor-pointer"
                >
                  {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
