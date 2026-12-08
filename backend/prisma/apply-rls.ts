import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';

/**
 * Splits a PostgreSQL script into individual statements while preserving
 * dollar-quoted blocks ($$ ... $$) and stripping line comments (-- ...).
 */
function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inDollarQuote = false;
  let inSingleQuote = false;

  const lines = sql.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!inDollarQuote && !inSingleQuote && (trimmed === '' || trimmed.startsWith('--'))) {
      continue;
    }

    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      const next = line[i + 1];

      if (!inSingleQuote && ch === '$' && next === '$') {
        inDollarQuote = !inDollarQuote;
        current += '$$';
        i++;
        continue;
      }

      if (!inDollarQuote && ch === "'") {
        inSingleQuote = !inSingleQuote;
        current += ch;
        continue;
      }

      if (!inDollarQuote && !inSingleQuote && ch === ';') {
        const stmt = current.trim();
        if (stmt.length > 0) {
          statements.push(stmt);
        }
        current = '';
        continue;
      }

      current += ch;
    }

    current += '\n';
  }

  const trailing = current.trim();
  if (trailing.length > 0) {
    statements.push(trailing);
  }

  return statements;
}

async function main() {
  const directUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!directUrl) {
    throw new Error('DIRECT_URL or DATABASE_URL must be set');
  }

  const prisma = new PrismaClient({
    datasources: { db: { url: directUrl } },
  });

  try {
    const sqlPath = join(__dirname, 'rls.sql');
    const sql = readFileSync(sqlPath, 'utf8');
    const statements = splitSqlStatements(sql);

    await prisma.$transaction(
      async (tx) => {
        for (const stmt of statements) {
          await tx.$executeRawUnsafe(stmt);
        }
      },
      { maxWait: 10000, timeout: 60000 },
    );

    console.log(
      `Successfully applied PostgreSQL Row-Level Security policies (${statements.length} statements).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Failed to apply RLS policies:', err);
  process.exit(1);
});
