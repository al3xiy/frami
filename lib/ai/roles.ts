import type { AiRole } from "@/lib/design/schema"

export type RoleMeta = {
  id: AiRole
  label: string
  description: string
  importance: string
}

export const AI_ROLES: RoleMeta[] = [
  {
    id: "generator",
    label: "Generator",
    description: "Full screen generation (streamed HTML).",
    importance: "Quality and long output matter most.",
  },
  {
    id: "editor",
    label: "Editor",
    description: "Prompt edits and single-section regeneration.",
    importance: "Speed and instruction following matter most.",
  },
  {
    id: "planner",
    label: "Planner",
    description: "Workflow description to screen list (JSON).",
    importance: "Reliable structured output matters most.",
  },
  {
    id: "spec",
    label: "Spec writer",
    description: "Handoff specification in Markdown.",
    importance: "Clear, precise writing matters most.",
  },
]

export const ROLE_IDS: AiRole[] = AI_ROLES.map((r) => r.id)

export function isRoleId(value: string): value is AiRole {
  return (ROLE_IDS as string[]).includes(value)
}

export const QUICK_ACTIONS = [
  "Make it bolder",
  "More whitespace",
  "Simplify",
  "Add a variant",
  "Change layout",
] as const
