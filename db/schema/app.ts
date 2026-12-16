import { relations } from "drizzle-orm"
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"
import type { DesignSystem } from "@/lib/design/schema"
import { user } from "./auth"

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    designSystem: jsonb("design_system").$type<DesignSystem>().notNull(),
    fidelity: text("fidelity").notNull().default("hifi"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [index("projects_user_id_idx").on(t.userId)]
)

export const screens = pgTable(
  "screens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    device: text("device").notNull().default("desktop"),
    html: text("html").notNull().default(""),
    css: text("css").notNull().default(""),
    spec: jsonb("spec"),
    position: integer("position").notNull().default(0),
    currentVersionId: uuid("current_version_id"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (t) => [index("screens_project_id_idx").on(t.projectId)]
)

export const screenVersions = pgTable(
  "screen_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    html: text("html").notNull(),
    css: text("css").notNull().default(""),
    spec: jsonb("spec"),
    prompt: text("prompt"),
    kind: text("kind").notNull().default("generate"),
    model: text("model"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("screen_versions_screen_id_idx").on(t.screenId)]
)

export const flows = pgTable(
  "flows",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("flows_project_id_idx").on(t.projectId)]
)

export const flowNodes = pgTable(
  "flow_nodes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    flowId: uuid("flow_id")
      .notNull()
      .references(() => flows.id, { onDelete: "cascade" }),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    x: real("x").notNull().default(0),
    y: real("y").notNull().default(0),
  },
  (t) => [index("flow_nodes_flow_id_idx").on(t.flowId), index("flow_nodes_screen_id_idx").on(t.screenId)]
)

export const flowEdges = pgTable(
  "flow_edges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    flowId: uuid("flow_id")
      .notNull()
      .references(() => flows.id, { onDelete: "cascade" }),
    fromScreenId: uuid("from_screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    toScreenId: uuid("to_screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    label: text("label"),
    hotspot: text("hotspot"),
  },
  (t) => [index("flow_edges_flow_id_idx").on(t.flowId)]
)

export const shareLinks = pgTable(
  "share_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    scope: text("scope").notNull().default("project"),
    screenId: uuid("screen_id").references(() => screens.id, { onDelete: "cascade" }),
    passwordHash: text("password_hash"),
    expiresAt: timestamp("expires_at"),
    allowComments: boolean("allow_comments").notNull().default(true),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("share_links_project_id_idx").on(t.projectId), index("share_links_token_idx").on(t.token)]
)

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    shareLinkId: uuid("share_link_id").references(() => shareLinks.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    body: text("body").notNull(),
    x: real("x"),
    y: real("y"),
    sectionId: text("section_id"),
    status: text("status").notNull().default("open"),
    parentId: uuid("parent_id"),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    index("comments_screen_id_idx").on(t.screenId),
    index("comments_share_link_id_idx").on(t.shareLinkId),
  ]
)

export const screenReviews = pgTable(
  "screen_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    screenId: uuid("screen_id")
      .notNull()
      .references(() => screens.id, { onDelete: "cascade" }),
    shareLinkId: uuid("share_link_id").references(() => shareLinks.id, { onDelete: "set null" }),
    authorName: text("author_name").notNull(),
    decision: text("decision").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [index("screen_reviews_screen_id_idx").on(t.screenId)]
)

export const usageDaily = pgTable(
  "usage_daily",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    generations: integer("generations").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.day] })]
)

export const projectsRelations = relations(projects, ({ many }) => ({
  screens: many(screens),
  flows: many(flows),
}))

export const screensRelations = relations(screens, ({ one, many }) => ({
  project: one(projects, { fields: [screens.projectId], references: [projects.id] }),
  versions: many(screenVersions),
}))
