import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
  __arenaNextJsPostgresqlDb?: NodePgDatabase;
};

function getDb(): NodePgDatabase {
  if (!globalForDb.__arenaNextJsPostgresqlDb) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL est requis pour accéder à la base.");
    }
    if (!globalForDb.__arenaNextJsPostgresqlPool) {
      globalForDb.__arenaNextJsPostgresqlPool = new Pool({
        connectionString: databaseUrl,
      });
    }
    globalForDb.__arenaNextJsPostgresqlDb = drizzle(
      globalForDb.__arenaNextJsPostgresqlPool,
    );
  }
  return globalForDb.__arenaNextJsPostgresqlDb;
}

/** Accès paresseux : DATABASE_URL n'est requis qu'au premier appel, pas au build. */
export const db = new Proxy({} as NodePgDatabase, {
  get(_target, prop) {
    const database = getDb();
    return Reflect.get(database, prop, database);
  },
});
