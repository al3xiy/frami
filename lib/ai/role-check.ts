import type { AiRole } from "@/lib/design/schema"
import { getActiveRoleChain } from "./models"

/** Whether a role can run: dedicated assignment or generator fallback for auxiliary roles. */
export async function roleAvailable(userId: string, role: AiRole): Promise<boolean> {
  const own = await getActiveRoleChain(userId, role)
  if (own.length > 0) return true
  if (role === "generator") return false
  const generator = await getActiveRoleChain(userId, "generator")
  return generator.length > 0
}
