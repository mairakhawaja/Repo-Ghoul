import type { ScenarioFile, ScenarioName } from '@repo-ghoul/core';
import { z } from 'zod';
import broken from '../../../fixtures/scenarios/broken.json' with { type: 'json' };
import healed from '../../../fixtures/scenarios/healed.json' with { type: 'json' };
import healthy from '../../../fixtures/scenarios/healthy.json' with { type: 'json' };

const SCENARIOS = { healthy, broken, healed } as unknown as Record<ScenarioName, ScenarioFile>;
// Declared here, not imported from core: the deployed function must not depend on the workspace
// package at run time. A test keeps this list equal to core's SCENARIO_NAMES.
export const SCENARIO_NAMES = [
  'healthy',
  'broken',
  'healed',
] as const satisfies readonly ScenarioName[];
const Query = z.object({ scenario: z.enum(SCENARIO_NAMES) });

/** `GET /api/pet?scenario=healthy|broken|healed`: a saved scan of a real demo commit. */
export function getPet(request: Request): Response {
  const url = new URL(request.url);
  const parsed = Query.safeParse({ scenario: url.searchParams.get('scenario') });
  if (!parsed.success) {
    const line = {
      ts: new Date().toISOString(),
      level: 'warn',
      scope: 'api',
      msg: 'rejected scenario',
    };
    console.error(JSON.stringify({ ...line, scenario: url.searchParams.get('scenario') }));
    return Response.json({ error: 'unknown scenario', allowed: SCENARIO_NAMES }, { status: 400 });
  }
  return Response.json(SCENARIOS[parsed.data.scenario], {
    headers: { 'Cache-Control': 'public, max-age=300' },
  });
}
