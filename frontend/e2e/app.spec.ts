import { test, expect, type Page } from '@playwright/test'

// Test constants
const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173'

// Helper function to wait for app to load
async function waitForApp(page: Page) {
  await page.waitForLoadState('networkidle')
}

// Login before each test
test.beforeEach(async ({ page }) => {
  await page.goto(`${BASE_URL}/login`)
  await waitForApp(page)
})

test.describe('Login Page', () => {
  test('should display login form', async ({ page }) => {
    await expect(page.getByText('AI Brain Trust')).toBeVisible()
    await expect(page.getByText('登录账户')).toBeVisible()
  })

  test('should have email and password inputs', async ({ page }) => {
    await expect(page.getByPlaceholder('example@email.com')).toBeVisible()
    await expect(page.getByPlaceholder('••••••••')).toBeVisible()
  })

  test('should toggle to registration form', async ({ page }) => {
    await page.getByText('立即注册').click()
    await expect(page.getByText('创建账户')).toBeVisible()
    await expect(page.getByPlaceholder('输入用户名')).toBeVisible()
  })
})

test.describe('Dashboard', () => {
  test('should redirect to login when not authenticated', async ({ page }) => {
    // Clear auth and try to access dashboard
    await page.goto(`${BASE_URL}/`)
    await expect(page.getByText('登录账户')).toBeVisible()
  })

  test('should navigate to meetings list', async ({ page }) => {
    // Assuming user is logged in (would need to mock auth)
    await page.goto(`${BASE_URL}/meetings`)
    await waitForApp(page)
    await expect(page.getByText('会议列表')).toBeVisible()
  })

  test('should navigate to expert library', async ({ page }) => {
    await page.goto(`${BASE_URL}/experts`)
    await waitForApp(page)
    await expect(page.getByText('专家库')).toBeVisible()
  })

  test('should navigate to settings', async ({ page }) => {
    await page.goto(`${BASE_URL}/settings`)
    await waitForApp(page)
    await expect(page.getByText('系统设置')).toBeVisible()
  })
})

test.describe('Meeting Creation Flow', () => {
  test('should navigate to create meeting page', async ({ page }) => {
    await page.goto(`${BASE_URL}/meetings/new`)
    await waitForApp(page)
    await expect(page.getByText('创建新会议')).toBeVisible()
  })

  test('should have multi-step form', async ({ page }) => {
    await page.goto(`${BASE_URL}/meetings/new`)
    await waitForApp(page)

    // Step 1 should be visible
    await expect(page.getByText('会议基本信息')).toBeVisible()

    // Should have next button
    await expect(page.getByText('下一步')).toBeVisible()
  })
})

test.describe('Responsive Design', () => {
  test('should work on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto(`${BASE_URL}/login`)
    await waitForApp(page)
    await expect(page.getByText('AI Brain Trust')).toBeVisible()
  })

  test('should work on tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 })
    await page.goto(`${BASE_URL}/login`)
    await waitForApp(page)
    await expect(page.getByText('AI Brain Trust')).toBeVisible()
  })
})
