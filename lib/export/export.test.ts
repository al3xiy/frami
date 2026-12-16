import { describe, expect, it } from "vitest"
import { unzipSync, strFromU8 } from "fflate"
import { buildExportZip, rewriteLinksForExport } from "./export"
import { DEFAULT_DESIGN_SYSTEM } from "@/lib/design/presets"
import { hashPassword, verifyPassword } from "@/lib/share/password"

describe("export", () => {
  const project = {
    name: "Kijani Ledger",
    description: "M-Pesa reconciliation",
    designSystem: DEFAULT_DESIGN_SYSTEM,
    fidelity: "hifi",
  }
  const screens = [
    {
      id: "1",
      name: "Landing",
      slug: "landing",
      device: "desktop",
      html: '<section data-section="hero" class="mk-hero"><a class="mk-btn" data-link="signup">Start</a><script>alert(1)</script></section>',
      css: ".x { color: var(--primary); }",
    },
    {
      id: "2",
      name: "Sign up",
      slug: "signup",
      device: "desktop",
      html: '<section data-section="form" class="mk-section"><form action="https://evil.test"><input placeholder="Email" /></form></section>',
      css: "",
    },
  ]

  it("rewrites data-link into real relative hrefs", () => {
    const out = rewriteLinksForExport(screens[0].html, new Set(["landing", "signup"]))
    expect(out).toContain('href="signup.html"')
    expect(out).toContain("data-link=\"signup\"")
  })

  it("builds a zip with index, shared styles and one html per screen, all sanitised", () => {
    const zip = buildExportZip(project, screens)
    const files = unzipSync(zip)
    expect(Object.keys(files).sort()).toEqual(["index.html", "landing.html", "signup.html", "styles.css"])
    const index = strFromU8(files["index.html"])
    expect(index).toContain('href="landing.html"')
    expect(index).toContain('href="signup.html"')
    const styles = strFromU8(files["styles.css"])
    expect(styles).toContain("--primary: #2B4BFF")
    expect(styles).toContain(".mk-hero")
    const landing = strFromU8(files["landing.html"])
    expect(landing).toContain('href="signup.html"')
    expect(landing).not.toContain("<script")
    const signup = strFromU8(files["signup.html"])
    expect(signup).not.toContain("evil.test")
    expect(signup).not.toContain("action=")
  })
})

describe("share password hashing", () => {
  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("open-sesame")
    expect(hash.startsWith("scrypt$")).toBe(true)
    expect(verifyPassword("open-sesame", hash)).toBe(true)
    expect(verifyPassword("wrong", hash)).toBe(false)
    expect(verifyPassword("anything", null)).toBe(true)
  })
})
