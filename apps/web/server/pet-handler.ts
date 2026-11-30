import {
  createLogger,
  SCENARIO_NAMES,
  type ScenarioFile,
  type ScenarioName,
} from '@repo-ghoul/core';
import { z } from 'zod';
import broken from '../../../fixtures/scenarios/broken.json';
import healed from '../../../fixtures/scenarios/healed.json';
import healthy from '../../../fixtures/scenarios/healthy.json';

const SCENARIOS = { healthy, broken, healed } as unknown as Record<ScenarioName, ScenarioFile>;
const Query = z.object({ scenario: z.enum(SCENARIO_NAMES) });
const log = createLogger('api');

/** `GET /api/pet?scenario=healthy|broken|healed`: a saved scan of a real demo commit. */
export function getPet(request: Request): Response {
  const url = new URL(request.url);
  const parsed = Query.safeParse({ scenario: url.searchParams.get('scenario') });
  if (!parsed.success) {
    log.warn('rejected scenario', { scenario: url.searchParams.get('scenario') });
    return Response.json({ error: 'unknown scenario', allowed: SCENARIO_NAMES }, { status: 400 });
  }
  return Response.json(SCENARIOS[parsed.data.scenario], {
    headers: { 'Cache-Control': 'public, max-age=300' },
  });
}
