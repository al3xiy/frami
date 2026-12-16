import { test, expect } from "@playwright/test"

// Smoke path: sign up, create a project, configure a generator from the live model list,
// generate a screen, share it, approve it as a client, then sign out/in.
test("smoke: sign up, create project, generate, share", async ({ page, context }) => {
  const email = `smoke-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`
  const password = "password123"

  await page.goto("/sign-up")
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible()
  await page.getByLabel("Name").fill("Amina Wanjiku")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page).toHaveURL(/\/app$/)

  // Configure a generator from the provider's live list (no model IDs hardcoded).
  const refresh = await page.request.post("/api/models/refresh")
  expect(refresh.ok()).toBeTruthy()
  const refreshJson = await refresh.json()
  expect(refreshJson.models.length).toBeGreaterThan(0)
  // The best active models are auto-assigned from the live list (no hardcoded IDs).
  expect(refreshJson.assignments?.generator?.length).toBeGreaterThan(0)
  expect(refreshJson.models.map((m: { modelId: string }) => m.modelId)).toContain(refreshJson.assignments.generator[0])

  // Create a project from the dashboard dialog.
  await page.getByRole("button", { name: /New project/i }).first().click()
  await page.getByLabel("Project name").fill("Kijani Ledger")
  await page
    .getByLabel(/What is it/i)
    .fill("M-Pesa reconciliation and bookkeeping for Kenyan SMEs, prices in KES.")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page).toHaveURL(/\/app\/p\/[0-9a-f-]+/)

  // New HTML file -> editor.
  await page.getByRole("button", { name: /New HTML file/i }).first().click()
  await page.getByLabel("File name").fill("Landing")
  await page.getByRole("button", { name: "Open editor" }).click()
  await expect(page).toHaveURL(/\/app\/p\/[0-9a-f-]+\/s\/[0-9a-f-]+/)

  // Generate through the editor prompt; the preview streams and a version is saved.
  await page.getByLabel("Generate or edit this screen").fill("Landing page for Kijani Ledger with hero, features and pricing")
  await page.getByRole("button", { name: "Generate", exact: true }).click()
  await expect(page.getByText("view-landing", { exact: true }).first()).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText("Saved", { exact: true })).toBeVisible()
  await page.getByText("view-landing", { exact: true }).first().click()
  await page.getByRole("tab", { name: "Section" }).click()
  await page.getByRole("button", { name: "Make it bolder" }).click()
  await expect(page.getByText("Section updated")).toBeVisible({ timeout: 30_000 })

  // Back to the project, create a share link.
  await page.getByRole("link", { name: "Project", exact: true }).click()
  await expect(page).toHaveURL(/\/app\/p\/[0-9a-f-]+$/)
  await page.getByRole("tab", { name: "Share" }).click()
  await page.getByRole("button", { name: "Create share link" }).click()
  const linkCode = page.locator("code", { hasText: "/p/" }).first()
  await expect(linkCode).toBeVisible()
  const shareUrl = (await linkCode.textContent())?.trim() || ""
  expect(shareUrl).toContain("/p/")

  // Public viewer in a fresh context (no account).
  const publicContext = await context.browser()!.newContext()
  const publicPage = await publicContext.newPage()
  await publicPage.goto(shareUrl)
  await expect(publicPage.getByText("Client preview")).toBeVisible()
  await expect(
    publicPage.frameLocator('iframe[title="Screen preview"]').getByText(/Kijani Ledger/i).first()
  ).toBeVisible()
  await publicPage.getByLabel("Your name").fill("Amina")
  await publicPage.getByRole("button", { name: "Approve" }).click()
  await expect(publicPage.getByText("Approved").first()).toBeVisible()

  // Drop a pin comment on the screen.
  await publicPage.getByRole("button", { name: /^Comment$/ }).click()
  const canvas = publicPage.locator("div[title='Click anywhere to drop a pin comment']")
  await canvas.click({ position: { x: 120, y: 120 } })
  await publicPage.getByPlaceholder(/What do you think/i).fill("Love this section")
  await publicPage.getByRole("button", { name: "Post" }).click()
  await expect(publicPage.getByText("Love this section")).toBeVisible()
  await publicContext.close()

  // Sign out and sign back in.
  await page.getByRole("button", { name: "Account menu" }).click()
  await page.getByRole("menuitem", { name: "Sign out" }).click()
  await expect(page).toHaveURL(/\/sign-in/)
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill(password)
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page).toHaveURL(/\/app$/)
  await expect(page.getByText("Kijani Ledger").first()).toBeVisible()
})
