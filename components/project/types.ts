import type { DesignSystem } from "@/lib/design/schema"

export type ProjectItem = {
  id: string
  name: string
  description: string | null
  designSystem: DesignSystem
  fidelity: string
  createdAt: string
  updatedAt: string
}

export type ScreenItem = {
  id: string
  projectId: string
  name: string
  slug: string
  device: string
  html: string
  css: string
  position: number
  updatedAt: string
}

export type FlowItem = {
  id: string
  name: string
  createdAt: string
  nodes: { id: string; screenId: string; x: number; y: number }[]
  edges: {
    id: string
    fromScreenId: string
    toScreenId: string
    label: string | null
    hotspot: string | null
  }[]
}

export type ShareLinkItem = {
  id: string
  token: string
  scope: string
  screenId: string | null
  hasPassword: boolean
  expiresAt: string | null
  allowComments: boolean
  revokedAt: string | null
  createdAt: string
}

export type CommentItem = {
  id: string
  screenId: string
  shareLinkId: string | null
  authorName: string
  body: string
  x: number | null
  y: number | null
  sectionId: string | null
  status: string
  parentId: string | null
  createdAt: string
}

export type ReviewItem = {
  id: string
  screenId: string
  shareLinkId: string | null
  authorName: string
  decision: string
  note: string | null
  createdAt: string
}

export function latestReviewForScreen(reviews: ReviewItem[], screenId: string): ReviewItem | null {
  const list = reviews.filter((r) => r.screenId === screenId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return list[0] ?? null
}
