import Link from "next/link"
import { redirect } from "next/navigation"
import { RiArrowRightLine } from "@remixicon/react"
import { APP_NAME, APP_TAGLINE } from "@/config/app"
import { getCurrentUser } from "@/lib/session"

export default async function LandingPage() {
  const user = await getCurrentUser()
  if (user) redirect("/app")

  return (
    <main className="relative flex min-h-svh flex-col overflow-hidden bg-background">
      <div className="auth-grid pointer-events-none absolute inset-0 opacity-[0.035] dark:opacity-[0.06]" />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-8 lg:px-10">
        <span className="text-[12px] font-normal tracking-[0.3em] text-foreground uppercase">{APP_NAME}</span>
        <Link
          href="/sign-in"
          className="text-[13px] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
        >
          Sign in
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-20 lg:px-10 lg:py-32">
        <p className="label-caps">UI mockups for developers &amp; small studios</p>
        <h1 className="mt-6 max-w-4xl font-display text-[52px] leading-[1.04] font-light tracking-[-0.025em] sm:text-[76px] lg:text-[104px]">
          Show it <em className="text-primary italic">before</em> you build it.
        </h1>
        <p className="mt-8 max-w-xl text-[16px] leading-[1.7] text-muted-foreground">
          Describe a page, a section or a whole workflow in plain language. {APP_NAME} returns clean HTML/CSS
          mockups in your project&apos;s design system — refine section by section, link screens into flows,
          and share a private link with your client.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-5">
          <Link href="/sign-up" className="btn-electric group">
            Start a mockup
            <RiArrowRightLine className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
          <Link
            href="/sign-in"
            className="text-[14px] text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
          >
            I already have an account
          </Link>
        </div>
      </section>

      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-8 text-[12px] text-muted-foreground lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <span>{APP_TAGLINE}</span>
        <span>Plain HTML &amp; CSS. No lock-in.</span>
      </footer>
    </main>
  )
}
