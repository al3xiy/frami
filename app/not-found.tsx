import Link from "next/link"
import { APP_NAME } from "@/config/app"

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <span className="text-[11px] tracking-[0.3em] text-muted-foreground uppercase">{APP_NAME}</span>
      <h1 className="mt-6 max-w-lg font-display text-[46px] leading-[1.06] font-light">
        This page isn&apos;t on the blueprint.
      </h1>
      <p className="mt-4 max-w-md text-[14px] text-muted-foreground">
        The page may have moved, or you may not have access to it.
      </p>
      <Link href="/app" className="btn-electric mt-7">
        Back to projects
      </Link>
    </main>
  )
}
