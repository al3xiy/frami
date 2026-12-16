"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import { RiLogoutBoxLine, RiMoonLine, RiSunLine, RiUser3Line } from "@remixicon/react"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export function AccountSettings({ user }: { user: { name: string; email: string } }) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [name, setName] = useState(user.name)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [mounted, setMounted] = useState(false)

  // eslint-disable-next-line react-hooks/set-state-in-effect -- hydration-safe theme indicator
  useEffect(() => setMounted(true), [])
  const isLight = mounted && resolvedTheme === "light"
  const isDark = mounted && resolvedTheme === "dark"

  async function saveName(e: React.FormEvent) {
    e.preventDefault()
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters.")
      return
    }
    setSaving(true)
    try {
      const res = await fetch("/api/settings/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not update your profile.")
        return
      }
      toast.success("Profile updated")
      router.refresh()
    } catch {
      toast.error("Network error.")
    } finally {
      setSaving(false)
    }
  }

  async function signOut() {
    await authClient.signOut()
    router.push("/sign-in")
    router.refresh()
  }

  async function deleteAccount() {
    setDeleting(true)
    try {
      const res = await fetch("/api/settings/account", { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || "Could not delete the account.")
        return
      }
      await authClient.signOut().catch(() => undefined)
      toast.success("Account deleted")
      router.push("/")
      router.refresh()
    } catch {
      toast.error("Network error.")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-10 lg:px-8 lg:py-14">
      <p className="label-caps">Settings</p>
      <h1 className="mt-2 font-display text-[42px] leading-[1.05] font-light tracking-[-0.02em] sm:text-[48px]">
        Account
      </h1>

      <section className="mt-8 rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <RiUser3Line className="h-4 w-4 text-muted-foreground" />
          <h2 className="font-display text-[24px] font-normal">Profile</h2>
        </div>
        <form onSubmit={saveName} className="mt-5 grid gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="account-name">Name</Label>
            <Input id="account-name" value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="account-email">Email</Label>
            <Input id="account-email" value={user.email} disabled className="h-11 opacity-70" />
          </div>
          <div>
            <Button type="submit" className="btn-electric" disabled={saving}>
              {saving ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </form>
      </section>

      <section className="mt-6 rounded-xl border border-border bg-card p-6">
        <h2 className="font-display text-[24px] font-normal">Appearance</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Frami defaults to the warm light theme. Press <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px]">d</kbd>{" "}
          anywhere outside an input to toggle.
        </p>
        <div className="mt-4 flex gap-2">
          <Button
            variant={isLight ? "default" : "outline"}
            onClick={() => setTheme("light")}
            className={isLight ? "btn-electric" : ""}
          >
            <RiSunLine className="h-4 w-4" />
            Light
          </Button>
          <Button
            variant={isDark ? "default" : "outline"}
            onClick={() => setTheme("dark")}
            className={isDark ? "btn-electric" : ""}
          >
            <RiMoonLine className="h-4 w-4" />
            Dark
          </Button>
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-destructive/25 bg-card p-6">
        <h2 className="font-display text-[24px] font-normal">Session &amp; data</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Signing out ends this session. Deleting your account permanently removes all projects, screens,
          versions, flows, share links, comments and AI settings.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => void signOut()}>
            <RiLogoutBoxLine className="h-4 w-4" />
            Sign out
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={deleting}>
                {deleting ? "Deleting…" : "Delete account"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this account?</AlertDialogTitle>
                <AlertDialogDescription>
                  This cannot be undone. All of your projects, screens, flows and client feedback will be removed.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => void deleteAccount()} className="bg-destructive text-white hover:bg-destructive/90">
                  Delete permanently
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>
    </div>
  )
}
