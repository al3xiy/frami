import { test, expect } from "@playwright/test"

test("flows, code apply, versions and design system", async ({ page }) => {
  const email = `flow-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`

  await page.goto("/sign-up")
  await page.getByLabel("Name").fill("Brian Ochieng")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill("password123")
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page).toHaveURL(/\/app$/)

  const refresh = await page.request.post("/api/models/refresh")
  const refreshJson = await refresh.json()
  const modelId = refreshJson.models[0].modelId
  await page.request.put("/api/settings/roles", { data: { role: "generator", modelIds: [modelId] } })

  await page.getByRole("button", { name: /New project/i }).first().click()
  await page.getByLabel("Project name").fill("Mara Salon")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page).toHaveURL(/\/app\/p\/[0-9a-f-]+/)

  // Plan a workflow and generate the screens one at a time.
  await page.getByRole("tab", { name: "Flows" }).click()
  await page
    .getByPlaceholder(/signup, onboarding, dashboard/i)
    .fill("signup, onboarding, dashboard for a Nairobi salon booking service")
  await page.getByRole("button", { name: "Plan & generate" }).click()
  await expect(page.getByText(/Generating \d of \d|Finishing|Stopped at/i)).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText(/Generated \d+ screens?/i)).toBeVisible({ timeout: 90_000 })

  // Flow canvas has the generated screens and play mode works.
  await expect(page.locator(".react-flow")).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText("Plan a workflow")).toBeVisible()
  await page.getByRole("button", { name: "Play flow" }).click()
  await expect(page.getByRole("button", { name: "Restart" })).toBeVisible()
  await expect(page.getByText("Close")).toBeVisible()
  await page.getByRole("button", { name: "Close" }).click()

  // Design system save.
  await page.getByRole("tab", { name: "Design system" }).click()
  await page.getByRole("button", { name: /Ocean Calm/i }).click()
  await page.getByRole("button", { name: "Save design system" }).click()
  await expect(page.getByText("Design system saved")).toBeVisible()
  await page.waitForTimeout(1200)

  // Editor: code tab apply and versions restore.
  await page.getByRole("tab", { name: "Screens" }).click()
  await page.getByRole("link", { name: "Edit" }).first().click()
  await expect(page).toHaveURL(/\/s\/[0-9a-f-]+/)
  await expect(page.locator("iframe[title='Screen preview']")).toBeVisible()
  await page.getByRole("tab", { name: "Code" }).click()
  await page.getByRole("button", { name: "Apply" }).click()
  await expect(page.getByText("Code applied and sanitised")).toBeVisible()
  await page.getByRole("tab", { name: "Versions" }).click()
  await expect(page.getByText("Latest").first()).toBeVisible()
  await page.getByRole("button", { name: "Restore" }).nth(1).click()
  await expect(page.getByText("Version restored")).toBeVisible()

  // Wireframe/hi-fi toggle does not need a new generation.
  await page.getByRole("button", { name: "Wireframe" }).click()
  await page.getByRole("button", { name: "Hi-fi" }).click()
})
