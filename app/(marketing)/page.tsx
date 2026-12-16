import Link from "next/link"
import { redirect } from "next/navigation"
import { RiArrowRightLine } from "@remixicon/react"
import { APP_NAME, APP_TAGLINE } from "@/config/app"
import { getCurrentUser } from "@/lib/session"

export default async function LandingPage() {
  const user = await getCurrentUser()
  if (user) redirect("/app")

  return (
    <main className="relative flex min-h-svh flex-col overflow-hidden bg-charcoal-950 text-sand-100">
      <div className="auth-grid pointer-events-none absolute inset-0 opacity-80" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 72% 18%, rgba(43,75,255,0.16) 0%, rgba(20,20,22,0) 60%), radial-gradient(ellipse at 50% 50%, rgba(20,20,22,0.15) 0%, rgba(20,20,22,0.72) 100%)",
        }}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-8 lg:px-10">
        <span className="text-[12px] font-normal tracking-[0.3em] text-sand-100 uppercase">{APP_NAME}</span>
        <Link
          href="/sign-in"
          className="text-[13px] text-sand-400 underline decoration-sand-300/40 underline-offset-4 transition-colors hover:text-sand-100"
        >
          Sign in
        </Link>
      </header>

      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-16 lg:px-10 lg:py-28">
        <p className="label-caps text-sand-400">UI mockups for developers &amp; small studios</p>
        <h1 className="mt-6 max-w-4xl font-display text-[44px] leading-[1.04] font-light tracking-[-0.025em] text-sand-50 sm:text-[72px] lg:text-[104px]">
          Show it <em className="text-electric-400 italic">before</em> you build it.
        </h1>
        <p className="mt-8 max-w-xl text-[15px] leading-[1.7] text-sand-400 sm:text-[16px]">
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
            className="text-[14px] text-sand-300 underline decoration-sand-300/40 underline-offset-4 transition-colors hover:text-sand-50"
          >
            I already have an account
          </Link>
        </div>

        <div className="mt-16 grid max-w-3xl gap-4 border-t border-sand-300/15 pt-6 text-[12px] text-sand-400 sm:grid-cols-3 sm:gap-6">
          <div>
            <span className="font-mono text-[11px] text-electric-400">01</span>
            <p className="mt-1 text-sand-200">Describe a page or workflow</p>
          </div>
          <div>
            <span className="font-mono text-[11px] text-electric-400">02</span>
            <p className="mt-1 text-sand-200">Refine section by section</p>
          </div>
          <div>
            <span className="font-mono text-[11px] text-electric-400">03</span>
            <p className="mt-1 text-sand-200">Share for client review</p>
          </div>
        </div>
      </section>

      <footer className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-2 px-6 py-8 text-[12px] text-sand-400 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <span>{APP_TAGLINE}</span>
        <span>Plain HTML &amp; CSS. No lock-in.</span>
      </footer>
    </main>
  )
}
