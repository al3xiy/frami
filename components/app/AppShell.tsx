"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  RiAddLine,
  RiCommandLine,
  RiFileList3Line,
  RiLogoutBoxLine,
  RiMenuLine,
  RiMoonLine,
  RiSettings3Line,
  RiSparklingLine,
  RiSunLine,
  RiUser3Line,
} from "@remixicon/react"
import { authClient } from "@/lib/auth-client"
import { APP_NAME } from "@/config/app"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { ThemeToggle } from "@/components/theme-toggle"

type ShellUser = { id: string; name: string; email: string }
type ShellProject = { id: string; name: string }

export function AppShell({
  user,
  projects,
  children,
}: {
  user: ShellUser
  projects: ShellProject[]
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [commandOpen, setCommandOpen] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCommandOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  const projectMatch = pathname.match(/^\/app\/p\/([^/]+)/)
  const currentProjectId = projectMatch?.[1] ?? null

  async function signOut() {
    await authClient.signOut()
    router.push("/sign-in")
    router.refresh()
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center border-b border-sidebar-border px-5">
        <Link href="/app" className="flex items-baseline gap-2" onClick={() => setMobileOpen(false)}>
          <span className="font-display text-[26px] leading-none font-normal tracking-[-0.01em]">{APP_NAME}</span>
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-5">
        <div className="mb-2 flex items-center justify-between px-2">
          <span className="label-caps">Projects</span>
          <Link
            href="/app?new=project"
            onClick={() => setMobileOpen(false)}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
            title="New project"
            aria-label="New project"
          >
            <RiAddLine className="h-4 w-4" />
          </Link>
        </div>
        <nav className="flex flex-col gap-0.5">
          {projects.length === 0 && (
            <p className="px-2 py-2 text-[12px] text-muted-foreground">No projects yet.</p>
          )}
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/app/p/${project.id}`}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "truncate rounded-lg px-2.5 py-2 text-[13px] transition-colors",
                currentProjectId === project.id
                  ? "bg-sidebar-accent text-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
              )}
            >
              {project.name}
            </Link>
          ))}
        </nav>

        <div className="mt-8 mb-2 px-2">
          <span className="label-caps">Workspace</span>
        </div>
        <nav className="flex flex-col gap-0.5">
          <Link
            href="/app/settings/models"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors",
              pathname.startsWith("/app/settings/models")
                ? "bg-sidebar-accent text-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
            )}
          >
            <RiSparklingLine className="h-4 w-4" />
            AI models
          </Link>
          <Link
            href="/app/settings/account"
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] transition-colors",
              pathname.startsWith("/app/settings/account")
                ? "bg-sidebar-accent text-foreground"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
            )}
          >
            <RiUser3Line className="h-4 w-4" />
            Account
          </Link>
        </nav>
      </div>

      <div className="border-t border-sidebar-border px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span className="truncate text-[12px] text-muted-foreground">{user.email}</span>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-svh bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-sidebar-border bg-sidebar lg:block">
        {sidebar}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-sm lg:px-6">
          <div className="flex items-center gap-2">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Open menu">
                  <RiMenuLine className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 bg-sidebar p-0">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                {sidebar}
              </SheetContent>
            </Sheet>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex h-8 items-center gap-2 rounded-lg border border-border bg-card px-3 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <RiCommandLine className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Jump to…</span>
              <kbd className="ml-2 hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Account menu">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[11px] font-medium text-primary">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="flex flex-col">
                  <span className="text-[13px] font-normal text-foreground">{user.name}</span>
                  <span className="truncate text-[11px] font-normal text-muted-foreground">{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/app/settings/account">
                    <RiUser3Line className="h-4 w-4" />
                    Account settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/app/settings/models">
                    <RiSparklingLine className="h-4 w-4" />
                    AI models
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <RiLogoutBoxLine className="h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Jump to a project or action…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Projects">
            {projects.map((project) => (
              <CommandItem
                key={project.id}
                value={`project ${project.name}`}
                onSelect={() => {
                  setCommandOpen(false)
                  router.push(`/app/p/${project.id}`)
                }}
              >
                <RiFileList3Line className="h-4 w-4" />
                {project.name}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Actions">
            <CommandItem
              value="new project"
              onSelect={() => {
                setCommandOpen(false)
                router.push("/app?new=project")
              }}
            >
              <RiAddLine className="h-4 w-4" />
              New project
            </CommandItem>
            {currentProjectId && (
              <CommandItem
                value="new screen"
                onSelect={() => {
                  setCommandOpen(false)
                  router.push(`/app/p/${currentProjectId}?new=screen`)
                }}
              >
                <RiAddLine className="h-4 w-4" />
                New screen
              </CommandItem>
            )}
            <CommandItem
              value="switch theme"
              onSelect={() => {
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
                setCommandOpen(false)
              }}
            >
              {resolvedTheme === "dark" ? <RiSunLine className="h-4 w-4" /> : <RiMoonLine className="h-4 w-4" />}
              Switch theme
            </CommandItem>
            <CommandItem
              value="ai models settings"
              onSelect={() => {
                setCommandOpen(false)
                router.push("/app/settings/models")
              }}
            >
              <RiSettings3Line className="h-4 w-4" />
              AI model settings
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  )
}
