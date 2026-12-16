import { z } from "zod"

export const flowPlanSchema = z.object({
  screens: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        slug: z.string().min(1).max(80),
        purpose: z.string().min(1).max(400),
        keySections: z.array(z.string().min(1).max(80)).min(1).max(12),
      })
    )
    .min(1)
    .max(12),
  edges: z
    .array(
      z.object({
        from: z.string().min(1).max(80),
        to: z.string().min(1).max(80),
        label: z.string().max(80).optional().default(""),
      })
    )
    .max(30)
    .default([]),
})

export type FlowPlan = z.infer<typeof flowPlanSchema>
