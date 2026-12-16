import { describe, expect, it } from "vitest"
import {
  extractLinks,
  extractSectionIds,
  getSection,
  hasSections,
  moveSection,
  removeSection,
  replaceSection,
  scanSections,
  sectionLabel,
  slugify,
} from "./sections"

const HTML = `<style>.hero{color:red}</style>
<section data-section="nav" class="mk-nav"><a data-link="signup">Join</a></section>
<section data-section="hero" class="mk-hero">
  <h1>Show it before you build it</h1>
  <div class="mk-split"><section data-section="nested"><p>inner</p></section></div>
</section>
<section data-section="pricing" class="mk-section"><h2>Pricing</h2></section>
<section data-section="footer" class="mk-footer"><a data-link='pricing'>Plans</a></section>`

describe("sections", () => {
  it("scans top-level sections with precise offsets and nested sections ignored as top-level", () => {
    const sections = scanSections(HTML)
    expect(sections.map((s) => s.id)).toEqual(["nav", "hero", "pricing", "footer"])
    for (const s of sections) {
      expect(HTML.slice(s.start, s.end)).toBe(s.html)
    }
    expect(hasSections(HTML)).toBe(true)
    expect(extractSectionIds(HTML)).toEqual(["nav", "hero", "pricing", "footer"])
  })

  it("replaces one section and leaves every other section byte-identical", () => {
    const before = scanSections(HTML)
    const replacement = `<section data-section="hero" class="mk-hero"><h1>New hero</h1></section>`
    const result = replaceSection(HTML, "hero", replacement)
    expect(result.replaced).toBe(true)
    const after = scanSections(result.html)
    expect(after.map((s) => s.id)).toEqual(["nav", "hero", "pricing", "footer"])
    const newHero = after.find((s) => s.id === "hero")!
    expect(newHero.html).toBe(replacement)
    for (const id of ["nav", "pricing", "footer"]) {
      const b = before.find((s) => s.id === id)!
      const a = after.find((s) => s.id === id)!
      expect(a.html).toBe(b.html)
      expect(result.html.slice(a.start, a.end)).toBe(HTML.slice(b.start, b.end))
    }
    // Prefix style block preserved exactly
    expect(result.html.startsWith("<style>.hero{color:red}</style>\n")).toBe(true)
  })

  it("reports missing sections without mutating", () => {
    expect(replaceSection(HTML, "missing", "<section></section>")).toEqual({ html: HTML, replaced: false })
    expect(removeSection(HTML, "missing")).toEqual({ html: HTML, removed: false })
    expect(getSection(HTML, "hero")?.id).toBe("hero")
    expect(getSection(HTML, "nested")).toBeNull()
  })

  it("removes a section cleanly", () => {
    const result = removeSection(HTML, "pricing")
    expect(result.removed).toBe(true)
    expect(extractSectionIds(result.html)).toEqual(["nav", "hero", "footer"])
    const beforeHero = getSection(HTML, "hero")!.html
    expect(getSection(result.html, "hero")!.html).toBe(beforeHero)
  })

  it("moves sections up and down preserving content", () => {
    const up = moveSection(HTML, "pricing", -1)
    expect(up.moved).toBe(true)
    expect(extractSectionIds(up.html)).toEqual(["nav", "pricing", "hero", "footer"])
    const down = moveSection(HTML, "hero", 1)
    expect(extractSectionIds(down.html)).toEqual(["nav", "pricing", "hero", "footer"])
    expect(getSection(down.html, "hero")!.html).toBe(getSection(HTML, "hero")!.html)
    expect(getSection(down.html, "pricing")!.html).toBe(getSection(HTML, "pricing")!.html)
    expect(moveSection(HTML, "nav", -1).moved).toBe(false)
    expect(moveSection(HTML, "footer", 1).moved).toBe(false)
  })

  it("extracts links, labels and slugs", () => {
    expect(extractLinks(HTML)).toEqual(["signup", "pricing"])
    expect(sectionLabel(getSection(HTML, "hero")!.html)).toBe("Show it before you build it")
    expect(sectionLabel(getSection(HTML, "pricing")!.html)).toBe("Pricing")
    expect(slugify("Sign Up / Onboarding")).toBe("sign-up-onboarding")
    expect(slugify("   ")).toBe("screen")
  })
})
