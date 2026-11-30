import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '..');

const prisma = new PrismaClient();

async function main() {
  let hasRolesTable = false;
  try {
    await prisma.$queryRawUnsafe('SELECT 1 FROM "roles" LIMIT 1');
    hasRolesTable = true;
  } catch {
    hasRolesTable = false;
  } finally {
    await prisma.$disconnect();
  }

  if (hasRolesTable) {
    console.log('[sync-db] Skema Prisma TENANGIN.ID sudah terpasang. Menjalankan prisma db push...');
    execSync('npx prisma db push --schema=prisma/schema.prisma --skip-generate', {
      cwd: backendDir,
      stdio: 'inherit',
    });
  } else {
    console.log(
      '[sync-db] Terdeteksi skema lama (belum ada tabel roles). Menjalankan prisma db push --force-reset...'
    );
    execSync('npx prisma db push --schema=prisma/schema.prisma --force-reset --skip-generate', {
      cwd: backendDir,
      stdio: 'inherit',
    });
  }
}

main().catch((err) => {
  console.error('[sync-db] Gagal sinkronisasi database:', err);
  process.exit(1);
});
