export type GroupCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export interface Group {
  id: string;
  code: GroupCode;
  name: string; // 'A' through 'G'
  assignmentName: string;
  description: string;
  maxCapacity: number; // Strictly 5 per group
  createdAt: string;
}

export interface Student {
  id: string;
  studentId: string; // Unique 3-digit ID Card number, e.g., 420
  fullName: string;
  department: string;
  academicYear: string;
  groupId: string;
  notes?: string;
  registeredAt: string;
  updatedAt: string;
}

export type HistoryActionType = 'registered' | 'transferred' | 'removed';

export interface GroupHistoryEntry {
  id: string;
  studentRecordId: string | null;
  studentId: string;
  studentName: string;
  fromGroupId: string | null;
  fromGroupName: string | null;
  toGroupId: string | null;
  toGroupName: string | null;
  action: HistoryActionType;
  actor: string;
  reason?: string;
  createdAt: string;
}

export interface AdminProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'coordinator';
}

export type AppPage =
  | 'register'
  | 'student-dashboard'
  | 'admin-login'
  | 'admin-dashboard'
  | 'student-management'
  | 'group-management'
  | 'reports';

export interface RegistrationInput {
  studentId: string;
  fullName: string;
  department: string;
  academicYear: string;
  groupId: string;
  notes?: string;
}

export interface ActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}
