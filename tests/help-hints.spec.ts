import { expect, test } from '@playwright/test';
import { DEMO_USERS, loginAs } from './helpers/auth';

test('help hints open by hover and click', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await loginAs(page, DEMO_USERS.orgAdmin);
  await page.waitForURL(/\/admin$/);
  await page.goto('/admin/organization');

  const nitHelp = page.getByRole('button', { name: 'Ayuda: NIT' });
  await nitHelp.hover();
  await expect(page.getByText('Sin dígito de verificación.')).toBeVisible({ timeout: 2_000 });

  await page.getByRole('button', { name: 'Ayuda: Retención y preservación de datos' }).click();
  await expect(page.getByText(/Días que se conserva la identidad/)).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByText(/Días que se conserva la identidad/)).toHaveCount(0);
});
