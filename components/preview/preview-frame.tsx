"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import type { DesignSystem } from "@/lib/design/schema"
import { buildPreviewShell } from "@/lib/preview/shell.html"
import { cn } from "@/lib/utils"

export type PreviewFrameProps = {
  designSystem: DesignSystem
  html: string
  css: string
  fidelity?: string
  previewTheme?: "light" | "dark"
  deviceWidth?: number
  zoom?: "fit" | number
  thumbnail?: boolean
  className?: string
  scrollTarget?: { id: string; nonce: number } | null
  highlightSection?: string | null
  onNavigate?: (slug: string) => void
  onSectionClick?: (id: string) => void
}

export function PreviewFrame({
  designSystem,
  html,
  css,
  fidelity = "hifi",
  previewTheme = "light",
  deviceWidth = 1440,
  zoom = "fit",
  thumbnail = false,
  className,
  scrollTarget = null,
  highlightSection = null,
  onNavigate,
  onSectionClick,
}: PreviewFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const readyRef = useRef(false)
  const [size, setSize] = useState({ width: 0, height: 0 })

  const designKey = useMemo(() => JSON.stringify(designSystem), [designSystem])
  // The shell is built once per design system; updates swap body content via postMessage (no reload).
  const shell = useMemo(() => buildPreviewShell(JSON.parse(designKey) as DesignSystem, "hifi"), [designKey])

  const callbacks = useRef({ onNavigate, onSectionClick })
  callbacks.current = { onNavigate, onSectionClick }

  const latest = useRef({ html, css, fidelity, previewTheme })
  latest.current = { html, css, fidelity, previewTheme }

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return
      const data = event.data as { type?: string; slug?: string; id?: string } | null
      if (!data || typeof data !== "object") return
      if (data.type === "ready") {
        readyRef.current = true
        postRender()
      } else if (data.type === "navigate" && typeof data.slug === "string") {
        callbacks.current.onNavigate?.(data.slug)
      } else if (data.type === "sectionClick" && typeof data.id === "string") {
        callbacks.current.onSectionClick?.(data.id)
      }
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      setSize({ width: rect.width, height: rect.height })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  function postRender() {
    const frame = iframeRef.current
    if (!frame?.contentWindow) return
    frame.contentWindow.postMessage({ type: "render", ...latest.current }, "*")
  }

  useEffect(() => {
    // The srcdoc shell may finish loading before React attaches listeners, so seed it a few times.
    const timers = [0, 60, 220].map((ms) =>
      window.setTimeout(() => {
        if (iframeRef.current?.contentWindow) {
          readyRef.current = true
          postRender()
        }
      }, ms)
    )
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [])

  useEffect(() => {
    if (readyRef.current) postRender()
  }, [html, css, fidelity, previewTheme])

  useEffect(() => {
    if (!readyRef.current || !scrollTarget) return
    iframeRef.current?.contentWindow?.postMessage({ type: "scrollToSection", id: scrollTarget.id }, "*")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollTarget?.nonce])

  useEffect(() => {
    if (!readyRef.current) return
    iframeRef.current?.contentWindow?.postMessage({ type: "highlightSection", id: highlightSection }, "*")
  }, [highlightSection])

  function handleLoad() {
    readyRef.current = true
    postRender()
  }

  const THUMB_WIDTH = 1280
  const thumbScale = size.width > 0 ? size.width / THUMB_WIDTH : 0.25

  const scale =
    zoom === "fit"
      ? size.width > 0
        ? Math.min(1, size.width / deviceWidth)
        : 0.5
      : zoom / 100

  if (thumbnail) {
    return (
      <div
        ref={containerRef}
        className={cn("relative w-full overflow-hidden bg-white", className)}
        style={{ aspectRatio: "16 / 10" }}
      >
        <iframe
          ref={iframeRef}
          title="Screen preview"
          srcDoc={shell}
          sandbox="allow-scripts allow-forms"
          onLoad={handleLoad}
          tabIndex={-1}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 origin-top-left border-0 bg-white"
          style={{
            width: `${THUMB_WIDTH}px`,
            height: `${Math.round(THUMB_WIDTH * 0.625)}px`,
            transform: `scale(${thumbScale})`,
          }}
        />
      </div>
    )
  }

  const iframeHeight = size.height > 0 && scale > 0 ? Math.max(600, Math.round(size.height / scale)) : 900

  return (
    <div ref={containerRef} className={cn("relative h-full w-full overflow-hidden", className)}>
      <iframe
        ref={iframeRef}
        title="Screen preview"
        srcDoc={shell}
        sandbox="allow-scripts allow-forms"
        onLoad={handleLoad}
        className="absolute top-0 left-0 origin-top-left border-0 bg-white shadow-sm"
        style={{
          width: `${deviceWidth}px`,
          height: `${iframeHeight}px`,
          transform: `scale(${scale})`,
        }}
      />
    </div>
  )
}
