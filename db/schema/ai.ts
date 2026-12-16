import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import type { ModelTestResult } from "@/lib/design/schema"
import { user } from "./auth"

export const aiSettings = pgTable("ai_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  baseUrl: text("base_url"),
  excludePatterns: jsonb("exclude_patterns").$type<string[]>(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export const aiModels = pgTable(
  "ai_models",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    providerKey: text("provider_key").notNull(),
    modelId: text("model_id").notNull(),
    ownedBy: text("owned_by"),
    contextWindow: integer("context_window"),
    active: boolean("active").notNull().default(true),
    supportsJson: boolean("supports_json"),
    lastTest: jsonb("last_test").$type<ModelTestResult>(),
    fetchedAt: timestamp("fetched_at").defaultNow().notNull(),
  },
  (t) => [
    index("ai_models_user_id_idx").on(t.userId),
    uniqueIndex("ai_models_user_provider_model_idx").on(t.userId, t.providerKey, t.modelId),
  ]
)

export const aiRoleModels = pgTable(
  "ai_role_models",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    modelId: text("model_id").notNull(),
    priority: integer("priority").notNull(),
  },
  (t) => [
    index("ai_role_models_user_id_idx").on(t.userId),
    uniqueIndex("ai_role_models_user_role_model_idx").on(t.userId, t.role, t.modelId),
  ]
)

export const aiRuns = pgTable(
  "ai_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    modelId: text("model_id").notNull(),
    kind: text("kind").notNull(),
    status: text("status").notNull(),
    latencyMs: integer("latency_ms"),
    firstTokenMs: integer("first_token_ms"),
    inputTokens: integer("input_tokens"),
    outputTokens: integer("output_tokens"),
    error: text("error"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("ai_runs_user_id_idx").on(t.userId)]
)
