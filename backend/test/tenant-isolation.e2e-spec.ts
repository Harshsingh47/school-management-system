import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient, SchoolStatus } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TenantPrismaService } from '../src/database/tenant-prisma.service';

describe('Multi-Tenant Isolation, Auth & RBAC (e2e)', () => {
  let app: INestApplication;
  let tenantPrisma: TenantPrismaService;
  let ownerPrisma: PrismaClient;

  let superAdminToken: string;
  let schoolAToken: string;
  let schoolARefresh: string;
  let schoolAId: string;
  let schoolBToken: string;
  let schoolBId: string;
  let schoolBUserId: string;
  let schoolBSessionId: string;

  const createdUserEmails: string[] = [];
  const createdSchoolCodes: string[] = [];
  const createdSessionNames: string[] = [];

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    tenantPrisma = app.get(TenantPrismaService);
    ownerPrisma = new PrismaClient({
      datasources: { db: { url: process.env.DIRECT_URL || process.env.DATABASE_URL } },
    });
  });

  afterAll(async () => {
    // Clean up test artifacts with owner privileges so seeded state remains tidy
    if (createdUserEmails.length > 0) {
      await ownerPrisma.user.deleteMany({
        where: { email: { in: createdUserEmails } },
      });
    }
    if (createdSchoolCodes.length > 0) {
      await ownerPrisma.school.deleteMany({
        where: { code: { in: createdSchoolCodes } },
      });
    }
    await ownerPrisma.academicSession.deleteMany({
      where: { name: { in: ['2027-28-TEST', ...createdSessionNames] } },
    });
    await ownerPrisma.$disconnect();
    await app.close();
  });

  it('GET /api/v1/health returns connected database', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('logs in Super Admin and both seeded School Admins', async () => {
    const saRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'superadmin@vidyaerp.in', password: 'SuperAdmin@2026!' })
      .expect(200);
    expect(saRes.body.user.scope).toBe('PLATFORM');
    superAdminToken = saRes.body.accessToken;

    const aRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@bvmblr.edu.in', password: 'SchoolAdmin@2026!' })
      .expect(200);
    expect(aRes.body.user.scope).toBe('SCHOOL');
    schoolAToken = aRes.body.accessToken;
    schoolARefresh = aRes.body.refreshToken;
    schoolAId = aRes.body.school.id;

    const bRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@stxavierpune.edu.in', password: 'SchoolAdmin@2026!' })
      .expect(200);
    expect(bRes.body.user.scope).toBe('SCHOOL');
    schoolBToken = bRes.body.accessToken;
    schoolBId = bRes.body.school.id;
    schoolBUserId = bRes.body.user.id;
    expect(schoolAId).not.toBe(schoolBId);

    const bSessions = await request(app.getHttpServer())
      .get('/api/v1/school/sessions')
      .set('Authorization', `Bearer ${schoolBToken}`)
      .expect(200);
    schoolBSessionId = bSessions.body[0].id;
  });

  it('isolates users and academic sessions between School A and School B', async () => {
    const teacherEmail = `teacher.iso.${Date.now()}@bvmblr.edu.in`;
    createdUserEmails.push(teacherEmail);

    const createdUser = await request(app.getHttpServer())
      .post('/api/v1/school/users')
      .set('Authorization', `Bearer ${schoolAToken}`)
      .send({
        fullName: 'Anita Sharma',
        email: teacherEmail,
        password: 'TeacherPass@2026!',
        roleCode: 'TEACHER',
      })
      .expect(201);

    const sessionName = `2027-28-${Date.now().toString().slice(-4)}`;
    createdSessionNames.push(sessionName);

    await request(app.getHttpServer())
      .post('/api/v1/school/sessions')
      .set('Authorization', `Bearer ${schoolAToken}`)
      .send({
        name: sessionName,
        startDate: '2027-04-01',
        endDate: '2028-03-31',
        isActive: false,
      })
      .expect(201);

    // School B must NOT see School A's teacher or session
    const bUsersRes = await request(app.getHttpServer())
      .get('/api/v1/school/users')
      .set('Authorization', `Bearer ${schoolBToken}`)
      .expect(200);
    expect(
      bUsersRes.body.some((u: { email: string }) => u.email === teacherEmail),
    ).toBe(false);

    const bSessionsRes = await request(app.getHttpServer())
      .get('/api/v1/school/sessions')
      .set('Authorization', `Bearer ${schoolBToken}`)
      .expect(200);
    expect(
      bSessionsRes.body.some((s: { name: string }) => s.name === sessionName),
    ).toBe(false);

    // Cross-tenant header spoofing must fail with 403
    await request(app.getHttpServer())
      .get('/api/v1/school/users')
      .set('Authorization', `Bearer ${schoolBToken}`)
      .set('X-School-Id', schoolAId)
      .expect(403);

    // Cross-tenant mutations must fail with 404 (hidden by tenant scope + RLS)
    await request(app.getHttpServer())
      .patch(`/api/v1/school/users/${schoolBUserId}/status`)
      .set('Authorization', `Bearer ${schoolAToken}`)
      .send({ status: 'INACTIVE' })
      .expect(404);

    await request(app.getHttpServer())
      .patch(`/api/v1/school/sessions/${schoolBSessionId}/activate`)
      .set('Authorization', `Bearer ${schoolAToken}`)
      .expect(404);

    // Teacher in School A cannot create users (RBAC check)
    const teacherLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: teacherEmail, password: 'TeacherPass@2026!' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/school/users')
      .set('Authorization', `Bearer ${teacherLogin.body.accessToken}`)
      .send({
        fullName: 'Unauthorized User',
        email: `unauth.${Date.now()}@bvmblr.edu.in`,
        password: 'Password@2026!',
        roleCode: 'STAFF',
      })
      .expect(403);

    expect(createdUser.body.email).toBe(teacherEmail);
  });

  it('enforces PostgreSQL Row-Level Security directly at DB engine level', async () => {
    // Querying users WITHOUT any WHERE clause inside School B tenant context
    const schoolBVisibleUsers = await tenantPrisma.runInTenant(schoolBId, (tx) =>
      tx.user.findMany({ select: { id: true, schoolId: true, email: true } }),
    );
    expect(schoolBVisibleUsers.length).toBeGreaterThan(0);
    for (const u of schoolBVisibleUsers) {
      expect(u.schoolId).toBe(schoolBId);
    }

    // Querying without tenant context via authLookup with empty email returns 0 schools
    const zeroSchools = await tenantPrisma.runInAuthLookup({}, (tx) =>
      tx.school.findMany(),
    );
    expect(zeroSchools).toHaveLength(0);
  });

  it('enforces scope separation between Super Admin and School Admin', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/super-admin/schools')
      .set('Authorization', `Bearer ${schoolAToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/school/dashboard')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(403);
  });

  it('handles school registration, pending login block, approval, login, and suspension', async () => {
    const suffix = Date.now().toString().slice(-6);
    const schoolCode = `TEST-${suffix}`;
    const adminEmail = `admin.${suffix}@newschool.edu.in`;
    createdSchoolCodes.push(schoolCode);
    createdUserEmails.push(adminEmail);

    const regRes = await request(app.getHttpServer())
      .post('/api/v1/schools/register')
      .send({
        schoolName: `Sunrise Academy ${suffix}`,
        schoolCode,
        board: 'CBSE',
        schoolEmail: `info.${suffix}@newschool.edu.in`,
        schoolPhone: '+91-9811122233',
        addressLine1: '101 Civil Lines',
        city: 'Jaipur',
        state: 'Rajasthan',
        pincode: '302006',
        planCode: 'STARTER',
        adminFullName: 'Meera Rathore',
        adminEmail,
        adminPassword: 'NewSchool@2026!',
      })
      .expect(201);

    const newSchoolId = regRes.body.school.id;
    expect(regRes.body.school.status).toBe(SchoolStatus.PENDING_APPROVAL);

    // Login blocked while PENDING_APPROVAL
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: 'NewSchool@2026!' })
      .expect(403);

    // Super Admin approves school
    await request(app.getHttpServer())
      .patch(`/api/v1/super-admin/schools/${newSchoolId}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: SchoolStatus.ACTIVE })
      .expect(200);

    // Login succeeds after approval
    const approvedLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: 'NewSchool@2026!' })
      .expect(200);

    const newSchoolToken = approvedLogin.body.accessToken;
    await request(app.getHttpServer())
      .get('/api/v1/school/dashboard')
      .set('Authorization', `Bearer ${newSchoolToken}`)
      .expect(200);

    // Super Admin suspends school -> immediate access revocation
    await request(app.getHttpServer())
      .patch(`/api/v1/super-admin/schools/${newSchoolId}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: SchoolStatus.SUSPENDED, reason: 'Testing suspension' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/school/dashboard')
      .set('Authorization', `Bearer ${newSchoolToken}`)
      .expect(401);
  });

  it('rotates refresh tokens and revokes sessions on token reuse', async () => {
    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: schoolARefresh })
      .expect(200);

    expect(refreshRes.body.accessToken).toBeDefined();
    expect(refreshRes.body.refreshToken).toBeDefined();
    expect(refreshRes.body.refreshToken).not.toBe(schoolARefresh);

    // Replaying old refresh token triggers reuse detection -> 401
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: schoolARefresh })
      .expect(401);

    // New rotated token should also now be revoked due to reuse detection
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refreshRes.body.refreshToken })
      .expect(401);
  });
});
