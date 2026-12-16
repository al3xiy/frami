"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { z } from "zod"
import { RiArrowRightLine, RiGoogleFill } from "@remixicon/react"
import { authClient } from "@/lib/auth-client"
import { APP_NAME } from "@/config/app"

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
})

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80, "Name is too long."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
})

type AuthMode = "sign-in" | "sign-up"

export function AuthForm({
  mode,
  googleEnabled,
  nextPath,
}: {
  mode: AuthMode
  googleEnabled: boolean
  nextPath?: string
}) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const isSignUp = mode === "sign-up"

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    setErrors({})

    const result = isSignUp
      ? signUpSchema.safeParse({ name, email, password })
      : signInSchema.safeParse({ email, password })

    if (!result.success) {
      const fieldErrors: Record<string, string> = {}
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? "form")
        if (!fieldErrors[key]) fieldErrors[key] = issue.message
      }
      setErrors(fieldErrors)
      return
    }

    setLoading(true)
    try {
      if (isSignUp) {
        const parsed = result.data as z.infer<typeof signUpSchema>
        const { error } = await authClient.signUp.email({
          name: parsed.name,
          email: parsed.email,
          password: parsed.password,
        })
        if (error) {
          setFormError(error.message || "Could not create your account. Try again.")
          return
        }
      } else {
        const parsed = result.data as z.infer<typeof signInSchema>
        const { error } = await authClient.signIn.email({
          email: parsed.email,
          password: parsed.password,
        })
        if (error) {
          setFormError(error.message || "Email or password is incorrect.")
          return
        }
      }
      router.push(nextPath && nextPath.startsWith("/app") ? nextPath : "/app")
      router.refresh()
    } catch {
      setFormError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function onGoogle() {
    setGoogleLoading(true)
    setFormError(null)
    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: nextPath && nextPath.startsWith("/app") ? nextPath : "/app",
      })
    } catch {
      setFormError("Could not start Google sign-in.")
      setGoogleLoading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[380px] flex-col justify-center px-6 py-12 sm:px-0 lg:min-h-svh lg:py-16">
      <p className="label-caps">{isSignUp ? "START CREATING" : "WELCOME BACK"}</p>
      <h2 className="mt-3 font-display text-[42px] leading-[1.08] font-light tracking-[-0.02em] text-foreground sm:text-[48px]">
        {isSignUp ? "Create your account" : "Sign in"}
      </h2>
      <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
        {isSignUp
          ? `Your ${APP_NAME} workspace starts with one prompt.`
          : "Pick up where you left off and show your next idea."}
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-8 flex flex-col gap-5">
        {isSignUp && (
          <div className="flex flex-col gap-2">
            <label htmlFor="name" className="text-[13px] text-foreground/80">
              Name
            </label>
            <input
              id="name"
              name="name"
              autoComplete="name"
              className="input-field text-foreground placeholder:text-muted-foreground/60"
              placeholder="Amina Wanjiku"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "name-error" : undefined}
              disabled={loading}
            />
            {errors.name && (
              <p id="name-error" className="text-[12px] text-destructive">
                {errors.name}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-[13px] text-foreground/80">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            className="input-field text-foreground placeholder:text-muted-foreground/60"
            placeholder="you@studio.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
            disabled={loading}
          />
          {errors.email && (
            <p id="email-error" className="text-[12px] text-destructive">
              {errors.email}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="password" className="text-[13px] text-foreground/80">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className="input-field text-foreground placeholder:text-muted-foreground/60"
            placeholder={isSignUp ? "At least 8 characters" : "••••••••"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            disabled={loading}
          />
          {errors.password && (
            <p id="password-error" className="text-[12px] text-destructive">
              {errors.password}
            </p>
          )}
        </div>

        {formError && (
          <p role="status" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[13px] text-destructive">
            {formError}
          </p>
        )}

        <button type="submit" className="btn-electric group mt-1 w-full" disabled={loading}>
          {loading ? (
            <>
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                aria-hidden="true"
              />
              <span>{isSignUp ? "Creating account…" : "Signing in…"}</span>
            </>
          ) : (
            <>
              <span>{isSignUp ? "Create account" : "Continue"}</span>
              <RiArrowRightLine className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      {googleEnabled && (
        <>
          <div className="my-7 flex items-center gap-4">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[12px] text-muted-foreground">or</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <button
            type="button"
            onClick={onGoogle}
            disabled={googleLoading}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-border bg-transparent text-[14px] font-normal text-foreground transition-colors hover:bg-secondary disabled:opacity-60"
          >
            <RiGoogleFill className="h-4 w-4" aria-hidden="true" />
            {googleLoading ? "Redirecting…" : "Continue with Google"}
          </button>
        </>
      )}

      <p className="mt-10 text-[13px] text-muted-foreground">
        {isSignUp ? "Already have an account?" : "New here?"}{" "}
        <Link
          href={isSignUp ? "/sign-in" : "/sign-up"}
          className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
      <div className="mt-4 flex gap-4 text-[11px] text-muted-foreground/70">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span>Terms</span>
        <span>Privacy</span>
      </div>
    </div>
  )
}
