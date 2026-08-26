import bcrypt from 'bcryptjs';
import { pool, withTransaction } from './pool.js';

/**
 * Development seed: one teacher, one student, one course, and the enrolment between them.
 * Idempotent — safe to re-run. Materials are seeded in Phase 2 once ingestion exists.
 */

const SEED_PASSWORD = 'password123';

const users = [
  { email: 'teacher@seu.edu.bd', fullName: 'Radiathun Tasnia', role: 'teacher' as const },
  { email: 'student@seu.edu.bd', fullName: 'Jihad Mahamud', role: 'student' as const },
];

const course = {
  code: 'CSE346',
  title: 'Information System Design and Software Engineering',
  description: 'Lecture slides, lab manuals and notes for CSE 346.',
};

async function run(): Promise<void> {
  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 12);

  await withTransaction(async (client) => {
    const ids = new Map<string, string>();

    for (const user of users) {
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO users (email, password_hash, full_name, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (lower(email)) DO UPDATE SET full_name = EXCLUDED.full_name
         RETURNING id`,
        [user.email, passwordHash, user.fullName, user.role],
      );
      ids.set(user.role, rows[0]!.id);
    }

    const { rows: courseRows } = await client.query<{ id: string }>(
      `INSERT INTO courses (code, title, description, teacher_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (lower(code)) DO UPDATE SET title = EXCLUDED.title
       RETURNING id`,
      [course.code, course.title, course.description, ids.get('teacher')],
    );

    await client.query(
      `INSERT INTO enrollments (course_id, student_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [courseRows[0]!.id, ids.get('student')],
    );
  });

  console.log('Seeded:');
  for (const user of users) console.log(`  ${user.role.padEnd(7)} ${user.email} / ${SEED_PASSWORD}`);
  console.log(`  course  ${course.code} — ${course.title}`);
}

run()
  .catch((error: unknown) => {
    console.error('Seed failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
