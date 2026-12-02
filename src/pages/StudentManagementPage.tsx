import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeftRight, Pencil, Search, Trash2, X } from 'lucide-react';
import { useRegistry } from '../context/RegistryContext';
import { DEFAULT_ACADEMIC_YEAR, DEFAULT_DEPARTMENT } from '../constants/cohort';
import { Student } from '../types/registry';

export function StudentManagementPage() {
  const {
    students,
    groups,
    getGroupOccupancy,
    transferStudent,
    updateStudent,
    deleteStudent,
    navigate,
  } = useRegistry();

  const [searchQuery, setSearchQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Modal state
  const [transferTarget, setTransferTarget] = useState<Student | null>(null);
  const [transferGroupId, setTransferGroupId] = useState<string>('');
  const [transferReason, setTransferReason] = useState<string>('');

  const [editTarget, setEditTarget] = useState<Student | null>(null);
  const [editName, setEditName] = useState('');
  const editDept = DEFAULT_DEPARTMENT;
  const editYear = DEFAULT_ACADEMIC_YEAR;

  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [isMutating, setIsMutating] = useState(false);

  const groupMap = useMemo(
    () => new Map(groups.map((g) => [g.id, g])),
    [groups]
  );

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (groupFilter !== 'all' && s.groupId !== groupFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, groupFilter]);

  const openTransferModal = (student: Student) => {
    setTransferTarget(student);
    const firstAvailable = groups.find(
      (g) => g.id !== student.groupId && getGroupOccupancy(g.id) < g.maxCapacity
    );
    setTransferGroupId(firstAvailable?.id ?? '');
    setTransferReason('');
    setFeedback(null);
  };

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget) return;
    setIsMutating(true);
    const res = await transferStudent(transferTarget.id, transferGroupId, transferReason);
    setIsMutating(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Transfer failed.' });
      return;
    }
    const toGroup = groupMap.get(transferGroupId);
    setFeedback({
      type: 'success',
      text: `Transferred ${transferTarget.fullName} (${transferTarget.studentId}) to ${
        toGroup ? `Group ${toGroup.name}` : 'new group'
      }.`,
    });
    setTransferTarget(null);
  };

  const openEditModal = (student: Student) => {
    setEditTarget(student);
    setEditName(student.fullName);
    setFeedback(null);
  };

  const handleConfirmEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setIsMutating(true);
    const res = await updateStudent(editTarget.id, {
      fullName: editName,
      department: editDept,
      academicYear: editYear,
    });
    setIsMutating(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Update failed.' });
      return;
    }
    setFeedback({
      type: 'success',
      text: `Updated details for ${editName.trim()} (${editTarget.studentId}).`,
    });
    setEditTarget(null);
  };

  const openDeleteModal = (student: Student) => {
    setDeleteTarget(student);
    setDeleteReason('');
    setFeedback(null);
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;
    setIsMutating(true);
    const res = await deleteStudent(deleteTarget.id, deleteReason);
    setIsMutating(false);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Deletion failed.' });
      return;
    }
    setFeedback({
      type: 'success',
      text: `Removed ${deleteTarget.fullName} (${deleteTarget.studentId}) and freed their group seat.`,
    });
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Student Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Search enrolled students, edit profile information, transfer students between groups (respecting the 5-student cap), or remove registrations.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums shrink-0">
          Showing {filteredStudents.length} of {students.length} students
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-md border flex items-center justify-between gap-4 text-sm ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ID Card (e.g. 420) or full name..."
            aria-label="Search students"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          />
        </div>

        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          aria-label="Filter by group"
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
        >
          <option value="all">All Groups (A–G)</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              Group {g.name} ({getGroupOccupancy(g.id)}/{g.maxCapacity})
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {students.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              No students registered yet
            </p>
            <p className="text-xs text-slate-500">
              New registrations submitted via the Student Registration page will appear here.
            </p>
            <button
              type="button"
              onClick={() => navigate('register')}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
            >
              Open Registration Form
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">
              No matching student records
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setGroupFilter('all');
              }}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
            >
              Clear Filters
            </button>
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

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openTransferModal(student)}
                        className="flex-1 min-w-[96px] min-h-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                        <span>Transfer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(student)}
                        className="flex-1 min-w-[80px] min-h-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(student)}
                        className="flex-1 min-w-[88px] min-h-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tablet / Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <tr>
                    <th className="py-3 px-4">ID Card</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Group</th>
                    <th className="py-3 px-4">Registered</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredStudents.map((student) => {
                    const grp = groupMap.get(student.groupId);
                    return (
                      <tr key={student.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                          {student.studentId}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {student.fullName}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          <span>{student.department}</span>
                          <span className="text-slate-400 mx-1.5" aria-hidden="true">·</span>
                          <span className="text-xs font-mono text-slate-500">
                            {student.academicYear}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {grp ? `Group ${grp.name}` : 'Unassigned'}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                          {new Date(student.registeredAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openTransferModal(student)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              <span>Transfer</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              aria-label={`Edit ${student.fullName}`}
                              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openDeleteModal(student)}
                              aria-label={`Delete ${student.fullName}`}
                              className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Transfer Modal */}
      {transferTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transfer-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-5 my-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <h2 id="transfer-modal-title" className="text-lg font-semibold text-slate-900">
                  Transfer Student Group
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {transferTarget.fullName} ·{' '}
                  <span className="font-mono">{transferTarget.studentId}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmTransfer} className="space-y-4">
              <div className="text-xs text-slate-600">
                Current Group:{' '}
                <span className="font-semibold text-slate-900">
                  Group {groupMap.get(transferTarget.groupId)?.name}
                </span>
              </div>

              <div>
                <label
                  htmlFor="transfer-group"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Destination Group
                </label>
                <select
                  id="transfer-group"
                  value={transferGroupId}
                  onChange={(e) => setTransferGroupId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                >
                  <option value="" disabled>
                    Select an open group...
                  </option>
                  {groups.map((g) => {
                    const count = getGroupOccupancy(g.id);
                    const isCurrent = g.id === transferTarget.groupId;
                    const isFull = count >= g.maxCapacity;
                    return (
                      <option
                        key={g.id}
                        value={g.id}
                        disabled={isCurrent || isFull}
                      >
                        Group {g.name} ({count}/{g.maxCapacity}
                        {isCurrent ? ' · Current' : isFull ? ' · FULL' : ' seats'})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label
                  htmlFor="transfer-reason"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Transfer Reason (Optional)
                </label>
                <input
                  id="transfer-reason"
                  type="text"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder="e.g., Schedule conflict or track alignment"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransferTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!transferGroupId || isMutating}
                  className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 rounded-md cursor-pointer"
                >
                  {isMutating ? 'Transferring...' : 'Confirm Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-5 my-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <h2 id="edit-modal-title" className="text-lg font-semibold text-slate-900">
                  Edit Student Record
                </h2>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  {editTarget.studentId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    value={editDept}
                    readOnly
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={editYear}
                    readOnly
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-700"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-md cursor-pointer"
                >
                  {isMutating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-5 my-auto">
            <div className="space-y-1">
              <h2 id="delete-modal-title" className="text-lg font-semibold text-slate-900">
                Remove Student Registration
              </h2>
              <p className="text-sm text-slate-600">
                Are you sure you want to remove{' '}
                <span className="font-semibold text-slate-900">
                  {deleteTarget.fullName}
                </span>{' '}
                (<span className="font-mono">{deleteTarget.studentId}</span>)? This will free 1 seat in{' '}
                Group {groupMap.get(deleteTarget.groupId)?.name}.
              </p>
            </div>

            <form onSubmit={handleConfirmDelete} className="space-y-4">
              <div>
                <label
                  htmlFor="delete-reason"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Removal Reason (Optional)
                </label>
                <input
                  id="delete-reason"
                  type="text"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="e.g., Course withdrawal"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isMutating}
                  className="px-4 py-2 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:bg-red-400 rounded-md cursor-pointer"
                >
                  {isMutating ? 'Deleting...' : 'Delete Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
