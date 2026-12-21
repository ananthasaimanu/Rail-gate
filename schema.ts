import {
  boolean, doublePrecision, index, integer, pgTable, primaryKey, text, timestamp, uuid,
} from "drizzle-orm/pg-core";

const instant = (column: string) => timestamp(column, { withTimezone: true });

export const accounts = pgTable("accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: instant("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  expiresAt: instant("expires_at").notNull(),
}, (table) => [index("sessions_account_idx").on(table.accountId), index("sessions_expiry_idx").on(table.expiresAt)]);

export const authAttempts = pgTable("auth_attempts", {
  key: text("key").primaryKey(),
  tries: integer("tries").notNull(),
  startedAt: instant("started_at").notNull(),
}, (table) => [index("auth_attempts_time_idx").on(table.startedAt)]);

export const gates = pgTable("gates", {
  id: text("id").primaryKey(),
  ownerId: uuid("owner_id").references(() => accounts.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  code: text("code").notNull(),
  locality: text("locality").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  demo: boolean("demo").default(false).notNull(),
  demoStatus: text("demo_status").$type<"open" | "closed" | "unknown" | "likely">(),
  demoAge: integer("demo_age"),
  rank: integer("rank").default(100).notNull(),
  createdAt: instant("created_at").defaultNow().notNull(),
  updatedAt: instant("updated_at").defaultNow().notNull(),
}, (table) => [index("gates_owner_idx").on(table.ownerId), index("gates_city_idx").on(table.city)]);

export const bookmarks = pgTable("bookmarks", {
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  gateId: text("gate_id").notNull().references(() => gates.id, { onDelete: "cascade" }),
  addedAt: instant("added_at").defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.accountId, table.gateId] })]);

export const observations = pgTable("gate_observations", {
  gateId: text("gate_id").notNull().references(() => gates.id, { onDelete: "cascade" }),
  source: text("source").$type<"railway" | "train" | "cellular">().notNull(),
  observedAt: instant("observed_at").notNull(),
  reportedStatus: text("reported_status").$type<"open" | "closed">(),
  distanceMetres: integer("distance_metres"),
  trainMotion: text("train_motion").$type<"approaching" | "passing" | "clear">(),
  stoppedVehicles: integer("stopped_vehicles"),
  dwellSeconds: integer("dwell_seconds"),
}, (table) => [primaryKey({ columns: [table.gateId, table.source] })]);

export const gpsStops = pgTable("gps_stops", {
  gateId: text("gate_id").notNull().references(() => gates.id, { onDelete: "cascade" }),
  accountId: uuid("account_id").notNull().references(() => accounts.id, { onDelete: "cascade" }),
  observedAt: instant("observed_at").notNull(),
}, (table) => [primaryKey({ columns: [table.gateId, table.accountId] }), index("gps_stops_time_idx").on(table.observedAt)]);
