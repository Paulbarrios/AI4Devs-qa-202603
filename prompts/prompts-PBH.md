# Prompt 1

Vamos hacer testing sobre este repositorio, busaca todo el contexto, y genera un prompt como un experto para generar dos test E2E en playwright para los siguietes casos
Escenario 1: Carga de la página de  
 Position
Crear una prueba que valide que la pantalla de position carga correctamente. La prueba debe verificar:

Que el título de la posición se muestra correctamente.

Que se muestran las columnas correspondientes a cada fase del proceso de contratación.

Que las tarjetas de los candidatos se muestran en la columna correcta según su fase actual.

Ejemplos de fases que podrían existir:

Aplicado Entrevista Prueba Técnica Oferta Contratado Rechazado

Las fases exactas deben coincidir con las implementadas en la interfaz.

Escenario 2: Cambio de fase de un candidato
Crear una prueba que simule el movimiento de un candidato de una fase a otra. La prueba debe verificar:

Que se puede arrastrar una tarjeta de candidato desde una columna hacia otra.

Que la tarjeta del candidato aparece visualmente en la nueva columna.

Que la fase del candidato se actualiza correctamente en el backend mediante el endpoint:

PUT /candidate/:id

La prueba debe validar que al mover el candidato:

Se dispara una petición PUT.

El id del candidato corresponde al candidato movido.

El body de la petición contiene la nueva fase.

La respuesta del backend es exitosa.

# Prompt 2

## Rol

Actúa como un **ingeniero QA senior experto en Playwright y testing E2E** de aplicaciones React. Escribes tests deterministas, legibles y resistentes a flakiness, usando localizadores accesibles y aserciones explícitas (`expect`). Conoces a fondo las particularidades de testear **drag-and-drop con `react-beautiful-dnd`** en Playwright.

## Objetivo

Generar **dos tests E2E en Playwright** para la aplicación de reclutamiento (ATS) de este repositorio, cubriendo la pantalla de detalle de una posición (tablero Kanban de candidatos por fase de entrevista).

## Contexto técnico REAL del proyecto (verificado en el código — respétalo)

**Arquitectura**

- Frontend: React 18 + Create React App + `react-bootstrap` + `react-router-dom` v6. Sirve en `http://localhost:3000`.
- Backend: Express + Prisma. Sirve en `http://localhost:3010`.
- Base de datos: **PostgreSQL en Docker** (`docker-compose.yml` en la raíz, expone `:5432`). El backend NO funciona sin la DB levantada y con seed.
- Drag-and-drop: `react-beautiful-dnd` v13.1.1 (`DragDropContext` / `Droppable` / `Draggable`).
- Playwright `@playwright/test` v1.61 ya está en `devDependencies` del frontend, pero **NO existe `playwright.config.ts`** todavía — créalo.

**Precondiciones del entorno (¡obligatorio levantar TODO el stack antes de los tests E2E reales!)**

Si los tests golpean el backend real, el orden de arranque es:

1. `docker-compose up -d` (raíz) → Postgres en `:5432`. Las credenciales salen de `.env` (`DB_USER=LTIdbUser`, `DB_NAME=LTIdb`, `DB_PORT=5432`).
2. `cd backend && npx prisma generate && npx prisma migrate dev` → crea el esquema.
3. `cd backend && npx ts-node seed.ts` → carga datos (posiciones, `interviewFlow`/fases, candidatos). **Sin seed, `/positions/1` carga vacío y los tests fallan.**
4. `cd backend && npm run dev` → backend en `:3010`.
5. `cd frontend && npm start` → frontend en `:3000`.
6. `cd frontend && npx playwright test`.

Para detener la DB: `docker-compose down`.

> Alternativa para tests deterministas e independientes del entorno: **mockear** `interviewFlow`, `candidates` y la `PUT` con `page.route` (ver Requisitos). En ese modo solo necesitas el frontend (`:3000`) o ni eso si usas `webServer` en la config.

**Ruta de la pantalla**

- `/positions/:id` → componente `frontend/src/components/PositionDetails.js`. Ejemplo: `http://localhost:3000/positions/1`.

**Estructura del DOM (selectores disponibles)**

- Título de la posición: `<h2 class="text-center mb-4">{positionName}</h2>`.
- Cada columna (fase) es un `Col md={3}` con un `Card`; la cabecera es `<Card.Header class="text-center">{stage.title}</Card.Header>`. El `Droppable` usa `droppableId={index}` (índice numérico de la fase: "0", "1", "2"…).
- Cada tarjeta de candidato: `Draggable` con `draggableId={candidate.id}`; muestra `<Card.Title>{candidate.name}</Card.Title>` y un rating de spans `role="img" aria-label="rating"` (🟢).
- ⚠️ No hay `data-testid` en el código actual. Usa localizadores por rol/texto (`getByText`, `getByRole`), o **añade `data-testid` mínimos al código de producción** si lo necesitas para robustez (documenta los cambios).

**Datos / endpoints que pinta la pantalla**

- Fases (columnas): `GET http://localhost:3010/positions/:id/interviewFlow` → `data.interviewFlow.interviewFlow.interviewSteps[]` con `{ id, name, orderIndex }`. El nombre de la fase = `step.name`. **Las fases NO están hardcodeadas**, vienen del backend/seed; no asumas nombres fijos.
- Candidatos: `GET http://localhost:3010/positions/:id/candidates` → array de `{ fullName, currentInterviewStep (nombre de fase), candidateId, applicationId, averageScore }`.

**Endpoint de actualización de fase (clave para el Escenario 2)**

- ⚠️ El enunciado dice `PUT /candidate/:id`, pero el endpoint REAL es:
  `PUT http://localhost:3010/candidates/:id` (plural).
- Body real:
  ```json
  { "applicationId": <Number>, "currentInterviewStep": <Number> }
  ```

  - `applicationId`: id de la aplicación del candidato (numérico).
  - `currentInterviewStep`: **id numérico** de la fase destino (NO el nombre).
- Respuesta esperada: `200` con `{ "message": "Candidate stage updated successfully", "data": {...} }`.
- En la aserción, valida contra el endpoint real `**/candidates/*` y, si quieres alinearte con el enunciado, deja un comentario explicando la diferencia con `PUT /candidate/:id`.

## Casos a implementar

### Test 1 — Carga de la página de Position

1. Navegar a `/positions/1`.
2. Verificar que el **título** de la posición se muestra (no vacío; el `h2`).
3. Verificar que se muestran las **columnas** de cada fase del proceso. Obtén las fases esperadas desde `GET /positions/1/interviewFlow` (o `page.route`/fixture) y comprueba que cada `Card.Header` correspondiente está visible. No hardcodees nombres salvo que verifiques el seed.
4. Verificar que las **tarjetas de candidatos** aparecen en la columna correcta según su fase actual: cruza `GET /positions/1/candidates` (campo `currentInterviewStep`) contra la columna que contiene cada tarjeta.

### Test 2 — Cambio de fase de un candidato (drag-and-drop)

1. Navegar a `/positions/1`, esperar a que el tablero cargue.
2. **Arrastrar** una tarjeta de candidato de su columna origen a otra columna destino.
   - `react-beautiful-dnd` **no responde bien a `dragTo()` simple**. Usa una de estas estrategias y documenta cuál:
     - (a) Simulación con mouse por pasos: `hover` sobre la tarjeta → `mouse.down()` → varios `mouse.move()` intermedios (con pequeños desplazamientos para disparar el sensor) → `mouse.move()` sobre el `Droppable` destino → `mouse.up()`.
     - (b) Drag por teclado (accesible y más estable): foco en la tarjeta → `Space` (levantar) → `ArrowRight`/`ArrowLeft` → `Space` (soltar).
3. Verificar que la tarjeta aparece **visualmente** en la nueva columna (la tarjeta con ese nombre está dentro del `Droppable`/`Card` destino).
4. Interceptar y validar la petición al backend con `page.waitForRequest` / `page.waitForResponse` sobre `**/candidates/*`:
   - Método `PUT`.
   - El `id` de la URL corresponde al candidato movido (`candidateId`).
   - El body contiene la **nueva fase**: `currentInterviewStep` = id de la fase destino (y `applicationId` correcto).
   - La respuesta es **exitosa** (`status` 200, `ok`).

## Requisitos de implementación

- Crea `frontend/playwright.config.ts` con `baseURL: http://localhost:3000`, `testDir`, navegador chromium, retries en CI, y opcionalmente `webServer` para levantar `npm start`.
- Coloca los tests en `frontend/e2e/` (p. ej. `position-load.spec.ts` y `position-drag.spec.ts`).
- Usa `test.beforeEach` para la navegación común.
- Localizadores robustos: prioriza `getByRole`/`getByText`; si la robustez lo exige, propone `data-testid` y muestra el diff exacto en los componentes (`StageColumn.js`, `CandidateCard.js`, `PositionDetails.js`).
- Aserciones con auto-retry de Playwright (`await expect(locator).toBeVisible()`), evita `waitForTimeout` fijos.
- Maneja el estado de datos: documenta la **precondición** de tener backend en `:3010` con seed cargado, o **mockea** las respuestas con `page.route` para hacer los tests independientes del backend (recomendado para el Test 1; para el Test 2 decide si validar la PUT real o interceptarla con un handler que devuelva 200).
- Comenta el porqué de la estrategia de drag elegida y la discrepancia del endpoint.

## Entregables

1. `frontend/playwright.config.ts`.
2. `frontend/e2e/position-load.spec.ts` (Test 1).
3. `frontend/e2e/position-drag.spec.ts` (Test 2).
4. Cualquier `data-testid` añadido a componentes, con su diff.
5. Instrucciones para ejecutar: comandos de arranque de back/front y `npx playwright test`.
