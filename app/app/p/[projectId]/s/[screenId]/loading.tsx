import { Skeleton } from "@/components/ui/skeleton"

export default function EditorLoading() {
  return (
    <div className="flex h-[calc(100svh-3.5rem)] min-h-[600px] flex-col">
      <div className="flex h-12 items-center justify-between border-b border-border bg-card px-4">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-24" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="w-52 space-y-2 border-r border-border p-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
        <div className="flex-1 p-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="mt-3 h-[calc(100%-3.25rem)] w-full" />
        </div>
        <div className="w-80 space-y-3 border-l border-border p-4">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>
    </div>
  )
}
