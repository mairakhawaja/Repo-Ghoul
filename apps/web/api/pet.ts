// TEMPORARY diagnostic: reveals why the function fails on Vercel. Revert after use.
export async function GET(request: Request): Promise<Response> {
  try {
    const m = await import('../server/pet-handler.js');
    return m.getPet(request);
  } catch (e) {
    return Response.json({ diag: String(e), stack: e instanceof Error ? e.stack : null }, { status: 500 });
  }
}
