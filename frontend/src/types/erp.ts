export type RoleScope = 'PLATFORM' | 'SCHOOL';
export type SchoolStatus = 'PENDING_APPROVAL' | 'ACTIVE' | 'SUSPENDED' | 'REJECTED';
export type BoardType = 'CBSE' | 'ICSE' | 'STATE_BOARD' | 'IB' | 'OTHER';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'LOCKED';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  schoolId: string | null;
  isPlatformUser: boolean;
  scope: RoleScope;
  roles: string[];
  permissions: string[];
}

export interface SchoolSummary {
  id: string;
  code: string;
  name: string;
  slug: string;
  board: BoardType;
  status: SchoolStatus;
  city?: string;
  state?: string;
}

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  monthlyPriceInr: number;
  annualPriceInr: number;
  maxStudents: number;
  maxTeachers: number;
  maxAdminUsers: number;
  storageLimitMb: number;
  isCustom: boolean;
  isActive: boolean;
  features?: Array<{
    id: string;
    featureKey: string;
    label: string;
    isEnabled: boolean;
  }>;
  _count?: { subscriptions: number };
}

export interface AcademicSession {
  id: string;
  schoolId: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}
