import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MAX_GROUP_CAPACITY } from '../constants/cohort';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  ActionResult,
  AdminProfile,
  AppPage,
  Group,
  GroupCode,
  GroupHistoryEntry,
  HistoryActionType,
  RegistrationInput,
  Student,
} from '../types/registry';

interface DbGroupRow {
  id: string;
  code: string;
  name: string;
  assignment_name: string;
  description: string;
  max_capacity: number;
  created_at: string;
}

interface DbStudentRow {
  id: string;
  student_id: string;
  full_name: string;
  department: string;
  academic_year: string;
  group_id: string;
  notes: string | null;
  registered_at: string;
  updated_at: string;
}

interface DbHistoryRow {
  id: string;
  student_record_id: string | null;
  student_id: string;
  student_name: string;
  from_group_id: string | null;
  from_group_name: string | null;
  to_group_id: string | null;
  to_group_name: string | null;
  action: HistoryActionType;
  actor: string;
  reason: string | null;
  created_at: string;
}

interface DbAdminProfileRow {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'coordinator';
}

function mapGroup(row: DbGroupRow): Group {
  return {
    id: row.id,
    code: row.code as GroupCode,
    name: row.name,
    assignmentName: row.assignment_name,
    description: row.description,
    maxCapacity: row.max_capacity,
    createdAt: row.created_at,
  };
}

function mapStudent(row: DbStudentRow): Student {
  return {
    id: row.id,
    studentId: row.student_id,
    fullName: row.full_name,
    department: row.department,
    academicYear: row.academic_year,
    groupId: row.group_id,
    notes: row.notes ?? undefined,
    registeredAt: row.registered_at,
    updatedAt: row.updated_at,
  };
}

function mapHistory(row: DbHistoryRow): GroupHistoryEntry {
  return {
    id: row.id,
    studentRecordId: row.student_record_id,
    studentId: row.student_id,
    studentName: row.student_name,
    fromGroupId: row.from_group_id,
    fromGroupName: row.from_group_name,
    toGroupId: row.to_group_id,
    toGroupName: row.to_group_name,
    action: row.action,
    actor: row.actor,
    reason: row.reason ?? undefined,
    createdAt: row.created_at,
  };
}

function isMissingSchemaError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    Boolean(err.message && err.message.includes('Could not find the table'))
  );
}

interface RegistryContextValue {
  currentPage: AppPage;
  navigate: (page: AppPage) => void;
  groups: Group[];
  students: Student[];
  history: GroupHistoryEntry[];
  adminUser: AdminProfile | null;
  activeStudentId: string | null;
  setActiveStudentId: (studentId: string | null) => void;
  isLoading: boolean;
  schemaReady: boolean;
  dbError: string | null;
  refreshData: () => Promise<void>;
  getGroupOccupancy: (groupId: string) => number;
  getGroupStudents: (groupId: string) => Student[];
  isGroupFull: (groupId: string) => boolean;
  registerStudent: (input: RegistrationInput) => Promise<ActionResult<Student>>;
  transferStudent: (
    studentRecordId: string,
    targetGroupId: string,
    reason?: string
  ) => Promise<ActionResult>;
  updateStudent: (
    studentRecordId: string,
    updates: Partial<Pick<Student, 'fullName' | 'department' | 'academicYear' | 'notes'>>
  ) => Promise<ActionResult<Student>>;
  deleteStudent: (studentRecordId: string, reason?: string) => Promise<ActionResult>;
  updateGroup: (
    groupId: string,
    updates: Partial<Pick<Group, 'assignmentName' | 'description'>>
  ) => Promise<ActionResult<Group>>;
  loginAdmin: (email: string, password: string) => Promise<ActionResult<AdminProfile>>;
  logoutAdmin: () => Promise<void>;
  isPasswordRecovery: boolean;
  requestPasswordReset: (email: string) => Promise<ActionResult>;
  completePasswordReset: (newPassword: string) => Promise<ActionResult>;
  cancelPasswordRecovery: () => Promise<void>;
}

const RegistryContext = createContext<RegistryContextValue | null>(null);

const ADMIN_PAGES: AppPage[] = [
  'admin-dashboard',
  'student-management',
  'group-management',
  'reports',
];

export function RegistryProvider({ children }: { children: React.ReactNode }) {
  const [currentPage, setCurrentPage] = useState<AppPage>('register');
  const [groups, setGroups] = useState<Group[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [history, setHistory] = useState<GroupHistoryEntry[]>([]);
  const [adminUser, setAdminUser] = useState<AdminProfile | null>(null);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem('it_second_year_active_student_id');
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [schemaReady, setSchemaReady] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(() => {
    try {
      const hasHashRecovery = window.location.hash.includes('type=recovery');
      const hasQueryRecovery =
        new URLSearchParams(window.location.search).get('type') === 'recovery';
      return hasHashRecovery || hasQueryRecovery;
    } catch {
      return false;
    }
  });

  const persistActiveStudentId = useCallback((studentId: string | null) => {
    setActiveStudentId(studentId);
    try {
      if (studentId) {
        window.localStorage.setItem('it_second_year_active_student_id', studentId);
      } else {
        window.localStorage.removeItem('it_second_year_active_student_id');
      }
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, []);

  const refreshData = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setSchemaReady(false);
      setDbError('Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) are missing.');
      setIsLoading(false);
      return;
    }

    try {
      const [groupsRes, studentsRes, historyRes] = await Promise.all([
        supabase.from('groups').select('*').order('code', { ascending: true }),
        supabase.from('students').select('*').order('registered_at', { ascending: false }),
        supabase.from('group_history').select('*').order('created_at', { ascending: false }),
      ]);

      const firstError = groupsRes.error || studentsRes.error || historyRes.error;
      if (firstError) {
        if (isMissingSchemaError(firstError)) {
          setSchemaReady(false);
          setDbError(
            'Connected to Supabase project, but database tables (groups, students, admin_profiles, group_history) have not been created yet. Run supabase/schema.sql in your Supabase SQL Editor.'
          );
        } else {
          setDbError(firstError.message);
        }
        return;
      }

      setSchemaReady(true);
      setDbError(null);
      setGroups(((groupsRes.data ?? []) as DbGroupRow[]).map(mapGroup));
      setStudents(((studentsRes.data ?? []) as DbStudentRow[]).map(mapStudent));
      setHistory(((historyRes.data ?? []) as DbHistoryRow[]).map(mapHistory));
    } catch (err) {
      setDbError(err instanceof Error ? err.message : 'Failed to connect to Supabase.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadAdminProfile = useCallback(async (userId: string): Promise<AdminProfile | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('admin_profiles')
      .select('id, email, full_name, role')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) return null;
    const row = data as DbAdminProfileRow;
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      role: row.role,
    };
  }, []);

  // Load initial database state & wire Supabase Auth + Realtime
  useEffect(() => {
    void refreshData();

    const client = supabase;
    if (!client) return;

    const hasRecoverySignal =
      window.location.hash.includes('type=recovery') ||
      new URLSearchParams(window.location.search).get('type') === 'recovery';
    if (hasRecoverySignal) {
      setIsPasswordRecovery(true);
      setCurrentPage('admin-login');
    }

    void client.auth.getSession().then(async ({ data }) => {
      const userId = data.session?.user?.id;
      if (userId) {
        const profile = await loadAdminProfile(userId);
        setAdminUser(profile);
      } else {
        setAdminUser(null);
      }
    });

    const { data: authSub } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
        setCurrentPage('admin-login');
      }
      const userId = session?.user?.id;
      if (!userId) {
        setAdminUser(null);
        return;
      }
      void loadAdminProfile(userId).then((profile) => {
        setAdminUser(profile);
      });
    });

    const channel = client
      .channel('it-second-year-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups' },
        () => {
          void refreshData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'students' },
        () => {
          void refreshData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_history' },
        () => {
          void refreshData();
        }
      )
      .subscribe();

    return () => {
      authSub.subscription.unsubscribe();
      void client.removeChannel(channel);
    };
  }, [loadAdminProfile, refreshData]);

  const navigate = useCallback(
    (page: AppPage) => {
      if (ADMIN_PAGES.includes(page) && !adminUser) {
        setCurrentPage('admin-login');
        return;
      }
      setCurrentPage(page);
    },
    [adminUser]
  );

  const getGroupStudents = useCallback(
    (groupId: string) => students.filter((s) => s.groupId === groupId),
    [students]
  );

  const getGroupOccupancy = useCallback(
    (groupId: string) => students.filter((s) => s.groupId === groupId).length,
    [students]
  );

  const isGroupFull = useCallback(
    (groupId: string) => {
      const group = groups.find((g) => g.id === groupId);
      const maxCap = group?.maxCapacity ?? MAX_GROUP_CAPACITY;
      return getGroupOccupancy(groupId) >= maxCap;
    },
    [getGroupOccupancy, groups]
  );

  const registerStudent = useCallback(
    async (input: RegistrationInput): Promise<ActionResult<Student>> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase client is not configured.' };
      }

      const normalizedStudentId = input.studentId.trim();
      const fullName = input.fullName.trim();

      if (!/^\d{3}$/.test(normalizedStudentId)) {
        return {
          ok: false,
          error: 'ID Card must be exactly 3 digits (example: 420).',
        };
      }

      if (fullName.length < 2) {
        return {
          ok: false,
          error: 'Please enter the student full name (at least 2 characters).',
        };
      }

      const { data, error } = await supabase.rpc('register_student', {
        p_student_id: normalizedStudentId,
        p_full_name: fullName,
        p_group_id: input.groupId,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      if (!data) {
        return { ok: false, error: 'Registration failed to return student record.' };
      }

      const created = mapStudent(data as DbStudentRow);
      persistActiveStudentId(created.studentId);
      await refreshData();
      return { ok: true, data: created };
    },
    [persistActiveStudentId, refreshData]
  );

  const transferStudent = useCallback(
    async (
      studentRecordId: string,
      targetGroupId: string,
      reason?: string
    ): Promise<ActionResult> => {
      if (!supabase || !adminUser) {
        return { ok: false, error: 'Admin permissions required to transfer students.' };
      }

      const { error } = await supabase.rpc('transfer_student', {
        p_student_record_id: studentRecordId,
        p_target_group_id: targetGroupId,
        p_reason: reason?.trim() || null,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      await refreshData();
      return { ok: true };
    },
    [adminUser, refreshData]
  );

  const updateStudent = useCallback(
    async (
      studentRecordId: string,
      updates: Partial<Pick<Student, 'fullName' | 'department' | 'academicYear' | 'notes'>>
    ): Promise<ActionResult<Student>> => {
      if (!supabase || !adminUser) {
        return { ok: false, error: 'Admin permissions required to modify student records.' };
      }

      const trimmedName = updates.fullName?.trim();
      if (trimmedName !== undefined && trimmedName.length < 2) {
        return { ok: false, error: 'Full name must be at least 2 characters.' };
      }

      const payload: Record<string, string | null> = {};
      if (trimmedName !== undefined) payload.full_name = trimmedName;
      if (updates.department !== undefined) payload.department = updates.department;
      if (updates.academicYear !== undefined) payload.academic_year = updates.academicYear;
      if (updates.notes !== undefined) payload.notes = updates.notes.trim() || null;

      const { data, error } = await supabase
        .from('students')
        .update(payload)
        .eq('id', studentRecordId)
        .select('*')
        .single();

      if (error) {
        return { ok: false, error: error.message };
      }

      await refreshData();
      return { ok: true, data: mapStudent(data as DbStudentRow) };
    },
    [adminUser, refreshData]
  );

  const deleteStudent = useCallback(
    async (studentRecordId: string, reason?: string): Promise<ActionResult> => {
      if (!supabase || !adminUser) {
        return { ok: false, error: 'Admin permissions required to delete student records.' };
      }

      const deletedTarget = students.find((s) => s.id === studentRecordId);

      const { error } = await supabase.rpc('delete_student_record', {
        p_student_record_id: studentRecordId,
        p_reason: reason?.trim() || null,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      if (deletedTarget && activeStudentId === deletedTarget.studentId) {
        persistActiveStudentId(null);
      }
      await refreshData();
      return { ok: true };
    },
    [activeStudentId, adminUser, persistActiveStudentId, refreshData, students]
  );

  const updateGroup = useCallback(
    async (
      groupId: string,
      updates: Partial<Pick<Group, 'assignmentName' | 'description'>>
    ): Promise<ActionResult<Group>> => {
      if (!supabase || !adminUser) {
        return { ok: false, error: 'Admin permissions required to edit group details.' };
      }

      const payload: Record<string, string> = {};
      if (updates.assignmentName !== undefined) {
        payload.assignment_name = updates.assignmentName.trim();
      }
      if (updates.description !== undefined) {
        payload.description = updates.description.trim();
      }

      const { data, error } = await supabase
        .from('groups')
        .update(payload)
        .eq('id', groupId)
        .select('*')
        .single();

      if (error) {
        return { ok: false, error: error.message };
      }

      await refreshData();
      return { ok: true, data: mapGroup(data as DbGroupRow) };
    },
    [adminUser, refreshData]
  );

  const loginAdmin = useCallback(
    async (email: string, password: string): Promise<ActionResult<AdminProfile>> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase client is not configured.' };
      }

      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !password) {
        return { ok: false, error: 'Please enter both admin email and password.' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.user) {
        return { ok: false, error: error?.message || 'Invalid admin credentials.' };
      }

      const profile = await loadAdminProfile(data.user.id);
      if (!profile) {
        await supabase.auth.signOut();
        return {
          ok: false,
          error:
            'This account is signed in, but is not authorized in admin_profiles. Ask a database administrator to add your user ID to public.admin_profiles.',
        };
      }

      setAdminUser(profile);
      setCurrentPage('admin-dashboard');
      return { ok: true, data: profile };
    },
    [loadAdminProfile]
  );

  const logoutAdmin = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAdminUser(null);
    setIsPasswordRecovery(false);
    setCurrentPage('admin-login');
  }, []);

  const requestPasswordReset = useCallback(
    async (email: string): Promise<ActionResult> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase client is not configured.' };
      }

      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !trimmedEmail.includes('@')) {
        return { ok: false, error: 'Please enter a valid admin email address.' };
      }

      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: window.location.origin,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      return { ok: true };
    },
    []
  );

  const completePasswordReset = useCallback(
    async (newPassword: string): Promise<ActionResult> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase client is not configured.' };
      }

      if (newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters.' };
      }

      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      setIsPasswordRecovery(false);
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // Ignore history errors
      }

      if (data.user) {
        const profile = await loadAdminProfile(data.user.id);
        if (profile) {
          setAdminUser(profile);
          setCurrentPage('admin-dashboard');
          return { ok: true };
        }
      }

      await supabase.auth.signOut();
      setAdminUser(null);
      return {
        ok: false,
        error:
          'Password updated, but this account is not listed in public.admin_profiles.',
      };
    },
    [loadAdminProfile]
  );

  const cancelPasswordRecovery = useCallback(async () => {
    setIsPasswordRecovery(false);
    try {
      window.history.replaceState({}, document.title, window.location.pathname);
    } catch {
      // Ignore history errors
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAdminUser(null);
    setCurrentPage('admin-login');
  }, []);

  const value = useMemo<RegistryContextValue>(
    () => ({
      currentPage,
      navigate,
      groups,
      students,
      history,
      adminUser,
      activeStudentId,
      setActiveStudentId: persistActiveStudentId,
      isLoading,
      schemaReady,
      dbError,
      refreshData,
      getGroupOccupancy,
      getGroupStudents,
      isGroupFull,
      registerStudent,
      transferStudent,
      updateStudent,
      deleteStudent,
      updateGroup,
      loginAdmin,
      logoutAdmin,
      isPasswordRecovery,
      requestPasswordReset,
      completePasswordReset,
      cancelPasswordRecovery,
    }),
    [
      currentPage,
      navigate,
      groups,
      students,
      history,
      adminUser,
      activeStudentId,
      persistActiveStudentId,
      isLoading,
      schemaReady,
      dbError,
      refreshData,
      getGroupOccupancy,
      getGroupStudents,
      isGroupFull,
      registerStudent,
      transferStudent,
      updateStudent,
      deleteStudent,
      updateGroup,
      loginAdmin,
      logoutAdmin,
      isPasswordRecovery,
      requestPasswordReset,
      completePasswordReset,
      cancelPasswordRecovery,
    ]
  );

  return <RegistryContext.Provider value={value}>{children}</RegistryContext.Provider>;
}

export function useRegistry() {
  const ctx = useContext(RegistryContext);
  if (!ctx) {
    throw new Error('useRegistry must be used inside RegistryProvider');
  }
  return ctx;
}
