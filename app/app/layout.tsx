import { desc, eq } from "drizzle-orm"
import { db } from "@/db"
import { projects } from "@/db/schema/app"
import { requireUser } from "@/lib/session"
import { AppShell } from "@/components/app/AppShell"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  const projectRows = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(eq(projects.userId, user.id))
    .orderBy(desc(projects.updatedAt))

  return (
    <AppShell user={{ id: user.id, name: user.name, email: user.email }} projects={projectRows}>
      {children}
    </AppShell>
  )
}
