import React, { useState } from 'react';
import { Pencil, X } from 'lucide-react';
import { CapacityBar } from '../components/CapacityBar';
import { useRegistry } from '../context/RegistryContext';
import { Group } from '../types/registry';

export function GroupManagementPage() {
  const { groups, getGroupStudents, getGroupOccupancy, updateGroup, navigate } =
    useRegistry();

  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id ?? 'grp-a');
  const [editingGroup, setEditingGroup] = useState<Group | null>(null);
  const [assignmentName, setAssignmentName] = useState('');
  const [description, setDescription] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];
  const selectedMembers = selectedGroup ? getGroupStudents(selectedGroup.id) : [];

  const openEditGroup = (group: Group) => {
    setEditingGroup(group);
    setAssignmentName(group.assignmentName);
    setDescription(group.description);
    setSavedNotice(null);
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup) return;
    setIsSaving(true);
    const res = await updateGroup(editingGroup.id, { assignmentName, description });
    setIsSaving(false);
    if (res.ok) {
      setSavedNotice(`Updated settings for Group ${editingGroup.name}.`);
      setEditingGroup(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Group Management (Groups A–G)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            All seven groups (A, B, C, D, E, F, G) work on the shared assignment with a strict maximum of 5 students per group.
          </p>
        </div>
        <div className="text-xs text-slate-500 font-mono tabular-nums shrink-0">
          7 Groups (A–G) · 35 Total Seats
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-sm text-emerald-950 flex items-center justify-between"
        >
          <span>{savedNotice}</span>
          <button
            type="button"
            onClick={() => setSavedNotice(null)}
            className="p-1 text-emerald-800 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left: All 7 Groups List */}
        <div className="lg:col-span-5 min-w-0 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {groups.map((grp) => {
            const count = getGroupOccupancy(grp.id);
            const active = selectedGroup?.id === grp.id;
            return (
              <div
                key={grp.id}
                onClick={() => setSelectedGroupId(grp.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedGroupId(grp.id);
                  }
                }}
                className={`p-4 transition-colors cursor-pointer space-y-2.5 ${
                  active ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex items-center gap-3">
                    <span className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center font-mono font-bold text-sm text-slate-900 shrink-0">
                      {grp.name}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900">
                          Group {grp.name}
                        </span>
                        {active && (
                          <span className="text-xs font-medium text-blue-700">
                            · Viewing
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 break-words mt-0.5">
                        {grp.assignmentName}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditGroup(grp);
                    }}
                    aria-label={`Edit Group ${grp.name}`}
                    className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-white rounded border border-transparent hover:border-slate-200 cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>

                <CapacityBar current={count} max={grp.maxCapacity} />
              </div>
            );
          })}
        </div>

        {/* Right: Selected Group Details & Roster */}
        {selectedGroup && (
          <section className="lg:col-span-7 min-w-0 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  Group {selectedGroup.name} Workspace
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Group {selectedGroup.name}
                </h2>
                <p className="text-sm text-slate-600">
                  Assignment:{' '}
                  <span className="font-medium text-slate-900">
                    {selectedGroup.assignmentName}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => openEditGroup(selectedGroup)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer shrink-0 self-start"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Group Info</span>
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {selectedGroup.description}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 py-3 border-y border-slate-100 text-sm">
              <div>
                <div className="text-xs text-slate-500">Assigned</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {selectedMembers.length} students
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Max Capacity</div>
                <div className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                  {selectedGroup.maxCapacity} seats
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Remaining</div>
                <div className="font-mono tabular-nums font-semibold text-blue-700 mt-0.5">
                  {Math.max(0, selectedGroup.maxCapacity - selectedMembers.length)} seats
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Enrolled Roster
                </h3>
                <button
                  type="button"
                  onClick={() => navigate('student-management')}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Transfer or Manage Students →
                </button>
              </div>

              {selectedMembers.length === 0 ? (
                <div className="border border-dashed border-slate-300 rounded-md p-6 text-center text-sm text-slate-500">
                  Group {selectedGroup.name} currently has 0 of 5 seats filled.
                </div>
              ) : (
                <>
                  {/* Mobile Roster Cards */}
                  <div className="sm:hidden border border-slate-200 rounded-md divide-y divide-slate-200">
                    {selectedMembers.map((m) => (
                      <div key={m.id} className="p-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 break-words">
                            {m.fullName}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {m.department} · {m.academicYear}
                          </div>
                        </div>
                        <span className="font-mono text-xs font-medium text-slate-700 shrink-0">
                          ID {m.studentId}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Tablet / Desktop Roster Table */}
                  <div className="hidden sm:block border border-slate-200 rounded-md overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                        <tr>
                          <th className="py-2.5 px-4">ID Card</th>
                          <th className="py-2.5 px-4">Name</th>
                          <th className="py-2.5 px-4">Department</th>
                          <th className="py-2.5 px-4 text-right">Year</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {selectedMembers.map((m) => (
                          <tr key={m.id}>
                            <td className="py-2.5 px-4 font-mono text-xs text-slate-700">
                              {m.studentId}
                            </td>
                            <td className="py-2.5 px-4 font-medium text-slate-900">
                              {m.fullName}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600">{m.department}</td>
                            <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-600">
                              {m.academicYear}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Edit Group Modal */}
      {editingGroup && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-group-title"
        >
          <div className="bg-white border border-slate-200 rounded-lg max-w-md w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-5 my-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <h2 id="edit-group-title" className="text-lg font-semibold text-slate-900">
                  Edit Group {editingGroup.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Max capacity is fixed at {editingGroup.maxCapacity} students per group.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingGroup(null)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGroup} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Assignment Name
                </label>
                <input
                  type="text"
                  value={assignmentName}
                  onChange={(e) => setAssignmentName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingGroup(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 rounded-md cursor-pointer"
                >
                  {isSaving ? 'Saving...' : 'Save Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
