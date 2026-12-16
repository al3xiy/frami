"use client"

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <p className="label-caps">Something went wrong</p>
      <h1 className="mt-4 max-w-lg font-display text-[42px] leading-[1.08] font-light">
        A quiet interruption. Nothing you wrote was lost.
      </h1>
      <p className="mt-3 max-w-md text-[14px] text-muted-foreground">
        Try again — if it keeps happening, refresh the page or check the server logs.
      </p>
      <button type="button" onClick={reset} className="btn-electric mt-7">
        Try again
      </button>
    </div>
  )
}
