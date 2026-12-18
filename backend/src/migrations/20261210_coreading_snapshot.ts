import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres';

// No backfill: existing reviewed/curated releases must not inherit new copy.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "articles" ADD COLUMN "co_reading" jsonb;
    ALTER TABLE "_articles_v" ADD COLUMN "version_co_reading" jsonb;
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "articles" DROP COLUMN "co_reading";
    ALTER TABLE "_articles_v" DROP COLUMN "version_co_reading";
  `);
}
