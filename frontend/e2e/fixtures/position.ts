import { Page } from '@playwright/test';

/**
 * Fixtures de datos espejo del seed real (`backend/prisma/seed.ts`) para la
 * posición 1 ("Senior Full-Stack Engineer").
 *
 * Flujo de entrevistas (interviewFlow1):
 *   1 Initial Screening | 2 Technical Interview | 3 Manager Interview
 *
 * Candidatos de la posición 1 (applications con positionId = position1):
 *   - Carlos García (cand 3, app 4) → Initial Screening
 *   - John Doe      (cand 1, app 1) → Technical Interview
 *   - Jane Smith    (cand 2, app 3) → Technical Interview
 */

export const POSITION_ID = 1;
export const POSITION_NAME = 'Senior Full-Stack Engineer';

export const STAGES = [
  { id: 1, name: 'Initial Screening' },
  { id: 2, name: 'Technical Interview' },
  { id: 3, name: 'Manager Interview' },
] as const;

export interface CandidateFixture {
  candidateId: number;
  applicationId: number;
  fullName: string;
  currentInterviewStep: string; // nombre de la fase (el front filtra por nombre)
  averageScore: number;
}

export const CANDIDATES: CandidateFixture[] = [
  { candidateId: 3, applicationId: 4, fullName: 'Carlos García', currentInterviewStep: 'Initial Screening', averageScore: 0 },
  { candidateId: 1, applicationId: 1, fullName: 'John Doe', currentInterviewStep: 'Technical Interview', averageScore: 5 },
  { candidateId: 2, applicationId: 3, fullName: 'Jane Smith', currentInterviewStep: 'Technical Interview', averageScore: 4 },
];

const interviewFlowResponse = {
  interviewFlow: {
    positionName: POSITION_NAME,
    interviewFlow: {
      id: 1,
      description: 'Standard development interview process',
      interviewSteps: STAGES.map((s, i) => ({
        id: s.id,
        interviewFlowId: 1,
        interviewTypeId: i + 1,
        name: s.name,
        orderIndex: i + 1,
      })),
    },
  },
};

const candidatesResponse = CANDIDATES.map((c) => ({
  fullName: c.fullName,
  currentInterviewStep: c.currentInterviewStep,
  candidateId: c.candidateId,
  applicationId: c.applicationId,
  averageScore: c.averageScore,
}));

/**
 * Registra los mocks de GET (interviewFlow + candidates) para que el tablero
 * cargue de forma determinista sin backend ni base de datos.
 */
export async function mockPositionData(page: Page): Promise<void> {
  await page.route(`**/positions/${POSITION_ID}/interviewFlow`, async (route) => {
    await route.fulfill({ json: interviewFlowResponse });
  });

  await page.route(`**/positions/${POSITION_ID}/candidates`, async (route) => {
    await route.fulfill({ json: candidatesResponse });
  });
}
