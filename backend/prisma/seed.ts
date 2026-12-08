import 'dotenv/config';
import * as argon2 from 'argon2';
import {
  BoardType,
  PrismaClient,
  RoleScope,
  SchoolStatus,
  SubscriptionBillingCycle,
  SubscriptionStatus,
  UserStatus,
} from '@prisma/client';

const directUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
const prisma = new PrismaClient({
  datasources: { db: { url: directUrl } },
});

const PERMISSIONS = [
  // Platform permissions
  { key: 'platform:schools:read', module: 'platform', description: 'View registered schools across the platform' },
  { key: 'platform:schools:manage', module: 'platform', description: 'Approve, reject, activate, or suspend schools' },
  { key: 'platform:plans:read', module: 'platform', description: 'View subscription plans' },
  { key: 'platform:plans:manage', module: 'platform', description: 'Create and edit subscription plans and assignments' },
  { key: 'platform:analytics:read', module: 'platform', description: 'View platform-wide revenue and adoption analytics' },
  { key: 'platform:audit:read', module: 'platform', description: 'View platform audit logs' },

  // School administration permissions
  { key: 'school:dashboard:read', module: 'school', description: 'View school dashboard summary' },
  { key: 'school:settings:read', module: 'school', description: 'View school profile and settings' },
  { key: 'school:settings:manage', module: 'school', description: 'Update school profile and settings' },
  { key: 'users:read', module: 'users', description: 'View school users and roles' },
  { key: 'users:manage', module: 'users', description: 'Create, update, and deactivate school users' },
  { key: 'roles:read', module: 'roles', description: 'View school roles and permissions' },
  { key: 'roles:manage', module: 'roles', description: 'Manage school role assignments' },
  { key: 'academics:sessions:read', module: 'academics', description: 'View academic sessions' },
  { key: 'academics:sessions:manage', module: 'academics', description: 'Create and activate academic sessions' },
  { key: 'audit:read', module: 'audit', description: 'View school audit logs' },

  // Reserved module permissions for upcoming milestones
  { key: 'students:read', module: 'students', description: 'View student directory and profiles' },
  { key: 'students:manage', module: 'students', description: 'Admit, edit, promote, and transfer students' },
  { key: 'staff:read', module: 'staff', description: 'View teachers and staff' },
  { key: 'staff:manage', module: 'staff', description: 'Create and manage teachers and staff' },
  { key: 'attendance:read', module: 'attendance', description: 'View attendance records and reports' },
  { key: 'attendance:mark', module: 'attendance', description: 'Mark daily student or staff attendance' },
  { key: 'fees:read', module: 'fees', description: 'View fee structures, dues, and receipts' },
  { key: 'fees:collect', module: 'fees', description: 'Record fee payments and generate receipts' },
  { key: 'exams:read', module: 'exams', description: 'View examinations and results' },
  { key: 'exams:manage', module: 'exams', description: 'Configure exams and enter marks' },
  { key: 'reports:read', module: 'reports', description: 'View and export reports' },
];

const ROLE_DEFINITIONS: Array<{
  code: string;
  name: string;
  description: string;
  scope: RoleScope;
  permissions: string[];
}> = [
  {
    code: 'SUPER_ADMIN',
    name: 'Super Admin',
    description: 'Full SaaS platform administration across all schools and billing.',
    scope: RoleScope.PLATFORM,
    permissions: [
      'platform:schools:read',
      'platform:schools:manage',
      'platform:plans:read',
      'platform:plans:manage',
      'platform:analytics:read',
      'platform:audit:read',
    ],
  },
  {
    code: 'PLATFORM_SUPPORT',
    name: 'Platform Support Admin',
    description: 'Read-only platform support and onboarding assistance.',
    scope: RoleScope.PLATFORM,
    permissions: ['platform:schools:read', 'platform:plans:read', 'platform:analytics:read', 'platform:audit:read'],
  },
  {
    code: 'SCHOOL_OWNER',
    name: 'School Owner',
    description: 'Full control over the school tenant.',
    scope: RoleScope.SCHOOL,
    permissions: PERMISSIONS.filter((p) => !p.key.startsWith('platform:')).map((p) => p.key),
  },
  {
    code: 'SCHOOL_ADMIN',
    name: 'School Administrator',
    description: 'Complete school administration, users, academics, and operations.',
    scope: RoleScope.SCHOOL,
    permissions: PERMISSIONS.filter((p) => !p.key.startsWith('platform:')).map((p) => p.key),
  },
  {
    code: 'PRINCIPAL',
    name: 'Principal',
    description: 'Academic oversight, staff monitoring, attendance, and examination reports.',
    scope: RoleScope.SCHOOL,
    permissions: [
      'school:dashboard:read',
      'school:settings:read',
      'users:read',
      'roles:read',
      'academics:sessions:read',
      'students:read',
      'staff:read',
      'attendance:read',
      'fees:read',
      'exams:read',
      'exams:manage',
      'reports:read',
      'audit:read',
    ],
  },
  {
    code: 'TEACHER',
    name: 'Teacher',
    description: 'Assigned classes, attendance marking, homework, and marks entry.',
    scope: RoleScope.SCHOOL,
    permissions: [
      'school:dashboard:read',
      'academics:sessions:read',
      'students:read',
      'attendance:read',
      'attendance:mark',
      'exams:read',
      'exams:manage',
    ],
  },
  {
    code: 'ACCOUNTANT',
    name: 'Accountant',
    description: 'Fee collection, payment entries, receipts, and financial summaries.',
    scope: RoleScope.SCHOOL,
    permissions: [
      'school:dashboard:read',
      'academics:sessions:read',
      'students:read',
      'fees:read',
      'fees:collect',
      'reports:read',
    ],
  },
  {
    code: 'ADMISSION_OFFICER',
    name: 'Admission Officer',
    description: 'Student admissions and profile onboarding.',
    scope: RoleScope.SCHOOL,
    permissions: ['school:dashboard:read', 'academics:sessions:read', 'students:read', 'students:manage'],
  },
  {
    code: 'STAFF',
    name: 'Staff',
    description: 'General non-teaching administrative staff access.',
    scope: RoleScope.SCHOOL,
    permissions: ['school:dashboard:read', 'academics:sessions:read'],
  },
  {
    code: 'PARENT',
    name: 'Parent',
    description: 'Parent portal for viewing child attendance, fees, and results.',
    scope: RoleScope.SCHOOL,
    permissions: ['school:dashboard:read', 'academics:sessions:read', 'attendance:read', 'fees:read', 'exams:read'],
  },
  {
    code: 'STUDENT',
    name: 'Student',
    description: 'Student portal for timetable, attendance, homework, and results.',
    scope: RoleScope.SCHOOL,
    permissions: ['school:dashboard:read', 'academics:sessions:read', 'attendance:read', 'exams:read'],
  },
];

const PLANS = [
  {
    code: 'STARTER',
    name: 'Starter',
    description: 'Ideal for small and growing private schools up to 200 students.',
    monthlyPriceInr: 999,
    annualPriceInr: 9990,
    maxStudents: 200,
    maxTeachers: 25,
    maxAdminUsers: 5,
    storageLimitMb: 2048,
    isCustom: false,
    features: [
      { featureKey: 'students', label: 'Student & Admission Management', isEnabled: true },
      { featureKey: 'attendance', label: 'Daily Attendance Tracking', isEnabled: true },
      { featureKey: 'fees', label: 'Fee Collection & Receipts', isEnabled: true },
      { featureKey: 'notices', label: 'In-App Notices', isEnabled: true },
      { featureKey: 'exams', label: 'Examinations & Report Cards', isEnabled: false },
    ],
  },
  {
    code: 'GROWTH',
    name: 'Growth',
    description: 'Complete academic and fee operations for mid-sized CBSE/ICSE/State schools.',
    monthlyPriceInr: 1999,
    annualPriceInr: 19990,
    maxStudents: 500,
    maxTeachers: 60,
    maxAdminUsers: 12,
    storageLimitMb: 5120,
    isCustom: false,
    features: [
      { featureKey: 'students', label: 'Student & Admission Management', isEnabled: true },
      { featureKey: 'attendance', label: 'Daily Attendance Tracking', isEnabled: true },
      { featureKey: 'fees', label: 'Fee Collection & Receipts', isEnabled: true },
      { featureKey: 'exams', label: 'Examinations & Report Cards', isEnabled: true },
      { featureKey: 'timetable', label: 'Timetable & Homework', isEnabled: true },
    ],
  },
  {
    code: 'PROFESSIONAL',
    name: 'Professional',
    description: 'Full-featured ERP with portals and advanced reporting up to 1,500 students.',
    monthlyPriceInr: 3999,
    annualPriceInr: 39990,
    maxStudents: 1500,
    maxTeachers: 150,
    maxAdminUsers: 30,
    storageLimitMb: 15360,
    isCustom: false,
    features: [
      { featureKey: 'students', label: 'Student & Admission Management', isEnabled: true },
      { featureKey: 'attendance', label: 'Daily Attendance Tracking', isEnabled: true },
      { featureKey: 'fees', label: 'Fee Collection & Receipts', isEnabled: true },
      { featureKey: 'exams', label: 'Examinations & Report Cards', isEnabled: true },
      { featureKey: 'portals', label: 'Parent, Student & Teacher Portals', isEnabled: true },
    ],
  },
  {
    code: 'ENTERPRISE',
    name: 'Enterprise',
    description: 'Custom deployment limits and dedicated support for large institutions and groups.',
    monthlyPriceInr: 0,
    annualPriceInr: 0,
    maxStudents: 10000,
    maxTeachers: 1000,
    maxAdminUsers: 150,
    storageLimitMb: 102400,
    isCustom: true,
    features: [
      { featureKey: 'all_modules', label: 'All ERP Modules Enabled', isEnabled: true },
      { featureKey: 'priority_support', label: 'Dedicated Onboarding & Support', isEnabled: true },
    ],
  },
];

async function seedPermissionsAndRoles() {
  const permissionMap = new Map<string, string>();

  for (const perm of PERMISSIONS) {
    const upserted = await prisma.permission.upsert({
      where: { key: perm.key },
      update: { module: perm.module, description: perm.description },
      create: perm,
    });
    permissionMap.set(perm.key, upserted.id);
  }

  const roleMap = new Map<string, string>();
  for (const roleDef of ROLE_DEFINITIONS) {
    let role = await prisma.role.findFirst({
      where: { schoolId: null, code: roleDef.code },
    });

    if (!role) {
      role = await prisma.role.create({
        data: {
          schoolId: null,
          code: roleDef.code,
          name: roleDef.name,
          description: roleDef.description,
          scope: roleDef.scope,
          isSystem: true,
        },
      });
    } else {
      role = await prisma.role.update({
        where: { id: role.id },
        data: {
          name: roleDef.name,
          description: roleDef.description,
          scope: roleDef.scope,
        },
      });
    }

    roleMap.set(roleDef.code, role.id);

    for (const permKey of roleDef.permissions) {
      const permId = permissionMap.get(permKey);
      if (!permId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
        update: {},
        create: { roleId: role.id, permissionId: permId },
      });
    }
  }

  return roleMap;
}

async function seedPlans() {
  const planMap = new Map<string, string>();
  for (const planDef of PLANS) {
    const { features, ...planData } = planDef;
    const plan = await prisma.subscriptionPlan.upsert({
      where: { code: planData.code },
      update: planData,
      create: planData,
    });
    planMap.set(plan.code, plan.id);

    for (const feat of features) {
      await prisma.planFeature.upsert({
        where: { planId_featureKey: { planId: plan.id, featureKey: feat.featureKey } },
        update: { label: feat.label, isEnabled: feat.isEnabled },
        create: { planId: plan.id, ...feat },
      });
    }
  }
  return planMap;
}

async function seedDemoUsersAndSchools(
  roleMap: Map<string, string>,
  planMap: Map<string, string>,
) {
  const superAdminEmail = 'superadmin@vidyaerp.in';
  const superAdminPasswordHash = await argon2.hash('SuperAdmin@2026!', { type: argon2.argon2id });

  const superAdmin = await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: { fullName: 'Platform Super Admin', isPlatformUser: true, status: UserStatus.ACTIVE },
    create: {
      email: superAdminEmail,
      fullName: 'Platform Super Admin',
      phone: '+91-9800000001',
      passwordHash: superAdminPasswordHash,
      isPlatformUser: true,
      status: UserStatus.ACTIVE,
      schoolId: null,
    },
  });

  const superAdminRoleId = roleMap.get('SUPER_ADMIN')!;
  const existingSuperRole = await prisma.userRole.findFirst({
    where: { userId: superAdmin.id, roleId: superAdminRoleId, schoolId: null },
  });
  if (!existingSuperRole) {
    await prisma.userRole.create({
      data: { userId: superAdmin.id, roleId: superAdminRoleId, schoolId: null },
    });
  }

  // Demo School 1: Active CBSE School
  const demoSchools = [
    {
      code: 'DPS-BLR-01',
      name: 'Bharatiya Vidya Mandir Public School',
      slug: 'bharatiya-vidya-mandir-blr',
      board: BoardType.CBSE,
      affiliationNumber: 'CBSE-830412',
      email: 'contact@bvmblr.edu.in',
      phone: '+91-80-26541234',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560078',
      addressLine1: '42 Outer Ring Road, JP Nagar Phase 6',
      status: SchoolStatus.ACTIVE,
      planCode: 'GROWTH',
      subStatus: SubscriptionStatus.ACTIVE,
      adminEmail: 'admin@bvmblr.edu.in',
      adminName: 'Rajeshwari Nair',
    },
    {
      code: 'SXS-PUNE-02',
      name: 'St. Xavier High School Pune',
      slug: 'st-xavier-pune',
      board: BoardType.ICSE,
      affiliationNumber: 'ICSE-MH-2041',
      email: 'office@stxavierpune.edu.in',
      phone: '+91-20-26124455',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      addressLine1: '18 MG Road, Camp',
      status: SchoolStatus.ACTIVE,
      planCode: 'STARTER',
      subStatus: SubscriptionStatus.TRIAL,
      adminEmail: 'admin@stxavierpune.edu.in',
      adminName: 'Vikram Deshmukh',
    },
  ];

  const schoolAdminRoleId = roleMap.get('SCHOOL_ADMIN')!;
  const schoolAdminHash = await argon2.hash('SchoolAdmin@2026!', { type: argon2.argon2id });

  for (const item of demoSchools) {
    const school = await prisma.school.upsert({
      where: { code: item.code },
      update: {
        name: item.name,
        status: item.status,
        approvedAt: new Date(),
        approvedById: superAdmin.id,
      },
      create: {
        code: item.code,
        name: item.name,
        slug: item.slug,
        board: item.board,
        affiliationNumber: item.affiliationNumber,
        email: item.email,
        phone: item.phone,
        addressLine1: item.addressLine1,
        city: item.city,
        state: item.state,
        pincode: item.pincode,
        country: 'India',
        status: item.status,
        approvedAt: new Date(),
        approvedById: superAdmin.id,
      },
    });

    await prisma.schoolSettings.upsert({
      where: { schoolId: school.id },
      update: {},
      create: {
        schoolId: school.id,
        timezone: 'Asia/Kolkata',
        currency: 'INR',
        dateFormat: 'DD/MM/YYYY',
      },
    });

    await prisma.academicSession.upsert({
      where: { schoolId_name: { schoolId: school.id, name: '2026-27' } },
      update: { isActive: true },
      create: {
        schoolId: school.id,
        name: '2026-27',
        startDate: new Date('2026-04-01'),
        endDate: new Date('2027-03-31'),
        isActive: true,
      },
    });

    const existingSub = await prisma.subscription.findFirst({ where: { schoolId: school.id } });
    if (!existingSub) {
      const now = new Date();
      const trialEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
      await prisma.subscription.create({
        data: {
          schoolId: school.id,
          planId: planMap.get(item.planCode)!,
          billingCycle: SubscriptionBillingCycle.MONTHLY,
          status: item.subStatus,
          startsAt: now,
          trialEndsAt: item.subStatus === SubscriptionStatus.TRIAL ? trialEnd : null,
          endsAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        },
      });
    }

    const adminUser = await prisma.user.upsert({
      where: { email: item.adminEmail },
      update: { schoolId: school.id, fullName: item.adminName, status: UserStatus.ACTIVE },
      create: {
        schoolId: school.id,
        email: item.adminEmail,
        fullName: item.adminName,
        phone: item.phone,
        passwordHash: schoolAdminHash,
        isPlatformUser: false,
        status: UserStatus.ACTIVE,
      },
    });

    await prisma.userRole.upsert({
      where: {
        userId_roleId_schoolId: {
          userId: adminUser.id,
          roleId: schoolAdminRoleId,
          schoolId: school.id,
        },
      },
      update: {},
      create: {
        userId: adminUser.id,
        roleId: schoolAdminRoleId,
        schoolId: school.id,
      },
    });
  }
}

async function main() {
  console.log('Seeding RBAC permissions, roles, subscription plans, and demo accounts...');
  const roleMap = await seedPermissionsAndRoles();
  const planMap = await seedPlans();
  await seedDemoUsersAndSchools(roleMap, planMap);
  console.log('Seed completed successfully.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
