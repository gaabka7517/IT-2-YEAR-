import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Lock } from 'lucide-react';
import { CapacityBar } from '../components/CapacityBar';
import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_DEPARTMENT,
  SHARED_ASSIGNMENT_NAME,
} from '../constants/cohort';
import { useRegistry } from '../context/RegistryContext';

export function StudentRegistrationPage() {
  const {
    groups,
    students,
    getGroupOccupancy,
    isGroupFull,
    registerStudent,
    navigate,
    isLoading,
    schemaReady,
  } = useRegistry();

  const firstAvailableGroup = useMemo(
    () => groups.find((g) => !isGroupFull(g.id))?.id ?? '',
    [groups, isGroupFull]
  );

  const [studentId, setStudentId] = useState('');
  const [fullName, setFullName] = useState('');
  const department = DEFAULT_DEPARTMENT;
  const academicYear = DEFAULT_ACADEMIC_YEAR;
  const [groupId, setGroupId] = useState(firstAvailableGroup);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successStudent, setSuccessStudent] = useState<{
    studentId: string;
    fullName: string;
    groupName: string;
  } | null>(null);

  useEffect(() => {
    if ((!groupId || isGroupFull(groupId)) && firstAvailableGroup) {
      setGroupId(firstAvailableGroup);
    }
  }, [firstAvailableGroup, groupId, isGroupFull]);

  const totalSeats = groups.reduce((acc, g) => acc + g.maxCapacity, 0);
  const occupiedSeats = students.length;
  const openSeats = Math.max(0, totalSeats - occupiedSeats);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessStudent(null);

    if (!schemaReady) {
      setError('Database tables are not ready yet. Please run supabase/schema.sql in Supabase first.');
      return;
    }

    if (!groupId) {
      setError('All seven groups are currently full. Please contact an administrator.');
      return;
    }

    setIsSubmitting(true);
    const result = await registerStudent({
      studentId,
      fullName,
      department,
      academicYear,
      groupId,
    });
    setIsSubmitting(false);

    if (!result.ok || !result.data) {
      setError(result.error ?? 'Unable to complete registration.');
      return;
    }

    const assignedGroup = groups.find((g) => g.id === result.data!.groupId);
    setSuccessStudent({
      studentId: result.data.studentId,
      fullName: result.data.fullName,
      groupName: assignedGroup ? `Group ${assignedGroup.name}` : 'Assigned Group',
    });

    setStudentId('');
    setFullName('');
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Student Group Registration
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Register once with your unique 3-digit ID Card and select an open group (A through G) for the shared assignment. Each group holds a strict maximum of 5 students.
          </p>
        </div>

        <div className="flex items-center gap-6 text-sm shrink-0">
          <div>
            <div className="text-xs text-slate-500">Registered</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">
              {occupiedSeats} / {totalSeats}
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
          <div>
            <div className="text-xs text-slate-500">Open Seats</div>
            <div className="font-mono tabular-nums text-lg font-semibold text-blue-700">
              {openSeats}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left: Registration Form or Green Success State */}
        <section
          aria-label="Registration Form"
          className={`lg:col-span-7 min-w-0 rounded-lg p-5 sm:p-8 border transition-colors ${
            successStudent
              ? 'bg-emerald-50 border-emerald-500'
              : 'bg-white border-slate-200'
          }`}
        >
          {successStudent ? (
            <div role="status" className="space-y-6">
              <div className="flex items-start gap-4 pb-5 border-b border-emerald-200">
                <div className="w-11 h-11 rounded-md bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-emerald-700">
                    Registration Complete
                  </div>
                  <h2 className="text-2xl font-bold text-emerald-950">
                    Successfully Registered
                  </h2>
                  <p className="text-sm text-emerald-900">
                    {successStudent.fullName} has been officially registered and assigned to{' '}
                    <span className="font-semibold">{successStudent.groupName}</span>.
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border border-emerald-200 rounded-md p-4 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Full Name</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">
                    {successStudent.fullName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">ID Card</dt>
                  <dd className="font-mono font-semibold text-slate-900 mt-0.5">
                    {successStudent.studentId}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Department &amp; Year</dt>
                  <dd className="font-medium text-slate-900 mt-0.5">
                    IT · Year 2
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Assigned Group</dt>
                  <dd className="font-semibold text-emerald-700 mt-0.5">
                    {successStudent.groupName}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSuccessStudent(null);
                    setError(null);
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-emerald-900 bg-white border border-emerald-300 hover:bg-emerald-100 rounded-md transition-colors cursor-pointer text-center"
                >
                  Register Another Student
                </button>
                <button
                  type="button"
                  onClick={() => navigate('student-dashboard')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors cursor-pointer"
                >
                  <span>View Student Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-6 pb-4 border-b border-slate-100 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    01. Student Details &amp; Group Choice
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    All required fields are validated against duplicate 3-digit ID Cards and group capacity.
                  </p>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex items-start gap-3 text-sm text-red-900"
                >
                  <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  <div>{error}</div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="student-id"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      ID Card (3 Digits) <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="student-id"
                      type="text"
                      inputMode="numeric"
                      maxLength={3}
                      pattern="\d{3}"
                      value={studentId}
                      onChange={(e) =>
                        setStudentId(e.target.value.replace(/\D/g, '').slice(0, 3))
                      }
                      placeholder="420"
                      required
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                    <p className="text-xs text-slate-500 mt-1">
                      Exactly 3 digits (example: 420). One-time registration only.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="full-name"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Full Name <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="full-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Layla Hassan"
                      required
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="department"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Department
                    </label>
                    <input
                      id="department"
                      type="text"
                      value={department}
                      readOnly
                      aria-readonly="true"
                      className="w-full px-3.5 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-700 cursor-default"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="academic-year"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Academic Year
                    </label>
                    <input
                      id="academic-year"
                      type="text"
                      value={academicYear}
                      readOnly
                      aria-readonly="true"
                      className="w-full px-3.5 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-700 cursor-default"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="group-select"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Assigned Group (A–G) <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="group-select"
                    value={groupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    disabled={groups.length === 0}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 disabled:bg-slate-100"
                  >
                    {groups.length === 0 ? (
                      <option value="">Loading groups...</option>
                    ) : (
                      groups.map((grp) => {
                        const count = getGroupOccupancy(grp.id);
                        const full = count >= grp.maxCapacity;
                        return (
                          <option key={grp.id} value={grp.id} disabled={full}>
                            Group {grp.name} ({count}/{grp.maxCapacity}
                            {full ? ' · FULL' : ' seats'})
                          </option>
                        );
                      })
                    )}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="shared-project"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Project / Assignment
                  </label>
                  <input
                    id="shared-project"
                    type="text"
                    value={SHARED_ASSIGNMENT_NAME}
                    readOnly
                    aria-readonly="true"
                    className="w-full px-3.5 py-2.5 text-sm font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-700 cursor-default"
                  />
                </div>

                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100">
                  <p className="text-xs text-slate-500">
                    Group transfers after registration require coordinator approval.
                  </p>
                  <button
                    type="submit"
                    disabled={isSubmitting || isLoading || !schemaReady || openSeats === 0}
                    className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isSubmitting ? 'Registering...' : 'Complete Registration'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>

        {/* Right: Interactive Group A-G Availability Matrix */}
        <aside className="lg:col-span-5 min-w-0 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              02. Live Group Capacity (Groups A–G)
            </h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Max 5 / group
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {groups.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 text-center">
                {isLoading
                  ? 'Loading Groups A–G from Supabase...'
                  : 'No groups found yet. Run supabase/schema.sql in Supabase SQL Editor to seed Groups A–G.'}
              </div>
            ) : (
              groups.map((grp) => {
                const count = getGroupOccupancy(grp.id);
                const full = count >= grp.maxCapacity;
                const selected = groupId === grp.id && !full;

                return (
                  <button
                    key={grp.id}
                    type="button"
                    disabled={full}
                    onClick={() => {
                      setGroupId(grp.id);
                      setError(null);
                    }}
                    className={`w-full text-left p-4 transition-colors flex flex-col gap-2.5 ${
                      full
                        ? 'bg-slate-50/80 opacity-65 cursor-not-allowed'
                        : selected
                        ? 'bg-blue-50/60 ring-1 ring-inset ring-blue-700 cursor-pointer'
                        : 'hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex items-center gap-3">
                        <span className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center font-mono font-bold text-sm text-slate-900 shrink-0">
                          {grp.name}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                            <span>Group {grp.name}</span>
                            {selected && (
                              <span className="text-xs font-medium text-blue-700">
                                · Selected
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 break-words">
                            {grp.assignmentName}
                          </p>
                        </div>
                      </div>
                      {full && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700 shrink-0">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Full</span>
                        </span>
                      )}
                    </div>

                    <CapacityBar current={count} max={grp.maxCapacity} />
                  </button>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
