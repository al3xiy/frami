import { describe, expect, it } from "vitest"
import { planAutoAssignments, rankModelsByCapability, scoreModelForCapability } from "./recommend"

describe("model capability ranking", () => {
  const models = [
    { modelId: "provider/tiny-8b-instant", ownedBy: "provider", contextWindow: 8_000, active: true },
    { modelId: "provider/alpha-70b-versatile", ownedBy: "provider", contextWindow: 128_000, active: true },
    { modelId: "provider/beta-120b-instruct", ownedBy: "provider", contextWindow: 64_000, active: true },
    { modelId: "provider/audio-tts", ownedBy: "provider", contextWindow: 8_000, active: true },
    { modelId: "provider/gamma-20b", ownedBy: "provider", contextWindow: 32_000, active: false },
  ]

  it("ranks larger/versatile models above small instant models without any hardcoded IDs", () => {
    const ranked = rankModelsByCapability(models.filter((m) => m.active))
    expect(ranked[0].modelId).toBe("provider/alpha-70b-versatile")
    expect(ranked[1].modelId).toBe("provider/beta-120b-instruct")
    expect(ranked[ranked.length - 2].modelId).toBe("provider/tiny-8b-instant")
    expect(ranked[ranked.length - 1].modelId).toBe("provider/audio-tts")
    expect(scoreModelForCapability(models[3])).toBe(-1000)
  })

  it("plans ordered role chains using only active chat models", () => {
    const plan = planAutoAssignments(models)
    expect(plan.generator).toEqual(["provider/alpha-70b-versatile", "provider/beta-120b-instruct", "provider/tiny-8b-instant"])
    expect(plan.editor).toEqual(plan.generator)
    expect(plan.planner[0]).toBe("provider/alpha-70b-versatile")
    expect(plan.spec[0]).toBe("provider/alpha-70b-versatile")
    expect(plan.generator).not.toContain("provider/audio-tts")
    expect(plan.generator).not.toContain("provider/gamma-20b")
  })

  it("is driven by live metadata: a bigger context window can overtake a smaller model", () => {
    const bigContext = { modelId: "provider/chat", ownedBy: "provider", contextWindow: 200_000, active: true }
    const smallContext = { modelId: "provider/chat-8b", ownedBy: "provider", contextWindow: 8_000, active: true }
    expect(rankModelsByCapability([smallContext, bigContext])[0].modelId).toBe("provider/chat")
  })
})
