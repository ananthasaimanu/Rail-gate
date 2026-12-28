import { db } from "@/db";
import { gates } from "@/db/schema";
import { DEMO_GATES } from "@/lib/demo-data";

/**
 * Server-only: seed the sample directory into PostgreSQL (used when the app
 * runs behind a Node server with DATABASE_URL set). Do NOT import this from a
 * client component — depend on "@/lib/demo-data" (pure data) instead, so the
 * `pg` driver never enters the browser bundle or a static export build.
 */
let seeding: Promise<unknown> | undefined;

export function ensureDemoDirectory() {
  if (!seeding) {
    seeding = db
      .insert(gates)
      .values(
        DEMO_GATES.map((gate) => ({
          id: gate.id,
          name: gate.name,
          code: gate.code,
          locality: gate.locality,
          city: gate.city,
          state: gate.state,
          latitude: gate.latitude,
          longitude: gate.longitude,
          demo: true,
          demoStatus: gate.status,
          demoAge: gate.demoAge,
          rank: gate.rank,
        })),
      )
      .onConflictDoNothing()
      .then(() => undefined)
      .catch((error) => {
        seeding = undefined;
        throw error;
      });
  }
  return seeding;
}
