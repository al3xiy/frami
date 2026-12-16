"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RiLockLine } from "@remixicon/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function PublicPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!password) {
      setError("Enter the password to continue.")
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/public/${token}/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "That password is not correct.")
        return
      }
      router.refresh()
    } catch {
      setError("Network error. Try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-background px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <RiLockLine className="h-5 w-5" />
        </div>
        <h1 className="mt-5 font-display text-[36px] leading-[1.08] font-light">This preview is protected</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">
          Enter the password you were given to open these screens.
        </p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
          <Label htmlFor="share-unlock-password">Password</Label>
          <Input
            id="share-unlock-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
            disabled={loading}
            className="h-11"
          />
          {error && <p className="text-[12px] text-destructive">{error}</p>}
          <Button type="submit" className="btn-electric mt-2 w-full" disabled={loading}>
            {loading ? "Checking…" : "Open preview"}
          </Button>
        </form>
      </div>
    </main>
  )
}
