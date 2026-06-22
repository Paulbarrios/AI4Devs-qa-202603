import { test, expect, Page } from '@playwright/test';
import { POSITION_ID, mockPositionData } from './fixtures/position';

/**
 * Escenario 2 — Cambio de fase de un candidato (drag-and-drop).
 *
 * Mueve a Carlos García (candidato 3, application 4) de "Initial Screening"
 * (columna índice 0) a "Technical Interview" (columna índice 1, stage id 2) y
 * verifica:
 *   - La tarjeta aparece visualmente en la nueva columna.
 *   - Se dispara un PUT a /candidates/:id con el id del candidato movido.
 *   - El body lleva la nueva fase (currentInterviewStep) y el applicationId.
 *   - La respuesta del backend es exitosa (200).
 *
 * NOTA sobre el endpoint: el enunciado menciona `PUT /candidate/:id`, pero el
 * endpoint REAL implementado es `PUT /candidates/:id` (plural). La URL lleva el
 * candidateId; el body lleva el applicationId y el id numérico de la fase destino.
 *
 * NOTA sobre el drag: `react-beautiful-dnd` ignora el `dragTo()` simple de
 * Playwright (usa sensores propios + rAF). Se usa el control por TECLADO de rbd
 * (Space para levantar, flechas para mover entre columnas, Space para soltar),
 * que es la vía más estable y determinista en headless. Alternativa: simular el
 * ratón por pasos (hover → mouse.down → varios mouse.move → mouse.up).
 */

const MOVED = {
  candidateId: 3,
  applicationId: 4,
  fromColumn: 'Initial Screening',
  toColumn: 'Technical Interview',
  toStageId: 2,
};

/**
 * Arrastra una tarjeta entre columnas usando el control por teclado de rbd.
 * Los pequeños settles permiten que rbd procese el lift, el movimiento y el drop.
 */
async function dragCardWithKeyboard(
  page: Page,
  candidateId: number,
  arrow: 'ArrowRight' | 'ArrowLeft',
  steps: number,
): Promise<void> {
  const card = page.getByTestId(`candidate-${candidateId}`);
  await card.focus();
  await page.keyboard.press('Space'); // levantar
  await page.waitForTimeout(150); // settle del motor de rbd tras el lift
  for (let i = 0; i < steps; i++) {
    await page.keyboard.press(arrow); // mover de columna
    await page.waitForTimeout(150);
  }
  await page.keyboard.press('Space'); // soltar
  await page.waitForTimeout(150);
}

test.describe('Escenario 2: cambio de fase de un candidato', () => {
  test.beforeEach(async ({ page }) => {
    await mockPositionData(page);

    // Mock del PUT de actualización de fase: responde 200 como el backend real.
    await page.route('**/candidates/*', async (route) => {
      if (route.request().method() === 'PUT') {
        await route.fulfill({
          json: { message: 'Candidate stage updated successfully', data: {} },
        });
      } else {
        await route.fallback();
      }
    });

    await page.goto(`/positions/${POSITION_ID}`);

    // Estado inicial: la tarjeta está en la columna origen.
    await expect(
      page.getByTestId(`column-${MOVED.fromColumn}`).getByTestId(`candidate-${MOVED.candidateId}`),
    ).toBeVisible();
  });

  test('mueve la tarjeta de columna y persiste la nueva fase vía PUT', async ({ page }) => {
    // Capturamos la petición PUT que disparará el drag.
    const putRequestPromise = page.waitForRequest(
      (req) => req.method() === 'PUT' && /\/candidates\/\d+$/.test(req.url()),
    );

    // Origen (índice 0) → destino (índice 1): una pulsación de ArrowRight.
    await dragCardWithKeyboard(page, MOVED.candidateId, 'ArrowRight', 1);

    // 1) La tarjeta aparece visualmente en la nueva columna...
    await expect(
      page.getByTestId(`column-${MOVED.toColumn}`).getByTestId(`candidate-${MOVED.candidateId}`),
    ).toBeVisible();
    // ...y ya no está en la columna origen.
    await expect(
      page.getByTestId(`column-${MOVED.fromColumn}`).getByTestId(`candidate-${MOVED.candidateId}`),
    ).toHaveCount(0);

    // 2) Se disparó la petición PUT.
    const putRequest = await putRequestPromise;

    // 3) El id de la URL corresponde al candidato movido.
    expect(putRequest.url()).toContain(`/candidates/${MOVED.candidateId}`);

    // 4) El body contiene la nueva fase y el applicationId correctos.
    const body = putRequest.postDataJSON();
    expect(body).toMatchObject({
      applicationId: MOVED.applicationId,
      currentInterviewStep: MOVED.toStageId,
    });

    // 5) La respuesta del backend es exitosa.
    const response = await putRequest.response();
    expect(response?.status()).toBe(200);
    expect(response?.ok()).toBeTruthy();
  });
});
