"use client"

import { useMemo, useState } from "react"
import { RiArrowDownLine, RiArrowUpLine, RiCloseLine, RiMagicLine, RiRefreshLine, RiSaveLine, RiSparklingLine } from "@remixicon/react"
import { toast } from "sonner"
import type { AiRole, ModelTestResult } from "@/lib/design/schema"
import { AI_ROLES } from "@/lib/ai/roles"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type ModelRow = {
  id: string
  providerKey: string
  modelId: string
  ownedBy: string | null
  contextWindow: number | null
  active: boolean
  supportsJson: boolean | null
  lastTest: ModelTestResult | null
  fetchedAt: string
}

export type SettingsRole = Record<AiRole, string[]>

function formatContext(n: number | null) {
  if (!n) return "—"
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1000) return `${Math.round(n / 1000)}k`
  return String(n)
}

function formatTime(iso: string | null) {
  if (!iso) return "never"
  const d = new Date(iso)
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
}

export function ModelsSettings({
  initialSettings,
  defaultBaseUrl,
  hasApiKey,
  initialModels,
  initialAssignments,
  initialFetchedAt,
  initialProviderError,
}: {
  initialSettings: { baseUrl: string | null; excludePatterns: string[] }
  defaultBaseUrl: string
  hasApiKey: boolean
  initialModels: ModelRow[]
  initialAssignments: SettingsRole
  initialFetchedAt: string | null
  initialProviderError?: string | null
}) {
  const [baseUrl, setBaseUrl] = useState(initialSettings.baseUrl ?? "")
  const [excludeText, setExcludeText] = useState(initialSettings.excludePatterns.join("\n"))
  const [savingSettings, setSavingSettings] = useState(false)
  const [models, setModels] = useState<ModelRow[]>(initialModels)
  const [assignments, setAssignments] = useState<SettingsRole>(initialAssignments)
  const [fetchedAt, setFetchedAt] = useState<string | null>(initialFetchedAt)
  const [refreshing, setRefreshing] = useState(false)
  const [autoAssigning, setAutoAssigning] = useState(false)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [providerError, setProviderError] = useState<string | null>(initialProviderError ?? null)

  const activeModels = useMemo(() => models.filter((m) => m.active), [models])
  const generatorAssigned = assignments.generator.length > 0

  async function saveProviderSettings() {
    setSavingSettings(true)
    try {
      const res = await fetch("/api/settings/ai", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseUrl: baseUrl.trim() || null,
          excludePatterns: excludeText
            .split(/[\n,]/)
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not save provider settings.")
        return
      }
      toast.success("Provider settings saved")
    } catch {
      toast.error("Network error while saving settings.")
    } finally {
      setSavingSettings(false)
    }
  }

  async function refreshModels() {
    setRefreshing(true)
    try {
      const res = await fetch("/api/models/refresh", { method: "POST" })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not refresh models.")
        return
      }
      setModels(
        (data.models as ModelRow[]).map((m) => ({
          ...m,
          lastTest: m.lastTest ?? null,
        }))
      )
      setFetchedAt(data.fetchedAt)
      setProviderError(null)
      if (data.assignments) {
        setAssignments(data.assignments as SettingsRole)
      }
      const autoSelected = data.assignments?.generator?.length > 0
      toast.success(
        `Found ${data.models.length} chat model${data.models.length === 1 ? "" : "s"}${autoSelected ? " · auto-selected the most capable ones" : ""}`
      )
    } catch {
      toast.error("Network error while refreshing models.")
    } finally {
      setRefreshing(false)
    }
  }

  async function autoAssignBest() {
    setAutoAssigning(true)
    try {
      const res = await fetch("/api/models/auto-assign", { method: "POST" })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Could not auto-assign models.")
        return
      }
      setAssignments(data.assignments as SettingsRole)
      if (Array.isArray(data.models)) {
        setModels(data.models as ModelRow[])
      }
      setProviderError(null)
      toast.success("Assigned the most capable active models from your live list")
    } catch {
      toast.error("Network error while auto-assigning models.")
    } finally {
      setAutoAssigning(false)
    }
  }

  async function toggleModel(row: ModelRow, active: boolean) {
    setModels((prev) => prev.map((m) => (m.id === row.id ? { ...m, active } : m)))
    try {
      const res = await fetch("/api/models/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: row.id, active }),
      })
      if (!res.ok) throw new Error("failed")
    } catch {
      setModels((prev) => prev.map((m) => (m.id === row.id ? { ...m, active: row.active } : m)))
      toast.error("Could not update the model.")
    }
  }

  async function testModel(row: ModelRow) {
    setTestingId(row.modelId)
    try {
      const res = await fetch("/api/models/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ modelId: row.modelId }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Model test failed.")
        return
      }
      const result = data.result as ModelTestResult
      setModels((prev) =>
        prev.map((m) =>
          m.modelId === row.modelId ? { ...m, lastTest: result, supportsJson: result.jsonOk } : m
        )
      )
      toast.success(result.summary)
    } catch {
      toast.error("Network error while testing the model.")
    } finally {
      setTestingId(null)
    }
  }

  async function updateRoleModels(role: AiRole, nextIds: string[]) {
    const previous = assignments[role]
    setAssignments((prev) => ({ ...prev, [role]: nextIds }))
    try {
      const res = await fetch("/api/settings/roles", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, modelIds: nextIds }),
      })
      if (!res.ok) throw new Error("failed")
    } catch {
      setAssignments((prev) => ({ ...prev, [role]: previous }))
      toast.error("Could not update role assignment.")
    }
  }

  function moveRole(role: AiRole, index: number, direction: -1 | 1) {
    const list = [...assignments[role]]
    const target = index + direction
    if (target < 0 || target >= list.length) return
    ;[list[index], list[target]] = [list[target], list[index]]
    void updateRoleModels(role, list)
  }

  function addRole(role: AiRole, modelId: string) {
    if (!modelId || assignments[role].includes(modelId)) return
    void updateRoleModels(role, [...assignments[role], modelId])
  }

  function removeRole(role: AiRole, modelId: string) {
    void updateRoleModels(
      role,
      assignments[role].filter((id) => id !== modelId)
    )
  }

  const showOnboarding = models.length === 0 || !generatorAssigned

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-10 lg:px-8 lg:py-14">
      <p className="label-caps">Settings</p>
      <h1 className="mt-2 font-display text-[42px] leading-[1.05] font-light tracking-[-0.02em] sm:text-[48px]">
        AI models
      </h1>
      <p className="mt-3 max-w-2xl text-[14px] text-muted-foreground">
        Connect any OpenAI-compatible provider. Models come from the provider&apos;s live list and are stored in
        your account — nothing is hardcoded, and API keys stay server-side.
      </p>

      {!hasApiKey && (
        <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-[13px] text-destructive">
          <strong className="font-medium">AI_API_KEY is missing.</strong> Add it to your server environment (see{" "}
          <code className="font-mono text-[12px]">.env.example</code>) and restart before refreshing models.
        </div>
      )}

      {providerError && (
        <div className="mt-6 rounded-xl border border-amber-600/30 bg-amber-500/[0.06] px-5 py-4 text-[13px] text-foreground">
          <strong className="font-medium">Provider bootstrap:</strong> {providerError} You can retry with{" "}
          <button type="button" className="text-primary underline underline-offset-4" onClick={() => void refreshModels()}>
            Refresh models
          </button>
          .
        </div>
      )}

      {showOnboarding && (
        <section className="mt-8 rounded-xl border border-primary/25 bg-primary/[0.04] p-6">
          <div className="flex items-start gap-3">
            <RiSparklingLine className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <h2 className="font-display text-[24px] font-normal">Connect your provider</h2>
              <p className="mt-1 text-[13px] text-muted-foreground">
                Frami fetches the provider&apos;s live model list and auto-selects the most capable active models for
                complex generation and edits. Use the toggles below to choose which models are allowed, or assign roles
                manually — nothing is hardcoded.
              </p>
              <ol className="mt-4 grid gap-2 text-[13px] sm:grid-cols-4">
                {[
                  ["01", "Set provider URL + key", models.length > 0],
                  ["02", "Refresh models", models.length > 0],
                  ["03", "Run the model test", models.some((m) => m.lastTest)],
                  ["04", "Pick a generator", generatorAssigned],
                ].map(([num, label, done]) => (
                  <li
                    key={String(num)}
                    className={cn(
                      "rounded-lg border px-3 py-2.5",
                      done ? "border-primary/30 bg-primary/5 text-foreground" : "border-border bg-card text-muted-foreground"
                    )}
                  >
                    <span className="font-mono text-[11px] text-primary">{num}</span>
                    <div>{label}</div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      )}

      <section className="mt-10 rounded-xl border border-border bg-card p-6">
        <h2 className="font-display text-[26px] font-normal">Provider</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Leave the base URL blank to use <code className="font-mono text-[12px]">AI_BASE_URL</code> (currently{" "}
          <code className="font-mono text-[12px]">{defaultBaseUrl}</code>).
        </p>
        <div className="mt-5 grid gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="base-url">Base URL override (optional)</Label>
            <Input
              id="base-url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={defaultBaseUrl}
              className="h-11 font-mono text-[13px]"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="exclude-patterns">Exclude patterns (one per line or comma-separated)</Label>
            <Textarea
              id="exclude-patterns"
              value={excludeText}
              onChange={(e) => setExcludeText(e.target.value)}
              rows={4}
              className="font-mono text-[13px]"
              placeholder={"whisper\nguard\ntts\nembed"}
            />
            <p className="text-[12px] text-muted-foreground">
              Hides non-chat models (speech, audio, embeddings, safety) from the list. Regex or substrings.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" onClick={() => void saveProviderSettings()} disabled={savingSettings}>
              <RiSaveLine className="h-4 w-4" />
              {savingSettings ? "Saving…" : "Save provider settings"}
            </Button>
            <Button className="btn-electric" onClick={() => void refreshModels()} disabled={refreshing || !hasApiKey}>
              <RiRefreshLine className={cn("h-4 w-4", refreshing && "animate-spin")} />
              {refreshing ? "Refreshing…" : "Refresh models"}
            </Button>
            <span className="text-[12px] text-muted-foreground">Last fetched: {formatTime(fetchedAt)}</span>
          </div>
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[26px] font-normal">Available models</h2>
          <span className="text-[12px] text-muted-foreground">
            {models.length} model{models.length === 1 ? "" : "s"} · {activeModels.length} active
          </span>
        </div>

        {models.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-border px-5 py-10 text-center text-[13px] text-muted-foreground">
            No models yet. Save your provider settings and press <strong className="font-normal text-foreground">Refresh models</strong>.
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
                  <th className="py-2.5 pr-4 font-normal">Use</th>
                  <th className="py-2.5 pr-4 font-normal">Model</th>
                  <th className="py-2.5 pr-4 font-normal">Context</th>
                  <th className="py-2.5 pr-4 font-normal">Last test</th>
                  <th className="py-2.5 font-normal">Action</th>
                </tr>
              </thead>
              <tbody>
                {models.map((model) => (
                  <tr key={model.id} className="border-b border-border/70 last:border-0">
                    <td className="py-3 pr-4 align-top">
                      <Switch
                        checked={model.active}
                        onCheckedChange={(checked) => void toggleModel(model, checked)}
                        aria-label={`Enable ${model.modelId}`}
                      />
                    </td>
                    <td className="py-3 pr-4 align-top">
                      <div className="font-mono text-[12px] break-all text-foreground">{model.modelId}</div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {model.ownedBy && <span className="text-[11px] text-muted-foreground">{model.ownedBy}</span>}
                        {model.supportsJson === true && <Badge variant="secondary">JSON ✓</Badge>}
                        {model.supportsJson === false && <Badge variant="outline">JSON failed</Badge>}
                      </div>
                    </td>
                    <td className="py-3 pr-4 align-top text-muted-foreground">{formatContext(model.contextWindow)}</td>
                    <td className="py-3 pr-4 align-top">
                      {model.lastTest ? (
                        <div className="space-y-1 text-[12px]">
                          <div className={model.lastTest.htmlOk ? "text-foreground" : "text-destructive"}>
                            {model.lastTest.summary}
                          </div>
                          <div className="text-muted-foreground">
                            TTFT {model.lastTest.firstTokenMs ?? "—"}ms · total {(model.lastTest.totalMs / 1000).toFixed(1)}s
                            {model.lastTest.tokensPerSecond ? ` · ${model.lastTest.tokensPerSecond} tok/s` : ""}
                          </div>
                          <div className="text-muted-foreground">
                            Kit {model.lastTest.usesKit ? "✓" : "✗"} · sections {model.lastTest.hasSections ? "✓" : "✗"} ·
                            retention {Math.round(model.lastTest.retention * 100)}% · JSON {model.lastTest.jsonOk ? "✓" : "✗"}
                          </div>
                          {model.lastTest.errors.length > 0 && (
                            <div className="text-destructive/90">{model.lastTest.errors[0]}</div>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">Not tested</span>
                      )}
                    </td>
                    <td className="py-3 align-top">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void testModel(model)}
                        disabled={testingId !== null || !hasApiKey}
                      >
                        {testingId === model.modelId ? "Testing…" : "Test"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8 rounded-xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-[26px] font-normal">Role assignments</h2>
            <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">
              The most capable active models are auto-assigned to complex jobs (generator, planner, spec), with the
              other active models as ordered fallbacks. Toggle a model off in the table above to exclude it, or use
              the selectors below to choose your own chain. Nothing is hardcoded — rankings come from the live model
              list&apos;s metadata (context window, size, capability hints).
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => void autoAssignBest()}
            disabled={autoAssigning || !hasApiKey}
          >
            <RiMagicLine className="h-4 w-4" />
            {autoAssigning ? "Assigning…" : "Auto-assign best models"}
          </Button>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {AI_ROLES.map((role) => {
            const assigned = assignments[role.id]
            const available = activeModels.filter((m) => !assigned.includes(m.modelId))
            return (
              <div key={role.id} className="rounded-lg border border-border p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-[22px] font-normal">{role.label}</h3>
                  <span className="text-[11px] text-muted-foreground">{role.description}</span>
                </div>
                <p className="mt-1 text-[12px] text-muted-foreground">{role.importance}</p>
                <div className="mt-4 space-y-2">
                  {assigned.length === 0 && (
                    <p className="rounded-md border border-dashed border-border px-3 py-2.5 text-[12px] text-muted-foreground">
                      No model assigned. {role.id !== "generator" ? "Falls back to the generator chain." : "Generation is disabled."}
                    </p>
                  )}
                  {assigned.map((modelId, index) => (
                    <div key={modelId} className="flex items-center gap-2 rounded-md border border-border bg-background px-2.5 py-2">
                      <span className="w-5 shrink-0 font-mono text-[11px] text-muted-foreground">{index === 0 ? "1st" : index + 1}</span>
                      <span className="min-w-0 flex-1 truncate font-mono text-[12px]">{modelId}</span>
                      <button
                        type="button"
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                        onClick={() => moveRole(role.id, index, -1)}
                        disabled={index === 0}
                        aria-label="Move up"
                      >
                        <RiArrowUpLine className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30"
                        onClick={() => moveRole(role.id, index, 1)}
                        disabled={index === assigned.length - 1}
                        aria-label="Move down"
                      >
                        <RiArrowDownLine className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-destructive"
                        onClick={() => removeRole(role.id, modelId)}
                        aria-label="Remove model"
                      >
                        <RiCloseLine className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-3">
                  <select
                    className="input-field h-10 text-[13px]"
                    value=""
                    onChange={(e) => addRole(role.id, e.target.value)}
                    aria-label={`Add model to ${role.label}`}
                  >
                    <option value="">Add model to {role.label.toLowerCase()}…</option>
                    {available.map((m) => (
                      <option key={m.id} value={m.modelId}>
                        {m.modelId}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
