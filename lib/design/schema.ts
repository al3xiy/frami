import { z } from "zod"

export const designSystemSchema = z.object({
  preset: z.string().optional(),
  colors: z.object({
    bg: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    surface: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    text: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    muted: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    border: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    primary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }),
  fonts: z.object({
    heading: z.string().min(1).max(80),
    body: z.string().min(1).max(80),
  }),
  radius: z.number().min(0).max(32),
  density: z.enum(["compact", "comfortable", "airy"]),
  tone: z.string().min(1).max(120),
})

export type DesignSystem = z.infer<typeof designSystemSchema>

export const fidelitySchema = z.enum(["wireframe", "hifi"])
export type Fidelity = z.infer<typeof fidelitySchema>

export const deviceSchema = z.enum(["desktop", "tablet", "mobile"])
export type Device = z.infer<typeof deviceSchema>

export const roleSchema = z.enum(["generator", "editor", "planner", "spec"])
export type AiRole = z.infer<typeof roleSchema>

export const modelTestResultSchema = z.object({
  testedAt: z.string(),
  htmlOk: z.boolean(),
  usesKit: z.boolean(),
  hasSections: z.boolean(),
  retention: z.number(),
  firstTokenMs: z.number().nullable(),
  totalMs: z.number(),
  tokensPerSecond: z.number().nullable(),
  outputTokens: z.number().nullable(),
  jsonOk: z.boolean(),
  errors: z.array(z.string()),
  summary: z.string(),
})
export type ModelTestResult = z.infer<typeof modelTestResultSchema>
