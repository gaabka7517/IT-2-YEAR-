import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, ShieldCheck, UserCheck } from 'lucide-react';
import { CapacityBar } from '../components/CapacityBar';
import { useRegistry } from '../context/RegistryContext';

export function StudentDashboardPage() {
  const {
    students,
    groups,
    history,
    activeStudentId,
    setActiveStudentId,
    getGroupOccupancy,
    getGroupStudents,
    navigate,
  } = useRegistry();

  const [lookupInput, setLookupInput] = useState(activeStudentId ?? '');
  const [lookupError, setLookupError] = useState<string | null>(null);

  const currentStudent = useMemo(
    () =>
      students.find(
        (s) => s.studentId.toUpperCase() === (activeStudentId ?? '').toUpperCase()
      ) ?? null,
    [students, activeStudentId]
  );

  const assignedGroup = useMemo(
    () => (currentStudent ? groups.find((g) => g.id === currentStudent.groupId) ?? null : null),
    [currentStudent, groups]
  );

  const groupRoster = useMemo(
    () => (assignedGroup ? getGroupStudents(assignedGroup.id) : []),
    [assignedGroup, students]
  );

  const studentHistory = useMemo(
    () =>
      currentStudent
        ? history.filter(
            (h) => h.studentId.toUpperCase() === currentStudent.studentId.toUpperCase()
          )
        : [],
    [currentStudent, history]
  );

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const cleaned = lookupInput.trim().toUpperCase();
    if (!cleaned) {
      setLookupError('Enter a Student ID to load a dashboard.');
      return;
    }
    const found = students.find((s) => s.studentId.toUpperCase() === cleaned);
    if (!found) {
      setLookupError(`No registered student found for ID "${cleaned}".`);
      return;
    }
    setActiveStudentId(found.studentId);
  };

  return (
    <div className="space-y-8">
      {/* Header + Lookup Bar */}
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Student Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            View your confirmed group assignment, group capacity, and registration history. Student accounts are read-only and cannot alter other students&apos; records.
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={3}
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value.replace(/\D/g, '').slice(0, 3))}
              placeholder="Lookup ID Card (e.g., 401)"
              aria-label="Lookup ID Card"
              className="w-full pl-9 pr-3 py-2.5 sm:py-2 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto min-h-[42px] sm:min-h-0 px-4 py-2.5 sm:py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Load Record
          </button>
        </form>
      </div>

      {/* Registered Students Quick-Select */}
      {students.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span className="font-medium text-slate-900">Recent Registrations:</span>{' '}
            Select an ID Card or search above to inspect assignment details.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {students.slice(0, 4).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setActiveStudentId(s.studentId);
                  setLookupInput(s.studentId);
                  setLookupError(null);
                }}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-mono rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  currentStudent?.studentId === s.studentId
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {s.studentId}
              </button>
            ))}
          </div>
        </div>
      )}

      {lookupError && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-900"
        >
          {lookupError}
        </div>
      )}

      {!currentStudent ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            No Student Record Selected
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Enter a registered Student ID above or complete a new one-time student registration to inspect your cohort assignment.
          </p>
          <button
            type="button"
            onClick={() => navigate('register')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
          >
            <span>Go to Registration</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          {/* Left Column: Profile + History */}
          <div className="lg:col-span-5 min-w-0 space-y-6">
            <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">Registered Student</div>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5 break-words">
                    {currentStudent.fullName}
                  </h2>
                  <div className="font-mono text-sm text-blue-700 font-medium mt-1">
                    {currentStudent.studentId}
                  </div>
                </div>
                <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              </div>

              <dl className="grid grid-cols-1 gap-3.5 text-sm">
                <div className="flex flex-wrap justify-between gap-2 sm:gap-4">
                  <dt className="text-slate-500 shrink-0">Department</dt>
                  <dd className="text-slate-900 font-medium text-right break-words">
                    {currentStudent.department}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 sm:gap-4">
                  <dt className="text-slate-500 shrink-0">Academic Year</dt>
                  <dd className="text-slate-900 font-medium text-right break-words">
                    {currentStudent.academicYear}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 sm:gap-4">
                  <dt className="text-slate-500 shrink-0">Registered On</dt>
                  <dd className="font-mono tabular-nums text-slate-900 text-right">
                    {new Date(currentStudent.registeredAt).toLocaleDateString()}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 sm:gap-4">
                  <dt className="text-slate-500 shrink-0">Project / Assignment</dt>
                  <dd className="text-slate-900 font-medium text-right break-words">
                    {assignedGroup?.assignmentName ?? 'Single Course Assignment'}
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <span>
                  Read-only student view. Only administrators can transfer groups or edit enrollment records.
                </span>
              </div>
            </section>

            <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Group Assignment History
              </h3>
              {studentHistory.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Initial registration confirmed in Group {assignedGroup?.name}.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 text-sm">
                  {studentHistory.map((entry) => (
                    <li key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 capitalize">
                          {entry.action}
                        </span>
                        <span className="font-mono tabular-nums text-xs text-slate-500">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 break-words">
                        {entry.fromGroupName ? `${entry.fromGroupName} → ` : ''}
                        {entry.toGroupName ?? 'Removed'} · {entry.reason ?? entry.actor}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Right Column: Assigned Group & Roster */}
          <div className="lg:col-span-7 min-w-0 space-y-6">
            {assignedGroup && (
              <section className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-500">Assigned Group</div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Group {assignedGroup.name}
                    </h2>
                    <p className="text-sm text-slate-600">
                      Assignment: {assignedGroup.assignmentName}
                    </p>
                  </div>
                  <div className="sm:w-44 shrink-0">
                    <CapacityBar
                      current={getGroupOccupancy(assignedGroup.id)}
                      max={assignedGroup.maxCapacity}
                    />
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {assignedGroup.description}
                </p>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Group Roster ({groupRoster.length} / {assignedGroup.maxCapacity} seats)
                    </h3>
                  </div>

                  {/* Mobile Card Roster */}
                  <div className="sm:hidden border border-slate-200 rounded-md divide-y divide-slate-200">
                    {groupRoster.map((member, index) => {
                      const isSelf = member.id === currentStudent.id;
                      return (
                        <div
                          key={member.id}
                          className={`p-3.5 flex items-center justify-between gap-3 ${
                            isSelf ? 'bg-blue-50/50' : 'bg-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 break-words">
                              {member.fullName}
                              {isSelf && (
                                <span className="ml-1.5 text-xs font-normal text-blue-700">
                                  (You)
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {member.department} · {member.academicYear}
                            </div>
                          </div>
                          <span className="font-mono tabular-nums text-xs text-slate-500 shrink-0">
                            Seat 0{index + 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Tablet / Desktop Table Roster */}
                  <div className="hidden sm:block border border-slate-200 rounded-md overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <tr>
                          <th className="py-2.5 px-4">Seat</th>
                          <th className="py-2.5 px-4">Student Name</th>
                          <th className="py-2.5 px-4">Department</th>
                          <th className="py-2.5 px-4 text-right">Year</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {groupRoster.map((member, index) => {
                          const isSelf = member.id === currentStudent.id;
                          return (
                            <tr
                              key={member.id}
                              className={isSelf ? 'bg-blue-50/50' : 'bg-white'}
                            >
                              <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-500">
                                0{index + 1}
                              </td>
                              <td className="py-2.5 px-4 font-medium text-slate-900">
                                {member.fullName}
                                {isSelf && (
                                  <span className="ml-2 text-xs font-normal text-blue-700">
                                    (You)
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-slate-600">
                                {member.department}
                              </td>
                              <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                                {member.academicYear}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
