import { test, expect } from '@playwright/test';

test.describe('Managing todos in TodoMVC', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('https://demo.playwright.dev/todomvc/');
  });

  test('Add a new todo item', async ({ page }) => {
    await page.getByPlaceholder('What needs to be done?').fill('Buy groceries');
    await page.getByPlaceholder('What needs to be done?').press('Enter');
    await expect(page.getByText('Buy groceries')).toBeVisible();
    await expect(page.getByText('1 item left')).toBeVisible();
  });

  test('Add multiple todo items', async ({ page }) => {
    await page.getByPlaceholder('What needs to be done?').fill('Buy groceries');
    await page.getByPlaceholder('What needs to be done?').press('Enter');
    await expect(page.getByText('1 item left')).toBeVisible();
    await page.getByPlaceholder('What needs to be done?').fill('Walk the dog');
    await page.getByPlaceholder('What needs to be done?').press('Enter');
    await expect(page.getByText('Walk the dog')).toBeVisible();
    await expect(page.getByText('2 items left')).toBeVisible();
  });

  test('Mark a todo item as completed', async ({ page }) => {
    await page.getByPlaceholder('What needs to be done?').fill('Buy groceries');
    await page.getByPlaceholder('What needs to be done?').press('Enter');
    await page.getByPlaceholder('What needs to be done?').fill('Walk the dog');
    await page.getByPlaceholder('What needs to be done?').press('Enter');
    await expect(page.getByText('2 items left')).toBeVisible();
    await page.getByText('Buy groceries').locator('..').getByRole('checkbox').check();
    await expect(page.getByText('Buy groceries').locator('..').getByRole('checkbox')).toBeChecked();
    await expect(page.getByText('1 item left')).toBeVisible();
  });

  test('Delete a todo item', async ({ page }) => {
    await page.getByPlaceholder('What needs to be done?').fill('Buy groceries');
    await page.getByPlaceholder('What needs to be done?').press('Enter');
    await page.getByPlaceholder('What needs to be done?').fill('Walk the dog');
    await page.getByPlaceholder('What needs to be done?').press('Enter');
    await page.getByText('Buy groceries').locator('..').getByRole('checkbox').check();
    await page.getByText('Buy groceries').hover();
    await page.getByText('Buy groceries').locator('..').getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('Buy groceries')).not.toBeVisible();
    await expect(page.getByText('1 item left')).toBeVisible();
  });
});