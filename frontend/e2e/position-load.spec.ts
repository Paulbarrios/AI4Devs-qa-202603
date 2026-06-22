import { test, expect } from '@playwright/test';
import {
  POSITION_ID,
  POSITION_NAME,
  STAGES,
  CANDIDATES,
  mockPositionData,
} from './fixtures/position';

/**
 * Escenario 1 — Carga de la página de Position.
 *
 * Verifica que el tablero Kanban (`/positions/:id`) carga correctamente:
 *   - El título de la posición se muestra.
 *   - Hay una columna por cada fase del flujo de entrevistas.
 *   - Cada tarjeta de candidato aparece en la columna de su fase actual.
 *
 * Los datos del backend (`:3010`) se mockean para que el test sea determinista
 * y no dependa de Docker/seed. Ver `fixtures/position.ts`.
 */
test.describe('Escenario 1: carga de la página de Position', () => {
  test.beforeEach(async ({ page }) => {
    await mockPositionData(page);
    await page.goto(`/positions/${POSITION_ID}`);
  });

  test('muestra el título de la posición', async ({ page }) => {
    const title = page.getByRole('heading', { level: 2 });
    await expect(title).toBeVisible();
    await expect(title).toHaveText(POSITION_NAME);
  });

  test('muestra una columna por cada fase del proceso', async ({ page }) => {
    for (const stage of STAGES) {
      const column = page.getByTestId(`column-${stage.name}`);
      await expect(column).toBeVisible();
      // La cabecera de la columna muestra el nombre de la fase.
      await expect(column.getByText(stage.name, { exact: true })).toBeVisible();
    }

    // No hay columnas de más respecto al flujo esperado.
    await expect(page.locator('[data-testid^="column-"]')).toHaveCount(STAGES.length);
  });

  test('cada candidato aparece en la columna de su fase actual', async ({ page }) => {
    for (const candidate of CANDIDATES) {
      const column = page.getByTestId(`column-${candidate.currentInterviewStep}`);
      const card = page.getByTestId(`candidate-${candidate.candidateId}`);

      // La tarjeta existe...
      await expect(card).toBeVisible();
      await expect(card).toContainText(candidate.fullName);
      // ...y está dentro de la columna correspondiente a su fase.
      await expect(column.getByTestId(`candidate-${candidate.candidateId}`)).toBeVisible();
    }

    // Una columna sin candidatos asignados no debe contener tarjetas.
    const emptyColumn = page.getByTestId('column-Manager Interview');
    await expect(emptyColumn.locator('[data-testid^="candidate-"]')).toHaveCount(0);
  });
});
