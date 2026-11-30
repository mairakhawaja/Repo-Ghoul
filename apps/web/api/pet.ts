import { getPet } from '../server/pet-handler.js';

export function GET(request: Request): Response {
  return getPet(request);
}
