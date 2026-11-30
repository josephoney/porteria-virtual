import { expect, test } from '@playwright/test';
import { DEMO_USERS, loginAs } from './helpers/auth';

test.describe('guard operations hub', () => {
  test('community admin sees the roster and opens a guard detail', async ({ page }) => {
    await loginAs(page, DEMO_USERS.communityAdmin);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('link', { name: 'Guardia' })).toBeVisible();
    await page.goto('/guard');

    await expect(page.getByRole('heading', { name: 'Guardia', exact: true })).toBeVisible();
    await expect(page.getByText('Actividad del día de los guardias')).toBeVisible();
    await expect(page.getByText('Turnos del día')).toBeVisible();
    const guardRow = page.getByText('Carlos Guardia').first();
    await expect(guardRow).toBeVisible();
    await guardRow.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Cédula:')).toBeVisible();
    await expect(dialog.getByText('RH:')).toBeVisible();
    await expect(dialog.getByText('Emergencia:').first()).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Bitácora de hoy' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ingresos y salidas' })).toBeVisible();
    await page.locator('#bitacora-search').fill('Pedro');
    await expect(page.getByText('Pedro Perez').first()).toBeVisible({ timeout: 10_000 });
    await page.locator('#bitacora-search').fill('');
    await page.getByRole('button', { name: 'Turnos', exact: true }).click();
    await expect(page.getByText(/Turno iniciado|Turno finalizado/).first()).toBeVisible({
      timeout: 10_000,
    });
    for (const column of ['Persona', 'Vehículo', 'Autorizó', 'Destino']) {
      await expect(page.getByRole('columnheader', { name: column })).toHaveCount(0);
    }
    await expect(page.getByRole('columnheader', { name: 'Guardia' })).toBeVisible();
  });

  test('analysis turnos section lists the history', async ({ page }) => {
    await loginAs(page, DEMO_USERS.communityAdmin);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto('/analysis/turnos');

    await expect(page.getByRole('heading', { name: 'Turnos', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'CSV' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'PDF' })).toBeVisible();
    await expect(page.getByText(/Carlos Guardia/).first()).toBeVisible();
  });
});
