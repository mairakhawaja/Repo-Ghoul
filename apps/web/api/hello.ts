export function GET(): Response {
  return Response.json({ ok: true, name: 'repo-ghoul', node: process.version });
}
