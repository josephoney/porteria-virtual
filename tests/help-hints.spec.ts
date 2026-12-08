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

test('access point help opens on keyboard focus, closes with Esc, and returns focus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await loginAs(page, DEMO_USERS.communityAdmin);
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto('/admin/access-points');

  await page.getByRole('button', { name: 'Nuevo acceso' }).click();

  const directionHelp = page.getByRole('button', { name: 'Ayuda: Dirección' });
  await directionHelp.focus();
  await expect(page.getByText(/Un acceso de entrada rechaza las salidas/)).toBeVisible({
    timeout: 2_000,
  });

  await page.keyboard.press('Escape');
  await expect(page.getByText(/Un acceso de entrada rechaza las salidas/)).toHaveCount(0);
  await expect(directionHelp).toBeFocused();
});

test.describe('help hint on touch', () => {
  test.use({ viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true });

  test('resident help opens on tap without hover', async ({ page }) => {
    await loginAs(page, DEMO_USERS.resident);
    await expect(page).toHaveURL(/\/resident$/);
    await page.goto('/resident/authorizations/new');

    const companionsHelp = page.getByRole('button', { name: 'Ayuda: Acompañantes' });
    await companionsHelp.tap();
    await expect(page.getByText(/Comparten el mismo QR/)).toBeVisible();

    await page.locator('main').first().tap({ position: { x: 8, y: 8 } });
    await expect(page.getByText(/Comparten el mismo QR/)).toHaveCount(0);
  });
});
