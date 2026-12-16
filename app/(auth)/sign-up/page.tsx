import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { AuthAnimatedPanel } from "@/components/auth/auth-animated-panel"
import { AuthForm } from "@/components/auth/auth-form"
import { isGoogleConfigured } from "@/lib/auth"
import { getCurrentUser } from "@/lib/session"

export const metadata: Metadata = { title: "Create your account" }

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const existing = await getCurrentUser()
  if (existing) redirect("/app")
  const params = await searchParams

  return (
    <main className="flex min-h-svh flex-col bg-sand-50 lg:flex-row">
      <AuthAnimatedPanel />
      <div className="flex flex-1 items-center justify-center bg-background lg:w-[45%] lg:px-12">
        <AuthForm mode="sign-up" googleEnabled={isGoogleConfigured()} nextPath={params.next} />
      </div>
    </main>
  )
}
