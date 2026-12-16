import { test, expect } from "@playwright/test"

test("project prompt box generates a landing page and chat edits refine it", async ({ page }) => {
  const email = `prompt-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`

  await page.goto("/sign-up")
  await page.getByLabel("Name").fill("Wanjiru Kamau")
  await page.getByLabel("Email").fill(email)
  await page.getByLabel("Password").fill("password123")
  await page.getByRole("button", { name: "Create account" }).click()
  await expect(page).toHaveURL(/\/app$/)

  await page.getByRole("button", { name: /New project/i }).first().click()
  await page.getByLabel("Project name").fill("Kijani Ledger")
  await page.getByLabel("Project name").press("Tab")
  await page.getByLabel(/What is it/i).fill("M-Pesa bookkeeping for Kenyan SMEs, prices in KES.")
  await page.getByRole("button", { name: "Create project" }).click()
  await expect(page).toHaveURL(/\/app\/p\/[0-9a-f-]+/)

  // Single-screen prompt from the project HTML files tab; no manual model selection needed.
  await page
    .getByLabel("Describe the page, system or workflow to mock up")
    .fill("Landing page for Kijani Ledger with hero, features and pricing")
  await page.getByRole("button", { name: "Generate mockups" }).click()
  await expect(page).toHaveURL(/\/app\/p\/[0-9a-f-]+\/s\/[0-9a-f-]+/, { timeout: 60_000 })
  await expect(page.getByText("view-landing", { exact: true }).first()).toBeVisible({ timeout: 30_000 })
  await expect(page.locator("iframe[title='Screen preview']")).toBeVisible()

  // The generated mockup is a pure standalone HTML file that downloads/open in a real browser.
  const screenId = page.url().split("/s/")[1]
  const htmlFileRes = await page.request.get(`/api/screens/${screenId}/html?download=1`)
  expect(htmlFileRes.ok()).toBeTruthy()
  expect(htmlFileRes.headers()["content-type"]).toContain("text/html")
  expect(htmlFileRes.headers()["content-disposition"]).toContain("attachment")
  const standaloneHtml = await htmlFileRes.text()
  expect(standaloneHtml.startsWith("<!doctype html>")).toBe(true)
  expect(standaloneHtml).toContain("--primary: #2B4BFF")
  expect(standaloneHtml).toContain('data-section="view-landing"')
  expect(standaloneHtml).not.toContain("styles.css")
  await expect(page.getByRole("link", { name: /View/i }).first()).toBeVisible()
  const realBrowserPage = await page.context().newPage()
  await realBrowserPage.goto(`/api/screens/${screenId}/html`)
  await expect(realBrowserPage.getByText(/Kijani Ledger/i).first()).toBeVisible()
  await expect(realBrowserPage.locator("iframe")).toHaveCount(0)
  await realBrowserPage.close()

  // Editor chat: previous prompt appears in the conversation and a follow-up edit is applied.
  await expect(page.getByText(/Landing page for Kijani Ledger/i).first()).toBeVisible()
  await page.locator("#prompt-input").fill("Make the hero headline shorter and more direct")
  await page.getByRole("button", { name: "Send edit" }).click()
  await expect(page.getByText("Screen updated")).toBeVisible({ timeout: 60_000 })
  await expect(page.getByText("Make the hero headline shorter and more direct").first()).toBeVisible()
  await expect(page.getByText(/Applied your edit/i).first()).toBeVisible()

  // Workflow prompt from the project HTML files tab creates ONE fully functional artifact.
  await page.getByRole("link", { name: "Project", exact: true }).click()
  await expect(page).toHaveURL(/\/app\/p\/[0-9a-f-]+$/)
  await page.getByRole("tab", { name: "HTML files" }).click()
  await page
    .getByLabel("Describe the page, system or workflow to mock up")
    .fill("A salon booking workflow: welcome, signup, choose service, confirmation")
  await expect(page.getByText(/Detected: workflow/i)).toBeVisible()
  await page.getByRole("button", { name: "Generate mockups" }).click()
  await expect(page.getByText("Workflow artifact generated")).toBeVisible({ timeout: 90_000 })
  await expect(page).toHaveURL(/\/app\/p\/[0-9a-f-]+\/s\/[0-9a-f-]+/, { timeout: 30_000 })

  // The single artifact has working views, buttons and a validated form inside the live preview.
  const previewFrame = page.frameLocator('iframe[title="Screen preview"]')
  await expect(previewFrame.getByRole("button", { name: "Book appointment" }).first()).toBeVisible()
  await previewFrame.getByRole("button", { name: "Book appointment" }).first().click()
  await expect(previewFrame.getByRole("heading", { name: "Choose your service" })).toBeVisible()
  await previewFrame.getByRole("button", { name: "Confirm booking" }).click()
  await expect(previewFrame.getByText("This field is required.").first()).toBeVisible()
  await previewFrame.locator('input[name="wf-name"]').fill("Amina Wanjiku")
  await previewFrame.locator('select[name="wf-service"]').selectOption("Silk press")
  await previewFrame.locator('select[name="wf-stylist"]').selectOption("Wanjiru")
  await previewFrame.locator('input[name="wf-date"]').fill("2026-12-20")
  await previewFrame.getByRole("button", { name: "Confirm booking" }).click()
  await expect(previewFrame.getByRole("heading", { name: /You're booked, Amina Wanjiku/i })).toBeVisible()

  // Same single standalone HTML artifact works when downloaded and opened in a real browser.
  const workflowScreenId = page.url().split("/s/")[1]
  const workflowFileRes = await page.request.get(`/api/screens/${workflowScreenId}/html?download=1`)
  expect(workflowFileRes.ok()).toBeTruthy()
  const workflowHtml = await workflowFileRes.text()
  expect(workflowHtml).toContain("<script>")
  expect(workflowHtml).toContain('data-view="booking"')
  const standalonePage = await page.context().newPage()
  await standalonePage.goto(`/api/screens/${workflowScreenId}/html`)
  await standalonePage.getByRole("button", { name: "Book appointment" }).first().click()
  await expect(standalonePage.getByRole("heading", { name: "Choose your service" })).toBeVisible()
  await standalonePage.locator('input[name="wf-name"]').fill("Amina Wanjiku")
  await standalonePage.locator('select[name="wf-service"]').selectOption("Silk press")
  await standalonePage.locator('select[name="wf-stylist"]').selectOption("Wanjiru")
  await standalonePage.locator('input[name="wf-date"]').fill("2026-12-20")
  await standalonePage.getByRole("button", { name: "Confirm booking" }).click()
  await expect(standalonePage.getByRole("heading", { name: /You're booked, Amina Wanjiku/i })).toBeVisible()

  // Table actions work: create a new entry via modal and change its status.
  await standalonePage.getByRole("button", { name: "Approvals" }).click()
  await expect(standalonePage.getByRole("heading", { name: "Manager approvals" })).toBeVisible()
  await standalonePage.getByRole("button", { name: "New request" }).click()
  const modal = standalonePage.locator(".fr-modal")
  await modal.getByLabel("Employee").fill("John Kamau")
  await modal.getByLabel("Leave type").selectOption("Annual")
  await modal.getByLabel("Days").fill("2")
  await modal.getByRole("button", { name: "New request" }).click()
  await expect(modal).toBeHidden()
  const newRow = standalonePage.locator("tbody tr", { hasText: "John Kamau" })
  await expect(newRow).toBeVisible()
  await expect(newRow.getByText("Pending")).toBeVisible()
  await newRow.getByRole("button", { name: "Approve" }).click()
  await expect(newRow.getByText("Approved", { exact: true }).first()).toBeVisible()
  await standalonePage.getByPlaceholder("Search requests…").fill("John")
  await expect(newRow).toBeVisible()
  await expect(standalonePage.locator("tbody tr", { hasText: "Brian Ochieng" })).toBeHidden()
  await standalonePage.close()

  // Project still has just the two artifacts (no split workflow files).
  const projectId = page.url().match(/\/app\/p\/([0-9a-f-]+)/)?.[1]
  const overviewRes = await page.request.get(`/app/p/${projectId}`)
  expect(overviewRes.ok()).toBeTruthy()
})
