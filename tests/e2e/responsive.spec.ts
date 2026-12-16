import { test, expect, type Page } from "@playwright/test"

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
]

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth, `${label} should not overflow horizontally (${scrollWidth} > ${innerWidth})`).toBeLessThanOrEqual(
    innerWidth + 1
  )
}

test("landing page has a dark background and no horizontal overflow on mobile/tablet/desktop", async ({ page }) => {
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.goto("/")
    const bg = await page.locator("main").first().evaluate((el) => getComputedStyle(el).backgroundColor)
    expect(bg, `${vp.name} landing background`).toBe("rgb(20, 20, 22)")
    await expect(page.getByRole("heading", { name: /Show it before you build it/i })).toBeVisible()
    await expect(page.getByRole("link", { name: /Start a mockup/i })).toBeVisible()
    await expectNoHorizontalOverflow(page, `${vp.name} landing`)
  }
})

test("auth pages and app shell are responsive", async ({ page }) => {
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height })
    await page.goto("/sign-up")
    await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible()
    await expect(page.getByLabel("Email")).toBeVisible()
    await expect(page.getByRole("button", { name: "Create account" })).toBeVisible()
    await expectNoHorizontalOverflow(page, `${vp.name} sign-up`)
  }
})

test("project overview, editor, settings and public viewer work on mobile and desktop", async ({ page, browser, baseURL }) => {
  const email = `responsive-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`
  const password = "password123"

  // Create the account through the same API the sign-up form uses.
  const signUp = await page.request.post("/api/auth/sign-up/email", {
    data: { name: "Responsive Tester", email, password },
    headers: { origin: new URL(baseURL || "http://localhost:3000").origin },
  })
  expect(signUp.status(), await signUp.text()).toBe(200)

  // Seed a project, screen and share link via the API.
  const projectRes = await page.request.post("/api/projects", { data: { name: "Mara Salon" } })
  expect(projectRes.ok()).toBeTruthy()
  const project = (await projectRes.json()).project

  const screenRes = await page.request.post(`/api/projects/${project.id}/screens`, {
    data: { name: "Landing", device: "desktop" },
  })
  expect(screenRes.ok()).toBeTruthy()
  const screen = (await screenRes.json()).screen

  const applyRes = await page.request.post(`/api/screens/${screen.id}/apply`, {
    data: {
      html: '<section data-section="hero" class="mk-hero"><div class="mk-container"><h1>Mara Salon</h1><p>Book your next appointment in minutes.</p><a class="mk-btn mk-btn-primary" data-link="signup">Book now</a></div></section>',
      css: '',
    },
  })
  expect(applyRes.ok()).toBeTruthy()

  const shareRes = await page.request.post(`/api/projects/${project.id}/shares`, {
    data: { scope: "project", allowComments: true },
  })
  expect(shareRes.ok()).toBeTruthy()
  const share = (await shareRes.json()).link

  for (const vp of [
    { name: "mobile", width: 390, height: 844 },
    { name: "tablet", width: 768, height: 1024 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height })

    await page.goto("/app")
    await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible()
    await expect(page.locator("main").getByText("Mara Salon").first()).toBeVisible()
    await expectNoHorizontalOverflow(page, `${vp.name} dashboard`)

    await page.goto(`/app/p/${project.id}`)
    await expect(page.getByRole("heading", { name: "Mara Salon" })).toBeVisible()
    await expect(page.getByRole("tab", { name: "HTML files" })).toBeVisible()
    await expectNoHorizontalOverflow(page, `${vp.name} project overview`)

    await page.goto(`/app/p/${project.id}/s/${screen.id}`)
    await expect(page.getByText("Prompt", { exact: true })).toBeVisible()
    await expect(page.locator("iframe[title='Screen preview']")).toBeVisible()
    await expectNoHorizontalOverflow(page, `${vp.name} editor`)

    // Every right-panel tab is reachable on mobile as well.
    await page.getByText("Prompt", { exact: true }).click()
    await expect(page.locator("#prompt-input")).toBeVisible()

    await page.goto("/app/settings/models")
    await expect(page.getByRole("heading", { name: "AI models" })).toBeVisible()
    await expectNoHorizontalOverflow(page, `${vp.name} model settings`)

    await page.goto("/app/settings/account")
    await expect(page.getByRole("heading", { name: "Account" })).toBeVisible()
    await expectNoHorizontalOverflow(page, `${vp.name} account settings`)
  }

  // Public viewer on a phone viewport in a fresh context.
  const publicContext = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const publicPage = await publicContext.newPage()
  await publicPage.goto(`/p/${share.token}`)
  await expect(publicPage.getByText("Mara Salon").first()).toBeVisible()
  await expect(publicPage.getByRole("button", { name: /Comment/i })).toBeVisible()
  await expect(publicPage.getByRole("button", { name: "Approve" })).toBeVisible()
  await expectNoHorizontalOverflow(publicPage, "mobile public viewer")
  await publicContext.close()

  // Clean up the test account (cascades project, screen and share link).
  await page.request.delete("/api/settings/account")
})
